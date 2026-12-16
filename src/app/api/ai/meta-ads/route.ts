import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";
import { runMetaAdsAgent } from "@/lib/agents/meta-ads";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromRequest(req);
    if (sql && !session) {
      return NextResponse.json({ success: false, error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const body = await req.json();
    const { videoTitle, prompt, city, dailyBudget } = body;

    const adResult = await runMetaAdsAgent(
      videoTitle || "Site Drone Tour - 120 Acre Luxury Township Foundation",
      prompt || "Generate high-converting Instagram Reels ad targeting real estate investors and contractors looking for premium construction quality in Delhi NCR",
      city || "Delhi NCR, Gurugram, Noida",
      Number(dailyBudget) || 2500
    );

    return NextResponse.json({
      success: true,
      adResult,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
