import { generateGeminiJson } from "../gemini";

export interface WhatsAppIncomingMessage {
  from: string; // Phone number e.g. "919876543210"
  text: string;
  name?: string;
  timestamp: string;
}

export interface WhatsAppResponse {
  recipient: string;
  message: string;
  actionTaken?: string;
}

export class WhatsAppService {
  private token: string;
  private phoneId: string;

  constructor() {
    this.token = process.env.WHATSAPP_TOKEN || "TEST_WHATSAPP_TOKEN";
    this.phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID || "TEST_PHONE_ID";
  }

  isOwner(senderNumber: string, accountOwnerPhone?: string): boolean {
    const cleanSender = senderNumber.replace(/\D/g, "");
    if (cleanSender.length < 10) return false;
    const candidates = [accountOwnerPhone, process.env.WHATSAPP_OWNER_NUMBER].filter(Boolean) as string[];
    return candidates.some((num) => {
      const cleanOwner = num.replace(/\D/g, "");
      return cleanOwner.length >= 10 && cleanSender.endsWith(cleanOwner.slice(-10));
    });
  }

  getGatewayInfo(): { provider: "meta" | "sandbox" } {
    const isMetaLive =
      Boolean(this.token) &&
      !this.token.includes("TEST_") &&
      Boolean(this.phoneId) &&
      !this.phoneId.includes("TEST_");
    return {
      provider: isMetaLive ? "meta" : "sandbox",
    };
  }

  /**
   * Process incoming WhatsApp messages via Gemini AI
   */
  async processIncomingMessage(msg: WhatsAppIncomingMessage): Promise<WhatsAppResponse> {
    const isOwner = this.isOwner(msg.from);
    const text = msg.text.trim();

    const approvalMatch = text.match(/^(approve|reject)\s+(\d+)/i);
    if (approvalMatch && isOwner) {
      const action = approvalMatch[1].toUpperCase();
      const approvalId = approvalMatch[2];
      return {
        recipient: msg.from,
        message: `✅ Status Updated: Request #${approvalId} has been successfully ${action === "APPROVE" ? "APPROVED and committed to live database" : "REJECTED"}.`,
        actionTaken: `${action}_${approvalId}`,
      };
    }

    const prompt = `You are the WhatsApp Executive Assistant for an Indian Construction & Business CRM.
Sender: ${isOwner ? "Company Owner / Director (Authorized for live updates & financials)" : "Site Staff"}
Message: "${text}"

If the sender asks for data (e.g. inventory, sales, attendance, daily progress), provide a crisp, formatted WhatsApp response with emojis, INR figures, and bullet points.
Return JSON:
{
  "replyMessage": "...",
  "actionIdentified": "QUERY" | "DIRECT_UPDATE" | "APPROVAL" | "GENERAL",
  "parsedEntities": {}
}`;

    const parsed = await generateGeminiJson<{
      replyMessage: string;
      actionIdentified: string;
      parsedEntities: Record<string, unknown>;
    }>(prompt);

    return {
      recipient: msg.from,
      message: parsed.replyMessage || "Your request has been received by Dammerz CRM.",
      actionTaken: parsed.actionIdentified,
    };
  }

  async sendWhatsAppTemplate(
    toNumber: string,
    templateName: string,
    languageCode = "en",
    bodyParams: string[] = []
  ): Promise<{ sent: boolean; mode: "live" | "sandbox"; error?: string; code?: number }> {
    const cleanDigits = toNumber.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      return { sent: false, mode: "sandbox", error: "Please enter a valid 10+ digit WhatsApp number." };
    }
    const targetDigits = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
    const isMetaLive =
      Boolean(this.token) &&
      !this.token.includes("TEST_") &&
      Boolean(this.phoneId) &&
      !this.phoneId.includes("TEST_");

    if (!isMetaLive) {
      console.log(`[WhatsApp Template Sandbox to +${targetDigits}] (${templateName}):`, bodyParams);
      return { sent: true, mode: "sandbox" };
    }

    try {
      const components =
        bodyParams.length > 0
          ? [
              {
                type: "body",
                parameters: bodyParams.map((text) => ({ type: "text", text })),
              },
            ]
          : undefined;

      const res = await fetch(`https://graph.facebook.com/v20.0/${this.phoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: targetDigits,
          type: "template",
          template: {
            name: templateName,
            language: { code: languageCode },
            ...(components ? { components } : {}),
          },
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        let parsedErr = "WhatsApp Template send rejected.";
        let errCode: number | undefined;
        try {
          const errJson = JSON.parse(errText) as { error?: { message?: string; code?: number } };
          if (errJson.error?.message) parsedErr = errJson.error.message;
          if (errJson.error?.code) errCode = errJson.error.code;
        } catch { }
        return { sent: false, mode: "live", error: parsedErr, code: errCode };
      }
      return { sent: true, mode: "live" };
    } catch {
      return { sent: false, mode: "live", error: "Meta WhatsApp Template request failed." };
    }
  }

  async sendWhatsAppText(
    toNumber: string,
    textBody: string
  ): Promise<{ sent: boolean; mode: "live" | "sandbox"; error?: string; code?: number }> {
    const cleanDigits = toNumber.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      return { sent: false, mode: "sandbox", error: "Please enter a valid 10+ digit WhatsApp number with country code." };
    }
    const targetDigits = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;

    const isMetaLive =
      Boolean(this.token) &&
      !this.token.includes("TEST_") &&
      Boolean(this.phoneId) &&
      !this.phoneId.includes("TEST_");

    if (!isMetaLive) {
      console.log(`[WhatsApp Agent Sandbox Outbound to +${targetDigits}]:`, textBody);
      return { sent: true, mode: "sandbox" };
    }

    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${this.phoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: targetDigits,
          type: "text",
          text: { body: textBody },
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        console.error("Meta WhatsApp Cloud API error:", errText);
        let parsedErr = "WhatsApp Cloud API rejected the message.";
        let errCode: number | undefined;
        try {
          const errJson = JSON.parse(errText) as { error?: { message?: string; code?: number } };
          if (errJson.error?.message) parsedErr = errJson.error.message;
          if (errJson.error?.code) errCode = errJson.error.code;
        } catch { }
        return { sent: false, mode: "live", error: parsedErr, code: errCode };
      }
      return { sent: true, mode: "live" };
    } catch (err) {
      console.error("Meta WhatsApp Cloud API send failed:", err);
      return { sent: false, mode: "live", error: "Meta WhatsApp Cloud API request failed." };
    }
  }

  /**
   * Sends the initial confirmation message when an Owner connects their number.
   * Uses an approved Meta Template first (if configured) or falls back cleanly from 24h window restrictions.
   */
  async sendOwnerConfirmation(
    toNumber: string,
    companyName: string,
    freeformWelcome: string
  ): Promise<{ sent: boolean; mode: "live" | "sandbox"; usedTemplate: boolean; error?: string }> {
    const templateName = process.env.WHATSAPP_WELCOME_TEMPLATE || "";
    const templateLang = process.env.WHATSAPP_WELCOME_TEMPLATE_LANG || "en";

    if (templateName) {
      const tplParams = templateName === "hello_world" ? [] : [companyName || "Dammerz CRM"];
      const tplRes = await this.sendWhatsAppTemplate(
        toNumber,
        templateName,
        templateName === "hello_world" ? "en_US" : templateLang,
        tplParams
      );
      // Also attempt freeform snapshot if user happens to be inside a 24h window
      await this.sendWhatsAppText(toNumber, freeformWelcome).catch(() => {});
      return { sent: tplRes.sent, mode: tplRes.mode, usedTemplate: true, error: tplRes.error };
    }

    const textRes = await this.sendWhatsAppText(toNumber, freeformWelcome);
    if (textRes.sent) {
      return { sent: true, mode: textRes.mode, usedTemplate: false };
    }

    // Meta 24-hour window restriction (code 131047 or similar): fallback to Meta's default hello_world template if available
    if (textRes.code === 131047 || /re-engagement|24\s*hour|template/i.test(textRes.error || "")) {
      const fallbackTpl = await this.sendWhatsAppTemplate(toNumber, "hello_world", "en_US");
      if (fallbackTpl.sent) {
        return { sent: true, mode: fallbackTpl.mode, usedTemplate: true };
      }
      return {
        sent: false,
        mode: "live",
        usedTemplate: false,
        error: "Meta requires an approved WHATSAPP_WELCOME_TEMPLATE to message new numbers before they text you first.",
      };
    }

    return { sent: false, mode: textRes.mode, usedTemplate: false, error: textRes.error };
  }

  /**
   * Send WhatsApp notification to the Owner for pending approvals
   */
  async sendPendingApprovalNotification(
    requestId: number,
    siteName: string,
    submitterName: string,
    summary: string,
    accountOwnerPhone?: string
  ): Promise<boolean> {
    const targetOwner =
      accountOwnerPhone && accountOwnerPhone.replace(/\D/g, "").length >= 10
        ? accountOwnerPhone
        : process.env.WHATSAPP_OWNER_NUMBER || "";

    if (!targetOwner || targetOwner.replace(/\D/g, "").length < 10) {
      return false;
    }

    const alertMessage = `🚨 *DAMMERZ CRM: Pending Approval Alert*
*Site/Shop:* ${siteName}
*Submitted By:* ${submitterName}
*Summary:* ${summary}
*Request ID:* #${requestId}

Reply *APPROVE ${requestId}* to confirm or *REJECT ${requestId}* to decline.`;

    const res = await this.sendWhatsAppText(targetOwner, alertMessage);
    return res.sent;
  }
}

export const whatsappService = new WhatsAppService();
