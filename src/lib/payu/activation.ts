import crypto from "crypto";
import { NextRequest } from "next/server";
import { sql } from "@/lib/db";
import {
  findWorkspaceByEmail,
  findWorkspaceByPhone,
  loadWorkspaceState,
  saveWorkspaceState,
} from "@/lib/db/workspace-store";
import { hashPassword, signSessionToken } from "@/lib/auth";
import {
  defaultBusinessProfile,
  initialMockState,
  MockState,
  UserAccount,
} from "@/lib/data/mock-db";
import { getPayuTransaction } from "@/lib/payu/transactions";

export function resolveSafeOrigin(req: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
  const rawHost = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "";
  const forwardedProto = (req.headers.get("x-forwarded-proto") || "").split(",")[0].trim().toLowerCase();
  const urlProto = req.nextUrl.protocol.replace(":", "").toLowerCase();
  const proto = forwardedProto === "https" || urlProto === "https" ? "https" : "http";
  if (safeHost) return `${proto}://${safeHost}`;
  return req.nextUrl.origin || configured || "http://localhost:3000";
}

export function isRequestHttps(req: NextRequest): boolean {
  const forwardedProto = (req.headers.get("x-forwarded-proto") || "").split(",")[0].trim().toLowerCase();
  return req.nextUrl.protocol === "https:" || forwardedProto === "https";
}

export interface ActivateWorkspaceInput {
  workspaceId?: string;
  tier: string;
  merchantTxnId?: string;
  mihpayid?: string;
  amount?: number;
  payerInfo?: {
    firstname?: string;
    email?: string;
    phone?: string;
  };
}

export interface ActivateWorkspaceResult {
  ok: boolean;
  workspaceId: string;
  sessionToken: string | null;
  alreadyActivated: boolean;
}

export async function activateWorkspaceSubscription(
  input: ActivateWorkspaceInput
): Promise<ActivateWorkspaceResult> {
  const { workspaceId, tier, merchantTxnId, mihpayid, amount, payerInfo } = input;
  const effectiveTxnRef = (merchantTxnId || mihpayid || "").trim();

  let resolvedWorkspaceId = (workspaceId || "").trim() || "default";
  let existingState =
    resolvedWorkspaceId !== "default" ? await loadWorkspaceState(resolvedWorkspaceId) : null;

  // Fallback 0: Authoritative lookup via payu_transactions ledger by merchant txnid
  if (!existingState && merchantTxnId) {
    const txRec = await getPayuTransaction(merchantTxnId);
    if (txRec && txRec.workspaceId && txRec.workspaceId !== "default") {
      resolvedWorkspaceId = txRec.workspaceId;
      existingState = await loadWorkspaceState(resolvedWorkspaceId);
    }
  }

  // Fallback 1: Locate workspace by payer email
  if (!existingState && payerInfo?.email) {
    const byEmail = await findWorkspaceByEmail(payerInfo.email);
    if (byEmail) {
      resolvedWorkspaceId = byEmail.workspaceId;
      existingState = byEmail.state;
    }
  }

  // Fallback 2: Locate workspace by payer phone
  if (!existingState && payerInfo?.phone) {
    const byPhone = await findWorkspaceByPhone(payerInfo.phone);
    if (byPhone) {
      resolvedWorkspaceId = byPhone.workspaceId;
      existingState = byPhone.state;
    }
  }

  // Fallback 3: Payment is cryptographically verified by PayU — never strand a paid customer with "Workspace not found"
  if (!existingState) {
    if (!sql) {
      return {
        ok: true,
        workspaceId: resolvedWorkspaceId,
        sessionToken: null,
        alreadyActivated: false,
      };
    }
    const cleanEmail =
      (payerInfo?.email || "").trim().toLowerCase() ||
      `owner.${Date.now().toString(36)}@dammerz.in`;
    const cleanName = (payerInfo?.firstname || "").trim() || "Workspace Owner";
    const cleanPhone = (payerInfo?.phone || "").trim();
    if (resolvedWorkspaceId === "default") {
      const slug = cleanEmail.split("@")[0].replace(/[^a-z0-9]+/g, "").slice(0, 12) || "biz";
      resolvedWorkspaceId = `biz_${slug}_${Date.now().toString(36)}`;
    }
    const newOwner: UserAccount = {
      id: Date.now(),
      name: cleanName,
      username: cleanEmail,
      password: hashPassword(crypto.randomBytes(24).toString("hex")),
      role: "owner",
      assignedSite: "Head Office & All Locations",
      phone: cleanPhone,
      status: "active",
      createdAt: new Date().toISOString().split("T")[0],
    };
    existingState = {
      ...initialMockState,
      users: [newOwner],
      businessProfile: {
        ...defaultBusinessProfile,
        companyName: `${cleanName}'s Business`,
        ownerName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subscriptionTier: tier || defaultBusinessProfile.subscriptionTier,
        onboardingCompleted: true,
        paymentStatus: "active",
      },
    } as MockState;
  }

  // Replay guard: do not re-mint owner session credentials on replayed webhooks for an already-settled txnid/mihpayid
  const prevTxn = existingState.businessProfile?.lastPaymentTxnId;
  const prevMih = existingState.businessProfile?.lastPaymentMihPayId;
  const isDuplicateTxn = Boolean(
    existingState.businessProfile?.paymentStatus === "active" &&
      ((merchantTxnId && prevTxn === merchantTxnId) ||
        (mihpayid && (prevMih === mihpayid || prevTxn === mihpayid)))
  );
  if (isDuplicateTxn) {
    return {
      ok: true,
      workspaceId: resolvedWorkspaceId,
      sessionToken: null,
      alreadyActivated: true,
    };
  }

  const updatedState: MockState = {
    ...existingState,
    businessProfile: {
      ...existingState.businessProfile,
      subscriptionTier: tier || existingState.businessProfile.subscriptionTier,
      onboardingCompleted: true,
      paymentStatus: "active",
      lastPaymentTxnId: effectiveTxnRef || existingState.businessProfile.lastPaymentTxnId,
      lastPaymentMihPayId: mihpayid || existingState.businessProfile.lastPaymentMihPayId,
      lastPaymentAmount: amount ?? existingState.businessProfile.lastPaymentAmount,
      lastPaymentAt: new Date().toISOString(),
    },
  };

  const saved = await saveWorkspaceState(resolvedWorkspaceId, updatedState);
  if (!saved && sql) {
    return {
      ok: false,
      workspaceId: resolvedWorkspaceId,
      sessionToken: null,
      alreadyActivated: false,
    };
  }

  const owner =
    (updatedState.users || []).find((u) => u.role === "owner" && u.status === "active") ||
    (updatedState.users || [])[0];
  if (!owner) {
    return {
      ok: true,
      workspaceId: resolvedWorkspaceId,
      sessionToken: null,
      alreadyActivated: false,
    };
  }

  const sessionToken = signSessionToken({
    id: owner.id,
    name: owner.name,
    username: owner.username,
    role: owner.role,
    assignedSite: owner.assignedSite,
    workspaceId: resolvedWorkspaceId,
    authMethod: "payu",
  });

  return {
    ok: true,
    workspaceId: resolvedWorkspaceId,
    sessionToken,
    alreadyActivated: false,
  };
}
