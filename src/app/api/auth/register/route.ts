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
  SESSION_COOKIE_NAME,
  hashPassword,
  signSessionToken,
  verifyGoogleSignupToken,
} from "@/lib/auth";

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

    // Prevent duplicate workspace registration for an already-registered login email
    const existing = await findWorkspaceByEmail(email);
    if (existing) {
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

    await saveWorkspaceState(workspaceId, newState);

    const safeUser: UserAccount = {
      ...ownerUser,
      password: "",
    };

    // During Checkout, defer login session until PayU webhook confirms payment
    if (body.pendingPayment) {
      return NextResponse.json({
        success: true,
        workspaceId,
        pendingPayment: true,
        user: safeUser,
        state: newState,
      });
    }

    const token = signSessionToken({
      id: ownerUser.id,
      name: ownerUser.name,
      username: ownerUser.username,
      role: ownerUser.role,
      assignedSite: ownerUser.assignedSite,
      workspaceId,
    });

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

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
