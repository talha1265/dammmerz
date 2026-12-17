import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  BusinessAccountType,
  BusinessProfile,
  BusinessSize,
  MockState,
  UserAccount,
  defaultBusinessProfile,
  initialMockState,
} from "@/lib/data/mock-db";
import { findWorkspaceByEmail, saveWorkspaceState } from "@/lib/db/workspace-store";
import {
  CHECKOUT_RESUME_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  hashPassword,
  signCheckoutResumeToken,
  signSessionToken,
  verifyGoogleSignupToken,
  verifyPassword,
} from "@/lib/auth";
import { sql } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      companyName?: string;
      ownerName?: string;
      email?: string;
      password?: string;
      phone?: string;
      gstin?: string;
      city?: string;
      state?: string;
      accountType?: BusinessAccountType;
      businessSize?: BusinessSize;
      subscriptionTier?: string;
      googleSignupToken?: string;
      industryCategory?: string;
      pendingPayment?: boolean;
    };

    const companyName = (body.companyName || "").trim();
    const ownerName = (body.ownerName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const googlePayload = body.googleSignupToken
      ? verifyGoogleSignupToken(body.googleSignupToken)
      : null;

    if (!companyName || !ownerName || !email) {
      return NextResponse.json(
        { success: false, error: "Business Name, Owner Name, and Email are required." },
        { status: 400 }
      );
    }

    const isGoogleVerified = Boolean(
      googlePayload && googlePayload.email.trim().toLowerCase() === email
    );

    if (!isGoogleVerified && password.length < 4) {
      return NextResponse.json(
        { success: false, error: "Please create a password (minimum 4 characters)." },
        { status: 400 }
      );
    }

    // Prevent duplicate workspace registration for an already-registered active login email,
    // while allowing seamless retry if the workspace was left pendingPayment during Checkout.
    const existing = await findWorkspaceByEmail(email);
    if (existing) {
      const existingOwner = (existing.state.users || []).find(
        (u) => u.username.trim().toLowerCase() === email
      );
      const isRetryPending =
        Boolean(body.pendingPayment) &&
        existing.state.businessProfile?.paymentStatus === "pending";
      const secretMatches =
        isGoogleVerified ||
        Boolean(existingOwner && password && verifyPassword(password, existingOwner.password));

      if (isRetryPending && secretMatches && existingOwner) {
        const cleanPhone = (body.phone || "").trim();
        const accountType: BusinessAccountType =
          body.accountType === "product_based" ? "product_based" : "service_based";
        const businessSize: BusinessSize =
          body.businessSize === "mid_enterprise" ? "mid_enterprise" : "small_local";

        const refreshedState: MockState = {
          ...existing.state,
          businessProfile: {
            ...existing.state.businessProfile,
            companyName,
            ownerName,
            phone: cleanPhone || existing.state.businessProfile.phone,
            gstin: (body.gstin || "").trim().toUpperCase(),
            city: (body.city || "").trim() || existing.state.businessProfile.city,
            state: (body.state || "").trim() || existing.state.businessProfile.state,
            accountType,
            businessSize,
            industryCategory:
              (body.industryCategory || "").trim() ||
              existing.state.businessProfile.industryCategory,
            subscriptionTier: body.subscriptionTier || existing.state.businessProfile.subscriptionTier,
          },
        };
        const savedRetry = await saveWorkspaceState(existing.workspaceId, refreshedState);
        if (sql && !savedRetry) {
          return NextResponse.json(
            { success: false, error: "Database write failed while resuming your workspace. Please try again." },
            { status: 500 }
          );
        }
        const isHttps =
          req.nextUrl.protocol === "https:" ||
          req.headers.get("x-forwarded-proto") === "https";
        const resumeToken = signCheckoutResumeToken({
          workspaceId: existing.workspaceId,
          email,
        });
        const retryRes = NextResponse.json({
          success: true,
          workspaceId: existing.workspaceId,
          pendingPayment: true,
          user: { ...existingOwner, password: "" },
          state: refreshedState,
        });
        retryRes.cookies.set(CHECKOUT_RESUME_COOKIE_NAME, resumeToken, {
          httpOnly: true,
          sameSite: "lax",
          secure: isHttps,
          path: "/",
          maxAge: 60 * 60 * 2,
        });
        return retryRes;
      }

      return NextResponse.json(
        {
          success: false,
          error: "This email is already registered to a workspace. Please Sign In instead.",
        },
        { status: 409 }
      );
    }

    const slug =
      companyName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "")
        .slice(0, 12) || "biz";
    const workspaceId = `biz_${slug}_${Date.now().toString(36)}`;
    const cleanPhone = (body.phone || "").trim();
    const accountType: BusinessAccountType =
      body.accountType === "product_based" ? "product_based" : "service_based";
    const businessSize: BusinessSize =
      body.businessSize === "mid_enterprise" ? "mid_enterprise" : "small_local";

    const rawSecret =
      password || crypto.randomBytes(24).toString("hex");
    const hashedPassword = hashPassword(rawSecret);

    const ownerUser: UserAccount = {
      id: Date.now(),
      name: ownerName,
      username: email,
      password: hashedPassword,
      role: "owner",
      assignedSite: "Head Office & All Locations",
      phone: cleanPhone,
      status: "active",
      createdAt: new Date().toISOString().split("T")[0],
    };

    const profile: BusinessProfile = {
      ...defaultBusinessProfile,
      companyName,
      ownerName,
      email,
      phone: cleanPhone,
      gstin: (body.gstin || "").trim().toUpperCase(),
      city: (body.city || "").trim() || defaultBusinessProfile.city,
      state: (body.state || "").trim() || defaultBusinessProfile.state,
      accountType,
      businessSize,
      industryCategory:
        (body.industryCategory || "").trim() ||
        (accountType === "product_based"
          ? "Retail, Hardware & Material Trading"
          : "Civil Construction & Contracting"),
      subscriptionTier: body.subscriptionTier || "tier1_2999",
      onboardingCompleted: !body.pendingPayment,
      paymentStatus: (body.pendingPayment ? "pending" : "trial") as "pending" | "trial",
    };

    const newState: MockState = {
      ...initialMockState,
      users: [ownerUser],
      businessProfile: profile,
    };

    const saved = await saveWorkspaceState(workspaceId, newState);
    if (sql && !saved) {
      return NextResponse.json(
        {
          success: false,
          error: "Could not save your workspace to the database. Please check database connectivity and try again.",
        },
        { status: 500 }
      );
    }

    const safeUser: UserAccount = {
      ...ownerUser,
      password: "",
    };

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    // During Checkout, defer login session until PayU webhook confirms payment,
    // but issue a signed checkout-resume cookie so retries after UPI/NetBanking redirects preserve form state.
    if (body.pendingPayment) {
      const resumeToken = signCheckoutResumeToken({
        workspaceId,
        email,
      });
      const pendingRes = NextResponse.json({
        success: true,
        workspaceId,
        pendingPayment: true,
        user: safeUser,
        state: newState,
      });
      pendingRes.cookies.set(CHECKOUT_RESUME_COOKIE_NAME, resumeToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 60 * 60 * 2,
      });
      return pendingRes;
    }

    const token = signSessionToken({
      id: ownerUser.id,
      name: ownerUser.name,
      username: ownerUser.username,
      role: ownerUser.role,
      assignedSite: ownerUser.assignedSite,
      workspaceId,
    });

    const res = NextResponse.json({
      success: true,
      workspaceId,
      user: safeUser,
      state: newState,
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Registration failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
