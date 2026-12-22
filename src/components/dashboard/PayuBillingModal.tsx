"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, CreditCard, RefreshCw, ShieldCheck, X } from "lucide-react";
import { SUBSCRIPTION_PLANS } from "@/lib/payu/plans";

export interface PayUTxnItem {
  txnid: string;
  workspaceId: string;
  tierKey: string;
  baseAmount: number;
  gstAmount: number;
  totalAmount: number;
  paymentMode: string;
  gatewayEnv: string;
  status: string;
  mihpayid: string | null;
  bankRefNum: string | null;
  payuMode: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface PayuBillingModalProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  currentTierKey?: string;
  paymentStatus?: "active" | "pending" | "trial";
  onVerifiedRefresh: () => void;
}

export function PayuBillingModal({
  open,
  onClose,
  workspaceId,
  currentTierKey,
  paymentStatus,
  onVerifiedRefresh,
}: PayuBillingModalProps) {
  const [txns, setTxns] = useState<PayUTxnItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadTxns = useCallback(async () => {
    if (!open || workspaceId === "default") return;
    setLoading(true);
    try {
      const res = await fetch("/api/payu/transactions", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.transactions)) {
          setTxns(json.transactions);
        }
      }
    } catch { }
    setLoading(false);
  }, [open, workspaceId]);

  useEffect(() => {
    if (open) {
      setNotice(null);
      loadTxns();
    }
  }, [open, loadTxns]);

  const handleVerifyTxn = async (txnid: string) => {
    setVerifyingId(txnid);
    setNotice(null);
    try {
      const res = await fetch("/api/payu/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ txnid, workspaceId }),
      });
      const json = await res.json();
      if (json.success && json.verified) {
        setNotice({
          type: "ok",
          text: `Verified! Transaction ${txnid} is active (₹${Number(json.amount || 0).toLocaleString("en-IN")}).`,
        });
        await loadTxns();
        onVerifiedRefresh();
      } else {
        setNotice({
          type: "err",
          text: json.error || `Status from PayU: ${json.gatewayStatus || "not settled"}`,
        });
        await loadTxns();
      }
    } catch {
      setNotice({ type: "err", text: "Failed to verify with PayU gateway." });
    } finally {
      setVerifyingId(null);
    }
  };

  if (!open) return null;

  const activePlan =
    SUBSCRIPTION_PLANS.find((p) => p.tierKey === currentTierKey) || SUBSCRIPTION_PLANS[1];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center">
              <CreditCard className="w-4 h-4 text-blue-700" />
            </div>
            <div>
              <h3 className="font-bold text-slate-950 text-sm">PayU Billing &amp; Payment Receipts</h3>
              <p className="text-[11px] text-slate-500">
                Current Plan: <b>{activePlan.name}</b> • Status:{" "}
                <span className="capitalize font-semibold">{paymentStatus || "active"}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {notice && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                notice.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice.text}</span>
            </div>
          )}

          {workspaceId === "default" ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              You are currently viewing the demo workspace. Register or subscribe to track live PayU GST invoices and receipts.
            </div>
          ) : loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading PayU ledger receipts...</div>
          ) : txns.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No PayU transactions recorded for this workspace yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {txns.map((tx) => {
                const planName =
                  SUBSCRIPTION_PLANS.find((p) => p.tierKey === tx.tierKey)?.name || tx.tierKey;
                const isOk = tx.status === "success";
                return (
                  <div
                    key={tx.txnid}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{tx.txnid}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isOk
                              ? "bg-emerald-100 text-emerald-800"
                              : tx.status === "initiated" || tx.status === "pending"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {tx.status}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 uppercase font-semibold">
                          {tx.gatewayEnv}
                        </span>
                      </div>
                      <p className="text-slate-600 font-medium">
                        {planName} — Base ₹{tx.baseAmount.toLocaleString("en-IN")} + GST ₹
                        {tx.gstAmount.toLocaleString("en-IN")} ={" "}
                        <b className="text-slate-950">₹{tx.totalAmount.toLocaleString("en-IN")}</b>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {tx.createdAt ? new Date(tx.createdAt).toLocaleString("en-IN") : ""}
                        {tx.mihpayid ? ` • PayU ID: ${tx.mihpayid}` : ""}
                        {tx.payuMode ? ` • Mode: ${tx.payuMode}` : ""}
                        {tx.bankRefNum ? ` • Ref: ${tx.bankRefNum}` : ""}
                      </p>
                      {!isOk && tx.errorMessage && (
                        <p className="text-[11px] text-red-600">{tx.errorMessage}</p>
                      )}
                    </div>

                    {!isOk && (
                      <button
                        type="button"
                        disabled={verifyingId === tx.txnid}
                        onClick={() => handleVerifyTxn(tx.txnid)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3 h-3 ${verifyingId === tx.txnid ? "animate-spin" : ""}`} />
                        <span>{verifyingId === tx.txnid ? "Verifying..." : "Verify with PayU"}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Verified via PayU SHA-512 &amp; S2S Postservice
          </span>
          <Link
            href={`/checkout?tier=${encodeURIComponent(activePlan.tierKey)}${
              workspaceId && workspaceId !== "default"
                ? `&workspace=${encodeURIComponent(workspaceId)}`
                : ""
            }`}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition"
          >
            Upgrade / Renew via PayU →
          </Link>
        </div>
      </div>
    </div>
  );
}
