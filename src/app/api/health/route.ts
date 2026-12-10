import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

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

  const geminiConfigured =
    Boolean(process.env.GEMINI_API_KEY) && !process.env.GEMINI_API_KEY?.includes("Dummy");
  const whatsappLive =
    Boolean(process.env.WHATSAPP_TOKEN) &&
    !process.env.WHATSAPP_TOKEN?.includes("TEST_") &&
    Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID) &&
    !process.env.WHATSAPP_PHONE_NUMBER_ID?.includes("TEST_");
  const payuLive =
    Boolean(process.env.PAYU_MERCHANT_KEY) &&
    !process.env.PAYU_MERCHANT_KEY?.includes("TEST_") &&
    process.env.PAYU_ENV === "prod";

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      postgresql: dbConnected ? "connected" : "offline_fallback",
      geminiAi: geminiConfigured ? "live" : "fallback",
      whatsappCloud: whatsappLive ? "meta_live" : "sandbox",
      payuGateway: payuLive ? "production" : "test_sandbox",
    },
  });
}
