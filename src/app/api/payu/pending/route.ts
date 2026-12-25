import { NextRequest, NextResponse } from "next/server";
import {
  CHECKOUT_RESUME_COOKIE_NAME,
  getSessionFromRequest,
  verifyCheckoutResumeToken,
} from "@/lib/auth";
import { loadWorkspaceState } from "@/lib/db/workspace-store";
import { listWorkspacePayuTransactions } from "@/lib/payu/transactions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
  const session = getSessionFromRequest(req);
  const resume = verifyCheckoutResumeToken(
    req.cookies.get(CHECKOUT_RESUME_COOKIE_NAME)?.value
  );

  const requestedWs = (req.nextUrl.searchParams.get("workspace") || "").trim();
  const authorizedWs =
    (session?.workspaceId && session.workspaceId !== "default" ? session.workspaceId : "") ||
    resume?.workspaceId ||
    "";

  if (!authorizedWs || (requestedWs && requestedWs !== "default" && requestedWs !== authorizedWs)) {
    return NextResponse.json(
      { success: false, error: "No authorized pending checkout session found." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const state = await loadWorkspaceState(authorizedWs);
  if (!state?.businessProfile) {
    return NextResponse.json(
      { success: false, error: "Pending workspace profile not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const txns = await listWorkspacePayuTransactions(authorizedWs, 5);
  const latestTxn = txns[0] || null;
  const prof = state.businessProfile;

  return NextResponse.json(
    {
      success: true,
      workspaceId: authorizedWs,
      profile: {
        companyName: prof.companyName,
        ownerName: prof.ownerName,
        email: prof.email,
        phone: prof.phone,
        gstin: prof.gstin,
        city: prof.city,
        state: prof.state,
        accountType: prof.accountType,
        businessSize: prof.businessSize,
        industryCategory: prof.industryCategory,
        subscriptionTier: prof.subscriptionTier,
        paymentStatus: prof.paymentStatus,
      },
      latestTxn: latestTxn
        ? {
            txnid: latestTxn.txnid,
            status: latestTxn.status,
            tierKey: latestTxn.tierKey,
            totalAmount: latestTxn.totalAmount,
            mihpayid: latestTxn.mihpayid,
            errorMessage: latestTxn.errorMessage,
            createdAt: latestTxn.createdAt,
          }
        : resume?.lastTxnId
          ? { txnid: resume.lastTxnId, status: "initiated" }
          : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load pending checkout";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
