import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const checks: Record<string, string> = {};

  // 1. Check env vars
  checks.NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ set" : "❌ MISSING";
  checks.NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✅ set" : "❌ MISSING";
  checks.DATABASE_URL = process.env.DATABASE_URL ? "✅ set" : "❌ MISSING";
  checks.NODE_ENV = process.env.NODE_ENV || "not set";

  // 2. Test database connection
  try {
    const result = await prisma.$queryRaw<[{ now: Date }]>`SELECT NOW() as now`;
    checks.database = `✅ connected (${result[0].now})`;
  } catch (e) {
    checks.database = `❌ FAILED: ${(e as Error).message}`;
  }

  return NextResponse.json(checks, { status: 200 });
}
