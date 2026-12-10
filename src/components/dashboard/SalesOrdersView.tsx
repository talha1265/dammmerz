"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Download,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Smartphone,
  Store,
  Truck,
} from "lucide-react";
import { MockState } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";

export interface SalesOrdersViewProps {
  data: MockState;
  isSimpleMode: boolean;
  isProductBased: boolean;
  salesTab: "orders" | "invoices" | "pos";
  setSalesTab: React.Dispatch<React.SetStateAction<"orders" | "invoices" | "pos">>;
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
}

export const SalesOrdersView: React.FC<SalesOrdersViewProps> = ({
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
}) => {
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | "new_order" | "packed" | "dispatched" | "delivered" | "cancelled"
  >("all");
  const [posSearch, setPosSearch] = useState("");

  const orders = data.customerOrders || [];
  const shopSales = data.shopSales || [];

  const activeOrdersCount = orders.filter((o) => o.orderStatus === "new_order" || o.orderStatus === "packed").length;
  const dispatchedCount = orders.filter((o) => o.orderStatus === "dispatched").length;
  const deliveredCount = orders.filter((o) => o.orderStatus === "delivered").length;
  const totalOrdersValue = orders
    .filter((o) => o.orderStatus !== "cancelled")
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const totalPosInr = shopSales.reduce((acc, b) => acc + b.totalAmount, 0);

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

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">
            {isProductBased
              ? isSimpleMode
                ? "Bikri, Customer Orders & Udhar"
                : "Sales, Customer Orders & POS Billing"
              : isSimpleMode
              ? "Bikri & Udhar Khata (Sales)"
              : "Sales & Client GST Invoices"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isProductBased
              ? isSimpleMode
                ? "Take WhatsApp/phone customer orders, track packing & delivery, issue counter bills, and collect udhar."
                : "Manage incoming retail/wholesale orders (New → Packed → Dispatched → Delivered), GST invoices, and POS receipts."
              : isSimpleMode
              ? "Track cash bills, customer udhar (Lena Hai), and send polite WhatsApp payment reminders in 1 tap."
              : "Manage project billing, running account (RA) bills, and 18% GST reconciliation."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportSalesCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("customer_order")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:bg-indigo-700 transition"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>+ New Order</span>
          </button>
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
            <span>{isSimpleMode ? "+ New Sale / Udhar" : "Generate Invoice"}</span>
          </button>
        </div>
      </div>

      {/* Unified Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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

        <div
          onClick={() => setSalesTab("invoices")}
          className={`p-3.5 sm:p-4 rounded-2xl border shadow-xs cursor-pointer transition ${
            salesTab === "invoices" ? "bg-slate-50 border-slate-400" : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500">
            {isSimpleMode ? "Total Bikri (Invoices + POS)" : "Total Billed & Orders"}
          </span>
          <p className="text-base sm:text-xl font-extrabold text-slate-950 mt-0.5 truncate">
            ₹{(totalSalesInr + totalPosInr).toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Orders Book: ₹{totalOrdersValue.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-emerald-50/70 p-3.5 sm:p-4 rounded-2xl border border-emerald-200 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-800">
            {isSimpleMode ? "Jama (Received)" : "Collected (Invoices + POS)"}
          </span>
          <p className="text-base sm:text-xl font-extrabold text-emerald-700 mt-0.5 truncate">
            ₹{Math.max(0, totalSalesInr + totalPosInr - totalDebtorsReceivablesInr).toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-emerald-700/80 mt-0.5">{shopSales.length} Counter POS receipts</p>
        </div>

        <div
          onClick={() => setSalesTab("invoices")}
          className="bg-amber-50/80 p-3.5 sm:p-4 rounded-2xl border border-amber-200 shadow-xs cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-amber-900">Lena Hai (Udhar)</span>
          <p className="text-base sm:text-xl font-extrabold text-amber-800 mt-0.5 truncate">
            ₹{totalDebtorsReceivablesInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-amber-800/80 mt-0.5">Pending invoice receivables</p>
        </div>
      </div>

      {/* Sub-Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          onClick={() => setSalesTab("orders")}
          className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
            salesTab === "orders" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>1. Customer Orders &amp; Delivery ({orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSalesTab("invoices")}
          className={`px-3.5 py-2 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition ${
            salesTab === "invoices" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>2. {isSimpleMode ? "Invoices & Udhar Khata" : "GST Invoices & Receivables"} ({data.sales.length})</span>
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
      </div>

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
                const cleanPhone = (order.customerPhone || "").replace(/\D/g, "");
                const waText = encodeURIComponent(
                  `Namaste ${order.customerName} Ji,\nOrder *${order.orderNumber}* (${order.itemsSummary}) ka status abhi *${meta.label}* hai.\nAmount: ₹${order.totalAmount.toLocaleString("en-IN")} (${order.paymentStatus.toUpperCase()}).\n- ${data.businessProfile?.companyName || "Dammerz"}`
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
      {salesTab === "invoices" && (
        <>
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
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <tr>
                    <th className="px-5 py-3.5">Invoice #</th>
                    <th className="px-5 py-3.5">{isProductBased ? "Customer / Party" : "Client Name"}</th>
                    <th className="px-5 py-3.5">{isProductBased ? "Shop / Branch" : "Site"}</th>
                    <th className="px-5 py-3.5">Base Amount</th>
                    <th className="px-5 py-3.5">GST (18%)</th>
                    <th className="px-5 py-3.5">Total Amount</th>
                    <th className="px-5 py-3.5">Payment Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.sales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-5 py-4 font-mono font-bold text-slate-900">{sale.invoiceNumber}</td>
                      <td className="px-5 py-4 font-bold text-slate-950">{sale.clientName}</td>
                      <td className="px-5 py-4">{sale.siteName}</td>
                      <td className="px-5 py-4">₹{sale.amount.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-4 text-slate-500">₹{sale.taxGst.toLocaleString("en-IN")}</td>
                      <td className="px-5 py-4 font-extrabold text-slate-950">
                        ₹{sale.totalAmount.toLocaleString("en-IN")}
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
                                  `Namaste ${sale.clientName} Ji, aapka ₹${sale.totalAmount.toLocaleString("en-IN")} ka baki hisab (${sale.invoiceNumber}) ${data.businessProfile?.companyName || "Dammerz"} par pending hai. Kripya payment kar dein. Shukriya!`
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
                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceForBill(sale)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-200 hover:bg-blue-100 transition shadow-2xs"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Bill</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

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
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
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
                        {s.customerName} <span className="text-slate-400">({s.customerPhone})</span>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{s.itemsSummary}</td>
                      <td className="px-5 py-4">
                        <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-slate-100 text-slate-800">
                          {s.paymentMode}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-extrabold text-emerald-700">
                        ₹{s.totalAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedShopBillForPrint(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                        >
                          <Printer className="w-3 h-3" />
                          <span>View Slip</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
