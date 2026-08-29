import { PrismaClient } from "@/lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

function getConnectionString(): string {
  let url = process.env.DATABASE_URL || "";
  
  // Extract Supabase project ref if available
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let ref = "kdcauvenoewewogsnsvs";
  if (supabaseUrl) {
    try {
      const hostname = new URL(supabaseUrl).hostname;
      ref = hostname.split(".")[0];
    } catch {
      // ignore
    }
  }

  // Replace placeholders if present
  if (url.includes("[REF]")) {
    url = url.replace(/\[REF\]/g, ref);
  }
  if (url.includes("[PASSWORD]")) {
    url = url.replace(/\[PASSWORD\]/g, process.env.SUPABASE_DB_PASSWORD || "postgres");
  }

  // Ensure unescaped `@` symbols in password are encoded
  if (url.startsWith("postgresql://") || url.startsWith("postgres://")) {
    const protocolEnd = url.indexOf("://") + 3;
    const rest = url.substring(protocolEnd);
    const lastAtIndex = rest.lastIndexOf("@");
    if (lastAtIndex !== -1) {
      const userPass = rest.substring(0, lastAtIndex);
      const hostPath = rest.substring(lastAtIndex + 1);
      const colonIndex = userPass.indexOf(":");
      if (colonIndex !== -1) {
        const user = userPass.substring(0, colonIndex);
        const pass = userPass.substring(colonIndex + 1);
        const encodedPass = encodeURIComponent(decodeURIComponent(pass));
        url = `${url.substring(0, protocolEnd)}${user}:${encodedPass}@${hostPath}`;
      }
    }
  }

  try {
    new URL(url);
    return url;
  } catch {
    return `postgresql://postgres:postgres@db.${ref}.supabase.co:6543/postgres`;
  }
}

const connectionString = getConnectionString();

const pool = new Pool({
  connectionString,
  // Supabase requires SSL from external hosts (e.g. Vercel serverless)
  ssl: process.env.NODE_ENV === "production"
    ? { rejectUnauthorized: false }
    : undefined,
});
const adapter = new PrismaPg(pool);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
