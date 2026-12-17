"use client";

import React, { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Building2,
  ArrowLeft,
  CheckCircle2,
  Lock,
  CreditCard,
  QrCode,
  Zap,
  Sparkles,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import {
  calculatePlanBilling,
  SUBSCRIPTION_PLANS,
  SubscriptionTier,
} from "@/lib/payu/plans";
import { ModernSelect } from "@/components/ui/select";

function normalizeMobileInput(raw: string): string {
  let digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(-10);
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const tierKey = searchParams.get("tier") || "tier2_6999";
  const paymentFailed = searchParams.get("payment") === "failed";
  const failReason = searchParams.get("reason") || "";
  const urlError = searchParams.get("error") || "";
  const googleTokenParam = searchParams.get("google_token") || "";
  const googleEmailParam = searchParams.get("email") || "";
  const googleNameParam = searchParams.get("name") || "";
  const workspaceParam = searchParams.get("workspace") || "";
  const txnidParam = searchParams.get("txnid") || "";

  const [plans, setPlans] = useState<SubscriptionTier[]>(SUBSCRIPTION_PLANS);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>(
    SUBSCRIPTION_PLANS.find((p) => p.tierKey === tierKey) || SUBSCRIPTION_PLANS[1]
  );
  const [gatewayInfo, setGatewayInfo] = useState<{
    gatewayEnv: "test" | "prod";
    isConfigured: boolean;
    configIssue: string | null;
  }>({ gatewayEnv: "prod", isConfigured: true, configIssue: null });

  const [existingWorkspaceId, setExistingWorkspaceId] = useState<string>("");
  const [isExistingAuth, setIsExistingAuth] = useState(false);
  const [googleSignupToken, setGoogleSignupToken] = useState("");
  const [pendingTxnId, setPendingTxnId] = useState<string>(txnidParam);

  const [formData, setFormData] = useState({
    name: "",
    companyName: "",
    email: "",
    password: "",
    phone: "",
    gstin: "",
    city: "Gurugram",
    state: "Haryana",
    accountType: "product_based" as "service_based" | "product_based",
    businessSize: "small_local" as "small_local" | "mid_enterprise",
    industryCategory: "Retail, Hardware & Material Trading",
  });

  const [paymentMode, setPaymentMode] = useState<"upi" | "card" | "netbanking">("upi");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifyingTxn, setIsVerifyingTxn] = useState(false);
  const [statusStep, setStatusStep] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [verifyNotice, setVerifyNotice] = useState("");
  const [sandboxModal, setSandboxModal] = useState<{
    txnid: string;
    workspaceId: string;
    configIssue: string;
  } | null>(null);

  // Sync live server plan prices & gateway mode
  useEffect(() => {
    let cancelled = false;
    fetch("/api/payu/plans", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.success && Array.isArray(json.plans) && json.plans.length > 0) {
          setPlans(json.plans);
          setGatewayInfo({
            gatewayEnv: json.gatewayEnv === "test" ? "test" : "prod",
            isConfigured: Boolean(json.isConfigured),
            configIssue: json.configIssue || null,
          });
          const matched = json.plans.find((p: SubscriptionTier) => p.tierKey === tierKey);
          if (matched) setSelectedPlan(matched);
        }
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [tierKey]);

  useEffect(() => {
    const found = plans.find((p) => p.tierKey === tierKey);
    if (found) setSelectedPlan(found);
  }, [tierKey, plans]);

  useEffect(() => {
    if (txnidParam) setPendingTxnId(txnidParam);
  }, [txnidParam]);

  useEffect(() => {
    if (googleTokenParam && googleEmailParam) {
      setGoogleSignupToken(googleTokenParam);
      setFormData((prev) => ({
        ...prev,
        email: googleEmailParam,
        name: prev.name || googleNameParam || googleEmailParam.split("@")[0] || "",
      }));
    }
  }, [googleTokenParam, googleEmailParam, googleNameParam]);

  useEffect(() => {
    if (paymentFailed) {
      setErrorMsg(
        failReason
          ? `Payment was not completed: ${failReason}. You can retry below.`
          : "Payment failed or was cancelled at the gateway. Please try again."
      );
    } else if (urlError) {
      const errorLabels: Record<string, string> = {
        google_oauth_not_configured: "Google Sign-In is not configured on this server. Please use email and password.",
        token_exchange_failed: "Google sign-in session expired or failed. Please try again.",
        no_email_from_google: "Google did not share a verified email address.",
        server_error: "Payment or authentication service error. Please try again.",
      };
      setErrorMsg(errorLabels[urlError] || `Notice: ${urlError}`);
    }
  }, [paymentFailed, failReason, urlError]);

  // Restore pending workspace profile from sessionStorage AND server HTTP-only resume cookie on retry
  useEffect(() => {
    let cancelled = false;
    if (workspaceParam && workspaceParam !== "default") {
      setExistingWorkspaceId(workspaceParam);
    }
    try {
      const pendingTxn = sessionStorage.getItem("dammerz_pending_checkout_txnid");
      if (pendingTxn && !txnidParam) setPendingTxnId(pendingTxn);

      const pendingRaw = sessionStorage.getItem("dammerz_pending_checkout_profile");
      if (pendingRaw) {
        const p = JSON.parse(pendingRaw);
        setFormData((prev) => ({
          ...prev,
          name: prev.name || p.ownerName || "",
          companyName: prev.companyName || p.companyName || "",
          email: prev.email || p.email || "",
          phone: prev.phone || (p.phone || "").replace(/^\+91\s*/, ""),
          gstin: prev.gstin || p.gstin || "",
          city: p.city || prev.city,
          state: p.state || prev.state,
          accountType: p.accountType || prev.accountType,
          businessSize: p.businessSize || prev.businessSize,
          industryCategory: p.industryCategory || prev.industryCategory,
        }));
      }
    } catch { }

    const queryWs = workspaceParam && workspaceParam !== "default" ? `?workspace=${encodeURIComponent(workspaceParam)}` : "";
    if (paymentFailed || (workspaceParam && workspaceParam !== "default")) {
      fetch(`/api/payu/pending${queryWs}`, { cache: "no-store", credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (cancelled || !json?.success || !json.profile) return;
          if (json.workspaceId) setExistingWorkspaceId(json.workspaceId);
          const p = json.profile;
          setFormData((prev) => ({
            ...prev,
            name: prev.name || p.ownerName || "",
            companyName: prev.companyName || p.companyName || "",
            email: prev.email || p.email || "",
            phone: prev.phone || (p.phone || "").replace(/^\+91\s*/, ""),
            gstin: prev.gstin || p.gstin || "",
            city: prev.city === "Gurugram" && p.city ? p.city : prev.city,
            state: prev.state === "Haryana" && p.state ? p.state : prev.state,
            accountType: p.accountType || prev.accountType,
            businessSize: p.businessSize || prev.businessSize,
            industryCategory: p.industryCategory || prev.industryCategory,
          }));
          if (json.latestTxn?.txnid && !txnidParam) {
            setPendingTxnId(json.latestTxn.txnid);
          }
        })
        .catch(() => { });
    }
    return () => {
      cancelled = true;
    };
  }, [workspaceParam, paymentFailed, txnidParam]);

  useEffect(() => {
    // Pre-fill existing logged-in owner & business profile ONLY for non-default registered workspaces
    let cancelled = false;
    const loadSessionAndProfile = async () => {
      try {
        const storedProfileRaw = localStorage.getItem("dammerz_business_profile");
        const storedWs = localStorage.getItem("dammerz_workspace_id") || "";
        const storedProfile = storedProfileRaw ? JSON.parse(storedProfileRaw) : null;

        const sessRes = await fetch("/api/auth/session", { cache: "no-store", credentials: "include" });
        if (!cancelled && sessRes.ok) {
          const sessJson = await sessRes.json();
          const ws = sessJson.workspaceId || storedWs || "";
          if (sessJson.authenticated && sessJson.user && ws && ws !== "default") {
            setIsExistingAuth(true);
            setExistingWorkspaceId(ws);
            setFormData((prev) => ({
              ...prev,
              name: sessJson.user.name || storedProfile?.ownerName || prev.name,
              email: sessJson.user.username || storedProfile?.email || prev.email,
              companyName: storedProfile?.companyName || prev.companyName,
              phone: (storedProfile?.phone || "").replace(/^\+91\s*/, "") || prev.phone,
              gstin: storedProfile?.gstin || prev.gstin,
              city: storedProfile?.city || prev.city,
              state: storedProfile?.state || prev.state,
              accountType: storedProfile?.accountType || prev.accountType,
              businessSize: storedProfile?.businessSize || prev.businessSize,
            }));
          }
        }
      } catch { }
    };
    loadSessionAndProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const billing = calculatePlanBilling(selectedPlan.priceInr);
  const basePrice = billing.baseAmount;
  const gstAmount = billing.gstAmount;
  const totalAmount = billing.totalAmount;

  const handleVerifyPendingTxn = useCallback(async (txnToVerify?: string) => {
    const targetTxn = (txnToVerify || pendingTxnId || "").trim();
    if (!targetTxn || isVerifyingTxn) return;
    setIsVerifyingTxn(true);
    setVerifyNotice("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/payu/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          txnid: targetTxn,
          workspaceId: existingWorkspaceId || undefined,
        }),
      });
      const json = await res.json();
      if (json.success && json.verified) {
        try {
          const pendingRaw = sessionStorage.getItem("dammerz_pending_checkout_profile");
          if (pendingRaw) {
            const p = JSON.parse(pendingRaw);
            localStorage.setItem(
              "dammerz_business_profile",
              JSON.stringify({
                ...p,
                subscriptionTier: json.tier || p.subscriptionTier,
                paymentStatus: "active",
                onboardingCompleted: true,
              })
            );
            sessionStorage.removeItem("dammerz_pending_checkout_profile");
          }
          sessionStorage.removeItem("dammerz_pending_checkout_txnid");
          if (json.workspaceId) localStorage.setItem("dammerz_workspace_id", json.workspaceId);
        } catch { }
        setVerifyNotice("Payment verified with PayU! Redirecting to your active Dashboard...");
        window.location.assign(json.redirectUrl || "/dashboard?payment=success");
        return;
      }
      setErrorMsg(
        json.error ||
          `PayU status for ${targetTxn}: ${json.gatewayStatus || "not confirmed"}. If your bank debited money, wait 30 seconds and click Verify again.`
      );
    } catch {
      setErrorMsg("Unable to contact payment verification server. Please try again.");
    } finally {
      setIsVerifyingTxn(false);
    }
  }, [pendingTxnId, isVerifyingTxn, existingWorkspaceId]);

  const submitPayUForm = (paymentUrl: string, params: Record<string, string>) => {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = paymentUrl;
    Object.entries(params).forEach(([key, val]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = val;
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  };

  const handlePayUCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMsg("");
    setVerifyNotice("");

    try {
      const cleanEmail = formData.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        throw new Error("Please enter a valid Business Login Email address.");
      }
      const cleanPhone = normalizeMobileInput(formData.phone);
      const isStrictProd = gatewayInfo.gatewayEnv === "prod";
      if (isStrictProd ? !/^[6-9]\d{9}$/.test(cleanPhone) : !/^\d{10}$/.test(cleanPhone)) {
        throw new Error(
          isStrictProd
            ? "Please enter a valid 10-digit Indian mobile number (starting 6–9) for PayU UPI/OTP."
            : "Please enter a valid 10-digit phone number."
        );
      }

      let targetWorkspaceId = existingWorkspaceId || "default";

      // 1. Ensure Business Profile & Owner Account exist in PostgreSQL before payment
      if (!isExistingAuth && !existingWorkspaceId) {
        if (!googleSignupToken && (!formData.password || formData.password.length < 4)) {
          throw new Error("Please set an Owner login password (minimum 4 characters) to create your workspace.");
        }
        setStatusStep("Creating your Business Workspace...");
        const regRes = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            companyName: formData.companyName,
            ownerName: formData.name,
            email: cleanEmail,
            password: formData.password,
            googleSignupToken: googleSignupToken || undefined,
            phone: `+91 ${cleanPhone}`,
            gstin: formData.gstin,
            city: formData.city,
            state: formData.state,
            accountType: formData.accountType,
            businessSize: formData.businessSize,
            industryCategory: formData.industryCategory,
            subscriptionTier: selectedPlan.tierKey,
            pendingPayment: true,
          }),
        });

        const regData = await regRes.json();
        if (!regRes.ok || !regData.success) {
          throw new Error(regData.error || "Could not create business profile.");
        }
        targetWorkspaceId = regData.workspaceId;
        setExistingWorkspaceId(targetWorkspaceId);

        // Store pending profile only in sessionStorage — do NOT activate workspace before PayU confirms payment
        try {
          sessionStorage.setItem("dammerz_pending_checkout_profile", JSON.stringify(regData.state.businessProfile));
        } catch { }
      }

      // 2. Generate signed PayU SHA-512 hash & record initiated ledger transaction on server
      setStatusStep("Generating secure PayU SHA-512 signature...");
      const res = await fetch("/api/payu/create-hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          planTierKey: selectedPlan.tierKey,
          name: formData.name,
          email: cleanEmail,
          phone: cleanPhone,
          workspaceId: targetWorkspaceId,
          paymentMode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to initialize PayU payment gateway");
      }

      try {
        setPendingTxnId(data.params.txnid);
        sessionStorage.setItem("dammerz_pending_checkout_txnid", data.params.txnid);
      } catch { }

      // 3. Submit to real PayU gateway when merchant keys are valid, otherwise prompt Sandbox/Config sheet
      if (!data.isDemoMode) {
        setStatusStep("Redirecting to PayU India Checkout...");
        submitPayUForm(data.paymentUrl, data.params);
        return;
      }

      setIsProcessing(false);
      setStatusStep("");
      setSandboxModal({
        txnid: data.params.txnid,
        workspaceId: targetWorkspaceId,
        configIssue: data.configIssue || "PayU live/test keys are not configured.",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Payment initialization error";
      setErrorMsg(message);
      setStatusStep("");
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFC] text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition text-sm">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-slate-900" />
            <span className="font-bold text-slate-900">DAMMERZ PAYU CHECKOUT</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span
              className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                !gatewayInfo.isConfigured
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : gatewayInfo.gatewayEnv === "prod"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
              }`}
            >
              {!gatewayInfo.isConfigured
                ? "Keys Setup"
                : gatewayInfo.gatewayEnv === "prod"
                  ? "PayU Live"
                  : "PayU Test"}
            </span>
            <Lock className="w-3.5 h-3.5 text-emerald-600 hidden sm:inline" />
            <span className="hidden sm:inline">256-Bit SSL</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10 sm:py-12">
        <div className="grid md:grid-cols-12 gap-8 items-start">
          {/* Left Form */}
          <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-950">Subscription &amp; Workspace Setup</h1>
                <p className="text-xs text-slate-500 mt-1">
                  {isExistingAuth
                    ? `Upgrading signed-in workspace (${formData.email})`
                    : existingWorkspaceId
                      ? `Resuming setup for ${formData.companyName || formData.email || "your workspace"}`
                      : "Create your Business Profile & Owner login while activating your plan."}
                </p>
              </div>

              {!isExistingAuth && existingWorkspaceId && (
                <button
                  type="button"
                  onClick={() => {
                    setExistingWorkspaceId("");
                    setPendingTxnId("");
                    setErrorMsg("");
                    try {
                      sessionStorage.removeItem("dammerz_pending_checkout_profile");
                      sessionStorage.removeItem("dammerz_pending_checkout_txnid");
                    } catch { }
                    router.replace(`/checkout?tier=${encodeURIComponent(selectedPlan.tierKey)}`);
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 underline"
                >
                  Start Fresh Signup
                </button>
              )}

              {!isExistingAuth && !googleSignupToken && !existingWorkspaceId && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      companyName: "Sharma Hardware & Cement Hub",
                      name: "Rajesh Sharma",
                      email: `owner.${Date.now().toString().slice(-4)}@dammerz.in`,
                      password: "pass1234",
                      phone: "9811234567",
                      gstin: "07AABCM1234F1Z9",
                      city: "Gurugram",
                      state: "Haryana",
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>Demo Autofill</span>
                </button>
              )}
            </div>

            {!isExistingAuth && googleSignupToken && (
              <div className="mt-4 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center justify-between gap-2">
                <span>✓ Google Account Verified ({formData.email}) — finish your business details below</span>
                <button
                  type="button"
                  onClick={() => {
                    setGoogleSignupToken("");
                    setFormData((prev) => ({ ...prev, email: "" }));
                    router.replace(`/checkout?tier=${encodeURIComponent(selectedPlan.tierKey)}`);
                  }}
                  className="text-[11px] underline shrink-0"
                >
                  Change
                </button>
              </div>
            )}

            {!isExistingAuth && !googleSignupToken && !existingWorkspaceId && (
              <div className="mt-4">
                <a
                  href={`/api/auth/google?next=${encodeURIComponent(`/checkout?tier=${selectedPlan.tierKey}`)}`}
                  className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition shadow-2xs flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                  </svg>
                  <span>Continue with Google to Pre-Fill &amp; Verify Account</span>
                </a>
              </div>
            )}

            {verifyNotice && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{verifyNotice}</span>
              </div>
            )}

            {errorMsg && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 space-y-2">
                <div className="font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                {pendingTxnId && gatewayInfo.isConfigured && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-red-200/70">
                    <span className="text-[11px] text-red-800">
                      Money already deducted on UPI/Bank? Check live PayU status for{" "}
                      <code className="font-mono font-bold">{pendingTxnId}</code>:
                    </span>
                    <button
                      type="button"
                      disabled={isVerifyingTxn}
                      onClick={() => handleVerifyPendingTxn()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3 h-3 ${isVerifyingTxn ? "animate-spin" : ""}`} />
                      <span>{isVerifyingTxn ? "Checking PayU..." : "Verify Payment Status"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handlePayUCheckout} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Shop Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Malhotra Infra & Traders"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikram Malhotra"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp / Phone Number *</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      required
                      maxLength={14}
                      placeholder="9811234567"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-r-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Login Email *</label>
                  <input
                    type="email"
                    required
                    disabled={isExistingAuth || Boolean(existingWorkspaceId)}
                    placeholder="owner@yourbusiness.in"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-50"
                  />
                </div>
                {!isExistingAuth && !existingWorkspaceId ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {googleSignupToken ? "Owner Password (Optional)" : "Create Owner Password *"}
                    </label>
                    <input
                      type="password"
                      required={!googleSignupToken && !existingWorkspaceId}
                      placeholder={googleSignupToken ? "Optional backup password" : "Minimum 4 characters"}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={formData.gstin}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                      placeholder="e.g. 07AABCM1234F1Z9"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 uppercase"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                {!isExistingAuth && !existingWorkspaceId && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={formData.gstin}
                      onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                      placeholder="07AABCM..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                )}
              </div>

              {/* Business Account Type Selection */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Business CRM Account Type *
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        accountType: "product_based",
                        industryCategory: "Retail, Hardware & Material Trading",
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.accountType === "product_based"
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">🏪 Product-Based Business</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.accountType === "product_based" ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      Shops, Wholesalers, Depots. Includes Orders, POS Billing, Warehouses &amp; Stock.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        accountType: "service_based",
                        industryCategory: "Civil Construction & Contracting",
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.accountType === "service_based"
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">🏗️ Service-Based Business</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.accountType === "service_based" ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      Contractors, Builders, EPC. Focuses on Sites, Labor Hajri, DPRs &amp; Tenders.
                    </div>
                  </button>
                </div>
              </div>

              {/* Business Size Selection */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Business Size &amp; App Simplicity *
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, businessSize: "small_local" })}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.businessSize === "small_local"
                        ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">Small &amp; Growing SME (Easy Mode)</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.businessSize === "small_local" ? "text-emerald-100" : "text-slate-500"
                      }`}
                    >
                      Built for dealers, showrooms &amp; workshops — clean UI, Orders, POS, Stock &amp; Attendance.
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, businessSize: "mid_enterprise" })}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      formData.businessSize === "mid_enterprise"
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="text-xs font-bold">Mid-Size / Enterprise (Full Suite)</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        formData.businessSize === "mid_enterprise" ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      Includes Tenders, Multi-Warehouse MTN/GRN/MIS, AI Calling &amp; Meta Ads.
                    </div>
                  </button>
                </div>
              </div>

              {/* Payment Mode Selection */}
              <div className="pt-4">
                <label className="block text-xs font-semibold text-slate-700 mb-2">Preferred PayU Payment Method</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMode("upi")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMode === "upi"
                        ? "border-blue-600 bg-blue-50/50 text-blue-900 font-bold"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <QrCode className="w-5 h-5 text-blue-600" />
                    <span className="text-xs">UPI / GPay / PhonePe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode("card")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMode === "card"
                        ? "border-blue-600 bg-blue-50/50 text-blue-900 font-bold"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    <span className="text-xs">Debit / Credit Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode("netbanking")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 ${
                      paymentMode === "netbanking"
                        ? "border-blue-600 bg-blue-50/50 text-blue-900 font-bold"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Building2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs">NetBanking (All Banks)</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing || isVerifyingTxn}
                className="w-full mt-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition shadow-md flex items-center justify-center gap-2 disabled:opacity-75"
              >
                {isProcessing ? (
                  <span>{statusStep || "Connecting to PayU India..."}</span>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-400" />
                    <span>Proceed to Pay ₹{totalAmount.toLocaleString("en-IN")} via PayU</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Right Summary */}
          <div className="md:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider shrink-0">Plan Summary</h2>
                <div className="w-48">
                  <ModernSelect
                    value={selectedPlan.tierKey}
                    onChange={(e) => {
                      const found = plans.find((p) => p.tierKey === e.target.value);
                      if (found) setSelectedPlan(found);
                    }}
                    className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
                  >
                    {plans.map((p) => (
                      <option key={p.tierKey} value={p.tierKey}>
                        {p.name} (₹{p.priceInr.toLocaleString("en-IN")})
                      </option>
                    ))}
                  </ModernSelect>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 mb-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-950 text-base">{selectedPlan.name}</h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800">
                    Billed Monthly
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{selectedPlan.description}</p>
              </div>

              <div className="space-y-2 text-xs text-slate-600 border-b border-slate-100 pb-4 mb-4">
                <div className="flex justify-between">
                  <span>Subscription Base Fee:</span>
                  <span className="font-semibold text-slate-900">₹{basePrice.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST (9%) + SGST (9%):</span>
                  <span className="font-semibold text-slate-900">₹{gstAmount.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="flex justify-between items-baseline text-base font-bold text-slate-950 mb-6">
                <span>Total Amount Due:</span>
                <span className="text-2xl text-blue-700">₹{totalAmount.toLocaleString("en-IN")}</span>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-900">Included in this tier:</p>
                {selectedPlan.features.slice(0, 5).map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Instant Activation &amp; S2S Verification</p>
                <p className="mt-0.5 text-emerald-700">
                  PayU India verifies every payment via SHA-512 webhook signature and Server-to-Server Postservice API before activating your Neon PostgreSQL workspace.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Interactive PayU Sandbox / Config Notice Modal */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-950 text-base">PayU Gateway Keys Need Attention</h3>
                <p className="text-xs text-slate-600 mt-1">{sandboxModal.configIssue}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Order / Txn ID:</span>
                <span className="font-mono font-bold text-slate-900">{sandboxModal.txnid}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plan:</span>
                <span className="font-bold text-slate-900">{selectedPlan.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount (Incl. 18% GST):</span>
                <span className="font-extrabold text-blue-700">₹{totalAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Once your unmasked <code className="font-mono bg-slate-100 px-1 rounded">PAYU_MERCHANT_KEY</code> &amp;{" "}
              <code className="font-mono bg-slate-100 px-1 rounded">PAYU_MERCHANT_SALT</code> are set, clicking Pay automatically opens PayU India UPI / Card / NetBanking checkout.
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = sandboxModal;
                  setSandboxModal(null);
                  router.push(
                    `/checkout?payment=failed&tier=${encodeURIComponent(
                      selectedPlan.tierKey
                    )}&workspace=${encodeURIComponent(
                      target.workspaceId
                    )}&txnid=${encodeURIComponent(target.txnid)}&reason=Payment+cancelled+by+user`
                  );
                }}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel / Simulate Fail
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = sandboxModal;
                  setSandboxModal(null);
                  try {
                    const pendingProfile = sessionStorage.getItem("dammerz_pending_checkout_profile");
                    if (pendingProfile) {
                      localStorage.setItem("dammerz_business_profile", pendingProfile);
                      sessionStorage.removeItem("dammerz_pending_checkout_profile");
                    }
                    sessionStorage.removeItem("dammerz_pending_checkout_txnid");
                    if (target.workspaceId) {
                      localStorage.setItem("dammerz_workspace_id", target.workspaceId);
                    }
                  } catch { }
                  window.location.assign(
                    `/api/payu/webhook?status=success&tier=${encodeURIComponent(
                      selectedPlan.tierKey
                    )}&workspace=${encodeURIComponent(
                      target.workspaceId
                    )}&txnid=${encodeURIComponent(target.txnid)}`
                  );
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-sm"
              >
                Simulate Test Payment (₹{totalAmount.toLocaleString("en-IN")})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading Checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
