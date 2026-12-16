import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { payu, getSubscriptionPlans } from "@/lib/payu";
import { sql } from "@/lib/db";
import {
  findWorkspaceByEmail,
  findWorkspaceByPhone,
  loadWorkspaceState,
  saveWorkspaceState,
} from "@/lib/db/workspace-store";
import { SESSION_COOKIE_NAME, hashPassword, signSessionToken } from "@/lib/auth";
import {
  defaultBusinessProfile,
  initialMockState,
  MockState,
  UserAccount,
} from "@/lib/data/mock-db";

function getOrigin(req: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_BASE_URL || "").trim();
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "";
  const proto = req.headers.get("x-forwarded-proto") === "https" ? "https" : "http";
  if (safeHost) return `${proto}://${safeHost}`;
  return req.nextUrl.origin || configured || "http://localhost:3000";
}

async function activateWorkspaceSubscription(
  workspaceId: string,
  tier: string,
  txnid?: string,
  amount?: number,
  payerInfo?: { firstname?: string; email?: string; phone?: string }
): Promise<{ ok: boolean; workspaceId: string; sessionToken: string | null }> {
  let resolvedWorkspaceId = (workspaceId || "default").trim() || "default";
  let existingState = await loadWorkspaceState(resolvedWorkspaceId);

  // Fallback 1: IfPayU stripped udf2 or pointed to default/missing row, locate workspace by payer email
  if (!existingState && payerInfo?.email) {
    const byEmail = await findWorkspaceByEmail(payerInfo.email);
    if (byEmail) {
      resolvedWorkspaceId = byEmail.workspaceId;
      existingState = byEmail.state;
    }
  }

  // Fallback 2: Try locating workspace by payer phone
  if (!existingState && payerInfo?.phone) {
    const byPhone = await findWorkspaceByPhone(payerInfo.phone);
    if (byPhone) {
      resolvedWorkspaceId = byPhone.workspaceId;
      existingState = byPhone.state;
    }
  }

  // Fallback 3: Payment is cryptographically verified by PayU — never strand a paid customer with "Workspace not found".
  // Provision/seed their workspace cleanly if no pre-existing DB row matched.
  if (!existingState) {
    if (!sql) {
      return { ok: true, workspaceId: resolvedWorkspaceId, sessionToken: null };
    }
    const cleanEmail = (payerInfo?.email || "").trim().toLowerCase() || `owner.${Date.now().toString(36)}@dammerz.in`;
    const cleanName = (payerInfo?.firstname || "").trim() || "Workspace Owner";
    const cleanPhone = (payerInfo?.phone || "").trim();
    if (resolvedWorkspaceId === "default") {
      const slug = cleanEmail.split("@")[0].replace(/[^a-z0-9]+/g, "").slice(0, 12) || "biz";
      resolvedWorkspaceId = `biz_${slug}_${Date.now().toString(36)}`;
    }
    const newOwner: UserAccount = {
      id: Date.now(),
      name: cleanName,
      username: cleanEmail,
      password: hashPassword(crypto.randomBytes(24).toString("hex")),
      role: "owner",
      assignedSite: "Head Office & All Locations",
      phone: cleanPhone,
      status: "active",
      createdAt: new Date().toISOString().split("T")[0],
    };
    existingState = {
      ...initialMockState,
      users: [newOwner],
      businessProfile: {
        ...defaultBusinessProfile,
        companyName: `${cleanName}'s Business`,
        ownerName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subscriptionTier: tier || defaultBusinessProfile.subscriptionTier,
        onboardingCompleted: true,
        paymentStatus: "active",
      },
    } as MockState;
  }

  // Replay guard: do not re-mint owner credentials on replayed webhooks for an already-settled txnid
  const isDuplicateTxn = Boolean(
    txnid &&
      existingState.businessProfile?.paymentStatus === "active" &&
      existingState.businessProfile?.lastPaymentTxnId === txnid
  );
  if (isDuplicateTxn) {
    return { ok: true, workspaceId: resolvedWorkspaceId, sessionToken: null };
  }

  const updatedState = {
    ...existingState,
    businessProfile: {
      ...existingState.businessProfile,
      subscriptionTier: tier || existingState.businessProfile.subscriptionTier,
      onboardingCompleted: true,
      paymentStatus: "active" as const,
      lastPaymentTxnId: txnid || existingState.businessProfile.lastPaymentTxnId,
      lastPaymentAmount: amount || existingState.businessProfile.lastPaymentAmount,
      lastPaymentAt: new Date().toISOString(),
    },
  };

  const saved = await saveWorkspaceState(resolvedWorkspaceId, updatedState);
  if (!saved && sql) {
    return { ok: false, workspaceId: resolvedWorkspaceId, sessionToken: null };
  }

  const owner =
    (updatedState.users || []).find((u) => u.role === "owner" && u.status === "active") ||
    (updatedState.users || [])[0];
  if (!owner) return { ok: true, workspaceId: resolvedWorkspaceId, sessionToken: null };

  const sessionToken = signSessionToken({
    id: owner.id,
    name: owner.name,
    username: owner.username,
    role: owner.role,
    assignedSite: owner.assignedSite,
    workspaceId: resolvedWorkspaceId,
    authMethod: "payu",
  });

  return { ok: true, workspaceId: resolvedWorkspaceId, sessionToken };
}

export async function POST(req: NextRequest) {
  const origin = getOrigin(req);
  try {
    const reqUrl = new URL(req.url);
    const formData = await req.formData();
    const data: Record<string, string> = {};
    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    const isVerified = payu.verifyResponseHash(data);
    const status = (data.status || "").toLowerCase();
    const tier = data.udf1 || reqUrl.searchParams.get("tier") || "tier2_6999";
    const workspaceId = data.udf2 || reqUrl.searchParams.get("workspace") || "default";
    const txnid = data.mihpayid || data.txnid || "";
    const amountNum = Number(data.amount) || 0;

    // Require valid PayU SHA-512 reverse hash whenever PayU credentials are configured (both test & prod!)
    const hashValidOrUnconfigured = isVerified || !payu.isConfigured();
    const matchedPlan = getSubscriptionPlans().find((p) => p.tierKey === tier);
    const amountSufficient = !payu.isConfigured() || (matchedPlan ? amountNum >= matchedPlan.priceInr : amountNum > 0);
    const allowActivation = status === "success" && hashValidOrUnconfigured && amountSufficient;

    if (allowActivation) {
      const activation = await activateWorkspaceSubscription(
        workspaceId,
        tier,
        txnid,
        amountNum || undefined,
        { firstname: data.firstname, email: data.email, phone: data.phone }
      );
      if (!activation.ok) {
        return NextResponse.redirect(
          new URL(`/checkout?payment=failed&tier=${encodeURIComponent(tier)}&workspace=${encodeURIComponent(workspaceId)}&reason=Workspace+activation+failed`, origin),
          { status: 303 }
        );
      }

      const dest = new URL("/dashboard", origin);
      dest.searchParams.set("payment", "success");
      dest.searchParams.set("tier", tier);
      if (activation.workspaceId) dest.searchParams.set("workspace", activation.workspaceId);
      if (txnid) dest.searchParams.set("txnid", txnid);

      const res = NextResponse.redirect(dest, { status: 303 });
      if (activation.sessionToken) {
        const isHttps =
          req.nextUrl.protocol === "https:" ||
          req.headers.get("x-forwarded-proto") === "https";
        res.cookies.set(SESSION_COOKIE_NAME, activation.sessionToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: isHttps,
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
      }
      return res;
    }

    const failUrl = new URL("/checkout", origin);
    failUrl.searchParams.set("payment", "failed");
    failUrl.searchParams.set("tier", tier);
    if (workspaceId && workspaceId !== "default") {
      failUrl.searchParams.set("workspace", workspaceId);
    }
    const reasonMsg =
      status === "success" && !isVerified
        ? "PayU response signature verification failed"
        : status === "success" && !amountSufficient
          ? "Paid amount did not match subscription plan price"
          : data.error_Message || data.field9 || "Payment failed or cancelled";
    failUrl.searchParams.set("reason", reasonMsg);
    return NextResponse.redirect(failUrl, { status: 303 });
  } catch (error: unknown) {
    console.error("PayU Webhook Error:", error);
    return NextResponse.redirect(new URL("/checkout?error=server_error", origin), {
      status: 303,
    });
  }
}

export async function GET(req: NextRequest) {
  const origin = getOrigin(req);
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const tier = url.searchParams.get("tier") || "tier2_6999";
  const workspaceId = url.searchParams.get("workspace") || "default";
  const txnid = url.searchParams.get("txnid") || "";

  // Never allow GET activation when PayU credentials are configured
  if (payu.isConfigured()) {
    return NextResponse.redirect(
      new URL(
        `/checkout?payment=failed&tier=${encodeURIComponent(tier)}&reason=Direct+GET+activation+blocked+when+PayU+is+configured`,
        origin
      ),
      { status: 303 }
    );
  }

  if (status === "success") {
    const activation = await activateWorkspaceSubscription(workspaceId, tier, txnid);
    if (!activation.ok) {
      return NextResponse.redirect(
        new URL(`/checkout?payment=failed&tier=${encodeURIComponent(tier)}&reason=Workspace+not+found`, origin),
        { status: 303 }
      );
    }

    const dest = new URL("/dashboard", origin);
    dest.searchParams.set("payment", "success");
    dest.searchParams.set("tier", tier);
    if (activation.workspaceId) dest.searchParams.set("workspace", activation.workspaceId);
    if (txnid) dest.searchParams.set("txnid", txnid);

    const res = NextResponse.redirect(dest, { status: 303 });
    if (activation.sessionToken) {
      const isHttps =
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https";
      res.cookies.set(SESSION_COOKIE_NAME, activation.sessionToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return res;
  }

  return NextResponse.redirect(new URL(`/checkout?payment=failed&tier=${encodeURIComponent(tier)}`, origin), {
    status: 303,
  });
}
