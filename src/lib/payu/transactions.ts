import { sql } from "@/lib/db";

export type PayUTxnStatus = "initiated" | "pending" | "success" | "failed" | "mismatch";

export interface PayUTransactionRecord {
  txnid: string;
  workspaceId: string;
  tierKey: string;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMode: string;
  gatewayEnv: string;
  status: PayUTxnStatus;
  mihpayid: string | null;
  bankRefNum: string | null;
  payuMode: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

let payuTableInitialized = false;

export async function ensurePayuTransactionsTable(): Promise<boolean> {
  if (!sql) return false;
  if (payuTableInitialized) return true;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS payu_transactions (
        txnid TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        tier_key TEXT NOT NULL,
        base_amount NUMERIC(12, 2) NOT NULL,
        gst_amount NUMERIC(12, 2) NOT NULL,
        total_amount NUMERIC(12, 2) NOT NULL,
        currency TEXT NOT NULL DEFAULT 'INR',
        customer_name TEXT NOT NULL DEFAULT '',
        customer_email TEXT NOT NULL DEFAULT '',
        customer_phone TEXT NOT NULL DEFAULT '',
        payment_mode TEXT NOT NULL DEFAULT 'upi',
        gateway_env TEXT NOT NULL DEFAULT 'prod',
        status TEXT NOT NULL DEFAULT 'initiated',
        mihpayid TEXT,
        bank_ref_num TEXT,
        payu_mode TEXT,
        error_message TEXT,
        raw_response JSONB,
        created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
      )
    `;
    await sql`
      CREATE INDEX IF NOT EXISTS idx_payu_tx_workspace
      ON payu_transactions (workspace_id, created_at DESC)
    `;
    payuTableInitialized = true;
    return true;
  } catch (err) {
    console.warn("Could not ensure payu_transactions table:", err);
    return false;
  }
}

function mapRow(row: Record<string, unknown>): PayUTransactionRecord {
  return {
    txnid: String(row.txnid || ""),
    workspaceId: String(row.workspace_id || "default"),
    tierKey: String(row.tier_key || ""),
    baseAmount: Number(row.base_amount || 0),
    gstAmount: Number(row.gst_amount || 0),
    totalAmount: Number(row.total_amount || 0),
    currency: String(row.currency || "INR"),
    customerName: String(row.customer_name || ""),
    customerEmail: String(row.customer_email || ""),
    customerPhone: String(row.customer_phone || ""),
    paymentMode: String(row.payment_mode || "upi"),
    gatewayEnv: String(row.gateway_env || "prod"),
    status: (String(row.status || "initiated") as PayUTxnStatus),
    mihpayid: row.mihpayid ? String(row.mihpayid) : null,
    bankRefNum: row.bank_ref_num ? String(row.bank_ref_num) : null,
    payuMode: row.payu_mode ? String(row.payu_mode) : null,
    errorMessage: row.error_message ? String(row.error_message) : null,
    createdAt: row.created_at ? new Date(String(row.created_at)).toISOString() : "",
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : "",
  };
}

export async function createPayuTransaction(input: {
  txnid: string;
  workspaceId: string;
  tierKey: string;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMode: string;
  gatewayEnv: string;
}): Promise<boolean> {
  const ready = await ensurePayuTransactionsTable();
  if (!ready || !sql) return false;
  try {
    await sql`
      INSERT INTO payu_transactions (
        txnid, workspace_id, tier_key, base_amount, gst_amount, total_amount,
        customer_name, customer_email, customer_phone, payment_mode, gateway_env, status
      )
      VALUES (
        ${input.txnid}, ${input.workspaceId}, ${input.tierKey},
        ${input.baseAmount}, ${input.gstAmount}, ${input.totalAmount},
        ${input.customerName}, ${input.customerEmail}, ${input.customerPhone},
        ${input.paymentMode}, ${input.gatewayEnv}, 'initiated'
      )
      ON CONFLICT (txnid) DO NOTHING
    `;
    return true;
  } catch (err) {
    console.warn("Failed to create payu_transactions row:", err);
    return false;
  }
}

export async function getPayuTransaction(txnid: string): Promise<PayUTransactionRecord | null> {
  const clean = (txnid || "").trim();
  if (!clean) return null;
  const ready = await ensurePayuTransactionsTable();
  if (!ready || !sql) return null;
  try {
    const rows = await sql`
      SELECT * FROM payu_transactions WHERE txnid = ${clean} LIMIT 1
    `;
    if (!rows || rows.length === 0) return null;
    return mapRow(rows[0] as Record<string, unknown>);
  } catch (err) {
    console.warn("Failed to read payu_transactions row:", err);
    return null;
  }
}

export async function listWorkspacePayuTransactions(
  workspaceId: string,
  limit = 20
): Promise<PayUTransactionRecord[]> {
  const ready = await ensurePayuTransactionsTable();
  if (!ready || !sql) return [];
  try {
    const rows = await sql`
      SELECT * FROM payu_transactions
      WHERE workspace_id = ${workspaceId}
      ORDER BY created_at DESC
      LIMIT ${Math.max(1, Math.min(50, limit))}
    `;
    return (rows || []).map((r) => mapRow(r as Record<string, unknown>));
  } catch (err) {
    console.warn("Failed to list workspace payu_transactions:", err);
    return [];
  }
}

export async function updatePayuTransactionResult(
  txnid: string,
  patch: {
    status: PayUTxnStatus;
    mihpayid?: string;
    bankRefNum?: string;
    payuMode?: string;
    errorMessage?: string;
    rawResponse?: Record<string, unknown>;
  }
): Promise<boolean> {
  const clean = (txnid || "").trim();
  if (!clean) return false;
  const ready = await ensurePayuTransactionsTable();
  if (!ready || !sql) return false;
  try {
    const rawJson = patch.rawResponse ? JSON.stringify(patch.rawResponse) : null;
    // Never overwrite a previously confirmed 'success' transaction with a later 'failed' event
    await sql`
      UPDATE payu_transactions
      SET
        status = CASE WHEN status = 'success' AND ${patch.status} <> 'success' THEN status ELSE ${patch.status} END,
        mihpayid = COALESCE(NULLIF(${patch.mihpayid || ""}, ''), mihpayid),
        bank_ref_num = COALESCE(NULLIF(${patch.bankRefNum || ""}, ''), bank_ref_num),
        payu_mode = COALESCE(NULLIF(${patch.payuMode || ""}, ''), payu_mode),
        error_message = ${patch.errorMessage || null},
        raw_response = COALESCE(${rawJson}::jsonb, raw_response),
        updated_at = NOW()
      WHERE txnid = ${clean}
    `;
    return true;
  } catch (err) {
    console.warn("Failed to update payu_transactions row:", err);
    return false;
  }
}
