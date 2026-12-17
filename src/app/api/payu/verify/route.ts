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
} from "@/lib/payu/activation";
import {
  CHECKOUT_RESUME_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  getSessionFromRequest,
  verifyCheckoutResumeToken,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { txnid?: string; workspaceId?: string };
    const cleanTxnId = sanitizePayUField(body.txnid, 40);
    if (!cleanTxnId) {
      return NextResponse.json(
        { success: false, error: "Transaction ID (txnid) is required to verify payment." },
        { status: 400 }
      );
    }

    const session = getSessionFromRequest(req);
    const resume = verifyCheckoutResumeToken(
      req.cookies.get(CHECKOUT_RESUME_COOKIE_NAME)?.value
    );
    const txRecord = await getPayuTransaction(cleanTxnId);

    // If caller holds an active session or checkout-resume cookie for a different workspace, block cross-tenant probing
    if (
      txRecord &&
      txRecord.workspaceId !== "default" &&
      session?.workspaceId &&
      session.workspaceId !== "default" &&
      session.workspaceId !== txRecord.workspaceId
    ) {
      return NextResponse.json(
        { success: false, error: "Transaction does not belong to your workspace." },
        { status: 403 }
      );
    }

    if (!payu.isConfigured()) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          gatewayStatus: "unconfigured",
          error:
            payu.getConfigIssue() ||
            "PayU Merchant Key / Salt are not configured for live S2S verification.",
        },
        { status: 400 }
      );
    }

    const s2s = await payu.verifyTransactionWithPayU(cleanTxnId);
    if (!s2s.ok) {
      const nextStatus = s2s.gatewayStatus === "pending" ? "pending" : "failed";
      if (txRecord) {
        await updatePayuTransactionResult(cleanTxnId, {
          status: nextStatus,
          mihpayid: s2s.mihpayid,
          bankRefNum: s2s.bankRefNum,
          payuMode: s2s.mode,
          errorMessage: s2s.errorMessage,
          rawResponse: s2s.raw,
        });
      }
      return NextResponse.json({
        success: false,
        verified: false,
        gatewayStatus: s2s.gatewayStatus,
        txnid: cleanTxnId,
        error:
          s2s.errorMessage ||
          `PayU status is "${s2s.gatewayStatus}". Payment has not been captured.`,
      });
    }

    const resolvedTier = s2s.udf1 || txRecord?.tierKey || "tier2_6999";
    const resolvedWs =
      (s2s.udf2 && s2s.udf2 !== "default" ? s2s.udf2 : "") ||
      txRecord?.workspaceId ||
      sanitizePayUField(body.workspaceId || "", 64) ||
      session?.workspaceId ||
      resume?.workspaceId ||
      "default";

    const matchedPlan = findPlanByTierKey(resolvedTier);
    const expectedTotal = txRecord
      ? txRecord.totalAmount
      : matchedPlan
        ? calculatePlanBilling(matchedPlan.priceInr).totalAmount
        : 0;

    if (expectedTotal <= 0 || s2s.amount < expectedTotal - 0.01) {
      if (txRecord) {
        await updatePayuTransactionResult(cleanTxnId, {
          status: "mismatch",
          mihpayid: s2s.mihpayid,
          bankRefNum: s2s.bankRefNum,
          payuMode: s2s.mode,
          errorMessage: `Amount mismatch: PayU ₹${s2s.amount}, expected ₹${expectedTotal}`,
          rawResponse: s2s.raw,
        });
      }
      return NextResponse.json(
        {
          success: false,
          verified: false,
          gatewayStatus: "mismatch",
          error: "Verified amount did not match subscription plan total.",
        },
        { status: 400 }
      );
    }

    if (txRecord) {
      await updatePayuTransactionResult(cleanTxnId, {
        status: "success",
        mihpayid: s2s.mihpayid,
        bankRefNum: s2s.bankRefNum,
        payuMode: s2s.mode,
        rawResponse: s2s.raw,
      });
    }

    const activation = await activateWorkspaceSubscription({
      workspaceId: resolvedWs,
      tier: resolvedTier,
      merchantTxnId: s2s.txnid,
      mihpayid: s2s.mihpayid,
      amount: s2s.amount,
      payerInfo: {
        firstname: s2s.firstname || txRecord?.customerName,
        email: s2s.email || txRecord?.customerEmail,
        phone: s2s.phone || txRecord?.customerPhone,
      },
    });

    if (!activation.ok) {
      return NextResponse.json(
        { success: false, error: "Could not save workspace activation to database." },
        { status: 500 }
      );
    }

    const redirectUrl = `/dashboard?payment=success&tier=${encodeURIComponent(
      resolvedTier
    )}&workspace=${encodeURIComponent(activation.workspaceId)}&txnid=${encodeURIComponent(
      s2s.txnid
    )}`;

    const res = NextResponse.json({
      success: true,
      verified: true,
      gatewayStatus: s2s.gatewayStatus,
      workspaceId: activation.workspaceId,
      tier: resolvedTier,
      txnid: s2s.txnid,
      mihpayid: s2s.mihpayid,
      bankRefNum: s2s.bankRefNum,
      mode: s2s.mode,
      amount: s2s.amount,
      redirectUrl,
    });

    const callerMatchesWorkspace =
      session?.workspaceId === activation.workspaceId ||
      resume?.workspaceId === activation.workspaceId ||
      !activation.alreadyActivated;

    if (activation.sessionToken && callerMatchesWorkspace) {
      res.cookies.set(SESSION_COOKIE_NAME, activation.sessionToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isRequestHttps(req),
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      res.cookies.delete(CHECKOUT_RESUME_COOKIE_NAME);
    }

    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "PayU verification error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
