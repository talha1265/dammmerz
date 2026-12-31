"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Package,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  UserPlus,
} from "lucide-react";
import type {
  BusinessAccountType,
  BusinessSize,
  UserAccount,
} from "@/lib/data/mock-db";

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu & Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export interface RegistrationFormState {
  companyName: string;
  ownerName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  city: string;
  state: string;
  gstin: string;
  accountType: BusinessAccountType;
  businessSize: BusinessSize;
}

export interface AuthPortalViewProps {
  authTab: "login" | "register";
  setAuthTab: React.Dispatch<React.SetStateAction<"login" | "register">>;
  loginUsername: string;
  setLoginUsername: React.Dispatch<React.SetStateAction<string>>;
  loginPassword: string;
  setLoginPassword: React.Dispatch<React.SetStateAction<string>>;
  loginError: string;
  setLoginError: React.Dispatch<React.SetStateAction<string>>;
  loginLoading: boolean;
  showLoginPassword: boolean;
  setShowLoginPassword: React.Dispatch<React.SetStateAction<boolean>>;
  googleSignupToken: string;
  setGoogleSignupToken: React.Dispatch<React.SetStateAction<string>>;
  authErrorParam: string | null;
  authEmailParam: string | null;
  regForm: RegistrationFormState;
  setRegForm: React.Dispatch<React.SetStateAction<RegistrationFormState>>;
  regLoading: boolean;
  workspaceId: string;
  availableUsers: UserAccount[];
  handleLogin: (e: React.FormEvent) => Promise<void> | void;
  handleRegisterBusiness: (e: React.FormEvent) => Promise<void> | void;
}

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const AuthPortalView: React.FC<AuthPortalViewProps> = ({
  authTab,
  setAuthTab,
  loginUsername,
  setLoginUsername,
  loginPassword,
  setLoginPassword,
  loginError,
  setLoginError,
  loginLoading,
  showLoginPassword,
  setShowLoginPassword,
  googleSignupToken,
  setGoogleSignupToken,
  authErrorParam,
  authEmailParam,
  regForm,
  setRegForm,
  regLoading,
  workspaceId,
  availableUsers,
  handleLogin,
  handleRegisterBusiness,
}) => {
  const [showRegPassword, setShowRegPassword] = useState(false);

  const cleanPhoneDigits = regForm.phone.replace(/\D/g, "");
  const phoneInvalid =
    regForm.phone.trim().length > 0 &&
    (cleanPhoneDigits.length < 10 || cleanPhoneDigits.length > 15);
  const cleanGstin = regForm.gstin.trim().toUpperCase();
  const gstinInvalid = cleanGstin.length > 0 && !GSTIN_PATTERN.test(cleanGstin);
  const passwordsMismatch =
    !googleSignupToken &&
    regForm.confirmPassword.length > 0 &&
    regForm.password !== regForm.confirmPassword;
  const passwordTooShort =
    !googleSignupToken && regForm.password.length > 0 && regForm.password.length < 6;

  const googleErrorText =
    authErrorParam === "google_not_configured"
      ? "Google OAuth keys are missing in .env / Vercel. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
      : authErrorParam === "google_unregistered"
        ? `Google email (${authEmailParam || ""}) is not registered yet. Switch to Create Account to launch your workspace.`
        : authErrorParam === "account_disabled"
          ? "This login has been disabled by the Owner. Contact your workspace administrator."
          : authErrorParam
            ? "Google sign-in failed. Verify your Google OAuth Authorized Redirect URI."
            : "";

  const displayError = loginError || googleErrorText;

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_top_left,_#ecfdf5_0%,_#f4f6fa_42%,_#eef2ff_100%)] flex items-center justify-center p-3 sm:p-6 antialiased overflow-x-clip">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-[0_24px_70px_rgba(15,23,42,0.12)] border border-slate-200/80 bg-white">
        {/* Left Brand & Value Column (Desktop Showcase + Mobile Compact Header) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white p-5 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-14 -top-14 w-48 h-48 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none" />
          <div className="absolute -left-12 -bottom-12 w-44 h-44 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

          <div className="relative space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
                <Building2 className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight leading-none">
                  DAMMERZ
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 mt-1">
                  Business Management Application
                </div>
              </div>
            </Link>

            <div className="hidden lg:block space-y-2 pt-2">
              <h2 className="text-2xl font-extrabold tracking-tight leading-snug">
                One Workspace for Billing, Stock, Staff &amp; GST Reports.
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                Built for Indian shop owners, wholesalers, manufacturers, and contractors with real multi-device cloud persistence.
              </p>
            </div>
          </div>

          <div className="hidden lg:space-y-3 lg:block relative">
            {[
              {
                icon: <BarChart3 className="w-4 h-4 text-emerald-400" />,
                title: "GST-Ready Billing & GSTR-1 CSV",
                desc: "Cash, UPI, Partial Paid & Udhar bills with instant CGST/SGST export.",
              },
              {
                icon: <Package className="w-4 h-4 text-amber-300" />,
                title: "Multi-Rate Stock & Purchases",
                desc: "Separate rate lots, FIFO deductions, and 1-tap low stock alerts.",
              },
              {
                icon: <Smartphone className="w-4 h-4 text-sky-300" />,
                title: "Staff Hajri, Theka & WhatsApp AI",
                desc: "Track per-theka payments, attendance, and approve team logs on WhatsApp.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 p-3 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Scrypt Password + Encrypted Session</span>
            </span>
            <Link href="/" className="text-slate-300 hover:text-white underline-offset-2 hover:underline">
              ← Home
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-center space-y-5 min-w-0">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
              {authTab === "login"
                ? "Sign In to Your Business"
                : "Create Business Workspace"}
            </h1>
            <p className="text-xs text-slate-500">
              {authTab === "login"
                ? "Sign in with your Owner, Manager, Site Engineer, or Staff credentials."
                : "Set up your company profile, login password, and GST settings in under 1 minute."}
            </p>
          </div>

          {/* Auth Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab("login");
                setLoginError("");
              }}
              className={`py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 ${
                authTab === "login"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab("register");
                setLoginError("");
              }}
              className={`py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 ${
                authTab === "register"
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {displayError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="space-y-1 min-w-0">
                <p className="break-words">{displayError}</p>
                {authErrorParam === "google_not_configured" && typeof window !== "undefined" && (
                  <p className="text-[10px] font-mono text-rose-600 break-all">
                    Callback URI: {window.location.origin}/api/auth/google/callback
                  </p>
                )}
              </div>
            </div>
          )}

          {authTab === "register" ? (
            <form onSubmit={handleRegisterBusiness} className="space-y-3.5 text-xs">
              {googleSignupToken ? (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 font-semibold flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate">Google Verified: {regForm.email}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGoogleSignupToken("");
                      setRegForm((prev) => ({ ...prev, email: "" }));
                    }}
                    className="text-[11px] font-bold underline shrink-0"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <a
                  href="/api/auth/google?mode=register"
                  className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition shadow-2xs flex items-center justify-center gap-2.5 active:scale-[0.99]"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                  </svg>
                  <span>Continue Faster with Google</span>
                </a>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Business / Shop Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    type="text"
                    placeholder="e.g. Sharma Hardware & Paints"
                    value={regForm.companyName}
                    onChange={(e) =>
                      setRegForm({ ...regForm, companyName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Owner Full Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    type="text"
                    placeholder="e.g. Rajesh Sharma"
                    value={regForm.ownerName}
                    onChange={(e) =>
                      setRegForm({ ...regForm, ownerName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Owner Email (Login ID) *
                  </label>
                  <input
                    required
                    type="email"
                    disabled={Boolean(googleSignupToken)}
                    placeholder="rajesh@sharmatraders.in"
                    value={regForm.email}
                    onChange={(e) =>
                      setRegForm({ ...regForm, email: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-slate-100 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    WhatsApp Number (Optional)
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98XXXXXXXX"
                    value={regForm.phone}
                    onChange={(e) =>
                      setRegForm({ ...regForm, phone: e.target.value })
                    }
                    className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                      phoneInvalid
                        ? "border-rose-300 focus:ring-rose-500"
                        : "border-slate-200 focus:ring-emerald-600"
                    }`}
                  />
                  {phoneInvalid && (
                    <span className="text-[10px] text-rose-600 font-semibold mt-0.5 block">
                      Enter a valid 10–15 digit phone number.
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {googleSignupToken ? "Backup Password (Optional)" : "Create Password *"}
                  </label>
                  <div className="relative">
                    <input
                      required={!googleSignupToken}
                      type={showRegPassword ? "text" : "password"}
                      minLength={googleSignupToken ? undefined : 6}
                      placeholder={googleSignupToken ? "Optional backup password" : "Min 6 characters"}
                      value={regForm.password}
                      onChange={(e) =>
                        setRegForm({ ...regForm, password: e.target.value })
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 pr-10 font-medium ${
                        passwordTooShort
                          ? "border-amber-300 focus:ring-amber-500"
                          : "border-slate-200 focus:ring-slate-900"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((v) => !v)}
                      aria-label={showRegPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordTooShort && (
                    <span className="text-[10px] text-amber-700 font-semibold mt-0.5 block">
                      Minimum 6 characters required.
                    </span>
                  )}
                </div>

                {!googleSignupToken && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Confirm Password *
                    </label>
                    <input
                      required
                      type={showRegPassword ? "text" : "password"}
                      placeholder="Re-enter password"
                      value={regForm.confirmPassword}
                      onChange={(e) =>
                        setRegForm({ ...regForm, confirmPassword: e.target.value })
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-medium ${
                        passwordsMismatch
                          ? "border-rose-300 focus:ring-rose-500"
                          : "border-slate-200 focus:ring-slate-900"
                      }`}
                    />
                    {passwordsMismatch && (
                      <span className="text-[10px] text-rose-600 font-semibold mt-0.5 block">
                        Passwords do not match.
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Lucknow"
                    value={regForm.city}
                    onChange={(e) =>
                      setRegForm({ ...regForm, city: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State (GST Supply)</label>
                  <select
                    value={regForm.state}
                    onChange={(e) =>
                      setRegForm({ ...regForm, state: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="07AABCM1234F1Z9"
                    value={regForm.gstin}
                    onChange={(e) =>
                      setRegForm({ ...regForm, gstin: e.target.value.toUpperCase() })
                    }
                    className={`w-full px-3 py-2 rounded-xl border bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 font-mono uppercase ${
                      gstinInvalid
                        ? "border-rose-300 focus:ring-rose-500"
                        : "border-slate-200 focus:ring-slate-900"
                    }`}
                  />
                  {gstinInvalid && (
                    <span className="text-[10px] text-rose-600 font-semibold mt-0.5 block">
                      Enter valid 15-character GSTIN.
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Business Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRegForm({ ...regForm, accountType: "product_based" })
                      }
                      className={`p-2.5 rounded-xl border text-left transition ${
                        regForm.accountType === "product_based"
                          ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1">
                        <Store className="w-3.5 h-3.5 shrink-0" />
                        <span>Shop / Stock</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Bills, POS &amp; Goods</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRegForm({ ...regForm, accountType: "service_based" })
                      }
                      className={`p-2.5 rounded-xl border text-left transition ${
                        regForm.accountType === "service_based"
                          ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1">
                        <HardHat className="w-3.5 h-3.5 shrink-0" />
                        <span>Contractor</span>
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">Sites &amp; Tenders</div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Interface Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setRegForm({ ...regForm, businessSize: "small_local" })
                      }
                      className={`p-2.5 rounded-xl border text-left transition ${
                        regForm.businessSize === "small_local"
                          ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-bold">Easy SME</div>
                      <div className="text-[10px] opacity-85 mt-0.5">Simple &amp; Fast</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRegForm({ ...regForm, businessSize: "mid_enterprise" })
                      }
                      className={`p-2.5 rounded-xl border text-left transition ${
                        regForm.businessSize === "mid_enterprise"
                          ? "bg-indigo-700 text-white border-indigo-700 shadow-xs"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-bold">Enterprise</div>
                      <div className="text-[10px] opacity-85 mt-0.5">Full ERP &amp; AI</div>
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={regLoading || passwordsMismatch || gstinInvalid || phoneInvalid}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 text-white font-extrabold text-sm hover:from-emerald-800 hover:to-teal-800 transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {regLoading ? "Creating Workspace..." : "Create Account & Open Dashboard"}
                </span>
                {!regLoading && <ArrowRight className="w-4 h-4" />}
              </button>

              <div className="text-center pt-1">
                <Link
                  href="/checkout"
                  className="text-[11px] font-semibold text-indigo-700 hover:underline"
                >
                  Want a paid AI subscription? Checkout via PayU Gateway →
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Email or Staff Username
                </label>
                <input
                  required
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. owner@dammerz.in or supervisor@dammerz.in"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    required
                    type={showLoginPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm pr-10 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 rounded-xl bg-slate-950 text-white font-extrabold text-sm hover:bg-slate-800 transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99]"
              >
                <KeyRound className="w-4 h-4" />
                <span>{loginLoading ? "Signing In..." : "Sign In to Workspace"}</span>
              </button>

              <div className="relative py-1 flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                  Or
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              <a
                href="/api/auth/google"
                className="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition shadow-2xs flex items-center justify-center gap-2.5 active:scale-[0.99]"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
                <span>Continue with Google</span>
              </a>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-2 text-[11px] text-slate-600">
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  <b>Staff / Engineers:</b> Ask your Business Owner for the username &amp; password created in <i>Staff Passwords (Team Logins)</i>.
                </span>
              </div>

              {workspaceId === "default" &&
                !availableUsers.some(
                  (u) => u.password === "__HASHED__" || u.password.startsWith("scrypt$")
                ) && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Demo Workspace Accounts
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto pr-1">
                      {availableUsers
                        .filter((u) => u.status === "active")
                        .map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              setLoginUsername(u.username);
                              setLoginPassword("");
                              setLoginError("Enter the password for this account above to sign in.");
                            }}
                            className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition text-left"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {u.name}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono truncate">
                                {u.username}
                              </div>
                            </div>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                                u.role === "owner"
                                  ? "bg-slate-900 text-white"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                              }`}
                            >
                              {u.role.replace("_", " ")}
                            </span>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
