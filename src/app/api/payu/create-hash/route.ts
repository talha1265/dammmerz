import { NextRequest, NextResponse } from "next/server";
import { payu, getSubscriptionPlans } from "@/lib/payu";

const CLEAN_PRODUCT_INFO: Record<string, string> = {
  tier1_2999: "Dammerz AI Core Plan",
  tier2_6999: "Dammerz Growth Plan",
  tier3_9999: "Dammerz Enterprise Plan",
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      planTierKey,
      name,
      email,
      phone,
      workspaceId = "default",
      includeGst = true,
    } = body as {
      planTierKey?: string;
      name?: string;
      email?: string;
      phone?: string;
      workspaceId?: string;
      includeGst?: boolean;
    };

    const plans = getSubscriptionPlans();
    const plan =
      plans.find((p) => p.tierKey === planTierKey) ||
      plans[0];
    const txnid = `TXN${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
    const totalInr = includeGst
      ? Math.round(plan.priceInr * 1.18)
      : plan.priceInr;
    const amount = totalInr.toFixed(2);
    const productinfo =
      CLEAN_PRODUCT_INFO[plan.tierKey] || "Dammerz CRM Subscription";

    const forwardedHost = req.headers.get("x-forwarded-host");
    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const baseUrl = forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : req.nextUrl.origin || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    const cleanFirstName =
      (name || "Customer").replace(/[^a-zA-Z0-9 ]/g, "").trim() || "Customer";
    const cleanPhone =
      (phone || "9876543210").replace(/\D/g, "").slice(-10) || "9876543210";

    const params = {
      txnid,
      amount,
      productinfo,
      firstname: cleanFirstName,
      email: (email || "customer@example.com").trim().toLowerCase(),
      phone: cleanPhone,
      surl: `${baseUrl}/api/payu/webhook`,
      furl: `${baseUrl}/api/payu/webhook`,
      udf1: plan.tierKey,
      udf2: workspaceId || "default",
      udf3: String(plan.priceInr),
      udf4: "",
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
