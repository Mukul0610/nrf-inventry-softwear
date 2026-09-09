import { NextResponse } from "next/server";

export async function GET() {
  const checks: Record<string, string> = {};

  // 1. Check env vars
  checks.NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ set" : "❌ MISSING";
  checks.NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✅ set" : "❌ MISSING";
  checks.DATABASE_URL = process.env.DATABASE_URL ? "✅ set" : "❌ MISSING";
  checks.NODE_ENV = process.env.NODE_ENV || "not set";

  // 2. Show database host/port from DATABASE_URL (redact credentials)
  try {
    const dbUrl = new URL(process.env.DATABASE_URL || "");
    checks.db_host = dbUrl.hostname;
    checks.db_port = dbUrl.port || "5432";
    checks.db_user = dbUrl.username;
    checks.db_name = dbUrl.pathname;
  } catch (e) {
    checks.db_url_parse = `❌ Invalid URL: ${(e as Error).message}`;
    // Show first 30 chars to debug (will contain protocol + user, no password)
    const raw = process.env.DATABASE_URL || "";
    const atIndex = raw.indexOf("@");
    checks.db_url_host_part = atIndex > 0 ? raw.substring(atIndex + 1) : "could not parse";
  }

  // 3. Test database connection
  try {
    const { prisma } = await import("@/lib/db");
    const result = await prisma.$queryRaw<[{ now: Date }]>`SELECT NOW() as now`;
    checks.database = `✅ connected (${result[0].now})`;
  } catch (e) {
    checks.database = `❌ FAILED: ${(e as Error).message}`;
  }

  return NextResponse.json(checks, { status: 200 });
}
