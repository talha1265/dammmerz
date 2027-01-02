"use client";

import React, { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { MockState } from "@/lib/data/mock-db";
import { ModernSelect } from "@/components/ui/select";

export interface BillCartLine {
  inventoryItemId: number;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface InlineBillProductPickerProps {
  inventory: MockState["inventory"];
  cart: BillCartLine[];
  setCart: React.Dispatch<React.SetStateAction<BillCartLine[]>>;
  selectedItemId: string;
  qtyInput: string;
  onSelectionPreview: (nextItemId: string, nextQtyStr: string, previewSummary?: string, previewTotal?: string) => void;
  onCartSynced: (summary: string, totalStr: string) => void;
  onQuickAddProduct?: (payload: {
    name: string;
    category?: string;
    unit: string;
    unitCost: number;
    currentStock: number;
    minThreshold?: number;
  }) => MockState["inventory"][0] | null;
  isSimpleMode?: boolean;
  accent?: "emerald" | "indigo" | "blue";
  rightHeaderSlot?: React.ReactNode;
  showToast: (msg: string) => void;
}

const ACCENT_CLASSES = {
  emerald: {
    box: "bg-emerald-50/60 border-emerald-200",
    title: "text-emerald-800",
    link: "text-emerald-700",
    border: "border-emerald-200",
    btn: "bg-emerald-600 hover:bg-emerald-700 text-white",
    itemBorder: "border-emerald-100",
    amountText: "text-emerald-700",
  },
  indigo: {
    box: "bg-indigo-50/60 border-indigo-200",
    title: "text-indigo-800",
    link: "text-indigo-700",
    border: "border-indigo-200",
    btn: "bg-indigo-600 hover:bg-indigo-700 text-white",
    itemBorder: "border-indigo-100",
    amountText: "text-indigo-700",
  },
  blue: {
    box: "bg-blue-50/60 border-blue-200",
    title: "text-blue-800",
    link: "text-blue-700",
    border: "border-blue-200",
    btn: "bg-blue-600 hover:bg-blue-700 text-white",
    itemBorder: "border-blue-100",
    amountText: "text-blue-700",
  },
} as const;

export const InlineBillProductPicker: React.FC<InlineBillProductPickerProps> = ({
  inventory,
  cart,
  setCart,
  selectedItemId,
  qtyInput,
  onSelectionPreview,
  onCartSynced,
  onQuickAddProduct,
  isSimpleMode = false,
  accent = "emerald",
  rightHeaderSlot,
  showToast,
}) => {
  const [quickOpen, setQuickOpen] = useState(inventory.length === 0);
  const [prodName, setProdName] = useState("");
  const [prodUnit, setProdUnit] = useState("Pcs");
  const [prodRate, setProdRate] = useState("");
  const [prodStock, setProdStock] = useState("1");
  const [prodBillQty, setProdBillQty] = useState("1");

  const theme = ACCENT_CLASSES[accent];

  const syncCart = (nextCart: BillCartLine[]) => {
    const summary = nextCart.map((c) => `${c.quantity} ${c.unit} ${c.name}`).join(" + ");
    const totalStr = nextCart.length
      ? String(Math.round(nextCart.reduce((s, c) => s + c.quantity * c.unitPrice, 0)))
      : "";
    onCartSynced(summary, totalStr);
  };

  const addBillLineToCart = (line: BillCartLine) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.inventoryItemId === line.inventoryItemId);
      const nextCart = existing
        ? prev.map((c) =>
            c.inventoryItemId === line.inventoryItemId
              ? { ...c, quantity: c.quantity + line.quantity }
              : c
          )
        : [...prev, line];
      syncCart(nextCart);
      return nextCart;
    });
  };

  const addItemToCart = (item: MockState["inventory"][0], qtyToAdd: number) => {
    const q = Math.max(1, qtyToAdd || 1);
    addBillLineToCart({
      inventoryItemId: item.id,
      name: item.name,
      quantity: q,
      unit: item.unit,
      unitPrice: item.unitCost,
    });
  };

  const updateCartItemQty = (itemId: number, delta: number) => {
    setCart((prev) => {
      const nextCart = prev
        .map((c) => (c.inventoryItemId === itemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0);
      syncCart(nextCart);
      return nextCart;
    });
  };

  return (
    <div className={`p-3 rounded-xl border space-y-2.5 ${theme.box}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`text-[10px] font-bold uppercase tracking-wider ${theme.title}`}>
          {isSimpleMode
            ? "Pick or Add Products (Samaan Chunein ya Naya Jodein)"
            : "Pick Products from Listing (Auto-calculates & deducts)"}
        </span>
        <div className="flex items-center gap-2.5">
          {onQuickAddProduct && (
            <button
              type="button"
              onClick={() => setQuickOpen((v) => !v)}
              className={
                quickOpen
                  ? "px-2.5 py-1 rounded-xl border border-slate-300 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition"
                  : `px-3 py-1.5 rounded-xl text-[11px] font-extrabold shadow-xs ring-2 ring-white active:scale-95 transition ${theme.btn}`
              }
            >
              {quickOpen
                ? "Close New Product"
                : isSimpleMode
                  ? "+ Add New Product (Naya Product)"
                  : "+ Add New Product"}
            </button>
          )}
          {rightHeaderSlot}
        </div>
      </div>

      {/* Product Dropdown Selector + Add New Product option inside dropdown */}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-12 sm:col-span-7">
          <ModernSelect
            value={selectedItemId}
            placeholder={isSimpleMode ? "Select Product (Samaan Chunein)" : "Pick Product from Catalog"}
            searchPlaceholder="Search product name..."
            onChange={(e) => {
              const val = e.target.value;
              if (val === "__add_new__") {
                setQuickOpen(true);
                onSelectionPreview("", qtyInput);
                return;
              }
              const picked = inventory.find((i) => String(i.id) === val);
              const q = Math.max(1, Number(qtyInput) || 1);
              onSelectionPreview(
                val,
                picked ? String(q) : "",
                cart.length === 0 && picked ? `${q} ${picked.unit} ${picked.name}` : undefined,
                cart.length === 0 && picked ? String(Math.round(q * picked.unitCost)) : undefined
              );
            }}
            className={`w-full px-3 py-2.5 sm:py-2 rounded-xl border bg-white text-xs font-semibold focus:outline-none ${theme.border}`}
          >
            <option value="">
              -- {isSimpleMode ? "Select Product (Samaan Chunein)" : "Pick Product from Catalog"} --
            </option>
            {onQuickAddProduct && (
              <option value="__add_new__">
                + {isSimpleMode ? "Add New Product Right Now (Naya Jodein)..." : "Add New Product Right Now..."}
              </option>
            )}
            {inventory.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.name} ({item.currentStock} {item.unit} • ₹{item.unitCost})
              </option>
            ))}
          </ModernSelect>
        </div>
        <input
          type="number"
          min="1"
          placeholder="Qty"
          value={qtyInput}
          onChange={(e) => {
            const qStr = e.target.value;
            const q = Number(qStr) || 0;
            const picked = inventory.find((i) => String(i.id) === selectedItemId);
            onSelectionPreview(
              selectedItemId,
              qStr,
              cart.length === 0 && picked && q > 0 ? `${q} ${picked.unit} ${picked.name}` : undefined,
              cart.length === 0 && picked && q > 0 ? String(Math.round(q * picked.unitCost)) : undefined
            );
          }}
          className={`col-span-5 sm:col-span-2 px-3 py-2.5 sm:py-2 rounded-xl border bg-white text-xs font-bold focus:outline-none ${theme.border}`}
        />
        <button
          type="button"
          onClick={() => {
            const picked = inventory.find((i) => String(i.id) === selectedItemId);
            if (!picked) {
              showToast("Select a product from the dropdown or click '+ Add New Product'.");
              return;
            }
            addItemToCart(picked, Math.max(1, Number(qtyInput) || 1));
          }}
          className={`col-span-7 sm:col-span-3 px-3 py-2.5 sm:py-2 rounded-xl font-bold flex items-center justify-center gap-1 ${theme.btn}`}
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      {/* Inline Quick Add New Product Card */}
      {quickOpen && onQuickAddProduct && (
        <div className={`p-3 rounded-xl bg-white border space-y-2 ${theme.border}`}>
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
            <span>
              {isSimpleMode
                ? "Add New Product to Stock & This Bill (Naya Samaan)"
                : "Create New Product & Add to Bill"}
            </span>
            <span className="text-[10px] text-slate-400 font-normal">Saved to catalog immediately</span>
          </div>
          <div className="grid grid-cols-12 gap-1.5 items-end">
            <div className="col-span-12 sm:col-span-5">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                {isSimpleMode ? "Product Name *" : "Item Name *"}
              </label>
              <input
                type="text"
                placeholder="e.g. Asian Paints 10L"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Unit</label>
              <input
                type="text"
                placeholder="Pcs"
                value={prodUnit}
                onChange={(e) => setProdUnit(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Rate ₹ *</label>
              <input
                type="number"
                min="0"
                placeholder="500"
                value={prodRate}
                onChange={(e) => setProdRate(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
              />
            </div>
            <div className="col-span-4 sm:col-span-3">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                {isSimpleMode ? "Stock Qty (Default 1)" : "Stock Qty (1 = Bill Only)"}
              </label>
              <input
                type="number"
                min="1"
                placeholder="1"
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold"
              />
            </div>
          </div>
          <p
            className={`text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border ${
              (Number(prodStock) || 1) <= 1
                ? "bg-amber-50/80 border-amber-200 text-amber-900"
                : "bg-emerald-50/80 border-emerald-200 text-emerald-800"
            }`}
          >
            {(Number(prodStock) || 1) <= 1
              ? "Stock Qty = 1: Added ONLY to this bill (not saved to Product & Stock). Increase above 1 to add it to Stock."
              : `Stock Qty = ${Math.max(1, Number(prodStock) || 1)}: Product will also be saved in Product & Stock!`}
          </p>
          <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="text-slate-600 font-semibold">
                {isSimpleMode ? "Qty on this bill:" : "Bill Qty:"}
              </span>
              <input
                type="number"
                min="1"
                value={prodBillQty}
                onChange={(e) => setProdBillQty(e.target.value)}
                className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold text-center"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const cleanName = prodName.trim();
                if (!cleanName) {
                  showToast("Enter new product name first.");
                  return;
                }
                const billQty = Math.max(1, Number(prodBillQty) || 1);
                const requestedStock = Math.max(1, Number(prodStock) || 1);
                const unitStr = prodUnit.trim() || "Pcs";
                const rateNum = Math.max(0, Number(prodRate) || 0);

                if (requestedStock <= 1) {
                  addBillLineToCart({
                    inventoryItemId: -Date.now(),
                    name: cleanName,
                    quantity: billQty,
                    unit: unitStr,
                    unitPrice: rateNum,
                  });
                  showToast(`"${cleanName}" added to this bill only (not added to Product & Stock).`);
                } else {
                  const finalStock = Math.max(billQty, requestedStock);
                  const created = onQuickAddProduct({
                    name: cleanName,
                    category: "General Store",
                    unit: unitStr,
                    unitCost: rateNum,
                    currentStock: finalStock,
                  });
                  if (!created) return;
                  addItemToCart(created, billQty);
                }

                setProdName("");
                setProdRate("");
                setProdStock("1");
                setProdBillQty("1");
                setQuickOpen(false);
              }}
              className={`px-3.5 py-2 rounded-xl font-extrabold text-[11px] shadow-xs active:scale-95 transition ${theme.btn}`}
            >
              {(Number(prodStock) || 1) <= 1
                ? "+ Add to This Bill Only"
                : "+ Save to Stock & Add to Bill"}
            </button>
          </div>
        </div>
      )}

      {/* Multi-Item Bill Cart with +/- Qty Steppers */}
      {cart.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {cart.map((c) => (
            <div
              key={c.inventoryItemId}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white border text-[11px] gap-2 ${theme.itemBorder}`}
            >
              <span className="font-semibold text-slate-800 truncate flex-1">
                {c.name} <span className="text-slate-400">(₹{c.unitPrice}/{c.unit})</span>
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => updateCartItemQty(c.inventoryItemId, -1)}
                    className="p-1 hover:bg-slate-200 text-slate-600 rounded-l-md"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="px-2 font-bold text-slate-900">
                    {c.quantity} {c.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartItemQty(c.inventoryItemId, 1)}
                    className="p-1 hover:bg-slate-200 text-slate-600 rounded-r-md"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <span className={`font-bold min-w-[54px] text-right ${theme.amountText}`}>
                  ₹{Math.round(c.quantity * c.unitPrice).toLocaleString("en-IN")}
                </span>
                <button
                  type="button"
                  onClick={() => updateCartItemQty(c.inventoryItemId, -c.quantity)}
                  className="text-slate-400 hover:text-red-600 p-0.5"
                  aria-label="Remove item"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
