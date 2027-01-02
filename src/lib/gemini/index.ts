import { GoogleGenerativeAI } from "@google/generative-ai";
import { extractDateFromText, extractThekaNoFromText, formatLedgerDate } from "../data/mock-db";
import {
  parseCreateEmployeeCommand,
  parseHistoricalBillCommand,
  parsePurchaseCommand,
} from "../ai/command-parsers";

function readGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

export function getGeminiConfigStatus(): { configured: boolean; issue: string | null } {
  const apiKey = readGeminiApiKey();
  if (
    !apiKey ||
    apiKey.includes("Dummy") ||
    apiKey.includes("your_gemini") ||
    apiKey.length < 20
  ) {
    return {
      configured: false,
      issue: "GEMINI_API_KEY is not set. Using Smart Built-in Parser.",
    };
  }
  return { configured: true, issue: null };
}

function getGeminiClient() {
  const status = getGeminiConfigStatus();
  if (!status.configured) return null;
  return new GoogleGenerativeAI(readGeminiApiKey());
}

// Helper to safely call Gemini with valid models, timeout guard, and schema-safe fallback
export async function generateGeminiJson<T>(
  prompt: string,
  systemInstruction?: string,
  modelName = "gemini-3.5-flash-lite"
): Promise<T> {
  const client = getGeminiClient();
  if (!client) {
    return mockFallbackParser<T>(prompt);
  }

  const candidateModels = Array.from(
    new Set([
      modelName,
      "gemini-3.5-flash-lite",
      "gemini-flash-latest",
      "gemini-flash-lite-latest",
      "gemini-3-flash-preview",
    ])
  );

  for (const candidate of candidateModels) {
    try {
      const model = client.getGenerativeModel({
        model: candidate,
        systemInstruction:
          systemInstruction ||
          "You are an expert Indian Business & Construction Management Application AI system. Always return valid, clean JSON with no markdown backticks.",
        generationConfig: {
          responseMimeType: "application/json",
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Gemini request timed out on ${candidate}`)), 10000)
      );
      const response = await Promise.race([model.generateContent(prompt), timeoutPromise]);
      const rawText = response.response.text() || "{}";
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      return JSON.parse(cleaned) as T;
    } catch (error) {
      const errStr = error instanceof Error ? error.message : String(error);
      console.warn(`Gemini model ${candidate} failed, trying next fallback:`, errStr);
      // Do not waste retries if the API key itself is rejected by Google
      if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(errStr)) {
        break;
      }
    }
  }

  return mockFallbackParser<T>(prompt);
}

const STOP_TOKENS = new Set([
  "the",
  "and",
  "for",
  "from",
  "with",
  "today",
  "aaj",
  "ko",
  "ki",
  "ka",
  "ke",
  "se",
  "mein",
  "me",
  "par",
  "add",
  "update",
  "mark",
  "log",
  "record",
  "take",
  "set",
  "make",
  "stock",
  "maal",
  "inventory",
  "received",
  "receive",
  "hua",
  "hui",
  "inward",
  "outward",
  "out",
  "used",
  "deduct",
  "remove",
  "minus",
  "issued",
  "present",
  "absent",
  "half",
  "day",
  "hajri",
  "attendance",
  "attendence",
  "staff",
  "aaya",
  "aayi",
  "bhai",
  "ji",
  "sir",
  "rs",
  "inr",
]);

function extractUnitAndQty(text: string): { qty: number; unit: string } {
  const unitRegex =
    /(\d+(?:\.\d+)?)\s*(bags?|bori|pcs?|pieces?|nag|boxes?|peti|cartons?|tons?|tonnes?|kg|kgs|kilo|grams?|gm|liters?|litres?|ltrs?|ltr|ml|l|mtrs?|meters?|sqft|sq\.?\s*ft|feet|ft|brass|units?|packets?|pkts?|bundles?|bottles?|drums?|cans?|rolls?|sheets?|pairs?|sets?|dozen|tray)\b/i;
  const m = text.match(unitRegex);
  if (m) {
    const rawUnit = m[2];
    const normUnit =
      /^(bag|bori)/i.test(rawUnit)
        ? "Bags"
        : /^(pc|piece|nag)/i.test(rawUnit)
          ? "Pcs"
          : /^(box|peti)/i.test(rawUnit)
            ? "Boxes"
            : /^carton/i.test(rawUnit)
              ? "Cartons"
              : /^ton/i.test(rawUnit)
                ? "Tons"
                : /^kg|kilo/i.test(rawUnit)
                  ? "Kg"
                  : /^(gm|gram)/i.test(rawUnit)
                    ? "Grams"
                    : /^(lit|ltr|l$)/i.test(rawUnit)
                      ? "Liters"
                      : /^ml$/i.test(rawUnit)
                        ? "ml"
                        : /^(mtr|meter)/i.test(rawUnit)
                          ? "Meters"
                          : /^sq/i.test(rawUnit)
                            ? "Sqft"
                            : /^(ft|feet)/i.test(rawUnit)
                              ? "Feet"
                              : /^pack|pkt/i.test(rawUnit)
                                ? "Packets"
                                : rawUnit.charAt(0).toUpperCase() + rawUnit.slice(1);
    return { qty: Number(m[1]) || 1, unit: normUnit };
  }
  const anyNum = text.match(/\b(\d+(?:\.\d+)?)\b/);
  return { qty: anyNum ? Number(anyNum[1]) || 1 : 1, unit: "Units" };
}

function extractRupeeAmount(text: string): number {
  const { cleanedText: noDateText } = extractDateFromText(text, new Date().toISOString().split("T")[0]);
  const { cleanedText: src } = extractThekaNoFromText(noDateText || text);
  const explicitRupee =
    src.match(/(?:₹|rs\.?|inr|for|amount|worth|bill|of)\s*[:=-]?\s*(\d[\d,]*(?:\.\d+)?)/i) ||
    src.match(/(\d[\d,]*)\s*(?:rs\.?|rupees?|rupaye|rupaya|rupay|inr|\/-)/i);
  if (explicitRupee) {
    return Math.round(Number(explicitRupee[1].replace(/,/g, "")) || 0);
  }
  const allNums = Array.from(src.matchAll(/\b(\d[\d,]*)\b/g)).map((m) =>
    Number(m[1].replace(/,/g, ""))
  );
  if (allNums.length >= 2) {
    return allNums[allNums.length - 1] || 0;
  }
  if (allNums.length === 1 && allNums[0] > 0) {
    return allNums[0];
  }
  return 0;
}

function matchBestFromList(text: string, candidates: string[]): string | null {
  const lower = text.toLowerCase();
  // Exact full or stripped title match first
  for (const cand of candidates) {
    const clean = cand.replace(/\s*\[[^\]]*\]\s*/g, "").replace(/\s*\([^)]*\)\s*/g, "").trim();
    const stripped = clean.replace(/^(er\.|mr\.|ms\.|dr\.)\s*/i, "").trim();
    if (clean.length >= 3 && lower.includes(clean.toLowerCase())) return clean;
    if (stripped.length >= 3 && lower.includes(stripped.toLowerCase())) return clean;
  }
  // Token match (>= 3 chars)
  const inputTokens = lower
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_TOKENS.has(t));

  let best: { name: string; score: number } | null = null;
  for (const cand of candidates) {
    const clean = cand.replace(/\s*\[[^\]]*\]\s*/g, "").replace(/\s*\([^)]*\)\s*/g, "").trim();
    const candTokens = clean
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !/^(er|mr|ms|ltd|grade)$/i.test(t));
    let score = 0;
    for (const tok of inputTokens) {
      if (candTokens.some((ct) => ct === tok || ct.includes(tok) || tok.includes(ct))) {
        score += 1;
      }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { name: clean, score };
    }
  }
  return best ? best.name : null;
}

function extractContextList(prompt: string, prefixRegex: RegExp): string[] {
  const m = prompt.match(prefixRegex);
  if (!m || !m[1]) return [];
  const raw = m[1].trim().replace(/^["']|["']$/g, "").trim();
  if (!raw || /^(none|empty)$/i.test(raw)) return [];
  return raw
    .split(/\s*\|\s*|,(?![^()]*\))/)
    .map((s) => s.trim().replace(/^["']|["']$/g, "").trim())
    .filter(Boolean);
}

function parseAttendanceCommand(
  rawText: string,
  knownStaff: string[]
): {
  staffName: string;
  status: "present" | "half_day" | "absent";
  attendanceDate: string;
  dayOfMonth?: number;
  count?: number;
} {
  const lower = rawText.toLowerCase();
  const status: "present" | "half_day" | "absent" =
    /\b(absent|chutti|nahi aaya|nahi aayi|na aaya|leave)\b/i.test(lower)
      ? "absent"
      : /\b(half[\s-]*day|aadha din|half)\b/i.test(lower)
        ? "half_day"
        : "present";

  const todayIso = new Date().toISOString().split("T")[0];
  const { date: attendanceDate, cleanedText: dateCleaned } = extractDateFromText(rawText, todayIso);
  const dayMatch = lower.match(/\b(\d{1,2})\s*(?:tareek|tarikh|tareekh|date|th|st|nd|rd)\b/i);
  const dayOfMonth = dayMatch ? Number(dayMatch[1]) : Number(attendanceDate.slice(8, 10));

  if (/\b(all\s+staff|all\s+workers|all|sabhi|sab|everyone)\b/i.test(lower)) {
    return { staffName: "ALL", status, attendanceDate, dayOfMonth, count: knownStaff.length || 1 };
  }

  const matched = matchBestFromList(dateCleaned, knownStaff) || matchBestFromList(rawText, knownStaff);
  if (matched) {
    return { staffName: matched, status, attendanceDate, dayOfMonth, count: 1 };
  }

  // Fallback extract name cleanly from phrases like "mark Ramesh present on 25 Dec", "Anil Kumar half day"
  const cleanedName = dateCleaned
    .replace(/\b(mark|set|take|log|update|attendance|attendence|hajri|hazri|haazri|ki|ka|of|for|today|aaj|kal|yesterday|hai|hain|ko|please|krdo|kardo|karo|kar\s+do|is|present|absent|half[\s-]*day|half|chutti|leave|nahi|aaya|aayi|on|at|in|\d{1,4})\b/gi, " ")
    .replace(/[^\w\s.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const qtyMatch = dateCleaned.match(/\b(\d+)\b/);
  return {
    staffName: cleanedName && cleanedName.length >= 2 && !/^\d+$/.test(cleanedName) ? cleanedName : "",
    status,
    attendanceDate,
    dayOfMonth,
    count: qtyMatch ? Number(qtyMatch[1]) : 1,
  };
}

function parseInventoryCommand(
  rawText: string,
  knownInventory: string[]
): {
  item: string;
  quantity: number;
  unit: string;
  type: "inward" | "outward";
  unitCost?: number;
} {
  const lower = rawText.toLowerCase();
  const isOutward =
    /\b(outward|out|used|use|issued|issue|deduct|subtract|reduce|remove|minus|lag\s*gaya|khatam|nikal|nikala|nikaala|gaya|gaye|bika|biki|kharch|kat)\b/i.test(
      lower
    ) || /\b-\s*\d+/.test(lower);
  const type: "inward" | "outward" = isOutward ? "outward" : "inward";

  const { qty, unit } = extractUnitAndQty(rawText);
  const matched = matchBestFromList(rawText, knownInventory);

  let itemName = matched || "";
  if (!itemName) {
    // Check common quick keywords first
    if (/\bcement\b/i.test(lower)) itemName = "UltraTech Cement";
    else if (/\b(steel|sariya|tmt)\b/i.test(lower)) itemName = "TMT Steel Fe550D";
    else if (/\bbrick/i.test(lower)) itemName = "Red Clay Bricks";
    else if (/\b(sand|ret)\b/i.test(lower)) itemName = "River Sand";
    else {
      itemName = rawText
        .replace(
          /\b(\d+(?:\.\d+)?|bags?|bori|pcs?|pieces?|nag|boxes?|peti|cartons?|tons?|tonnes?|kg|kgs|kilo|grams?|gm|liters?|litres?|ltrs?|ltr|ml|mtrs?|meters?|sqft|feet|ft|brass|units?|packets?|pkts?|bundles?|bottles?|drums?|cans?|rolls?|sheets?|pairs?|sets?|dozen|tray|add|update|mark|log|stock|inventory|maal|receive|received|inward|outward|out|used|use|issued|issue|deduct|remove|minus|aaya|aaye|mila|mili|gaya|gaye|nikala|nikaala|bika|biki|khatam|kerde|karde|krdo|kardo|daal|daalde|to|in|into|from|se|ka|ki|ke|mein|me|godown|warehouse|shop|store|site|today|aaj|hua|hui|hai|hain|usme|isme|challan\s*\w*)\b/gi,
          " "
        )
        .replace(/\b(?:by|at|for|rs\.?|₹)\s*.*$/i, "")
        .replace(/\s+/g, " ")
        .trim();
    }
  }

  const rateMatch = rawText.match(/(?:@|rate|₹|rs\.?)\s*(\d+(?:\.\d+)?)/i);
  return {
    item: itemName || "Material Stock",
    quantity: qty,
    unit,
    type,
    ...(rateMatch ? { unitCost: Number(rateMatch[1]) } : {}),
  };
}

// Context-aware structured fallback so every AI endpoint gets its expected JSON schema offline/without Gemini key
function wantsHinglishReply(text: string): boolean {
  return /\b(hinglish|hindi|batao|bataiye|btaiye|dikhao|dikhaiye|hisab|hisaab|kitna|kitne|kitni|aaj|kya|haal|samjhao|sabhi|sab|mein|me|ka|ki|ke|hain|hai|bache|bacha|bhejo|krdo|kardo|hua|hui)\b/i.test(
    text
  );
}

function isSummaryOrQuestionIntent(rawText: string): boolean {
  const lower = rawText.toLowerCase().trim();
  if (!lower) return false;

  const hasStrongWriteVerb =
    /\b(mark|set|log|add|insert|deduct|subtract|reduce|remove|minus|receive|received|inward|outward|issued|issue|sold|sale|bikri|becha|purchase|purchased|bought|kharida|kardo|krdo|kar\s+do|karo|daal\s+do|chadh[ao]+)\b/i.test(
      lower
    );

  const isSummaryCue =
    /\?$/.test(lower) ||
    /\b(summary|summarize|summarise|report|status|hisab|hisaab|overview|batao|bataiye|btaiye|dikhao|dikhaiye|kitna|kitne|kitni|kya\s+hua|kya\s+haal|how\s+many|how\s+much|remaining|bacha|bachi|bache|samjhao)\b/i.test(
      lower
    );

  if (isSummaryCue && !hasStrongWriteVerb) {
    return true;
  }

  if (
    /\b(hinglish|hindi)\b/i.test(lower) &&
    /\b(business|updates?|all|sab|sabhi|overall|aaj|today|stock|attendance|attendence|sales|expense|expenses)\b/i.test(
      lower
    ) &&
    !hasStrongWriteVerb &&
    !/\b(update\s+(?:attendance|attendence|stock)|mark|present|absent|half[\s-]*day)\b/i.test(lower)
  ) {
    return true;
  }

  return false;
}

function buildLiveBusinessSummary(prompt: string, rawQuery: string): string {
  const useHinglish = wantsHinglishReply(rawQuery);
  const qLower = rawQuery.toLowerCase();

  const salesLine = prompt.match(/-\s*Total Billed Sales:\s*([^\n]+)/i)?.[1]?.trim();
  const purchasesLine = prompt.match(/-\s*Total Purchases:\s*([^\n]+)/i)?.[1]?.trim();
  const expensesLine = prompt.match(/-\s*Total Expenses:\s*([^\n]+)/i)?.[1]?.trim();
  const attendanceLine = prompt.match(/-\s*Attendance Summary:\s*([^\n]+)/i)?.[1]?.trim();
  const staffLine = prompt.match(/-\s*Staff[^:]*:\s*([^\n]+)/i)?.[1]?.trim();
  const inventoryLine = prompt.match(/-\s*Inventory Items[^:]*:\s*([^\n]+)/i)?.[1]?.trim();
  const lowLine = prompt.match(/-\s*Low Stock Alerts:\s*([^\n]+)/i)?.[1]?.trim();
  const pendingCountMatch = prompt.match(/-\s*Pending Approvals\s*\((\d+)\):/i);
  const pendingCount = pendingCountMatch ? Number(pendingCountMatch[1]) : 0;
  const recentLine = prompt.match(/-\s*Recent Updates:\s*([^\n]+)/i)?.[1]?.trim();

  const focusAttendance = /\b(attendance|attendence|hajri|hazri|staff|present|absent)\b/i.test(qLower);
  const focusStock = /\b(stock|inventory|maal|low\s+stock|cement|steel|bags?|pcs?)\b/i.test(qLower);
  const isBroad = /\b(all|sab|sabhi|business|updates?|overall|poora|pura|hisab|hisaab|summary|hinglish)\b/i.test(qLower);

  const lines: string[] = [];
  if (useHinglish) {
    lines.push("📊 *Aaj ka Live Business Summary (Hinglish Update):*");
    if (focusAttendance && !isBroad) {
      if (attendanceLine) lines.push(`• *Staff Hajri (Attendance):* ${attendanceLine}`);
      if (staffLine && staffLine !== "None") lines.push(`• *Team Status:* ${staffLine}`);
    } else if (focusStock && !isBroad) {
      if (inventoryLine && inventoryLine !== "None") lines.push(`• *Stock / Inventory:* ${inventoryLine}`);
      if (lowLine) lines.push(`• *Kam Stock Alert:* ${lowLine === "None" ? "Koi item kam nahi hai (Sab stock OK)" : lowLine}`);
    } else {
      if (salesLine) lines.push(`• *Total Sales (Bikri):* ${salesLine}`);
      if (purchasesLine || expensesLine) {
        const parts = [
          purchasesLine ? `Purchases (Kharidari): ${purchasesLine}` : "",
          expensesLine ? `Expenses (Kharch): ${expensesLine}` : "",
        ].filter(Boolean);
        lines.push(`• *${parts.join(" | ")}*`);
      }
      if (attendanceLine) lines.push(`• *Staff Attendance (Hajri):* ${attendanceLine}`);
      else if (staffLine && staffLine !== "None") lines.push(`• *Staff:* ${staffLine}`);
      if (inventoryLine && inventoryLine !== "None") lines.push(`• *Stock Details:* ${inventoryLine}`);
      if (lowLine) lines.push(`• *Low Stock Alert:* ${lowLine === "None" ? "Koi alert nahi" : lowLine}`);
      if (recentLine && recentLine !== "None") lines.push(`• *Haal ke Updates:* ${recentLine}`);
      lines.push(
        pendingCount > 0
          ? `• *Owner Approval Queue:* ${pendingCount} updates approval ke liye pending hain.`
          : "• *Owner Approval Queue:* Sab updates clear hain (0 pending)."
      );
    }

    if (lines.length <= 1) {
      return "Abhi live summary taiyar hai — aap bol sakte hain: 'Mark Rahul present', 'Add 50 bags cement', ya 'Aaj ke business updates ka summary Hinglish mein batao'.";
    }
    return lines.join("\n");
  }

  lines.push("📊 *Live Business Operations Summary:*");
  if (focusAttendance && !isBroad) {
    if (attendanceLine) lines.push(`• *Attendance:* ${attendanceLine}`);
    if (staffLine && staffLine !== "None") lines.push(`• *Staff Status:* ${staffLine}`);
  } else if (focusStock && !isBroad) {
    if (inventoryLine && inventoryLine !== "None") lines.push(`• *Inventory Stock:* ${inventoryLine}`);
    if (lowLine) lines.push(`• *Low Stock Alerts:* ${lowLine}`);
  } else {
    if (salesLine) lines.push(`• *Total Billed Sales:* ${salesLine}`);
    if (purchasesLine) lines.push(`• *Total Purchases:* ${purchasesLine}`);
    if (expensesLine) lines.push(`• *Total Expenses:* ${expensesLine}`);
    if (attendanceLine) lines.push(`• *Attendance:* ${attendanceLine}`);
    else if (staffLine && staffLine !== "None") lines.push(`• *Staff:* ${staffLine}`);
    if (inventoryLine && inventoryLine !== "None") lines.push(`• *Stock:* ${inventoryLine}`);
    if (lowLine) lines.push(`• *Low Stock Alerts:* ${lowLine}`);
    if (recentLine && recentLine !== "None") lines.push(`• *Recent Updates:* ${recentLine}`);
    lines.push(`• *Pending Approvals:* ${pendingCount}`);
  }

  if (lines.length <= 1) {
    return "Ask me to update attendance, manage stock inward/outward, or summarize business updates in English or Hinglish.";
  }
  return lines.join("\n");
}

function mockFallbackParser<T>(prompt: string): T {
  const lower = prompt.toLowerCase();

  // 1. Market Research Dossier schema
  if (lower.includes("researchdossier") || lower.includes("market research")) {
    const cityMatch = prompt.match(/Target City\/Region:\s*"([^"]+)"/i);
    const kwMatch = prompt.match(/Target Keyword\/Material:\s*"([^"]+)"/i);
    const city = cityMatch?.[1] || "Delhi NCR";
    const kw = kwMatch?.[1] || "Building Material & Hardware";
    return {
      query: `${kw} in ${city}`,
      totalLeadsFound: 3,
      marketSummary: `Strong commercial demand for ${kw} across ${city} contractors, developers, and wholesale dealers.`,
      highIntentLeads: [
        {
          companyName: `Shree Balaji Builders & Traders`,
          category: kw,
          contactPerson: "Rajesh Agrawal",
          phone: "+91 98110 45210",
          email: "procurement@balajitraders.example.in",
          city,
          state: "India",
          source: lower.includes("indiamart") ? "indiamart" : "google_research",
          estimatedRequirement: `Bulk monthly requirement for ${kw}`,
          estimatedBudgetInr: 450000,
          leadScore: 91,
          marketInsights: "Active commercial project expansion; prefers fast 24-hour dispatch and GST billing.",
        },
        {
          companyName: `Navrang Infra & Hardware Supply`,
          category: kw,
          contactPerson: "Sandeep Verma",
          phone: "+91 98712 66320",
          email: "orders@navranginfra.example.in",
          city,
          state: "India",
          source: "google_research",
          estimatedRequirement: `Repeat wholesale stock replenishment for ${kw}`,
          estimatedBudgetInr: 280000,
          leadScore: 86,
          marketInsights: "Consistent 15-day credit buyer with reliable UPI/RTGS settlement.",
        },
        {
          companyName: `Metro Interiors & Contracting`,
          category: kw,
          contactPerson: "Ankur Mehta",
          phone: "+91 99104 77882",
          email: "purchase@metrointeriors.example.in",
          city,
          state: "India",
          source: "google_research",
          estimatedRequirement: `Project lot supply for ${kw}`,
          estimatedBudgetInr: 325000,
          leadScore: 82,
          marketInsights: "Comparing supplier quotes this week.",
        },
      ],
      recommendedAction: "Send rate quote (Estimate) on WhatsApp and schedule follow-up call within 2 hours.",
    } as unknown as T;
  }

  // 2. Meta Ads Generation schema
  if (lower.includes("metaadgenerationresult") || lower.includes("instagram reels")) {
    const assetMatch = prompt.match(/Creative Asset \/ Video:\s*"([^"]+)"/i);
    const marketMatch = prompt.match(/Target Market:\s*"([^"]+)"/i);
    const budgetMatch = prompt.match(/Daily Budget:\s*₹(\d+)/i);
    const asset = assetMatch?.[1] || "Product Showcase";
    const market = marketMatch?.[1] || "Delhi NCR";
    const budget = Number(budgetMatch?.[1]) || 2500;
    return {
      campaignName: `${asset} - ${market} Direct WhatsApp Leads`,
      adSetObjective: "MESSAGES",
      platformTargets: ["Instagram Reels", "Instagram Feed", "Facebook Feed"],
      hookOptions: [
        `Direct factory & wholesale rates in ${market} — no middleman markup!`,
        `Order verified quality material with 24-hour dispatch to your site.`,
        `Message us directly on WhatsApp for today's live wholesale rate list!`,
      ],
      primaryAdCopy: `Looking for trusted supply in ${market}? Get transparent GST billing, verified quality stock, and fast delivery directly from our godown. Tap WhatsApp below for an instant price estimate.`,
      headlineVariants: [
        "Direct Wholesale Rates — Enquire Now",
        "Fast 24-Hr Delivery + GST Billing",
        "Get Instant Quote on WhatsApp",
      ],
      callToAction: "WHATSAPP_MESSAGE",
      targetAudience: {
        locations: [market],
        ageRange: "24 - 55",
        interests: ["Construction", "Wholesale Trade", "Interior Design", "Hardware & Building Materials"],
        jobTitles: ["Business Owner", "Contractor", "Procurement Manager"],
      },
      recommendedDailyBudgetInr: budget,
      expectedCplInr: "₹140 - ₹210 per qualified WhatsApp enquiry",
      metaApiPayloadPreview: {
        objective: "OUTCOME_ENGAGEMENT",
        daily_budget: budget * 100,
        billing_event: "IMPRESSIONS",
        destination_type: "WHATSAPP",
      },
    } as unknown as T;
  }

  // 3. AI Calling Agent schema
  if (lower.includes("callsimulationresult") || lower.includes("voice calling agent")) {
    const leadMatch = prompt.match(/Prospect Name \/ Company:\s*"([^"]+)"/i);
    const phoneMatch = prompt.match(/Phone:\s*"([^"]+)"/i);
    const reqMatch = prompt.match(/Prospect Requirement:\s*"([^"]+)"/i);
    const leadName = leadMatch?.[1] || "Trade Prospect";
    const phoneNumber = phoneMatch?.[1] || "+91 98111 22334";
    const requirement = reqMatch?.[1] || "Bulk stock enquiry";
    return {
      leadName,
      phoneNumber,
      callStatus: "completed",
      callDurationSeconds: 138,
      pitchScript: `Namaste ${leadName} ji, calling from Dammerz partner supply desk regarding your requirement (${requirement}). We have ready stock available for 24-hour dispatch with full GST invoicing.`,
      transcript: `[AI Agent]: Namaste ${leadName} ji! Checking in regarding "${requirement}". Are you looking for delivery this week?\n[Prospect]: Yes, share your best rate and GST bill details on WhatsApp.\n[AI Agent]: Sure, sending our official Estimate on WhatsApp right away.`,
      leadSentiment: "highly_interested",
      aiSummary: `Spoke with ${leadName} regarding ${requirement}. Buyer requested a formal WhatsApp rate estimate and confirmed immediate requirement.`,
      nextSteps: "Create Estimate (Quotation) in Sales tab and send on WhatsApp immediately.",
    } as unknown as T;
  }

  // 4. WhatsApp Agent / Owner Console intent schema
  if (lower.includes("whatsapp ai agent") || lower.includes('classify "action"')) {
    const msgMatch = prompt.match(/Owner Message:\s*"([^"]+)"/i);
    const ownerMsg = (msgMatch?.[1] || prompt).trim();
    const ownerLower = ownerMsg.toLowerCase();
    const knownInventory = extractContextList(prompt, /-\s*Inventory Items[^:]*:\s*([^\n]+)/i);
    const knownStaff = extractContextList(prompt, /-\s*Staff[^:]*:\s*([^\n]+)/i);

    if (/approve\s+all/i.test(ownerMsg)) {
      return {
        action: "approve_all",
        replyText: "Approving all pending requests now.",
        replyMessage: "Approving all pending requests now.",
      } as unknown as T;
    }
    const appId = ownerMsg.match(/approve\s+#?(\d+)/i);
    if (appId) {
      return {
        action: "approve_id",
        targetId: Number(appId[1]),
        replyText: `Approving request #${appId[1]}.`,
        replyMessage: `Approving request #${appId[1]}.`,
      } as unknown as T;
    }

    // 4.0 Check Summary / Q&A BEFORE mutation intents so "attendance summary batao" or "stock kitna hai" never mutates data!
    if (isSummaryOrQuestionIntent(ownerMsg)) {
      const summaryText = buildLiveBusinessSummary(prompt, ownerMsg);
      return {
        action: "none",
        replyText: summaryText,
        replyMessage: summaryText,
      } as unknown as T;
    }

    // 4A. Staff Attendance Intent
    if (
      /\b(attendance|attendence|hajri|hazri|haazri|present|absent|half[\s-]*day|chutti|leave|nahi aaya|nahi aayi)\b/i.test(ownerLower)
    ) {
      const att = parseAttendanceCommand(ownerMsg, knownStaff);
      const statusWord =
        att.status === "half_day" ? "Half Day" : att.status === "absent" ? "Absent" : "Present";
      const label = att.staffName === "ALL" ? "All Staff" : att.staffName || knownStaff[0] || "Staff";
      const reply = wantsHinglishReply(ownerMsg)
        ? `${label} ki attendance "${statusWord}" mark kar di gayi hai.`
        : `Marked ${label} as ${statusWord} in your Staff Attendance register.`;
      return {
        action: "mark_attendance",
        staffName: att.staffName || knownStaff[0] || "",
        attendanceStatus: att.status,
        replyText: reply,
        replyMessage: reply,
      } as unknown as T;
    }

    // 4B-0. Staff Payment / Salary / Kharch / Theka Payment Intent
    const waMatchedStaff = matchBestFromList(ownerMsg, knownStaff);
    const waTheka = extractThekaNoFromText(ownerMsg);
    const waHasThekaWord = /\b(theka|thk)\b/i.test(ownerLower);
    const waHasStaffPayCue =
      /\b(salary|pagar|tankhwah|tankha|wages?|kharchi|peshgi|staff\s+pay|employee\s+pay|worker\s+pay)\b/i.test(
        ownerLower
      ) ||
      waHasThekaWord ||
      (Boolean(waMatchedStaff) &&
        /\b(pay|paid|payment|give|gave|send|sent|diya|diye|dedo|bheja|kharch|kharchi|adv|advance|overtime|ot|bhatta|bonus|salary|rupee|rupaye|rupaya|upi|cash|₹|rs\.?)\b/i.test(
          ownerLower
        ));
    if (waHasStaffPayCue && extractRupeeAmount(ownerMsg) > 0) {
      const todayFallback = new Date().toISOString().split("T")[0];
      const { date: paymentDate } = extractDateFromText(ownerMsg, todayFallback);
      const amt = extractRupeeAmount(ownerMsg);
      const paymentType: "salary" | "kharch" | "overtime" = /\b(kharch|kharchi|adv|advance|peshgi)\b/i.test(ownerLower)
        ? "kharch"
        : /\b(overtime|ot|bhatta|bonus)\b/i.test(ownerLower)
          ? "overtime"
          : "salary";
      const paymentMode: "CASH" | "UPI" | "BANK" = /\b(upi|gpay|phonepe|paytm)\b/i.test(ownerLower)
        ? "UPI"
        : /\b(bank|neft|imps|rtgs|account)\b/i.test(ownerLower)
          ? "BANK"
          : "CASH";
      const waFallbackName =
        ownerMsg.match(/^([A-Za-z][A-Za-z\s.]{1,30}?)\s+(?:ko|ka|ki)\b/i)?.[1]?.trim() ||
        ownerMsg.match(/\b(?:to|for)\s+([A-Za-z][A-Za-z\s.]{1,30}?)(?:\s+(?:for|salary|kharch|theka|₹|rs|\d)|$)/i)?.[1]?.trim() ||
        "";
      const targetStaff = waMatchedStaff || waFallbackName || knownStaff[0] || "Staff";
      const typeWord = waTheka.thekaNo
        ? `Theka ${waTheka.thekaNo}`
        : paymentType === "kharch"
          ? "Kharch/Advance"
          : paymentType === "overtime"
            ? "Overtime"
            : "Salary";
      const dateLbl = formatLedgerDate(paymentDate);
      const reply = wantsHinglishReply(ownerMsg)
        ? `${dateLbl}: ${targetStaff} ko ₹${amt.toLocaleString("en-IN")} (${typeWord}, ${paymentMode}) record kar diya gaya hai.`
        : `${dateLbl}: Recorded ₹${amt.toLocaleString("en-IN")} ${typeWord} (${paymentMode}) for ${targetStaff}.`;
      return {
        action: "add_staff_payment",
        staffName: targetStaff,
        paymentType,
        paymentMode,
        paymentDate,
        ...(waTheka.thekaNo ? { thekaNo: waTheka.thekaNo } : {}),
        amount: amt,
        itemsSummary: ownerMsg,
        replyText: reply,
        replyMessage: reply,
      } as unknown as T;
    }

    // 4B. Expense Intent
    if (
      /\b(expense|kharch|kharcha|rent|kiraya|tea|chai|diesel|petrol|fuel|electricity|bijli|repair|freight|bhada)\b/i.test(
        ownerLower
      )
    ) {
      const amt = extractRupeeAmount(ownerMsg);
      return {
        action: "add_expense",
        amount: amt || 500,
        itemsSummary: ownerMsg,
        replyText: `Logged expense of ₹${(amt || 500).toLocaleString("en-IN")} (${ownerMsg}).`,
        replyMessage: `Logged expense of ₹${(amt || 500).toLocaleString("en-IN")} (${ownerMsg}).`,
      } as unknown as T;
    }

    // 4C. Sale / Bill Intent (distinct from pure stock reduction)
    if (/\b(sold|sale|bikri|becha|invoice|bill)\b/i.test(ownerLower)) {
      const amt = extractRupeeAmount(ownerMsg);
      const partyMatch = ownerMsg.match(/\bto\s+([A-Za-z0-9\s.&'-]{2,40}?)(?:\s+for|\s+rs|\s+₹|$)/i);
      const partyName = partyMatch?.[1]?.trim() || "WhatsApp Customer";
      return {
        action: "add_sale",
        amount: amt || 5000,
        partyName,
        itemsSummary: ownerMsg,
        replyText: `Sale bill of ₹${(amt || 5000).toLocaleString("en-IN")} for ${partyName} logged to Sales.`,
        replyMessage: `Sale bill of ₹${(amt || 5000).toLocaleString("en-IN")} for ${partyName} logged to Sales.`,
      } as unknown as T;
    }

    // 4D. Purchase Order Intent
    if (/\b(purchase|purchased|bought|kharid|kharida|po\b)\b/i.test(ownerLower)) {
      const amt = extractRupeeAmount(ownerMsg);
      const vendorMatch = ownerMsg.match(/\bfrom\s+([A-Za-z0-9\s.&'-]{2,40}?)(?:\s+for|\s+rs|\s+₹|$)/i);
      const vendorName = vendorMatch?.[1]?.trim() || "Supplier";
      return {
        action: "add_purchase",
        amount: amt || 10000,
        partyName: vendorName,
        itemsSummary: ownerMsg,
        replyText: `Purchase order of ₹${(amt || 10000).toLocaleString("en-IN")} from ${vendorName} logged.`,
        replyMessage: `Purchase order of ₹${(amt || 10000).toLocaleString("en-IN")} from ${vendorName} logged.`,
      } as unknown as T;
    }

    // 4E. Inventory / Stock Update Intent (supports both +inward and -outward!)
    const matchedExistingItem = matchBestFromList(ownerMsg, knownInventory);
    if (
      matchedExistingItem ||
      /\b(add|stock|maal|inward|outward|deduct|remove|minus|used|issued|received|receive|aaya|aaye|mila|mili|gaya|gaye|nikala|nikaala|bags?|bori|pcs?|pieces?|nag|boxes?|peti|cartons?|tons?|kg|liters?|ltrs?|packets?|sqft|feet|rolls?|sheets?|bundles?|dozen)\b/i.test(
        ownerLower
      )
    ) {
      const inv = parseInventoryCommand(ownerMsg, knownInventory);
      const signedQty = inv.type === "outward" ? -Math.abs(inv.quantity) : Math.abs(inv.quantity);
      const verb = inv.type === "outward" ? `Deducted -${inv.quantity}` : `Added +${inv.quantity}`;
      return {
        action: "add_inventory",
        itemName: inv.item,
        quantity: signedQty,
        unit: inv.unit,
        unitCost: inv.unitCost,
        replyText: `${verb} ${inv.unit} of ${inv.item} in Inventory.`,
        replyMessage: `${verb} ${inv.unit} of ${inv.item} in Inventory.`,
      } as unknown as T;
    }

    // 4F. Conversational Q&A using Live Context lines from prompt
    const summaryReply = buildLiveBusinessSummary(prompt, ownerMsg);
    return {
      action: "none",
      replyText: summaryReply,
      replyMessage: summaryReply,
    } as unknown as T;
  }

  // 5. AI Site & Shop Chat / Employee Update fallback (ALWAYS provides responseToUser & extractedDetails!)
  const inputMatch = prompt.match(/Input:\s*"([^"]+)"/i);
  const rawInput = (inputMatch?.[1] || prompt).trim();
  const rawLower = rawInput.toLowerCase();
  const knownInventory = extractContextList(prompt, /CatalogItems:\s*([^\n]+)/i);
  const knownStaff = extractContextList(prompt, /StaffList:\s*([^\n]+)/i);

  // 5.0 Check Hinglish / English Summary or Question BEFORE creating any approval request
  if (isSummaryOrQuestionIntent(rawInput)) {
    const summaryReply = buildLiveBusinessSummary(prompt, rawInput);
    return {
      entityType: "summary",
      summary: "Business Summary",
      extractedDetails: {},
      confidence: 0.96,
      responseToUser: summaryReply,
    } as unknown as T;
  }

  const todayFallback = new Date().toISOString().split("T")[0];
  const isSimpleProfile = /AccountProfile:\s*small_local/i.test(prompt);
  const catalogForParser = knownInventory.map((name) => ({ name }));

  // 5A-01. Create / Hire New Employee or Contractor via AI Chat
  const newStaffCmd = parseCreateEmployeeCommand(rawInput, todayFallback);
  if (newStaffCmd) {
    const payDesc =
      newStaffCmd.salaryType === "theka"
        ? `Theka ₹${newStaffCmd.thekaAmount.toLocaleString("en-IN")}`
        : newStaffCmd.salaryType === "monthly"
          ? `₹${newStaffCmd.monthlySalary.toLocaleString("en-IN")}/mo`
          : `₹${newStaffCmd.dailyWage.toLocaleString("en-IN")}/day`;
    return {
      entityType: "staff_create",
      summary: `NEW STAFF: ${newStaffCmd.name} (${newStaffCmd.trade}, ${payDesc})`,
      extractedDetails: { ...newStaffCmd },
      confidence: 0.95,
      responseToUser: wantsHinglishReply(rawInput)
        ? `Naya staff ${newStaffCmd.name} (${newStaffCmd.trade}, ${payDesc}) Owner approval ke liye taiyar hai.`
        : `New employee ${newStaffCmd.name} (${newStaffCmd.trade}, ${payDesc}) staged for Owner approval.`,
    } as unknown as T;
  }

  // 5A-00. New Theka Assignment via AI Chat ("shivam ko 15000 ka naya theka sofa banane ka")
  const matchedThekaWorker = matchBestFromList(rawInput, knownStaff);
  const chatThekaRef = extractThekaNoFromText(rawInput);
  const isNewThekaIntent =
    /\b(new|naya|nayi|add)\s+(?:theka|contract)\b/i.test(rawLower) &&
    extractRupeeAmount(rawInput) > 0;
  if (isNewThekaIntent) {
    const todayFallback = new Date().toISOString().split("T")[0];
    const { date: thekaDate } = extractDateFromText(rawInput, todayFallback);
    const amt = extractRupeeAmount(rawInput);
    const nameMatch =
      rawInput.match(/^([A-Za-z][A-Za-z\s.]{1,30}?)\s+(?:ko|ka|ki)\b/i) ||
      rawInput.match(/\b(?:to|for)\s+([A-Za-z][A-Za-z\s.]{1,30}?)(?:\s+(?:new|naya|theka|₹|rs|\d)|$)/i);
    const staffName = matchedThekaWorker || nameMatch?.[1]?.trim() || "Worker";
    return {
      entityType: "staff_theka",
      summary: `${formatLedgerDate(thekaDate)} · NEW THEKA${chatThekaRef.thekaNo ? ` [${chatThekaRef.thekaNo}]` : ""}: ${staffName} — ₹${amt.toLocaleString("en-IN")}`,
      extractedDetails: {
        staffName,
        amount: amt,
        totalAmount: amt,
        thekaDate,
        ...(chatThekaRef.thekaNo ? { thekaNo: chatThekaRef.thekaNo } : {}),
        description: rawInput.slice(0, 120),
      },
      confidence: 0.94,
      responseToUser: wantsHinglishReply(rawInput)
        ? `${staffName} ke liye naya Theka ₹${amt.toLocaleString("en-IN")} Owner approval ke liye bhej diya gaya hai.`
        : `New Theka of ₹${amt.toLocaleString("en-IN")} for ${staffName} queued for Owner approval.`,
    } as unknown as T;
  }

  // 5A-00b. Prioritize Full Historical / GST Sales Bill before Expense/Pay checks when bill cues dominate
  const parsedHistoricalBill = parseHistoricalBillCommand(
    rawInput,
    catalogForParser,
    todayFallback,
    isSimpleProfile
  );
  if (
    parsedHistoricalBill &&
    (parsedHistoricalBill.clientGstin ||
      parsedHistoricalBill.clientAddress ||
      parsedHistoricalBill.clientPhone ||
      /\b(?:historical|old\s*bill|purana\s*bill|tax\s*invoice|gst\s*bill|gst\s*\d+|without\s*gst|0%\s*gst|18%\s*gst|sold|bikri|becha|customer|client|buyer)\b/i.test(
        rawLower
      ))
  ) {
    const partyLabel = parsedHistoricalBill.clientBusinessName || parsedHistoricalBill.clientName;
    const gstLabel =
      parsedHistoricalBill.gstRatePct > 0
        ? `${parsedHistoricalBill.gstRatePct}% GST`
        : "0% Non-GST";
    const statusLabel =
      parsedHistoricalBill.paymentStatus === "partial"
        ? `PARTIAL ₹${parsedHistoricalBill.paidAmount.toLocaleString("en-IN")} Paid`
        : parsedHistoricalBill.paymentStatus.toUpperCase();
    return {
      entityType: "sales",
      summary: `${formatLedgerDate(parsedHistoricalBill.billDate)} · BILL (${gstLabel}): ${partyLabel} — ₹${parsedHistoricalBill.totalAmount.toLocaleString("en-IN")} [${statusLabel}]`,
      extractedDetails: { ...parsedHistoricalBill },
      confidence: 0.96,
      responseToUser: wantsHinglishReply(rawInput)
        ? `${formatLedgerDate(parsedHistoricalBill.billDate)} ka Bill (${partyLabel}, ${gstLabel}, Total ₹${parsedHistoricalBill.totalAmount.toLocaleString("en-IN")}) Owner approval ke liye bhej diya gaya hai.`
        : `Parsed ${formatLedgerDate(parsedHistoricalBill.billDate)} bill for ${partyLabel} (${gstLabel} · Total ₹${parsedHistoricalBill.totalAmount.toLocaleString("en-IN")} · ${statusLabel}).`,
    } as unknown as T;
  }

  // 5A-0. Staff Salary / Kharch / Advance / Overtime / Theka Payment (check BEFORE site_expense!)
  const matchedPayee = matchedThekaWorker;
  const hasThekaPayCue = /\b(theka|thk)\b/i.test(rawLower) || Boolean(chatThekaRef.thekaNo);
  const hasExplicitStaffPayKeyword =
    /\b(salary|pagar|tankhwah|tankha|wages?|kharchi|peshgi|staff\s+pay(?:ment)?|employee\s+pay(?:ment)?|worker\s+pay(?:ment)?|payroll)\b/i.test(
      rawLower
    ) || hasThekaPayCue;
  const hasPayActionWithKnownStaff =
    Boolean(matchedPayee) &&
    /\b(pay|paid|payment|give|gave|send|sent|transfer|diya|diye|de\s*do|dedo|dediya|bheja|kharch|kharchi|adv|advance|overtime|ot|bhatta|bonus|salary|rupee|rupees|rupaye|rupaya|upi|cash|₹|rs\.?)\b/i.test(
      rawLower
    );
  if ((hasExplicitStaffPayKeyword || hasPayActionWithKnownStaff) && extractRupeeAmount(rawInput) > 0) {
    const todayFallback = new Date().toISOString().split("T")[0];
    const { date: paymentDate } = extractDateFromText(rawInput, todayFallback);
    const dateLbl = formatLedgerDate(paymentDate);
    const amt = extractRupeeAmount(rawInput);
    const paymentType: "salary" | "kharch" | "overtime" = /\b(kharch|kharchi|adv|advance|peshgi)\b/i.test(rawLower)
      ? "kharch"
      : /\b(overtime|ot|bhatta|bonus)\b/i.test(rawLower)
        ? "overtime"
        : "salary";
    const paymentMode: "CASH" | "UPI" | "BANK" = /\b(upi|gpay|phonepe|paytm)\b/i.test(rawLower)
      ? "UPI"
      : /\b(bank|neft|imps|rtgs|account)\b/i.test(rawLower)
        ? "BANK"
        : "CASH";
    const fallbackStaffMatch =
      rawInput.match(/\b(?:to|for)\s+([A-Za-z][A-Za-z\s.]{1,30}?)(?:\s+(?:for|salary|kharch|kharchi|advance|overtime|theka|via|by|on|₹|rs|\d)|$)/i) ||
      rawInput.match(/^([A-Za-z][A-Za-z\s.]{1,30}?)\s+(?:ko|ka|ki)\b/i);
    const cleanedFallbackName = (fallbackStaffMatch?.[1] || "")
      .replace(/\b(pay|paid|give|gave|send|sent|salary|kharch|kharchi|advance|overtime|theka|employee|staff|worker|kal|aaj|yesterday|today)\b/gi, "")
      .trim();
    const staffName = matchedPayee || cleanedFallbackName || "Staff Member";
    const thekaSuffix = chatThekaRef.thekaNo ? ` [${chatThekaRef.thekaNo}]` : "";
    const typeLabel = chatThekaRef.thekaNo
      ? `THEKA PAY${thekaSuffix}`
      : paymentType === "kharch"
        ? "KHARCH / ADVANCE"
        : paymentType === "overtime"
          ? "OVERTIME"
          : "SALARY PAY";
    const hinglish = wantsHinglishReply(rawInput);
    return {
      entityType: "staff_payment",
      summary: `${dateLbl} · ${typeLabel}: ₹${amt.toLocaleString("en-IN")} to ${staffName} (${paymentMode})`,
      extractedDetails: {
        staffName,
        paymentType,
        amount: amt,
        totalAmount: amt,
        paymentMode,
        paymentDate,
        ...(chatThekaRef.thekaNo ? { thekaNo: chatThekaRef.thekaNo, thekaNum: chatThekaRef.thekaNum } : {}),
        note: rawInput,
      },
      confidence: 0.96,
      responseToUser: hinglish
        ? `${dateLbl}: ${staffName} ke liye ₹${amt.toLocaleString("en-IN")}${chatThekaRef.thekaNo ? ` (${chatThekaRef.thekaNo})` : ""} (${paymentType === "kharch" ? "Kharch/Advance" : paymentType === "overtime" ? "Overtime" : "Salary"}, ${paymentMode}) Owner approval ke liye bhej diya gaya hai.`
        : `${dateLbl}: Parsed ₹${amt.toLocaleString("en-IN")}${thekaSuffix} ${paymentType} payment (${paymentMode}) for ${staffName}.`,
    } as unknown as T;
  }

  // 5A. Site / Shop Expense (check BEFORE inventory/sales so "tea expense 1800" or "fuel bill 500" routes properly)
  if (
    /\b(expense|kharch|kharcha|petty|rent|kiraya|tea|chai|nashta|diesel|petrol|fuel|electricity|bijli|repair|freight|bhada)\b/i.test(
      rawLower
    )
  ) {
    const amt = extractRupeeAmount(rawInput) || 500;
    return {
      entityType: "site_expense",
      summary: `EXPENSE: ₹${amt.toLocaleString("en-IN")} — ${rawInput}`,
      extractedDetails: { item: rawInput, totalAmount: amt, amount: amt },
      confidence: 0.93,
      responseToUser: `Logged expense of ₹${amt.toLocaleString("en-IN")} (${rawInput}).`,
    } as unknown as T;
  }

  // 5B. Attendance / Hajri (supports full dates + specific staff name tokens + "all staff" + headcount)
  if (
    /\b(attendance|attendence|hajri|hazri|haazri|present|absent|half[\s-]*day|chutti|leave|nahi aaya|nahi aayi|mazdoor|labor|labour)\b/i.test(
      rawLower
    )
  ) {
    const att = parseAttendanceCommand(rawInput, knownStaff);
    const statusLabel =
      att.status === "absent" ? "Absent" : att.status === "half_day" ? "Half Day" : "Present";
    const hinglish = wantsHinglishReply(rawInput);
    const subjectLabel = att.staffName === "ALL" ? (hinglish ? "sabhi staff" : "all staff") : att.staffName;
    const datePrefix = formatLedgerDate(att.attendanceDate);
    return {
      entityType: "attendance",
      summary: `${datePrefix} · ATTENDANCE (${statusLabel}): ${att.staffName || rawInput}`,
      extractedDetails: {
        ...(att.staffName ? { staffName: att.staffName } : {}),
        attendanceStatus: att.status,
        attendanceDate: att.attendanceDate,
        ...(att.dayOfMonth ? { dayOfMonth: att.dayOfMonth } : {}),
        presentCount: att.count || 1,
      },
      confidence: 0.95,
      responseToUser: att.staffName
        ? hinglish
          ? `${datePrefix}: ${subjectLabel} ki attendance (${statusLabel}) Owner approval ke liye bhej di gayi hai.`
          : `${datePrefix}: Attendance update for ${att.staffName === "ALL" ? "all staff" : att.staffName} (${statusLabel}) parsed.`
        : hinglish
          ? `${datePrefix}: Attendance update (${statusLabel}) Owner approval ke liye taiyar hai.`
          : `${datePrefix}: Attendance update parsed (${statusLabel}).`,
    } as unknown as T;
  }

  // 5C. Sales / Sold / Bikri
  if (parsedHistoricalBill || /\b(sold|sale|bikri|becha)\b/i.test(rawLower)) {
    const bill = parsedHistoricalBill || {
      clientName:
        rawInput.match(/\bto\s+([A-Za-z0-9\s.&'-]{2,40}?)(?:\s+for|\s+rs|\s+₹|\s+@|$)/i)?.[1]?.trim() ||
        "Counter / Site Customer",
      clientBusinessName: "",
      clientPhone: "",
      clientAddress: "",
      clientGstin: "",
      billDate: todayFallback,
      dueDate: todayFallback,
      itemsSummary: rawInput,
      lineItems: [],
      gstRatePct: isSimpleProfile ? 0 : 18,
      amount: extractRupeeAmount(rawInput) || 5000,
      taxGst: 0,
      totalAmount: extractRupeeAmount(rawInput) || 5000,
      paymentStatus: "unpaid" as const,
      paidAmount: 0,
      paymentMode: "CASH" as const,
    };
    const partyLabel = bill.clientBusinessName || bill.clientName;
    const gstLabel = bill.gstRatePct > 0 ? `${bill.gstRatePct}% GST` : "0% Non-GST";
    return {
      entityType: "sales",
      summary: `${formatLedgerDate(bill.billDate)} · SALE (${gstLabel}): ${partyLabel} — ₹${bill.totalAmount.toLocaleString("en-IN")}`,
      extractedDetails: { ...bill },
      confidence: 0.94,
      responseToUser: `Parsed sale of ₹${bill.totalAmount.toLocaleString("en-IN")} (${gstLabel}) for ${partyLabel} on ${formatLedgerDate(bill.billDate)}.`,
    } as unknown as T;
  }

  // 5D. Purchase Order (custom date, vendor GSTIN, items, category, partial payment & stock auto-restock)
  const parsedPo = parsePurchaseCommand(rawInput, catalogForParser, todayFallback);
  if (parsedPo) {
    return {
      entityType: "purchase_order",
      summary: `${formatLedgerDate(parsedPo.purchaseDate)} · PURCHASE: ₹${parsedPo.totalAmount.toLocaleString("en-IN")} from ${parsedPo.vendorName}`,
      extractedDetails: { ...parsedPo },
      confidence: 0.94,
      responseToUser: wantsHinglishReply(rawInput)
        ? `${formatLedgerDate(parsedPo.purchaseDate)} ki Stock Kharid (₹${parsedPo.totalAmount.toLocaleString("en-IN")}, ${parsedPo.vendorName}) Owner approval ke liye bhej di gayi hai.`
        : `Parsed purchase of ₹${parsedPo.totalAmount.toLocaleString("en-IN")} from ${parsedPo.vendorName} (${formatLedgerDate(parsedPo.purchaseDate)}).`,
    } as unknown as T;
  }

  // 5E. Inventory / Stock Inward or Outward (matches ANY known item OR ANY unit/stock keyword!)
  const matchedInv = matchBestFromList(rawInput, knownInventory);
  if (
    matchedInv ||
    /\b(stock|maal|inward|outward|out|used|use|issued|issue|deduct|remove|minus|add|receive|received|delivered|delivery|aaya|aaye|mila|mili|gaya|gaye|nikala|nikaala|bika|biki|cement|steel|sariya|bricks?|sand|ret|paint|wire|cable|pipe|tiles?|plywood|bulb|switch|bags?|bori|pcs?|pieces?|nag|boxes?|peti|cartons?|tons?|tonnes?|kg|kgs|kilo|grams?|liters?|ltrs?|ml|mtrs?|meters?|sqft|feet|ft|brass|packets?|bottles?|rolls?|sheets?|bundles?|dozen|pairs?|sets?|drums?|cans?|tray)\b/i.test(
      rawLower
    )
  ) {
    const inv = parseInventoryCommand(rawInput, knownInventory);
    const { date: stockDate } = extractDateFromText(rawInput, todayFallback);
    const summary = `${formatLedgerDate(stockDate)} · ${inv.type.toUpperCase()}: ${inv.quantity} ${inv.unit} of ${inv.item}`;
    return {
      entityType: "inventory_log",
      summary,
      extractedDetails: {
        item: inv.item,
        quantity: inv.quantity,
        unit: inv.unit,
        type: inv.type,
        date: stockDate,
        ...(inv.unitCost ? { unitCost: inv.unitCost } : {}),
      },
      confidence: 0.95,
      responseToUser: wantsHinglishReply(rawInput)
        ? `${summary} — Owner approval ke liye bhej diya gaya hai.`
        : `${summary} prepared cleanly.`,
    } as unknown as T;
  }

  // 5F. Daily Progress / Site Note fallback
  const laborMatch = rawInput.match(/\b(\d+)\b/);
  return {
    entityType: "daily_progress",
    summary: rawInput.slice(0, 140) || "Daily site progress recorded.",
    extractedDetails: { laborCount: laborMatch ? Number(laborMatch[1]) : 0, remarks: rawInput },
    confidence: 0.9,
    responseToUser: `Logged daily progress note: "${rawInput.slice(0, 80)}".`,
  } as unknown as T;
}
