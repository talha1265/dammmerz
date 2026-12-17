import { NextRequest, NextResponse } from "next/server";
import {
  calculatePlanBilling,
  findPlanByTierKey,
  payu,
  sanitizePayUField,
} from "@/lib/payu";
import {
  getPayuTransaction,
  updatePayuTransactionResult,
} from "@/lib/payu/transactions";
import {
  activateWorkspaceSubscription,
  isRequestHttps,
  resolveSafeOrigin,
} from "@/lib/payu/activation";
import {
  CHECKOUT_RESUME_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

async function parseWebhookPayload(req: NextRequest): Promise<{
  data: Record<string, string>;
  isS2S: boolean;
}> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  const accept = (req.headers.get("accept") || "").toLowerCase();

  if (contentType.includes("application/json")) {
    const raw = (await req.json()) as Record<string, unknown>;
    const data: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw || {})) {
      if (v !== undefined && v !== null) {
        data[k] = typeof v === "object" ? JSON.stringify(v) : String(v);
      }
    }
    return { data, isS2S: true };
  }

  const formData = await req.formData();
  const data: Record<string, string> = {};
  formData.forEach((value, key) => {
    data[key] = value.toString();
  });
  const isS2S =
    req.nextUrl.searchParams.get("s2s") === "1" ||
    (accept.includes("application/json") && !accept.includes("text/html"));
  return { data, isS2S };
}

export async function POST(req: NextRequest) {
  const origin = resolveSafeOrigin(req);
  try {
    const reqUrl = new URL(req.url);
    const { data, isS2S } = await parseWebhookPayload(req);

    const status = (data.status || "").trim().toLowerCase();
    const merchantTxnId = sanitizePayUField(data.txnid, 40);
    const mihpayid = sanitizePayUField(data.mihpayid, 40);
    const bankRefNum = sanitizePayUField(data.bank_ref_num || data.bank_ref_no, 80);
    const payuMode = sanitizePayUField(data.mode || data.PG_TYPE || data.udf4, 40);
    const amountNum = Number(data.amount) || 0;

    // Look up initiated ledger record when available for authoritative workspace/tier/amount binding
    const txRecord = merchantTxnId ? await getPayuTransaction(merchantTxnId) : null;

    const rawUdf2 = (data.udf2 || "").trim();
    const tier =
      (data.udf1 || "").trim() ||
      reqUrl.searchParams.get("tier") ||
      txRecord?.tierKey ||
      "tier2_6999";
    const workspaceId =
      (rawUdf2 && rawUdf2 !== "default" ? rawUdf2 : "") ||
      reqUrl.searchParams.get("workspace") ||
      txRecord?.workspaceId ||
      "default";

    const isVerified = payu.verifyResponseHash(data);
    const payuConfigured = payu.isConfigured();
    const hashValidOrUnconfigured = isVerified || !payuConfigured;

    const matchedPlan = findPlanByTierKey(tier);
    const expectedTotal = txRecord
      ? txRecord.totalAmount
      : matchedPlan
        ? calculatePlanBilling(matchedPlan.priceInr).totalAmount
        : 0;
    const amountSufficient =
      !payuConfigured || (expectedTotal > 0 && amountNum >= expectedTotal - 0.01);

    const txMatchesTier = !txRecord || txRecord.tierKey === tier;
    const txMatchesWorkspace =
      !txRecord ||
      txRecord.workspaceId === "default" ||
      workspaceId === "default" ||
      txRecord.workspaceId === workspaceId;

    const allowActivation =
      status === "success" &&
      hashValidOrUnconfigured &&
      amountSufficient &&
      txMatchesTier &&
      txMatchesWorkspace;

    if (allowActivation) {
      if (merchantTxnId) {
        await updatePayuTransactionResult(merchantTxnId, {
          status: "success",
          mihpayid,
          bankRefNum,
          payuMode,
          rawResponse: data,
        });
      }

      const activation = await activateWorkspaceSubscription({
        workspaceId,
        tier,
        merchantTxnId: merchantTxnId || mihpayid,
        mihpayid,
        amount: amountNum || expectedTotal || undefined,
        payerInfo: {
          firstname: data.firstname || txRecord?.customerName,
          email: data.email || txRecord?.customerEmail,
          phone: data.phone || txRecord?.customerPhone,
        },
      });

      if (!activation.ok) {
        if (isS2S) {
          return NextResponse.json(
            { success: false, error: "Workspace activation failed" },
            { status: 500 }
          );
        }
        const errDest = new URL("/checkout", origin);
        errDest.searchParams.set("payment", "failed");
        errDest.searchParams.set("tier", tier);
        if (workspaceId && workspaceId !== "default") {
          errDest.searchParams.set("workspace", workspaceId);
        }
        if (merchantTxnId) errDest.searchParams.set("txnid", merchantTxnId);
        errDest.searchParams.set("reason", "Workspace activation failed");
        return NextResponse.redirect(errDest, { status: 303 });
      }

      if (isS2S) {
        return NextResponse.json({
          success: true,
          status: "activated",
          workspaceId: activation.workspaceId,
          tier,
          txnid: merchantTxnId,
          mihpayid,
        });
      }

      const dest = new URL("/dashboard", origin);
      dest.searchParams.set("payment", "success");
      dest.searchParams.set("tier", tier);
      if (activation.workspaceId) {
        dest.searchParams.set("workspace", activation.workspaceId);
      }
      if (merchantTxnId || mihpayid) {
        dest.searchParams.set("txnid", merchantTxnId || mihpayid);
      }

      const res = NextResponse.redirect(dest, { status: 303 });
      if (activation.sessionToken) {
        res.cookies.set(SESSION_COOKIE_NAME, activation.sessionToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: isRequestHttps(req),
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
      }
      res.cookies.delete(CHECKOUT_RESUME_COOKIE_NAME);
      return res;
    }

    const securityMismatch =
      status === "success" &&
      (!isVerified || !amountSufficient || !txMatchesTier || !txMatchesWorkspace);

    const reasonMsg =
      status === "success" && !isVerified
        ? "PayU response signature verification failed"
        : status === "success" && !amountSufficient
          ? "Paid amount did not match subscription plan total"
          : status === "success" && (!txMatchesTier || !txMatchesWorkspace)
            ? "Transaction metadata did not match initiated order"
            : data.error_Message || data.field9 || "Payment failed or cancelled";

    if (merchantTxnId) {
      await updatePayuTransactionResult(merchantTxnId, {
        status: securityMismatch ? "mismatch" : "failed",
        mihpayid,
        bankRefNum,
        payuMode,
        errorMessage: reasonMsg,
        rawResponse: data,
      });
    }

    if (isS2S) {
      return NextResponse.json(
        {
          success: false,
          status: securityMismatch ? "mismatch" : "failed",
          reason: reasonMsg,
          txnid: merchantTxnId,
        },
        { status: 200 }
      );
    }

    const failUrl = new URL("/checkout", origin);
    failUrl.searchParams.set("payment", "failed");
    failUrl.searchParams.set("tier", tier);
    if (workspaceId && workspaceId !== "default") {
      failUrl.searchParams.set("workspace", workspaceId);
    }
    if (merchantTxnId) {
      failUrl.searchParams.set("txnid", merchantTxnId);
    }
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
  const origin = resolveSafeOrigin(req);
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const tier = url.searchParams.get("tier") || "tier2_6999";
  const workspaceId = url.searchParams.get("workspace") || "default";
  const txnid = sanitizePayUField(url.searchParams.get("txnid") || "", 40);

  // Never allow GET activation when PayU credentials are configured
  if (payu.isConfigured()) {
    return NextResponse.redirect(
      new URL(
        `/checkout?payment=failed&tier=${encodeURIComponent(
          tier
        )}&workspace=${encodeURIComponent(workspaceId)}${
          txnid ? `&txnid=${encodeURIComponent(txnid)}` : ""
        }&reason=Direct+GET+activation+blocked+when+PayU+is+configured`,
        origin
      ),
      { status: 303 }
    );
  }

  if (status === "success") {
    const txRecord = txnid ? await getPayuTransaction(txnid) : null;
    if (txnid) {
      await updatePayuTransactionResult(txnid, {
        status: "success",
        mihpayid: `SANDBOX_${txnid}`,
        payuMode: "SANDBOX",
      });
    }

    const activation = await activateWorkspaceSubscription({
      workspaceId,
      tier,
      merchantTxnId: txnid,
      amount: txRecord?.totalAmount,
      payerInfo: txRecord
        ? {
            firstname: txRecord.customerName,
            email: txRecord.customerEmail,
            phone: txRecord.customerPhone,
          }
        : undefined,
    });

    if (!activation.ok) {
      return NextResponse.redirect(
        new URL(
          `/checkout?payment=failed&tier=${encodeURIComponent(
            tier
          )}&workspace=${encodeURIComponent(workspaceId)}&reason=Workspace+not+found`,
          origin
        ),
        { status: 303 }
      );
    }

    const dest = new URL("/dashboard", origin);
    dest.searchParams.set("payment", "success");
    dest.searchParams.set("tier", tier);
    if (activation.workspaceId) dest.searchParams.set("workspace", activation.workspaceId);
    if (txnid) dest.searchParams.set("txnid", txnid);

    const res = NextResponse.redirect(dest, { status: 303 });
    if (activation.sessionToken) {
      res.cookies.set(SESSION_COOKIE_NAME, activation.sessionToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isRequestHttps(req),
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    res.cookies.delete(CHECKOUT_RESUME_COOKIE_NAME);
    return res;
  }

  return NextResponse.redirect(
    new URL(
      `/checkout?payment=failed&tier=${encodeURIComponent(
        tier
      )}&workspace=${encodeURIComponent(workspaceId)}`,
      origin
    ),
    { status: 303 }
  );
}
