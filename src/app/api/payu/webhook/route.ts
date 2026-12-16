import { NextRequest, NextResponse } from "next/server";
import { payu, getSubscriptionPlans } from "@/lib/payu";
import { sql } from "@/lib/db";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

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
  amount?: number
): Promise<{ ok: boolean; sessionToken: string | null }> {
  if (!workspaceId) return { ok: false, sessionToken: null };

  const existingState = await loadWorkspaceState(workspaceId);
  if (!existingState) {
    // When PostgreSQL is offline (!sql), allow local demo checkout fallback cleanly;
    // when PostgreSQL IS configured, do not pretend an unknown workspace was activated.
    return { ok: !sql, sessionToken: null };
  }

  // Replay guard: do not re-mint owner credentials on replayed webhooks for an already-settled txnid
  const isDuplicateTxn = Boolean(
    txnid &&
      existingState.businessProfile?.paymentStatus === "active" &&
      existingState.businessProfile?.lastPaymentTxnId === txnid
  );
  if (isDuplicateTxn) {
    return { ok: true, sessionToken: null };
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

  const saved = await saveWorkspaceState(workspaceId, updatedState);
  if (!saved && sql) {
    return { ok: false, sessionToken: null };
  }

  const owner =
    (updatedState.users || []).find((u) => u.role === "owner" && u.status === "active") ||
    (updatedState.users || [])[0];
  if (!owner) return { ok: true, sessionToken: null };

  const sessionToken = signSessionToken({
    id: owner.id,
    name: owner.name,
    username: owner.username,
    role: owner.role,
    assignedSite: owner.assignedSite,
    workspaceId,
    authMethod: "payu",
  });

  return { ok: true, sessionToken };
}

export async function POST(req: NextRequest) {
  const origin = getOrigin(req);
  try {
    const formData = await req.formData();
    const data: Record<string, string> = {};
    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    const isVerified = payu.verifyResponseHash(data);
    const status = (data.status || "").toLowerCase();
    const tier = data.udf1 || "tier2_6999";
    const workspaceId = data.udf2 || "default";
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
        amountNum || undefined
      );
      if (!activation.ok) {
        return NextResponse.redirect(
          new URL(`/checkout?payment=failed&tier=${encodeURIComponent(tier)}&reason=Workspace+not+found+for+payment`, origin),
          { status: 303 }
        );
      }

      const dest = new URL("/dashboard", origin);
      dest.searchParams.set("payment", "success");
      dest.searchParams.set("tier", tier);
      if (workspaceId) dest.searchParams.set("workspace", workspaceId);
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
    if (workspaceId) dest.searchParams.set("workspace", workspaceId);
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
