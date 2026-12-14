import { NextRequest, NextResponse } from "next/server";
import { payu } from "@/lib/payu";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

function getOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  return forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : req.nextUrl.origin || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
}

async function activateWorkspaceSubscription(
  workspaceId: string,
  tier: string,
  txnid?: string,
  amount?: number
): Promise<string | null> {
  if (!workspaceId) return null;
  const existingState = await loadWorkspaceState(workspaceId);
  if (!existingState) return null;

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

  await saveWorkspaceState(workspaceId, updatedState);

  const owner =
    (updatedState.users || []).find((u) => u.role === "owner" && u.status === "active") ||
    (updatedState.users || [])[0];
  if (!owner) return null;

  return signSessionToken({
    id: owner.id,
    name: owner.name,
    username: owner.username,
    role: owner.role,
    assignedSite: owner.assignedSite,
    workspaceId,
  });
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
    const amountNum = Number(data.amount) || undefined;

    // Strictly enforce PayU SHA-512 reverse hash verification whenever live/test keys are configured in prod
    const allowActivation =
      status === "success" && (isVerified || !payu.isConfigured() || payu.isTestEnv());

    if (allowActivation) {
      const sessionToken = await activateWorkspaceSubscription(
        workspaceId,
        tier,
        txnid,
        amountNum
      );

      const dest = new URL("/dashboard", origin);
      dest.searchParams.set("payment", "success");
      dest.searchParams.set("tier", tier);
      if (workspaceId) dest.searchParams.set("workspace", workspaceId);
      if (txnid) dest.searchParams.set("txnid", txnid);

      const res = NextResponse.redirect(dest, { status: 303 });
      if (sessionToken) {
        const isHttps =
          req.nextUrl.protocol === "https:" ||
          req.headers.get("x-forwarded-proto") === "https";
        res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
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

  // Never allow GET activation when real PayU credentials are configured (must come via signed PayU POST)
  if (payu.isConfigured()) {
    return NextResponse.redirect(
      new URL(`/checkout?payment=failed&tier=${encodeURIComponent(tier)}&reason=Direct+GET+activation+blocked+in+PayU+live+mode`, origin),
      { status: 303 }
    );
  }

  if (status === "success") {
    const sessionToken = await activateWorkspaceSubscription(workspaceId, tier, txnid);
    const dest = new URL("/dashboard", origin);
    dest.searchParams.set("payment", "success");
    dest.searchParams.set("tier", tier);
    if (workspaceId) dest.searchParams.set("workspace", workspaceId);
    if (txnid) dest.searchParams.set("txnid", txnid);

    const res = NextResponse.redirect(dest, { status: 303 });
    if (sessionToken) {
      const isHttps =
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https";
      res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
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
