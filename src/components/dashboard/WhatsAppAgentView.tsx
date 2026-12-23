"use client";

import React from "react";
import { Bot, Smartphone, Sparkles } from "lucide-react";
import { defaultBusinessProfile, MockState, UserRole } from "@/lib/data/mock-db";

export interface WhatsAppAgentViewProps {
  data: MockState;
  userRole: UserRole;
  workspaceId: string;
  whatsappSyncToPhone: boolean;
  setWhatsappSyncToPhone: React.Dispatch<React.SetStateAction<boolean>>;
  whatsappOwnerPhone: string;
  setWhatsappOwnerPhone: React.Dispatch<React.SetStateAction<string>>;
  whatsappPhoneEdited: boolean;
  setWhatsappPhoneEdited: React.Dispatch<React.SetStateAction<boolean>>;
  whatsappSaving: boolean;
  setWhatsappSaving: React.Dispatch<React.SetStateAction<boolean>>;
  whatsappSetupFeedback: { type: "success" | "warning" | "error"; text: string } | null;
  setWhatsappSetupFeedback: React.Dispatch<
    React.SetStateAction<{ type: "success" | "warning" | "error"; text: string } | null>
  >;
  whatsappGateway: { provider: "meta" | "sandbox"; verifyToken: string };
  whatsappLogs: Array<{ from: string; text: string; time: string; isOwner: boolean }>;
  setWhatsappLogs: React.Dispatch<
    React.SetStateAction<Array<{ from: string; text: string; time: string; isOwner: boolean }>>
  >;
  whatsappInput: string;
  setWhatsappInput: React.Dispatch<React.SetStateAction<string>>;
  isWhatsappAgentLoading: boolean;
  handleSendWhatsApp: (e: React.FormEvent) => void;
  totalSalesInr: number;
  pendingApprovalsCount: number;
  updateStateAndPersist: (updater: (prev: MockState) => MockState, overrideWorkspaceId?: string) => void;
  triggerMotionConfirm: (type: "approved" | "declined" | "saved" | "ai", title: string, subtitle: string) => void;
  showToast: (msg: string) => void;
}

export const WhatsAppAgentView: React.FC<WhatsAppAgentViewProps> = ({
  data,
  userRole,
  workspaceId,
  whatsappSyncToPhone,
  setWhatsappSyncToPhone,
  whatsappOwnerPhone,
  setWhatsappOwnerPhone,
  whatsappPhoneEdited,
  setWhatsappPhoneEdited,
  whatsappSaving,
  setWhatsappSaving,
  whatsappSetupFeedback,
  setWhatsappSetupFeedback,
  whatsappGateway,
  whatsappLogs,
  setWhatsappLogs,
  whatsappInput,
  setWhatsappInput,
  isWhatsappAgentLoading,
  handleSendWhatsApp,
  totalSalesInr,
  pendingApprovalsCount,
  updateStateAndPersist,
  triggerMotionConfirm,
  showToast,
}) => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950">WhatsApp AI Agent &amp; Setup</h1>
          <p className="text-xs text-slate-500 mt-1">
            Connect your WhatsApp number below, then chat with your Dammerz WhatsApp AI Agent from the app or directly from your phone.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setWhatsappSyncToPhone(!whatsappSyncToPhone)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition shadow-xs w-fit ${whatsappSyncToPhone
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-white border-slate-200 text-slate-600"
            }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{whatsappSyncToPhone ? "Deliver Replies to My WhatsApp: ON" : "Deliver Replies to My WhatsApp: OFF"}</span>
        </button>
      </div>

      {/* Owner WhatsApp Setup & Verification Card */}
      {userRole === "owner" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-950 text-sm">Connect Your WhatsApp</h3>
                <p className="text-[11px] text-slate-500">
                  Enter your WhatsApp number once and start chatting with your business AI Agent directly from WhatsApp.
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 w-fit ${(whatsappOwnerPhone || data.businessProfile?.phone)
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
            >
              <span className="w-2 h-2 rounded-full bg-current" />
              {(whatsappOwnerPhone || data.businessProfile?.phone)
                ? "WhatsApp Linked"
                : "Not Connected Yet"}
            </span>
          </div>

          <div className="grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Your WhatsApp Number (with country code)
              </label>
              <input
                type="tel"
                placeholder="e.g. +91 98112 34567"
                value={whatsappPhoneEdited ? whatsappOwnerPhone : (whatsappOwnerPhone || data.businessProfile?.phone || "")}
                onChange={(e) => {
                  setWhatsappPhoneEdited(true);
                  setWhatsappOwnerPhone(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div className="sm:col-span-7 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={whatsappSaving}
                onClick={async () => {
                  const targetPhone = (
                    whatsappPhoneEdited ? whatsappOwnerPhone : (whatsappOwnerPhone || data.businessProfile?.phone || "")
                  ).trim();
                  setWhatsappSaving(true);
                  setWhatsappSetupFeedback(null);
                  try {
                    const res = await fetch("/api/whatsapp/setup", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({
                        phone: targetPhone,
                        sendTest: true,
                        workspaceId,
                        companyName: data.businessProfile?.companyName,
                        crmStats: {
                          salesTotal: totalSalesInr,
                          inventoryCount: data.inventory.length,
                          pendingCount: pendingApprovalsCount,
                          staffCount: data.staff.length,
                        },
                      }),
                    });
                    const json = await res.json();
                    if (!res.ok && !json.savedPhone) {
                      setWhatsappSetupFeedback({ type: "error", text: json.error || "Please enter a valid 10+ digit WhatsApp number." });
                      return;
                    }
                    if (json.savedPhone) {
                      setWhatsappOwnerPhone(json.savedPhone);
                      setWhatsappPhoneEdited(false);
                      const nextProfile = { ...(data.businessProfile || defaultBusinessProfile), phone: json.savedPhone };
                      updateStateAndPersist((prev) => ({ ...prev, businessProfile: nextProfile }));
                      try {
                        localStorage.setItem("dammerz_business_profile", JSON.stringify(nextProfile));
                      } catch { }
                    }
                    if (json.welcomeMessage) {
                      setWhatsappLogs((prev) => [
                        ...prev,
                        {
                          from: "DAMMERZ WHATSAPP AGENT",
                          text: json.welcomeMessage,
                          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                          isOwner: false,
                        },
                      ]);
                    }
                    if (json.sent && json.mode === "live") {
                      setWhatsappSetupFeedback({
                        type: "success",
                        text: `Connected! Welcome message sent to ${json.savedPhone} on WhatsApp. Start chatting below or reply directly on WhatsApp!`,
                      });
                      triggerMotionConfirm("saved", "WHATSAPP CONNECTED", `Agent messaged ${json.savedPhone}`);
                    } else if (json.mode === "sandbox") {
                      setWhatsappSetupFeedback({
                        type: "success",
                        text: `Number connected (${json.savedPhone})! Your WhatsApp AI Agent just sent your live Business Management Application snapshot below — start chatting & managing business data right now.`,
                      });
                      triggerMotionConfirm("saved", "AGENT READY", `Connected ${json.savedPhone}`);
                    } else {
                      setWhatsappSetupFeedback({
                        type: "warning",
                        text: `Number saved (${json.savedPhone || targetPhone}), but WhatsApp Cloud delivery returned: ${json.error || "Check WHATSAPP_TOKEN & WHATSAPP_PHONE_NUMBER_ID in server env."}`,
                      });
                    }
                  } catch {
                    setWhatsappSetupFeedback({ type: "error", text: "Unable to connect WhatsApp right now. Please try again." });
                  } finally {
                    setWhatsappSaving(false);
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#075E54] text-white text-xs font-bold hover:bg-[#064e46] active:scale-95 transition disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{whatsappSaving ? "Connecting..." : "Connect My WhatsApp"}</span>
              </button>
            </div>
          </div>

          {whatsappSetupFeedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-semibold ${whatsappSetupFeedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : whatsappSetupFeedback.type === "warning"
                  ? "bg-amber-50 border-amber-200 text-amber-800"
                  : "bg-red-50 border-red-200 text-red-800"
                }`}
            >
              {whatsappSetupFeedback.text}
            </div>
          )}

          <details className="pt-1 text-[11px] text-slate-500">
            <summary className="cursor-pointer font-semibold hover:text-slate-800 select-none">
              Tech Team Only: Meta WhatsApp Cloud Webhook ({whatsappGateway.provider === "meta" ? "Meta Live" : "Console Agent Ready"})
            </summary>
            <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Webhook Endpoint (HTTP POST)</span>
                <span className="font-mono text-[11px] text-slate-800 break-all">
                  {typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook` : "/api/whatsapp/webhook"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const fullUrl = typeof window !== "undefined" ? `${window.location.origin}/api/whatsapp/webhook` : "/api/whatsapp/webhook";
                  navigator.clipboard?.writeText(fullUrl);
                  showToast("Webhook URL copied!");
                }}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:bg-slate-100 shrink-0"
              >
                Copy Webhook URL
              </button>
            </div>
          </details>
        </div>
      )}

      {/* Mobile Quick Prompts Horizontal Strip */}
      <div className="md:hidden flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setWhatsappInput("Aaj ke saare business updates, attendance aur stock ka summary Hinglish mein batao")}
          className="shrink-0 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-bold text-indigo-900"
        >
          🗣️ Hinglish Summary
        </button>
        <button
          type="button"
          onClick={() => setWhatsappInput("Give me today's sales, purchases & profit summary")}
          className="shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
        >
          📊 Sales Summary
        </button>
        <button
          type="button"
          onClick={() => setWhatsappInput("Which stock items are running low right now?")}
          className="shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
        >
          📦 Low Stock
        </button>
        <button
          type="button"
          onClick={() => setWhatsappInput("What requests are waiting for my approval?")}
          className="shrink-0 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
        >
          🔔 Approvals
        </button>
        <button
          type="button"
          onClick={() => setWhatsappInput("APPROVE ALL")}
          className="shrink-0 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-900"
        >
          ✅ Approve All
        </button>
      </div>

      <div className="grid md:grid-cols-12 gap-4 sm:gap-6 items-start">
        <div className="md:col-span-8 bg-[#EFEAE2] rounded-2xl border border-slate-300 shadow-md flex flex-col h-[calc(100dvh-250px)] md:h-[calc(100dvh-260px)] min-h-[370px] max-h-[560px]">
          <div className="bg-[#075E54] text-white p-3.5 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">DAMMERZ WhatsApp AI Agent</p>
                <p className="text-[10px] text-emerald-200 truncate">
                  Connected Number: {whatsappOwnerPhone || data.businessProfile?.phone || "Not configured yet"}
                </p>
              </div>
            </div>
            <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-100 border border-emerald-300/30 font-bold shrink-0">
              AI Online
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {whatsappLogs.map((log, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${log.isOwner ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-xl shadow-sm ${log.isOwner
                    ? "bg-[#DCF8C6] text-slate-900 rounded-tr-none"
                    : "bg-white text-slate-900 rounded-tl-none"
                    }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">{log.text}</p>
                  <div className="text-[9px] text-slate-500 text-right mt-1">
                    {log.time} {log.isOwner && "✓✓"}
                  </div>
                </div>
              </div>
            ))}
            {isWhatsappAgentLoading && (
              <div className="flex items-start">
                <div className="bg-white text-slate-600 px-3.5 py-2.5 rounded-xl rounded-tl-none shadow-sm text-xs flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                  <span>WhatsApp AI Agent is checking live business data...</span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSendWhatsApp} className="p-3 bg-[#F0F0F0] rounded-b-2xl flex gap-2">
            <input
              type="text"
              value={whatsappInput}
              onChange={(e) => setWhatsappInput(e.target.value)}
              placeholder="Chat with your WhatsApp AI Agent (e.g. 'Today sales?', 'APPROVE ALL', 'Low stock items?')..."
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none bg-white"
            />
            <button
              type="submit"
              disabled={isWhatsappAgentLoading || !whatsappInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#075E54] hover:bg-[#064e46] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>

        <div className="hidden md:block md:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Quick WhatsApp Agent Prompts</h3>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setWhatsappInput("Aaj ke saare business updates, attendance aur stock ka summary Hinglish mein batao")}
              className="w-full text-left p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-xs font-medium text-indigo-950 transition"
            >
              🗣️ <b>Hinglish Business Summary</b>
              <span className="block text-[11px] text-indigo-700">Sales, attendance, stock &amp; pending updates in Hinglish</span>
            </button>

            <button
              type="button"
              onClick={() => setWhatsappInput("Give me today's sales, purchases & profit summary")}
              className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition"
            >
              📊 <b>Sales &amp; Profit Summary</b>
              <span className="block text-[11px] text-slate-500">Live revenue, purchases, and gross margin</span>
            </button>

            <button
              type="button"
              onClick={() => setWhatsappInput("Which stock items are running low right now?")}
              className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition"
            >
              📦 <b>Low Stock &amp; Inventory Check</b>
              <span className="block text-[11px] text-slate-500">Check critical materials &amp; warehouse levels</span>
            </button>

            <button
              type="button"
              onClick={() => setWhatsappInput("What requests are waiting for my approval?")}
              className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition"
            >
              🔔 <b>Pending Approvals List</b>
              <span className="block text-[11px] text-slate-500">Review queued updates with their #ID</span>
            </button>

            <button
              type="button"
              onClick={() => setWhatsappInput("APPROVE ALL")}
              className="w-full text-left p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-xs font-medium text-emerald-900 transition"
            >
              ⚡ <b>APPROVE ALL</b>
              <span className="block text-[11px] text-emerald-700">Confirm all pending supervisor requests at once</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
