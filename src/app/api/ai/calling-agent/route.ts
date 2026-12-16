import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { runAiCallingAgent } from "@/lib/agents/calling-agent";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (sql && !session) {
      return NextResponse.json({ success: false, error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const body = await req.json();
    const { leadName, phone, requirement, offering } = body;

    const callResult = await runAiCallingAgent(
      leadName || "Shree Balaji Developers",
      phone || "+91 98111 22334",
      requirement || "Needs 250 tons structural steel and RMC",
      offering || "Direct manufacturer supply, GST compliance, 24-hr site delivery"
    );

    return NextResponse.json({
      success: true,
      callResult,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
