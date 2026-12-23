import { NextRequest, NextResponse } from "next/server";
import { whatsappService } from "@/lib/whatsapp";
import { getSessionFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { loadWorkspaceState, saveWorkspaceState, upsertPhoneRoute } from "@/lib/db/workspace-store";
import { initialMockState } from "@/lib/data/mock-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get("workspace") || "default";
  const session = getSessionFromRequest(req);
  const isAuthorizedOwner = Boolean(
    session && session.role === "owner" && (session.workspaceId || "default") === workspaceId
  );

  if (sql && workspaceId !== "default" && (!session || (session.workspaceId || "default") !== workspaceId)) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const gateway = whatsappService.getGatewayInfo();
  const state = await loadWorkspaceState(workspaceId);
  return NextResponse.json(
    {
      provider: gateway.provider,
      savedOwnerPhone: isAuthorizedOwner || workspaceId === "default" ? state?.businessProfile?.phone || "" : "",
      verifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
      ...(isAuthorizedOwner
        ? { verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "dammerz_secure_webhook_verify_token" }
        : {}),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, sendTest = false, workspaceId = "default", companyName, crmStats } = body as {
      phone?: string;
      sendTest?: boolean;
      workspaceId?: string;
      companyName?: string;
      crmStats?: {
        salesTotal?: number;
        inventoryCount?: number;
        pendingCount?: number;
        staffCount?: number;
      };
    };

    const session = getSessionFromRequest(req);
    if (sql) {
      if (!session || session.role !== "owner" || (session.workspaceId || "default") !== workspaceId) {
        return NextResponse.json(
          { success: false, error: "Forbidden: only the logged-in workspace Owner can bind a WhatsApp number." },
          { status: 403 }
        );
      }
    }

    const rawPhone = (phone || "").trim();
    const digits = rawPhone.replace(/\D/g, "");
    if (digits.length < 10) {
      return NextResponse.json(
        { success: false, error: "Enter a valid 10+ digit WhatsApp number (with country code, e.g. +91 98112 34567)." },
        { status: 400 }
      );
    }

    const formattedPhone = rawPhone.startsWith("+")
      ? rawPhone
      : digits.length === 10
      ? `+91 ${digits}`
      : `+${digits}`;

    const existing = (await loadWorkspaceState(workspaceId)) || initialMockState;
    const updatedState = {
      ...existing,
      businessProfile: {
        ...existing.businessProfile,
        phone: formattedPhone,
      },
      users: (existing.users || []).map((u) =>
        u.role === "owner" ? { ...u, phone: formattedPhone } : u
      ),
    };
    const dbSaved = await saveWorkspaceState(workspaceId, updatedState);
    await upsertPhoneRoute(formattedPhone, workspaceId, "owner");

    const gateway = whatsappService.getGatewayInfo();
    const bizName = companyName || updatedState.businessProfile?.companyName || "Dammerz Business Management Application";
    const salesTotal = crmStats?.salesTotal ?? updatedState.sales.reduce((a, s) => a + s.totalAmount, 0);
    const invCount = crmStats?.inventoryCount ?? updatedState.inventory.length;
    const pendingCount = crmStats?.pendingCount ?? updatedState.approvalQueue.filter((q) => q.status === "pending").length;
    const staffCount = crmStats?.staffCount ?? updatedState.staff.length;

    const welcomeMessage = `👋 *Welcome to ${bizName} WhatsApp AI Agent!*

Your number (${formattedPhone}) is now connected.

📊 *Live Snapshot:*
• Sales: ₹${salesTotal.toLocaleString("en-IN")}
• Inventory Items: ${invCount}
• Staff: ${staffCount}
• Pending Approvals: ${pendingCount}

💬 *Reply anytime to chat or operate your Business Management Application:*
• "Today's sales and low stock?"
• "Add 50 bags cement to stock"
• "Log sale of ₹5000 to Sharma Traders"
• "Mark Suresh present today"
• "APPROVE ALL"`;

    if (!sendTest) {
      return NextResponse.json({
        success: true,
        savedPhone: formattedPhone,
        dbSaved,
        provider: gateway.provider,
        welcomeMessage,
      });
    }

    const sendRes = await whatsappService.sendOwnerConfirmation(formattedPhone, bizName, welcomeMessage);

    return NextResponse.json({
      success: sendRes.sent,
      savedPhone: formattedPhone,
      dbSaved,
      provider: gateway.provider,
      mode: sendRes.mode,
      sent: sendRes.sent,
      usedTemplate: sendRes.usedTemplate,
      error: sendRes.error,
      welcomeMessage,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to setup WhatsApp number";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
