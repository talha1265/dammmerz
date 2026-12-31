import { computeStockStatus } from "@/lib/crm/approvals";
import type { MockState, PurchaseLineItem, StockRateBatch } from "@/lib/data/mock-db";

export interface StockMovementLogEntry {
  id: number;
  itemId: number;
  itemName: string;
  unit: string;
  delta: number;
  prevQty: number;
  nextQty: number;
  time: string;
}

/** Generate sequential PO number for the current month (e.g. PO-202612-001). */
export function getNextPoNumber(purchases: MockState["purchases"] = []): string {
  const ym = new Date().toISOString().slice(0, 7).replace("-", "");
  let maxSeq = 0;
  for (const p of purchases) {
    const m = String(p.poNumber || "").match(new RegExp(`PO-${ym}-(\\d+)`, "i"));
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]) || 0);
  }
  const next = Math.max(maxSeq, purchases.length) + 1;
  return `PO-${ym}-${String(next).padStart(3, "0")}`;
}

/** Returns exact total valuation of an item using its separate rate batches when present. */
export function computeItemStockWorth(item: MockState["inventory"][number]): number {
  const batches = (item.rateBatches || []).filter((b) => b.quantity > 0);
  if (batches.length > 0) {
    const batchSum = batches.reduce((acc, b) => acc + b.quantity * b.unitCost, 0);
    const batchQty = batches.reduce((acc, b) => acc + b.quantity, 0);
    const unbatchedQty = Math.max(0, item.currentStock - batchQty);
    return Math.round(batchSum + unbatchedQty * item.unitCost);
  }
  return Math.round(Math.max(0, item.currentStock) * Math.max(0, item.unitCost));
}

/** Sort oldest batches first, always placing legacy "Purana Stock" before dated ISO lots. */
function sortBatchesOldestFirst(a: StockRateBatch, b: StockRateBatch): number {
  const aLegacy = a.date === "Purana Stock" || !/^\d{4}-\d{2}-\d{2}$/.test(a.date || "");
  const bLegacy = b.date === "Purana Stock" || !/^\d{4}-\d{2}-\d{2}$/.test(b.date || "");
  if (aLegacy !== bLegacy) return aLegacy ? -1 : 1;
  return (a.date || "").localeCompare(b.date || "") || a.id - b.id;
}

/** Returns active non-zero rate batches ordered oldest-first for clear display. */
export function getActiveRateBatches(item: MockState["inventory"][number]): StockRateBatch[] {
  const batches = (item.rateBatches || []).filter((b) => b.quantity > 0);
  if (batches.length === 0) return [];
  const sorted = [...batches].sort(sortBatchesOldestFirst);
  const totalInBatches = sorted.reduce((acc, b) => acc + b.quantity, 0);
  if (item.currentStock > totalInBatches) {
    sorted.unshift({
      id: item.id,
      date: "Purana Stock",
      quantity: item.currentStock - totalInBatches,
      unitCost: item.unitCost,
    });
  }
  return sorted;
}

/**
 * Deducts sold/used stock quantity using FIFO (oldest price batch first)
 * so earlier cheaper lots clear cleanly before newer higher-price lots.
 */
export function deductStockWithBatches(
  item: MockState["inventory"][number],
  qtyOut: number
): MockState["inventory"][number] {
  const remove = Math.max(0, Number(qtyOut) || 0);
  if (remove <= 0) return item;
  const nextQty = Math.max(0, item.currentStock - remove);
  const active = (item.rateBatches || [])
    .filter((b) => b.quantity > 0)
    .sort(sortBatchesOldestFirst);

  if (active.length === 0) {
    return {
      ...item,
      currentStock: nextQty,
      status: computeStockStatus(nextQty, item.minThreshold),
    };
  }

  let remaining = remove;
  const nextBatches: StockRateBatch[] = [];
  for (const b of active) {
    if (remaining <= 0) {
      nextBatches.push(b);
      continue;
    }
    if (b.quantity <= remaining) {
      remaining -= b.quantity;
    } else {
      nextBatches.push({ ...b, quantity: b.quantity - remaining });
      remaining = 0;
    }
  }

  return {
    ...item,
    currentStock: nextQty,
    rateBatches: nextBatches,
    ...(nextBatches.length > 0 ? { unitCost: nextBatches[nextBatches.length - 1].unitCost } : {}),
    status: computeStockStatus(nextQty, item.minThreshold),
  };
}

/**
 * Adjusts stock by a signed delta while keeping rateBatches synchronized
 * (FIFO deduction on negative delta, latest/matching batch increment on positive delta).
 */
export function adjustStockWithBatches(
  item: MockState["inventory"][number],
  delta: number,
  todayIso: string
): MockState["inventory"][number] {
  if (!delta) return item;
  if (delta < 0) return deductStockWithBatches(item, Math.abs(delta));

  const nextQty = Math.max(0, item.currentStock + delta);
  const existingBatches = (item.rateBatches || []).filter((b) => b.quantity > 0);
  if (existingBatches.length === 0) {
    return {
      ...item,
      currentStock: nextQty,
      lastRestocked: todayIso,
      status: computeStockStatus(nextQty, item.minThreshold),
    };
  }

  const nextBatches = existingBatches.map((b) => ({ ...b }));
  const matchIdx = nextBatches.findIndex((b) => Math.abs(b.unitCost - item.unitCost) < 0.001);
  if (matchIdx >= 0) {
    nextBatches[matchIdx] = {
      ...nextBatches[matchIdx],
      quantity: nextBatches[matchIdx].quantity + delta,
    };
  } else {
    nextBatches.push({
      id: Date.now(),
      date: todayIso,
      quantity: delta,
      unitCost: item.unitCost,
    });
  }

  return {
    ...item,
    currentStock: nextQty,
    lastRestocked: todayIso,
    rateBatches: nextBatches,
    status: computeStockStatus(nextQty, item.minThreshold),
  };
}

/** Returns a single category name when all items share one, else "Mixed". */
export function derivePurchaseCategory(
  lineItems: PurchaseLineItem[] = [],
  fallbackCategory?: string
): string {
  const cats = Array.from(
    new Set(lineItems.map((li) => (li.category || "").trim()).filter(Boolean))
  );
  if (cats.length === 1) return cats[0];
  if (cats.length > 1) return "Mixed";
  return (fallbackCategory || "").trim() || "General Store";
}

/** Extracts normalized effective line items for both new multi-item POs and legacy single-item POs. */
export function getEffectivePurchaseLines(
  po: MockState["purchases"][number],
  inventory: MockState["inventory"] = []
): PurchaseLineItem[] {
  if (po.lineItems && po.lineItems.length > 0) {
    return po.lineItems.filter((li) => li.inventoryItemId > 0 && li.quantity > 0);
  }
  if (po.restockItemId && (po.restockQuantity || 0) > 0) {
    const matched = inventory.find((i) => i.id === po.restockItemId);
    return [
      {
        inventoryItemId: po.restockItemId,
        name: matched?.name || po.itemsSummary || "Stock Item",
        category: matched?.category || po.category || "General Store",
        quantity: po.restockQuantity || 0,
        unit: matched?.unit || "Units",
        unitCost: matched?.unitCost || (po.restockQuantity ? Math.round(po.totalAmount / po.restockQuantity) : 0),
      },
    ];
  }
  return [];
}

/**
 * Adds all purchased line items into inventory stock, preserving separate rate batches
 * when buying the same item at a different price (e.g. White Paint @ ₹2,000 + White Paint @ ₹2,200).
 */
export function applyPurchaseRestock(
  inventory: MockState["inventory"],
  lineItems: PurchaseLineItem[],
  opts?: {
    updateUnitCost?: boolean;
    timeLabel?: string;
    purchaseDate?: string;
    poNumber?: string;
    vendorName?: string;
  }
): {
  nextInventory: MockState["inventory"];
  movementLogs: StockMovementLogEntry[];
  totalUnitsAdded: number;
} {
  const grouped = new Map<number, PurchaseLineItem[]>();
  for (const li of lineItems) {
    const qty = Math.max(0, Number(li.quantity) || 0);
    if (li.inventoryItemId > 0 && qty > 0) {
      const list = grouped.get(li.inventoryItemId) || [];
      list.push({ ...li, quantity: qty });
      grouped.set(li.inventoryItemId, list);
    }
  }

  if (grouped.size === 0) {
    return { nextInventory: inventory, movementLogs: [], totalUnitsAdded: 0 };
  }

  const timeLabel =
    opts?.timeLabel ||
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const purchaseDate = opts?.purchaseDate || new Date().toISOString().split("T")[0];
  const movementLogs: StockMovementLogEntry[] = [];
  let totalUnitsAdded = 0;

  const nextInventory = inventory.map((item) => {
    const incomingLines = grouped.get(item.id);
    if (!incomingLines || incomingLines.length === 0) return item;

    const prevQty = item.currentStock;
    let nextQty = prevQty;
    let nextUnitCost = item.unitCost;
    let batches: StockRateBatch[] = (item.rateBatches || [])
      .filter((b) => b.quantity > 0)
      .map((b) => ({ ...b }));

    for (let idx = 0; idx < incomingLines.length; idx++) {
      const li = incomingLines[idx];
      const addQty = li.quantity;
      const incomingRate = li.unitCost > 0 ? li.unitCost : nextUnitCost;
      const rateChanged = prevQty > 0 && Math.abs(incomingRate - nextUnitCost) > 0.001;
      const keepSeparateBatch =
        li.rateAction === "separate_batch" ||
        (li.rateAction !== "update_rate" && rateChanged && !opts?.updateUnitCost);

      if (keepSeparateBatch) {
        // Seed legacy unbatched stock as its own prior lot so old rate stays visible & exact!
        if (batches.length === 0 && nextQty > 0) {
          batches.push({
            id: item.id * 10 + 1,
            date: "Purana Stock",
            quantity: nextQty,
            unitCost: nextUnitCost,
          });
        }
        const sameRateExisting = batches.find(
          (b) => Math.abs(b.unitCost - incomingRate) < 0.001 && b.date === purchaseDate && b.poNumber === opts?.poNumber
        );
        if (sameRateExisting) {
          sameRateExisting.quantity += addQty;
        } else {
          batches.push({
            id: Date.now() + idx + Math.floor(Math.random() * 1000),
            date: purchaseDate,
            quantity: addQty,
            unitCost: incomingRate,
            ...(opts?.poNumber ? { poNumber: opts.poNumber } : {}),
            ...(opts?.vendorName ? { vendorName: opts.vendorName } : {}),
          });
        }
        nextUnitCost = incomingRate;
      } else if (li.rateAction === "update_rate" || (opts?.updateUnitCost && rateChanged)) {
        nextUnitCost = incomingRate;
        batches = [
          {
            id: Date.now() + idx,
            date: purchaseDate,
            quantity: nextQty + addQty,
            unitCost: incomingRate,
            ...(opts?.poNumber ? { poNumber: opts.poNumber } : {}),
            ...(opts?.vendorName ? { vendorName: opts.vendorName } : {}),
          },
        ];
      } else if (batches.length > 0) {
        const sameRate = batches.find((b) => Math.abs(b.unitCost - incomingRate) < 0.001);
        if (sameRate) {
          sameRate.quantity += addQty;
        } else {
          batches.push({
            id: Date.now() + idx + Math.floor(Math.random() * 1000),
            date: purchaseDate,
            quantity: addQty,
            unitCost: incomingRate,
            ...(opts?.poNumber ? { poNumber: opts.poNumber } : {}),
            ...(opts?.vendorName ? { vendorName: opts.vendorName } : {}),
          });
        }
        if (li.unitCost > 0) nextUnitCost = incomingRate;
      } else if (li.unitCost > 0 && prevQty === 0) {
        // First purchase into an empty (0 stock) item sets its initial rate cleanly
        nextUnitCost = incomingRate;
        batches = [
          {
            id: Date.now() + idx + Math.floor(Math.random() * 1000),
            date: purchaseDate,
            quantity: addQty,
            unitCost: incomingRate,
            ...(opts?.poNumber ? { poNumber: opts.poNumber } : {}),
            ...(opts?.vendorName ? { vendorName: opts.vendorName } : {}),
          },
        ];
      } else if (li.unitCost > 0 && opts?.updateUnitCost) {
        nextUnitCost = incomingRate;
      }

      nextQty += addQty;
      totalUnitsAdded += addQty;
    }

    movementLogs.push({
      id: Date.now() + movementLogs.length + Math.floor(Math.random() * 100),
      itemId: item.id,
      itemName: item.name,
      unit: item.unit,
      delta: nextQty - prevQty,
      prevQty,
      nextQty,
      time: timeLabel,
    });

    // Collapse redundant single batch if there's only 1 rate and it matches unitCost & total qty
    const finalBatches =
      batches.length > 0 ? batches.filter((b) => b.quantity > 0) : undefined;

    return {
      ...item,
      currentStock: nextQty,
      unitCost: nextUnitCost,
      lastRestocked: purchaseDate,
      ...(finalBatches && finalBatches.length > 0 ? { rateBatches: finalBatches } : {}),
      status: computeStockStatus(nextQty, item.minThreshold),
    };
  });

  return { nextInventory, movementLogs, totalUnitsAdded };
}

/**
 * Reverses previously added stock quantities when a delivered/restocked purchase is deleted.
 */
export function reversePurchaseRestock(
  inventory: MockState["inventory"],
  po: MockState["purchases"][number]
): MockState["inventory"] {
  if (!po.restocked) return inventory;
  const lines = getEffectivePurchaseLines(po, inventory);
  if (lines.length === 0) return inventory;
  const subtractMap = new Map<number, number>();
  for (const li of lines) {
    subtractMap.set(li.inventoryItemId, (subtractMap.get(li.inventoryItemId) || 0) + li.quantity);
  }
  return inventory.map((item) => {
    const subQty = subtractMap.get(item.id);
    if (!subQty) return item;
    const nextQty = Math.max(0, item.currentStock - subQty);
    let nextBatches = item.rateBatches ? [...item.rateBatches] : undefined;
    if (nextBatches && nextBatches.length > 0) {
      let rem = subQty;
      // Remove matching PO batch first, then newest batches
      nextBatches = nextBatches
        .map((b) => {
          if (rem <= 0) return b;
          if (po.poNumber && b.poNumber === po.poNumber) {
            const take = Math.min(rem, b.quantity);
            rem -= take;
            return { ...b, quantity: b.quantity - take };
          }
          return b;
        })
        .filter((b) => b.quantity > 0);
      if (rem > 0) {
        for (let i = nextBatches.length - 1; i >= 0 && rem > 0; i--) {
          const take = Math.min(rem, nextBatches[i].quantity);
          nextBatches[i] = { ...nextBatches[i], quantity: nextBatches[i].quantity - take };
          rem -= take;
        }
        nextBatches = nextBatches.filter((b) => b.quantity > 0);
      }
    }
    return {
      ...item,
      currentStock: nextQty,
      ...(nextBatches ? { rateBatches: nextBatches } : {}),
      status: computeStockStatus(nextQty, item.minThreshold),
    };
  });
}

/** Map of pending incoming stock qty (ordered / in_transit) per inventoryItemId. */
export function getIncomingStockByItem(
  purchases: MockState["purchases"] = [],
  inventory: MockState["inventory"] = []
): Map<number, number> {
  const incoming = new Map<number, number>();
  for (const po of purchases) {
    if (po.deliveryStatus === "delivered" || po.restocked) continue;
    const lines = getEffectivePurchaseLines(po, inventory);
    for (const li of lines) {
      incoming.set(li.inventoryItemId, (incoming.get(li.inventoryItemId) || 0) + li.quantity);
    }
  }
  return incoming;
}

/** Map of pending incoming stock qty grouped by stock category. */
export function getIncomingStockByCategory(
  purchases: MockState["purchases"] = [],
  inventory: MockState["inventory"] = []
): Map<string, number> {
  const byCat = new Map<string, number>();
  for (const po of purchases) {
    if (po.deliveryStatus === "delivered" || po.restocked) continue;
    const lines = getEffectivePurchaseLines(po, inventory);
    for (const li of lines) {
      const cat = (li.category || "General Store").trim();
      byCat.set(cat, (byCat.get(cat) || 0) + li.quantity);
    }
  }
  return byCat;
}

/** Build category-level purchase spend breakdown for the Purchases screen. */
export function getPurchaseCategoryStats(
  purchases: MockState["purchases"] = [],
  inventory: MockState["inventory"] = []
): Array<{ category: string; spend: number; poCount: number; units: number }> {
  const map = new Map<string, { spend: number; poCount: number; units: number }>();
  for (const po of purchases) {
    const lines = getEffectivePurchaseLines(po, inventory);
    if (lines.length > 0) {
      const seenCats = new Set<string>();
      for (const li of lines) {
        const cat = (li.category || po.category || "General Store").trim();
        const ex = map.get(cat) || { spend: 0, poCount: 0, units: 0 };
        ex.spend += Math.round(li.quantity * li.unitCost);
        ex.units += li.quantity;
        if (!seenCats.has(cat)) {
          ex.poCount += 1;
          seenCats.add(cat);
        }
        map.set(cat, ex);
      }
    } else {
      const cat = (po.category || "General Store").trim();
      const ex = map.get(cat) || { spend: 0, poCount: 0, units: 0 };
      ex.spend += po.totalAmount;
      ex.poCount += 1;
      map.set(cat, ex);
    }
  }
  return Array.from(map.entries())
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => b.spend - a.spend);
}

/** Suggest a sensible restock quantity for low/out-of-stock items. */
export function getSuggestedRestockQty(item: MockState["inventory"][number]): number {
  const target = Math.max(10, (item.minThreshold || 5) * 2);
  return Math.max(5, target - item.currentStock);
}

/** Read a short Hindi/Hinglish business summary aloud using browser SpeechSynthesis (zero API cost). */
export function speakSimpleSummary(text: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /hi-IN/i.test(v.lang)) ||
      voices.find((v) => /en-IN/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    utter.lang = preferred?.lang || "hi-IN";
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
