"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Smartphone,
  Bot,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Package,
  Users,
  FileSpreadsheet,
  PhoneCall,
  Video,
  ShieldCheck,
  Globe2,
  ChevronRight,
} from "lucide-react";
import { SUBSCRIPTION_PLANS, SubscriptionTier } from "@/lib/payu/plans";

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<"operations" | "whatsapp" | "approval" | "agents">("operations");
  const [plans, setPlans] = useState<SubscriptionTier[]>(SUBSCRIPTION_PLANS);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/payu/plans", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.success && Array.isArray(json.plans) && json.plans.length > 0) {
          setPlans(json.plans);
        }
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FBFBFC] text-slate-900 font-sans">
      {/* 1. Header / Navbar */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-white/85 border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-sm shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">DAMMERZ</span>
              <span className="hidden sm:inline-flex text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium border border-blue-200 whitespace-nowrap">
                BUSINESS MANAGEMENT APPLICATION
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" onClick={() => setActiveTab("operations")} className="hover:text-slate-900 transition">Features</a>
            <a href="#features" onClick={() => setActiveTab("approval")} className="hover:text-slate-900 transition">AI Human-in-Loop</a>
            <a href="#features" onClick={() => setActiveTab("whatsapp")} className="hover:text-slate-900 transition">WhatsApp Sync</a>
            <a href="#features" onClick={() => setActiveTab("agents")} className="hover:text-slate-900 transition">AI Agents</a>
            <a href="#pricing" className="hover:text-slate-900 transition">Pricing Plans</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/dashboard"
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:text-slate-900 transition hidden sm:inline-block"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard?auth_mode=register"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 active:scale-95 transition shadow-sm whitespace-nowrap"
            >
              <span>Create Account</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-14 sm:pt-16 sm:pb-20 md:pt-24 md:pb-28 border-b border-slate-200/60 bg-gradient-to-b from-white via-slate-50/50 to-[#FBFBFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-800 mb-5 sm:mb-6">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Built for Indian Contractors, Shopkeepers &amp; Builders</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-950 max-w-4xl mx-auto leading-[1.15]">
            Complete Business Management Application with{" "}
            <span className="bg-gradient-to-r from-blue-700 via-indigo-600 to-slate-900 bg-clip-text text-transparent">
              Two-Way WhatsApp &amp; Autonomous AI Agents
            </span>
          </h1>

          <p className="mt-4 sm:mt-6 text-sm sm:text-lg lg:text-xl text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
            Manage multi-site sales, purchases, inventory, labor wages, tenders, and site engineers.
            Engineers submit logs via AI chat; owners review and approve before database updates, or control everything directly over WhatsApp.
          </p>

          <div className="mt-7 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <a
              href="#pricing"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-slate-900 text-white text-sm sm:text-base font-semibold hover:bg-slate-800 active:scale-[0.98] transition shadow-md flex items-center justify-center gap-2"
            >
              Explore Subscription Tiers
              <ChevronRight className="w-4 h-4" />
            </a>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white text-slate-800 text-sm sm:text-base font-semibold border border-slate-300 hover:bg-slate-50 active:scale-[0.98] transition shadow-sm flex items-center justify-center gap-2"
            >
              <Bot className="w-5 h-5 text-indigo-600" />
              Open Interactive Application
            </Link>
          </div>

          {/* Quick Value Badges */}
          <div className="mt-10 sm:mt-12 pt-7 sm:pt-8 border-t border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-4xl mx-auto text-left">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Per-Site Inventory</p>
                <p className="text-xs text-slate-500">Cement, Steel, RMC & Sand</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">WhatsApp Two-Way</p>
                <p className="text-xs text-slate-500">Query & update from phone</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Staged AI Approval</p>
                <p className="text-xs text-slate-500">Owner confirms all updates</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-50 text-purple-700">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Multi-Agent Workspace</p>
                <p className="text-xs text-slate-500">IndiaMART, Caller & Meta Ads</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Interactive Architecture Tabs */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">Designed for the Real World</h2>
          <p className="text-3xl font-extrabold text-slate-950 sm:text-4xl">
            Everything your construction & contracting business requires
          </p>
          <p className="mt-3 text-slate-600">
            From ground-level site supervision to high-level multi-crore procurement, tenders, and AI growth.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl bg-slate-200/60 max-w-2xl mx-auto mb-12">
          <button
            onClick={() => setActiveTab("operations")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === "operations" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Site Operations & Staff
          </button>
          <button
            onClick={() => setActiveTab("approval")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === "approval" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            AI Staged Approval
          </button>
          <button
            onClick={() => setActiveTab("whatsapp")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === "whatsapp" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Owner WhatsApp Console
          </button>
          <button
            onClick={() => setActiveTab("agents")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === "agents" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            AI Multi-Agent Workspace
          </button>
        </div>

        {/* Tab Content Display */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          {activeTab === "operations" && (
            <div className="grid md:grid-cols-3 gap-8">
              <div className="border border-slate-100 p-6 rounded-xl bg-slate-50/50">
                <div className="w-12 h-12 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                  <Package className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Per-Site Inventory</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Track stock per site in native units (Tons, Bags, Brass, Sq.ft). Log inward chalans, outward consumption, and get automatic low-stock notifications.
                </p>
                <ul className="text-xs text-slate-500 space-y-1.5">
                  <li>• Automatic reorder thresholds for cement & steel</li>
                  <li>• Site-to-site material transfers</li>
                  <li>• Vendor delivery tracking with GST challans</li>
                </ul>
              </div>

              <div className="border border-slate-100 p-6 rounded-xl bg-slate-50/50">
                <div className="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                  <Users className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Staff & Labor Attendance</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Supervisors log daily wage masons, bar-benders, helpers, and monthly engineers. Auto-computes weekly labor payments and advance balances.
                </p>
                <ul className="text-xs text-slate-500 space-y-1.5">
                  <li>• Daily wages vs Monthly staff salary ledger</li>
                  <li>• Subcontractor gang attendance tracking</li>
                  <li>• Overtime and half-day wage formulas</li>
                </ul>
              </div>

              <div className="border border-slate-100 p-6 rounded-xl bg-slate-50/50">
                <div className="w-12 h-12 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center mb-4">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Sales, Purchases & Tenders</h3>
                <p className="text-sm text-slate-600 mb-4">
                  Manage client invoicing with GST (18%), vendor POs, and tender tracking for CPWD, NHAI, and private developers with EMD deadlines.
                </p>
                <ul className="text-xs text-slate-500 space-y-1.5">
                  <li>• Client payment milestones and receivable alerts</li>
                  <li>• Vendor quotation comparison sheets</li>
                  <li>• Tender technical and financial bid tracking</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === "approval" && (
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold mb-4 border border-amber-200">
                  <ShieldCheck className="w-4 h-4" />
                  Owner Quality Control
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Site Staff Input Via AI — Owner Confirms Before Database Write
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  Engineers and supervisors speak or type in natural language or Hinglish (e.g., <i>&quot;Aaj 200 bags cement receive hua and 15 masons the&quot;</i>).
                  Google Gemini extracts entities, verifies unit consistency, and queues it in the <b>Owner Approval Queue</b>.
                  No corrupted data or unverified expenditures ever enter your primary database.
                </p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">AI Entity Extraction</p>
                      <p className="text-xs text-slate-500">Gemini converts free-text voice/chat notes into clean JSON records.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">One-Tap Confirmation</p>
                      <p className="text-xs text-slate-500">Owner approves in one click on the dashboard or simply by replying to WhatsApp.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 text-white rounded-xl p-6 font-mono text-xs shadow-lg">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-slate-400">
                  <span>AI Parsing Pipeline</span>
                  <span className="text-emerald-400">Status: STAGED_PENDING_CONFIRMATION</span>
                </div>
                <div className="mt-4 space-y-3">
                  <p className="text-slate-400">// Raw Engineer Input via AI Bot:</p>
                  <p className="text-amber-300 bg-slate-800/80 p-3 rounded-lg">
                    &quot;Aaj site pe 200 bags UltraTech cement receive hua Shree Ji se challan number 4410&quot;
                  </p>
                  <p className="text-slate-400">// Gemini Structured Staged Record:</p>
                  <div className="bg-slate-950 p-4 rounded-lg text-emerald-300">
                    {`{
  "entityType": "inventory_log",
  "item": "UltraTech Cement",
  "quantity": 200,
  "unit": "Bags",
  "type": "inward",
  "challanNo": "4410",
  "vendor": "Shree Ji Suppliers",
  "confidenceScore": 0.98,
  "requiresOwnerConfirmation": true
}`}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "whatsapp" && (
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-4 border border-emerald-200">
                  <Smartphone className="w-4 h-4" />
                  Meta WhatsApp Cloud API
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">
                  Your Entire Business in Your Pocket on WhatsApp
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  Company owners don&apos;t always have time to log into web dashboards. With our two-way WhatsApp integration,
                  you can ask questions, get instant site summaries, approve purchases, and directly log data on the go.
                </p>
                <div className="space-y-3 text-sm text-slate-700">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-semibold text-slate-900">Query Metrics:</span> &quot;What is today&apos;s cement stock and active labor at Gurugram site?&quot;
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-semibold text-slate-900">Direct Update:</span> &quot;Add 15 tons 16mm sariya received at Sector 150 site.&quot;
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="font-semibold text-slate-900">Instant Approval:</span> Reply <code>APPROVE 1001</code> to commit a supervisor&apos;s request to the database.
                  </div>
                </div>
              </div>

              {/* WhatsApp Mock Chat UI */}
              <div className="max-w-sm mx-auto w-full bg-[#EFEAE2] rounded-2xl p-4 shadow-md border border-slate-300">
                <div className="bg-[#075E54] text-white p-3 rounded-t-xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                    DM
                  </div>
                  <div>
                    <p className="text-xs font-bold">DAMMERZ Business Management Assistant</p>
                    <p className="text-[10px] text-emerald-200">Online • Live Sync</p>
                  </div>
                </div>
                <div className="p-3 space-y-3 text-xs">
                  <div className="bg-white p-2.5 rounded-lg rounded-tl-none shadow-sm max-w-[85%]">
                    <p className="font-bold text-red-600">🚨 Pending Approval #1001</p>
                    <p className="text-slate-700 mt-1">Site: Apex Green Valley</p>
                    <p className="text-slate-700">Inward: +200 Bags UltraTech Cement</p>
                    <p className="text-[10px] text-slate-500 mt-1">Reply APPROVE 1001 to confirm</p>
                  </div>
                  <div className="bg-[#DCF8C6] p-2.5 rounded-lg rounded-tr-none shadow-sm max-w-[85%] ml-auto text-right">
                    <p className="text-slate-900 font-semibold">APPROVE 1001</p>
                    <span className="text-[9px] text-slate-500">11:42 AM ✓✓</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg rounded-tl-none shadow-sm max-w-[85%]">
                    <p className="text-slate-900 font-medium">✅ Request #1001 approved and committed to live database.</p>
                    <p className="text-[10px] text-slate-500 mt-1">Inventory updated: Current stock is now 480 bags.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "agents" && (
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border border-slate-200 bg-gradient-to-b from-blue-50/40 to-white">
                <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center mb-4">
                  <Globe2 className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">Agent 1</div>
                <h4 className="text-base font-bold text-slate-900 mb-2">Market Research Agent</h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Researches high-intent real estate projects, developers, and commercial contractors across Google and IndiaMART.
                  Synthesizes contact dossiers with requirement specs.
                </p>
                <div className="text-[11px] font-semibold text-slate-700 bg-white p-2.5 rounded border border-slate-200">
                  Included in all plans (₹{plans[0].priceInr.toLocaleString("en-IN")}+)
                </div>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-gradient-to-b from-emerald-50/40 to-white">
                <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center mb-4">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">Agent 2</div>
                <h4 className="text-base font-bold text-slate-900 mb-2">AI Calling Agent</h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Takes leads from research, drafts customized conversational sales scripts in professional English/Hindi,
                  conducts calls, logs transcripts, and classifies buyer interest.
                </p>
                <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-100/60 p-2.5 rounded border border-emerald-200">
                  Included in Growth (₹{plans[1].priceInr.toLocaleString("en-IN")}+)
                </div>
              </div>

              <div className="p-6 rounded-xl border border-slate-200 bg-gradient-to-b from-purple-50/40 to-white">
                <div className="w-10 h-10 rounded-lg bg-purple-600 text-white flex items-center justify-center mb-4">
                  <Video className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-purple-700 uppercase tracking-wider mb-1">Agent 3</div>
                <h4 className="text-base font-bold text-slate-900 mb-2">AI Meta Ads Manager</h4>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Just provide a site video or drone tour and a prompt. The AI generates scroll-stopping reel hooks, primary ad copy,
                  and targets Indian builders and investors on Instagram.
                </p>
                <div className="text-[11px] font-semibold text-purple-800 bg-purple-100/60 p-2.5 rounded border border-purple-200">
                  Included in Enterprise (₹{plans[2].priceInr.toLocaleString("en-IN")})
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Pricing / Subscription Plans (PayU India Integrated) */}
      <section id="pricing" className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Transparent India Pricing</span>
            <h2 className="text-3xl font-extrabold text-slate-950 sm:text-4xl mt-2">
              Choose the Plan for Your Business Scale
            </h2>
            <p className="mt-3 text-slate-600">
              Integrated with <b>PayU India</b> supporting UPI, NetBanking, and corporate credit cards. Instant activation.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto items-stretch">
            {plans.map((plan) => {
              const isPopular = plan.badge === "Most Popular";
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl bg-white border p-8 flex flex-col justify-between transition-all duration-200 ${isPopular
                      ? "border-blue-600 shadow-xl ring-2 ring-blue-600/20 scale-[1.02]"
                      : "border-slate-200 shadow-sm hover:shadow-md"
                    }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-bold shadow-sm">
                      {plan.badge}
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
                    <p className="mt-2 text-xs text-slate-500 leading-relaxed min-h-[36px]">
                      {plan.description}
                    </p>

                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-slate-950">₹{plan.priceInr.toLocaleString("en-IN")}</span>
                      <span className="text-sm font-medium text-slate-500">{plan.period}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">+ 18% GST Applicable</p>

                    <div className="mt-8 pt-6 border-t border-slate-100 space-y-3">
                      <p className="text-xs font-bold text-slate-900 uppercase tracking-wider">What&apos;s Included:</p>
                      {plan.features.map((feat, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 pt-6">
                    <Link
                      href={`/checkout?tier=${plan.tierKey}`}
                      className={`w-full py-3 rounded-xl text-center text-sm font-semibold transition block shadow-sm ${isPopular
                          ? "bg-blue-600 hover:bg-blue-700 text-white"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                        }`}
                    >
                      Subscribe with PayU India
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Secure Payment Assurance */}
          <div className="mt-12 text-center text-xs text-slate-500 flex items-center justify-center gap-6 flex-wrap">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Secured by PayU India
            </span>
            <span>•</span>
            <span>Supports UPI (Google Pay, PhonePe, Paytm)</span>
            <span>•</span>
            <span>GST Invoicing Provided</span>
            <span>•</span>
            <span>Cancel Anytime</span>
          </div>
        </div>
      </section>

      {/* 5. Footer */}
      <footer className="border-t border-slate-200 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-slate-900" />
            <span className="font-bold text-slate-900">DAMMERZ</span>
            <span>— Business Management Application</span>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="hover:text-slate-900 transition">Interactive Application</Link>
            <a href="#pricing" className="hover:text-slate-900 transition">Pricing</a>
            <a href="mailto:support@dammerz.in" className="hover:text-slate-900 transition">Support</a>
          </div>

          <p className="text-xs text-slate-400">
            © 2026 Dammerz Technologies Pvt Ltd. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
