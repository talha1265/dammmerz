import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { payu } from "@/lib/payu";
import { getGeminiConfigStatus } from "@/lib/gemini";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbConnected = false;
  try {
    if (sql) {
      await sql`SELECT 1`;
      dbConnected = true;
    }
  } catch {
    dbConnected = false;
  }

  const geminiConfigured = getGeminiConfigStatus().configured;
  const whatsappLive =
    Boolean(process.env.WHATSAPP_TOKEN) &&
    !process.env.WHATSAPP_TOKEN?.includes("TEST_") &&
    Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID) &&
    !process.env.WHATSAPP_PHONE_NUMBER_ID?.includes("TEST_");
  const payuLive = payu.isConfigured() && !payu.isTestEnv();

  return NextResponse.json(
    {
      status: "ok",
      timestamp: new Date().toISOString(),
      services: {
        postgresql: dbConnected ? "connected" : "offline_fallback",
        geminiAi: geminiConfigured ? "live" : "fallback",
        whatsappCloud: whatsappLive ? "meta_live" : "sandbox",
        payuGateway: payuLive ? "production" : payu.isConfigured() ? "test_mode" : "test_sandbox",
        authSecret: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET)
          ? "configured"
          : "dev_fallback",
      },
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
