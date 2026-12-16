import crypto from "crypto";
export type { SubscriptionTier } from "./plans";
export { getPlanPrices, getSubscriptionPlans, SUBSCRIPTION_PLANS } from "./plans";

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
   * Verifies the reverse SHA-512 response hash sent back by PayU using timing-safe comparison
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
      .digest("hex")
      .toLowerCase();

    const calcBuf = Buffer.from(calculatedHash);
    const recvBuf = Buffer.from(hash.trim().toLowerCase());
    if (calcBuf.length !== recvBuf.length) return false;
    return crypto.timingSafeEqual(calcBuf, recvBuf);
  }
}

export const payu = new PayUService();
