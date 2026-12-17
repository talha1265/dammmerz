import { NextResponse } from "next/server";
import { calculatePlanBilling, getSubscriptionPlans, payu } from "@/lib/payu";

export const dynamic = "force-dynamic";

export async function GET() {
  const plans = getSubscriptionPlans().map((plan) => ({
    ...plan,
    billing: calculatePlanBilling(plan.priceInr),
  }));

  return NextResponse.json(
    {
      success: true,
      gatewayEnv: payu.isTestEnv() ? "test" : "prod",
      isConfigured: payu.isConfigured(),
      configIssue: payu.getConfigIssue(),
      plans,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
