import crypto from "crypto";
export type { SubscriptionTier, PlanBillingBreakdown } from "./plans";
export {
  calculatePlanBilling,
  findPlanByTierKey,
  getPlanPrices,
  getSubscriptionPlans,
  SUBSCRIPTION_PLANS,
} from "./plans";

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

export interface PayUVerifyResult {
  ok: boolean;
  gatewayStatus: string;
  txnid: string;
  mihpayid: string;
  amount: number;
  bankRefNum: string;
  mode: string;
  addedon: string;
  firstname: string;
  email: string;
  phone: string;
  productinfo: string;
  udf1: string;
  udf2: string;
  udf3: string;
  errorMessage: string;
  raw?: Record<string, unknown>;
}

export function sanitizePayUField(raw: string | undefined, maxLen = 100): string {
  return (raw || "")
    .replace(/[|\r\n\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(raw: string | undefined): boolean {
  const clean = (raw || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) && clean.length <= 120;
}

export function normalizePayUPhone(raw: string | undefined, strictIndiaMobile = false): string | null {
  let digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length > 10) {
    digits = digits.slice(-10);
  }
  if (strictIndiaMobile) {
    return /^[6-9]\d{9}$/.test(digits) ? digits : null;
  }
  return /^\d{10}$/.test(digits) ? digits : null;
}

function unquoteEnv(raw: string | undefined): string {
  const s = (raw || "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim();
  }
  return s;
}

export class PayUService {
  getMerchantKey(): string {
    return unquoteEnv(process.env.PAYU_MERCHANT_KEY) || "TEST_KEY_DUMMY";
  }

  getMerchantSalt(): string {
    return unquoteEnv(process.env.PAYU_MERCHANT_SALT) || "TEST_SALT_DUMMY";
  }

  isTestEnv(): boolean {
    const raw = unquoteEnv(process.env.PAYU_ENV).split(/\s+#/)[0].replace(/^["']|["']$/g, "").trim().toLowerCase();
    return raw !== "prod" && raw !== "production" && raw !== "live";
  }

  getConfigIssue(): string | null {
    const key = unquoteEnv(process.env.PAYU_MERCHANT_KEY);
    const salt = unquoteEnv(process.env.PAYU_MERCHANT_SALT);
    const dummyKeys = new Set(["", "TEST_KEY_DUMMY", "your_payu_merchant_key"]);
    const dummySalts = new Set(["", "TEST_SALT_DUMMY", "your_payu_merchant_salt"]);
    if (dummyKeys.has(key) || dummySalts.has(salt)) {
      return "PayU Merchant Key / Salt are still set to placeholder values in .env or Vercel Environment Variables.";
    }
    if (key.includes("*") || salt.includes("*")) {
      return "PayU Merchant Key or Salt contains masked '*' characters. Copy the unmasked 32-character Salt from PayU Dashboard (click the eye/reveal icon).";
    }
    if (key.length < 4 || salt.length < 8) {
      return "PayU Merchant Key or Salt looks truncated or malformed.";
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

  getPostServiceUrl(): string {
    return this.isTestEnv()
      ? "https://test.payu.in/merchant/postservice.php?form=2"
      : "https://info.payu.in/merchant/postservice.php?form=2";
  }

  /**
   * PayU India SHA-512 Payment Request Hash
   * Formula: sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt)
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
   * Verifies the reverse SHA-512 response hash sent back by PayU using timing-safe comparison.
   * Spec: sha512([additionalCharges|]SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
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

    if (!hash || !txnid) return false;
    const baseReverse = `${salt}|${status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${key}`;

    const candidates = additionalCharges
      ? [`${additionalCharges}|${baseReverse}`, baseReverse]
      : [baseReverse];

    const recvBuf = Buffer.from(hash.trim().toLowerCase());
    for (const candidate of candidates) {
      const calculatedHash = crypto
        .createHash("sha512")
        .update(candidate)
        .digest("hex")
        .toLowerCase();
      const calcBuf = Buffer.from(calculatedHash);
      if (calcBuf.length === recvBuf.length && crypto.timingSafeEqual(calcBuf, recvBuf)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Server-to-Server PayU verify_payment Postservice API call.
   * Formula: sha512(key|verify_payment|var1|salt)
   */
  async verifyTransactionWithPayU(txnid: string): Promise<PayUVerifyResult> {
    const cleanTxnId = sanitizePayUField(txnid, 40);
    if (!cleanTxnId) {
      return {
        ok: false,
        gatewayStatus: "invalid",
        txnid: "",
        mihpayid: "",
        amount: 0,
        bankRefNum: "",
        mode: "",
        addedon: "",
        firstname: "",
        email: "",
        phone: "",
        productinfo: "",
        udf1: "",
        udf2: "",
        udf3: "",
        errorMessage: "Transaction ID is required.",
      };
    }

    if (!this.isConfigured()) {
      return {
        ok: false,
        gatewayStatus: "unconfigured",
        txnid: cleanTxnId,
        mihpayid: "",
        amount: 0,
        bankRefNum: "",
        mode: "",
        addedon: "",
        firstname: "",
        email: "",
        phone: "",
        productinfo: "",
        udf1: "",
        udf2: "",
        udf3: "",
        errorMessage: this.getConfigIssue() || "PayU credentials are not configured.",
      };
    }

    const key = this.getMerchantKey();
    const salt = this.getMerchantSalt();
    const command = "verify_payment";
    const hashString = `${key}|${command}|${cleanTxnId}|${salt}`;
    const hash = crypto.createHash("sha512").update(hashString).digest("hex");

    const body = new URLSearchParams({
      key,
      command,
      var1: cleanTxnId,
      hash,
    });

    const response = await fetch(this.getPostServiceUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: body.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });

    const rawText = await response.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        gatewayStatus: "invalid_response",
        txnid: cleanTxnId,
        mihpayid: "",
        amount: 0,
        bankRefNum: "",
        mode: "",
        addedon: "",
        firstname: "",
        email: "",
        phone: "",
        productinfo: "",
        udf1: "",
        udf2: "",
        udf3: "",
        errorMessage: `PayU verify_payment returned non-JSON response (HTTP ${response.status}).`,
      };
    }

    const detailsMap = parsed.transaction_details as Record<string, Record<string, unknown>> | undefined;
    const tx = detailsMap?.[cleanTxnId] || (detailsMap ? Object.values(detailsMap)[0] : undefined);
    if (!tx || Number(parsed.status) !== 1) {
      return {
        ok: false,
        gatewayStatus: "not_found",
        txnid: cleanTxnId,
        mihpayid: "",
        amount: 0,
        bankRefNum: "",
        mode: "",
        addedon: "",
        firstname: "",
        email: "",
        phone: "",
        productinfo: "",
        udf1: "",
        udf2: "",
        udf3: "",
        errorMessage: String(parsed.msg || "Transaction not found at PayU gateway yet."),
        raw: parsed,
      };
    }

    const gwStatus = String(tx.status || "").trim().toLowerCase();
    const amt = Number(tx.transaction_amount ?? tx.amt ?? tx.amount ?? 0) || 0;
    return {
      ok: gwStatus === "success",
      gatewayStatus: gwStatus || "unknown",
      txnid: String(tx.txnid || cleanTxnId),
      mihpayid: String(tx.mihpayid || ""),
      amount: amt,
      bankRefNum: String(tx.bank_ref_num || tx.bank_ref_no || ""),
      mode: String(tx.mode || tx.payment_source || ""),
      addedon: String(tx.addedon || ""),
      firstname: String(tx.firstname || ""),
      email: String(tx.email || ""),
      phone: String(tx.phone || ""),
      productinfo: String(tx.productinfo || ""),
      udf1: String(tx.udf1 || ""),
      udf2: String(tx.udf2 || ""),
      udf3: String(tx.udf3 || ""),
      errorMessage: String(tx.error_Message || tx.field9 || (gwStatus === "success" ? "" : `Gateway status: ${gwStatus}`)),
      raw: tx,
    };
  }
}

export const payu = new PayUService();
