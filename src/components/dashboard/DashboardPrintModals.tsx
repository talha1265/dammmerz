"use client";

import React from "react";
import { Building2, Mic, Printer, Send, Smartphone, X } from "lucide-react";
import { MockState } from "@/lib/data/mock-db";
import { StaffAttendanceSummary } from "@/components/dashboard/MidAttendanceView";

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
  return (
    <>
      {/* 1. PRINTABLE GST TAX INVOICE BILL MODAL */}
      {selectedInvoiceForBill && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-5 sm:p-8 shadow-2xl border border-slate-200 text-slate-900 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  GST Tax Invoice
                </span>
                <span className="text-xs text-slate-500">#{selectedInvoiceForBill.invoiceNumber}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                    }Base: ₹${selectedInvoiceForBill.amount.toLocaleString("en-IN")}${
                      selectedInvoiceForBill.taxGst > 0
                        ? `\nGST: ₹${selectedInvoiceForBill.taxGst.toLocaleString("en-IN")}`
                        : ""
                    }\n*Total Amount: ₹${selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}*\nStatus: ${selectedInvoiceForBill.paymentStatus.toUpperCase()} (Due: ${selectedInvoiceForBill.dueDate})`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shadow-sm"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Send on WhatsApp</span>
                </a>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  onClick={() => setSelectedInvoiceForBill(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="mt-6 font-sans">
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
                      <b>Invoice Date:</b> {new Date().toLocaleDateString("en-IN")}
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
                        {selectedInvoiceForBill.taxGst > 0 && (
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
                        )}
                        <div className="flex justify-between items-baseline pt-2 border-t border-slate-300 font-bold text-base text-slate-950">
                          <span>Total Invoice Value:</span>
                          <span className="text-xl text-blue-700">
                            ₹{selectedInvoiceForBill.totalAmount.toLocaleString("en-IN")}
                          </span>
                        </div>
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
                  <p className="text-slate-500 mt-0.5">Date: {new Date().toLocaleDateString("en-IN")}</p>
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

              <div className="py-4 border-b border-slate-200">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="py-2">Item Description</th>
                      <th className="py-2 text-right">Order Value (INR)</th>
                      <th className="py-2 text-right">Payment Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-3 font-semibold text-slate-900">{selectedPoForBill.itemsSummary}</td>
                      <td className="py-3 text-right font-bold text-slate-950">
                        ₹{selectedPoForBill.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-right">
                        <span className="capitalize font-semibold text-blue-700">{selectedPoForBill.paymentStatus}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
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
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 text-slate-900 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  {isSimpleMode && selectedStaffForPayslip.salaryType === "theka"
                    ? "Project / Theka Payout Slip"
                    : selectedStaffForPayslip.dailyWage
                      ? "Daily Labor Wage Bill"
                      : "Monthly Salary Payslip"}
                </span>
                <span className="text-xs text-slate-500">ID #{selectedStaffForPayslip.id}</span>
              </div>
              <div className="flex items-center gap-2">
                {(() => {
                  const slipStaff = selectedStaffForPayslip;
                  if (!slipStaff) return null;
                  const cal = getStaffAttendanceSummary(slipStaff);
                  const digits = String(slipStaff.phone || "").replace(/\D/g, "");
                  const waNum = digits.length === 10 ? `91${digits}` : digits;
                  const slipText = [
                    `*${data.businessProfile?.companyName || "Salary"} - ${slipStaff.dailyWage ? "Wage Slip" : "Monthly Payslip"}*`,
                    `Employee: ${slipStaff.name} (#${slipStaff.id})`,
                    `Location: ${slipStaff.siteName}`,
                    `Attendance (${currentYearMonth}): ${cal.effectiveDays}/${cal.daysInMonth} Days (${cal.present}P, ${cal.half}H, ${cal.absent}A)`,
                    `Gross Earned: Rs.${cal.earnedSalary.toLocaleString("en-IN")}`,
                    (slipStaff.overtimePay || 0) > 0 ? `Overtime: +Rs.${(slipStaff.overtimePay || 0).toLocaleString("en-IN")}` : "",
                    cal.pfDeduction > 0 ? `PF Deduction (12%): -Rs.${cal.pfDeduction.toLocaleString("en-IN")}` : "",
                    cal.advancePaid > 0 ? `Advance Adjusted: -Rs.${cal.advancePaid.toLocaleString("en-IN")}` : "",
                    `*Net Take-Home: Rs.${cal.netPayable.toLocaleString("en-IN")}*`,
                  ]
                    .filter(Boolean)
                    .join("\n");
                  return (
                    <a
                      href={waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(slipText)}` : `https://wa.me/?text=${encodeURIComponent(slipText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>WhatsApp Slip</span>
                    </a>
                  );
                })()}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm"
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

            <div className="mt-6 font-sans text-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-3 pb-4 border-b border-slate-300">
                <div>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-slate-900" />
                    <span className="font-extrabold text-lg text-slate-950 uppercase">
                      {data.businessProfile?.companyName || "Dammerz Business Management Application"}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">Labor &amp; Staff Payroll Voucher (India Region)</p>
                  <p className="text-slate-500 font-mono text-[11px]">
                    Location: {selectedStaffForPayslip.siteName}
                  </p>
                </div>
                <div className="text-right">
                  <h3 className="text-base font-bold text-slate-900">
                    {isSimpleMode && selectedStaffForPayslip.salaryType === "theka"
                      ? "PROJECT / THEKA PAYOUT VOUCHER"
                      : selectedStaffForPayslip.dailyWage
                        ? "LABOR WAGE DISBURSEMENT"
                        : "SALARY PAYSLIP"}
                  </h3>
                  <p className="text-slate-500 mt-0.5">Pay Period: {new Date().toLocaleString("en-IN", { month: "long", year: "numeric" })}</p>
                  <p className="font-mono text-slate-700 mt-0.5">Date: {new Date().toLocaleDateString("en-IN")}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200">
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

              <div className="py-4 border-b border-slate-200">
                <table className="w-full text-left">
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
                  </tbody>
                </table>
              </div>

              <div className="py-4 border-b border-slate-200 flex justify-between items-baseline">
                <div>
                  <p className="text-slate-500 text-[11px]">Payment Mode: <b>Direct UPI / Cash Voucher</b></p>
                  <p className="text-slate-500 text-[11px]">Calculated on Actual Present Days ({getStaffAttendanceSummary(selectedStaffForPayslip).effectiveDays} Days)</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-500">Net Take-Home Disbursed:</span>
                  <p className="text-2xl font-extrabold text-emerald-700">
                    ₹{getStaffAttendanceSummary(selectedStaffForPayslip).netPayable.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="pt-6 grid grid-cols-2 gap-8 text-slate-500">
                <div>
                  <div className="h-12 border-b border-slate-300 w-44 mb-1"></div>
                  <p className="font-bold text-slate-900">Worker / Employee Signature</p>
                  <p className="text-[10px]">Or Thumb Impression</p>
                </div>
                <div className="text-right">
                  <div className="h-12 border-b border-slate-300 w-44 ml-auto mb-1"></div>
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

