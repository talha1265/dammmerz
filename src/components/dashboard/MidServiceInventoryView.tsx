"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  FileCheck,
  HardHat,
  History,
  Layers,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShoppingCart,
  Table2,
  Trash2,
  Truck,
  Undo2,
  User,
  Warehouse,
  X,
} from "lucide-react";
import { MockState, STOCK_CATEGORIES, UserRole } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { EasyStockEditPayload, EasyStockMovementLog } from "@/components/dashboard/EasyStockView";
import { ModernSelect } from "@/components/ui/select";

export interface StorehouseUpdatePatch {
  name: string;
  code: string;
  type: "central_hub" | "site_store";
  location: string;
  city: string;
  managerName: string;
  contactPhone: string;
  capacitySqft: number;
}

export interface MidServiceInventoryViewProps {
  data: MockState;
  filteredInventory: MockState["inventory"];
  userRole: UserRole;
  activeServiceSite: MockState["sites"][number] | null;
  onClearLocationFilter: () => void;
  selectedWarehouseFilter: number | "all";
  setSelectedWarehouseFilter: React.Dispatch<React.SetStateAction<number | "all">>;
  inventoryTab: "stock" | "warehouses" | "transfers" | "grn" | "issues";
  setInventoryTab: React.Dispatch<React.SetStateAction<"stock" | "warehouses" | "transfers" | "grn" | "issues">>;
  totalInventoryValuationInr: number;
  exportMidStockCSV: () => void;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onAddStockToWarehouse: (whId: number) => void;
  onPrefillIssueModal: (opts: { location?: string; itemName?: string; unit?: string }) => void;
  onPrefillTransferModal: (opts: { fromLocation?: string; itemName?: string; unit?: string }) => void;
  onPrefillPurchaseModal: (item: MockState["inventory"][number]) => void;
  onPrefillGrnModal: (destination?: string) => void;
  handleQuickAdjustStock: (itemId: number, delta: number) => void;
  handleUpdateInventoryFull: (itemId: number, payload: EasyStockEditPayload) => void;
  handleDeleteInventoryItem: (itemId: number, itemName: string) => void;
  handleDeleteWarehouse: (whId: number, whName: string) => void;
  handleUpdateWarehouse: (whId: number, patch: StorehouseUpdatePatch) => void;
  handleReceiveTransfer: (transferId: number) => void;
  handleUpdateGrnQcStatus: (grnId: number, nextStatus: "passed" | "conditional" | "rejected") => void;
  easyStockLogs: EasyStockMovementLog[];
  handleUndoStockMovement: (logId: number) => void;
  showToast: (msg: string) => void;
}

const SERVICE_CATEGORIES = [
  "Cement",
  "Steel",
  "Bricks",
  "Aggregates",
  "Electrical",
  "Plumbing",
  "Paints & Sanitary",
  "Hardware & Tools",
  "General Store",
] as const;

const STOCK_STATUS_BADGE: Record<
  MockState["inventory"][number]["status"],
  { label: string; cls: string; barCls: string; priority: number }
> = {
  critical: {
    label: "Critical",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
    barCls: "bg-rose-600",
    priority: 0,
  },
  low_stock: {
    label: "Low Stock",
    cls: "bg-amber-50 text-amber-800 border-amber-200",
    barCls: "bg-amber-500",
    priority: 1,
  },
  healthy: {
    label: "Healthy",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    barCls: "bg-emerald-500",
    priority: 2,
  },
};

function formatCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

export const MidServiceInventoryView: React.FC<MidServiceInventoryViewProps> = ({
  data,
  filteredInventory,
  userRole,
  activeServiceSite,
  onClearLocationFilter,
  selectedWarehouseFilter,
  setSelectedWarehouseFilter,
  inventoryTab,
  setInventoryTab,
  totalInventoryValuationInr,
  exportMidStockCSV,
  setModalOpen,
  onAddStockToWarehouse,
  onPrefillIssueModal,
  onPrefillTransferModal,
  onPrefillPurchaseModal,
  onPrefillGrnModal,
  handleQuickAdjustStock,
  handleUpdateInventoryFull,
  handleDeleteInventoryItem,
  handleDeleteWarehouse,
  handleUpdateWarehouse,
  handleReceiveTransfer,
  handleUpdateGrnQcStatus,
  easyStockLogs,
  handleUndoStockMovement,
  showToast,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState<"all" | "alerts" | "critical" | "healthy">("all");
  const [stockLayout, setStockLayout] = useState<"table" | "cards" | "grouped">("table");
  const [stockSort, setStockSort] = useState<"attention" | "valuation" | "lowest_qty" | "name">("attention");
  const [showFlowGuide, setShowFlowGuide] = useState(true);

  const [warehouseTypeFilter, setWarehouseTypeFilter] = useState<"all" | "central_hub" | "site_store">("all");
  const [transferStatusFilter, setTransferStatusFilter] = useState<"all" | "in_transit" | "received">("all");
  const [grnQcFilter, setGrnQcFilter] = useState<"all" | "passed" | "conditional" | "rejected">("all");
  const [issueContractorFilter, setIssueContractorFilter] = useState("all");

  // Slide-Over Material Inspector & Editor Drawer state
  const [drawerItemId, setDrawerItemId] = useState<number | null>(null);
  const [customDeltaInput, setCustomDeltaInput] = useState("10");
  const [editDraft, setEditDraft] = useState<EasyStockEditPayload | null>(null);

  // Edit Storehouse Modal state
  const [editingWhId, setEditingWhId] = useState<number | null>(null);
  const [whEditDraft, setWhEditDraft] = useState<StorehouseUpdatePatch | null>(null);

  const warehouses = data.warehouses || [];
  const transfers = data.stockTransfers || [];
  const grns = data.goodsReceiptNotes || [];
  const issues = data.materialIssues || [];

  const metrics = useMemo(() => {
    let lowCount = 0;
    let criticalCount = 0;
    for (const item of data.inventory) {
      if (item.status === "critical") criticalCount += 1;
      else if (item.status === "low_stock") lowCount += 1;
    }
    const inTransitCount = transfers.filter((t) => t.status === "in_transit").length;
    const passedGrnsCount = grns.filter((g) => g.qcStatus === "passed").length;
    const conditionalGrnsCount = grns.filter((g) => g.qcStatus === "conditional").length;
    const totalSqft = warehouses.reduce((acc, w) => acc + (Number(w.capacitySqft) || 0), 0);
    return {
      lowCount,
      criticalCount,
      alertCount: lowCount + criticalCount,
      inTransitCount,
      passedGrnsCount,
      conditionalGrnsCount,
      totalSqft,
    };
  }, [data.inventory, transfers, grns, warehouses]);

  const categoriesPresent = useMemo(() => {
    const set = new Set<string>(SERVICE_CATEGORIES);
    for (const i of data.inventory) {
      if (i.category) set.add(i.category);
    }
    return Array.from(set);
  }, [data.inventory]);

  const displayedStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = filteredInventory.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (healthFilter === "alerts" && item.status === "healthy") return false;
      if (healthFilter === "critical" && item.status !== "critical") return false;
      if (healthFilter === "healthy" && item.status !== "healthy") return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.hsnCode || "").toLowerCase().includes(q) ||
        (item.batchNo || "").toLowerCase().includes(q) ||
        (item.storageBay || "").toLowerCase().includes(q) ||
        (item.warehouseName || item.siteName || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (stockSort === "attention") {
        const pa = STOCK_STATUS_BADGE[a.status].priority;
        const pb = STOCK_STATUS_BADGE[b.status].priority;
        if (pa !== pb) return pa - pb;
        return b.currentStock * b.unitCost - a.currentStock * a.unitCost;
      }
      if (stockSort === "valuation") {
        return b.currentStock * b.unitCost - a.currentStock * a.unitCost;
      }
      if (stockSort === "lowest_qty") {
        return a.currentStock - b.currentStock;
      }
      return a.name.localeCompare(b.name);
    });
  }, [filteredInventory, categoryFilter, healthFilter, searchQuery, stockSort]);

  // Group displayed stock by material name across storehouses & sites
  const groupedMaterials = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        category: string;
        unit: string;
        totalQty: number;
        totalValue: number;
        worstStatus: "healthy" | "low_stock" | "critical";
        items: MockState["inventory"];
      }
    >();
    for (const item of displayedStock) {
      const key = item.name.trim().toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: item.name,
          category: item.category,
          unit: item.unit,
          totalQty: item.currentStock,
          totalValue: item.currentStock * item.unitCost,
          worstStatus: item.status,
          items: [item],
        });
      } else {
        existing.totalQty += item.currentStock;
        existing.totalValue += item.currentStock * item.unitCost;
        if (STOCK_STATUS_BADGE[item.status].priority < STOCK_STATUS_BADGE[existing.worstStatus].priority) {
          existing.worstStatus = item.status;
        }
        existing.items.push(item);
      }
    }
    return Array.from(map.values());
  }, [displayedStock]);

  // Urgent shortages with optional internal transfer source check
  const urgentReplenishments = useMemo(() => {
    const lowItems = data.inventory
      .filter((i) => i.status !== "healthy")
      .sort((a, b) => STOCK_STATUS_BADGE[a.status].priority - STOCK_STATUS_BADGE[b.status].priority);
    return lowItems.slice(0, 3).map((item) => {
      const donor = data.inventory.find(
        (other) =>
          other.id !== item.id &&
          other.name.trim().toLowerCase() === item.name.trim().toLowerCase() &&
          other.status === "healthy" &&
          other.currentStock > other.minThreshold
      );
      return { item, donor };
    });
  }, [data.inventory]);

  const filteredWarehouses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return warehouses.filter((w) => {
      if (warehouseTypeFilter !== "all" && w.type !== warehouseTypeFilter) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        w.city.toLowerCase().includes(q) ||
        w.location.toLowerCase().includes(q) ||
        w.managerName.toLowerCase().includes(q)
      );
    });
  }, [warehouses, warehouseTypeFilter, searchQuery]);

  const scopedTransfers = useMemo(() => {
    const needle = activeServiceSite?.name.toLowerCase() || "";
    const q = searchQuery.trim().toLowerCase();
    return transfers.filter((t) => {
      if (
        needle &&
        !t.fromLocation.toLowerCase().includes(needle) &&
        !t.toLocation.toLowerCase().includes(needle)
      ) {
        return false;
      }
      if (transferStatusFilter !== "all" && t.status !== transferStatusFilter) return false;
      if (!q) return true;
      return (
        t.transferNo.toLowerCase().includes(q) ||
        t.itemName.toLowerCase().includes(q) ||
        t.fromLocation.toLowerCase().includes(q) ||
        t.toLocation.toLowerCase().includes(q) ||
        (t.vehicleNo || "").toLowerCase().includes(q) ||
        (t.challanNo || "").toLowerCase().includes(q)
      );
    });
  }, [transfers, activeServiceSite, transferStatusFilter, searchQuery]);

  const scopedGrns = useMemo(() => {
    const needle = activeServiceSite?.name.toLowerCase() || "";
    const q = searchQuery.trim().toLowerCase();
    return grns.filter((g) => {
      if (needle && !g.destination.toLowerCase().includes(needle)) return false;
      if (grnQcFilter !== "all" && g.qcStatus !== grnQcFilter) return false;
      if (!q) return true;
      return (
        g.grnNo.toLowerCase().includes(q) ||
        g.poNumber.toLowerCase().includes(q) ||
        g.vendorName.toLowerCase().includes(q) ||
        g.itemName.toLowerCase().includes(q) ||
        g.destination.toLowerCase().includes(q)
      );
    });
  }, [grns, activeServiceSite, grnQcFilter, searchQuery]);

  const issueContractors = useMemo(() => {
    const set = new Set<string>();
    for (const m of issues) {
      if (m.contractorOrGang) set.add(m.contractorOrGang);
    }
    return Array.from(set);
  }, [issues]);

  const scopedIssues = useMemo(() => {
    const needle = activeServiceSite?.name.toLowerCase() || "";
    const q = searchQuery.trim().toLowerCase();
    return issues.filter((m) => {
      if (needle && !m.location.toLowerCase().includes(needle)) return false;
      if (issueContractorFilter !== "all" && m.contractorOrGang !== issueContractorFilter) return false;
      if (!q) return true;
      return (
        m.misNo.toLowerCase().includes(q) ||
        m.contractorOrGang.toLowerCase().includes(q) ||
        m.workPackage.toLowerCase().includes(q) ||
        m.itemName.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q)
      );
    });
  }, [issues, activeServiceSite, issueContractorFilter, searchQuery]);

  const drawerItem = useMemo(
    () => (drawerItemId === null ? null : data.inventory.find((i) => i.id === drawerItemId) || null),
    [drawerItemId, data.inventory]
  );

  // Recent GRN / MTN / MIS trail for the currently inspected material
  const drawerActivityTrail = useMemo(() => {
    if (!drawerItem) return [];
    const targetName = drawerItem.name.trim().toLowerCase();
    const events: Array<{ id: string; date: string; type: "GRN" | "MTN" | "MIS"; title: string; detail: string; badgeCls: string }> = [];

    for (const g of grns) {
      if (g.itemName.trim().toLowerCase().includes(targetName) || targetName.includes(g.itemName.trim().toLowerCase())) {
        events.push({
          id: `grn-${g.id}`,
          date: g.date,
          type: "GRN",
          title: `${g.grnNo} · +${g.quantity} ${g.unit} (${g.qcStatus.toUpperCase()})`,
          detail: `From ${g.vendorName} → ${g.destination}`,
          badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
        });
      }
    }
    for (const t of transfers) {
      if (t.itemName.trim().toLowerCase().includes(targetName) || targetName.includes(t.itemName.trim().toLowerCase())) {
        events.push({
          id: `mtn-${t.id}`,
          date: t.transferDate,
          type: "MTN",
          title: `${t.transferNo} · ${t.quantity} ${t.unit} (${t.status === "received" ? "Received" : "In Transit"})`,
          detail: `${t.fromLocation} → ${t.toLocation}`,
          badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
        });
      }
    }
    for (const m of issues) {
      if (m.itemName.trim().toLowerCase().includes(targetName) || targetName.includes(m.itemName.trim().toLowerCase())) {
        events.push({
          id: `mis-${m.id}`,
          date: m.date,
          type: "MIS",
          title: `${m.misNo} · -${m.quantity} ${m.unit}`,
          detail: `${m.location} → ${m.contractorOrGang} (${m.workPackage})`,
          badgeCls: "bg-amber-50 text-amber-800 border-amber-200",
        });
      }
    }
    return events.slice(0, 6);
  }, [drawerItem, grns, transfers, issues]);

  useEffect(() => {
    if (drawerItemId === null && editingWhId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerItemId(null);
        setEditingWhId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerItemId, editingWhId]);

  const openMaterialDrawer = (item: MockState["inventory"][number]) => {
    setDrawerItemId(item.id);
    setCustomDeltaInput("10");
    setEditDraft({
      name: item.name,
      category: item.category,
      unit: item.unit,
      unitCost: item.unitCost,
      minThreshold: item.minThreshold,
      hsnCode: item.hsnCode || "",
      batchNo: item.batchNo || "",
      storageBay: item.storageBay || "",
      siteIdInput: item.warehouseId ? `wh:${item.warehouseId}` : `loc:${item.siteId}`,
    });
  };

  const openStorehouseEditor = (wh: MockState["warehouses"][number]) => {
    setEditingWhId(wh.id);
    setWhEditDraft({
      name: wh.name,
      code: wh.code,
      type: wh.type,
      location: wh.location,
      city: wh.city,
      managerName: wh.managerName,
      contactPhone: wh.contactPhone,
      capacitySqft: Number(wh.capacitySqft) || 5000,
    });
  };

  const hasStockFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== "all" ||
    healthFilter !== "all" ||
    selectedWarehouseFilter !== "all";

  const resetStockFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setHealthFilter("all");
    setSelectedWarehouseFilter("all");
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header & Quick Operational Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 mb-2">
            <Warehouse className="w-3.5 h-3.5 text-amber-600" />
            <span>Storehouses, Yards &amp; Site Material Control</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Materials &amp; Storehouses</h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor stock across central yards and project stores, log vendor deliveries (GRN), move materials between sites (MTN), and issue to work crews (MIS).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeServiceSite && (
            <button
              type="button"
              onClick={onClearLocationFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
            >
              <HardHat className="w-3.5 h-3.5" />
              <span>Site: {activeServiceSite.name}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFlowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            {showFlowGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{showFlowGuide ? "Hide Flow" : "How It Works"}</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("warehouse")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold shadow-2xs hover:bg-amber-100 transition cursor-pointer"
          >
            <Warehouse className="w-3.5 h-3.5" />
            <span>+ Add Storehouse</span>
          </button>
          {inventoryTab === "stock" && (
            <>
              <button
                type="button"
                onClick={exportMidStockCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen("inventory")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Material</span>
              </button>
            </>
          )}
          {inventoryTab === "transfers" && (
            <button
              type="button"
              onClick={() => setModalOpen("transfer")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition cursor-pointer"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>+ Move Stock (MTN)</span>
            </button>
          )}
          {inventoryTab === "grn" && (
            <button
              type="button"
              onClick={() => onPrefillGrnModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>+ Log Delivery (GRN)</span>
            </button>
          )}
          {inventoryTab === "issues" && (
            <button
              type="button"
              onClick={() => setModalOpen("issue")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition cursor-pointer"
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>+ Issue to Crew (MIS)</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible 3-Step Visual Material Lifecycle Guide */}
      {showFlowGuide && (
        <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Goods Received (GRN)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Vendor delivery passes QC &amp; adds stock</p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillGrnModal()}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              + Delivery
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Yard ↔ Site Transfer (MTN)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Shift materials between storehouses</p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("transfer")}
              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] hover:bg-blue-100 shrink-0 cursor-pointer"
            >
              + Move
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Site Issue Slip (MIS)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Hand out to contractor / gang &amp; deduct</p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("issue")}
              className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[11px] hover:bg-amber-100 shrink-0 cursor-pointer"
            >
              + Issue
            </button>
          </div>
        </div>
      )}

      {/* 4-Card KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setInventoryTab("stock");
            setHealthFilter("all");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-slate-300 transition cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Inventory Asset Value</span>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">
            {formatCompact(totalInventoryValuationInr)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {data.inventory.length} stock entries · ₹{totalInventoryValuationInr.toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setInventoryTab("stock");
            setHealthFilter(healthFilter === "alerts" ? "all" : "alerts");
          }}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs space-y-1 transition cursor-pointer ${
            metrics.alertCount > 0 ? "border-amber-200 hover:border-amber-400" : "border-slate-200/90"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Needs Reorder</span>
            <AlertTriangle className={`w-3.5 h-3.5 ${metrics.alertCount > 0 ? "text-amber-600" : "text-slate-400"}`} />
          </div>
          <p className={`text-xl font-extrabold tabular-nums ${metrics.alertCount > 0 ? "text-amber-700" : "text-emerald-700"}`}>
            {metrics.alertCount} <span className="text-xs font-bold text-slate-400">Items</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {metrics.criticalCount} Critical · {metrics.lowCount} Low Stock (Click to filter)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setInventoryTab("warehouses")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Storehouses &amp; Yards</span>
            <Warehouse className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">
            {warehouses.length} <span className="text-xs font-bold text-slate-400">Active Hubs</span>
          </p>
          <p className="text-[11px] text-amber-700 font-semibold truncate">
            {metrics.inTransitCount} transfers in transit · Manage →
          </p>
        </button>

        <button
          type="button"
          onClick={() => setInventoryTab(metrics.conditionalGrnsCount > 0 ? "grn" : "issues")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-emerald-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Deliveries &amp; Site Issues</span>
            <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums">
            {grns.length} <span className="text-xs font-bold text-slate-400">GRNs · {issues.length} MIS</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {metrics.passedGrnsCount} QC Passed
            {metrics.conditionalGrnsCount > 0 ? ` · ${metrics.conditionalGrnsCount} Pending Review` : ""}
          </p>
        </button>
      </div>

      {/* Navigation Tabs + Search + View Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {(
              [
                ["stock", `1. All Materials (${data.inventory.length})`],
                ["warehouses", `2. Storehouses (${warehouses.length})`],
                ["transfers", `3. Transfers · MTN (${transfers.length})`],
                ["grn", `4. Goods Received · GRN (${grns.length})`],
                ["issues", `5. Site Issues · MIS (${issues.length})`],
              ] as const
            ).map(([tKey, tLbl]) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setInventoryTab(tKey)}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                  inventoryTab === tKey
                    ? tKey === "warehouses"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tLbl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {inventoryTab === "stock" && (
              <div className="hidden md:inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setStockLayout("table")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    stockLayout === "table" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-500"
                  }`}
                >
                  <Table2 className="w-3 h-3" />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockLayout("cards")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    stockLayout === "cards" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-500"
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStockLayout("grouped")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer ${
                    stockLayout === "grouped" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-500"
                  }`}
                  title="Combine identical materials across multiple storehouses"
                >
                  <Package className="w-3 h-3" />
                  <span>Grouped</span>
                </button>
              </div>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search material, store, HSN, MTN..."
                className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Context Filter Strips per Tab */}
        {inventoryTab === "stock" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-400 font-semibold">Storehouse:</span>
              <button
                type="button"
                onClick={() => setSelectedWarehouseFilter("all")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                  selectedWarehouseFilter === "all"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Locations
              </button>
              {warehouses.map((wh) => (
                <button
                  key={wh.id}
                  type="button"
                  onClick={() => setSelectedWarehouseFilter(selectedWarehouseFilter === wh.id ? "all" : wh.id)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    selectedWarehouseFilter === wh.id
                      ? "bg-amber-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-800"
                  }`}
                >
                  {wh.name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <ModernSelect
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                containerClassName="w-auto"
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
              >
                <option value="all">All Categories</option>
                {categoriesPresent.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </ModernSelect>

              <ModernSelect
                value={stockSort}
                onChange={(e) => setStockSort(e.target.value as typeof stockSort)}
                searchable={false}
                containerClassName="w-auto"
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
                aria-label="Sort stock items"
              >
                <option value="attention">Sort: Attention First</option>
                <option value="valuation">Sort: Highest Value</option>
                <option value="lowest_qty">Sort: Lowest Stock Qty</option>
                <option value="name">Sort: Material A–Z</option>
              </ModernSelect>

              {(
                [
                  ["all", "All Health"],
                  ["alerts", `Alerts (${metrics.alertCount})`],
                  ["critical", `Critical (${metrics.criticalCount})`],
                  ["healthy", "Healthy"],
                ] as const
              ).map(([hKey, hLbl]) => (
                <button
                  key={hKey}
                  type="button"
                  onClick={() => setHealthFilter(hKey)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    healthFilter === hKey
                      ? hKey === "alerts" || hKey === "critical"
                        ? "bg-amber-600 text-white"
                        : "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {hLbl}
                </button>
              ))}

              {hasStockFilters && (
                <button
                  type="button"
                  onClick={resetStockFilters}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        )}

        {inventoryTab === "warehouses" && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <span className="text-slate-400 font-semibold mr-1">Storehouse Type:</span>
            {(
              [
                ["all", `All (${warehouses.length})`],
                ["central_hub", `Central Yards / Hubs (${warehouses.filter((w) => w.type === "central_hub").length})`],
                ["site_store", `Project Site Stores (${warehouses.filter((w) => w.type === "site_store").length})`],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setWarehouseTypeFilter(k)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  warehouseTypeFilter === k ? "bg-amber-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        )}

        {inventoryTab === "transfers" && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <span className="text-slate-400 font-semibold mr-1">Transfer Status:</span>
            {(
              [
                ["all", `All (${transfers.length})`],
                ["in_transit", `In Transit (${metrics.inTransitCount})`],
                ["received", `Received (${transfers.length - metrics.inTransitCount})`],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTransferStatusFilter(k)}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  transferStatusFilter === k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        )}

        {inventoryTab === "grn" && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <span className="text-slate-400 font-semibold mr-1">QC Status:</span>
            {(["all", "passed", "conditional", "rejected"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setGrnQcFilter(k)}
                className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${
                  grnQcFilter === k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {inventoryTab === "issues" && issueContractors.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <span className="text-slate-400 font-semibold">Contractor / Gang:</span>
            <ModernSelect
              value={issueContractorFilter}
              onChange={(e) => setIssueContractorFilter(e.target.value)}
              containerClassName="w-auto"
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
            >
              <option value="all">All Contractors ({issues.length} slips)</option>
              {issueContractors.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </ModernSelect>
          </div>
        )}
      </div>

      {/* Recent Quick-Adjustment Undo Bar (when session logs exist) */}
      {easyStockLogs.length > 0 && inventoryTab === "stock" && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <History className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-semibold text-slate-300">Last quick adjust:</span>
            <span className="font-bold">
              {easyStockLogs[0].itemName} ({easyStockLogs[0].delta > 0 ? `+${easyStockLogs[0].delta}` : easyStockLogs[0].delta} {easyStockLogs[0].unit} → {easyStockLogs[0].nextQty})
            </span>
            <span className="text-[11px] text-slate-400">at {easyStockLogs[0].time}</span>
          </div>
          <button
            type="button"
            onClick={() => handleUndoStockMovement(easyStockLogs[0].id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-950 font-bold text-[11px] hover:bg-amber-100 cursor-pointer"
          >
            <Undo2 className="w-3 h-3" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 1: ALL MATERIALS & MULTI-STOREHOUSE STOCK                */}
      {/* ============================================================ */}
      {inventoryTab === "stock" && (
        <>
          {/* Smart Replenishment Action Strip when critical or low items exist */}
          {urgentReplenishments.length > 0 && healthFilter !== "healthy" && (
            <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Quick Restock Suggestions ({metrics.alertCount} materials below minimum threshold)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setHealthFilter(healthFilter === "alerts" ? "all" : "alerts")}
                  className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  {healthFilter === "alerts" ? "Show All" : "Filter Alerts Only"}
                </button>
              </div>
              <div className="grid md:grid-cols-3 gap-2">
                {urgentReplenishments.map(({ item, donor }) => {
                  const locName = item.warehouseName || item.siteName;
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl border border-amber-200/80 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openMaterialDrawer(item)}
                          className="font-bold text-slate-950 hover:text-blue-700 truncate block text-left cursor-pointer"
                        >
                          {item.name}
                        </button>
                        <p className="text-[11px] text-slate-500 truncate">
                          {locName}: <b className="text-rose-700">{item.currentStock}</b> / {item.minThreshold} {item.unit}
                        </p>
                      </div>
                      {donor ? (
                        <button
                          type="button"
                          onClick={() =>
                            onPrefillTransferModal({
                              fromLocation: donor.warehouseName || donor.siteName,
                              itemName: item.name,
                              unit: item.unit,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 shrink-0 cursor-pointer"
                          title={`Move spare stock from ${donor.warehouseName || donor.siteName}`}
                        >
                          Move from Hub
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPrefillPurchaseModal(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-[11px] hover:bg-slate-800 shrink-0 cursor-pointer"
                        >
                          + Raise PO
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {displayedStock.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Package className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {data.inventory.length === 0 ? "No Materials Added Yet" : "No Materials Match Current Filters"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {data.inventory.length === 0
                  ? "Add cement, TMT steel, aggregates, electrical, or plumbing stock across central yards and project site stores."
                  : "Try clearing filters or search keywords to view all materials."}
              </p>
              {data.inventory.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setModalOpen("inventory")}
                  className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  + Add First Material
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetStockFilters}
                  className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* GROUPED BY MATERIAL ACROSS LOCATIONS VIEW */}
              {stockLayout === "grouped" && (
                <div className="grid md:grid-cols-2 gap-4">
                  {groupedMaterials.map((group) => {
                    const badge = STOCK_STATUS_BADGE[group.worstStatus];
                    return (
                      <div
                        key={group.name}
                        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-slate-950 text-sm">{group.name}</h3>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {group.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Company Total:{" "}
                              <b className="text-slate-950">
                                {group.totalQty.toLocaleString("en-IN")} {group.unit}
                              </b>{" "}
                              across {group.items.length} location{group.items.length > 1 ? "s" : ""} ·{" "}
                              <b className="text-emerald-700">{formatCompact(group.totalValue)}</b>
                            </p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          {group.items.map((locItem) => {
                            const locName = locItem.warehouseName || locItem.siteName;
                            const locBadge = STOCK_STATUS_BADGE[locItem.status];
                            return (
                              <div
                                key={locItem.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 text-xs"
                              >
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => openMaterialDrawer(locItem)}
                                    className="font-semibold text-slate-800 hover:text-blue-700 truncate block cursor-pointer"
                                  >
                                    {locName}
                                  </button>
                                  <span className="text-[10px] text-slate-400">
                                    {locItem.storageBay || "Main Yard"} · Min {locItem.minThreshold} {locItem.unit}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${locBadge.cls}`}>
                                    {locItem.currentStock} {locItem.unit}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onPrefillIssueModal({ location: locName, itemName: locItem.name, unit: locItem.unit })
                                    }
                                    className="px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-800 cursor-pointer"
                                  >
                                    Issue
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onPrefillTransferModal({ fromLocation: locName, itemName: locItem.name, unit: locItem.unit })
                                    }
                                    className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-[10px] font-bold hover:bg-slate-100 cursor-pointer"
                                  >
                                    Move
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* MOBILE CARDS + DESKTOP CARDS VIEW */}
              {stockLayout !== "grouped" && (
                <div className={stockLayout === "cards" ? "grid md:grid-cols-2 lg:grid-cols-3 gap-4" : "md:hidden space-y-3"}>
                  {displayedStock.map((item) => {
                    const badge = STOCK_STATUS_BADGE[item.status];
                    const locName = item.warehouseName || item.siteName;
                    const levelPct = Math.min(
                      100,
                      Math.round((item.currentStock / Math.max(item.minThreshold * 2, item.currentStock, 1)) * 100)
                    );
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openMaterialDrawer(item)}
                                className="font-bold text-slate-950 text-sm hover:text-blue-700 text-left cursor-pointer"
                              >
                                {item.name}
                              </button>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {locName} · {item.storageBay || "Main Yard"}
                              </p>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>

                          <div className="flex items-baseline justify-between text-xs pt-1">
                            <span className="font-extrabold text-slate-950 text-base tabular-nums">
                              {item.currentStock} {item.unit}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Min {item.minThreshold} {item.unit} · ₹{(item.currentStock * item.unitCost).toLocaleString("en-IN")}
                            </span>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div className={`h-full rounded-full ${badge.barCls}`} style={{ width: `${levelPct}%` }} />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(item.id, -1)}
                              className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(item.id, 1)}
                              className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onPrefillIssueModal({ location: locName, itemName: item.name, unit: item.unit })
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                            >
                              Issue (MIS)
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => openMaterialDrawer(item)}
                            className="text-blue-700 hover:underline cursor-pointer"
                          >
                            Inspect →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* DESKTOP ACTIONABLE STOCK TABLE */}
              {stockLayout === "table" && (
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                      <tr>
                        <th className="px-5 py-3.5">Material &amp; Specs</th>
                        <th className="px-5 py-3.5">Storehouse / Site</th>
                        <th className="px-5 py-3.5">Available Stock</th>
                        <th className="px-5 py-3.5 text-right">Value</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {displayedStock.map((item) => {
                        const badge = STOCK_STATUS_BADGE[item.status];
                        const locName = item.warehouseName || item.siteName;
                        const levelPct = Math.min(
                          100,
                          Math.round((item.currentStock / Math.max(item.minThreshold * 2, item.currentStock, 1)) * 100)
                        );
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/75 transition">
                            <td className="px-5 py-3.5">
                              <button
                                type="button"
                                onClick={() => openMaterialDrawer(item)}
                                className="font-bold text-slate-950 hover:text-blue-700 text-left cursor-pointer"
                              >
                                {item.name}
                              </button>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-400 font-mono">
                                <span className="font-sans px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                                  {item.category}
                                </span>
                                {item.hsnCode && <span>HSN: {item.hsnCode}</span>}
                                {item.batchNo && <span>· Batch: {item.batchNo}</span>}
                              </div>
                            </td>

                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-slate-800">{locName}</div>
                              <div className="text-[10px] text-slate-400">
                                {item.storageBay || "Main Yard"}
                              </div>
                            </td>

                            <td className="px-5 py-3.5 min-w-[175px]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-slate-950 text-sm tabular-nums">
                                  {item.currentStock} {item.unit}
                                </span>
                                <div className="inline-flex items-center gap-1 text-[10px] font-bold">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjustStock(item.id, -1)}
                                    className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                                    title="Deduct 1"
                                  >
                                    -1
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickAdjustStock(item.id, 1)}
                                    className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                                    title="Add 1"
                                  >
                                    +1
                                  </button>
                                </div>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                                <div className={`h-full rounded-full ${badge.barCls}`} style={{ width: `${levelPct}%` }} />
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Min Alert: {item.minThreshold} {item.unit}
                              </div>
                            </td>

                            <td className="px-5 py-3.5 text-right tabular-nums">
                              <div className="font-bold text-slate-950">
                                ₹{(item.currentStock * item.unitCost).toLocaleString("en-IN")}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                ₹{item.unitCost.toLocaleString("en-IN")} / {item.unit}
                              </div>
                            </td>

                            <td className="px-5 py-3.5">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}>
                                {item.status !== "healthy" && <AlertTriangle className="w-3 h-3" />}
                                <span>{badge.label}</span>
                              </span>
                            </td>

                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5 text-[11px] font-bold">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPrefillIssueModal({ location: locName, itemName: item.name, unit: item.unit })
                                  }
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                                  title="Issue to Contractor / Gang (MIS)"
                                >
                                  Issue
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onPrefillTransferModal({ fromLocation: locName, itemName: item.name, unit: item.unit })
                                  }
                                  className="px-2 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
                                  title="Transfer to another Site / Storehouse"
                                >
                                  Move
                                </button>
                                {item.status !== "healthy" && (
                                  <button
                                    type="button"
                                    onClick={() => onPrefillPurchaseModal(item)}
                                    className="px-2 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 cursor-pointer"
                                    title="Raise Vendor Purchase Order"
                                  >
                                    + PO
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openMaterialDrawer(item)}
                                  className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                  title="Inspect & Edit Material"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* TAB 2: STOREHOUSES & CENTRAL STOCKYARDS                      */}
      {/* ============================================================ */}
      {inventoryTab === "warehouses" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Central Stockyards &amp; Project Site Storehouses ({warehouses.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Total Covered / Open Yard Capacity:{" "}
                <b>{metrics.totalSqft.toLocaleString("en-IN")} sq.ft</b> across hubs and project stores.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("warehouse")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 transition shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Storehouse</span>
            </button>
          </div>

          {filteredWarehouses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Warehouse className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {warehouses.length === 0 ? "No Storehouses Added Yet" : "No Storehouses Match Current Filter"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Create your central warehouse, stockyard, or project site store to receive vendor deliveries and track site consumption.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen("warehouse")}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                + Add Storehouse
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredWarehouses.map((wh) => {
                const whItems = data.inventory.filter(
                  (item) => item.warehouseId === wh.id || item.warehouseName === wh.name || item.siteName === wh.name
                );
                const whValuation = whItems.reduce((acc, item) => acc + item.currentStock * item.unitCost, 0);
                const whAlerts = whItems.filter((item) => item.status !== "healthy").length;
                const telDigits = (wh.contactPhone || "").replace(/\D/g, "");
                const previewItems = whItems.slice(0, 3);

                return (
                  <div
                    key={wh.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-amber-300 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                          {wh.code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {wh.type === "central_hub" ? "Central Yard" : "Site Store"}
                          </span>
                          <button
                            type="button"
                            onClick={() => openStorehouseEditor(wh)}
                            title="Edit Storehouse Details"
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-bold text-slate-950 text-base mt-3">{wh.name}</h3>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{wh.location}, {wh.city}</span>
                      </p>

                      <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-50">
                          <span className="text-[10px] text-slate-500 block">Materials</span>
                          <b className="text-slate-900">{whItems.length}</b>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50">
                          <span className="text-[10px] text-slate-500 block">Valuation</span>
                          <b className="text-emerald-700">{formatCompact(whValuation)}</b>
                        </div>
                        <div className={`p-2.5 rounded-xl ${whAlerts > 0 ? "bg-amber-50" : "bg-slate-50"}`}>
                          <span className="text-[10px] text-slate-500 block">Alerts</span>
                          <b className={whAlerts > 0 ? "text-amber-800" : "text-slate-700"}>{whAlerts}</b>
                        </div>
                      </div>

                      {/* Inside This Storehouse Quick Stock Preview */}
                      <div className="mt-3 p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                          <span>Top Stocked Items</span>
                          {whItems.length > 3 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedWarehouseFilter(wh.id);
                                setInventoryTab("stock");
                              }}
                              className="text-blue-700 hover:underline lowercase font-semibold cursor-pointer"
                            >
                              +{whItems.length - 3} more
                            </button>
                          )}
                        </div>
                        {previewItems.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic">No materials stocked yet.</p>
                        ) : (
                          previewItems.map((pi) => (
                            <div key={pi.id} className="flex items-center justify-between text-[11px]">
                              <button
                                type="button"
                                onClick={() => openMaterialDrawer(pi)}
                                className="text-slate-700 font-medium hover:text-blue-700 truncate text-left cursor-pointer"
                              >
                                {pi.name}
                              </button>
                              <span
                                className={`font-bold shrink-0 ml-2 ${
                                  pi.status !== "healthy" ? "text-amber-700" : "text-slate-900"
                                }`}
                              >
                                {pi.currentStock} {pi.unit}
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>In-Charge: <b>{wh.managerName}</b></span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {telDigits ? (
                            <a href={`tel:${telDigits}`} className="text-blue-700 font-semibold hover:underline">
                              {wh.contactPhone}
                            </a>
                          ) : (
                            <span>{wh.contactPhone}</span>
                          )}
                          <span>· <b>{Number(wh.capacitySqft || 0).toLocaleString("en-IN")} sq.ft</b></span>
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] font-bold">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedWarehouseFilter(wh.id);
                            setInventoryTab("stock");
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                        >
                          Stock ({whItems.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddStockToWarehouse(wh.id)}
                          className="px-2 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 transition cursor-pointer"
                        >
                          + Item
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrefillGrnModal(wh.name)}
                          className="px-2 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                        >
                          + GRN
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrefillTransferModal({ fromLocation: wh.name })}
                          className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 transition cursor-pointer"
                        >
                          Move
                        </button>
                      </div>
                      {userRole === "owner" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteWarehouse(wh.id, wh.name)}
                          title="Delete Storehouse"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: MATERIAL STOCK TRANSFERS (MTN)                        */}
      {/* ============================================================ */}
      {inventoryTab === "transfers" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Material Transfer Notes (Central Stockyard ↔ Project Site Store)
              </h3>
              <p className="text-[11px] text-slate-500">
                Dispatch deducts source stock; Confirm Arrival increments stock at destination.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("transfer")}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              + Move Stock (MTN)
            </button>
          </div>
          {scopedTransfers.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No material transfer notes match your current selection.
            </div>
          ) : (
            <>
              {/* Mobile Transfer Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {scopedTransfers.map((t) => (
                  <div key={t.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">{t.transferNo}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                          t.status === "received"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="font-bold text-slate-950">
                      {t.quantity} {t.unit} — {t.itemName}
                    </p>
                    <p className="text-[11px] text-slate-600 flex items-center gap-1 flex-wrap">
                      <span>{t.fromLocation}</span>
                      <ArrowRight className="w-3 h-3 text-blue-600" />
                      <span className="font-semibold text-blue-700">{t.toLocation}</span>
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-mono text-slate-400">
                        {t.transferDate} · {t.vehicleNo}
                      </span>
                      {t.status === "in_transit" && (
                        <button
                          type="button"
                          onClick={() => handleReceiveTransfer(t.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Confirm Arrival
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Transfer Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">MTN #</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Route (From → To)</th>
                      <th className="px-5 py-3.5">Material &amp; Qty</th>
                      <th className="px-5 py-3.5">Vehicle &amp; Challan</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {scopedTransfers.map((t) => {
                      const waMtn = `*Material Transfer Note (${t.transferNo})*\nDate: ${t.transferDate}\nFrom: ${t.fromLocation}\nTo: ${t.toLocation}\nItem: ${t.quantity} ${t.unit} - ${t.itemName}\nVehicle: ${t.vehicleNo} | DC: ${t.challanNo}\nStatus: ${t.status.toUpperCase()}`;
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4 font-mono font-bold text-slate-900">{t.transferNo}</td>
                          <td className="px-5 py-4 whitespace-nowrap">{t.transferDate}</td>
                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-800">{t.fromLocation}</div>
                            <div className="text-blue-700 font-semibold">→ {t.toLocation}</div>
                          </td>
                          <td className="px-5 py-4 font-bold text-slate-950">
                            {t.quantity} {t.unit} — {t.itemName}
                          </td>
                          <td className="px-5 py-4 text-slate-600 font-mono text-[11px]">
                            {t.vehicleNo} · {t.challanNo}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                                t.status === "received"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}
                            >
                              {t.status.replace("_", " ")}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(waMtn);
                                  showToast(`Copied ${t.transferNo} dispatch note!`);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                                title="Copy dispatch note"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={`https://wa.me/?text=${encodeURIComponent(waMtn)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                title="Share Dispatch Challan on WhatsApp"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </a>
                              {t.status === "in_transit" ? (
                                <button
                                  type="button"
                                  onClick={() => handleReceiveTransfer(t.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition cursor-pointer"
                                >
                                  Confirm Arrival
                                </button>
                              ) : (
                                <span className="text-xs text-emerald-700 font-semibold">✓ Received</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: INWARD GOODS RECEIPT NOTES (GRN)                      */}
      {/* ============================================================ */}
      {inventoryTab === "grn" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Goods Received Notes (Vendor Deliveries &amp; Quality Inspection)
              </h3>
              <p className="text-[11px] text-slate-500">
                QC Passed deliveries automatically add stock and mark linked Vendor POs delivered.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillGrnModal()}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              + Log Delivery (GRN)
            </button>
          </div>
          {scopedGrns.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No Goods Receipt Notes match your current selection.
            </div>
          ) : (
            <>
              {/* Mobile GRN Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {scopedGrns.map((g) => (
                  <div key={g.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">{g.grnNo}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] border ${
                          g.qcStatus === "passed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : g.qcStatus === "conditional"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        QC {g.qcStatus}
                      </span>
                    </div>
                    <p className="font-bold text-slate-950">
                      {g.quantity} {g.unit} — {g.itemName}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {g.vendorName} → <b>{g.destination}</b>
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400">
                        PO: {g.poNumber} · {g.date}
                      </span>
                      {g.qcStatus === "conditional" && (
                        <button
                          type="button"
                          onClick={() => handleUpdateGrnQcStatus(g.id, "passed")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Pass QC &amp; Stock In
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop GRN Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">GRN # &amp; Invoice</th>
                      <th className="px-5 py-3.5">PO Ref</th>
                      <th className="px-5 py-3.5">Vendor Name</th>
                      <th className="px-5 py-3.5">Receiving Storehouse</th>
                      <th className="px-5 py-3.5">Material &amp; Qty</th>
                      <th className="px-5 py-3.5">QC Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {scopedGrns.map((g) => {
                      const grnText = `*Goods Receipt Note (${g.grnNo})*\nDate: ${g.date}\nPO: ${g.poNumber} | Inv: ${g.invoiceNo || "N/A"}\nVendor: ${g.vendorName}\nStorehouse: ${g.destination}\nReceived: ${g.quantity} ${g.unit} - ${g.itemName}\nQC Status: ${g.qcStatus.toUpperCase()}`;
                      return (
                        <tr key={g.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <div className="font-mono font-bold text-slate-900">{g.grnNo}</div>
                            {g.invoiceNo && <div className="text-[10px] text-slate-400 font-mono">Inv: {g.invoiceNo}</div>}
                          </td>
                          <td className="px-5 py-4 font-mono text-slate-600">{g.poNumber}</td>
                          <td className="px-5 py-4 font-bold text-slate-900">{g.vendorName}</td>
                          <td className="px-5 py-4">{g.destination}</td>
                          <td className="px-5 py-4 font-extrabold text-slate-950">
                            {g.quantity} {g.unit} — {g.itemName}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] border ${
                                g.qcStatus === "passed"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : g.qcStatus === "conditional"
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              QC {g.qcStatus}
                            </span>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {g.receivedBy} · {g.date}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {g.qcStatus === "conditional" && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateGrnQcStatus(g.id, "passed")}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 cursor-pointer"
                                >
                                  Pass QC
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(grnText);
                                  showToast(`Copied ${g.grnNo} summary!`);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                                title="Copy GRN note"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: MATERIAL ISSUE SLIPS (MIS)                            */}
      {/* ============================================================ */}
      {inventoryTab === "issues" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Site Issue Slips (Contractor &amp; Work-Package Consumption)
              </h3>
              <p className="text-[11px] text-slate-500">
                {scopedIssues.length} slips across {issueContractors.length} contractors/gangs — auto-deducted from storehouse balance.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("issue")}
              className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              + Issue to Crew (MIS)
            </button>
          </div>
          {scopedIssues.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No Material Issue Slips match your current selection.
            </div>
          ) : (
            <>
              {/* Mobile Issue Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {scopedIssues.map((m) => (
                  <div key={m.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">{m.misNo}</span>
                      <span className="text-[10px] text-slate-400">{m.date}</span>
                    </div>
                    <p className="font-bold text-slate-950">
                      {m.quantity} {m.unit} — {m.itemName}
                    </p>
                    <p className="text-[11px] text-slate-700">
                      Issued to <b>{m.contractorOrGang}</b> · <span className="text-blue-700">{m.workPackage}</span>
                    </p>
                    <p className="text-[10px] text-slate-400">
                      From {m.location} · By {m.issuedBy}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Issue Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">MIS #</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Store Location</th>
                      <th className="px-5 py-3.5">Issued To (Contractor / Gang)</th>
                      <th className="px-5 py-3.5">Work Package / Floor</th>
                      <th className="px-5 py-3.5">Material &amp; Qty Issued</th>
                      <th className="px-5 py-3.5">Authorized By</th>
                      <th className="px-5 py-3.5 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {scopedIssues.map((m) => {
                      const slipText = `*Material Issue Slip (${m.misNo})*\nDate: ${m.date}\nStore: ${m.location}\nIssued To: ${m.contractorOrGang}\nWork Package: ${m.workPackage}\nIssued: ${m.quantity} ${m.unit} - ${m.itemName}\nAuthorized By: ${m.issuedBy}`;
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4 font-mono font-bold text-slate-900">{m.misNo}</td>
                          <td className="px-5 py-4 whitespace-nowrap">{m.date}</td>
                          <td className="px-5 py-4 text-slate-700">{m.location}</td>
                          <td className="px-5 py-4 font-bold text-slate-900">{m.contractorOrGang}</td>
                          <td className="px-5 py-4 font-semibold text-blue-700">{m.workPackage}</td>
                          <td className="px-5 py-4 font-extrabold text-slate-950">
                            {m.quantity} {m.unit} — {m.itemName}
                          </td>
                          <td className="px-5 py-4 text-slate-600">{m.issuedBy}</td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(slipText);
                                  showToast(`Copied ${m.misNo} details!`);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                                title="Copy issue slip text"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={`https://wa.me/?text=${encodeURIComponent(slipText)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                title="Send issue slip on WhatsApp"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER MATERIAL INSPECTOR & EDITOR DRAWER (z-[45])       */}
      {/* ============================================================ */}
      {drawerItem && (() => {
        const badge = STOCK_STATUS_BADGE[drawerItem.status];
        const locName = drawerItem.warehouseName || drawerItem.siteName;
        const deltaNum = Math.max(1, Number(customDeltaInput) || 1);

        return (
          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
            <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerItemId(null)} />
            <aside
              aria-label={`Material details for ${drawerItem.name}`}
              className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80 space-y-2 shrink-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        HSN: {drawerItem.hsnCode || "—"} · {drawerItem.batchNo || "—"}
                      </span>
                    </div>
                    <h2 className="font-extrabold text-slate-950 text-lg mt-1">{drawerItem.name}</h2>
                    <p className="text-xs text-slate-500">
                      {locName} · {drawerItem.storageBay || "Main Yard"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close material drawer"
                    onClick={() => setDrawerItemId(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() =>
                      onPrefillIssueModal({ location: locName, itemName: drawerItem.name, unit: drawerItem.unit })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Issue to Crew (MIS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPrefillTransferModal({ fromLocation: locName, itemName: drawerItem.name, unit: drawerItem.unit })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
                    <span>Move (MTN)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrefillPurchaseModal(drawerItem)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Raise Vendor PO</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">
                {/* Live Balance & Quick Adjustment */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-slate-500 text-[11px] font-semibold">Current Available Stock</div>
                      <div className="text-2xl font-extrabold text-slate-950 tabular-nums">
                        {drawerItem.currentStock} {drawerItem.unit}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-500 text-[11px] font-semibold">Total Valuation</div>
                      <div className="text-lg font-extrabold text-emerald-700 tabular-nums">
                        ₹{(drawerItem.currentStock * drawerItem.unitCost).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/80 font-bold">
                    <span className="text-slate-500 text-[11px] mr-1">Quick Adjust:</span>
                    {[-10, -5, -1, 1, 5, 10].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleQuickAdjustStock(drawerItem.id, d)}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          d > 0
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                            : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                        }`}
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="1"
                      value={customDeltaInput}
                      onChange={(e) => setCustomDeltaInput(e.target.value)}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustStock(drawerItem.id, deltaNum)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer"
                    >
                      + Stock In
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustStock(drawerItem.id, -deltaNum)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer"
                    >
                      - Stock Out
                    </button>
                  </div>
                </div>

                {/* Edit Material Details Form */}
                {editDraft && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleUpdateInventoryFull(drawerItem.id, editDraft);
                    }}
                    className="space-y-3"
                  >
                    <h3 className="font-bold text-slate-950 text-sm">Edit Specifications &amp; Assigned Storehouse</h3>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Material Name *</label>
                      <input
                        type="text"
                        required
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Category</label>
                        <ModernSelect
                          value={editDraft.category}
                          onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        >
                          {STOCK_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </ModernSelect>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                        <input
                          type="text"
                          required
                          value={editDraft.unit}
                          onChange={(e) => setEditDraft({ ...editDraft, unit: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Unit Cost (INR)</label>
                        <input
                          type="number"
                          min="0"
                          value={editDraft.unitCost}
                          onChange={(e) => setEditDraft({ ...editDraft, unitCost: Number(e.target.value) || 0 })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Min Reorder Alert</label>
                        <input
                          type="number"
                          min="0"
                          value={editDraft.minThreshold}
                          onChange={(e) => setEditDraft({ ...editDraft, minThreshold: Number(e.target.value) || 0 })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">HSN Code</label>
                        <input
                          type="text"
                          value={editDraft.hsnCode || ""}
                          onChange={(e) => setEditDraft({ ...editDraft, hsnCode: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Batch #</label>
                        <input
                          type="text"
                          value={editDraft.batchNo || ""}
                          onChange={(e) => setEditDraft({ ...editDraft, batchNo: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Storage Bay</label>
                        <input
                          type="text"
                          value={editDraft.storageBay || ""}
                          onChange={(e) => setEditDraft({ ...editDraft, storageBay: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Assigned Storehouse / Site</label>
                      <ModernSelect
                        value={editDraft.siteIdInput || ""}
                        onChange={(e) => setEditDraft({ ...editDraft, siteIdInput: e.target.value })}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                      >
                        {warehouses.length > 0 && (
                          <optgroup label="Storehouses & Yards">
                            {warehouses.map((wh) => (
                              <option key={`wh:${wh.id}`} value={`wh:${wh.id}`}>
                                {wh.name} ({wh.code})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Project Sites">
                          {data.sites.map((s) => (
                            <option key={`loc:${s.id}`} value={`loc:${s.id}`}>
                              {s.name} ({s.code})
                            </option>
                          ))}
                        </optgroup>
                      </ModernSelect>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-2">
                      {userRole === "owner" ? (
                        <button
                          type="button"
                          onClick={() => {
                            handleDeleteInventoryItem(drawerItem.id, drawerItem.name);
                            setDrawerItemId(null);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 font-bold hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Save Changes</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* Linked Material Movement Audit Trail */}
                <div className="pt-4 border-t border-slate-200 space-y-2.5">
                  <h3 className="font-bold text-slate-950 text-sm flex items-center gap-1.5">
                    <History className="w-4 h-4 text-slate-500" />
                    <span>Recent Movement Trail (GRN / MTN / MIS)</span>
                  </h3>
                  {drawerActivityTrail.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      No linked GRN deliveries, transfers, or site issue slips recorded yet for this material.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {drawerActivityTrail.map((ev) => (
                        <div key={ev.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${ev.badgeCls}`}>
                              {ev.type}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">{ev.date}</span>
                          </div>
                          <p className="font-bold text-slate-900 text-xs">{ev.title}</p>
                          <p className="text-[11px] text-slate-500">{ev.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        );
      })()}

      {/* ============================================================ */}
      {/* EDIT STOREHOUSE MODAL (z-[45])                               */}
      {/* ============================================================ */}
      {editingWhId !== null && whEditDraft && (
        <div className="fixed inset-0 z-[45] bg-slate-950/45 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="fixed inset-0" aria-hidden="true" onClick={() => setEditingWhId(null)} />
          <div className="relative z-10 bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Warehouse className="w-4 h-4 text-amber-700" />
                </div>
                <h3 className="font-bold text-slate-950 text-base">Edit Storehouse Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingWhId(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateWarehouse(editingWhId, whEditDraft);
                setEditingWhId(null);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Storehouse Name *</label>
                  <input
                    type="text"
                    required
                    value={whEditDraft.name}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Code</label>
                  <input
                    type="text"
                    value={whEditDraft.code}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 uppercase font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Storehouse Type</label>
                <ModernSelect
                  value={whEditDraft.type}
                  onChange={(e) =>
                    setWhEditDraft({ ...whEditDraft, type: e.target.value as "central_hub" | "site_store" })
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="central_hub">Central Warehouse / Stockyard (Hub)</option>
                  <option value="site_store">Site Store / Project Storehouse (Spoke)</option>
                </ModernSelect>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address / Sector</label>
                  <input
                    type="text"
                    value={whEditDraft.location}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={whEditDraft.city}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">In-Charge</label>
                  <input
                    type="text"
                    value={whEditDraft.managerName}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, managerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={whEditDraft.contactPhone}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Capacity (Sq.Ft)</label>
                  <input
                    type="number"
                    min="0"
                    value={whEditDraft.capacitySqft}
                    onChange={(e) => setWhEditDraft({ ...whEditDraft, capacitySqft: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingWhId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Save Storehouse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
