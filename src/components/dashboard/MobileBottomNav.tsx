"use client";

import React, { memo, useState } from "react";
import {
  BarChart3,
  Bot,
  ClipboardList,
  HardHat,
  LayoutGrid,
  Plus,
  Printer,
  Receipt,
  ShieldAlert,
  ShoppingCart,
  Store,
  Users,
  Wallet,
  Warehouse,
  X,
} from "lucide-react";
import type { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";

export interface MobileBottomNavProps {
  activeView: DashboardViewKey;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  accountType?: "service_based" | "product_based";
  isSimpleMode: boolean;
  pendingApprovalsCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = memo(({
  activeView,
  setActiveView,
  setModalOpen,
  accountType,
  isSimpleMode,
  pendingApprovalsCount,
}) => {
  const [quickAddSheetOpen, setQuickAddSheetOpen] = useState(false);
  const isProduct = accountType === "product_based";

  const tabs: Array<{
    key: DashboardViewKey;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = isProduct
    ? [
        { key: "overview", label: "Home", icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
        { key: "shops", label: "Shops", icon: <Store className="w-[18px] h-[18px]" /> },
        { key: "inventory", label: "Stock", icon: <Warehouse className="w-[18px] h-[18px]" /> },
        { key: "sales", label: "Bills", icon: <Receipt className="w-[18px] h-[18px]" /> },
        { key: "ai_chat", label: "AI", icon: <Bot className="w-[18px] h-[18px]" /> },
        {
          key: "approvals",
          label: "Approve",
          icon: <ShieldAlert className="w-[18px] h-[18px]" />,
          badge: pendingApprovalsCount,
        },
      ]
    : [
        { key: "overview", label: "Home", icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
        { key: "sites", label: "Sites", icon: <HardHat className="w-[18px] h-[18px]" /> },
        { key: "inventory", label: "Stock", icon: <Warehouse className="w-[18px] h-[18px]" /> },
        { key: "sales", label: "Bills", icon: <Receipt className="w-[18px] h-[18px]" /> },
        { key: "ai_chat", label: "AI", icon: <Bot className="w-[18px] h-[18px]" /> },
        {
          key: "approvals",
          label: "Approve",
          icon: <ShieldAlert className="w-[18px] h-[18px]" />,
          badge: pendingApprovalsCount,
        },
      ];

  return (
    <>
      {/* Mobile Native Quick-Create Bottom Action Sheet */}
      {quickAddSheetOpen && (
        <div
          onClick={() => setQuickAddSheetOpen(false)}
          className="md:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3.5 animate-crm-sheet-up"
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-950">
                  {isSimpleMode ? "Quick Add (Naya Entry Karein)" : "Quick Create Action"}
                </h3>
                <p className="text-[11px] text-slate-500">Tap any action to open immediately</p>
              </div>
              <button
                type="button"
                onClick={() => setQuickAddSheetOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-left">
              {isProduct ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("pos_bill");
                    }}
                    className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "New POS Bill" : "Counter POS Bill"}</div>
                      <div className="text-[10px] text-emerald-700 truncate">Quick retail slip</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("sale");
                    }}
                    className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Printer className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Tax Invoice</div>
                      <div className="text-[10px] text-blue-700 truncate">B2B / GST party bill</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("inventory");
                    }}
                    className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <Warehouse className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Add Stock (Maal)" : "Add Product / SKU"}</div>
                      <div className="text-[10px] text-amber-800 truncate">Update catalog</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("purchase");
                    }}
                    className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Purchase (Kharid)" : "Restock Purchase"}</div>
                      <div className="text-[10px] text-indigo-700 truncate">Log supplier PO</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("expense");
                    }}
                    className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Add Kharch" : "Log Expense"}</div>
                      <div className="text-[10px] text-rose-700 truncate">Rent, freight, bills</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setActiveView("staff");
                    }}
                    className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Mark Hajri" : "Staff Attendance"}</div>
                      <div className="text-[10px] text-slate-600 truncate">Today&apos;s present/absent</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setActiveView("reports");
                    }}
                    className="col-span-2 p-3 rounded-2xl bg-indigo-50/80 border border-indigo-200 text-indigo-950 flex items-center justify-between gap-2.5 active:scale-95 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <BarChart3 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {isSimpleMode ? "GST Reports & Hisab / Munafa" : "Reports, P&L & GSTR-1 CSV"}
                        </div>
                        <div className="text-[10px] text-indigo-700 truncate">
                          Download GSTR-1 Tax CSV, Purchases &amp; Profit Summary
                        </div>
                      </div>
                    </div>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("sale");
                    }}
                    className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "New Bill" : "Client / RA Bill"}</div>
                      <div className="text-[10px] text-emerald-700 truncate">Create site invoice</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("dpr");
                    }}
                    className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <ClipboardList className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Daily Site DPR</div>
                      <div className="text-[10px] text-blue-700 truncate">Work &amp; labor update</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setActiveView("staff");
                    }}
                    className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Mark Hajri" : "Site Attendance"}</div>
                      <div className="text-[10px] text-indigo-700 truncate">Workers &amp; overtime</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("purchase");
                    }}
                    className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Material PO</div>
                      <div className="text-[10px] text-amber-800 truncate">Order from vendor</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("expense");
                    }}
                    className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{isSimpleMode ? "Add Kharch" : "Site Expense"}</div>
                      <div className="text-[10px] text-rose-700 truncate">Diesel, rent, travel</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setModalOpen("inventory");
                    }}
                    className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-950 flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                      <Warehouse className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">Add Store Item</div>
                      <div className="text-[10px] text-slate-600 truncate">Stock &amp; materials</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddSheetOpen(false);
                      setActiveView("reports");
                    }}
                    className="col-span-2 p-3 rounded-2xl bg-indigo-50/80 border border-indigo-200 text-indigo-950 flex items-center justify-between gap-2.5 active:scale-95 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <BarChart3 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">
                          {isSimpleMode ? "GST Reports & Hisab / Munafa" : "Reports, P&L & GSTR-1 CSV"}
                        </div>
                        <div className="text-[10px] text-indigo-700 truncate">
                          Download GSTR-1 Tax CSV, Purchases &amp; Profit Summary
                        </div>
                      </div>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Quick-Create Action Button (hidden on chat/WhatsApp screens so Send isn't blocked) */}
      {activeView !== "ai_chat" && activeView !== "whatsapp" && (
        <button
          type="button"
          onClick={() => setQuickAddSheetOpen(true)}
          title="Quick Add Action"
          aria-label="Quick Add Action"
          className="md:hidden fixed bottom-[calc(4.95rem+env(safe-area-inset-bottom))] right-3 z-40 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0b1220] via-slate-900 to-emerald-950 text-emerald-300 ring-1 ring-white/15 shadow-[0_14px_30px_rgba(11,18,32,0.34)] flex items-center justify-center hover:brightness-110 active:scale-95 transition"
        >
          <Plus className="w-5 h-5 stroke-[2.4]" />
        </button>
      )}

      {/* Fixed Native-Style 6-Tab Mobile App Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-xl border-t border-slate-200/80 px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] grid grid-cols-6 items-center shadow-[0_-10px_30px_rgba(15,23,42,0.06)] select-none overflow-hidden"
      >
        {tabs.map((tab) => {
          const isActive = activeView === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              data-active={isActive ? "true" : "false"}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setActiveView(tab.key)}
              className="flex items-center justify-center min-w-0 px-0.5 focus:outline-none"
            >
              <span
                className={`relative flex flex-col items-center justify-center gap-1 w-full max-w-[60px] h-[52px] rounded-2xl text-[9.5px] sm:text-[10px] leading-none transition-all active:scale-95 ${
                  isActive
                    ? "bg-gradient-to-b from-[#0f172a] to-[#090d16] text-white font-bold shadow-[0_6px_16px_rgba(11,18,32,0.24)] ring-1 ring-slate-900/10"
                    : "text-slate-400 font-semibold hover:text-slate-800"
                }`}
              >
                {tab.icon}
                <span className="leading-none whitespace-nowrap truncate max-w-full px-0.5">
                  {tab.label}
                </span>
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white">
                    {tab.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
});
