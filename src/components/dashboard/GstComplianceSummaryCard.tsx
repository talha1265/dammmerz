"use client";

import React, { useMemo } from "react";
import { FileSpreadsheet, Receipt } from "lucide-react";
import { MockState } from "@/lib/data/mock-db";
import { computeGstReportSummary } from "@/lib/dashboard/billing-helpers";

interface GstComplianceSummaryCardProps {
  sales: MockState["sales"];
  shopSales: MockState["shopSales"];
  purchases: MockState["purchases"];
  isSimpleMode?: boolean;
  onExportGstr1Csv: () => void;
}

export const GstComplianceSummaryCard: React.FC<GstComplianceSummaryCardProps> = ({
  sales,
  shopSales,
  purchases,
  isSimpleMode = false,
  onExportGstr1Csv,
}) => {
  const report = useMemo(
    () => computeGstReportSummary(sales, shopSales, purchases),
    [sales, shopSales, purchases]
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Receipt className="w-4 h-4 text-blue-600" />
            <span>
              {isSimpleMode
                ? "GST & Non-GST (0% vs 5/12/18/28%) Tax Report"
                : "GST Slab Breakdown & GSTR-1 Reconciliation"}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tracks exact 0% Non-GST bills separately from GST taxable invoices &amp; counter slips with CGST + SGST split.
          </p>
        </div>
        <button
          type="button"
          onClick={onExportGstr1Csv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 transition cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
          <span>Export GSTR-1 CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 block">
            0% Non-GST / Exempt Bills
          </span>
          <p className="text-lg font-extrabold text-slate-950 mt-0.5 tabular-nums">
            ₹{report.nonGstTotalValue.toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-semibold text-slate-500">
            {report.nonGstCount} bill{report.nonGstCount === 1 ? "" : "s"} • ₹0 Tax
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
          <span className="text-[11px] font-semibold text-blue-900 block">
            GST Taxable Supply + Tax
          </span>
          <p className="text-lg font-extrabold text-blue-950 mt-0.5 tabular-nums">
            ₹{report.totalOutputGst.toLocaleString("en-IN")} GST
          </p>
          <span className="text-[10px] font-semibold text-blue-800">
            {report.gstCount} GST bill{report.gstCount === 1 ? "" : "s"} on ₹{report.gstTaxableValue.toLocaleString("en-IN")} base
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
          <span className="text-[11px] font-semibold text-emerald-900 block">
            Est. Purchase Input Credit
          </span>
          <p className="text-lg font-extrabold text-emerald-800 mt-0.5 tabular-nums">
            - ₹{report.estimatedInputGst.toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-semibold text-emerald-700">
            CGST ₹{report.totalOutputCgst.toLocaleString("en-IN")} + SGST ₹{report.totalOutputSgst.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
          <span className="text-[11px] font-semibold text-indigo-900 block">
            Net GST Cash Payable
          </span>
          <p className="text-lg font-extrabold text-indigo-950 mt-0.5 tabular-nums">
            ₹{report.netGstPayable.toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-semibold text-indigo-700">
            Across {report.totalDocs} total bill{report.totalDocs === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Mobile Slab Cards */}
      <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
        {report.slabRows.map((row) => (
          <div key={row.ratePct} className="p-3 bg-white space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  row.ratePct === 0
                    ? "bg-slate-100 text-slate-700 border-slate-200"
                    : "bg-blue-50 text-blue-800 border-blue-200"
                }`}
              >
                {row.label}
              </span>
              <span className="text-[11px] font-bold text-slate-600">
                {row.docCount} bill{row.docCount === 1 ? "" : "s"}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-600">
              <span>Taxable: ₹{row.taxableValue.toLocaleString("en-IN")}</span>
              <span>
                Tax: <b className="text-slate-900">₹{row.totalGst.toLocaleString("en-IN")}</b> (C:₹{row.cgst} / S:₹{row.sgst})
              </span>
            </div>
            <div className="flex justify-between font-bold text-slate-950 pt-0.5">
              <span>Gross Total Value</span>
              <span className="tabular-nums">₹{row.invoiceValue.toLocaleString("en-IN")}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop GST Slab Breakdown Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
            <tr>
              <th className="px-4 py-3">GST Tax Slab</th>
              <th className="px-4 py-3 text-right">Bills</th>
              <th className="px-4 py-3 text-right">Taxable Value (₹)</th>
              <th className="px-4 py-3 text-right">CGST (₹)</th>
              <th className="px-4 py-3 text-right">SGST (₹)</th>
              <th className="px-4 py-3 text-right">Total GST (₹)</th>
              <th className="px-4 py-3 text-right">Total Bill Value (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {report.slabRows.map((row) => (
              <tr key={row.ratePct} className="hover:bg-slate-50/70 transition">
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      row.ratePct === 0
                        ? "bg-slate-100 text-slate-700 border-slate-200"
                        : "bg-blue-50 text-blue-800 border-blue-200"
                    }`}
                  >
                    {row.label}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold">{row.docCount}</td>
                <td className="px-4 py-3 text-right tabular-nums">₹{row.taxableValue.toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-right tabular-nums">₹{row.cgst.toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-right tabular-nums">₹{row.sgst.toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-right font-bold text-blue-800 tabular-nums">
                  ₹{row.totalGst.toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3 text-right font-extrabold text-slate-950 tabular-nums">
                  ₹{row.invoiceValue.toLocaleString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
