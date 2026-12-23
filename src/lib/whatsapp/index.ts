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
  private get token(): string {
    return (process.env.WHATSAPP_TOKEN || "").trim() || "TEST_WHATSAPP_TOKEN";
  }

  private get phoneId(): string {
    return (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim() || "TEST_PHONE_ID";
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
      !this.token.includes("your_whatsapp") &&
      Boolean(this.phoneId) &&
      !this.phoneId.includes("TEST_") &&
      !this.phoneId.includes("your_phone");
    return {
      provider: isMetaLive ? "meta" : "sandbox",
    };
  }

  async processIncomingMessage(msg: WhatsAppIncomingMessage, accountOwnerPhone?: string): Promise<WhatsAppResponse> {
    const ownerFlag = this.isOwner(msg.from, accountOwnerPhone);
    const text = msg.text.trim();

    const approvalMatch = text.match(/^(approve|reject)\s+(\d+)/i);
    if (approvalMatch && ownerFlag) {
      const action = approvalMatch[1].toUpperCase();
      const approvalId = approvalMatch[2];
      return {
        recipient: msg.from,
        message: `✅ Status Updated: Request #${approvalId} has been ${action === "APPROVE" ? "APPROVED and committed to live database" : "REJECTED"}.`,
        actionTaken: `${action}_${approvalId}`,
      };
    }

    const prompt = `You are the WhatsApp Executive Assistant for an Indian Construction & Business Management Application.
Sender: ${ownerFlag ? "Company Owner / Director (Authorized for live updates & financials)" : "Site Staff"}
Message: "${text}"

Return JSON:
{
  "replyMessage": "...",
  "actionIdentified": "QUERY" | "DIRECT_UPDATE" | "APPROVAL" | "GENERAL",
  "parsedEntities": {}
}`;

    const parsed = await generateGeminiJson<{
      replyMessage?: string;
      replyText?: string;
      actionIdentified?: string;
    }>(prompt);

    return {
      recipient: msg.from,
      message: parsed.replyMessage || parsed.replyText || "Your request has been received by Dammerz Business Management Application.",
      actionTaken: parsed.actionIdentified || "GENERAL",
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
    const isMetaLive = this.getGatewayInfo().provider === "meta";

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
    const isMetaLive = this.getGatewayInfo().provider === "meta";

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

  async sendOwnerConfirmation(
    toNumber: string,
    companyName: string,
    freeformWelcome: string
  ): Promise<{ sent: boolean; mode: "live" | "sandbox"; usedTemplate: boolean; error?: string }> {
    const templateName = (process.env.WHATSAPP_WELCOME_TEMPLATE || "").trim();
    const templateLang = (process.env.WHATSAPP_WELCOME_TEMPLATE_LANG || "en").trim();

    if (templateName) {
      const tplParams = templateName === "hello_world" ? [] : [companyName || "Dammerz Business Management Application"];
      const tplRes = await this.sendWhatsAppTemplate(
        toNumber,
        templateName,
        templateName === "hello_world" ? "en_US" : templateLang,
        tplParams
      );
      if (tplRes.sent) {
        await this.sendWhatsAppText(toNumber, freeformWelcome).catch(() => { });
      }
      return { sent: tplRes.sent, mode: tplRes.mode, usedTemplate: true, error: tplRes.error };
    }

    const textRes = await this.sendWhatsAppText(toNumber, freeformWelcome);
    if (textRes.sent) {
      return { sent: true, mode: textRes.mode, usedTemplate: false };
    }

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

    const alertMessage = `🚨 *DAMMERZ Business Management Application: Pending Approval Alert*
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
