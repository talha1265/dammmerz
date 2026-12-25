"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Calendar, CheckCircle2, Pencil, Plus, Trash2, X } from "lucide-react";
import { MockState, UserRole } from "@/lib/data/mock-db";
import { buildBillPaymentLedger } from "@/lib/dashboard/billing-helpers";
import { ModernSelect } from "@/components/ui/select";

export type SelectedBillForEdit =
  | { kind: "pos"; id: number }
  | { kind: "invoice"; id: number }
  | null;

export interface BillEditModalProps {
  selectedBill: SelectedBillForEdit;
  onClose: () => void;
  data: MockState;
  userRole: UserRole;
  isSimpleMode: boolean;
  onSaveBillEdit: (payload: {
    kind: "pos" | "invoice";
    id: number;
    partyName: string;
    phone: string;
    itemsSummary: string;
    billDate: string;
    dueDate: string;
    totalAmount: number;
    gstRatePct: number;
  }) => void;
  onAddBillPayment: (payload: {
    kind: "pos" | "invoice";
    id: number;
    amount: number;
    mode: "CASH" | "UPI" | "CARD";
    date: string;
    note: string;
  }) => void;
  onDeleteBill: (kind: "pos" | "invoice", id: number, billNo: string) => void;
}

export const BillEditModal: React.FC<BillEditModalProps> = ({
  selectedBill,
  onClose,
  data,
  userRole,
  isSimpleMode,
  onSaveBillEdit,
  onAddBillPayment,
  onDeleteBill,
}) => {
  const todayIso = new Date().toISOString().split("T")[0];
  const [tab, setTab] = useState<"payment" | "edit">("payment");
  const [partyName, setPartyName] = useState("");
  const [phone, setPhone] = useState("");
  const [itemsSummary, setItemsSummary] = useState("");
  const [billDate, setBillDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState(todayIso);
  const [totalAmount, setTotalAmount] = useState("");
  const [gstRatePct, setGstRatePct] = useState("0");

  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<"CASH" | "UPI" | "CARD">("CASH");
  const [payDate, setPayDate] = useState(todayIso);
  const [payNote, setPayNote] = useState("");

  const posBill = useMemo(
    () =>
      selectedBill?.kind === "pos"
        ? (data.shopSales || []).find((b) => b.id === selectedBill.id) || null
        : null,
    [selectedBill, data.shopSales]
  );

  const invoiceBill = useMemo(
    () =>
      selectedBill?.kind === "invoice"
        ? data.sales.find((s) => s.id === selectedBill.id) || null
        : null,
    [selectedBill, data.sales]
  );

  const ledger = useMemo(() => {
    if (posBill) {
      return buildBillPaymentLedger({
        totalAmount: posBill.totalAmount,
        paidAmount: posBill.paidAmount,
        paymentHistory: posBill.paymentHistory,
        billDate: posBill.date,
        partialMode: posBill.partialMode,
        partialPaidDate: posBill.partialPaidDate,
        paymentMode: posBill.paymentMode,
      });
    }
    if (invoiceBill) {
      return buildBillPaymentLedger({
        totalAmount: invoiceBill.totalAmount,
        paidAmount: invoiceBill.paidAmount,
        paymentHistory: invoiceBill.paymentHistory,
        billDate: invoiceBill.billDate,
        dueDate: invoiceBill.dueDate,
        partialMode: invoiceBill.partialMode,
        partialPaidDate: invoiceBill.partialPaidDate,
        paymentStatus: invoiceBill.paymentStatus,
        retentionHeld: invoiceBill.retentionHeld,
        retentionReleased: invoiceBill.retentionReleased,
        tdsDeducted: invoiceBill.tdsDeducted,
      });
    }
    return null;
  }, [posBill, invoiceBill]);

  useEffect(() => {
    if (posBill) {
      setPartyName(posBill.customerName || "");
      setPhone(posBill.customerPhone || "");
      setItemsSummary(posBill.itemsSummary || "");
      setBillDate(posBill.date || todayIso);
      setDueDate(posBill.date || todayIso);
      setTotalAmount(String(posBill.totalAmount));
      setGstRatePct(String(posBill.gstRatePct ?? 0));
      setPayMode(posBill.partialMode || "CASH");
      setPayDate(todayIso);
      setPayNote("");
      const dueNow = Math.max(0, ledger?.balanceDue ?? 0);
      setPayAmount(dueNow > 0 ? String(dueNow) : "");
      setTab(dueNow > 0 ? "payment" : "edit");
    } else if (invoiceBill) {
      setPartyName(invoiceBill.clientName || "");
      setPhone(invoiceBill.clientPhone || "");
      setItemsSummary(invoiceBill.itemsSummary || invoiceBill.workDescription || "");
      setBillDate(invoiceBill.billDate || invoiceBill.dueDate || todayIso);
      setDueDate(invoiceBill.dueDate || todayIso);
      setTotalAmount(String(invoiceBill.totalAmount));
      setGstRatePct(String(invoiceBill.gstRatePct ?? 0));
      setPayMode(invoiceBill.partialMode || "CASH");
      setPayDate(todayIso);
      setPayNote("");
      const dueNow = Math.max(0, ledger?.balanceDue ?? 0);
      setPayAmount(dueNow > 0 ? String(dueNow) : "");
      setTab(dueNow > 0 ? "payment" : "edit");
    }
    // Only reset draft inputs when switching to a different bill, not when recording an installment on the open bill.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBill?.kind, selectedBill?.id]);

  if (!selectedBill || (!posBill && !invoiceBill) || !ledger) return null;

  const billNo = posBill ? posBill.billNumber : invoiceBill!.invoiceNumber;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                  posBill
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-slate-700 border border-slate-200"
                }`}
              >
                {posBill ? "POS Bill" : "Customer Bill"}
              </span>
              <span className="font-mono text-xs font-extrabold text-slate-900">{billNo}</span>
            </div>
            <h3 className="font-bold text-slate-950 text-base mt-1">{partyName || "Bill Manager"}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Box Summary */}
        <div className="grid grid-cols-3 gap-2 mt-3 text-center text-[11px]">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block text-[10px]">Total Bill</span>
            <b className="text-slate-950 text-sm tabular-nums">₹{ledger.totalAmount.toLocaleString("en-IN")}</b>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-emerald-700 block text-[10px]">Total Paid</span>
            <b className="text-emerald-800 text-sm tabular-nums">₹{ledger.totalPaid.toLocaleString("en-IN")}</b>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-amber-900 block text-[10px]">Udhar / Left</span>
            <b className="text-amber-950 text-sm tabular-nums">₹{ledger.balanceDue.toLocaleString("en-IN")}</b>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mt-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab("payment")}
            className={`py-2 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 transition ${
              tab === "payment" ? "bg-slate-950 text-white shadow-xs" : "text-slate-600 hover:bg-white/70"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isSimpleMode ? "Payment History & Jama" : "Payments & Ledger"}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("edit")}
            className={`py-2 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 transition ${
              tab === "edit" ? "bg-slate-950 text-white shadow-xs" : "text-slate-600 hover:bg-white/70"
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit / Delete Bill</span>
          </button>
        </div>

        {tab === "payment" ? (
          <div className="mt-4 space-y-4 text-xs">
            {/* Add Installment Form */}
            {ledger.balanceDue > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Math.abs(Number(payAmount) || 0);
                  if (amt <= 0) return;
                  onAddBillPayment({
                    kind: selectedBill.kind,
                    id: selectedBill.id,
                    amount: amt,
                    mode: payMode,
                    date: payDate || todayIso,
                    note: payNote.trim() || "Installment received",
                  });
                  setPayAmount("");
                  setPayNote("");
                }}
                className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-emerald-950">
                    {isSimpleMode ? "+ Add Jama / Installment" : "+ Record Installment Payment"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(ledger.balanceDue))}
                    className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  >
                    Fill Due ₹{ledger.balanceDue.toLocaleString("en-IN")}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-emerald-900 mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 5000"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white font-bold text-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-emerald-900 mb-1">Mode</label>
                    <ModernSelect
                      value={payMode}
                      onChange={(e) => setPayMode(e.target.value as "CASH" | "UPI" | "CARD")}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white font-semibold"
                    >
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="CARD">Card / Bank</option>
                    </ModernSelect>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-emerald-900 mb-1">Date *</label>
                    <input
                      type="date"
                      required
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-white font-semibold"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Optional note (e.g. 2nd installment via GPay)"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-emerald-200 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 inline-flex items-center gap-1 shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </form>
            )}

            {/* Date-Wise Payment History */}
            <div className="rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>Date-Wise Payment History</span>
                </span>
                <span className="text-[10.5px] font-bold text-slate-500">{ledger.rows.length} entries</span>
              </div>
              {ledger.rows.length === 0 ? (
                <div className="p-5 text-center text-slate-500">
                  No payments received yet — full ₹{ledger.totalAmount.toLocaleString("en-IN")} is due.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {ledger.rows.map((r) => (
                    <div key={r.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{r.date}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {r.mode}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{r.note}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-emerald-700 tabular-nums">
                          -₹{r.amount.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] font-bold text-amber-800 tabular-nums">
                          {r.runningDueAfter > 0 ? `Left ₹${r.runningDueAfter.toLocaleString("en-IN")}` : "Settled ✓"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveBillEdit({
                kind: selectedBill.kind,
                id: selectedBill.id,
                partyName: partyName.trim() || "Walk-In Customer",
                phone: phone.trim(),
                itemsSummary: itemsSummary.trim() || "Bill items",
                billDate: billDate || todayIso,
                dueDate: dueDate || billDate || todayIso,
                totalAmount: Math.max(0, Number(totalAmount) || 0),
                gstRatePct: Math.max(0, Number(gstRatePct) || 0),
              });
            }}
            className="mt-4 space-y-3 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer / Party Name *</label>
                <input
                  type="text"
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Items / Work Description</label>
              <input
                type="text"
                value={itemsSummary}
                onChange={(e) => setItemsSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bill Date *</label>
                <input
                  type="date"
                  required
                  value={billDate}
                  onChange={(e) => setBillDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                />
              </div>
              {selectedBill.kind === "invoice" && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-semibold"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Total Bill (₹) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-extrabold text-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">GST %</label>
                <ModernSelect
                  value={gstRatePct}
                  onChange={(e) => setGstRatePct(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="0">0%</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </ModernSelect>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
              {userRole === "owner" ? (
                <button
                  type="button"
                  onClick={() => onDeleteBill(selectedBill.kind, selectedBill.id, billNo)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Bill</span>
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">Only Owner can delete bills</span>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-950 text-white font-bold hover:bg-slate-800"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

