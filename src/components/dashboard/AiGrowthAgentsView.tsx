"use client";

import React from "react";
import { ArrowRight, Phone, PhoneCall, Play, Search, Send, Sparkles, Square, Video } from "lucide-react";
import { ResearchDossier } from "@/lib/agents/market-research";
import { CallSimulationResult } from "@/lib/agents/calling-agent";
import { MetaAdGenerationResult } from "@/lib/agents/meta-ads";
import { SUBSCRIPTION_PLANS } from "@/lib/payu/plans";
import { DashboardViewKey } from "@/components/dashboard/DashboardModals";

export interface AiGrowthAgentsViewProps {
  agentTab: "research" | "calling" | "meta_ads";
  setAgentTab: React.Dispatch<React.SetStateAction<"research" | "calling" | "meta_ads">>;
  researchKeyword: string;
  setResearchKeyword: React.Dispatch<React.SetStateAction<string>>;
  researchCity: string;
  setResearchCity: React.Dispatch<React.SetStateAction<string>>;
  includeIndiaMart: boolean;
  setIncludeIndiaMart: React.Dispatch<React.SetStateAction<boolean>>;
  isResearchLoading: boolean;
  handleRunMarketResearch: () => void;
  researchDossier: ResearchDossier | null;
  callLeadName: string;
  setCallLeadName: React.Dispatch<React.SetStateAction<string>>;
  callLeadPhone: string;
  setCallLeadPhone: React.Dispatch<React.SetStateAction<string>>;
  isCallLoading: boolean;
  handleRunCallingAgent: () => void;
  callResult: CallSimulationResult | null;
  isCallAudioActive: boolean;
  setIsCallAudioActive: React.Dispatch<React.SetStateAction<boolean>>;
  setWhatsappLogs: React.Dispatch<
    React.SetStateAction<Array<{ from: string; text: string; time: string; isOwner: boolean }>>
  >;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  videoTitle: string;
  setVideoTitle: React.Dispatch<React.SetStateAction<string>>;
  adBudget: number;
  setAdBudget: React.Dispatch<React.SetStateAction<number>>;
  adPrompt: string;
  setAdPrompt: React.Dispatch<React.SetStateAction<string>>;
  isMetaLoading: boolean;
  handleRunMetaAds: () => void;
  metaAdResult: MetaAdGenerationResult | null;
}

export const AiGrowthAgentsView: React.FC<AiGrowthAgentsViewProps> = ({
  agentTab,
  setAgentTab,
  researchKeyword,
  setResearchKeyword,
  researchCity,
  setResearchCity,
  includeIndiaMart,
  setIncludeIndiaMart,
  isResearchLoading,
  handleRunMarketResearch,
  researchDossier,
  callLeadName,
  setCallLeadName,
  callLeadPhone,
  setCallLeadPhone,
  isCallLoading,
  handleRunCallingAgent,
  callResult,
  isCallAudioActive,
  setIsCallAudioActive,
  setWhatsappLogs,
  setActiveView,
  videoTitle,
  setVideoTitle,
  adBudget,
  setAdBudget,
  adPrompt,
  setAdPrompt,
  isMetaLoading,
  handleRunMetaAds,
  metaAdResult,
}) => {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Autonomous Multi-Agent Workspace
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950">AI Growth &amp; Outreach Agents</h1>
          <p className="text-xs text-slate-500 mt-1">
            Market Research (Google + IndiaMART) → AI Voice Calling Outreach → Meta Video Ads Generation.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl">
          <button
            onClick={() => setAgentTab("research")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${agentTab === "research" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            1. Market Research (₹{SUBSCRIPTION_PLANS[0].priceInr.toLocaleString("en-IN")}+)
          </button>
          <button
            onClick={() => setAgentTab("calling")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${agentTab === "calling" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            2. AI Caller (₹{SUBSCRIPTION_PLANS[1].priceInr.toLocaleString("en-IN")}+)
          </button>
          <button
            onClick={() => setAgentTab("meta_ads")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${agentTab === "meta_ads" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            3. Meta Ads Agent (₹{SUBSCRIPTION_PLANS[2].priceInr.toLocaleString("en-IN")})
          </button>
        </div>
      </div>

      {/* TAB 1: MARKET RESEARCH AGENT */}
      {agentTab === "research" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-950 mb-1">
              Agent 1: Google Search &amp; IndiaMART Lead Dossier Generator
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Extracts verified high-intent contractors, commercial builders, and material demand in your region.
            </p>

            <div className="grid sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Industry / Keyword</label>
                <input
                  type="text"
                  value={researchKeyword}
                  onChange={(e) => setResearchKeyword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target City / State</label>
                <input
                  type="text"
                  value={researchCity}
                  onChange={(e) => setResearchCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={includeIndiaMart}
                    onChange={(e) => setIncludeIndiaMart(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-0"
                  />
                  <span>Include IndiaMART B2B Integration</span>
                </label>
                <button
                  onClick={handleRunMarketResearch}
                  disabled={isResearchLoading}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800 transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isResearchLoading ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 animate-spin text-amber-300" />
                      <span>Scanning Google &amp; IndiaMART...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Execute Market Research Agent</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
              {researchDossier ? "Generated Market Research Dossier" : "Market Research Leads"}
            </h3>

            {researchDossier ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 text-xs text-blue-900">
                  <p className="font-bold mb-1">Executive Market Summary:</p>
                  <p className="leading-relaxed">{researchDossier.marketSummary}</p>
                  <p className="font-bold mt-2">Recommended Sales Action: {researchDossier.recommendedAction}</p>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {researchDossier.highIntentLeads.map((lead, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">
                            {lead.source.replace("_", " ")}
                          </span>
                          <span className="text-xs font-bold text-emerald-700">
                            Lead Score: {lead.leadScore}/100
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-950 text-sm mt-2">{lead.companyName}</h4>
                        <p className="text-xs text-slate-500">Contact: {lead.contactPerson} • {lead.city}</p>
                        <p className="text-xs text-slate-700 mt-2 bg-white p-2.5 rounded-lg border border-slate-200">
                          Requirement: {lead.estimatedRequirement}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1"><Phone className="w-3 h-3 text-slate-500" /> {lead.phone}</span>
                        <button
                          onClick={() => {
                            setCallLeadName(`${lead.companyName} (${lead.contactPerson})`);
                            setCallLeadPhone(lead.phone);
                            setAgentTab("calling");
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition flex items-center gap-1"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span>Queue in AI Caller</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                Click &quot;Execute Market Research Agent&quot; above to discover active builders and high-intent material requirements.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI CALLING AGENT */}
      {agentTab === "calling" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-950 mb-1">
              Agent 2: Autonomous AI Voice Outreach Agent (India Telephony)
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Calls prospects discovered from research, pitches your offering in Hindi/English, answers pricing/GST questions, and scores sentiment.
            </p>

            <div className="grid sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Lead Name</label>
                <input
                  type="text"
                  value={callLeadName}
                  onChange={(e) => setCallLeadName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={callLeadPhone}
                  onChange={(e) => setCallLeadPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="flex flex-col justify-end">
                <button
                  onClick={handleRunCallingAgent}
                  disabled={isCallLoading}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isCallLoading ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 animate-spin" />
                      <span>AI Calling in Progress...</span>
                    </>
                  ) : (
                    <>
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Launch Autonomous Call</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {callResult ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    Call Record: {callResult.leadName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Duration: {callResult.callDurationSeconds}s • Status: Completed • India PSTN Gateway
                  </p>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                  Sentiment: {callResult.leadSentiment}
                </span>
              </div>

              {/* Live Telephony Audio Wave Player */}
              <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCallAudioActive(!isCallAudioActive)}
                    className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 flex items-center justify-center font-bold shadow-md transition"
                  >
                    {isCallAudioActive ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                  </button>
                  <div>
                    <p className="text-xs font-bold text-slate-100 flex items-center gap-2">
                      <span>Telephony Audio Stream (Hindi/English AI Pitch)</span>
                      {isCallAudioActive && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] animate-pulse">
                          PLAYING
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Prospect: {callResult.leadName} • +91 Phone Line
                    </p>
                  </div>
                </div>

                {/* Animated Equalizer Waveform */}
                <div className="flex items-center gap-1 h-6">
                  {[40, 75, 100, 60, 90, 45, 80, 95, 55, 85, 30, 70].map((h, idx) => (
                    <span
                      key={idx}
                      className={`w-1 rounded-full bg-emerald-400 transition-all duration-300 ${isCallAudioActive ? "animate-pulse" : "opacity-30"
                        }`}
                      style={{ height: isCallAudioActive ? `${h}%` : "30%" }}
                    />
                  ))}
                </div>

                <span className="font-mono text-xs text-slate-300 font-semibold shrink-0">
                  {isCallAudioActive ? "00:28" : "00:00"} / 01:15
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <p className="font-bold text-slate-800 mb-1">Sales Pitch Used:</p>
                  <p className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-700">
                    {callResult.pitchScript}
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-800 mb-1">Verbatim Call Dialogue Transcript:</p>
                  <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono leading-relaxed whitespace-pre-line">
                    {callResult.transcript}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-emerald-900">Next Action Item:</p>
                    <p className="text-emerald-800 mt-0.5">
                      {callResult.nextSteps}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setWhatsappLogs((prev) => [
                        ...prev,
                        {
                          from: "+91 98112 34567 (Owner)",
                          text: `Sending Official Rate Card & GST Quotation to ${callResult.leadName} (${callResult.phoneNumber || callLeadPhone}): 400 Tons Fe550D TMT Steel @ ₹54,500/Ton + 18% GST. Delivery: 24 Hours.`,
                          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                          isOwner: true,
                        },
                        {
                          from: "DAMMERZ AI BOT",
                          text: `✅ WhatsApp PDF Quotation & Test Certificate delivered to ${callResult.phoneNumber || callLeadPhone}. Lead status updated to: Quotation Sent.`,
                          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                          isOwner: false,
                        },
                      ]);
                      setActiveView("whatsapp");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold shadow-sm hover:bg-emerald-800 transition flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send WhatsApp Quotation</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
              Enter a prospect name and phone number above to simulate the autonomous AI outreach caller.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AI META ADS AGENT */}
      {agentTab === "meta_ads" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-950 mb-1">
              Agent 3: Autonomous Meta Ads Engine (Instagram Reels &amp; Facebook)
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              Give a video/drone asset and prompt → Generates scroll-stopping hooks, high-converting copy, and audience targeting ready for Meta Graph API.
            </p>

            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Video Asset / Drone Tour Title</label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Ad Budget (INR)</label>
                  <input
                    type="number"
                    value={adBudget}
                    onChange={(e) => setAdBudget(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Creative Prompt &amp; Target Audience Goal</label>
                <textarea
                  rows={3}
                  value={adPrompt}
                  onChange={(e) => setAdPrompt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <button
                onClick={handleRunMetaAds}
                disabled={isMetaLoading}
                className="py-3 px-6 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isMetaLoading ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>Synthesizing Meta Ad Campaign...</span>
                  </>
                ) : (
                  <>
                    <Video className="w-3.5 h-3.5" />
                    <span>Generate &amp; Launch Instagram Ads Campaign</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {metaAdResult ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[10px] font-bold text-purple-700 px-2 py-0.5 rounded bg-purple-50 border border-purple-200">
                    Instagram Reels &amp; Stories Campaign
                  </span>
                  <h3 className="font-bold text-slate-950 text-base mt-2">
                    {metaAdResult.campaignName}
                  </h3>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                  Active &amp; Optimized
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <p className="font-bold text-slate-900">3-Second Video Reel Hooks (Scroll Stoppers):</p>
                  <div className="space-y-2">
                    {metaAdResult.hookOptions.map((hook, i) => (
                      <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-800">
                        {hook}
                      </div>
                    ))}
                  </div>

                  <div className="pt-2">
                    <p className="font-bold text-slate-900 mb-1">Target Audience Parameters:</p>
                    <p className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-600">
                      {JSON.stringify(metaAdResult.targetAudience, null, 2)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="font-bold text-slate-900">Primary Ad Copy (Caption):</p>
                  <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-line">
                    {metaAdResult.primaryAdCopy}
                  </p>

                  <div className="pt-2">
                    <p className="font-bold text-slate-900 mb-1">Meta Graph API Payload Preview:</p>
                    <div className="p-3.5 rounded-xl bg-slate-900 text-purple-300 font-mono text-[11px] overflow-x-auto">
                      {JSON.stringify(metaAdResult.metaApiPayloadPreview, null, 2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Instagram Reels & Stories Mobile Mockup */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-950 via-slate-950 to-indigo-950 text-white border border-purple-900/50 shadow-inner">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400 animate-ping" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-purple-200">
                      Live Instagram Reels &amp; Stories Ad Mockup
                    </h4>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                    Aspect Ratio 9:16
                  </span>
                </div>

                <div className="grid md:grid-cols-12 gap-6 items-center">
                  {/* Phone Mockup Frame */}
                  <div className="md:col-span-5 mx-auto w-64 bg-slate-950 rounded-3xl p-3 shadow-2xl border-2 border-slate-700">
                    <div className="relative rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 h-96 flex flex-col justify-between p-3.5 overflow-hidden">
                      <div className="flex items-center justify-between z-10">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-purple-600 flex items-center justify-center font-bold text-[10px]">
                            DM
                          </div>
                          <div>
                            <p className="text-[11px] font-bold text-white leading-none">dammerz_infra</p>
                            <p className="text-[9px] text-slate-400 leading-none mt-0.5">Sponsored</p>
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-semibold">
                          Follow
                        </span>
                      </div>

                      <div className="my-auto text-center z-10">
                        <div className="inline-block p-2.5 rounded-xl bg-purple-600/90 text-white font-black text-xs shadow-lg backdrop-blur-sm transform -rotate-1 border border-purple-400">
                          ⚡ {metaAdResult.hookOptions[0] || "Build Faster. Save 18%."}
                        </div>
                      </div>

                      <div className="z-10 space-y-2">
                        <p className="text-[10px] text-slate-200 line-clamp-2 leading-relaxed">
                          {metaAdResult.primaryAdCopy}
                        </p>
                        <div className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-center text-[11px] font-bold shadow-md cursor-pointer flex items-center justify-center gap-1.5">
                          <span>Send WhatsApp Message</span>
                          <ArrowRight className="w-3 h-3" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Campaign Target Spec Card */}
                  <div className="md:col-span-7 space-y-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-purple-300 font-bold mb-1">Target Geographies &amp; Audiences:</p>
                      <p className="text-slate-300 leading-relaxed">
                        Delhi NCR, Gurugram, Noida, Bengaluru • Civil Structural Contractors, Commercial Developers, Project Directors (Age 28-60)
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                      <div>
                        <p className="text-purple-300 font-bold">Daily Ad Spend:</p>
                        <p className="text-xl font-extrabold text-white">₹{adBudget.toLocaleString("en-IN")}/day</p>
                      </div>
                      <div className="text-right">
                        <p className="text-purple-300 font-bold">Est. Reach:</p>
                        <p className="text-emerald-400 font-mono font-bold">18,500 - 32,000 views</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
              Provide a video asset name and prompt above to generate complete Instagram Reels hooks and targeting copy.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

