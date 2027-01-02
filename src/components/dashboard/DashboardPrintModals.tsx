"use client";

import React, { useState } from "react";
import { Building2, Mic, Printer, Send, Smartphone, X } from "lucide-react";
import {
  MockState,
  buildStaffPaymentLedger,
  buildStaffThekaTracker,
  formatLedgerDate,
} from "@/lib/data/mock-db";
import { getEffectivePurchaseLines } from "@/lib/dashboard/purchase-stock-helpers";
import { StaffAttendanceSummary } from "@/components/dashboard/MidAttendanceView";
import {
  buildBillPaymentLedger,
  formatBillLedgerForWhatsApp,
  printReceiptArea,
} from "@/lib/dashboard/billing-helpers";

export interface DashboardPrintModalsProps {
  selectedInvoiceForBill: MockState["sales"][0] | null;
  setSelectedInvoiceForBill: React.Dispatch<React.SetStateAction<MockState["sales"][0] | null>>;
  selectedPoForBill: MockState["purchases"][0] | null;
  setSelectedPoForBill: React.Dispatch<React.SetStateAction<MockState["purchases"][0] | null>>;
  selectedStaffForPayslip: MockState["staff"][0] | null;
  setSelectedStaffForPayslip: React.Dispatch<React.SetStateAction<MockState["staff"][0] | null>>;
  isVoiceModalOpen: boolean;
  setIsVoiceModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  data: MockState;
  isSimpleMode: boolean;
  currentYearMonth: string;
  daysInCurrentMonth: number;
  getStaffAttendanceSummary: (st: MockState["staff"][0], yearMonth?: string) => StaffAttendanceSummary;
  setChatInput: React.Dispatch<React.SetStateAction<string>>;
}

export const DashboardPrintModals: React.FC<DashboardPrintModalsProps> = ({
  selectedInvoiceForBill,
  setSelectedInvoiceForBill,
  selectedPoForBill,
  setSelectedPoForBill,
  selectedStaffForPayslip,
  setSelectedStaffForPayslip,
  isVoiceModalOpen,
  setIsVoiceModalOpen,
  data,
  isSimpleMode,
  currentYearMonth,
  daysInCurrentMonth,
  getStaffAttendanceSummary,
  setChatInput,
}) => {
  const [invPrintSize, setInvPrintSize] = useState<"a4" | "thermal-80" | "thermal-58">("a4");

  const handlePrintInvoiceReceipt = printReceiptArea;

  const invoiceLedger = selectedInvoiceForBill
    ? buildBillPaymentLedger({
        totalAmount: selectedInvoiceForBill.totalAmount,
        paidAmount: selectedInvoiceForBill.paidAmount,
        paymentHistory: selectedInvoiceForBill.paymentHistory,
        billDate: selectedInvoiceForBill.billDate,
        dueDate: selectedInvoiceForBill.dueDate,
        partialMode: selectedInvoiceForBill.partialMode,
        partialPaidDate: selectedInvoiceForBill.partialPaidDate,
        paymentStatus: selectedInvoiceForBill.paymentStatus,
        retentionHeld: selectedInvoiceForBill.retentionHeld,
        retentionReleased: selectedInvoiceForBill.retentionReleased,
        tdsDeducted: selectedInvoiceForBill.tdsDeducted,
      })
    : null;

  return (
    <>
      {/* 1. PRINTABLE GST TAX INVOICE BILL MODAL */}
      {selectedInvoiceForBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className={`bg-white rounded-2xl w-full p-5 sm:p-8 shadow-2xl border border-slate-200 text-slate-900 my-8 ${invPrintSize === "a4" ? "max-w-3xl" : "max-w-md"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  {selectedInvoiceForBill.taxGst > 0 ? "GST Tax Invoice" : "Sales Bill"}
                </span>
                <span className="text-xs text-slate-500">#{selectedInvoiceForBill.invoiceNumber}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
                  {(
                    [
                      { key: "a4", label: "A4" },
                      { key: "thermal-80", label: "80mm" },
                      { key: "thermal-58", label: "58mm" },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.key}
                      type="button"
                      onClick={() => setInvPrintSize(sz.key)}
                      className={`px-2 py-1 rounded-md transition ${
                        invPrintSize === sz.key ? "bg-slate-900 text-white shadow-2xs" : "text-slate-600 hover:bg-white/70"
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `*${data.businessProfile?.companyName || "DAMMERZ Business Management Application"} — ${
                      selectedInvoiceForBill.taxGst > 0 ? "GST Tax Invoice" : "Bill / Invoice"
                    }*\nInvoice No: ${selectedInvoiceForBill.invoiceNumber}${
                      selectedInvoiceForBill.clientBusinessName
                        ? `\nBuyer Firm: ${selectedInvoiceForBill.clientBusinessName}`
                        : ""
                    }\nCustomer: ${selectedInvoiceForBill.clientName}${
                      selectedInvoiceForBill.clientGstin
                        ? `\nBuyer GSTIN: ${selectedInvoiceForBill.clientGstin}`
                        : ""
                    }${
                      selectedInvoiceForBill.clientAddress
                        ? `\nAddress: ${selectedInvoiceForBill.clientAddress}`
                        : ""
                    }\n${
                      selectedInvoiceForBill.itemsSummary || selectedInvoiceForBill.workDescription
                        ? `Items: ${selectedInvoiceForBill.itemsSummary || selectedInvoiceForBill.workDescription}\n`
                        : ""
                    }Base: ₹${selectedInvoiceForBill.amount.toLocaleString("en-IN")}\n${
                      selectedInvoiceForBill.taxGst > 0
                        ? `GST (${
                            selectedInvoiceForBill.gstRatePct !== undefined
                              ? selectedInvoiceForBill.gstRatePct
                              : selectedInvoiceForBill.amount > 0
                                ? Math.round((selectedInvoiceForBill.taxGst / selectedInvoiceForBill.amount) * 100)
                                : 18
                          }%): ₹${selectedInvoiceForBill.taxGst.toLocaleString("en-IN")}`
                        : "GST: 0% Non-GST (₹0)"
                    }\n*Total Amount: ₹${selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}*${
                      (selectedInvoiceForBill.paidAmount || 0) > 0 && selectedInvoiceForBill.paymentStatus !== "paid"
                        ? `\nPaid Now${selectedInvoiceForBill.partialMode ? ` (${selectedInvoiceForBill.partialMode}${selectedInvoiceForBill.partialPaidDate ? ` on ${selectedInvoiceForBill.partialPaidDate}` : ""})` : ""}: ₹${(selectedInvoiceForBill.paidAmount || 0).toLocaleString("en-IN")}\n*Credit / Balance Due: ₹${Math.max(0, selectedInvoiceForBill.totalAmount - (selectedInvoiceForBill.paidAmount || 0)).toLocaleString("en-IN")}*`
                        : ""
                    }${
                      invoiceLedger ? formatBillLedgerForWhatsApp(invoiceLedger.rows) : ""
                    }\nStatus: ${selectedInvoiceForBill.paymentStatus.toUpperCase()}${selectedInvoiceForBill.billDate ? ` (Bill Date: ${selectedInvoiceForBill.billDate})` : ""} (Due: ${selectedInvoiceForBill.dueDate})`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shadow-sm"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send on WhatsApp</span>
                </a>
                <button
                  onClick={handlePrintInvoiceReceipt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print ({invPrintSize === "a4" ? "A4" : invPrintSize === "thermal-58" ? "58mm" : "80mm"})</span>
                </button>
                <button
                  onClick={() => setSelectedInvoiceForBill(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {invPrintSize !== "a4" ? (
              <div
                id="crm-receipt-print-area"
                data-print-size={invPrintSize}
                className={`mt-4 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 font-mono text-slate-800 space-y-2.5 mx-auto ${
                  invPrintSize === "thermal-58" ? "max-w-[240px] p-3 text-[10px]" : "max-w-[330px] p-4 text-[11px]"
                }`}
              >
                <div className="text-center border-b border-dashed border-slate-300 pb-2">
                  <div className="font-extrabold text-sm text-slate-950 uppercase">
                    {data.businessProfile?.companyName || "DAMMERZ"}
                  </div>
                  {(data.businessProfile?.city || data.businessProfile?.phone) && (
                    <div className="text-[10px] text-slate-500">
                      {[data.businessProfile?.city, data.businessProfile?.phone].filter(Boolean).join(" • ")}
                    </div>
                  )}
                  <div className="font-bold text-slate-700 mt-0.5">
                    {selectedInvoiceForBill.taxGst > 0 ? "TAX INVOICE" : "SALES BILL"}
                  </div>
                </div>
                <div className="flex justify-between">
                  <span>Bill: <b>{selectedInvoiceForBill.invoiceNumber}</b></span>
                  <span>Date: {selectedInvoiceForBill.billDate || selectedInvoiceForBill.dueDate}</span>
                </div>
                <div>
                  Customer: <b>{selectedInvoiceForBill.clientBusinessName || selectedInvoiceForBill.clientName}</b>
                  {selectedInvoiceForBill.clientPhone ? ` (${selectedInvoiceForBill.clientPhone})` : ""}
                </div>
                <div className="border-t border-b border-dashed border-slate-300 py-2 space-y-1">
                  {selectedInvoiceForBill.lineItems && selectedInvoiceForBill.lineItems.length > 0 ? (
                    selectedInvoiceForBill.lineItems.map((li, i) => (
                      <div key={i} className="flex justify-between gap-2">
                        <span>{li.quantity} {li.unit} × {li.name}</span>
                        <b className="shrink-0">₹{Math.round(li.quantity * li.unitPrice).toLocaleString("en-IN")}</b>
                      </div>
                    ))
                  ) : (
                    <div>{selectedInvoiceForBill.itemsSummary || selectedInvoiceForBill.workDescription || selectedInvoiceForBill.siteName}</div>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span>Base Value:</span>
                    <span>₹{selectedInvoiceForBill.amount.toLocaleString("en-IN")}</span>
                  </div>
                  {selectedInvoiceForBill.taxGst > 0 ? (() => {
                    const effR =
                      selectedInvoiceForBill.gstRatePct !== undefined
                        ? selectedInvoiceForBill.gstRatePct
                        : selectedInvoiceForBill.amount > 0
                          ? Math.round((selectedInvoiceForBill.taxGst / selectedInvoiceForBill.amount) * 100)
                          : 18;
                    const halfR = effR / 2;
                    return (
                      <div className="flex justify-between">
                        <span>GST {effR}% ({halfR}%+{halfR}%):</span>
                        <span>₹{selectedInvoiceForBill.taxGst.toLocaleString("en-IN")}</span>
                      </div>
                    );
                  })() : (
                    <div className="flex justify-between text-slate-500">
                      <span>GST (0% Non-GST):</span>
                      <span>₹0</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-sm border-t border-slate-300 pt-1">
                    <span>TOTAL:</span>
                    <span>₹{selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-700">
                    <span>Paid (Jama):</span>
                    <span>₹{(invoiceLedger?.totalPaid ?? 0).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-amber-800">
                    <span>Udhar Left:</span>
                    <span>₹{(invoiceLedger?.balanceDue ?? 0).toLocaleString("en-IN")}</span>
                  </div>
                </div>
                {invoiceLedger && invoiceLedger.rows.length > 0 && (
                  <div className="border-t border-dashed border-slate-300 pt-2 space-y-1 text-[10px]">
                    <div className="font-bold uppercase">Payment History:</div>
                    {invoiceLedger.rows.map((r) => (
                      <div key={r.id} className="flex justify-between gap-1">
                        <span className="truncate">{r.date} ({r.mode})</span>
                        <span className="shrink-0">-₹{r.amount.toLocaleString("en-IN")} → ₹{r.runningDueAfter.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="text-center text-[9.5px] text-slate-400 pt-1.5 border-t border-dashed border-slate-300">
                  Thank you for your business!
                </div>
              </div>
            ) : (
            <div id="crm-receipt-print-area" data-print-size="a4" className="mt-6 font-sans">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-slate-300">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-bold text-sm">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-xl tracking-tight text-slate-950 uppercase">
                      {data.businessProfile?.companyName || "Dammerz Business Management Application"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 font-medium">
                    {data.businessProfile?.industryCategory || "Business Billing & Operations"}
                  </p>
                  {data.businessProfile?.address && (
                    <p className="text-xs text-slate-600 mt-0.5 max-w-sm">
                      {data.businessProfile.address}
                    </p>
                  )}
                  <p className="text-xs text-slate-500">
                    {[data.businessProfile?.city, data.businessProfile?.state].filter(Boolean).join(", ") || "India"}
                    {data.businessProfile?.phone ? ` • ${data.businessProfile.phone}` : ""}
                  </p>
                  {data.businessProfile?.gstin && (
                    <p className="text-xs font-mono text-slate-700 mt-1">
                      <b>Seller GSTIN:</b> {data.businessProfile.gstin}
                    </p>
                  )}
                </div>
                <div className="sm:text-right">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    {selectedInvoiceForBill.taxGst > 0 ? "TAX INVOICE" : "SALES BILL"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">(Original for Recipient)</p>
                  <div className="mt-3 text-xs space-y-1">
                    <p>
                      <b>Invoice No:</b> <span className="font-mono">{selectedInvoiceForBill.invoiceNumber}</span>
                    </p>
                    <p>
                      <b>Invoice Date:</b> {selectedInvoiceForBill.billDate || new Date().toLocaleDateString("en-IN")}
                    </p>
                    <p>
                      <b>Due Date:</b> {selectedInvoiceForBill.dueDate}
                    </p>
                    <p>
                      <b>Status:</b>{" "}
                      <span className="capitalize font-semibold text-emerald-700">
                        {selectedInvoiceForBill.paymentStatus}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 py-6 border-b border-slate-200 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mb-1">
                    Billed To (Buyer / Party Details):
                  </p>
                  {selectedInvoiceForBill.clientBusinessName ? (
                    <>
                      <p className="font-extrabold text-slate-950 text-sm uppercase">
                        {selectedInvoiceForBill.clientBusinessName}
                      </p>
                      <p className="text-slate-700 font-medium">
                        Attn: {selectedInvoiceForBill.clientName}
                      </p>
                    </>
                  ) : (
                    <p className="font-bold text-slate-950 text-sm">{selectedInvoiceForBill.clientName}</p>
                  )}
                  {selectedInvoiceForBill.clientAddress && (
                    <p className="text-slate-600 leading-relaxed">
                      <b>Address:</b> {selectedInvoiceForBill.clientAddress}
                    </p>
                  )}
                  {selectedInvoiceForBill.clientPhone && (
                    <p className="text-slate-600">
                      <b>Phone:</b> {selectedInvoiceForBill.clientPhone}
                    </p>
                  )}
                  {selectedInvoiceForBill.clientGstin && (
                    <p className="font-mono text-slate-800 pt-0.5">
                      <b>Buyer GSTIN:</b> {selectedInvoiceForBill.clientGstin}
                    </p>
                  )}
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <p className="font-bold text-slate-500 uppercase tracking-wider text-[10px] mb-1">
                    {data.businessProfile?.accountType === "product_based"
                      ? "Dispatched From / Branch:"
                      : "Project Site / Branch:"}
                  </p>
                  <p className="font-bold text-slate-950 text-sm">{selectedInvoiceForBill.siteName}</p>
                  <p className="text-slate-600">
                    {data.businessProfile?.accountType === "product_based"
                      ? "Material Supply & Goods Billing"
                      : "Civil Construction & Structural Works"}
                  </p>
                  {data.businessProfile?.address && (
                    <p className="text-slate-500 text-[11px]">{data.businessProfile.address}</p>
                  )}
                </div>
              </div>

              {(() => {
                const effGstRate =
                  selectedInvoiceForBill.gstRatePct !== undefined
                    ? selectedInvoiceForBill.gstRatePct
                    : selectedInvoiceForBill.taxGst > 0 && selectedInvoiceForBill.amount > 0
                      ? Math.round((selectedInvoiceForBill.taxGst / selectedInvoiceForBill.amount) * 100)
                      : 0;
                const halfGst = effGstRate / 2;
                const cgstVal = Math.round(selectedInvoiceForBill.taxGst / 2);
                const sgstVal = selectedInvoiceForBill.taxGst - cgstVal;
                const descTitle =
                  selectedInvoiceForBill.itemsSummary ||
                  selectedInvoiceForBill.workDescription ||
                  (data.businessProfile?.accountType === "product_based"
                    ? `Billed Material / Order Supply (${selectedInvoiceForBill.invoiceNumber})`
                    : "Running Account (RA) Billing for Project Works & Material Supply");

                return (
                  <>
                    <div className="py-6 border-b border-slate-200 overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[500px]">
                        <thead className="border-b border-slate-300 text-slate-600 uppercase font-semibold">
                          <tr>
                            <th className="py-2.5">#</th>
                            <th className="py-2.5">Description of Goods / Works</th>
                            <th className="py-2.5 text-right">Base Value (INR)</th>
                            <th className="py-2.5 text-right">CGST ({halfGst}%)</th>
                            <th className="py-2.5 text-right">SGST ({halfGst}%)</th>
                            <th className="py-2.5 text-right">Total (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-800">
                          {selectedInvoiceForBill.lineItems && selectedInvoiceForBill.lineItems.length > 0 ? (
                            selectedInvoiceForBill.lineItems.map((li, idx) => {
                              const lineBase = Math.round(li.quantity * li.unitPrice);
                              const lineTax = effGstRate > 0 ? Math.round((lineBase * effGstRate) / 100) : 0;
                              const lineCgst = Math.round(lineTax / 2);
                              const lineSgst = lineTax - lineCgst;
                              return (
                                <tr key={`${li.inventoryItemId}-${idx}`}>
                                  <td className="py-3 font-medium">{idx + 1}</td>
                                  <td className="py-3 font-semibold text-slate-950">
                                    {li.name}
                                    <span className="block text-[11px] text-slate-500 font-normal mt-0.5">
                                      {li.quantity} {li.unit} × ₹{li.unitPrice.toLocaleString("en-IN")}/{li.unit}
                                    </span>
                                  </td>
                                  <td className="py-3 text-right font-medium">₹{lineBase.toLocaleString("en-IN")}</td>
                                  <td className="py-3 text-right text-slate-600">₹{lineCgst.toLocaleString("en-IN")}</td>
                                  <td className="py-3 text-right text-slate-600">₹{lineSgst.toLocaleString("en-IN")}</td>
                                  <td className="py-3 text-right font-bold text-slate-950">
                                    ₹{(lineBase + lineTax).toLocaleString("en-IN")}
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td className="py-3 font-medium">1</td>
                              <td className="py-3 font-semibold text-slate-950">
                                {descTitle}
                                <span className="block text-[11px] text-slate-500 font-normal mt-0.5">
                                  {selectedInvoiceForBill.siteName}
                                </span>
                              </td>
                              <td className="py-3 text-right font-medium">
                                ₹{selectedInvoiceForBill.amount.toLocaleString("en-IN")}
                              </td>
                              <td className="py-3 text-right text-slate-600">
                                ₹{cgstVal.toLocaleString("en-IN")}
                              </td>
                              <td className="py-3 text-right text-slate-600">
                                ₹{sgstVal.toLocaleString("en-IN")}
                              </td>
                              <td className="py-3 text-right font-bold text-slate-950">
                                ₹{selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-xs">
                      <div>
                        <p className="font-bold text-slate-800 mb-1">Business Contact &amp; Remittance:</p>
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-700 space-y-1">
                          <p>
                            Beneficiary: <b>{data.businessProfile?.companyName || "Dammerz Business Management Application"}</b>
                          </p>
                          {data.businessProfile?.ownerName && (
                            <p>
                              Owner / Contact: <b>{data.businessProfile.ownerName}</b>
                            </p>
                          )}
                          {data.businessProfile?.phone && (
                            <p>
                              Phone / UPI: <b>{data.businessProfile.phone}</b>
                            </p>
                          )}
                          {data.businessProfile?.email && (
                            <p>
                              Email: <b>{data.businessProfile.email}</b>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-slate-600">
                          <span>Taxable Subtotal:</span>
                          <span>₹{selectedInvoiceForBill.amount.toLocaleString("en-IN")}</span>
                        </div>
                        {selectedInvoiceForBill.taxGst > 0 ? (
                          <>
                            <div className="flex justify-between text-slate-600">
                              <span>CGST ({halfGst}%):</span>
                              <span>₹{cgstVal.toLocaleString("en-IN")}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>SGST ({halfGst}%):</span>
                              <span>₹{sgstVal.toLocaleString("en-IN")}</span>
                            </div>
                          </>
                        ) : (
                          <div className="flex justify-between text-slate-500">
                            <span>GST Tax (0% Non-GST / Exempt):</span>
                            <span>₹0</span>
                          </div>
                        )}
                        <div className="flex justify-between items-baseline pt-2 border-t border-slate-300 font-bold text-base text-slate-950">
                          <span>Total Invoice Value:</span>
                          <span className="text-xl text-blue-700">
                            ₹{selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}
                          </span>
                        </div>
                        {(selectedInvoiceForBill.paidAmount || 0) > 0 && selectedInvoiceForBill.paymentStatus !== "paid" && (
                          <div className="pt-2 border-t border-dashed border-amber-300 space-y-1 text-xs">
                            <div className="flex justify-between font-bold text-emerald-700">
                              <span>
                                Paid Now (Jama
                                {selectedInvoiceForBill.partialMode ? ` · ${selectedInvoiceForBill.partialMode}` : ""}
                                {selectedInvoiceForBill.partialPaidDate ? ` · ${selectedInvoiceForBill.partialPaidDate}` : ""}
                                ):
                              </span>
                              <span>-₹{(selectedInvoiceForBill.paidAmount || 0).toLocaleString("en-IN")}</span>
                            </div>
                            <div className="flex justify-between font-extrabold text-amber-800">
                              <span>Balance Credit / Udhar Due:</span>
                              <span>
                                ₹{Math.max(0, selectedInvoiceForBill.totalAmount - (selectedInvoiceForBill.paidAmount || 0)).toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>
                        )}
                  {((selectedInvoiceForBill.retentionHeld || 0) > 0 || (selectedInvoiceForBill.tdsDeducted || 0) > 0) && (
                    <div className="pt-2 border-t border-dashed border-slate-200 space-y-1 text-xs">
                      {(selectedInvoiceForBill.retentionHeld || 0) > 0 && (
                        <div className="flex justify-between text-amber-800">
                          <span>
                            Less: Retention Escrow{" "}
                            {selectedInvoiceForBill.retentionReleased ? "(Released)" : "(Held for DLP)"}:
                          </span>
                          <span>
                            {selectedInvoiceForBill.retentionReleased
                              ? "₹0"
                              : `-₹${(selectedInvoiceForBill.retentionHeld || 0).toLocaleString("en-IN")}`}
                          </span>
                        </div>
                      )}
                      {(selectedInvoiceForBill.tdsDeducted || 0) > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>Less: Client TDS Deducted (u/s 194C/194J):</span>
                          <span>-₹{(selectedInvoiceForBill.tdsDeducted || 0).toLocaleString("en-IN")}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-extrabold text-emerald-800 pt-1">
                        <span>Net Remittable Amount:</span>
                        <span>
                          ₹
                          {Math.max(
                            0,
                            selectedInvoiceForBill.totalAmount -
                              (!selectedInvoiceForBill.retentionReleased ? selectedInvoiceForBill.retentionHeld || 0 : 0) -
                              (selectedInvoiceForBill.tdsDeducted || 0)
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {invoiceLedger && invoiceLedger.rows.length > 0 && (
                <div className="mt-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70 text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">
                      Date-Wise Payment History &amp; Balance
                    </span>
                    <span className="text-[11px] font-bold text-slate-600">
                      {invoiceLedger.rows.length} payment{invoiceLedger.rows.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-200/80">
                    {invoiceLedger.rows.map((r) => (
                      <div key={r.id} className="py-1.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900">{r.date}</span>
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                            {r.mode}
                          </span>
                          <span className="ml-2 text-slate-500">{r.note}</span>
                        </div>
                        <div className="text-right tabular-nums">
                          <span className="font-extrabold text-emerald-700">-₹{r.amount.toLocaleString("en-IN")}</span>
                          <span className="ml-2 text-[11px] font-bold text-amber-800">
                            {r.runningDueAfter > 0 ? `Left ₹${r.runningDueAfter.toLocaleString("en-IN")}` : "Settled ✓"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
                  </>
                );
              })()}

              <div className="pt-6 flex justify-between items-end text-xs text-slate-500">
                <div>
                  <p className="font-semibold text-slate-700">Terms &amp; Conditions:</p>
                  <p className="text-[11px] mt-0.5">1. Payment to be remitted within agreed milestone terms.</p>
                  <p className="text-[11px]">2. Standard GST input tax credit available under SAC 9954.</p>
                </div>
                <div className="text-right">
                  <div className="h-12 border-b border-slate-300 w-44 ml-auto mb-2 flex items-end justify-center">
                    <span className="text-[10px] text-slate-400 italic font-mono">[Digitally Signed]</span>
                  </div>
                  <p className="font-bold text-slate-900">
                    For {data.businessProfile?.companyName || "Authorized Issuer"}
                  </p>
                  <p className="text-[11px]">Authorized Signatory</p>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PRINTABLE PURCHASE ORDER (PO) SLIP MODAL */}
      {selectedPoForBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 text-slate-900 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                  Purchase Order
                </span>
                <span className="text-xs text-slate-500">#{selectedPoForBill.poNumber}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setSelectedPoForBill(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-6 font-sans text-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-3 pb-4 border-b border-slate-200">
                <div>
                  <h3 className="font-bold text-base text-slate-950 uppercase">
                    {data.businessProfile?.companyName || "Dammerz Business Management Application"}
                  </h3>
                  <p className="text-slate-500">Procurement &amp; Material Dispatch Slip</p>
                  {data.businessProfile?.gstin && (
                    <p className="font-mono text-slate-600 mt-1">GSTIN: {data.businessProfile.gstin}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-sm text-slate-900">PO: {selectedPoForBill.poNumber}</p>
                  <p className="text-slate-600 font-semibold mt-0.5">
                    Order Date:{" "}
                    {selectedPoForBill.purchaseDate
                      ? formatLedgerDate(selectedPoForBill.purchaseDate)
                      : formatLedgerDate(new Date().toISOString().split("T")[0])}
                  </p>
                  {selectedPoForBill.category && (
                    <p className="text-[11px] text-slate-500 mt-0.5">Category: {selectedPoForBill.category}</p>
                  )}
                  <p className="text-slate-700 mt-1">
                    Delivery: <b>{selectedPoForBill.deliveryStatus.toUpperCase()}</b>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Vendor Details:</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedPoForBill.vendorName}</p>
                  <p className="font-mono text-slate-600 mt-1">GSTIN: {selectedPoForBill.vendorGstin}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Destination Site:</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedPoForBill.siteName}</p>
                  <p className="text-slate-600 mt-1">To the Attention of: Site In-Charge / Storekeeper</p>
                </div>
              </div>

              <div className="py-4 border-b border-slate-200 overflow-x-auto space-y-3">
                {(() => {
                  const poLines = getEffectivePurchaseLines(selectedPoForBill, data.inventory);
                  const paid =
                    selectedPoForBill.paymentStatus === "paid"
                      ? selectedPoForBill.totalAmount
                      : Math.min(selectedPoForBill.totalAmount, selectedPoForBill.paidAmount || 0);
                  const due = Math.max(0, selectedPoForBill.totalAmount - paid);
                  return (
                    <>
                      <table className="w-full text-left min-w-[320px]">
                        <thead className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                          <tr>
                            <th className="py-2">Item / Description</th>
                            <th className="py-2 text-right">Qty</th>
                            <th className="py-2 text-right">Rate (₹)</th>
                            <th className="py-2 text-right">Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {poLines.length > 0 ? (
                            poLines.map((line, idx) => {
                              const lineTotal =
                                line.quantity > 0 && line.unitCost > 0
                                  ? Math.round(line.quantity * line.unitCost)
                                  : selectedPoForBill.totalAmount;
                              return (
                                <tr key={`${line.name}-${idx}`}>
                                  <td className="py-2.5 font-semibold text-slate-900">
                                    {line.name}
                                    {line.category && (
                                      <span className="ml-1.5 text-[10px] font-medium text-slate-500">
                                        ({line.category})
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 text-right text-slate-700">
                                    {line.quantity > 0 ? `${line.quantity} ${line.unit || ""}` : "—"}
                                  </td>
                                  <td className="py-2.5 text-right text-slate-700">
                                    {line.unitCost > 0 ? `₹${line.unitCost.toLocaleString("en-IN")}` : "—"}
                                  </td>
                                  <td className="py-2.5 text-right font-bold text-slate-950">
                                    ₹{lineTotal.toLocaleString("en-IN")}
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td className="py-3 font-semibold text-slate-900" colSpan={3}>
                                {selectedPoForBill.itemsSummary}
                              </td>
                              <td className="py-3 text-right font-bold text-slate-950">
                                ₹{selectedPoForBill.totalAmount.toLocaleString("en-IN")}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                      <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-200 text-xs">
                        <div className="text-slate-600">
                          Payment: <b className="uppercase text-blue-700">{selectedPoForBill.paymentStatus.replace("_", " ")}</b>
                          {selectedPoForBill.lastPaymentDate && (
                            <span className="ml-2 text-slate-500">
                              (Last Paid: {formatLedgerDate(selectedPoForBill.lastPaymentDate)})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 font-bold tabular-nums">
                          <span>Total: ₹{selectedPoForBill.totalAmount.toLocaleString("en-IN")}</span>
                          <span className="text-emerald-700">Paid: ₹{paid.toLocaleString("en-IN")}</span>
                          {due > 0 && <span className="text-red-700">Balance Due: ₹{due.toLocaleString("en-IN")}</span>}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              <div className="pt-6 flex justify-between items-end text-slate-500">
                <p className="text-[11px]">Material to be received with physical tax invoice &amp; test certificates.</p>
                <div className="text-right">
                  <div className="h-10 border-b border-slate-300 w-36 ml-auto mb-1"></div>
                  <p className="font-bold text-slate-900">Procurement Officer</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2B. PRINTABLE LABOR WAGE BILL / SALARY SLIP MODAL */}
      {selectedStaffForPayslip && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-2xl w-full p-4 sm:p-8 shadow-2xl border border-slate-200 text-slate-900 my-0 sm:my-8 max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase truncate">
                  {isSimpleMode && selectedStaffForPayslip.salaryType === "theka"
                    ? "Project / Theka Payout Slip"
                    : selectedStaffForPayslip.dailyWage
                      ? "Daily Labor Wage Bill"
                      : "Monthly Salary Payslip"}
                </span>
                <span className="text-xs text-slate-500 shrink-0">ID #{selectedStaffForPayslip.id}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {(() => {
                  const slipStaff = selectedStaffForPayslip;
                  if (!slipStaff) return null;
                  const cal = getStaffAttendanceSummary(slipStaff);
                  const digits = String(slipStaff.phone || "").replace(/\D/g, "");
                  const waNum = digits.length === 10 ? `91${digits}` : digits;
                  const salaryPaid = slipStaff.salaryPaid || 0;
                  const ledger = buildStaffPaymentLedger(slipStaff, cal);
                  const rawBalance = ledger.rawLeft;
                  const balanceLabel =
                    rawBalance < 0
                      ? "Advance / Kharch Left (Recoverable)"
                      : "Balance Left";
                  const historyLines = ledger.entries
                    .slice(0, 12)
                    .map(
                      (p) =>
                        `  • ${p.formattedDate}${p.thekaNo ? ` [${p.thekaNo}]` : ""}: ${p.effectSign}Rs.${p.amount.toLocaleString("en-IN")} (${p.type === "kharch" ? "Kharch" : p.type === "overtime" ? "OT" : "Salary"}, ${p.paymentMode})${p.note ? ` - ${p.note}` : ""} → ${p.runningLeftAfter < 0 ? `Adv Left Rs.${Math.abs(p.runningLeftAfter).toLocaleString("en-IN")}` : `Left Rs.${p.runningLeftAfter.toLocaleString("en-IN")}`}`
                    );
                  const thekaTracker = buildStaffThekaTracker(slipStaff);
                  const thekaLines =
                    isSimpleMode && thekaTracker.jobs.length > 0
                      ? [
                          `\n*Theka History (${thekaTracker.jobs.length} jobs):*`,
                          ...thekaTracker.jobs.flatMap((job) => [
                            `• ${job.thekaNo} | ${job.formattedDate} | ${job.description} [${job.status.toUpperCase()}]: Rs.${job.amount.toLocaleString("en-IN")} | Paid/Kharch -Rs.${job.totalMinus.toLocaleString("en-IN")} | ${job.leftAmount < 0 ? `Adv Rs.${Math.abs(job.leftAmount).toLocaleString("en-IN")}` : `Left Rs.${job.leftAmount.toLocaleString("en-IN")}`}`,
                            ...job.payments.map(
                              (p) =>
                                `   ↳ ${p.formattedDate}: ${p.type === "kharch" ? "Kharch -" : p.type === "overtime" ? "OT +" : "Pay -"}Rs.${p.amount.toLocaleString("en-IN")} (${p.paymentMode}) → ${p.runningLeftAfter < 0 ? `Adv Rs.${Math.abs(p.runningLeftAfter).toLocaleString("en-IN")}` : p.runningLeftAfter === 0 ? "Settled" : `Left Rs.${p.runningLeftAfter.toLocaleString("en-IN")}`}`
                            ),
                          ]),
                        ]
                      : [];
                  const slipText = [
                    `*${data.businessProfile?.companyName || "Salary"} - ${slipStaff.salaryType === "theka" ? "Theka Payout Slip" : slipStaff.dailyWage ? "Wage Slip" : "Monthly Payslip"}*`,
                    `Employee: ${slipStaff.name} (#${slipStaff.id})`,
                    `Location: ${slipStaff.siteName}`,
                    slipStaff.salaryType !== "theka"
                      ? `Attendance (${currentYearMonth}): ${cal.effectiveDays}/${cal.daysInMonth} Days (${cal.present}P, ${cal.half}H, ${cal.absent}A)`
                      : "",
                    `Total Earned (+): Rs.${ledger.grossEarned.toLocaleString("en-IN")}`,
                    (slipStaff.overtimePay || 0) > 0 ? `  incl. Overtime (+): Rs.${(slipStaff.overtimePay || 0).toLocaleString("en-IN")}` : "",
                    cal.pfDeduction > 0 ? `PF Deduction (-): Rs.${cal.pfDeduction.toLocaleString("en-IN")}` : "",
                    cal.advancePaid > 0 ? `Kharch / Advance (-): Rs.${cal.advancePaid.toLocaleString("en-IN")}` : "",
                    salaryPaid > 0 ? `Salary Paid (-): Rs.${salaryPaid.toLocaleString("en-IN")}` : "",
                    `Total Minus (-): Rs.${ledger.totalMinus.toLocaleString("en-IN")}`,
                    `*${balanceLabel}: Rs.${Math.abs(rawBalance).toLocaleString("en-IN")}*`,
                    ...thekaLines,
                    historyLines.length > 0 ? `\n*Date-wise Kharch & Salary Ledger:*\n${historyLines.join("\n")}` : "",
                  ]
                    .filter(Boolean)
                    .join("\n");
                  return (
                    <a
                      href={waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(slipText)}` : `https://wa.me/?text=${encodeURIComponent(slipText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>WhatsApp Slip</span>
                    </a>
                  );
                })()}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                <button
                  onClick={() => setSelectedStaffForPayslip(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 sm:mt-6 font-sans text-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-3 pb-4 border-b border-slate-300">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-slate-900 shrink-0" />
                    <span className="font-extrabold text-base sm:text-lg text-slate-950 uppercase break-words">
                      {data.businessProfile?.companyName || "Dammerz Business Management Application"}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">Labor &amp; Staff Payroll Voucher (India Region)</p>
                  <p className="text-slate-500 font-mono text-[11px]">
                    Location: {selectedStaffForPayslip.siteName}
                  </p>
                </div>
                <div className="sm:text-right shrink-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    {isSimpleMode && selectedStaffForPayslip.salaryType === "theka"
                      ? "PROJECT / THEKA PAYOUT VOUCHER"
                      : selectedStaffForPayslip.dailyWage
                        ? "LABOR WAGE DISBURSEMENT"
                        : "SALARY PAYSLIP"}
                  </h3>
                  <p className="text-slate-500 mt-0.5">
                    Pay Period: {(() => {
                      const [yr, mo] = currentYearMonth.split("-").map(Number);
                      return new Date(Date.UTC(yr || 2026, (mo || 1) - 1, 1)).toLocaleString("en-IN", {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      });
                    })()}
                  </p>
                  <p className="font-mono text-slate-700 mt-0.5">Date: {new Date().toLocaleDateString("en-IN")}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 py-4 border-b border-slate-200">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Beneficiary Name:</p>
                  <p className="font-bold text-slate-950 text-sm">{selectedStaffForPayslip.name}</p>
                  <p className="text-slate-600">Trade: <b>{selectedStaffForPayslip.trade}</b></p>
                  <p className="font-mono text-slate-500">Phone: {selectedStaffForPayslip.phone}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Employment Details:</p>
                  <p className="text-slate-700">Category: <b className="capitalize">{selectedStaffForPayslip.roleType.replace("_", " ")}</b></p>
                  <p className="text-slate-700">
                    {data.businessProfile?.accountType === "product_based" ? "Assigned Location:" : "Assigned Site:"}{" "}
                    <b>{selectedStaffForPayslip.siteName}</b>
                  </p>
                  {(() => {
                    const slipStaff = selectedStaffForPayslip;
                    if (!slipStaff) return null;
                    const cal = getStaffAttendanceSummary(slipStaff);
                    return (
                      <p className="text-slate-700">
                        Attendance ({currentYearMonth}):{" "}
                        <span className="text-emerald-700 font-bold">
                          {cal.effectiveDays} / {cal.daysInMonth} Days ({cal.present}P, {cal.half}H, {cal.absent}A)
                        </span>
                      </p>
                    );
                  })()}
                </div>
              </div>

              <div className="py-4 border-b border-slate-200 overflow-x-auto">
                <table className="w-full text-left min-w-[320px]">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2">Description</th>
                      <th className="py-2 text-center">Unit / Rate</th>
                      <th className="py-2 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {isSimpleMode && selectedStaffForPayslip.salaryType === "theka" ? (
                      <>
                        {(selectedStaffForPayslip.thekaAmount || 0) > 0 && (
                          <tr>
                            <td className="py-2.5 font-medium">
                              Project / Theka Contract: {selectedStaffForPayslip.thekaTitle || "Custom Work"}
                            </td>
                            <td className="py-2.5 text-center text-slate-500">Fixed Contract</td>
                            <td className="py-2.5 text-right font-semibold">
                              ₹{(selectedStaffForPayslip.thekaAmount || 0).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        )}
                        {(selectedStaffForPayslip.thekaEntries || []).map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-2 font-medium">
                              {entry.description} <span className="text-[10px] text-slate-400">({entry.date})</span>
                            </td>
                            <td className="py-2 text-center text-slate-500">Custom Theka</td>
                            <td className="py-2 text-right font-semibold">
                              ₹{entry.amount.toLocaleString("en-IN")}
                            </td>
                          </tr>
                        ))}
                      </>
                    ) : selectedStaffForPayslip.dailyWage ? (
                      <tr>
                        <td className="py-2.5 font-medium">Present Working Days (Calendar)</td>
                        <td className="py-2.5 text-center">
                          {getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} Days @ ₹{selectedStaffForPayslip.dailyWage}/day
                        </td>
                        <td className="py-2.5 text-right font-semibold">
                          ₹{getStaffAttendanceSummary(selectedStaffForPayslip).baseEarned.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ) : (
                      <>
                        <tr>
                          <td className="py-2.5 font-medium">Pro-Rata Salary (Present Basis)</td>
                          <td className="py-2.5 text-center">
                            {getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} / {daysInCurrentMonth} Days (Base: ₹{(selectedStaffForPayslip.monthlySalary || 45000).toLocaleString("en-IN")})
                          </td>
                          <td className="py-2.5 text-right font-semibold">
                            ₹{getStaffAttendanceSummary(selectedStaffForPayslip).baseEarned.toLocaleString("en-IN")}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-medium text-red-600">Less: Employee Provident Fund (PF 12% of Basic)</td>
                          <td className="py-2.5 text-center text-slate-500">Statutory PF Deduction</td>
                          <td className="py-2.5 text-right font-semibold text-red-600">
                            -₹{getStaffAttendanceSummary(selectedStaffForPayslip).pfDeduction.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      </>
                    )}
                    {(selectedStaffForPayslip.overtimePay || 0) > 0 && (
                      <tr>
                        <td className="py-2.5 font-medium text-blue-700">
                          {isSimpleMode ? "Add: Overtime / Extra Bhatta" : "Add: Overtime / Extra Shift Allowance"}
                        </td>
                        <td className="py-2.5 text-center text-slate-500">Extra Hours / Shift</td>
                        <td className="py-2.5 text-right font-semibold text-blue-700">
                          +₹{(selectedStaffForPayslip.overtimePay || 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    )}
                    {(selectedStaffForPayslip.advancePaid || 0) > 0 && (
                      <tr>
                        <td className="py-2.5 font-medium text-amber-700">
                          {isSimpleMode ? "Less: Advance Taken (Kharchi / Peshgi)" : "Less: Salary / Wage Advance Adjusted"}
                        </td>
                        <td className="py-2.5 text-center text-slate-500">Adjusted Advance</td>
                        <td className="py-2.5 text-right font-semibold text-amber-700">
                          -₹{getStaffAttendanceSummary(selectedStaffForPayslip).advancePaid.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    )}
                    {(selectedStaffForPayslip.salaryPaid || 0) > 0 && (
                      <tr>
                        <td className="py-2.5 font-medium text-emerald-700">
                          Less: Salary / Wage Already Paid
                        </td>
                        <td className="py-2.5 text-center text-slate-500">Paid Payouts</td>
                        <td className="py-2.5 text-right font-semibold text-emerald-700">
                          -₹{(selectedStaffForPayslip.salaryPaid || 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {(() => {
                const slipCal = getStaffAttendanceSummary(selectedStaffForPayslip);
                const ledger = buildStaffPaymentLedger(selectedStaffForPayslip, slipCal);
                return (
                  <>
                    {/* Clear What Minus & What Left Summary Strip */}
                    <div className="py-3 border-b border-slate-200 grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">Earned (+)</span>
                        <span className="text-sm sm:text-base font-extrabold text-slate-950 tabular-nums">
                          +₹{ledger.grossEarned.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                        <span className="text-[10px] font-bold uppercase text-amber-800 block">Total Minus (-)</span>
                        <span className="text-sm sm:text-base font-extrabold text-amber-700 tabular-nums">
                          -₹{ledger.totalMinus.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div
                        className={`p-2.5 rounded-xl border ${
                          ledger.rawLeft < 0
                            ? "bg-rose-50/70 border-rose-200"
                            : "bg-emerald-50/70 border-emerald-200"
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold uppercase block ${
                            ledger.rawLeft < 0 ? "text-rose-800" : "text-emerald-800"
                          }`}
                        >
                          {ledger.rawLeft < 0 ? "Adv Left (Due)" : "Balance Left"}
                        </span>
                        <span
                          className={`text-sm sm:text-base font-extrabold tabular-nums ${
                            ledger.rawLeft < 0 ? "text-rose-700" : "text-emerald-700"
                          }`}
                        >
                          ₹{Math.abs(ledger.rawLeft).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {(() => {
                      const thekaTracker = buildStaffThekaTracker(selectedStaffForPayslip);
                      if (!isSimpleMode || thekaTracker.jobs.length === 0) return null;
                      return (
                        <div className="py-4 border-b border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                              Theka History &amp; Per-Theka Payment Tracking
                            </h4>
                            <span className="text-[10px] font-semibold text-slate-500">
                              {thekaTracker.activeCount} Active · {thekaTracker.completedCount} Completed
                            </span>
                          </div>
                          <div className="space-y-2">
                            {thekaTracker.jobs.map((job) => (
                              <div key={job.id} className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-2.5 text-[11px] space-y-1.5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">
                                        {job.thekaNo}
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">
                                        {job.formattedDate}
                                      </span>
                                      <span className="font-bold text-slate-950">{job.description}</span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                          job.status === "completed"
                                            ? "bg-emerald-100 text-emerald-800"
                                            : "bg-indigo-100 text-indigo-800"
                                        }`}
                                      >
                                        {job.status}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-600 mt-0.5">
                                      Theka +₹{job.amount.toLocaleString("en-IN")}
                                      {job.otForTheka > 0 ? ` · +OT ₹${job.otForTheka.toLocaleString("en-IN")}` : ""}
                                      {job.kharchForTheka > 0 ? ` · Kharch -₹${job.kharchForTheka.toLocaleString("en-IN")}` : ""}
                                      {job.paidForTheka > 0 ? ` · Paid -₹${job.paidForTheka.toLocaleString("en-IN")}` : ""}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span
                                      className={`font-extrabold tabular-nums ${
                                        job.leftAmount < 0
                                          ? "text-rose-700"
                                          : job.leftAmount === 0
                                            ? "text-emerald-700"
                                            : "text-slate-950"
                                      }`}
                                    >
                                      {job.leftAmount < 0
                                        ? `Adv ₹${Math.abs(job.leftAmount).toLocaleString("en-IN")}`
                                        : job.leftAmount === 0
                                          ? "Settled ✓"
                                          : `Left ₹${job.leftAmount.toLocaleString("en-IN")}`}
                                    </span>
                                  </div>
                                </div>
                                {job.payments.length > 0 && (
                                  <div className="pl-2 border-l-2 border-indigo-200 space-y-1">
                                    {job.payments.map((p) => (
                                      <div key={p.id} className="flex items-center justify-between gap-2 text-[10px] text-slate-700">
                                        <span className="truncate">
                                          <b>{p.formattedDate}</b> · {p.type === "kharch" ? "Kharch (-)" : p.type === "overtime" ? "OT (+)" : "Pay (-)"} · {p.paymentMode}
                                          {p.note ? ` · ${p.note}` : ""}
                                        </span>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <span
                                            className={`font-bold tabular-nums whitespace-nowrap ${
                                              p.type === "overtime" ? "text-blue-700" : p.type === "kharch" ? "text-amber-700" : "text-emerald-700"
                                            }`}
                                          >
                                            {p.type === "overtime" ? "+" : "-"}₹{p.amount.toLocaleString("en-IN")}
                                          </span>
                                          <span
                                            className={`font-bold tabular-nums whitespace-nowrap ${
                                              p.runningLeftAfter < 0 ? "text-rose-700" : p.runningLeftAfter === 0 ? "text-emerald-700" : "text-slate-600"
                                            }`}
                                          >
                                            {p.runningLeftAfter < 0
                                              ? `Adv ₹${Math.abs(p.runningLeftAfter).toLocaleString("en-IN")}`
                                              : p.runningLeftAfter === 0
                                                ? "Settled"
                                                : `Left ₹${p.runningLeftAfter.toLocaleString("en-IN")}`}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {ledger.entries.length > 0 && (
                      <div className="py-4 border-b border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            Date-Wise Kharch &amp; Salary Ledger (Minus &amp; Left)
                          </h4>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {ledger.entries.length} entries (newest first)
                          </span>
                        </div>
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-left text-[11px] min-w-[360px]">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                              <tr>
                                <th className="px-3 py-2">Date</th>
                                <th className="px-3 py-2">Details</th>
                                <th className="px-3 py-2 text-right">Minus / Plus</th>
                                <th className="px-3 py-2 text-right">Left</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-800">
                              {ledger.entries.map((entry) => (
                                <tr key={entry.id}>
                                  <td className="px-3 py-2 whitespace-nowrap">
                                    <span className="font-bold text-slate-950 block">{entry.formattedDate}</span>
                                    <span className="font-mono text-[9px] text-slate-400">{entry.date}</span>
                                  </td>
                                  <td className="px-3 py-2">
                                    <span
                                      className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                        entry.type === "kharch"
                                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                                          : entry.type === "overtime"
                                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      }`}
                                    >
                                      {entry.type === "kharch" ? "Kharch (-)" : entry.type === "overtime" ? "OT (+)" : "Salary (-)"}
                                    </span>
                                    {entry.thekaNo ? (
                                      <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold ml-1">
                                        {entry.thekaNo}{entry.thekaDescription ? ` · ${entry.thekaDescription}` : ""}
                                      </span>
                                    ) : isSimpleMode && selectedStaffForPayslip.salaryType === "theka" ? (
                                      <span className="inline-block px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[9px] font-bold ml-1">
                                        General
                                      </span>
                                    ) : null}
                                    <span className="text-[10px] font-semibold text-slate-600 ml-1.5">{entry.paymentMode}</span>
                                    {entry.note && <p className="text-[10px] text-slate-500 mt-0.5">{entry.note}</p>}
                                  </td>
                                  <td
                                    className={`px-3 py-2 text-right font-extrabold tabular-nums whitespace-nowrap ${
                                      entry.effectSign === "+"
                                        ? "text-blue-700"
                                        : entry.type === "kharch"
                                          ? "text-amber-700"
                                          : "text-emerald-700"
                                    }`}
                                  >
                                    {entry.effectSign}₹{entry.amount.toLocaleString("en-IN")}
                                  </td>
                                  <td
                                    className={`px-3 py-2 text-right font-bold tabular-nums whitespace-nowrap ${
                                      entry.runningLeftAfter < 0 ? "text-rose-700" : "text-slate-900"
                                    }`}
                                  >
                                    {entry.runningLeftAfter < 0
                                      ? `Adv ₹${Math.abs(entry.runningLeftAfter).toLocaleString("en-IN")}`
                                      : `₹${entry.runningLeftAfter.toLocaleString("en-IN")}`}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}

              <div className="py-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between sm:items-baseline gap-2">
                <div>
                  <p className="text-slate-500 text-[11px]">Payment Mode: <b>Direct UPI / Cash Voucher</b></p>
                  <p className="text-slate-500 text-[11px]">Calculated on Actual Present Days ({getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} Days)</p>
                </div>
                {(() => {
                  const slipCal = getStaffAttendanceSummary(selectedStaffForPayslip);
                  const paidAmt = selectedStaffForPayslip.salaryPaid || 0;
                  const rawBal = slipCal.earnedSalary - slipCal.pfDeduction - slipCal.advancePaid - paidAmt;
                  return (
                    <div className="sm:text-right">
                      <span className="text-xs font-semibold text-slate-500">
                        {rawBal < 0
                          ? "Advance / Kharch Due (Recoverable):"
                          : paidAmt > 0
                            ? "Remaining Balance Due:"
                            : "Net Take-Home Disbursed:"}
                      </span>
                      <p
                        className={`text-xl sm:text-2xl font-extrabold tabular-nums ${
                          rawBal < 0 ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        ₹{Math.abs(rawBal).toLocaleString("en-IN")}
                      </p>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 text-slate-500">
                <div>
                  <div className="h-10 sm:h-12 border-b border-slate-300 w-36 sm:w-44 mb-1"></div>
                  <p className="font-bold text-slate-900">Worker / Employee Signature</p>
                  <p className="text-[10px]">Or Thumb Impression</p>
                </div>
                <div className="sm:text-right">
                  <div className="h-10 sm:h-12 border-b border-slate-300 w-36 sm:w-44 sm:ml-auto mb-1"></div>
                  <p className="font-bold text-slate-900">Site In-Charge / Timekeeper</p>
                  <p className="text-[10px]">{data.businessProfile?.companyName || "Authorized Signatory"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2C. INDIAN CONSTRUCTION VOICE NOTE DICTATION DRAWER / MODAL */}
      {isVoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                  <Mic className="w-4 h-4 animate-bounce" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-sm">Site Voice Note Dictation</h3>
                  <p className="text-[11px] text-slate-500">Audio Speech-to-Text for Site Engineers</p>
                </div>
              </div>
              <button
                onClick={() => setIsVoiceModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-6 px-4 my-4 bg-slate-950 rounded-xl text-center text-white">
              <div className="flex items-center justify-center gap-1.5 h-12 mb-3">
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-8" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-12" />
                <span className="w-1.5 bg-emerald-400 rounded-full animate-pulse h-6" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-10" />
                <span className="w-1.5 bg-emerald-400 rounded-full animate-pulse h-11" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-7" />
                <span className="w-1.5 bg-amber-400 rounded-full animate-pulse h-9" />
              </div>
              <p className="text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Listening for Hinglish / English Construction Dictation...</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Tap any preset below or dictate your custom note.</p>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                One-Tap On-Site Voice Presets:
              </p>

              <button
                type="button"
                onClick={() => {
                  setChatInput("Aaj CyberCity site pe 200 bags UltraTech cement receive hua Shree Ji Traders se challan number 4410");
                  setIsVoiceModalOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition text-slate-800"
              >
                🎙️ <b>Cement Inward:</b> &quot;Aaj 200 bags UltraTech cement receive hua Shree Ji Traders se challan 4410&quot;
              </button>

              <button
                type="button"
                onClick={() => {
                  setChatInput("Received 15 tons Fe-550 TMT Steel rebar from Jindal Steel for foundation raft");
                  setIsVoiceModalOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition text-slate-800"
              >
                🎙️ <b>Steel Rebar Delivery:</b> &quot;Received 15 tons Fe-550 TMT Steel rebar from Jindal Steel&quot;
              </button>

              <button
                type="button"
                onClick={() => {
                  setChatInput("Waterlogging issue at basement pit due to heavy rain, concrete pour delayed by 4 hours");
                  setIsVoiceModalOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-amber-50 hover:border-amber-300 transition text-slate-800"
              >
                🎙️ <b>Site Blocker Log:</b> &quot;Waterlogging issue at basement pit, concrete delayed by 4 hours&quot;
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

