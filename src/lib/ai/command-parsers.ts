import {
  extractDateFromText,
  STOCK_CATEGORIES,
} from "@/lib/data/mock-db";

export type KnownInventoryItem = {
  id?: number;
  name: string;
  unit?: string;
  unitCost?: number;
  category?: string;
};

export type KnownStaffMember = {
  id: number;
  name: string;
};

export interface ParsedBillLineItem {
  inventoryItemId: number;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
}

export interface ParsedPurchaseLineItem {
  inventoryItemId: number;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  unitCost: number;
}

export interface GstBreakdownResult {
  baseAmount: number;
  taxGst: number;
  cgst: number;
  sgst: number;
  totalAmount: number;
  gstRatePct: number;
}

export interface ParsedHistoricalBill {
  clientName: string;
  clientBusinessName: string;
  clientPhone: string;
  clientAddress: string;
  clientGstin: string;
  billDate: string;
  dueDate: string;
  itemsSummary: string;
  lineItems: ParsedBillLineItem[];
  gstRatePct: number;
  amount: number;
  taxGst: number;
  cgst: number;
  sgst: number;
  totalAmount: number;
  paymentStatus: "paid" | "partial" | "unpaid";
  paidAmount: number;
  paymentMode: "CASH" | "UPI" | "CARD";
}

export interface ParsedPurchaseOrder {
  vendorName: string;
  vendorGstin: string;
  purchaseDate: string;
  category: string;
  itemsSummary: string;
  lineItems: ParsedPurchaseLineItem[];
  item: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: "paid" | "pending" | "advance_paid";
  paymentMode: "UPI" | "CASH" | "BANK";
  deliveryStatus: "ordered" | "in_transit" | "delivered";
}

export interface ParsedCreateEmployee {
  name: string;
  trade: string;
  roleType: "monthly_staff" | "daily_labor" | "contractor_team";
  phone: string;
  salaryType: "daily_wage" | "monthly" | "theka";
  dailyWage: number;
  monthlySalary: number;
  thekaTitle: string;
  thekaAmount: number;
  joiningDate: string;
}

const KNOWN_UNITS_RE =
  "bags?|pcs|pieces?|units?|boxes?|tins?|buckets?|liters?|litres?|ltr|kg|kgs|tons?|mt|bundles?|rolls?|sheets?|bottles?|packets?|sets?|pairs?|nos|ft|sqft|rmt|cum|cft";

const FIELD_STOP_LOOKAHEAD =
  "(?=\\s*(?:\\n|;|\\b(?:name|party|client|customer|buyer|firm|business|company|shop|dukaan|address|addr|pata|location|phone|mobile|mob|contact|gst(?:in)?|gst\\s*no|bill\\s*date|invoice\\s*date|due\\s*date|purchase\\s*date|date|items?|samaan|qty|quantity|rate|price|amount|total|subtotal|base|taxable|paid|jama|received|advance|credit|udhar|baki|due|mode|payment|vendor|supplier|category|role|trade|salary|wage|theka)\\s*[:=-]))";

const STRUCTURED_LABEL_TEST =
  /^\s*(?:name|party|client|customer|buyer|firm|business|company|shop|dukaan|address|addr|pata|phone|mobile|mob|gst|gstin|bill\s*date|invoice\s*date|due\s*date|purchase\s*date|date|items?|amount|total|paid|jama|vendor|supplier|category|role|trade|salary|wage|theka)\s*[:=-]/im;

/**
 * Splits multi-clause chat inputs into sequential commands while keeping
 * multi-line historical bills, purchases, or structured records intact as one request.
 */
export function splitChatCommands(userText: string): string[] {
  const trimmed = userText.trim();
  if (!trimmed) return [];

  const hasStructuredLabels = STRUCTURED_LABEL_TEST.test(trimmed);
  const looksLikeBillOrPurchaseBlock =
    /\b(?:bill|invoice|historical|bikri|purchase|kharid|gst(?:in)?|add\s+(?:new\s+)?(?:employee|staff|worker)|naya\s+(?:staff|worker))\b/i.test(
      trimmed
    ) &&
    (hasStructuredLabels ||
      /(?:\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}\b|address|pata|\b[6-9]\d{9}\b)/i.test(trimmed));

  if (hasStructuredLabels || looksLikeBillOrPurchaseBlock) {
    return [trimmed];
  }

  const byLinesOrSemi = trimmed
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const clauses: string[] = [];
  for (const chunk of byLinesOrSemi) {
    const parts = chunk
      .split(
        /\s+(?:and|&|aur)\s+(?=(?:mark|add|create|make|generate|receive|received|inward|outward|issue|issued|used|deduct|sold|sale|bill|invoice|purchase|bought|kharid|expense|spent|pay|paid|salary|advance|kharch|kharchi|present|absent|half|set|update|log|hire)\b)/i
      )
      .map((s) => s.trim())
      .filter(Boolean);
    clauses.push(...(parts.length > 0 ? parts : [chunk]));
  }
  return clauses.length > 0 ? clauses : [trimmed];
}

/** Extracts an explicit GST slab percentage (0, 5, 12, 18, 28) if mentioned in natural text. */
export function extractGstRatePct(text: string): number | undefined {
  if (
    /\b0\s*%\s*(?:gst|tax)?\b/i.test(text) ||
    /\b(?:no|without|bina|zero|nil|non[-\s]?)\s*gst\b/i.test(text) ||
    /\bgst\s*[:=@-]?\s*0\s*%?(?:\b|$)/i.test(text) ||
    /\bnon[-\s]?taxable\b/i.test(text)
  ) {
    return 0;
  }

  const pctMatch =
    text.match(/\b(5|12|18|28)\s*%\s*(?:gst|tax|cgst|sgst)?\b/i) ||
    text.match(/\bgst\s*(?:slab|rate|@|of)?\s*[:=@-]?\s*(5|12|18|28)\s*%?\b/i);
  if (pctMatch) {
    return Number(pctMatch[1]);
  }

  if (/\b(?:with\s+gst|plus\s+gst|\+\s*gst|tax\s+invoice|gst\s+bill|with\s+tax)\b/i.test(text)) {
    return 18;
  }

  return undefined;
}

/** Single-source calculation for exclusive or inclusive GST breakdown with exact CGST + SGST split. */
export function computeGstBreakdown(params: {
  baseAmount?: number;
  totalAmount?: number;
  gstRatePct: number;
  inclusive?: boolean;
}): GstBreakdownResult {
  const rate = Number.isFinite(params.gstRatePct) ? Math.max(0, params.gstRatePct) : 0;

  if (rate === 0) {
    const val = Math.max(0, Math.round(params.totalAmount ?? params.baseAmount ?? 0));
    return {
      baseAmount: val,
      taxGst: 0,
      cgst: 0,
      sgst: 0,
      totalAmount: val,
      gstRatePct: 0,
    };
  }

  if (params.inclusive || (params.totalAmount !== undefined && params.baseAmount === undefined)) {
    const total = Math.max(0, Math.round(params.totalAmount ?? params.baseAmount ?? 0));
    const taxGst = Math.round(total * (rate / (100 + rate)));
    const baseAmount = Math.max(0, total - taxGst);
    const cgst = Math.round(taxGst / 2);
    const sgst = Math.max(0, taxGst - cgst);
    return {
      baseAmount,
      taxGst,
      cgst,
      sgst,
      totalAmount: total,
      gstRatePct: rate,
    };
  }

  const base = Math.max(0, Math.round(params.baseAmount ?? 0));
  const taxGst = Math.round((base * rate) / 100);
  const cgst = Math.round(taxGst / 2);
  const sgst = Math.max(0, taxGst - cgst);
  return {
    baseAmount: base,
    taxGst,
    cgst,
    sgst,
    totalAmount: base + taxGst,
    gstRatePct: rate,
  };
}

/** Extracts an Indian 15-character GSTIN (or labeled custom GST number) normalized to uppercase. */
export function extractGstinNumber(text: string): string {
  const strict = text.match(/\b(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/i);
  if (strict) return strict[1].toUpperCase();

  const labeled = text.match(
    /\bgst(?:in|\s*no\.?|\s*number)?\s*[:=-]\s*([A-Z0-9]{10,15})\b/i
  );
  if (labeled && /\d/.test(labeled[1]) && /[A-Z]/i.test(labeled[1])) {
    return labeled[1].toUpperCase();
  }
  return "";
}

/** Extracts a 10-digit Indian phone number while avoiding currency numbers or GSTINs. */
export function extractPhoneNumber(text: string): string {
  const labeled = text.match(
    /\b(?:phone|ph|mobile|mob|contact|call|whatsapp|no\.?)\s*[:=-]?\s*((?:\+?91[\s-]?)?[6-9]\d{9})\b/i
  );
  if (labeled) return labeled[1].replace(/\s+/g, " ").trim();

  // Strip GSTINs and explicit money phrases before scanning bare 10-digit phone numbers
  const masked = text
    .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z0-9]{4}\b/gi, " ")
    .replace(/(?:₹|rs\.?|inr)\s*[\d,]+/gi, " ");
  const bare = masked.match(/\b(?:\+?91[\s-]?)?([6-9]\d{9})\b/);
  return bare ? bare[1] : "";
}

/** Extracts a payment mode from text when explicitly mentioned. */
export function extractPaymentMode(text: string): "CASH" | "UPI" | "CARD" | "BANK" | undefined {
  if (/\b(upi|gpay|phonepe|paytm|qr)\b/i.test(text)) return "UPI";
  if (/\b(bank|neft|rtgs|imps|cheque|check|transfer)\b/i.test(text)) return "BANK";
  if (/\b(card|swipe|debit|credit\s*card)\b/i.test(text)) return "CARD";
  if (/\b(cash|nakad|naqad|nagad)\b/i.test(text)) return "CASH";
  return undefined;
}

/** Matches a staff member by full/partial name or cleaned tokens (ignores honorifics). */
export function matchStaffByName<T extends KnownStaffMember>(
  staffList: T[],
  queryName: string
): T | undefined {
  const targetLower = queryName.trim().toLowerCase();
  if (!targetLower) return undefined;
  const targetClean = targetLower.replace(/^(?:er\.|mr\.|ms\.|mrs\.|shri|smt\.?)\s+/i, "").trim();
  const targetTokens = targetClean.split(/\s+/).filter((t) => t.length >= 2);

  let best: T | undefined;
  let bestScore = 0;

  for (const s of staffList) {
    const sLower = (s.name || "").trim().toLowerCase();
    const sClean = sLower.replace(/^(?:er\.|mr\.|ms\.|mrs\.|shri|smt\.?)\s+/i, "").trim();
    if (!sClean) continue;

    let score = 0;
    if (sLower === targetLower || sClean === targetClean) {
      score = 1000;
    } else if (sClean.includes(targetClean) && targetClean.length >= 3) {
      score = 500 + targetClean.length;
    } else if (targetClean.includes(sClean) && sClean.length >= 3) {
      score = 400 + sClean.length;
    } else {
      const sTokens = sClean.split(/\s+/).filter((t) => t.length >= 2);
      for (const tt of targetTokens) {
        for (const st of sTokens) {
          if (st === tt) score += 100;
          else if (tt.length >= 3 && (st.includes(tt) || tt.includes(st))) score += 45;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  return bestScore > 0 ? best : undefined;
}

/** Finds best matching inventory catalog item using phrase & token scoring. */
export function matchInventoryItem<T extends KnownInventoryItem>(
  inventory: T[],
  rawName: string
): T | undefined {
  const clean = rawName
    .toLowerCase()
    .replace(new RegExp(`\\b(${KNOWN_UNITS_RE})\\b`, "gi"), " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean || inventory.length === 0) return undefined;

  const tokens = clean.split(/\s+/).filter((t) => t.length >= 2);
  let best: T | undefined;
  let bestScore = 0;

  for (const item of inventory) {
    const itemLower = item.name.toLowerCase();
    let score = 0;
    if (itemLower === clean) score = 1000;
    else if (itemLower.includes(clean) && clean.length >= 3) score = 600 + clean.length;
    else if (clean.includes(itemLower) && itemLower.length >= 3) score = 500 + itemLower.length;
    else {
      for (const tok of tokens) {
        if (itemLower.includes(tok)) score += 30 + tok.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return bestScore >= 32 ? best : undefined;
}

function extractLabeledField(text: string, labelPattern: string): string {
  const re = new RegExp(
    `(?:^|[\\n,;])\\s*(?:${labelPattern})\\s*[:=-]\\s*([\\s\\S]+?)(?=${FIELD_STOP_LOOKAHEAD}|$)`,
    "i"
  );
  const m = text.match(re);
  if (!m) return "";
  return m[1].replace(/[\n;]+/g, " ").replace(/^[,:\s-]+|[,:\s-]+$/g, "").trim();
}

function parseMoneyValue(raw: string): number {
  const clean = raw.replace(/,/g, "").trim();
  const num = Number(clean);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num);
}

function parseShortScaleAmount(numStr: string, unitWord?: string): number {
  const n = Number(numStr.replace(/,/g, ""));
  if (!Number.isFinite(n)) return 0;
  const u = (unitWord || "").toLowerCase();
  if (u === "k" || u === "hazar" || u === "hazaar") return Math.round(n * 1000);
  if (u === "lakh" || u === "lac") return Math.round(n * 100000);
  if (u === "cr" || u === "crore") return Math.round(n * 10000000);
  return Math.round(n);
}

function stripPhoneGstinAndDates(text: string): string {
  return text
    .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z0-9]{4}\b/gi, " ")
    .replace(/\b(?:phone|ph|mobile|mob|contact)\s*[:=-]?\s*(?:\+?91[\s-]?)?[6-9]\d{9}\b/gi, " ")
    .replace(/\b(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, " ")
    .replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, " ")
    .replace(/\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g, " ");
}

/** Extracts itemized lines such as "20 Bags Cement @ 400, 5 Tin Paint rs 1200". */
export function parseLineItemsFromText(
  text: string,
  knownInventory: KnownInventoryItem[]
): {
  lineItems: ParsedBillLineItem[];
  computedSubtotal: number;
  itemsSummary: string;
} {
  const labeledItems = extractLabeledField(text, "items?|samaan|goods|material|work");
  const source = labeledItems || text;
  const lineItems: ParsedBillLineItem[] = [];

  // Match patterns like "20 Bags UltraTech Cement @ 400" or "5 pcs white paint rs 500"
  const itemPattern = new RegExp(
    `(\\d+(?:\\.\\d+)?)\\s*(${KNOWN_UNITS_RE})?\\s*(?:of\\s+)?([A-Za-z][A-Za-z0-9\\s&.+/-]{1,42}?)\\s*(?:@|at|rs\\.?|₹|inr|rate|price|x|\\*)\\s*(?:₹|rs\\.?|inr)?\\s*(\\d[\\d,]*(?:\\.\\d+)?)`,
    "gi"
  );

  let match: RegExpExecArray | null;
  while ((match = itemPattern.exec(source)) !== null) {
    const qty = Number(match[1]);
    const unitRaw = (match[2] || "").trim();
    const nameRaw = match[3]
      .replace(/\b(?:ka|ki|ke|rate|per|each|@)\s*$/i, "")
      .trim();
    const price = Number(match[4].replace(/,/g, ""));

    if (!nameRaw || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
      continue;
    }
    if (/^(?:gst|tax|cgst|sgst|discount|paid|jama|udhar|credit|phone|date)$/i.test(nameRaw)) {
      continue;
    }

    const matchedCatalog = matchInventoryItem(knownInventory, nameRaw);
    lineItems.push({
      inventoryItemId: Number(matchedCatalog?.id || 0),
      name: matchedCatalog?.name || nameRaw,
      quantity: qty,
      unit: matchedCatalog?.unit || unitRaw || "Pcs",
      unitPrice: price,
    });
  }

  // Fallback single quantity+item without explicit @rate (use catalog unitCost)
  if (lineItems.length === 0) {
    const qtyItemRe = new RegExp(
      `(\\d+(?:\\.\\d+)?)\\s*(${KNOWN_UNITS_RE})\\s+(?:of\\s+)?([A-Za-z][A-Za-z0-9\\s&.+/-]{2,40})`,
      "i"
    );
    const qm = source.match(qtyItemRe);
    if (qm) {
      const qty = Number(qm[1]);
      const unitRaw = qm[2].trim();
      const rawItemName = qm[3]
        .replace(
          /\s+(?:to|for|from|at|in|on|date|with|gst|without|no|paid|credit|udhar|bill|invoice|₹|rs).*$/i,
          ""
        )
        .trim();
      const matched = matchInventoryItem(knownInventory, rawItemName);
      if (rawItemName && matched && matched.unitCost) {
        lineItems.push({
          inventoryItemId: Number(matched.id || 0),
          name: matched.name,
          quantity: qty,
          unit: matched.unit || unitRaw,
          unitPrice: matched.unitCost,
        });
      } else if (rawItemName) {
        lineItems.push({
          inventoryItemId: Number(matched?.id || 0),
          name: matched?.name || rawItemName,
          quantity: qty,
          unit: matched?.unit || unitRaw,
          unitPrice: matched?.unitCost || 0,
        });
      }
    }
  }

  const computedSubtotal = Math.round(
    lineItems.reduce((sum, li) => sum + li.quantity * (li.unitPrice || 0), 0)
  );
  const itemsSummary =
    lineItems.length > 0
      ? lineItems.map((li) => `${li.quantity} ${li.unit} ${li.name}`).join(" + ")
      : labeledItems;

  return { lineItems, computedSubtotal, itemsSummary };
}

function inferCategoryFromText(text: string): string {
  const lower = text.toLowerCase();
  for (const cat of STOCK_CATEGORIES) {
    const firstWord = cat.toLowerCase().split(/[\s&]+/)[0];
    if (firstWord && firstWord.length >= 3 && lower.includes(firstWord)) {
      return cat;
    }
  }
  if (/paint|tile|sanitary|primer|putty/i.test(lower)) return "Paints & Sanitary";
  if (/cement|mortar|concrete/i.test(lower)) return "Cement";
  if (/steel|tmt|sariya|rebar|bar|iron|angle/i.test(lower)) return "Steel";
  if (/wire|cable|switch|bulb|led|mcb|fan/i.test(lower)) return "Electrical";
  if (/pipe|tap|fitting|valve|pvc|cpvc/i.test(lower)) return "Plumbing";
  if (/brick|block|aac/i.test(lower)) return "Bricks";
  if (/sand|gravel|aggregate|bajri|gitti/i.test(lower)) return "Aggregates";
  return "General Store";
}

/** Parses historical or full customer bill creation prompts from English/Hinglish chat. */
export function parseHistoricalBillCommand(
  text: string,
  knownInventory: KnownInventoryItem[],
  defaultDateIso: string,
  isSimpleMode: boolean
): ParsedHistoricalBill | null {
  const isCreateStaff =
    /\b(?:add|create|new|naya|hire|jodo)\s+(?:a\s+)?(?:new\s+)?(?:employee|staff|worker|labour|labor|karigar)\b/i.test(
      text
    );
  const isPurchase =
    /\b(?:purchase|po\s*#|bought|kharid|kharida|procure|supplier\s+se|vendor\s+se|maal\s+mangwaya)\b/i.test(
      text
    ) && !/\b(?:sale|sell|sold|customer|client|bikri|invoice|bill\s+for|bill\s+to)\b/i.test(text);

  const isUtilityOrPettyExpense =
    /\b(?:tea|chai|nashta|coffee|diesel|petrol|fuel|electricity|bijli|water\s+bill|pani|internet|wifi|telephone|phone\s+bill|office\s+rent|shop\s+rent|kiraya|freight|bhada|expense|kharch|kharcha|petty)\b/i.test(
      text
    ) &&
    !/\b(?:customer|client|buyer|party|gstin|sold|sale|bikri|becha|tax\s*invoice|historical|firm|shop\s*name)\b/i.test(
      text
    );

  if (isCreateStaff || isPurchase || isUtilityOrPettyExpense) return null;

  const hasBillIntent =
    /\b(?:bill|invoice|bikri|sold|sell|becha|historical\s*bill|old\s*bill|purana\s*bill|tax\s*invoice|credit\s*bill|udhar\s*bill|pos\s*bill|ra\s*bill)\b/i.test(
      text
    ) ||
    (/\b(?:gstin|address|buyer|client|customer|party)\b/i.test(text) &&
      /\b(?:₹|rs\.?|inr|amount|total|gst)\b/i.test(text) &&
      !/\b(?:kharch|kharchi|salary|advance|overtime|present|absent|half|theka)\b/i.test(text));

  if (!hasBillIntent) return null;

  const gstin = extractGstinNumber(text);
  const phone = extractPhoneNumber(text);
  const explicitDateField = extractLabeledField(text, "bill\\s*date|invoice\\s*date|date|tarikh|tareekh");
  const dateSource = explicitDateField ? `${explicitDateField}` : text;
  const { date: billDate } = extractDateFromText(dateSource, defaultDateIso);

  const explicitDueField = extractLabeledField(text, "due\\s*date|due");
  const dueDate = explicitDueField
    ? extractDateFromText(explicitDueField, billDate).date
    : billDate;

  const labeledClient = extractLabeledField(text, "customer\\s*name|client\\s*name|buyer\\s*name|party\\s*name|customer|client|buyer|party|name");
  const labeledFirm = extractLabeledField(
    text,
    "firm\\s*name|business\\s*name|company\\s*name|shop\\s*name|dukaan\\s*name|firm|business|company|shop|dukaan"
  );
  const labeledAddress = extractLabeledField(text, "address|addr|pata|delivery\\s*address|billing\\s*address");

  // Natural-language fallback for party/client name ("bill for Sharma Traders", "sold cement to Verma Hardware")
  let clientName = labeledClient;
  if (!clientName) {
    const partyMatch =
      text.match(/\b(?:M\/s|m\/s)\s+([A-Za-z0-9\s&.-]{2,40}?)(?=[,\n;]|$|\b(?:address|phone|mob|gst|date|of|for|@|₹|rs)\b)/i) ||
      text.match(
        /\b(?:bill|invoice|sold|sell|becha|bikri)\s+(?:to|for|ko)\s+(?:Mr\.?\s*|Shri\s*)?([A-Z][A-Za-z0-9\s&.-]{2,36}?)(?=[,\n;]|$|\s+(?:ka|ki|ke|ko|address|addr|pata|phone|mob|gst|date|on|for|@|₹|rs|\d))/i
      ) ||
      text.match(
        /\b(?:to|for|customer|client|party)\s+([A-Z][A-Za-z0-9\s&.-]{2,36}?)(?=[,\n;]|$|\s+(?:ka|ki|ke|ko|address|addr|pata|phone|mob|gst|date|on|₹|rs|\d))/i
      );
    clientName = partyMatch ? partyMatch[1].trim() : "";
  }
  const clientBusinessName = labeledFirm || (/traders|enterprises|hardware|infra|builders|store|mart|industries|pvt|llp|associates/i.test(clientName) ? clientName : "");
  if (!clientName && clientBusinessName) clientName = clientBusinessName;
  if (!clientName) clientName = "Customer (AI Bill)";

  let clientAddress = labeledAddress;
  if (!clientAddress) {
    const addrMatch = text.match(
      /\b(?:address|addr|pata)\s+(?:is\s+)?([A-Za-z0-9\s,#./-]{5,90}?)(?=[;\n]|$|\b(?:phone|mob|gst|date|item|amount|total|paid)\b)/i
    );
    clientAddress = addrMatch ? addrMatch[1].trim() : "";
  }

  const parsedItems = parseLineItemsFromText(text, knownInventory);
  const explicitGst = extractGstRatePct(text);
  const gstRatePct =
    explicitGst !== undefined ? explicitGst : gstin ? 18 : isSimpleMode ? 0 : 18;

  // Paid & Credit amount parsing
  let paidAmount = 0;
  let explicitCredit = 0;
  const paidLabeled = extractLabeledField(text, "paid\\s*amount|paid|jama|advance|received");
  if (paidLabeled) {
    const pm = paidLabeled.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|hazar|lakh|lac|cr)?/i);
    if (pm) paidAmount = parseShortScaleAmount(pm[1], pm[2]);
  } else {
    const paidNatural =
      text.match(/\b(?:paid|jama|received|advance)\s*(?:amount)?\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh|lac)?\b/i) ||
      text.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh|lac)?\s*(?:₹|rs\.?|inr)?\s*(?:paid|jama|mila|diye)\b/i);
    if (paidNatural) {
      paidAmount = parseShortScaleAmount(paidNatural[1], paidNatural[2]);
    }
  }

  const creditNatural = text.match(
    /(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh|lac)?\s*(?:₹|rs\.?|inr)?\s*(?:credit|udhar|baki|due)\b|\b(?:credit|udhar|baki|due)\s*(?:pe|hai|amount)?\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh|lac)?\b/i
  );
  if (creditNatural) {
    explicitCredit = creditNatural[1]
      ? parseShortScaleAmount(creditNatural[1], creditNatural[2])
      : parseShortScaleAmount(creditNatural[3], creditNatural[4]);
  }

  // Base vs Total amount extraction
  const labeledTotal = extractLabeledField(text, "total\\s*(?:bill|amount|value)?|bill\\s*amount|grand\\s*total");
  const labeledBase = extractLabeledField(text, "base\\s*(?:amount|value)?|taxable\\s*(?:amount|value)?|subtotal|amount");

  let gstCalc: GstBreakdownResult;
  const inclusiveMention = /\b(?:incl(?:usive)?|including\s+gst|total\s+(?:bill|with\s+gst))\b/i.test(
    text
  );

  if (labeledTotal) {
    const tm = labeledTotal.match(/(\d[\d,]*)\s*(k|hazar|lakh|lac|cr)?/i);
    const totalNum = tm ? parseShortScaleAmount(tm[1], tm[2]) : 0;
    const exclusiveFlag = /\b(?:\+\s*gst|plus\s+gst|extra\s+gst)\b/i.test(text);
    gstCalc = computeGstBreakdown(
      exclusiveFlag
        ? { baseAmount: totalNum, gstRatePct }
        : { totalAmount: totalNum, gstRatePct, inclusive: true }
    );
  } else if (labeledBase) {
    const bm = labeledBase.match(/(\d[\d,]*)\s*(k|hazar|lakh|lac|cr)?/i);
    const baseNum = bm ? parseShortScaleAmount(bm[1], bm[2]) : 0;
    gstCalc = computeGstBreakdown(
      inclusiveMention
        ? { totalAmount: baseNum, gstRatePct, inclusive: true }
        : { baseAmount: baseNum, gstRatePct }
    );
  } else if (parsedItems.computedSubtotal > 0) {
    gstCalc = computeGstBreakdown(
      inclusiveMention
        ? { totalAmount: parsedItems.computedSubtotal, gstRatePct, inclusive: true }
        : { baseAmount: parsedItems.computedSubtotal, gstRatePct }
    );
  } else {
    // Clean noise tokens (phone, GSTIN, dates, paid/credit amounts, GST %) before finding bill amount
    const cleaned = stripPhoneGstinAndDates(text)
      .replace(/\b(?:0|5|12|18|28)\s*%\s*(?:gst|tax)?\b/gi, " ")
      .replace(/\b(?:paid|jama|received|advance|credit|udhar|baki|due)\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*\d[\d,]*\s*(?:k|hazar|lakh|lac)?\b/gi, " ")
      .replace(/(?:₹|rs\.?|inr)?\s*\d[\d,]*\s*(?:k|hazar|lakh|lac)?\s*(?:paid|jama|mila|diye|credit|udhar|baki)\b/gi, " ");

    const amtMatch =
      cleaned.match(/(?:₹|rs\.?|inr)\s*(\d[\d,]*)\s*(k|hazar|lakh|lac|cr)?/i) ||
      cleaned.match(/\b(\d[\d,]*)\s*(k|hazar|lakh|lac|cr)?\s*(?:₹|rs\.?|inr|ka\s+bill|rupees?)\b/i) ||
      cleaned.match(/\b(\d{3,8})\b/);
    const rawNum = amtMatch ? parseShortScaleAmount(amtMatch[1], amtMatch[2]) : 0;
    const derivedTotal =
      rawNum > 0
        ? rawNum
        : paidAmount > 0 && explicitCredit > 0
          ? paidAmount + explicitCredit
          : paidAmount;

    gstCalc = computeGstBreakdown(
      inclusiveMention || /\bka\s+(?:total\s+)?bill\b/i.test(text)
        ? { totalAmount: derivedTotal, gstRatePct, inclusive: true }
        : { baseAmount: derivedTotal, gstRatePct }
    );
  }

  // Derive final payment status & paidAmount
  const mode = extractPaymentMode(text) || "CASH";
  const hasCreditKeyword = /\b(?:unpaid|credit|udhar|udhaar|baki|pending)\b/i.test(text);
  const hasFullPaidKeyword =
    /\b(?:full\s*paid|fully\s*paid|paid\s+in\s+full|settled)\b/i.test(text) ||
    (/\bpaid\b/i.test(text) && paidAmount === 0 && !hasCreditKeyword && explicitCredit === 0);

  let finalPaid = paidAmount;
  if (finalPaid === 0 && explicitCredit > 0 && gstCalc.totalAmount > explicitCredit) {
    finalPaid = gstCalc.totalAmount - explicitCredit;
  } else if (finalPaid === 0 && hasFullPaidKeyword) {
    finalPaid = gstCalc.totalAmount;
  }

  let paymentStatus: "paid" | "partial" | "unpaid" = "unpaid";
  if (gstCalc.totalAmount > 0 && finalPaid >= gstCalc.totalAmount) {
    paymentStatus = "paid";
    finalPaid = gstCalc.totalAmount;
  } else if (finalPaid > 0 && finalPaid < gstCalc.totalAmount) {
    paymentStatus = "partial";
  } else if (!hasCreditKeyword && extractPaymentMode(text) && /\b(?:sale|pos|counter|cash\s+bill|upi\s+bill)\b/i.test(text)) {
    paymentStatus = "paid";
    finalPaid = gstCalc.totalAmount;
  }

  const itemsSummary =
    parsedItems.itemsSummary ||
    `Historical / Chat Bill (${billDate})${gstRatePct > 0 ? ` · ${gstRatePct}% GST` : " · Non-GST 0%"}`;

  return {
    clientName,
    clientBusinessName,
    clientPhone: phone,
    clientAddress,
    clientGstin: gstin,
    billDate,
    dueDate,
    itemsSummary,
    lineItems: parsedItems.lineItems,
    gstRatePct: gstCalc.gstRatePct,
    amount: gstCalc.baseAmount,
    taxGst: gstCalc.taxGst,
    cgst: gstCalc.cgst,
    sgst: gstCalc.sgst,
    totalAmount: gstCalc.totalAmount,
    paymentStatus,
    paidAmount: finalPaid,
    paymentMode: mode === "BANK" ? "UPI" : mode,
  };
}

/** Parses vendor purchase / stock-buying commands with custom date, GSTIN, line items, and payment split. */
export function parsePurchaseCommand(
  text: string,
  knownInventory: KnownInventoryItem[],
  defaultDateIso: string
): ParsedPurchaseOrder | null {
  const hasPurchaseIntent =
    /\b(?:purchas(?:e|ed|ing)|po\s*#|bought|buy|kharid(?:a|i|na)?|procure(?:d)?|maal\s+mangwaya|order\s+stock|restock\s+from)\b/i.test(
      text
    );
  if (!hasPurchaseIntent) return null;

  const vendorGstin = extractGstinNumber(text);
  const explicitDateField = extractLabeledField(text, "purchase\\s*date|po\\s*date|date|tarikh|tareekh");
  const { date: purchaseDate } = extractDateFromText(explicitDateField || text, defaultDateIso);

  let vendorName = extractLabeledField(text, "vendor\\s*name|supplier\\s*name|vendor|supplier|from|party");
  if (!vendorName) {
    const vm =
      text.match(
        /\b(?:from|se)\s+([A-Z][A-Za-z0-9\s&.-]{2,40}?)(?=[,\n;]|$|\s+(?:gst|date|for|on|of|@|₹|rs|\d))/i
      ) ||
      text.match(
        /\b(?:vendor|supplier)\s+([A-Z][A-Za-z0-9\s&.-]{2,40}?)(?=[,\n;]|$|\s+(?:gst|date|@|₹|rs|\d))/i
      );
    vendorName = vm ? vm[1].trim() : "Supplier / Mandi";
  }

  const parsedItems = parseLineItemsFromText(text, knownInventory);
  const lineItems: ParsedPurchaseLineItem[] = parsedItems.lineItems.map((li) => {
    const matched = knownInventory.find((k) => k.id && k.id === li.inventoryItemId);
    return {
      inventoryItemId: li.inventoryItemId,
      name: li.name,
      category: matched?.category || inferCategoryFromText(li.name),
      quantity: li.quantity,
      unit: li.unit,
      unitCost: li.unitPrice,
    };
  });

  const labeledTotal = extractLabeledField(text, "total\\s*(?:amount)?|amount");
  let totalAmount = 0;
  if (labeledTotal) {
    const tm = labeledTotal.match(/(\d[\d,]*)\s*(k|hazar|lakh|lac|cr)?/i);
    if (tm) totalAmount = parseShortScaleAmount(tm[1], tm[2]);
  }
  if (totalAmount <= 0 && parsedItems.computedSubtotal > 0) {
    totalAmount = parsedItems.computedSubtotal;
  }
  if (totalAmount <= 0) {
    const cleaned = stripPhoneGstinAndDates(text).replace(
      /\b(?:paid|jama|advance)\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*\d[\d,]*/gi,
      " "
    );
    const am =
      cleaned.match(/(?:₹|rs\.?|inr)\s*(\d[\d,]*)\s*(k|hazar|lakh|lac|cr)?/i) ||
      cleaned.match(/\b(\d{3,8})\b/);
    if (am) totalAmount = parseShortScaleAmount(am[1], am[2]);
  }

  let paidAmount = 0;
  const paidLabeled = extractLabeledField(text, "paid|jama|advance");
  if (paidLabeled) {
    const pm = paidLabeled.match(/(\d[\d,]*)\s*(k|hazar|lakh|lac)?/i);
    if (pm) paidAmount = parseShortScaleAmount(pm[1], pm[2]);
  } else {
    const pm = text.match(/\b(?:paid|jama|advance)\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh|lac)?\b/i);
    if (pm) paidAmount = parseShortScaleAmount(pm[1], pm[2]);
  }

  const isCredit = /\b(?:credit|udhar|pending|baki)\b/i.test(text);
  let paymentStatus: "paid" | "pending" | "advance_paid" = "pending";
  if (totalAmount > 0 && paidAmount >= totalAmount) {
    paymentStatus = "paid";
    paidAmount = totalAmount;
  } else if (paidAmount > 0 && paidAmount < totalAmount) {
    paymentStatus = "advance_paid";
  } else if (/\bfull\s*paid|\bpaid\b/i.test(text) && !isCredit) {
    paymentStatus = "paid";
    paidAmount = totalAmount;
  }

  const deliveryStatus: "ordered" | "in_transit" | "delivered" =
    /\b(?:ordered|po\s+only|order\s+placed|in\s+transit)\b/i.test(text)
      ? /\btransit\b/i.test(text)
        ? "in_transit"
        : "ordered"
      : "delivered";

  const firstItem = lineItems[0];
  const category =
    extractLabeledField(text, "category") ||
    firstItem?.category ||
    inferCategoryFromText(text);

  return {
    vendorName,
    vendorGstin,
    purchaseDate,
    category,
    itemsSummary:
      parsedItems.itemsSummary || `Stock Purchase (${purchaseDate})`,
    lineItems,
    item: firstItem?.name || "",
    quantity: firstItem?.quantity || 0,
    unit: firstItem?.unit || "Pcs",
    unitCost:
      firstItem?.unitCost ||
      (firstItem && firstItem.quantity > 0 && totalAmount > 0
        ? Math.round(totalAmount / firstItem.quantity)
        : 0),
    totalAmount,
    paidAmount,
    paymentStatus,
    paymentMode: extractPaymentMode(text) === "CARD" ? "BANK" : (extractPaymentMode(text) as "UPI" | "CASH" | "BANK") || "UPI",
    deliveryStatus,
  };
}

/** Parses natural commands to hire/add a new employee or theka contractor into Staff Master. */
export function parseCreateEmployeeCommand(
  text: string,
  defaultDateIso: string
): ParsedCreateEmployee | null {
  const hasCreateStaffIntent =
    /\b(?:add|create|new|naya|hire|jodo|register)\s+(?:a\s+)?(?:new\s+)?(?:employee|staff|worker|labour|labor|karigar|helper|mistri|painter|mason|electrician|plumber|driver)\b/i.test(
      text
    ) ||
    /\b(?:employee|staff|worker|karigar)\s+(?:add|jodo|bana)\b/i.test(text);

  if (!hasCreateStaffIntent) return null;

  const phone = extractPhoneNumber(text);
  const { date: joiningDate } = extractDateFromText(text, defaultDateIso);

  let name = extractLabeledField(text, "employee\\s*name|staff\\s*name|name");
  if (!name) {
    const nm = text.match(
      /\b(?:employee|staff|worker|labour|labor|karigar|helper|mistri|painter|mason|hire|jodo)\s+(?:named\s+|ka\s+naam\s+|ko\s+|add\s+(?:karo|kar|de)\s+)?([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})/i
    );
    if (nm) {
      name = nm[1]
        .replace(
          /\b(?:add|karo|kar|de|ko|on|with|phone|mobile|salary|wage|theka|daily|monthly|rate|rs|₹|mason|mistri|painter|electrician|plumber|carpenter|welder|helper|driver|manager|supervisor|accountant|salesman|worker|operator)\b.*$/i,
          ""
        )
        .trim();
    }
  }
  if (!name) return null;

  const tradeLabeled = extractLabeledField(text, "trade|role|work|post|designation");
  const tradeMatch = text.match(
    /\b(mason|mistri|painter|electrician|plumber|carpenter|welder|helper|driver|manager|supervisor|accountant|salesman|worker|operator)\b/i
  );
  const trade = tradeLabeled || (tradeMatch ? tradeMatch[1][0].toUpperCase() + tradeMatch[1].slice(1).toLowerCase() : "General Staff");

  const isTheka = /\b(?:theka|contract|contractor)\b/i.test(text);
  const isMonthly = /\b(?:monthly|month|mahina|salary)\b/i.test(text) && !/\bdaily|dihadi|dihari|per\s*day\b/i.test(text);

  const wageMatch =
    text.match(/\b(?:daily\s*wage|dihadi|dihari|per\s*day|rate|salary|monthly|theka)\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh)?\b/i) ||
    stripPhoneGstinAndDates(text).match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*(k|hazar|lakh)?\s*(?:₹|rs\.?|inr|per\s*day|monthly|salary|wage|theka)\b/i);
  const amountVal = wageMatch ? parseShortScaleAmount(wageMatch[1], wageMatch[2]) : 0;

  const salaryType: "daily_wage" | "monthly" | "theka" = isTheka
    ? "theka"
    : isMonthly || amountVal >= 4000
      ? "monthly"
      : "daily_wage";

  const roleType: "monthly_staff" | "daily_labor" | "contractor_team" =
    salaryType === "theka"
      ? "contractor_team"
      : salaryType === "monthly"
        ? "monthly_staff"
        : "daily_labor";

  return {
    name,
    trade,
    roleType,
    phone,
    salaryType,
    dailyWage: salaryType === "daily_wage" ? amountVal || 600 : 0,
    monthlySalary: salaryType === "monthly" ? amountVal || 15000 : 0,
    thekaTitle: salaryType === "theka" ? (extractLabeledField(text, "theka|project|work") || `${trade} Theka`) : "",
    thekaAmount: salaryType === "theka" ? amountVal || 15000 : 0,
    joiningDate,
  };
}
