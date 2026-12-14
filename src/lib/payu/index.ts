import crypto from "crypto";

export interface PayUOrderParams {
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  surl: string;
  furl: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
}

export interface SubscriptionTier {
  id: string;
  name: string;
  tierKey: "tier1_2999" | "tier2_6999" | "tier3_9999";
  priceInr: number;
  period: string;
  description: string;
  badge?: string;
  features: string[];
}

function parsePlanPrice(raw: string | undefined, fallback: number): number {
  const num = Number((raw || "").trim());
  return Number.isFinite(num) && num > 0 ? Math.round(num) : fallback;
}

export function getPlanPrices(): {
  tier1: number;
  tier2: number;
  tier3: number;
} {
  return {
    tier1: parsePlanPrice(
      process.env.NEXT_PUBLIC_PLAN_TIER1_PRICE ?? process.env.PLAN_TIER1_PRICE,
      2999
    ),
    tier2: parsePlanPrice(
      process.env.NEXT_PUBLIC_PLAN_TIER2_PRICE ?? process.env.PLAN_TIER2_PRICE,
      6999
    ),
    tier3: parsePlanPrice(
      process.env.NEXT_PUBLIC_PLAN_TIER3_PRICE ?? process.env.PLAN_TIER3_PRICE,
      9999
    ),
  };
}

export function getSubscriptionPlans(): SubscriptionTier[] {
  const { tier1, tier2, tier3 } = getPlanPrices();
  return [
    {
      id: "plan_tier1",
      tierKey: "tier1_2999",
      name: "AI Core & Research",
      priceInr: tier1,
      period: "/month",
      description: "Ideal for small shops, local contractors & site owners starting with AI automation.",
      features: [
        "Site / Shop Sales, Customer Orders & Purchases tracker",
        "Easy Stock Register & Warehouse inventory management",
        "Staff & daily wage worker Hajri / Payroll",
        "AI Chatbot for staff with Owner confirmation",
        "WhatsApp alerts & Owner console",
        "AI Market Research Agent (Google Search powered)",
        "Standard PDF Daily Progress & Billing Reports",
      ],
    },
    {
      id: "plan_tier2",
      tierKey: "tier2_6999",
      name: "Growth + IndiaMART & AI Caller",
      priceInr: tier2,
      period: "/month",
      description: "For expanding businesses wanting automated inbound/outbound lead flow & multi-godown control.",
      badge: "Most Popular",
      features: [
        `Everything in AI Core (₹${tier1.toLocaleString("en-IN")})`,
        "Direct IndiaMART Buyer Lead Integration",
        "Autonomous AI Calling Agent with voice pitches",
        "Two-way WhatsApp data sync & live voice updates",
        "Multi-warehouse inward/outward MTN transfers & GRN QC",
        "Vendor quotation & tender bidding portal",
        "Subcontractor bill & advance deduction calculator",
        "Priority WhatsApp & phone support",
      ],
    },
    {
      id: "plan_tier3",
      tierKey: "tier3_9999",
      name: "Enterprise + AI Meta Ads Manager",
      priceInr: tier3,
      period: "/month",
      description: "Complete enterprise powerhouse with autonomous Instagram & Meta Ads engine.",
      badge: "Full Automation",
      features: [
        `Everything in Growth (₹${tier2.toLocaleString("en-IN")})`,
        "Autonomous AI Meta Ads Manager (Instagram/FB)",
        "Upload video + prompt → AI generates copy & launches ad",
        "High-intent buyer & developer audience targeting",
        "Unlimited Shop, Warehouse & Site team logins",
        "Automated WhatsApp Voice & Text approval flows",
        "Automated Profit & Loss, GST reconciliation",
        "Dedicated account manager & 99.9% SLA",
      ],
    },
  ];
}

export const SUBSCRIPTION_PLANS: SubscriptionTier[] = getSubscriptionPlans();

export class PayUService {
  getMerchantKey(): string {
    return (process.env.PAYU_MERCHANT_KEY || "").trim() || "TEST_KEY_DUMMY";
  }

  getMerchantSalt(): string {
    return (process.env.PAYU_MERCHANT_SALT || "").trim() || "TEST_SALT_DUMMY";
  }

  isTestEnv(): boolean {
    return (process.env.PAYU_ENV || "test").trim().toLowerCase() !== "prod";
  }

  getConfigIssue(): string | null {
    const key = (process.env.PAYU_MERCHANT_KEY || "").trim();
    const salt = (process.env.PAYU_MERCHANT_SALT || "").trim();
    const dummyKeys = new Set(["", "TEST_KEY_DUMMY", "your_payu_merchant_key"]);
    const dummySalts = new Set(["", "TEST_SALT_DUMMY", "your_payu_merchant_salt"]);
    if (dummyKeys.has(key) || dummySalts.has(salt)) {
      return "PayU Merchant Key / Salt are still set to placeholder values in .env or Vercel Environment Variables.";
    }
    if (key.includes("*") || salt.includes("*")) {
      return "PayU Merchant Key or Salt contains masked '*' characters. Copy the unmasked 32-character Salt from PayU Dashboard (click the eye/reveal icon).";
    }
    return null;
  }

  isConfigured(): boolean {
    return this.getConfigIssue() === null;
  }

  getPaymentUrl(): string {
    return this.isTestEnv()
      ? "https://test.payu.in/_payment"
      : "https://secure.payu.in/_payment";
  }

  /**
   * PayU India SHA-512 Payment Request Hash
   * Formula: sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
   */
  generatePaymentHash(params: PayUOrderParams): string {
    const key = this.getMerchantKey();
    const salt = this.getMerchantSalt();
    const {
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      udf1 = "",
      udf2 = "",
      udf3 = "",
      udf4 = "",
      udf5 = "",
    } = params;
    const hashString = `${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${salt}`;
    return crypto.createHash("sha512").update(hashString).digest("hex");
  }

  /**
   * Verifies the reverse SHA-512 response hash sent back by PayU
   * Standard: sha512(SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
   * With additionalCharges: sha512(additionalCharges|SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
   */
  verifyResponseHash(resParams: Record<string, string>): boolean {
    const key = this.getMerchantKey();
    const salt = this.getMerchantSalt();
    const {
      status = "",
      firstname = "",
      amount = "",
      txnid = "",
      productinfo = "",
      email = "",
      hash = "",
      additionalCharges = "",
      udf1 = "",
      udf2 = "",
      udf3 = "",
      udf4 = "",
      udf5 = "",
    } = resParams;

    if (!hash) return false;
    const baseReverse = `${salt}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;
    const reverseHashString = additionalCharges
      ? `${additionalCharges}|${baseReverse}`
      : baseReverse;
    const calculatedHash = crypto
      .createHash("sha512")
      .update(reverseHashString)
      .digest("hex");

    return calculatedHash.toLowerCase() === hash.toLowerCase();
  }
}

export const payu = new PayUService();
