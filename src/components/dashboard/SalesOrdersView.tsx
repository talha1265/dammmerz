"use client";

import React, { memo, useDeferredValue, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
  Truck,
  Users,
} from "lucide-react";
import { MockState, UserRole, getSaleCollectibleDue, getShopSaleCreditDue } from "@/lib/data/mock-db";
import { buildUnifiedBillsList, getBillStatusBadgeClasses } from "@/lib/dashboard/billing-helpers";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import {
  exportCustomerKhataCsv,
  exportCustomerOrdersCsv,
  exportPosBillsCsv,
  exportQuotationsCsv,
} from "@/lib/csv/export";

export interface SalesOrdersViewProps {
  data: MockState;
  isSimpleMode: boolean;
  isProductBased: boolean;
  salesTab: "all" | "orders" | "invoices" | "pos" | "customers" | "estimates";
  setSalesTab: React.Dispatch<React.SetStateAction<"all" | "orders" | "invoices" | "pos" | "customers" | "estimates">>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  totalSalesInr: number;
  totalDebtorsReceivablesInr: number;
  exportSalesCSV: () => void;
  handleMarkSalePaid: (saleId: number) => void;
  setSelectedInvoiceForBill: React.Dispatch<React.SetStateAction<MockState["sales"][0] | null>>;
  setSelectedShopBillForPrint: React.Dispatch<React.SetStateAction<MockState["shopSales"][0] | null>>;
  handleAdvanceOrderStatus: (
    orderId: number,
    nextStatus: "new_order" | "packed" | "dispatched" | "delivered" | "cancelled"
  ) => void;
  handleMarkOrderPaid: (orderId: number) => void;
  handleConvertOrderToSale: (orderId: number) => void;
  handleConvertQuotation?: (quoteId: number, target: "order" | "sale" | "site") => void;
  handleMarkShopSalePaid?: (saleId: number) => void;
  handleDeleteSale?: (saleId: number, invoiceNumber: string) => void;
  handleDeleteShopSale?: (saleId: number, billNumber: string) => void;
  onOpenEditBill?: (bill: { kind: "pos" | "invoice"; id: number }) => void;
  userRole?: UserRole;
  handleReleaseRetention?: (saleId: number) => void;
  onOpenReceiveCustomerPayment?: (customer: { name: string; phone?: string; dueAmount?: number }) => void;
  activeBranchLabel?: string | null;
  onClearBranchFilter?: () => void;
  showToast?: (msg: string) => void;
}

const formatWaDigits = (raw?: string) => {
  const digits = (raw || "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
};

export const SalesOrdersView: React.FC<SalesOrdersViewProps> = memo(({
  data,
  isSimpleMode,
  isProductBased,
  salesTab,
  setSalesTab,
  setModalOpen,
  totalSalesInr,
  totalDebtorsReceivablesInr,
  exportSalesCSV,
  handleMarkSalePaid,
  setSelectedInvoiceForBill,
  setSelectedShopBillForPrint,
  handleAdvanceOrderStatus,
  handleMarkOrderPaid,
  handleConvertOrderToSale,
  handleConvertQuotation,
  handleMarkShopSalePaid,
  handleDeleteSale,
  handleDeleteShopSale,
  onOpenEditBill,
  userRole,
  handleReleaseRetention,
  onOpenReceiveCustomerPayment,
  activeBranchLabel,
  onClearBranchFilter,
  showToast,
}) => {
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | "new_order" | "packed" | "dispatched" | "delivered" | "cancelled"
  >("all");
  const [posSearch, setPosSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [allBillsSearch, setAllBillsSearch] = useState("");
  const deferredBillsSearch = useDeferredValue(allBillsSearch);
  const [allBillsStatusFilter, setAllBillsStatusFilter] = useState<"all" | "paid" | "partial" | "udhar" | "pending">("all");
  const [allBillsTypeFilter, setAllBillsTypeFilter] = useState<"all" | "pos" | "invoice">("all");
  const [allBillsFromDate, setAllBillsFromDate] = useState("");
  const [allBillsToDate, setAllBillsToDate] = useState("");

  const orders = data.customerOrders || [];
  const shopSales = data.shopSales || [];
  const quotations = data.quotations || [];
  const salesReturns = (data.stockReturns || []).filter((r) => r.returnType === "sales_return");

  const unifiedBills = useMemo(
    () => buildUnifiedBillsList(shopSales, data.sales),
    [shopSales, data.sales]
  );

  const filteredUnifiedBills = useMemo(() => {
    const q = deferredBillsSearch.trim().toLowerCase();
    return unifiedBills.filter((b) => {
      if (allBillsTypeFilter !== "all" && b.kind !== allBillsTypeFilter) return false;
      if (allBillsStatusFilter === "pending" && b.due <= 0) return false;
      if (
        allBillsStatusFilter !== "all" &&
        allBillsStatusFilter !== "pending" &&
        b.status !== allBillsStatusFilter
      ) {
        return false;
      }
      if (allBillsFromDate && b.date && b.date < allBillsFromDate) return false;
      if (allBillsToDate && b.date && b.date > allBillsToDate) return false;
      if (!q) return true;
      return (
        b.billNo.toLowerCase().includes(q) ||
        b.party.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.summary.toLowerCase().includes(q) ||
        b.branch.toLowerCase().includes(q)
      );
    });
  }, [unifiedBills, deferredBillsSearch, allBillsTypeFilter, allBillsStatusFilter, allBillsFromDate, allBillsToDate]);

  const customerKhataList = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        phone: string;
        totalSpent: number;
        udharDue: number;
        txCount: number;
        lastDate: string;
        address: string;
      }
    >();
    const upsert = (
      rawName: string,
      phone: string,
      amount: number,
      udhar: number,
      date: string,
      address = ""
    ) => {
      const cleanName = (rawName || "Walk-In Customer").trim();
      const key = cleanName.toLowerCase();
      const prev = map.get(key) || {
        name: cleanName,
        phone: phone || "",
        totalSpent: 0,
        udharDue: 0,
        txCount: 0,
        lastDate: date || "",
        address,
      };
      map.set(key, {
        name: prev.name,
        phone: prev.phone || phone || "",
        totalSpent: prev.totalSpent + amount,
        udharDue: prev.udharDue + udhar,
        txCount: prev.txCount + 1,
        lastDate: date && (!prev.lastDate || date > prev.lastDate) ? date : prev.lastDate,
        address: prev.address || address,
      });
    };

    orders
      .filter((o) => o.orderStatus !== "cancelled" && !o.convertedToInvoice)
      .forEach((o) =>
        upsert(
          o.customerName,
          o.customerPhone,
          o.totalAmount,
          o.paymentStatus !== "paid" ? o.totalAmount : 0,
          o.orderDate,
          o.deliveryAddress
        )
      );
    data.sales.forEach((s) => {
      const matchedOrder = orders.find((o) => o.convertedToInvoice === s.invoiceNumber);
      const pendingInvoiceDue = getSaleCollectibleDue(s);
      upsert(
        s.clientName,
        matchedOrder?.customerPhone || "",
        s.totalAmount,
        pendingInvoiceDue,
        s.dueDate,
        matchedOrder?.deliveryAddress || ""
      );
    });
    shopSales.forEach((p) =>
      upsert(
        p.customerName,
        p.customerPhone,
        p.totalAmount,
        getShopSaleCreditDue(p),
        p.date
      )
    );

    const q = customerSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      )
      .sort((a, b) => b.udharDue - a.udharDue || b.totalSpent - a.totalSpent);
  }, [orders, data.sales, shopSales, customerSearch]);

  const activeOrdersCount = orders.filter((o) => o.orderStatus === "new_order" || o.orderStatus === "packed").length;
  const dispatchedCount = orders.filter((o) => o.orderStatus === "dispatched").length;
  const deliveredCount = orders.filter((o) => o.orderStatus === "delivered").length;
  const totalOrdersValue = orders
    .filter((o) => o.orderStatus !== "cancelled")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const totalPosInr = shopSales.reduce((acc, b) => acc + b.totalAmount, 0);
  const posCreditTotal = shopSales
    .reduce((acc, b) => acc + getShopSaleCreditDue(b), 0);
  const combinedPendingReceivable = totalDebtorsReceivablesInr + posCreditTotal;

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.itemsSummary.toLowerCase().includes(q) ||
      (o.deliveryAddress || "").toLowerCase().includes(q);
    const matchesStatus = orderStatusFilter === "all" || o.orderStatus === orderStatusFilter;
    return matchesQ && matchesStatus;
  });

  const filteredPosBills = shopSales.filter((b) => {
    const q = posSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      b.billNumber.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.itemsSummary.toLowerCase().includes(q) ||
      b.shopName.toLowerCase().includes(q)
    );
  });

  const orderStatusMeta: Record<
    "new_order" | "packed" | "dispatched" | "delivered" | "cancelled",
    { label: string; badge: string; next?: "packed" | "dispatched" | "delivered"; nextLabel?: string }
  > = {
    new_order: {
      label: "New Order",
      badge: "bg-blue-50 text-blue-700 border-blue-200",
      next: "packed",
      nextLabel: "Mark Packed",
    },
    packed: {
      label: "Packed & Ready",
      badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
      next: "dispatched",
      nextLabel: "Dispatch Order",
    },
    dispatched: {
      label: "Out for Delivery",
      badge: "bg-amber-50 text-amber-800 border-amber-200",
      next: "delivered",
      nextLabel: "Mark Delivered",
    },
    delivered: {
      label: "Delivered",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    cancelled: {
      label: "Cancelled",
      badge: "bg-red-50 text-red-700 border-red-200",
    },
  };

  const handleContextualExportCsv = () => {
    if (salesTab === "orders") {
      const res = exportCustomerOrdersCsv(data);
      showToast?.(res ? `Exported ${res.exportedCount} orders to CSV.` : "No customer orders available to export.");
      return;
    }
    if (salesTab === "pos") {
      const res = exportPosBillsCsv(data);
      showToast?.(res ? `Exported ${res.exportedCount} POS bills to CSV.` : "No POS bills available to export.");
      return;
    }
    if (salesTab === "customers") {
      const res = exportCustomerKhataCsv(customerKhataList, data.businessProfile?.companyName);
      showToast?.(res ? `Exported ${res.exportedCount} customer accounts to CSV.` : "No customer Khata records to export.");
      return;
    }
    if (salesTab === "estimates") {
      const res = exportQuotationsCsv(data);
      showToast?.(res ? `Exported ${res.exportedCount} estimates to CSV.` : "No quotations available to export.");
      return;
    }
    exportSalesCSV();
  };

  const exportTabLabel =
    salesTab === "orders"
      ? "Export Orders CSV"
      : salesTab === "pos"
        ? "Export POS CSV"
        : salesTab === "customers"
          ? "Export Khata CSV"
          : salesTab === "estimates"
            ? "Export Quotes CSV"
            : "Export Sales CSV";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">
            {isProductBased
              ? isSimpleMode
                ? "Sales, Customer Orders & Credit (Bikri / Udhar)"
                : "Sales, Customer Orders & POS Billing"
              : isSimpleMode
              ? "Sales & Credit Ledger (Bikri / Udhar Khata)"
              : "Sales & Client GST Invoices"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isProductBased
              ? isSimpleMode
                ? "Take WhatsApp/phone customer orders, track packing & delivery, issue counter bills, and collect credit (udhar)."
                : "Manage incoming retail/wholesale orders (New → Packed → Dispatched → Delivered), GST invoices, and POS receipts."
              : isSimpleMode
              ? "Track cash bills, customer credit (Lena Hai), and send polite WhatsApp payment reminders in 1 tap."
              : "Manage project billing, running account (RA) bills, and 18% GST reconciliation."}
          </p>
          {activeBranchLabel && (
            <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-800">
              <span>{isProductBased ? "Branch Filter:" : "Site Filter:"} {activeBranchLabel}</span>
              {onClearBranchFilter && (
                <button
                  type="button"
                  onClick={onClearBranchFilter}
                  className="text-indigo-600 hover:text-indigo-950 underline"
                >
                  Show All
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {combinedPendingReceivable > 0 && onOpenReceiveCustomerPayment && (
            <button
              type="button"
              onClick={() => onOpenReceiveCustomerPayment({ name: "", dueAmount: 0 })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-xs hover:bg-amber-700 transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isSimpleMode ? "Collect Udhar (Jama)" : "Receive Payment"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleContextualExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>{exportTabLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("quotation")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isSimpleMode ? "+ Estimate (Quote)" : "+ Quotation"}</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("stock_return")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
            <span>{isSimpleMode ? "Return (Wapsi)" : "Log Return"}</span>
          </button>
          {(isProductBased || orders.length > 0) && (
            <button
              type="button"
              onClick={() => setModalOpen("customer_order")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:bg-indigo-700 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isProductBased ? "+ New Order" : "+ Work Booking"}</span>
            </button>
          )}
          {isProductBased && (
            <button
              type="button"
              onClick={() => setModalOpen("pos_bill")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold shadow-sm hover:bg-emerald-700 transition"
            >
              <Store className="w-3.5 h-3.5" />
              <span>+ Counter POS Bill</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen("sale")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isSimpleMode ? "+ New Sale / Credit (Udhar)" : "Generate Invoice"}</span>
          </button>
        </div>
      </div>

      {/* Unified Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {isProductBased ? (
          <div
            onClick={() => setSalesTab("orders")}
            className={`p-3.5 sm:p-4 rounded-2xl border shadow-xs cursor-pointer transition ${
              salesTab === "orders" ? "bg-indigo-50/60 border-indigo-400" : "bg-white border-slate-200 hover:border-indigo-300"
            }`}
          >
            <span className="text-[11px] font-semibold text-indigo-800">Open Orders (To Pack / Deliver)</span>
            <p className="text-base sm:text-xl font-extrabold text-slate-950 mt-0.5">
              {activeOrdersCount + dispatchedCount} Orders
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {activeOrdersCount} to pack • {dispatchedCount} out • {deliveredCount} delivered
            </p>
          </div>
        ) : (
          <div
            onClick={() => setSalesTab("estimates")}
            className={`p-3.5 sm:p-4 rounded-2xl border shadow-xs cursor-pointer transition ${
              salesTab === "estimates" ? "bg-blue-50/60 border-blue-400" : "bg-white border-slate-200 hover:border-blue-300"
            }`}
          >
            <span className="text-[11px] font-semibold text-blue-800">
              {isSimpleMode ? "Estimates & Work Quotes" : "Project Estimates & Quotes"}
            </span>
            <p className="text-base sm:text-xl font-extrabold text-slate-950 mt-0.5">
              {quotations.length} Quotes
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {quotations.filter((q) => q.status === "converted").length} converted to bill • Tap to create quote
            </p>
          </div>
        )}

        <div
          onClick={() => {
            setAllBillsStatusFilter("all");
            setSalesTab("all");
          }}
          className={`p-3.5 sm:p-4 rounded-2xl border shadow-xs cursor-pointer transition ${
            salesTab === "all" ? "bg-emerald-50/60 border-emerald-400" : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500">
            {isProductBased
              ? isSimpleMode
                ? "Total Sales (Bikri: Invoices + POS)"
                : "Total Billed & Orders"
              : isSimpleMode
                ? "Total Billed Work (Kul Kamai)"
                : "Total Project Billing"}
          </span>
          <p className="text-base sm:text-xl font-extrabold text-slate-950 mt-0.5 truncate">
            ₹{(totalSalesInr + totalPosInr).toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {isProductBased ? `Orders Book: ₹${totalOrdersValue.toLocaleString("en-IN")}` : `${data.sales.length} Client Invoices`}
          </p>
        </div>

        <div className="bg-emerald-50/70 p-3.5 sm:p-4 rounded-2xl border border-emerald-200 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-800">
            {isSimpleMode ? "Received (Jama)" : isProductBased ? "Collected (Invoices + POS)" : "Collected from Clients"}
          </span>
          <p className="text-base sm:text-xl font-extrabold text-emerald-700 mt-0.5 truncate">
            ₹{Math.max(0, totalSalesInr + totalPosInr - combinedPendingReceivable).toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-emerald-700/80 mt-0.5">
            {isProductBased ? `${shopSales.length} Counter POS receipts` : `${data.sales.filter((s) => s.paymentStatus === "paid").length} settled bills`}
          </p>
        </div>

        <div
          onClick={() => {
            setAllBillsStatusFilter("pending");
            setSalesTab("all");
          }}
          className="bg-amber-50/80 p-3.5 sm:p-4 rounded-2xl border border-amber-200 shadow-xs cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-amber-900">
            {isSimpleMode ? "To Collect (Lena Hai / Udhar)" : "Pending Receivables"}
          </span>
          <p className="text-base sm:text-xl font-extrabold text-amber-800 mt-0.5 truncate">
            ₹{combinedPendingReceivable.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-amber-800/80 mt-0.5">
            {posCreditTotal > 0 ? "Pending invoices + POS credit" : "Pending invoice receivables"}
          </p>
        </div>
      </div>

      {/* Sub-Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          onClick={() => setSalesTab("all")}
          className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
            salesTab === "all" ? "bg-slate-950 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>All Bills &amp; History ({unifiedBills.length})</span>
        </button>
        {(isProductBased || orders.length > 0) && (
          <button
            type="button"
            onClick={() => setSalesTab("orders")}
            className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
              salesTab === "orders" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>
              {isProductBased ? `1. Customer Orders & Delivery (${orders.length})` : `Work Bookings (${orders.length})`}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setSalesTab("invoices")}
          className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
            salesTab === "invoices" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>
            {isProductBased ? "2. " : "1. "}
            {isSimpleMode ? "Invoices & Credit (Udhar Khata)" : "GST Invoices & Receivables"} ({data.sales.length})
          </span>
        </button>
        {(isProductBased || shopSales.length > 0) && (
          <button
            type="button"
            onClick={() => setSalesTab("pos")}
            className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
              salesTab === "pos" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>3. Counter POS Bills ({shopSales.length})</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setSalesTab("customers")}
          className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
            salesTab === "customers" ? "bg-amber-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>
            {isProductBased ? "4. " : "2. "}
            {isSimpleMode ? `Client / Party Book (Khata) (${customerKhataList.length})` : `Client Directory (${customerKhataList.length})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSalesTab("estimates")}
          className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
            salesTab === "estimates" ? "bg-blue-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>
            {isProductBased ? "5. " : "3. "}
            {isSimpleMode ? `Estimates & Returns (${quotations.length})` : `Quotations & Returns (${quotations.length})`}
          </span>
        </button>
      </div>

      {/* TAB 0: UNIFIED ALL BILLS & HISTORY */}
      {salesTab === "all" && (() => {
        const sumTotal = filteredUnifiedBills.reduce((a, b) => a + b.total, 0);
        const sumPaid = filteredUnifiedBills.reduce((a, b) => a + b.paid, 0);
        const sumDue = filteredUnifiedBills.reduce((a, b) => a + b.due, 0);
        const hasFilters =
          Boolean(allBillsSearch.trim()) ||
          allBillsStatusFilter !== "all" ||
          allBillsTypeFilter !== "all" ||
          Boolean(allBillsFromDate) ||
          Boolean(allBillsToDate);
        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={allBillsSearch}
                    onChange={(e) => setAllBillsSearch(e.target.value)}
                    placeholder="Search bill #, customer name, phone, item..."
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="date"
                    title="From date"
                    value={allBillsFromDate}
                    onChange={(e) => setAllBillsFromDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium"
                  />
                  <span className="text-slate-400 font-bold">to</span>
                  <input
                    type="date"
                    title="To date"
                    value={allBillsToDate}
                    onChange={(e) => setAllBillsToDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium"
                  />
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setAllBillsSearch("");
                        setAllBillsStatusFilter("all");
                        setAllBillsTypeFilter("all");
                        setAllBillsFromDate("");
                        setAllBillsToDate("");
                      }}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: "all", label: "All Status" },
                      { key: "pending", label: "Pending Due" },
                      { key: "partial", label: "Partial (Jama+Udhar)" },
                      { key: "udhar", label: "Full Udhar" },
                      { key: "paid", label: "Full Paid" },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setAllBillsStatusFilter(st.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                        allBillsStatusFilter === st.key
                          ? st.key === "partial"
                            ? "bg-amber-500 text-white border-amber-500"
                            : st.key === "udhar" || st.key === "pending"
                              ? "bg-rose-600 text-white border-rose-600"
                              : st.key === "paid"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
                <div className="inline-flex p-0.5 rounded-lg bg-slate-100 text-[11px] font-bold">
                  {(
                    [
                      { key: "all", label: "All Types" },
                      { key: "pos", label: "POS Bills" },
                      { key: "invoice", label: "Customer Bills" },
                    ] as const
                  ).map((tp) => (
                    <button
                      key={tp.key}
                      type="button"
                      onClick={() => setAllBillsTypeFilter(tp.key)}
                      className={`px-2.5 py-1 rounded-md transition ${
                        allBillsTypeFilter === tp.key ? "bg-white text-slate-950 shadow-xs" : "text-slate-500"
                      }`}
                    >
                      {tp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-[11px]">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">Total ({filteredUnifiedBills.length} bills)</span>
                  <b className="text-slate-950 text-xs sm:text-sm tabular-nums">₹{sumTotal.toLocaleString("en-IN")}</b>
                </div>
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-700 block text-[10px]">Received (Jama)</span>
                  <b className="text-emerald-800 text-xs sm:text-sm tabular-nums">₹{sumPaid.toLocaleString("en-IN")}</b>
                </div>
                <div className="p-2 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-amber-800 block text-[10px]">Udhar / Due Left</span>
                  <b className="text-amber-900 text-xs sm:text-sm tabular-nums">₹{sumDue.toLocaleString("en-IN")}</b>
                </div>
              </div>
            </div>

            {filteredUnifiedBills.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <Receipt className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">No bills match your filters</p>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setModalOpen(isProductBased ? "pos_bill" : "sale")}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                  >
                    + Create Bill
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen("sale")}
                    className="px-4 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100 transition"
                  >
                    + Add Credit / Partial Bill
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredUnifiedBills.map((b) => {
                    const waDigits = formatWaDigits(b.phone);
                    const waText = encodeURIComponent(
                      `Namaste ${b.party},\nBill: ${b.billNo} (${b.date || "Today"})\nTotal: ₹${b.total.toLocaleString("en-IN")}\nPaid: ₹${b.paid.toLocaleString("en-IN")}${b.partialPaidDate ? ` (${b.partialPaidDate})` : ""}\nBalance Due: ₹${b.due.toLocaleString("en-IN")}\nThank you — ${data.businessProfile?.companyName || "Dammerz"}`
                    );
                    return (
                      <div key={b.key} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span
                                className={`font-bold px-1.5 py-0.5 rounded uppercase ${
                                  b.kind === "pos"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-slate-100 text-slate-700 border border-slate-200"
                                }`}
                              >
                                {b.kind === "pos" ? "POS" : "BILL"}
                              </span>
                              <span className="font-mono font-bold text-slate-800">{b.billNo}</span>
                              {b.date && <span className="text-slate-500 font-semibold">• {b.date}</span>}
                            </div>
                            <div className="font-bold text-sm text-slate-950 truncate mt-0.5">{b.party}</div>
                            <div className="text-[11px] text-slate-500 truncate">{b.summary}</div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-extrabold text-slate-950 tabular-nums">
                              ₹{b.total.toLocaleString("en-IN")}
                            </div>
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getBillStatusBadgeClasses(b.status)}`}
                            >
                              {b.status === "paid" ? "Paid" : b.status === "partial" ? "Partial" : "Udhar"}
                            </span>
                          </div>
                        </div>

                        {b.due > 0 && (
                          <div className="flex items-center justify-between text-[11px] px-3 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
                            <span className="font-bold text-emerald-700">
                              Paid: ₹{b.paid.toLocaleString("en-IN")}
                              {b.partialPaidDate ? ` (${b.partialPaidDate})` : ""}
                            </span>
                            <span className="font-extrabold text-amber-900">
                              Due: ₹{b.due.toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {onOpenEditBill && (
                            <button
                              type="button"
                              onClick={() => onOpenEditBill({ kind: b.kind, id: b.id })}
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{b.due > 0 ? "Pay / Edit" : "History / Edit"}</span>
                            </button>
                          )}
                          {b.due > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (b.kind === "pos" && handleMarkShopSalePaid) handleMarkShopSalePaid(b.id);
                                else if (b.kind === "invoice") handleMarkSalePaid(b.id);
                              }}
                              className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (b.kind === "pos") setSelectedShopBillForPrint(b.raw);
                              else setSelectedInvoiceForBill(b.raw);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Bill</span>
                          </button>
                          <a
                            href={`https://wa.me/${waDigits}?text=${waText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>WA</span>
                          </a>
                          {userRole === "owner" && (handleDeleteSale || handleDeleteShopSale) && (
                            <button
                              type="button"
                              title="Delete Bill"
                              onClick={() => {
                                if (b.kind === "pos" && handleDeleteShopSale) handleDeleteShopSale(b.id, b.billNo);
                                else if (b.kind === "invoice" && handleDeleteSale) handleDeleteSale(b.id, b.billNo);
                              }}
                              className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Bill #</th>
                        <th className="px-4 py-3">Customer / Items</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Paid (Jama)</th>
                        <th className="px-4 py-3 text-right">Due (Udhar)</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUnifiedBills.map((b) => {
                        const waDigits = formatWaDigits(b.phone);
                        const waText = encodeURIComponent(
                          `Namaste ${b.party},\nBill: ${b.billNo} (${b.date || "Today"})\nTotal: ₹${b.total.toLocaleString("en-IN")}\nPaid: ₹${b.paid.toLocaleString("en-IN")}${b.partialPaidDate ? ` (${b.partialPaidDate})` : ""}\nBalance Due: ₹${b.due.toLocaleString("en-IN")}\nThank you — ${data.businessProfile?.companyName || "Dammerz"}`
                        );
                        return (
                          <tr key={b.key} className="hover:bg-slate-50/70 transition">
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <div className="font-bold text-slate-900">{b.date || "-"}</div>
                              {b.kind === "invoice" && b.dueDate && b.dueDate !== b.date && b.due > 0 && (
                                <div className="text-[10px] text-amber-700 font-semibold">Due: {b.dueDate}</div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <div className="font-mono font-bold text-slate-900">{b.billNo}</div>
                              <span
                                className={`inline-block mt-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                  b.kind === "pos"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-slate-100 text-slate-700 border border-slate-200"
                                }`}
                              >
                                {b.kind === "pos" ? "POS Bill" : "Customer Bill"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 max-w-[260px]">
                              <div className="font-bold text-slate-950 truncate">{b.party}</div>
                              <div className="text-[11px] text-slate-500 truncate">{b.summary}</div>
                            </td>
                            <td className="px-4 py-3.5 text-right font-extrabold text-slate-950 tabular-nums whitespace-nowrap">
                              ₹{b.total.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="font-bold text-emerald-700 tabular-nums">
                                ₹{b.paid.toLocaleString("en-IN")}
                              </div>
                              {b.paid > 0 && (
                                <div className="text-[10px] text-slate-500">
                                  {b.modeLabel}
                                  {b.partialPaidDate ? ` · ${b.partialPaidDate}` : ""}
                                  {b.paymentCount > 1 ? ` (${b.paymentCount}x)` : ""}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right font-extrabold tabular-nums whitespace-nowrap">
                              <span className={b.due > 0 ? "text-amber-800" : "text-slate-300"}>
                                {b.due > 0 ? `₹${b.due.toLocaleString("en-IN")}` : "₹0"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getBillStatusBadgeClasses(b.status)}`}
                              >
                                {b.status === "paid" ? "Paid" : b.status === "partial" ? "Partial" : "Udhar"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {onOpenEditBill && (
                                  <button
                                    type="button"
                                    title="Payments & Edit Bill"
                                    onClick={() => onOpenEditBill({ kind: b.kind, id: b.id })}
                                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition inline-flex items-center gap-1"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>{b.due > 0 ? "Pay / Edit" : "Edit"}</span>
                                  </button>
                                )}
                                {b.due > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (b.kind === "pos" && handleMarkShopSalePaid) handleMarkShopSalePaid(b.id);
                                      else if (b.kind === "invoice") handleMarkSalePaid(b.id);
                                    }}
                                    className="px-2 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100 transition"
                                  >
                                    Paid
                                  </button>
                                )}
                                <button
                                  type="button"
                                  title="Print / View Bill"
                                  onClick={() => {
                                    if (b.kind === "pos") setSelectedShopBillForPrint(b.raw);
                                    else setSelectedInvoiceForBill(b.raw);
                                  }}
                                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                                <a
                                  href={`https://wa.me/${waDigits}?text=${waText}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Send on WhatsApp"
                                  className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
                                >
                                  <Smartphone className="w-3.5 h-3.5" />
                                </a>
                                {userRole === "owner" && (handleDeleteSale || handleDeleteShopSale) && (
                                  <button
                                    type="button"
                                    title="Delete Bill"
                                    onClick={() => {
                                      if (b.kind === "pos" && handleDeleteShopSale) handleDeleteShopSale(b.id, b.billNo);
                                      else if (b.kind === "invoice" && handleDeleteSale) handleDeleteSale(b.id, b.billNo);
                                    }}
                                    className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 1: CUSTOMER ORDERS & DELIVERY PIPELINE */}
      {salesTab === "orders" && (
        <div className="space-y-4">
          {/* Search + Status Pills */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order #, customer, item, or delivery address..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] font-bold">
              {(
                [
                  ["all", `All (${orders.length})`],
                  ["new_order", "New Order"],
                  ["packed", "Packed"],
                  ["dispatched", "Dispatched"],
                  ["delivered", "Delivered"],
                ] as const
              ).map(([stKey, stLabel]) => (
                <button
                  key={stKey}
                  type="button"
                  onClick={() => setOrderStatusFilter(stKey)}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                    orderStatusFilter === stKey
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {stLabel}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-indigo-500 mx-auto" />
              <h3 className="font-bold text-slate-900 text-base">No Customer Orders Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Log incoming WhatsApp, phone, or counter delivery orders here to track packing, dispatch, COD/udhar payment, and auto-deduct stock.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen("customer_order")}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm"
              >
                + Create First Order
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredOrders.map((order) => {
                const meta = orderStatusMeta[order.orderStatus] || orderStatusMeta.new_order;
                const cleanPhone = formatWaDigits(order.customerPhone);
                const waText = encodeURIComponent(
                  isSimpleMode
                    ? `Namaste ${order.customerName} Ji,\nOrder *${order.orderNumber}* (${order.itemsSummary}) status: *${meta.label}*.\nAmount: ₹${order.totalAmount.toLocaleString("en-IN")} (${order.paymentStatus.toUpperCase()}).\n- ${data.businessProfile?.companyName || "Dammerz"}`
                    : `Hello ${order.customerName},\nYour order *${order.orderNumber}* (${order.itemsSummary}) is currently *${meta.label}*.\nTotal: ₹${order.totalAmount.toLocaleString("en-IN")} (${order.paymentStatus.toUpperCase()}).\n- ${data.businessProfile?.companyName || "Dammerz"}`
                );
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-indigo-300 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-extrabold text-slate-900 px-2.5 py-0.5 rounded-lg bg-slate-100">
                            {order.orderNumber}
                          </span>
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>
                            {meta.label}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600">
                            {order.channel}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium shrink-0">{order.orderDate}</span>
                      </div>

                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-extrabold text-slate-950 text-base">{order.customerName}</h3>
                          <span className="text-lg font-extrabold text-slate-950 shrink-0">
                            ₹{order.totalAmount.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="mt-1 space-y-1 text-xs text-slate-600">
                          <p className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{order.customerPhone || "No phone"}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-500 truncate">{order.shopName}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{order.deliveryAddress || "Counter Pickup"}</span>
                          </p>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1">
                            <Package className="w-3 h-3" />
                            <span>Items Ordered</span>
                            {order.lineItems && order.lineItems.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 normal-case">
                                {order.lineItems.length} item{order.lineItems.length > 1 ? "s" : ""}
                              </span>
                            )}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              order.paymentStatus === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : order.paymentStatus === "cod"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {order.paymentStatus === "cod" ? "Cash on Delivery" : order.paymentStatus}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-900 mt-1">{order.itemsSummary}</p>
                        {order.deliveryDate && (
                          <p className="text-[10px] text-slate-500 mt-1">Delivery Target: {order.deliveryDate}</p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {meta.next && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceOrderStatus(order.id, meta.next!)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 active:scale-95 transition shadow-2xs"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>{meta.nextLabel}</span>
                          </button>
                        )}
                        {order.paymentStatus !== "paid" && order.orderStatus !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() => handleMarkOrderPaid(order.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Paid</span>
                          </button>
                        )}
                        {!order.convertedToInvoice && order.orderStatus !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() => handleConvertOrderToSale(order.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold hover:bg-slate-50 transition"
                          >
                            <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                            <span>Create Bill</span>
                          </button>
                        )}
                        {order.convertedToInvoice && (
                          <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                            ✓ {order.convertedToInvoice}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${waText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold hover:bg-emerald-100 transition"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        {order.orderStatus !== "delivered" && order.orderStatus !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceOrderStatus(order.id, "cancelled")}
                            className="px-2.5 py-1.5 rounded-xl text-red-600 hover:bg-red-50 font-semibold transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GST INVOICES & LENA HAI (UDHAR) */}
      {/* TAB 2: GST INVOICES & CLIENT RECEIVABLES */}
      {salesTab === "invoices" && (() => {
        const totalRetentionHeldInr = data.sales
          .filter((s) => (s.retentionHeld || 0) > 0 && !s.retentionReleased)
          .reduce((acc, s) => acc + (s.retentionHeld || 0), 0);
        const totalTdsDeductedByClients = data.sales.reduce((acc, s) => acc + (s.tdsDeducted || 0), 0);
        return (
        <div className="space-y-4">
          {!isSimpleMode && !isProductBased && (totalRetentionHeldInr > 0 || totalTdsDeductedByClients > 0) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  <b className="text-amber-950">DLP Retention Escrow Held:</b>{" "}
                  <b className="text-amber-800">₹{totalRetentionHeldInr.toLocaleString("en-IN")}</b>
                </span>
                {totalTdsDeductedByClients > 0 && (
                  <span>
                    <b className="text-slate-700">Client TDS Deducted (26AS Credit):</b>{" "}
                    <b className="text-slate-900">₹{totalTdsDeductedByClients.toLocaleString("en-IN")}</b>
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-amber-800">
                Track &amp; release retention upon project handover / DLP completion
              </span>
            </div>
          )}
          {data.sales.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Receipt className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {isProductBased ? "No Sales Invoices Logged" : "No Client Invoices Logged"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {isProductBased
                  ? "Create GST or Udhar sales invoices, or convert any Customer Order into a bill in 1 tap."
                  : "Create GST invoices for clients, track running bill milestones and payment receipts."}
              </p>
              <button
                type="button"
                onClick={() => setModalOpen("sale")}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                + Create First Invoice
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              {/* Mobile App Invoice Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {data.sales.map((sale) => {
                  const netCollectibleDue = getSaleCollectibleDue(sale);
                  const billTypeBadge =
                    sale.billType === "ra_bill"
                      ? "RA BILL"
                      : sale.billType === "milestone"
                        ? "MILESTONE"
                        : sale.billType === "amc"
                          ? "AMC"
                          : null;
                  return (
                    <div key={sale.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-slate-900">{sale.invoiceNumber}</span>
                            {billTypeBadge && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {billTypeBadge}
                              </span>
                            )}
                          </div>
                          <div className="font-bold text-sm text-slate-950 truncate mt-0.5">
                            {sale.clientBusinessName || sale.clientName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {sale.clientBusinessName ? `${sale.clientName} • ` : ""}
                            {sale.siteName}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-slate-950 tabular-nums">
                            ₹{sale.totalAmount.toLocaleString("en-IN")}
                          </div>
                          <span
                            className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                              sale.paymentStatus === "paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {sale.paymentStatus}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 bg-slate-50 rounded-xl px-3 py-1.5">
                        <span>Base: ₹{sale.amount.toLocaleString("en-IN")}</span>
                        <span>
                          {sale.taxGst > 0
                            ? `${sale.gstRatePct ?? Math.round((sale.taxGst / Math.max(1, sale.amount)) * 100)}% GST: ₹${sale.taxGst.toLocaleString("en-IN")}`
                            : "0% Non-GST (₹0)"}
                        </span>
                        {sale.billDate && <span>Date: {sale.billDate}</span>}
                      </div>
                      {sale.paymentStatus !== "paid" && ((sale.paidAmount || 0) > 0 || (sale.retentionHeld || 0) > 0 || (sale.tdsDeducted || 0) > 0) && (
                        <div className="text-[11px] font-semibold text-emerald-700">
                          {(sale.paidAmount || 0) > 0
                            ? `Paid ₹${(sale.paidAmount || 0).toLocaleString("en-IN")}${sale.partialPaidDate ? ` (${sale.partialPaidDate})` : ""} • `
                            : ""}
                          Net Due ₹{netCollectibleDue.toLocaleString("en-IN")}
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        {sale.paymentStatus !== "paid" && (
                          <>
                            {onOpenReceiveCustomerPayment && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenReceiveCustomerPayment({
                                    name: sale.clientName,
                                    dueAmount: netCollectibleDue,
                                  })
                                }
                                className="flex-1 min-w-[90px] inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition"
                              >
                                <span>{isSimpleMode ? "Jama" : "Receive Pay"}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleMarkSalePaid(sale.id)}
                              className="flex-1 min-w-[90px] inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Mark Paid</span>
                            </button>
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(
                                isSimpleMode
                                  ? `Namaste ${sale.clientName} Ji, aapka ₹${netCollectibleDue.toLocaleString("en-IN")} ka baki hisab (${sale.invoiceNumber}) ${data.businessProfile?.companyName || "Dammerz"} par pending hai. Kripya payment kar dein. Shukriya!`
                                  : `Hello ${sale.clientName}, this is a gentle reminder for ${billTypeBadge || "Invoice"} ${sale.invoiceNumber} (Net Due: ₹${netCollectibleDue.toLocaleString("en-IN")}) pending with ${data.businessProfile?.companyName || "Dammerz"}. Thank you!`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 hover:bg-amber-100 transition"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                              <span>Remind</span>
                            </a>
                          </>
                        )}
                        {(sale.retentionHeld || 0) > 0 && !sale.retentionReleased && handleReleaseRetention && (
                          <button
                            type="button"
                            onClick={() => handleReleaseRetention(sale.id)}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-bold border border-indigo-200 hover:bg-indigo-100 transition"
                          >
                            <span>Release Ret</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedInvoiceForBill(sale)}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 hover:bg-blue-100 transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Bill</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Invoice #</th>
                    <th className="px-5 py-3.5">{isProductBased ? "Customer / Party" : "Client Name"}</th>
                    <th className="px-5 py-3.5">{isProductBased ? "Shop / Branch" : "Site"}</th>
                    <th className="px-5 py-3.5">Base Amount</th>
                    <th className="px-5 py-3.5">GST (Rate &amp; Tax)</th>
                    <th className="px-5 py-3.5">Total Amount</th>
                    <th className="px-5 py-3.5">Payment Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.sales.map((sale) => {
                    const netCollectibleDue = getSaleCollectibleDue(sale);
                    const billTypeBadge =
                      sale.billType === "ra_bill"
                        ? "RA BILL"
                        : sale.billType === "milestone"
                          ? "MILESTONE"
                          : sale.billType === "amc"
                            ? "AMC"
                            : null;
                    return (
                    <tr key={sale.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-4">
                        <div className="font-mono font-bold text-slate-900">{sale.invoiceNumber}</div>
                        {sale.billDate && (
                          <div className="text-[10px] text-slate-500 font-medium">{sale.billDate}</div>
                        )}
                        {billTypeBadge && (
                          <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {billTypeBadge}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-950">
                          {sale.clientBusinessName || sale.clientName}
                        </div>
                        {sale.clientBusinessName && (
                          <div className="text-[11px] text-slate-600">{sale.clientName}</div>
                        )}
                        {sale.clientGstin && (
                          <span className="inline-block mt-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            GSTIN: {sale.clientGstin}
                          </span>
                        )}
                        {(sale.clientAddress || sale.workDescription || sale.itemsSummary) && (
                          <div className="text-[11px] text-slate-500 max-w-[220px] truncate mt-0.5">
                            {sale.clientAddress || sale.itemsSummary || sale.workDescription}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">{sale.siteName}</td>
                      <td className="px-5 py-4">₹{sale.amount.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-800">₹{sale.taxGst.toLocaleString("en-IN")}</div>
                        <span
                          className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                            sale.taxGst > 0
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {sale.taxGst > 0
                            ? `${sale.gstRatePct ?? Math.round((sale.taxGst / Math.max(1, sale.amount)) * 100)}% GST`
                            : "0% Non-GST"}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-extrabold text-slate-950">
                        <div>₹{sale.totalAmount.toLocaleString("en-IN")}</div>
                        {((sale.retentionHeld || 0) > 0 || (sale.tdsDeducted || 0) > 0) && (
                          <div className="text-[10px] font-semibold text-slate-500 mt-0.5 space-x-1.5">
                            {(sale.retentionHeld || 0) > 0 && (
                              <span className={sale.retentionReleased ? "text-emerald-700" : "text-amber-700"}>
                                {sale.retentionReleased ? "Ret Released ✓" : `Ret ₹${(sale.retentionHeld || 0).toLocaleString("en-IN")}`}
                              </span>
                            )}
                            {(sale.tdsDeducted || 0) > 0 && (
                              <span>• TDS ₹{(sale.tdsDeducted || 0).toLocaleString("en-IN")}</span>
                            )}
                          </div>
                        )}
                        {sale.paymentStatus !== "paid" && ((sale.paidAmount || 0) > 0 || (sale.retentionHeld || 0) > 0 || (sale.tdsDeducted || 0) > 0) && (
                          <div className="text-[10px] font-semibold text-emerald-700">
                            {(sale.paidAmount || 0) > 0
                              ? `Paid ₹${(sale.paidAmount || 0).toLocaleString("en-IN")}${sale.partialPaidDate ? ` (${sale.partialPaidDate})` : ""} • `
                              : ""}
                            Net Due ₹{netCollectibleDue.toLocaleString("en-IN")}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                            sale.paymentStatus === "paid"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {sale.paymentStatus}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                          {sale.paymentStatus !== "paid" && (
                            <>
                              {onOpenReceiveCustomerPayment && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenReceiveCustomerPayment({
                                      name: sale.clientName,
                                      dueAmount: netCollectibleDue,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 transition shadow-2xs"
                                >
                                  <span>{isSimpleMode ? "Jama" : "Receive Pay"}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleMarkSalePaid(sale.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-2xs"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Mark Paid</span>
                              </button>
                              <a
                                href={`https://wa.me/?text=${encodeURIComponent(
                                  isSimpleMode
                                    ? `Namaste ${sale.clientName} Ji, aapka ₹${netCollectibleDue.toLocaleString("en-IN")} ka baki hisab (${sale.invoiceNumber}) ${data.businessProfile?.companyName || "Dammerz"} par pending hai. Kripya payment kar dein. Shukriya!`
                                    : `Hello ${sale.clientName}, this is a gentle reminder for ${billTypeBadge || "Invoice"} ${sale.invoiceNumber} (Net Due: ₹${netCollectibleDue.toLocaleString("en-IN")}) pending with ${data.businessProfile?.companyName || "Dammerz"}. Thank you!`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold border border-amber-200 hover:bg-amber-100 transition shadow-2xs"
                              >
                                <Smartphone className="w-3 h-3" />
                                <span>Remind</span>
                              </a>
                            </>
                          )}
                          {(sale.retentionHeld || 0) > 0 && !sale.retentionReleased && handleReleaseRetention && (
                            <button
                              type="button"
                              onClick={() => handleReleaseRetention(sale.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 font-semibold border border-indigo-200 hover:bg-indigo-100 transition shadow-2xs"
                            >
                              <span>Release Retention</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceForBill(sale)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-200 hover:bg-blue-100 transition shadow-2xs"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Bill</span>
                          </button>
                          {onOpenEditBill && (
                            <button
                              type="button"
                              onClick={() => onOpenEditBill({ kind: "invoice", id: sale.id })}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-100 transition shadow-2xs"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )}
                          {userRole === "owner" && handleDeleteSale && (
                            <button
                              type="button"
                              title="Delete Bill"
                              onClick={() => handleDeleteSale(sale.id, sale.invoiceNumber)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {/* TAB 3: RETAIL COUNTER POS BILLS */}
      {salesTab === "pos" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder="Search POS bill #, customer name, or items..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("pos_bill")}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shrink-0"
            >
              + New Counter POS Bill
            </button>
          </div>

          {filteredPosBills.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-2">
              <Store className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="font-bold text-slate-900 text-base">No Counter POS Bills Logged</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Generate instant counter bills with UPI/Cash/Card/Khata and auto-deduct shop inventory.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              {/* Mobile POS Receipt Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredPosBills.map((s) => (
                  <div key={s.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-extrabold text-slate-900">{s.billNumber}</span>
                          <span className="text-[10px] text-slate-500">{s.date}</span>
                        </div>
                        <div className="font-bold text-sm text-slate-950 truncate mt-0.5">
                          {s.customerBusinessName || s.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{s.shopName} • {s.customerPhone}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-sm font-extrabold tabular-nums ${s.paymentMode === "CREDIT" ? "text-amber-700" : "text-emerald-700"}`}>
                          ₹{s.totalAmount.toLocaleString("en-IN")}
                        </div>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                            s.paymentMode === "CREDIT"
                              ? "bg-amber-100 text-amber-900 border border-amber-200"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {s.paymentMode === "CREDIT"
                            ? (s.paidAmount || 0) > 0
                              ? "PARTIAL (Udhar)"
                              : isSimpleMode
                                ? "CREDIT (Udhar)"
                                : "CREDIT (Due)"
                            : s.paymentMode}
                        </span>
                        {s.paymentMode === "CREDIT" && (s.paidAmount || 0) > 0 && (
                          <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                            <span className="text-emerald-700">
                              Paid ₹{(s.paidAmount || 0).toLocaleString("en-IN")}
                              {s.partialPaidDate ? ` (${s.partialPaidDate})` : ""}
                            </span> ·{" "}
                            <span className="text-amber-800">Due ₹{getShopSaleCreditDue(s).toLocaleString("en-IN")}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{s.itemsSummary}</p>
                    <div className="text-[10px] font-semibold text-slate-500">
                      {s.taxGst > 0
                        ? `Incl. ${s.gstRatePct ?? Math.round((s.taxGst / Math.max(1, s.totalAmount - s.taxGst)) * 100)}% GST: ₹${s.taxGst.toLocaleString("en-IN")}`
                        : "0% Non-GST (₹0 Tax)"}
                    </div>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {s.paymentMode === "CREDIT" && handleMarkShopSalePaid && (
                        <button
                          type="button"
                          onClick={() => handleMarkShopSalePaid(s.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Paid</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedShopBillForPrint(s)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 hover:bg-emerald-100 transition"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>View Slip</span>
                      </button>
                      {onOpenEditBill && (
                        <button
                          type="button"
                          onClick={() => onOpenEditBill({ kind: "pos", id: s.id })}
                          className="p-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {userRole === "owner" && handleDeleteShopSale && (
                        <button
                          type="button"
                          onClick={() => handleDeleteShopSale(s.id, s.billNumber)}
                          className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Bill #</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Shop / Counter</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Items Summary</th>
                    <th className="px-5 py-3.5">Mode</th>
                    <th className="px-5 py-3.5">Total Amount</th>
                    <th className="px-5 py-3.5 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredPosBills.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-4 font-mono font-bold text-slate-900">{s.billNumber}</td>
                      <td className="px-5 py-4 text-slate-500">{s.date}</td>
                      <td className="px-5 py-4 font-semibold text-slate-900">{s.shopName}</td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">
                          {s.customerBusinessName || s.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.customerBusinessName ? `${s.customerName} • ` : ""}
                          {s.customerPhone}
                        </div>
                        {s.customerGstin && (
                          <span className="inline-block mt-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            GSTIN: {s.customerGstin}
                          </span>
                        )}
                        {s.customerAddress && (
                          <div className="text-[10px] text-slate-500 max-w-[200px] truncate">{s.customerAddress}</div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        <div>{s.itemsSummary}</div>
                        {s.lineItems && s.lineItems.length > 1 && (
                          <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {s.lineItems.length} items itemized
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                            s.paymentMode === "CREDIT"
                              ? "bg-amber-100 text-amber-900 border border-amber-200"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {s.paymentMode === "CREDIT"
                            ? (s.paidAmount || 0) > 0
                              ? "PARTIAL (Udhar)"
                              : isSimpleMode
                                ? "CREDIT (Udhar)"
                                : "CREDIT (Due)"
                            : s.paymentMode}
                        </span>
                        {s.paymentMode === "CREDIT" && (s.paidAmount || 0) > 0 && (
                          <div className="text-[10px] font-bold text-slate-600 mt-1">
                            <span className="text-emerald-700">
                              Paid ₹{(s.paidAmount || 0).toLocaleString("en-IN")}
                              {s.partialPaidDate ? ` (${s.partialPaidDate})` : ""}
                            </span> ·{" "}
                            <span className="text-amber-800">Due ₹{getShopSaleCreditDue(s).toLocaleString("en-IN")}</span>
                          </div>
                        )}
                      </td>
                      <td
                        className={`px-5 py-4 font-extrabold ${
                          s.paymentMode === "CREDIT" ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        <div>₹{s.totalAmount.toLocaleString("en-IN")}</div>
                        <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                          {s.taxGst > 0
                            ? `${s.gstRatePct ?? Math.round((s.taxGst / Math.max(1, s.totalAmount - s.taxGst)) * 100)}% GST (₹${s.taxGst.toLocaleString("en-IN")})`
                            : "0% Non-GST"}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {s.paymentMode === "CREDIT" && handleMarkShopSalePaid && (
                            <button
                              type="button"
                              onClick={() => handleMarkShopSalePaid(s.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-2xs"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Mark Paid</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedShopBillForPrint(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                          >
                            <Printer className="w-3 h-3" />
                            <span>View Slip</span>
                          </button>
                          {onOpenEditBill && (
                            <button
                              type="button"
                              onClick={() => onOpenEditBill({ kind: "pos", id: s.id })}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}
                          {userRole === "owner" && handleDeleteShopSale && (
                            <button
                              type="button"
                              title="Delete Bill"
                              onClick={() => handleDeleteShopSale(s.id, s.billNumber)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GRAHAK KHATA & REPEAT CUSTOMER CRM */}
      {salesTab === "customers" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customer / party name or mobile number..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <span className="text-[11px] font-semibold text-slate-500 shrink-0">
              {isSimpleMode ? "Auto-built from Orders, Bills & Credit (Udhar)" : "Auto-built from Orders, Bills & Invoices"}
            </span>
          </div>

          {customerKhataList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-2">
              <Users className="w-10 h-10 text-amber-500 mx-auto" />
              <h3 className="font-bold text-slate-900 text-base">
                {isSimpleMode ? "No Customers in Book (Khata) Yet" : "No Customers Logged Yet"}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Every order, POS bill, or {isSimpleMode ? "credit (udhar)" : "unpaid invoice"} entry automatically adds the party here so you can call or send WhatsApp reminders in 1 tap.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {customerKhataList.map((cust) => {
                const digits = formatWaDigits(cust.phone);
                const reminderText = encodeURIComponent(
                  isSimpleMode
                    ? cust.udharDue > 0
                      ? `Namaste ${cust.name} Ji,\nAapka ₹${cust.udharDue.toLocaleString("en-IN")} ka baki hisab (${data.businessProfile?.companyName || "Dammerz"}) par pending hai.\nKripya payment clear kar dein. Dhanyawad!`
                      : `Namaste ${cust.name} Ji,\n${data.businessProfile?.companyName || "Dammerz"} ki taraf se namaskar! Naya maal aur rate stock mein ready hai — jab bhi zaroorat ho batayein.`
                    : cust.udharDue > 0
                      ? `Hello ${cust.name},\nFriendly reminder: ₹${cust.udharDue.toLocaleString("en-IN")} is currently pending with ${data.businessProfile?.companyName || "Dammerz"}. Please share payment update at your convenience.`
                      : `Hello ${cust.name},\nGreetings from ${data.businessProfile?.companyName || "Dammerz"}! Fresh inventory & latest rates are available — let us know if you need an order.`
                );
                return (
                  <div
                    key={cust.name}
                    className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3 ${
                      cust.udharDue > 0 ? "border-amber-300 bg-amber-50/15" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-slate-950 text-sm truncate">{cust.name}</h3>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{cust.phone || "No number saved"}</span>
                          </p>
                        </div>
                        {cust.udharDue > 0 ? (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                            {isSimpleMode ? "Credit Due (Udhar Baki)" : "Payment Due"}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                            Clear ✓
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Business</span>
                          <span className="font-extrabold text-slate-950">₹{cust.totalSpent.toLocaleString("en-IN")}</span>
                          <span className="text-[10px] text-slate-500 block">{cust.txCount} Bills/Orders</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 font-bold uppercase block">
                            {isSimpleMode ? "To Collect (Lena Hai)" : "Pending Receivable"}
                          </span>
                          <span className={`font-extrabold ${cust.udharDue > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                            ₹{cust.udharDue.toLocaleString("en-IN")}
                          </span>
                          {cust.lastDate && <span className="text-[10px] text-slate-400 block">Last: {cust.lastDate}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1 text-xs font-bold">
                      {cust.udharDue > 0 && onOpenReceiveCustomerPayment && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReceiveCustomerPayment({
                              name: cust.name,
                              phone: cust.phone,
                              dueAmount: cust.udharDue,
                            })
                          }
                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center justify-center gap-1.5 shadow-2xs transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isSimpleMode ? "Receive Payment (Udhar Jama)" : "Record Customer Payment"}</span>
                        </button>
                      )}
                      <div className="flex items-center gap-2">
                        {digits && (
                          <a
                            href={`tel:${digits}`}
                            className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 inline-flex items-center gap-1 shrink-0"
                          >
                            <Phone className="w-3.5 h-3.5 text-blue-600" />
                            <span>Call</span>
                          </a>
                        )}
                        <a
                          href={`https://wa.me/${digits}?text=${reminderText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex-1 py-2 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-center transition ${
                            cust.udharDue > 0
                              ? "bg-amber-600 hover:bg-amber-700 text-white"
                              : "bg-emerald-600 hover:bg-emerald-700 text-white"
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>{cust.udharDue > 0 ? "WhatsApp Reminder" : "WhatsApp Offer"}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: ESTIMATES / QUOTATIONS & CUSTOMER RETURNS (MAAL WAPSI) */}
      {salesTab === "estimates" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isSimpleMode ? "Price Estimates & Quotations (Rate Quote)" : "Sales Quotations & Proforma Estimates"}
              </h3>
              <p className="text-xs text-slate-500">
                Share rate quotes on WhatsApp and convert accepted quotes to Orders or Invoices in 1 click
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen("stock_return")}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                <span>{isSimpleMode ? "Customer Return (Wapsi)" : "+ Log Return"}</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen("quotation")}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isSimpleMode ? "New Estimate (Quote)" : "Create Quotation"}</span>
              </button>
            </div>
          </div>

          {quotations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-2">
              <FileText className="w-9 h-9 text-blue-500 mx-auto" />
              <p className="text-sm font-bold text-slate-900">No Estimates / Quotations Yet</p>
              <p className="text-xs text-slate-500">Create a quote first before billing a customer order.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {quotations.map((q) => {
                const digits = formatWaDigits(q.customerPhone);
                const waQuoteText = encodeURIComponent(
                  `📄 *Estimate / Rate Quote ${q.quoteNumber}*\n` +
                    `From: ${data.businessProfile?.companyName || "Dammerz"}\n` +
                    `For: ${q.customerName}\n` +
                    `Items: ${q.itemsSummary}\n` +
                    `Total Estimate: *₹${q.totalAmount.toLocaleString("en-IN")}*\n` +
                    `Valid Till: ${q.validUntil}\n` +
                    `Reply YES to confirm your order!`
                );
                return (
                  <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                          {q.quoteNumber}
                        </span>
                        <h4 className="font-bold text-slate-950 text-sm mt-1.5">{q.customerName}</h4>
                        <p className="text-[11px] text-slate-500">
                          {q.customerPhone || "No phone"} • Valid till {q.validUntil}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-extrabold text-slate-950 tabular-nums">
                          ₹{q.totalAmount.toLocaleString("en-IN")}
                        </p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                            q.status === "converted"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {q.convertedToBill ? `Converted (${q.convertedToBill})` : q.status}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      {q.itemsSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-bold">
                      <a
                        href={`https://wa.me/${digits}?text=${waQuoteText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center gap-1"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>WhatsApp Quote</span>
                      </a>
                      {q.status !== "converted" && handleConvertQuotation && (
                        <>
                          {isProductBased ? (
                            <button
                              type="button"
                              onClick={() => handleConvertQuotation(q.id, "order")}
                              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
                            >
                              → Make Order
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleConvertQuotation(q.id, "site")}
                              className="px-3 py-1.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700"
                            >
                              → Start Project Site
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleConvertQuotation(q.id, "sale")}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
                          >
                            → Make Invoice
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {salesReturns.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600" />
                <span>{isSimpleMode ? "Customer Stock Returns (Maal Wapsi Log)" : "Customer Credit & Return Log"} ({salesReturns.length})</span>
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {salesReturns.map((ret) => (
                  <div key={ret.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-slate-700 mr-2">{ret.returnNumber}</span>
                      <span className="font-bold text-slate-900">{ret.partyName}</span>
                      <span className="text-slate-500 ml-2">
                        • +{ret.quantity} {ret.unit} {ret.itemName} ({ret.reason})
                      </span>
                    </div>
                    <span className="font-bold text-rose-700 tabular-nums">
                      Credit ₹{ret.refundAmount.toLocaleString("en-IN")} • {ret.date}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
