"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  MockState,
  PurchaseLineItem,
  STOCK_CATEGORIES,
} from "@/lib/data/mock-db";
import {
  computeItemStockWorth,
  derivePurchaseCategory,
  getActiveRateBatches,
  getNextPoNumber,
  getSuggestedRestockQty,
  speakSimpleSummary,
} from "@/lib/dashboard/purchase-stock-helpers";
import { ModernSelect } from "@/components/ui/select";

export interface PurchaseCreatePayload {
  siteId: string;
  poNumber: string;
  purchaseDate: string;
  vendorName: string;
  vendorGstin: string;
  itemsSummary: string;
  category: string;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: "paid" | "pending" | "advance_paid";
  deliveryStatus: "ordered" | "in_transit" | "delivered";
  lineItems: PurchaseLineItem[];
  updateUnitCost: boolean;
}

export interface PurchasePrefillData {
  items?: PurchaseLineItem[];
  category?: string;
}

export interface PurchaseStockModalProps {
  open: boolean;
  onClose: () => void;
  data: MockState;
  isSimpleMode: boolean;
  prefill?: PurchasePrefillData | null;
  onSubmitPurchase: (payload: PurchaseCreatePayload) => void;
  onQuickAddProduct?: (payload: {
    name: string;
    category?: string;
    unit: string;
    unitCost: number;
    currentStock: number;
    minThreshold?: number;
  }) => MockState["inventory"][number] | null;
  showToast: (msg: string) => void;
}

const COMMON_UNITS = ["Pcs", "Buckets", "Bags", "Kg", "Boxes", "Liters", "Packets", "Cartons", "Meters", "Sqft", "Tons", "Rolls", "Sheets", "Dozen", "Sets"];

export const PurchaseStockModal: React.FC<PurchaseStockModalProps> = ({
  open,
  onClose,
  data,
  isSimpleMode,
  prefill,
  onSubmitPurchase,
  onQuickAddProduct,
  showToast,
}) => {
  const isProductAcc = data.businessProfile?.accountType === "product_based";
  const todayIso = new Date().toISOString().split("T")[0];

  const [siteId, setSiteId] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(todayIso);
  const [vendorName, setVendorName] = useState("");
  const [vendorGstin, setVendorGstin] = useState("");
  const [showGstin, setShowGstin] = useState(!isSimpleMode);

  const [catFilter, setCatFilter] = useState("all");
  const [pickItemId, setPickItemId] = useState("");
  const [pickQty, setPickQty] = useState("10");
  const [pickRate, setPickRate] = useState("");
  const [pickRateAction, setPickRateAction] = useState<"separate_batch" | "new_product" | "update_rate">("separate_batch");
  const [cart, setCart] = useState<PurchaseLineItem[]>([]);
  const [manualSummary, setManualSummary] = useState("");
  const [manualTotal, setManualTotal] = useState("");

  const [showNewItem, setShowNewItem] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState<string>(STOCK_CATEGORIES[0]);
  const [newUnit, setNewUnit] = useState("Pcs");
  const [newRate, setNewRate] = useState("");
  const [newQty, setNewQty] = useState("10");
  const [newMin, setNewMin] = useState("5");

  const [deliveryStatus, setDeliveryStatus] = useState<"ordered" | "in_transit" | "delivered">(
    isSimpleMode ? "delivered" : "ordered"
  );
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "pending" | "advance_paid">("pending");
  const [paidNow, setPaidNow] = useState("");

  useEffect(() => {
    if (!open) return;
    setPoNumber(getNextPoNumber(data.purchases));
    setPurchaseDate(todayIso);
    setVendorName("");
    setVendorGstin("");
    setShowGstin(!isSimpleMode);
    setSiteId(
      isProductAcc
        ? String(data.shops?.[0]?.id || data.warehouses?.[0]?.id || "1")
        : String(data.sites[0]?.id || "1")
    );
    setCatFilter(prefill?.category || "all");
    setCart(
      prefill?.items
        ? prefill.items.map((it) => ({ ...it, rateAction: it.rateAction || "separate_batch" }))
        : []
    );
    setManualSummary("");
    setManualTotal("");
    setPickItemId("");
    setPickQty("10");
    setPickRate("");
    setPickRateAction("separate_batch");
    setShowNewItem(data.inventory.length === 0 && (!prefill?.items || prefill.items.length === 0));
    setNewName("");
    setNewCat(prefill?.category || (isProductAcc ? "General Store" : "Cement"));
    setNewUnit("Pcs");
    setNewRate("");
    setNewQty("10");
    setNewMin("5");
    setDeliveryStatus(isSimpleMode || Boolean(prefill?.items?.length) ? "delivered" : "ordered");
    setPaymentStatus("pending");
    setPaidNow("");
    // Reset only when modal opens or prefill changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefill]);

  const inventoryCategories = useMemo(
    () => Array.from(new Set(data.inventory.map((i) => i.category).filter(Boolean))),
    [data.inventory]
  );

  const allCategoryChoices = useMemo(
    () => Array.from(new Set([...inventoryCategories, ...STOCK_CATEGORIES])),
    [inventoryCategories]
  );

  const visibleInventory = useMemo(
    () => (catFilter === "all" ? data.inventory : data.inventory.filter((i) => i.category === catFilter)),
    [data.inventory, catFilter]
  );

  const pickedExistingItem = useMemo(
    () => data.inventory.find((i) => String(i.id) === pickItemId) || null,
    [data.inventory, pickItemId]
  );

  const pickedRateDiffers = Boolean(
    pickedExistingItem &&
      pickedExistingItem.currentStock > 0 &&
      pickRate !== "" &&
      Math.abs((Number(pickRate) || 0) - pickedExistingItem.unitCost) > 0.001
  );

  const lowStockItems = useMemo(
    () =>
      data.inventory.filter(
        (i) => i.currentStock <= 0 || i.currentStock <= i.minThreshold || i.status !== "healthy"
      ),
    [data.inventory]
  );

  const cartTotal = useMemo(
    () => Math.round(cart.reduce((acc, li) => acc + li.quantity * li.unitCost, 0)),
    [cart]
  );
  const effectiveTotal = cart.length > 0 ? cartTotal : Math.max(0, Number(manualTotal) || 0);
  const autoSummary = useMemo(
    () => cart.map((c) => `${c.quantity} ${c.unit} ${c.name} (@₹${c.unitCost})`).join(" + "),
    [cart]
  );

  if (!open) return null;

  const handleListenPreview = () => {
    const lineSpeech =
      cart.length > 0
        ? cart.map((c) => `${c.quantity} ${c.unit} ${c.name}, rate ${c.unitCost} rupaye`).join(". ")
        : manualSummary || "abhi koi maal nahi chuna gaya";
    const statusSpeech =
      deliveryStatus === "delivered"
        ? "Maal aaj aa gaya hai, save karte hi stock mein jud jayega."
        : "Maal abhi aaya nahi hai, aane par stock mein jodna.";
    const ok = speakSimpleSummary(
      `Maal kharid bill. ${lineSpeech}. Kul bill ${effectiveTotal} rupaye hai. ${statusSpeech}`
    );
    showToast(ok ? "Bol kar suna rahe hain..." : "Is browser mein audio available nahi hai.");
  };

  const handleAddExistingToCart = () => {
    if (!pickedExistingItem) {
      showToast("Pehle koi item chunein.");
      return;
    }
    const q = Math.max(1, Number(pickQty) || 1);
    const rate = pickRate !== "" ? Math.max(0, Number(pickRate) || 0) : pickedExistingItem.unitCost;
    const isDiffRate =
      pickedExistingItem.currentStock > 0 && Math.abs(rate - pickedExistingItem.unitCost) > 0.001;

    // If owner explicitly chose "Alag Naam Se Banao" (create separate item card for different price!)
    if (isDiffRate && pickRateAction === "new_product" && onQuickAddProduct) {
      const separateName = `${pickedExistingItem.name} (₹${rate})`;
      const created = onQuickAddProduct({
        name: separateName,
        category: pickedExistingItem.category || "General Store",
        unit: pickedExistingItem.unit,
        unitCost: rate,
        currentStock: 0,
        minThreshold: pickedExistingItem.minThreshold || 5,
      });
      if (created) {
        setCart((prev) => [
          ...prev,
          {
            inventoryItemId: created.id,
            name: created.name,
            category: created.category,
            quantity: q,
            unit: created.unit,
            unitCost: rate,
            rateAction: "new_product",
          },
        ]);
        showToast(`Naya alag card "${separateName}" banaya gaya!`);
      }
      setPickItemId("");
      setPickQty("10");
      setPickRate("");
      setPickRateAction("separate_batch");
      return;
    }

    const chosenAction: "separate_batch" | "update_rate" = isDiffRate
      ? pickRateAction === "update_rate"
        ? "update_rate"
        : "separate_batch"
      : "separate_batch";

    setCart((prev) => {
      const sameRateRow = prev.find(
        (c) => c.inventoryItemId === pickedExistingItem.id && Math.abs(c.unitCost - rate) < 0.001
      );
      if (sameRateRow) {
        return prev.map((c) =>
          c.inventoryItemId === pickedExistingItem.id && Math.abs(c.unitCost - rate) < 0.001
            ? { ...c, quantity: c.quantity + q, rateAction: chosenAction }
            : c
        );
      }
      return [
        ...prev,
        {
          inventoryItemId: pickedExistingItem.id,
          name: pickedExistingItem.name,
          category: pickedExistingItem.category || "General Store",
          quantity: q,
          unit: pickedExistingItem.unit,
          unitCost: rate,
          rateAction: chosenAction,
        },
      ];
    });
    setPickItemId("");
    setPickQty("10");
    setPickRate("");
    setPickRateAction("separate_batch");
  };

  const handleCreateAndAddNewItem = () => {
    const cleanName = newName.trim();
    const rate = Math.max(0, Number(newRate) || 0);
    const q = Math.max(1, Number(newQty) || 1);
    if (!cleanName) {
      showToast("Naye item ka naam likhein.");
      return;
    }
    if (!onQuickAddProduct) return;
    const created = onQuickAddProduct({
      name: cleanName,
      category: newCat || "General Store",
      unit: newUnit || "Pcs",
      unitCost: rate,
      currentStock: 0,
      minThreshold: Math.max(1, Number(newMin) || 5),
    });
    if (created) {
      setCart((prev) => [
        ...prev,
        {
          inventoryItemId: created.id,
          name: created.name,
          category: created.category,
          quantity: q,
          unit: created.unit,
          unitCost: rate,
          rateAction: "separate_batch",
        },
      ]);
      setNewName("");
      setNewRate("");
      setNewQty("10");
      setShowNewItem(false);
    }
  };

  const handleFillLowStock = () => {
    if (lowStockItems.length === 0) return;
    const nextLines: PurchaseLineItem[] = lowStockItems.map((i) => ({
      inventoryItemId: i.id,
      name: i.name,
      category: i.category || "General Store",
      quantity: getSuggestedRestockQty(i),
      unit: i.unit,
      unitCost: i.unitCost,
      rateAction: "separate_batch",
    }));
    setCart(nextLines);
    setDeliveryStatus("delivered");
    showToast(`${nextLines.length} kam/khatam item bill mein jud gaye!`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalSummary = cart.length > 0 ? autoSummary : manualSummary.trim();
    if (!finalSummary) {
      showToast("Kam se kam 1 item add karein ya naam likhein.");
      return;
    }
    if (effectiveTotal <= 0) {
      showToast("Kul bill rakam (₹) daalein.");
      return;
    }
    const computedPaid =
      paymentStatus === "paid"
        ? effectiveTotal
        : paymentStatus === "advance_paid"
          ? Math.min(effectiveTotal, Math.max(0, Number(paidNow) || 0))
          : 0;
    const resolvedPayStatus: "paid" | "pending" | "advance_paid" =
      computedPaid >= effectiveTotal ? "paid" : computedPaid > 0 ? "advance_paid" : "pending";

    onSubmitPurchase({
      siteId,
      poNumber: poNumber.trim().toUpperCase() || getNextPoNumber(data.purchases),
      purchaseDate: purchaseDate || todayIso,
      vendorName: vendorName.trim() || (isProductAcc ? "Supplier / Dealer" : "Approved Vendor"),
      vendorGstin: vendorGstin.trim().toUpperCase(),
      itemsSummary: finalSummary,
      category: derivePurchaseCategory(cart, catFilter !== "all" ? catFilter : undefined),
      totalAmount: effectiveTotal,
      paidAmount: computedPaid,
      paymentStatus: resolvedPayStatus,
      deliveryStatus,
      lineItems: cart,
      updateUnitCost: false,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm crm-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 max-h-[93vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-slate-950 text-base sm:text-lg flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-emerald-600" />
              <span>{isSimpleMode ? "Maal Kharid (Buy Stock)" : "New Stock Purchase Order (PO)"}</span>
            </h3>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {isSimpleMode
                ? "Naya rate hone par purana aur naya maal ALAG-ALAG dikhega — koi confusion nahi!"
                : "Select items by category or add new items — different buy prices stay in separate rate lots."}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleListenPreview}
              title="Sunao (Read aloud)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-[11px] font-bold hover:bg-indigo-100"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Suno</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Simple 3-Step Visual Guide */}
        <div className="grid grid-cols-3 gap-1.5 mt-3 text-[10.5px] font-bold text-center">
          <div className={`py-1.5 px-2 rounded-xl border ${vendorName ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700"}`}>
            1. Dealer &amp; Date
          </div>
          <div className={`py-1.5 px-2 rounded-xl border ${cart.length > 0 || manualSummary ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-slate-50 border-slate-200 text-slate-700"}`}>
            2. Maal Chuno ({cart.length})
          </div>
          <div className={`py-1.5 px-2 rounded-xl border ${deliveryStatus === "delivered" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
            3. {deliveryStatus === "delivered" ? "Stock Jodo ✓" : "Order Pending"}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          {/* STEP 1: DEALER, DATE, LOCATION */}
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isSimpleMode ? "Tareekh (Date) *" : "Purchase Date *"}
                </label>
                <input
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isSimpleMode ? "Kahan Rakhein? (Dukaan)" : isProductAcc ? "Shop / Godown" : "Location"}
                </label>
                <ModernSelect
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  {isProductAcc ? (
                    <>
                      {(data.shops || []).length === 0 && (data.warehouses || []).length === 0 && (
                        <option value="1">Main Shop / Godown</option>
                      )}
                      {(data.shops || []).map((s) => (
                        <option key={`sh-${s.id}`} value={String(s.id)}>
                          Dukaan: {s.name}
                        </option>
                      ))}
                      {(data.warehouses || []).map((w) => (
                        <option key={`wh-${w.id}`} value={`wh:${w.id}`}>
                          Godown: {w.name}
                        </option>
                      ))}
                    </>
                  ) : (
                    <>
                      {data.sites.length === 0 && (data.warehouses || []).length === 0 && (
                        <option value="1">Main Site</option>
                      )}
                      {data.sites.map((s) => (
                        <option key={`st-${s.id}`} value={String(s.id)}>
                          Site: {s.name}
                        </option>
                      ))}
                      {(data.warehouses || []).map((w) => (
                        <option key={`wh-${w.id}`} value={`wh:${w.id}`}>
                          Godown: {w.name}
                        </option>
                      ))}
                    </>
                  )}
                </ModernSelect>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isSimpleMode ? "Bill No (Auto)" : "PO / Bill #"}
                </label>
                <input
                  type="text"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  placeholder="Auto"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    {isSimpleMode ? "Dealer / Supplier Ka Naam *" : "Supplier Name *"}
                  </label>
                  {!showGstin && (
                    <button
                      type="button"
                      onClick={() => setShowGstin(true)}
                      className="text-[10px] font-bold text-indigo-600 hover:underline"
                    >
                      + GSTIN
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  list="dammerz-vendors-datalist"
                  placeholder="e.g. Sharma Paint Agency"
                  value={vendorName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVendorName(val);
                    const matched = data.vendors.find(
                      (v) => v.name.toLowerCase() === val.trim().toLowerCase()
                    );
                    if (matched?.gstin) setVendorGstin(matched.gstin);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                />
              </div>
              {showGstin && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    placeholder="07AAACS1234F1Z5"
                    value={vendorGstin}
                    onChange={(e) => setVendorGstin(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-mono uppercase"
                  />
                </div>
              )}
            </div>
          </div>

          {/* STEP 2: PICK ITEMS BY CATEGORY + RATE-CHANGE SMART BOX */}
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-emerald-700" />
                  <span>{isSimpleMode ? "Kaunsa Maal Khareeda? (Category Se Chunein)" : "Pick Stock Items by Category"}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {lowStockItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleFillLowStock}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 text-white text-[11px] font-bold hover:bg-amber-600 transition"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{isSimpleMode ? `Kam Maal Daalo (${lowStockItems.length})` : `Load Low Stock (${lowStockItems.length})`}</span>
                  </button>
                )}
                {onQuickAddProduct && (
                  <button
                    type="button"
                    onClick={() => setShowNewItem((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-[11px] font-bold hover:bg-emerald-50 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showNewItem ? "Band Karo" : isSimpleMode ? "Naya Item Likho" : "New Stock Item"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            {inventoryCategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setCatFilter("all")}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition ${
                    catFilter === "all"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  Sab ({data.inventory.length})
                </button>
                {inventoryCategories.map((cat) => {
                  const cnt = data.inventory.filter((i) => i.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatFilter(cat)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition ${
                        catFilter === cat
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                      }`}
                    >
                      {cat} ({cnt})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Existing Item Picker */}
            {data.inventory.length > 0 && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 sm:col-span-6">
                    <label className="block text-[10.5px] font-bold text-slate-700 mb-1">
                      {isSimpleMode ? "Maal / Item Chunein" : "Select Item"}
                    </label>
                    <ModernSelect
                      value={pickItemId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setPickItemId(id);
                        setPickRateAction("separate_batch");
                        const matched = data.inventory.find((i) => String(i.id) === id);
                        if (matched) {
                          setPickRate(String(matched.unitCost));
                          if (matched.currentStock <= matched.minThreshold) {
                            setPickQty(String(getSuggestedRestockQty(matched)));
                          }
                        }
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-emerald-300 bg-white font-semibold"
                    >
                      <option value="">-- Item chunein ({visibleInventory.length}) --</option>
                      {visibleInventory.map((item) => (
                        <option key={item.id} value={String(item.id)}>
                          {item.name} — {item.currentStock} {item.unit} (@₹{item.unitCost})
                          {item.currentStock <= 0
                            ? " 🔴 KHATAM"
                            : item.currentStock <= item.minThreshold
                              ? " 🟡 KAM"
                              : ""}
                        </option>
                      ))}
                    </ModernSelect>
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="block text-[10.5px] font-bold text-slate-700 mb-1">Kitna? (Qty)</label>
                    <input
                      type="number"
                      min="1"
                      value={pickQty}
                      onChange={(e) => setPickQty(e.target.value)}
                      className="w-full px-2.5 py-2.5 rounded-xl border border-emerald-300 bg-white font-extrabold"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <label className="block text-[10.5px] font-bold text-slate-700 mb-1">1 Ka Daam ₹</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Rate"
                      value={pickRate}
                      onChange={(e) => setPickRate(e.target.value)}
                      className="w-full px-2.5 py-2.5 rounded-xl border border-emerald-300 bg-white font-extrabold"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddExistingToCart}
                      className="w-full py-2.5 px-2 rounded-xl bg-emerald-600 text-white font-extrabold hover:bg-emerald-700 transition inline-flex items-center justify-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Jodo</span>
                    </button>
                  </div>
                </div>

                {/* SMART DIFFERENT-RATE CHOICE BANNER (e.g. White Paint @ ₹2000 then @ ₹2200) */}
                {pickedRateDiffers && pickedExistingItem && (
                  <div className="p-3 rounded-xl bg-amber-50 border-2 border-amber-300 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-amber-950 text-xs flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-amber-600" />
                        <span>
                          Daam Alag Hai! Pehle: ₹{pickedExistingItem.unitCost.toLocaleString("en-IN")} → Ab: ₹{(Number(pickRate) || 0).toLocaleString("en-IN")}
                        </span>
                      </span>
                      <span className="text-[10px] font-bold text-amber-800">
                        Purana stock: {pickedExistingItem.currentStock} {pickedExistingItem.unit} (₹{computeItemStockWorth(pickedExistingItem).toLocaleString("en-IN")})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPickRateAction("separate_batch")}
                        className={`p-2 rounded-xl border text-left transition ${
                          pickRateAction === "separate_batch"
                            ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                            : "bg-white text-slate-800 border-amber-200 hover:bg-amber-100/50"
                        }`}
                      >
                        <div className="font-extrabold text-[11px]">✓ Alag Rate Lot (Best)</div>
                        <div className={`text-[10px] mt-0.5 ${pickRateAction === "separate_batch" ? "text-emerald-100" : "text-slate-500"}`}>
                          Ek hi item mein dono rate alag dikhenge
                        </div>
                      </button>
                      {onQuickAddProduct && (
                        <button
                          type="button"
                          onClick={() => setPickRateAction("new_product")}
                          className={`p-2 rounded-xl border text-left transition ${
                            pickRateAction === "new_product"
                              ? "bg-blue-600 text-white border-blue-700 shadow-xs"
                              : "bg-white text-slate-800 border-amber-200 hover:bg-amber-100/50"
                          }`}
                        >
                          <div className="font-extrabold text-[11px]">+ Alag Product Card</div>
                          <div className={`text-[10px] mt-0.5 ${pickRateAction === "new_product" ? "text-blue-100" : "text-slate-500"}`}>
                            Naam: {pickedExistingItem.name} (₹{pickRate})
                          </div>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPickRateAction("update_rate")}
                        className={`p-2 rounded-xl border text-left transition ${
                          pickRateAction === "update_rate"
                            ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                            : "bg-white text-slate-800 border-amber-200 hover:bg-amber-100/50"
                        }`}
                      >
                        <div className="font-extrabold text-[11px]">Sirf Naya Rate Rakho</div>
                        <div className={`text-[10px] mt-0.5 ${pickRateAction === "update_rate" ? "text-slate-300" : "text-slate-500"}`}>
                          Purana hata kar ₹{pickRate} karo
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Inline Brand-New Item Form */}
            {showNewItem && onQuickAddProduct && (
              <div className="p-3 rounded-xl bg-white border border-emerald-300 space-y-2.5">
                <div className="text-[11px] font-extrabold text-emerald-950">
                  + Naya Item Stock List Mein Banao Aur Bill Mein Jodo
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Item Ka Naam (e.g. White Paint 20L)"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200 font-semibold"
                  />
                  <ModernSelect
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {allCategoryChoices.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </ModernSelect>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <ModernSelect
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {COMMON_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </ModernSelect>
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty (Kitna)"
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="1 Ka Daam ₹"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl border border-slate-200 font-bold"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Kam Alert"
                    value={newMin}
                    onChange={(e) => setNewMin(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={handleCreateAndAddNewItem}
                    className="col-span-2 sm:col-span-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition"
                  >
                    + Jodo
                  </button>
                </div>
              </div>
            )}

            {/* Purchase Cart with Live Lot Preview */}
            {cart.length > 0 && (
              <div className="rounded-xl border border-emerald-200 bg-white overflow-hidden">
                <div className="px-3 py-2 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between text-[11px] font-bold text-emerald-950">
                  <span>Is Bill Mein Maal ({cart.length} line{cart.length === 1 ? "" : "s"})</span>
                  <span className="text-emerald-700 tabular-nums">Total: ₹{cartTotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {cart.map((li, idx) => {
                    const invItem = data.inventory.find((i) => i.id === li.inventoryItemId);
                    const curStock = invItem?.currentStock ?? 0;
                    const existingBatches = invItem ? getActiveRateBatches(invItem) : [];
                    const isNewRateLot =
                      invItem && curStock > 0 && Math.abs(li.unitCost - invItem.unitCost) > 0.001 && li.rateAction === "separate_batch";
                    return (
                      <div key={`${li.inventoryItemId}-${li.unitCost}-${idx}`} className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-950 truncate">{li.name}</span>
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {li.category}
                            </span>
                            {isNewRateLot && (
                              <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                                Alag Rate Lot @ ₹{li.unitCost}
                              </span>
                            )}
                            {li.rateAction === "update_rate" && (
                              <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                                Rate Updated → ₹{li.unitCost}
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] font-semibold text-emerald-700 mt-0.5">
                            Stock: {curStock} → <b>{curStock + li.quantity} {li.unit}</b>
                            {isNewRateLot && existingBatches.length === 0 && (
                              <span className="text-slate-500 ml-1">
                                ({curStock} @ ₹{invItem!.unitCost} + {li.quantity} @ ₹{li.unitCost})
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev.map((c, ci) =>
                                  ci === idx ? { ...c, quantity: Math.max(1, c.quantity - 1) } : c
                                )
                              )
                            }
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={li.quantity}
                            onChange={(e) => {
                              const q = Math.max(1, Number(e.target.value) || 1);
                              setCart((prev) => prev.map((c, ci) => (ci === idx ? { ...c, quantity: q } : c)));
                            }}
                            className="w-12 text-center py-1 rounded-lg border border-slate-200 font-extrabold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) =>
                                prev.map((c, ci) => (ci === idx ? { ...c, quantity: c.quantity + 1 } : c))
                              )
                            }
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="font-extrabold text-slate-950 w-16 text-right tabular-nums">
                            ₹{Math.round(li.quantity * li.unitCost).toLocaleString("en-IN")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setCart((prev) => prev.filter((_, ci) => ci !== idx))}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Manual fallback */}
            {cart.length === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Ya haath se likho (e.g. 10 Bucket White Paint)"
                  value={manualSummary}
                  onChange={(e) => setManualSummary(e.target.value)}
                  className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Kul Bill ₹"
                  value={manualTotal}
                  onChange={(e) => setManualTotal(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-extrabold"
                />
              </div>
            )}
          </div>

          {/* STEP 3: SIMPLE COLOR-CODED DELIVERY & PAYMENT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">
                {isSimpleMode ? "Maal Aa Gaya? (Delivery)" : "Stock Delivery Status"}
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { key: "delivered", label: "🟢 Aa Gaya" },
                    { key: "in_transit", label: "🟡 Raaste Mein" },
                    { key: "ordered", label: "🔵 Order Diya" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDeliveryStatus(opt.key)}
                    className={`py-2.5 px-1 rounded-lg text-[10.5px] font-extrabold transition ${
                      deliveryStatus === opt.key
                        ? opt.key === "delivered"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-900 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white/80"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">
                {isSimpleMode ? "Paisa Diya? (Payment)" : "Supplier Payment Status"}
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { key: "paid", label: "🟢 Poora Diya" },
                    { key: "advance_paid", label: "🟡 Aadha Diya" },
                    { key: "pending", label: "🔴 Baki Hai" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPaymentStatus(opt.key)}
                    className={`py-2.5 px-1 rounded-lg text-[10.5px] font-extrabold transition ${
                      paymentStatus === opt.key
                        ? opt.key === "paid"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : opt.key === "advance_paid"
                            ? "bg-amber-500 text-white shadow-xs"
                            : "bg-rose-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white/80"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {paymentStatus === "advance_paid" && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <div>
                <label className="block text-[11px] font-bold text-amber-950 mb-1">
                  Abhi Kitna Diya? (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  max={effectiveTotal > 0 ? effectiveTotal : undefined}
                  placeholder="e.g. 5000"
                  value={paidNow}
                  onChange={(e) => setPaidNow(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-amber-300 bg-white font-extrabold text-slate-950"
                />
              </div>
              <div className="text-xs font-bold text-amber-950 sm:text-right">
                Baki Dena Hai:{" "}
                <span className="text-base text-rose-700 tabular-nums">
                  ₹{Math.max(0, effectiveTotal - (Number(paidNow) || 0)).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          )}

          {/* Live Plain-Language Impact Banner */}
          {cart.length > 0 && (
            <div
              className={`p-3 rounded-xl border text-[11.5px] font-semibold flex items-start gap-2 ${
                deliveryStatus === "delivered"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                  : "bg-amber-50 border-amber-200 text-amber-950"
              }`}
            >
              {deliveryStatus === "delivered" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <span>
                {deliveryStatus === "delivered"
                  ? `Save dabate hi yeh maal Stock mein apne aap jud jayega: ${cart.map((c) => `+${c.quantity} ${c.unit} ${c.name} (@₹${c.unitCost})`).join(", ")}.`
                  : `Abhi stock nahi badhega. Jab maal dukaan par aaye, tab "Aa Gaya → Stock Jodo" dabana.`}
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase block">Kul Kharid Bill</span>
              <span className="text-xl font-extrabold text-slate-950 tabular-nums">
                ₹{effectiveTotal.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50"
              >
                Band Karo
              </button>
              <button
                type="submit"
                className={`px-5 py-2.5 rounded-xl text-white font-extrabold shadow-sm transition ${
                  deliveryStatus === "delivered" && cart.length > 0
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-slate-950 hover:bg-slate-800"
                }`}
              >
                {deliveryStatus === "delivered" && cart.length > 0
                  ? "✓ Save & Stock Mein Jodo"
                  : "✓ Order Save Karo"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
