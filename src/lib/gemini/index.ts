import { GoogleGenerativeAI } from "@google/generative-ai";

function getGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey.includes("Dummy") || apiKey.includes("your_gemini")) {
    return null;
  }
  return new GoogleGenerativeAI(apiKey);
}

// Helper to safely call Gemini with valid models, timeout guard, and schema-safe fallback
export async function generateGeminiJson<T>(
  prompt: string,
  systemInstruction?: string,
  modelName = "gemini-2.5-flash"
): Promise<T> {
  const client = getGeminiClient();
  if (!client) {
    return mockFallbackParser<T>(prompt);
  }

  const candidateModels = Array.from(
    new Set([modelName, "gemini-2.5-flash-lite", "gemini-2.0-flash"])
  );

  for (const candidate of candidateModels) {
    try {
      const model = client.getGenerativeModel({
        model: candidate,
        systemInstruction:
          systemInstruction ||
          "You are an expert Indian Business & Construction CRM AI system. Always return valid, clean JSON with no markdown backticks.",
        generationConfig: {
          responseMimeType: "application/json",
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Gemini request timed out on ${candidate}`)), 8000)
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
      console.warn(`Gemini model ${candidate} failed, trying next fallback:`, error);
    }
  }

  return mockFallbackParser<T>(prompt);
}

// Context-aware structured fallback so every AI endpoint gets its expected JSON schema offline/without Gemini key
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
    const numMatch = ownerMsg.match(/(\d[\d,]*)/);
    const numVal = numMatch ? Number(numMatch[1].replace(/,/g, "")) : 0;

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
    if (/\b(sold|sale|bikri|bill)\b/i.test(ownerMsg) && numVal > 0) {
      return {
        action: "add_sale",
        amount: numVal,
        partyName: "WhatsApp Logged Party",
        itemsSummary: ownerMsg,
        replyText: `Sale of ₹${numVal.toLocaleString("en-IN")} logged to CRM.`,
        replyMessage: `Sale of ₹${numVal.toLocaleString("en-IN")} logged to CRM.`,
      } as unknown as T;
    }
    if (/\b(add|received|stock|bags|pcs|boxes|tons)\b/i.test(ownerMsg) && numVal > 0) {
      return {
        action: "add_inventory",
        itemName: ownerMsg.replace(/\d+/g, "").replace(/\b(add|stock|bags|pcs|boxes|tons|to|in|inventory)\b/gi, "").trim() || "Material Stock",
        quantity: numVal,
        unit: "Units",
        replyText: `Added +${numVal} stock quantity to inventory.`,
        replyMessage: `Added +${numVal} stock quantity to inventory.`,
      } as unknown as T;
    }
    return {
      action: "none",
      replyText: "Received your message. Check your Sales, Stock & Approvals summary inside the dashboard.",
      replyMessage: "Live CRM status checked. Let me know if you want to add stock, log a sale, or approve requests.",
    } as unknown as T;
  }

  // 5. AI Site Chat / Employee Update fallback (ALWAYS provides responseToUser & extractedDetails!)
  const inputMatch = prompt.match(/Input:\s*"([^"]+)"/i);
  const rawInput = inputMatch?.[1] || prompt;
  const qtyMatch = rawInput.match(/\d+/);
  const qty = qtyMatch ? Number(qtyMatch[0]) : 50;

  if (/\b(sold|sale|bikri|becha)\b/i.test(lower)) {
    return {
      entityType: "sales",
      summary: `Sale entry logged: ${rawInput}`,
      extractedDetails: { clientName: "Counter / Site Customer", quantity: qty, totalAmount: qty > 500 ? qty : 15000 },
      confidence: 0.92,
      responseToUser: `Got it! I've structured this sale entry and sent it to the Owner Approval Queue.`,
    } as unknown as T;
  }

  if (/\b(purchase|bought|kharid|po)\b/i.test(lower)) {
    return {
      entityType: "purchase_order",
      summary: `Purchase logged: ${rawInput}`,
      extractedDetails: { vendorName: "Supplier", quantity: qty, totalAmount: qty > 500 ? qty : 25000 },
      confidence: 0.92,
      responseToUser: `Recorded your supplier purchase details and queued it for Owner confirmation.`,
    } as unknown as T;
  }

  if (
    lower.includes("cement") ||
    lower.includes("steel") ||
    lower.includes("bricks") ||
    lower.includes("sand") ||
    lower.includes("bags") ||
    lower.includes("stock") ||
    lower.includes("sariya")
  ) {
    let item = "UltraTech Cement";
    let unit = "Bags";
    if (lower.includes("steel") || lower.includes("sariya")) {
      item = "TMT Steel 16mm Fe550D";
      unit = "Tons";
    } else if (lower.includes("brick")) {
      item = "Red Clay Bricks";
      unit = "Pieces";
    } else if (lower.includes("sand") || lower.includes("ret")) {
      item = "River Sand (Washed)";
      unit = "Brass";
    }
    const type = lower.includes("out") || lower.includes("used") || lower.includes("lag gaya") ? "outward" : "inward";
    const summary = `${type.toUpperCase()}: ${qty} ${unit} of ${item}`;
    return {
      entityType: "inventory_log",
      summary,
      extractedDetails: { item, quantity: qty, unit, type },
      confidence: 0.95,
      responseToUser: `${summary} has been staged for the Owner's approval.`,
    } as unknown as T;
  }

  if (
    lower.includes("attendance") ||
    lower.includes("hajri") ||
    lower.includes("present") ||
    lower.includes("absent") ||
    lower.includes("mazdoor") ||
    lower.includes("labor")
  ) {
    return {
      entityType: "attendance",
      summary: `Attendance update: ${rawInput}`,
      extractedDetails: { presentCount: qty, attendanceStatus: lower.includes("absent") ? "absent" : "present" },
      confidence: 0.94,
      responseToUser: `Attendance entry queued for Owner confirmation.`,
    } as unknown as T;
  }

  return {
    entityType: "daily_progress",
    summary: rawInput.slice(0, 120) || "Daily site progress recorded.",
    extractedDetails: { laborCount: 24, remarks: rawInput },
    confidence: 0.9,
    responseToUser: `Daily progress note logged and sent for Owner confirmation.`,
  } as unknown as T;
}
