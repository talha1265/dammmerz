import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  calculatePlanBilling,
  findPlanByTierKey,
  isValidEmail,
  normalizePayUPhone,
  payu,
  sanitizePayUField,
} from "@/lib/payu";
import { createPayuTransaction } from "@/lib/payu/transactions";
import { isRequestHttps, resolveSafeOrigin } from "@/lib/payu/activation";
import {
  CHECKOUT_RESUME_COOKIE_NAME,
  signCheckoutResumeToken,
} from "@/lib/auth";

const CLEAN_PRODUCT_INFO: Record<string, string> = {
  tier1_2999: "Dammerz AI Core Plan",
  tier2_6999: "Dammerz Growth Plan",
  tier3_9999: "Dammerz Enterprise Plan",
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      planTierKey?: string;
      name?: string;
      email?: string;
      phone?: string;
      workspaceId?: string;
      paymentMode?: string;
    };

    const plan = findPlanByTierKey(body.planTierKey);
    if (!plan) {
      return NextResponse.json(
        { success: false, error: "Invalid subscription tier selected." },
        { status: 400 }
      );
    }

    const cleanEmail = (body.email || "").trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid business email address." },
        { status: 400 }
      );
    }

    const isTest = payu.isTestEnv();
    const cleanPhone = normalizePayUPhone(body.phone, !isTest);
    if (!cleanPhone) {
      return NextResponse.json(
        {
          success: false,
          error: isTest
            ? "Please enter a valid 10-digit phone number."
            : "Please enter a valid 10-digit Indian mobile number (starting 6-9) for PayU UPI/OTP verification.",
        },
        { status: 400 }
      );
    }

    const cleanFirstName =
      sanitizePayUField((body.name || "").replace(/[^a-zA-Z0-9 ]/g, " "), 50) || "Customer";
    const safeMode = ["upi", "card", "netbanking"].includes(body.paymentMode || "")
      ? (body.paymentMode as string)
      : "upi";
    const safeWs = sanitizePayUField(body.workspaceId || "default", 64) || "default";

    // Authoritative server-side billing calculation (18% GST included)
    const billing = calculatePlanBilling(plan.priceInr);
    const amount = billing.formattedAmount;
    const productinfo =
      CLEAN_PRODUCT_INFO[plan.tierKey] || "Dammerz Business Management Application Subscription";

    // PayU enforces txnid <= 25 alphanumeric characters
    const txnid = `TXN${Date.now()}${crypto.randomInt(100, 999)}`;
    const baseUrl = resolveSafeOrigin(req);
    const callbackUrl = `${baseUrl}/api/payu/webhook?workspace=${encodeURIComponent(
      safeWs
    )}&tier=${encodeURIComponent(plan.tierKey)}`;

    const params = {
      txnid,
      amount,
      productinfo,
      firstname: cleanFirstName,
      email: cleanEmail,
      phone: cleanPhone,
      surl: callbackUrl,
      furl: callbackUrl,
      udf1: plan.tierKey,
      udf2: safeWs,
      udf3: String(billing.baseAmount),
      udf4: safeMode,
      udf5: "DammerzCRM",
    };

    const hash = payu.generatePaymentHash(params);
    const paymentUrl = payu.getPaymentUrl();
    const configIssue = payu.getConfigIssue();
    const isDemoMode = Boolean(configIssue);
    const gatewayEnv = isTest ? "test" : "prod";

    // Persist initiated transaction ledger row in Neon PostgreSQL before gateway handoff
    await createPayuTransaction({
      txnid,
      workspaceId: safeWs,
      tierKey: plan.tierKey,
      baseAmount: billing.baseAmount,
      gstAmount: billing.gstAmount,
      totalAmount: billing.totalAmount,
      customerName: cleanFirstName,
      customerEmail: cleanEmail,
      customerPhone: cleanPhone,
      paymentMode: safeMode,
      gatewayEnv,
    });

    const originWarning =
      !isTest && baseUrl.startsWith("http://localhost")
        ? "PayU is set to Production mode while running on http://localhost. Live UPI/Bank redirects work best over your HTTPS deployment URL (NEXT_PUBLIC_BASE_URL)."
        : null;

    const res = NextResponse.json({
      success: true,
      isDemoMode,
      configIssue,
      originWarning,
      gatewayEnv,
      billing,
      paymentUrl,
      params: {
        ...params,
        key: payu.getMerchantKey(),
        hash,
      },
    });

    if (safeWs !== "default") {
      const resumeToken = signCheckoutResumeToken({
        workspaceId: safeWs,
        email: cleanEmail,
        lastTxnId: txnid,
      });
      res.cookies.set(CHECKOUT_RESUME_COOKIE_NAME, resumeToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isRequestHttps(req),
        path: "/",
        maxAge: 60 * 60 * 2,
      });
    }

    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
