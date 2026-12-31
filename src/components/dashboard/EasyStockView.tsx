"use client";

import React, { memo, useDeferredValue, useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  Factory,
  LayoutGrid,
  List,
  Mic,
  Package,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  Volume2,
  Warehouse,
} from "lucide-react";
import { formatLedgerDate, MockState, STOCK_CATEGORIES, UserRole, getBranchMeta } from "@/lib/data/mock-db";
import {
  computeItemStockWorth,
  getActiveRateBatches,
  getIncomingStockByCategory,
  getIncomingStockByItem,
  getSuggestedRestockQty,
  speakSimpleSummary,
} from "@/lib/dashboard/purchase-stock-helpers";
import { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";
import { exportStockRegisterCsv } from "@/lib/csv/export";

export interface EasyStockMovementLog {
  id: number;
  itemId: number;
  itemName: string;
  unit: string;
  delta: number;
  prevQty: number;
  nextQty: number;
  prevBatches?: MockState["inventory"][number]["rateBatches"];
  prevLastRestocked?: string;
  date?: string;
  time: string;
}

export interface EasyStockEditPayload {
  name: string;
  category: string;
  unit: string;
  unitCost: number;
  minThreshold: number;
  siteIdInput?: string;
  hsnCode?: string;
  batchNo?: string;
  storageBay?: string;
}

export interface EasyStockViewProps {
  data: MockState;
  isMfgFocused: boolean;
  userRole: UserRole;
  filteredInventory: MockState["inventory"];
  selectedWarehouseFilter: number | "all";
  setSelectedWarehouseFilter: React.Dispatch<React.SetStateAction<number | "all">>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  setShowAdvancedInventory: React.Dispatch<React.SetStateAction<boolean>>;
  setInventoryForm: React.Dispatch<
    React.SetStateAction<{
      siteId: string;
      name: string;
      category: string;
      unit: string;
      currentStock: string;
      minThreshold: string;
      unitCost: string;
    }>
  >;
  handleQuickAdjustStock: (itemId: number, delta: number) => void;
  handleUndoStockMovement: (logId: number) => void;
  easyStockLogs: EasyStockMovementLog[];
  handleUpdateInventoryFull: (itemId: number, payload: EasyStockEditPayload) => void;
  handleDeleteInventoryItem: (itemId: number, itemName: string) => void;
  setChatInput: React.Dispatch<React.SetStateAction<string>>;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  onOpenVoiceModal: () => void;
  onLoadStarterPack: (items: Array<{ name: string; category: string; unit: string; currentStock: number; minThreshold: number; unitCost: number }>) => void;
  isSimpleMode?: boolean;
  onQuickAddProduct?: (payload: {
    name: string;
    category: string;
    unit: string;
    unitCost: number;
    currentStock: number;
    minThreshold?: number;
    siteId?: number;
    siteName?: string;
    warehouseId?: number;
    warehouseName?: string;
  }) => void;
  onQuickBillProduct?: (item: MockState["inventory"][number]) => void;
  onQuickPurchaseProduct?: (item: MockState["inventory"][number]) => void;
  onPurchaseAllLowStock?: (items: MockState["inventory"]) => void;
  showToast: (msg: string) => void;
}

export const EasyStockView: React.FC<EasyStockViewProps> = memo(({
  data,
  isMfgFocused,
  userRole,
  filteredInventory,
  selectedWarehouseFilter,
  setSelectedWarehouseFilter,
  setModalOpen,
  setShowAdvancedInventory,
  setInventoryForm,
  handleQuickAdjustStock,
  handleUndoStockMovement,
  easyStockLogs,
  handleUpdateInventoryFull,
  handleDeleteInventoryItem,
  setChatInput,
  setActiveView,
  onOpenVoiceModal,
  onLoadStarterPack,
  isSimpleMode,
  onQuickAddProduct,
  onQuickBillProduct,
  onQuickPurchaseProduct,
  onPurchaseAllLowStock,
  showToast,
}) => {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [lowOnly, setLowOnly] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [customDeltas, setCustomDeltas] = useState<Record<number, string>>({});
  const [quickCmd, setQuickCmd] = useState("");
  const [unmatchedCmd, setUnmatchedCmd] = useState("");
  const [isListeningMic, setIsListeningMic] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState({
    name: "",
    category: "General Store",
    unit: "Pcs",
    unitCost: "",
    minThreshold: "",
    siteIdInput: "",
  });

  const isSimpleProd = isSimpleMode ?? data.businessProfile?.businessSize === "small_local";
  const isProductAcc = data.businessProfile?.accountType === "product_based";
  const [showQuickProductBar, setShowQuickProductBar] = useState(false);
  const [showStarterTemplates, setShowStarterTemplates] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCategory, setNewProdCategory] = useState<string>(
    isMfgFocused ? "Finished Goods" : isProductAcc ? "General Store" : "Cement"
  );
  const [newProdUnit, setNewProdUnit] = useState(isProductAcc ? "Pcs" : "Bags");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdStock, setNewProdStock] = useState("");
  const DEFAULT_MIN_ALERT = 10;

  const handleSubmitInlineProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newProdName.trim();
    if (!cleanName) {
      showToast("Enter product name first.");
      return;
    }
    if (onQuickAddProduct) {
      const targetWh = locationFilter.startsWith("wh:")
        ? (data.warehouses || []).find((w) => w.id === Number(locationFilter.slice(3)))
        : selectedWarehouseFilter !== "all"
          ? (data.warehouses || []).find((w) => w.id === selectedWarehouseFilter)
          : undefined;
      const targetBranch = locationFilter.startsWith("loc:")
        ? (data.shops || []).find((s) => s.id === Number(locationFilter.slice(4)))
        : undefined;
      onQuickAddProduct({
        name: cleanName,
        category: newProdCategory || "General Store",
        unit: newProdUnit.trim() || "Pcs",
        unitCost: Math.max(0, Number(newProdPrice) || 0),
        currentStock: Math.max(0, Number(newProdStock) || 0),
        minThreshold: DEFAULT_MIN_ALERT,
        ...(targetWh
          ? { siteId: targetWh.id, siteName: targetWh.name, warehouseId: targetWh.id, warehouseName: targetWh.name }
          : targetBranch
            ? { siteId: targetBranch.id, siteName: targetBranch.name }
            : {}),
      });
      setNewProdName("");
      setNewProdPrice("");
      setNewProdStock("");
    }
  };

  const locScopedInventory = useMemo(() => {
    return filteredInventory.filter((item) => {
      if (locationFilter.startsWith("wh:")) {
        const whId = Number(locationFilter.slice(3));
        const targetWh = (data.warehouses || []).find((w) => w.id === whId);
        return (
          item.warehouseId === whId ||
          (targetWh ? item.warehouseName === targetWh.name || item.siteName === targetWh.name : false)
        );
      }
      if (locationFilter.startsWith("loc:")) {
        const bId = Number(locationFilter.slice(4));
        const targetBranch = (data.shops || []).find((s) => s.id === bId);
        return (
          !item.warehouseId &&
          (item.siteId === bId || (targetBranch ? item.siteName === targetBranch.name : false))
        );
      }
      return true;
    });
  }, [filteredInventory, locationFilter, data.warehouses, data.shops]);

  const categoriesPresent = useMemo(() => {
    const set = new Set<string>();
    locScopedInventory.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [locScopedInventory]);

  const outCount = useMemo(
    () => locScopedInventory.filter((i) => i.currentStock <= 0).length,
    [locScopedInventory]
  );

  const lowCount = useMemo(
    () => locScopedInventory.filter((i) => i.currentStock <= i.minThreshold || i.status !== "healthy").length,
    [locScopedInventory]
  );

  const lowStockItemsList = useMemo(
    () => locScopedInventory.filter((i) => i.currentStock <= i.minThreshold || i.status !== "healthy"),
    [locScopedInventory]
  );

  const incomingByItem = useMemo(
    () => getIncomingStockByItem(data.purchases || [], data.inventory),
    [data.purchases, data.inventory]
  );

  const incomingByCategory = useMemo(
    () => getIncomingStockByCategory(data.purchases || [], data.inventory),
    [data.purchases, data.inventory]
  );

  const easyItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = locScopedInventory.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.warehouseName || item.siteName || "").toLowerCase().includes(q);
      const isLow = item.currentStock <= item.minThreshold || item.status !== "healthy";
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      return matchesSearch && matchesCategory && (!lowOnly || isLow);
    });

    // Keep Out-of-Stock first, then Low Stock, then Healthy so reorders are immediately visible
    return [...list].sort((a, b) => {
      const rank = (item: MockState["inventory"][number]) =>
        item.currentStock <= 0 ? 0 : item.currentStock <= item.minThreshold || item.status !== "healthy" ? 1 : 2;
      return rank(a) - rank(b);
    });
  }, [locScopedInventory, deferredSearch, categoryFilter, lowOnly]);

  const totalWorthInr = useMemo(
    () => locScopedInventory.reduce((acc, i) => acc + computeItemStockWorth(i), 0),
    [locScopedInventory]
  );

  const quickAddTemplates = isMfgFocused
    ? [
        { name: "Raw Steel Sheet / Coil", category: "Raw Material", unit: "Kg", unitCost: "72", minThreshold: "150" },
        { name: "Packaging Carton Box", category: "Packaging", unit: "Pcs", unitCost: "28", minThreshold: "100" },
        { name: "Finished Interlock Tile Batch", category: "Finished Goods", unit: "Pcs", unitCost: "42", minThreshold: "200" },
        { name: "OPC 53 Cement Bag", category: "Raw Material", unit: "Bags", unitCost: "385", minThreshold: "40" },
        { name: "Machine Bearing / Spare", category: "Spare Parts", unit: "Pcs", unitCost: "450", minThreshold: "10" },
      ]
    : [
        { name: "UltraTech Cement 50kg", category: "Cement", unit: "Bags", unitCost: "390", minThreshold: "25" },
        { name: "TMT Steel Bar", category: "Steel", unit: "Kg", unitCost: "65", minThreshold: "100" },
        { name: "Hardware Fastener Box", category: "Hardware & Tools", unit: "Boxes", unitCost: "320", minThreshold: "10" },
        { name: "PVC Water Pipe 1-inch", category: "Plumbing", unit: "Pcs", unitCost: "145", minThreshold: "15" },
        { name: "Exterior Paint 20L", category: "Paints & Sanitary", unit: "Buckets", unitCost: "2450", minThreshold: "5" },
        { name: "Packing Stretch Roll", category: "Packaging", unit: "Rolls", unitCost: "280", minThreshold: "8" },
      ];

  const handleFastCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickCmd.trim();
    if (!raw) return;

    const isOut = /\b(sold|bik|bika|out|minus|nikala|kam|used|issue|issued|kharch)\b/i.test(raw);
    const numFirst = raw.match(/([+-]?\d+)\s*(?:bags?|pcs?|pieces?|kg|tons?|boxes?|buckets?|rolls?|units?|nos?)?\s+(.+)/i);
    const numAfter = raw.match(/^(.+?)\s+([+-]?\d+)\s*(?:bags?|pcs?|pieces?|kg|tons?|boxes?|buckets?|rolls?|units?|nos?)?(?:\s+.*)?$/i);

    let rawNum = 0;
    let rawItemPart = "";
    if (numFirst) {
      rawNum = Number(numFirst[1]);
      rawItemPart = numFirst[2];
    } else if (numAfter) {
      rawNum = Number(numAfter[2]);
      rawItemPart = numAfter[1];
    }

    if (rawNum !== 0 && rawItemPart) {
      const qtyDelta = rawNum < 0 ? rawNum : isOut ? -Math.abs(rawNum) : Math.abs(rawNum);
      const cleanedQuery = rawItemPart
        .replace(/\b(aaya|receive|received|added|in|plus|sold|bik|bika|out|used|issue|issued|stock|mein|me|from|ka)\b/gi, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (cleanedQuery) {
        const searchPool = locScopedInventory.length > 0 ? locScopedInventory : filteredInventory;
        const matched = searchPool.find((i) => {
          const lowerName = i.name.toLowerCase();
          return (
            lowerName.includes(cleanedQuery) ||
            cleanedQuery.split(" ").some((tok) => tok.length >= 3 && lowerName.includes(tok))
          );
        });
        if (matched) {
          handleQuickAdjustStock(matched.id, qtyDelta);
          setQuickCmd("");
          setUnmatchedCmd("");
          return;
        }
      }
    }

    setUnmatchedCmd(raw);
  };

  const handleVoiceMicClick = () => {
    if (typeof window === "undefined") {
      onOpenVoiceModal();
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      onOpenVoiceModal();
      return;
    }

    try {
      const rec = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        onstart?: () => void;
        onend?: () => void;
        onerror?: () => void;
        onresult?: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
      rec.lang = "en-IN";
      rec.interimResults = false;
      rec.onstart = () => setIsListeningMic(true);
      rec.onend = () => setIsListeningMic(false);
      rec.onerror = () => {
        setIsListeningMic(false);
        showToast("Mic blocked or unavailable — type your command or use AI Voice Presets.");
      };
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || "";
        if (spoken) {
          setQuickCmd(spoken);
          showToast(`Heard: "${spoken}" — tap Update to apply`);
        }
      };
      rec.start();
    } catch {
      onOpenVoiceModal();
    }
  };

  const handleExportStockCSV = () => {
    const result = exportStockRegisterCsv(easyItems, data.businessProfile?.companyName);
    if (!result) {
      showToast("No items visible to export.");
      return;
    }
    showToast(`Exported ${result.exportedCount} stock items to CSV.`);
  };

  const startInlineEdit = (item: MockState["inventory"][number]) => {
    if (editingId === item.id) {
      setEditingId(null);
      return;
    }
    setEditingId(item.id);
    setEditDraft({
      name: item.name,
      category: item.category || "General Store",
      unit: item.unit || "Pcs",
      unitCost: String(item.unitCost),
      minThreshold: String(item.minThreshold),
      siteIdInput: item.warehouseId ? `wh:${item.warehouseId}` : `loc:${item.siteId}`,
    });
  };

  const saveInlineEdit = (itemId: number) => {
    handleUpdateInventoryFull(itemId, {
      name: editDraft.name.trim(),
      category: editDraft.category,
      unit: editDraft.unit.trim() || "Pcs",
      unitCost: Number(editDraft.unitCost),
      minThreshold: Number(editDraft.minThreshold),
      siteIdInput: editDraft.siteIdInput,
    });
    setEditingId(null);
  };

  const renderInlineEditPanel = (item: MockState["inventory"][number]) => (
    <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 space-y-2.5 text-[11px]">
      <div>
        <label className="font-bold text-slate-700 block mb-0.5">Item Name</label>
        <input
          type="text"
          value={editDraft.name}
          onChange={(e) => setEditDraft((prev) => ({ ...prev, name: e.target.value }))}
          className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-semibold"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="font-bold text-slate-700 block mb-0.5">Category</label>
          <ModernSelect
            value={editDraft.category}
            onChange={(e) => setEditDraft((prev) => ({ ...prev, category: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-semibold text-[11px]"
          >
            {Array.from(new Set([editDraft.category, ...STOCK_CATEGORIES])).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </ModernSelect>
        </div>
        <div>
          <label className="font-bold text-slate-700 block mb-0.5">Unit</label>
          <input
            type="text"
            value={editDraft.unit}
            onChange={(e) => setEditDraft((prev) => ({ ...prev, unit: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-semibold"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="font-bold text-slate-700 block mb-0.5">Rate (₹/{editDraft.unit || item.unit})</label>
          <input
            type="number"
            value={editDraft.unitCost}
            onChange={(e) => setEditDraft((prev) => ({ ...prev, unitCost: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-bold"
          />
        </div>
        <div>
          <label className="font-bold text-slate-700 block mb-0.5">Min Alert Level</label>
          <input
            type="number"
            value={editDraft.minThreshold}
            onChange={(e) => setEditDraft((prev) => ({ ...prev, minThreshold: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-bold"
          />
        </div>
      </div>
      <div>
        <label className="font-bold text-slate-700 block mb-0.5">Godown / Branch Location</label>
        <ModernSelect
          value={editDraft.siteIdInput}
          onChange={(e) => setEditDraft((prev) => ({ ...prev, siteIdInput: e.target.value }))}
          className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white font-semibold text-[11px]"
        >
          {(data.warehouses || []).map((wh) => (
            <option key={`wh-${wh.id}`} value={`wh:${wh.id}`}>
              Godown: {wh.name} ({wh.code})
            </option>
          ))}
          {(data.shops || []).map((shp) => (
            <option key={`loc-${shp.id}`} value={`loc:${shp.id}`}>
              {getBranchMeta(shp.branchType).shortLabel}: {shp.name}
            </option>
          ))}
        </ModernSelect>
      </div>
      <div className="flex justify-end gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => setEditingId(null)}
          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => saveInlineEdit(item.id)}
          className="px-3 py-1 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700"
        >
          Save Changes
        </button>
      </div>
    </div>
  );

  const hasActiveStockFilters = Boolean(search || categoryFilter !== "all" || locationFilter !== "all" || lowOnly);

  return (
    <div className="space-y-4 sm:space-y-5 w-full max-w-6xl mx-auto min-w-0">
      {/* Clean Mobile-First Header */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200 mb-1">
              <Package className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                {isMfgFocused
                  ? "Factory Stock & Products"
                  : isProductAcc
                    ? "Shop Catalog & Stock"
                    : "Easy Stock Register"}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
              {isProductAcc
                ? isSimpleProd
                  ? "Products & Stock (Maal)"
                  : "Products & Stock Catalog"
                : "Easy Stock Register"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {isMfgFocused
                ? "Track raw materials & finished goods, tap + / - for production, and spot shortages."
                : isProductAcc
                  ? "Manage products, multi-rate lots, 1-tap + / - stock, quick billing & reorders."
                  : "Tap + / - anytime goods arrive or get used, and catch low stock early."}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setModalOpen("purchase")}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 active:scale-95 transition shadow-xs"
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Buy Stock</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (onQuickAddProduct) {
                  setShowQuickProductBar((v) => !v);
                } else {
                  setModalOpen("inventory");
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 active:scale-95 transition"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">{isProductAcc ? "Add Product" : "Add Item"}</span>
            </button>
          </div>
        </div>

        {/* Clean Single-Row Scrollable Tools Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap min-w-0">
          {lowStockItemsList.length > 0 && onPurchaseAllLowStock && (
            <button
              type="button"
              onClick={() => onPurchaseAllLowStock(lowStockItemsList)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 active:scale-95 transition shadow-2xs"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Restock Low ({lowStockItemsList.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen("production")}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-bold hover:bg-indigo-100 transition"
          >
            <Factory className="w-3.5 h-3.5 text-indigo-600" />
            <span>{isSimpleProd ? "Raw → Ready" : "Production"}</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("warehouse")}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 transition"
          >
            <Warehouse className="w-3.5 h-3.5" />
            <span>+ Godown</span>
          </button>
          {isProductAcc && easyItems.length > 0 && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `🛍️ *Product Price List (${data.businessProfile?.companyName || "Store"})*\n` +
                  easyItems
                    .slice(0, 25)
                    .map(
                      (i) =>
                        `• ${i.name} — ₹${i.unitCost.toLocaleString("en-IN")} / ${i.unit}${i.currentStock > 0 ? " (Available)" : " (Out of Stock)"}`
                    )
                    .join("\n")
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Rate List</span>
            </a>
          )}
          {lowCount > 0 && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `📦 *Low Stock Reorder List (${data.businessProfile?.companyName || "Shop"})*\n` +
                  filteredInventory
                    .filter((i) => i.currentStock <= i.minThreshold)
                    .map((i) => `• ${i.name}: ${i.currentStock} ${i.unit} left (Min: ${i.minThreshold})`)
                    .join("\n")
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-white text-amber-800 text-xs font-bold hover:bg-amber-50 transition"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-600" />
              <span>Low List ({lowCount})</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              const ok = speakSimpleSummary(
                `Kul ${locScopedInventory.length} item stock mein hain. ${lowCount} item kam ya khatam hain. Kul maal ki keemat ${totalWorthInr} rupaye hai.`
              );
              showToast(ok ? "Stock summary bol kar suna rahe hain..." : "Audio unavailable in this browser.");
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
          >
            <Volume2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Suno</span>
          </button>
          {easyItems.length > 0 && (
            <button
              type="button"
              onClick={handleExportStockCSV}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAdvancedInventory(true)}
            className="shrink-0 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition"
          >
            Warehouse View
          </button>
        </div>
      </div>

      {/* Inline Quick Product Listing Form */}
      {(showQuickProductBar || (isProductAcc && locScopedInventory.length === 0 && onQuickAddProduct)) && onQuickAddProduct && (
        <form
          onSubmit={handleSubmitInlineProduct}
          className="bg-white rounded-2xl border-2 border-indigo-200 p-4 sm:p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-950 flex items-center gap-1.5">
                <Package className="w-4 h-4 text-indigo-600" />
                <span>
                  {isProductAcc
                    ? isSimpleProd
                      ? "Add Product to Catalog (Naya Product Likho)"
                      : "Quick Add Product to Catalog"
                    : "Quick Add Stock Item"}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Add products one after another in seconds — saved products auto-appear in Counter POS, Orders &amp; Purchases.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen("inventory")}
                className="text-[11px] font-bold text-indigo-700 hover:underline px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200"
              >
                Pick Branch / Godown Form
              </button>
              {showQuickProductBar && (
                <button
                  type="button"
                  onClick={() => setShowQuickProductBar(false)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900"
                >
                  Hide
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 text-xs">
            <div className="col-span-2 sm:col-span-4">
              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">Product Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. LED Bulb 9W / Cotton T-Shirt / Steel Rod"
                value={newProdName}
                onChange={(e) => setNewProdName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">Category</label>
              <ModernSelect
                value={newProdCategory}
                onChange={(e) => setNewProdCategory(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                {STOCK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </ModernSelect>
            </div>
            <div className="col-span-1 sm:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">Unit</label>
              <input
                type="text"
                placeholder="Pcs"
                value={newProdUnit}
                onChange={(e) => setNewProdUnit(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-semibold"
              />
            </div>
            <div className="col-span-1 sm:col-span-2">
              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">Selling Rate (₹)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 120"
                value={newProdPrice}
                onChange={(e) => setNewProdPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div className="col-span-1 sm:col-span-1">
              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">Opening Qty</label>
              <input
                type="number"
                min="0"
                placeholder="50"
                value={newProdStock}
                onChange={(e) => setNewProdStock(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold"
              />
            </div>
            <div className="col-span-2 sm:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs transition flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 3 Plain-Language Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 min-w-0">
        <div
          onClick={() => {
            setLowOnly(false);
            setCategoryFilter("all");
          }}
          className={`min-w-0 bg-white p-3.5 sm:p-5 rounded-2xl border shadow-xs cursor-pointer transition ${
            !lowOnly && categoryFilter === "all" ? "border-slate-900 ring-1 ring-slate-900/10" : "border-slate-200"
          }`}
        >
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            {isProductAcc ? "Products Listed" : "Total Items"}
          </span>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-950 mt-1 tabular-nums">{locScopedInventory.length}</p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 truncate">
            {categoriesPresent.length || 0} {categoriesPresent.length === 1 ? "category" : "categories"}
          </p>
        </div>

        <div
          onClick={() => setLowOnly(!lowOnly)}
          className={`min-w-0 p-3.5 sm:p-5 rounded-2xl border shadow-xs cursor-pointer transition ${
            lowOnly
              ? "bg-amber-50 border-amber-500 ring-1 ring-amber-400"
              : outCount > 0
                ? "bg-red-50/40 border-red-200"
                : lowCount > 0
                  ? "bg-amber-50/60 border-amber-200"
                  : "bg-white border-slate-200"
          }`}
        >
          <span className="text-[11px] sm:text-xs font-semibold text-amber-900 flex items-center gap-1">
            {outCount > 0 && <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />}
            <span className="truncate">Low / Out Stock</span>
          </span>
          <p className={`text-lg sm:text-2xl font-extrabold mt-1 tabular-nums ${outCount > 0 ? "text-red-600" : lowCount > 0 ? "text-amber-700" : "text-emerald-700"}`}>
            {lowCount}
            {outCount > 0 && (
              <span className="text-xs font-bold ml-1.5 text-red-600">({outCount} Out)</span>
            )}
          </p>
          <p className="text-[10px] sm:text-[11px] text-amber-800 mt-0.5 truncate">
            {lowOnly ? "Showing low/out only" : "Tap to filter urgent"}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 min-w-0 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">Stock Value (Maal Ki Keemat)</span>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-950 mt-1 tabular-nums truncate">
            ₹{totalWorthInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 truncate">
            {selectedWarehouseFilter === "all"
              ? "Exact batch valuation across stock"
              : (data.warehouses || []).find((w) => w.id === selectedWarehouseFilter)?.name || "Selected godown"}
          </p>
        </div>
      </div>

      {/* Fast Hinglish / Voice Stock Entry Bar */}
      <div className="space-y-2">
        <form
          onSubmit={handleFastCommandSubmit}
          className="bg-gradient-to-r from-emerald-50 to-slate-50 rounded-2xl border border-emerald-200/80 p-3 flex items-center gap-2 text-xs shadow-xs"
        >
          <button
            type="button"
            onClick={handleVoiceMicClick}
            title="Speak stock update"
            className={`p-2 rounded-xl border transition shrink-0 ${
              isListeningMic
                ? "bg-red-600 text-white border-red-600 animate-pulse"
                : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"
            }`}
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={quickCmd}
            onChange={(e) => {
              setQuickCmd(e.target.value);
              if (unmatchedCmd) setUnmatchedCmd("");
            }}
            placeholder={
              isMfgFocused
                ? "Fast Update: type '50 Steel in' or '20 Cement used' or speak..."
                : "Fast Update: type '50 Cement' or '10 Pipe sold' or speak..."
            }
            className="flex-1 min-w-0 bg-white px-3.5 py-2 rounded-xl border border-emerald-200/90 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white font-bold hover:bg-emerald-800 active:scale-95 transition shrink-0"
          >
            Update
          </button>
        </form>

        {unmatchedCmd && (
          <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              Could not match <b>&quot;{unmatchedCmd}&quot;</b> to an item in this view. Try item name + qty or send to AI Chat.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setChatInput(unmatchedCmd);
                  setActiveView("ai_chat");
                  setQuickCmd("");
                  setUnmatchedCmd("");
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800"
              >
                Send to AI Chat →
              </button>
              <button
                type="button"
                onClick={() => setUnmatchedCmd("")}
                className="text-amber-700 font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent Quick Updates with 1-Click Undo */}
      {easyStockLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
              Last Update
            </span>
            <span className="font-semibold text-slate-800 truncate">
              {easyStockLogs[0].delta > 0 ? "+" : ""}
              {easyStockLogs[0].delta} {easyStockLogs[0].unit} <b>{easyStockLogs[0].itemName}</b> ({easyStockLogs[0].prevQty} → {easyStockLogs[0].nextQty})
            </span>
            <span className="text-[10px] text-slate-400 hidden sm:inline">
              • {easyStockLogs[0].date ? `${formatLedgerDate(easyStockLogs[0].date)} ` : ""}{easyStockLogs[0].time}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleUndoStockMovement(easyStockLogs[0].id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-bold text-[11px] hover:bg-slate-100 active:scale-95 transition shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* Locations Filter Strip (Godowns & Branches / Plants) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 text-xs">
        <span className="text-[11px] font-bold text-slate-500 shrink-0 flex items-center gap-1">
          <Warehouse className="w-3.5 h-3.5 text-amber-600" />
          <span>Location:</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setSelectedWarehouseFilter("all");
            setLocationFilter("all");
          }}
          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap shrink-0 transition ${
            selectedWarehouseFilter === "all" && locationFilter === "all"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          All Locations
        </button>
        {(data.warehouses || []).map((wh) => (
          <button
            key={`wh-${wh.id}`}
            type="button"
            onClick={() => {
              const next = selectedWarehouseFilter === wh.id ? "all" : wh.id;
              setSelectedWarehouseFilter(next);
              setLocationFilter(next === "all" ? "all" : `wh:${wh.id}`);
            }}
            className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap shrink-0 transition ${
              selectedWarehouseFilter === wh.id || locationFilter === `wh:${wh.id}`
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:border-amber-300"
            }`}
          >
            Godown: {wh.name}
          </button>
        ))}
        {(data.shops || []).map((shp) => {
          const meta = getBranchMeta(shp.branchType);
          const key = `loc:${shp.id}`;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setSelectedWarehouseFilter("all");
                setLocationFilter(locationFilter === key ? "all" : key);
              }}
              className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap shrink-0 transition ${
                locationFilter === key
                  ? meta.isManufacturing
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-emerald-700 text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {meta.shortLabel}: {shp.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setModalOpen("warehouse")}
          className="px-3 py-1.5 rounded-full border border-dashed border-amber-400 bg-amber-50/70 text-amber-800 font-bold whitespace-nowrap shrink-0 hover:bg-amber-100 transition"
        >
          + New Godown
        </button>
      </div>

      {/* Search + Category Filter + View Mode Toggle + Quick Add Chips */}
      <div className="min-w-0 w-full overflow-hidden bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isMfgFocused
                  ? "Search raw material, finished item, or godown..."
                  : "Search product, category, or godown..."
              }
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0 justify-between sm:justify-end">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setLowOnly(false)}
                className={`px-3 py-1.5 rounded-lg transition ${!lowOnly ? "bg-white text-slate-950 shadow-xs" : "text-slate-600"}`}
              >
                All ({locScopedInventory.length})
              </button>
              <button
                type="button"
                onClick={() => setLowOnly(true)}
                className={`px-3 py-1.5 rounded-lg transition ${lowOnly ? "bg-amber-500 text-white shadow-xs" : "text-slate-600"}`}
              >
                Low ({lowCount})
              </button>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                title="Cards View"
                className={`p-1.5 rounded-lg transition ${viewMode === "cards" ? "bg-white text-slate-950 shadow-xs" : "text-slate-500"}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="Quick Tally Table"
                className={`p-1.5 rounded-lg transition ${viewMode === "list" ? "bg-white text-slate-950 shadow-xs" : "text-slate-500"}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Strip */}
        {categoriesPresent.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] min-w-0">
            <span className="text-slate-400 font-semibold shrink-0">Category:</span>
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`px-2.5 py-1 rounded-full font-bold whitespace-nowrap shrink-0 border transition ${
                categoryFilter === "all"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All
            </button>
            {categoriesPresent.map((cat) => {
              const incQty = incomingByCategory.get(cat) || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(categoryFilter === cat ? "all" : cat)}
                  className={`px-2.5 py-1 rounded-full font-bold whitespace-nowrap shrink-0 border transition ${
                    categoryFilter === cat
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                  {incQty > 0 && (
                    <span className={`ml-1 text-[9.5px] font-extrabold ${categoryFilter === cat ? "text-amber-200" : "text-blue-600"}`}>
                      +{incQty} PO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[10.5px]">
          <div className="flex flex-wrap items-center gap-2.5 font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />OK</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Low</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" />Out</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />On Order</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" />Multi-Rate</span>
          </div>
          <div className="flex items-center gap-2">
            {hasActiveStockFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("all");
                  setLocationFilter("all");
                  setSelectedWarehouseFilter("all");
                  setLowOnly(false);
                }}
                className="font-bold text-rose-600 hover:underline"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowStarterTemplates((v) => !v)}
              className="font-bold text-indigo-700 hover:underline"
            >
              {showStarterTemplates ? "Hide Templates" : "+ Starter Templates"}
            </button>
          </div>
        </div>

        {/* Quick Add Starter Templates (collapsed by default once catalog has items) */}
        {(showStarterTemplates || locScopedInventory.length === 0) && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] pt-1 border-t border-slate-100">
            <span className="text-slate-400 font-semibold shrink-0">Quick Add:</span>
            {quickAddTemplates.map((tpl) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => {
                  setInventoryForm({
                    siteId: "",
                    name: tpl.name,
                    category: tpl.category,
                    unit: tpl.unit,
                    currentStock: "",
                    minThreshold: tpl.minThreshold,
                    unitCost: tpl.unitCost,
                  });
                  setModalOpen("inventory");
                }}
                className="px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold whitespace-nowrap shrink-0"
              >
                + {tpl.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State or Items */}
      {easyItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="font-bold text-slate-900 text-base">
            {lowOnly
              ? "No Low Stock Items!"
              : search || categoryFilter !== "all" || locationFilter !== "all"
                ? "No Matching Products"
                : isProductAcc
                  ? "No Products Listed Yet"
                  : "Your Stock List is Empty"}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {lowOnly
              ? "All your items have healthy stock right now."
              : search || categoryFilter !== "all" || locationFilter !== "all"
                ? "Clear your search, location, or category filter to see all products."
                : isProductAcc
                  ? "Use the quick form above, pick a branch via Add Product Form, or load 5 sample products below."
                  : "Tap Add New Item or load 5 starter items below to track your stock in seconds."}
          </p>
          {(search || categoryFilter !== "all" || locationFilter !== "all" || lowOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setLocationFilter("all");
                setSelectedWarehouseFilter("all");
                setLowOnly(false);
              }}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold hover:bg-slate-100"
            >
              Clear All Filters
            </button>
          )}
          {!lowOnly && !search && categoryFilter === "all" && locationFilter === "all" && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen("inventory")}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
              >
                {isProductAcc ? "+ Detailed Product Form" : "+ Add First Item"}
              </button>
              <button
                type="button"
                onClick={() =>
                  onLoadStarterPack(
                    quickAddTemplates.slice(0, 5).map((t) => ({
                      name: t.name,
                      category: t.category,
                      unit: t.unit,
                      currentStock: Number(t.minThreshold) * 2 || 50,
                      minThreshold: Number(t.minThreshold) || 10,
                      unitCost: Number(t.unitCost) || 100,
                    }))
                  )
                }
                className="px-4 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
              >
                + Load 5 Starter {isMfgFocused ? "Factory" : "Shop"} Items
              </button>
            </div>
          )}
        </div>
      ) : viewMode === "list" ? (
        /* Quick Tally Table View */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          {/* Mobile Quick Tally Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {easyItems.map((item) => {
              const isOut = item.currentStock <= 0;
              const isLow = !isOut && (item.currentStock <= item.minThreshold || item.status === "low_stock");
              return (
                <div
                  key={item.id}
                  className={`p-3.5 space-y-2.5 ${isOut ? "bg-red-50/30" : isLow ? "bg-amber-50/30" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-950 truncate">{item.name}</div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {item.category}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{item.warehouseName || item.siteName}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-sm font-extrabold tabular-nums ${isOut ? "text-red-600" : isLow ? "text-amber-700" : "text-slate-950"}`}>
                        {item.currentStock} {item.unit}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ₹{item.unitCost.toLocaleString("en-IN")} / {item.unit}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    {onQuickPurchaseProduct && (
                      <button
                        type="button"
                        onClick={() => onQuickPurchaseProduct(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold ${
                          isOut || isLow
                            ? "bg-amber-500 text-white"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Buy</span>
                      </button>
                    )}
                    {isProductAcc && onQuickBillProduct && (
                      <button
                        type="button"
                        onClick={() => onQuickBillProduct(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Bill</span>
                      </button>
                    )}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustStock(item.id, -1)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustStock(item.id, 1)}
                        className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustStock(item.id, 10)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        +10
                      </button>
                      {userRole === "owner" && (
                        <button
                          type="button"
                          onClick={() => startInlineEdit(item)}
                          title="Edit item"
                          className="p-2 rounded-xl text-slate-500 bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {editingId === item.id && (
                    <div className="pt-2">{renderInlineEditPanel(item)}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3">Item &amp; Category</th>
                <th className="px-4 py-3">Location / Godown</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Rate / Worth</th>
                <th className="px-4 py-3 text-right">Quick + / -</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {easyItems.map((item) => {
                const isOut = item.currentStock <= 0;
                const isLow = !isOut && (item.currentStock <= item.minThreshold || item.status === "low_stock");
                return (
                  <React.Fragment key={item.id}>
                    <tr className={isOut ? "bg-red-50/30" : isLow ? "bg-amber-50/30" : "hover:bg-slate-50/70"}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-950">{item.name}</div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {item.category}
                          </span>
                          {isOut ? (
                            <span className="text-[10px] font-bold text-red-600">🔴 Khatam</span>
                          ) : isLow ? (
                            <span className="text-[10px] font-bold text-amber-700">🟡 Kam (Min {item.minThreshold})</span>
                          ) : null}
                          {getActiveRateBatches(item).length > 1 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200">
                              {getActiveRateBatches(item).length} Alag Rate Lots
                            </span>
                          )}
                        </div>
                        {getActiveRateBatches(item).length > 1 && (
                          <div className="mt-1 space-y-0.5 text-[10px] text-slate-600">
                            {getActiveRateBatches(item).map((bt) => (
                              <div key={bt.id} className="font-semibold">
                                • {bt.quantity} {item.unit} @ <b>₹{bt.unitCost.toLocaleString("en-IN")}</b>{" "}
                                <span className="text-slate-400">({bt.date})</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.warehouseName || item.siteName}</td>
                      <td className="px-4 py-3 font-extrabold text-slate-950 whitespace-nowrap">
                        <span className={isOut ? "text-red-600" : isLow ? "text-amber-700" : "text-slate-950"}>
                          {item.currentStock} {item.unit}
                        </span>
                        {(incomingByItem.get(item.id) || 0) > 0 && (
                          <div className="text-[10px] font-bold text-blue-600">
                            +{incomingByItem.get(item.id)} on order
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">
                          {getActiveRateBatches(item).length > 1
                            ? `${getActiveRateBatches(item).length} Rates`
                            : `₹${item.unitCost.toLocaleString("en-IN")}`}
                        </div>
                        <div className="text-[10px] text-slate-500 font-bold">
                          Kul ₹{computeItemStockWorth(item).toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {onQuickPurchaseProduct && (
                            <button
                              type="button"
                              onClick={() => onQuickPurchaseProduct(item)}
                              title={`Buy / Restock ${item.name} (+${getSuggestedRestockQty(item)} ${item.unit} suggested)`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition ${
                                isOut || isLow
                                  ? "bg-amber-500 text-white hover:bg-amber-600"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              }`}
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>Buy</span>
                            </button>
                          )}
                          {isProductAcc && onQuickBillProduct && (
                            <button
                              type="button"
                              onClick={() => onQuickBillProduct(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800"
                            >
                              <Receipt className="w-3 h-3" />
                              <span>Bill</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustStock(item.id, -1)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold hover:bg-slate-100"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustStock(item.id, 1)}
                            className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustStock(item.id, 10)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700"
                          >
                            +10
                          </button>
                          {userRole === "owner" && (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item)}
                              title="Edit item"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {editingId === item.id && (
                      <tr>
                        <td colSpan={5} className="px-4 py-3 bg-blue-50/30">
                          {renderInlineEditPanel(item)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        /* Easy Stock Touch Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 min-w-0">
          {easyItems.map((item) => {
            const isOut = item.currentStock <= 0;
            const isLow = !isOut && (item.currentStock <= item.minThreshold || item.status === "low_stock");
            const customVal = customDeltas[item.id] ?? "";
            const healthTarget = Math.max(1, (item.minThreshold || 10) * 2);
            const barPct = isOut ? 0 : Math.min(100, Math.max(8, Math.round((item.currentStock / healthTarget) * 100)));

            return (
              <div
                key={item.id}
                className={`min-w-0 w-full overflow-hidden bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3.5 transition ${
                  isOut
                    ? "border-red-300 bg-red-50/20"
                    : isLow
                      ? "border-amber-300 bg-amber-50/20"
                      : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {item.category}
                      </span>
                      {isOut ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                          Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                          Low (Min {item.minThreshold})
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          In Stock
                        </span>
                      )}
                      {(incomingByItem.get(item.id) || 0) > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          +{incomingByItem.get(item.id)} on order
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-slate-950 text-sm mt-1.5 truncate">{item.name}</h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.warehouseName || item.siteName}
                      {item.lastRestocked && (
                        <span className="text-slate-400"> • Restocked {formatLedgerDate(item.lastRestocked)}</span>
                      )}
                    </p>
                  </div>

                  {userRole === "owner" && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startInlineEdit(item)}
                        title="Edit item, rate & location"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInventoryItem(item.id, item.name)}
                        title="Delete item"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {editingId === item.id && renderInlineEditPanel(item)}

                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Kul Stock
                      </span>
                      <span className={`text-xl font-black ${isOut ? "text-red-600" : isLow ? "text-amber-700" : "text-slate-950"}`}>
                        {item.currentStock} <span className="text-xs font-bold text-slate-600">{item.unit}</span>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        {getActiveRateBatches(item).length > 1
                          ? `${getActiveRateBatches(item).length} Alag Rate`
                          : `₹${item.unitCost.toLocaleString("en-IN")} / ${item.unit}`}
                      </span>
                      <span className="text-xs font-extrabold text-slate-800">
                        Kul ₹{computeItemStockWorth(item).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                  {getActiveRateBatches(item).length > 1 && (
                    <div className="pt-1.5 border-t border-slate-200/80 space-y-1 text-[10.5px]">
                      {getActiveRateBatches(item).map((bt) => (
                        <div
                          key={bt.id}
                          className="flex items-center justify-between px-2 py-1 rounded-lg bg-white border border-purple-200/70"
                        >
                          <span className="font-bold text-slate-800">
                            {bt.quantity} {item.unit} @ ₹{bt.unitCost.toLocaleString("en-IN")}
                            <span className="text-slate-400 font-normal ml-1">
                              ({bt.date === "Purana Stock" ? "Purana Stock" : formatLedgerDate(bt.date)})
                            </span>
                          </span>
                          <span className="font-extrabold text-purple-800 tabular-nums">
                            ₹{Math.round(bt.quantity * bt.unitCost).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${barPct}%` }}
                      className={`h-full rounded-full transition-all ${
                        isOut ? "bg-red-500" : isLow ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                    />
                  </div>
                </div>

                {/* One-Tap Quick Stock In / Out Buttons */}
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustStock(item.id, -10)}
                      className="py-2 rounded-xl border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 active:scale-95 transition"
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustStock(item.id, -1)}
                      className="py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 transition"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustStock(item.id, 1)}
                      className="py-2 rounded-xl border border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100 active:scale-95 transition"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickAdjustStock(item.id, 10)}
                      className="py-2 rounded-xl border border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95 transition"
                    >
                      +10
                    </button>
                  </div>

                  {/* Custom Qty Adjuster + Clean Non-Cramped Buy/Bill Row */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty..."
                        value={customVal}
                        onChange={(e) =>
                          setCustomDeltas((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.abs(Number(customVal) || 0);
                          if (!amt) return;
                          handleQuickAdjustStock(item.id, amt);
                          setCustomDeltas((prev) => ({ ...prev, [item.id]: "" }));
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 active:scale-95 transition shrink-0"
                      >
                        + In
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.abs(Number(customVal) || 0);
                          if (!amt) return;
                          handleQuickAdjustStock(item.id, -amt);
                          setCustomDeltas((prev) => ({ ...prev, [item.id]: "" }));
                        }}
                        className="px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 font-bold hover:bg-red-100 active:scale-95 transition shrink-0"
                      >
                        {isMfgFocused ? "- Out" : "- Sold"}
                      </button>
                    </div>
                    {(onQuickPurchaseProduct || (isProductAcc && onQuickBillProduct)) && (
                      <div className={`grid gap-1.5 ${onQuickPurchaseProduct && isProductAcc && onQuickBillProduct ? "grid-cols-2" : "grid-cols-1"}`}>
                        {onQuickPurchaseProduct && (
                          <button
                            type="button"
                            onClick={() => onQuickPurchaseProduct(item)}
                            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-bold active:scale-95 transition ${
                              isOut || isLow
                                ? "bg-amber-500 text-white hover:bg-amber-600"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                            <span>Buy Stock</span>
                          </button>
                        )}
                        {isProductAcc && onQuickBillProduct && (
                          <button
                            type="button"
                            onClick={() => onQuickBillProduct(item)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 active:scale-95 transition"
                          >
                            <Receipt className="w-3.5 h-3.5 shrink-0" />
                            <span>Make Bill</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});
