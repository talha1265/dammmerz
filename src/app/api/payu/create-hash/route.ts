import { NextRequest, NextResponse } from "next/server";
import { payu, getSubscriptionPlans } from "@/lib/payu";

const CLEAN_PRODUCT_INFO: Record<string, string> = {
  tier1_2999: "Dammerz AI Core Plan",
  tier2_6999: "Dammerz Growth Plan",
  tier3_9999: "Dammerz Enterprise Plan",
};

function resolveSafeOrigin(req: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_BASE_URL || "").trim();
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "";
  const proto = req.headers.get("x-forwarded-proto") === "https" ? "https" : "http";
  if (safeHost) return `${proto}://${safeHost}`;
  return req.nextUrl.origin || configured || "http://localhost:3000";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      planTierKey,
      name,
      email,
      phone,
      workspaceId = "default",
      paymentMode = "upi",
    } = body as {
      planTierKey?: string;
      name?: string;
      email?: string;
      phone?: string;
      workspaceId?: string;
      paymentMode?: string;
    };

    const plans = getSubscriptionPlans();
    const plan = plans.find((p) => p.tierKey === planTierKey);
    if (!plan) {
      return NextResponse.json(
        { success: false, error: "Invalid subscription tier selected." },
        { status: 400 }
      );
    }

    const txnid = `TXN${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
    const totalInr = Math.round(plan.priceInr * 1.18); // Always enforce 18% GST server-side
    const amount = totalInr.toFixed(2);
    const productinfo =
      CLEAN_PRODUCT_INFO[plan.tierKey] || "Dammerz CRM Subscription";

    const baseUrl = resolveSafeOrigin(req);

    const cleanFirstName =
      (name || "Customer").replace(/[^a-zA-Z0-9 ]/g, "").trim() || "Customer";
    const cleanPhone =
      (phone || "9876543210").replace(/\D/g, "").slice(-10) || "9876543210";
    const safeMode = ["upi", "card", "netbanking"].includes(paymentMode) ? paymentMode : "upi";

    const safeWs = workspaceId || "default";
    const callbackUrl = `${baseUrl}/api/payu/webhook?workspace=${encodeURIComponent(safeWs)}&tier=${encodeURIComponent(plan.tierKey)}`;

    const params = {
      txnid,
      amount,
      productinfo,
      firstname: cleanFirstName,
      email: (email || "customer@example.com").trim().toLowerCase(),
      phone: cleanPhone,
      surl: callbackUrl,
      furl: callbackUrl,
      udf1: plan.tierKey,
      udf2: safeWs,
      udf3: String(plan.priceInr),
      udf4: safeMode,
      udf5: "",
    };

    const hash = payu.generatePaymentHash(params);
    const paymentUrl = payu.getPaymentUrl();
    const configIssue = payu.getConfigIssue();
    const isDemoMode = Boolean(configIssue);

    return NextResponse.json({
      success: true,
      isDemoMode,
      configIssue,
      gatewayEnv: payu.isTestEnv() ? "test" : "prod",
      paymentUrl,
      params: {
        ...params,
        key: payu.getMerchantKey(),
        hash,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
