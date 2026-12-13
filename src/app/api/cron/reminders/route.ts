import { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { runStockReminders } from "@/lib/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  // If no secret is configured, only allow outside production (dev convenience).
  if (!secret) return process.env.NODE_ENV !== "production";

  // Preferred: Authorization: Bearer <secret> (keeps it out of access logs).
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : "";
  // Fallback: ?secret= for simple schedulers that can only hit a URL.
  const query = new URL(req.url).searchParams.get("secret") ?? "";

  return safeEqual(bearer, secret) || safeEqual(query, secret);
}

async function handle(req: NextRequest) {
  if (!authorized(req)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const force = new URL(req.url).searchParams.get("force") === "1";
  const summary = await runStockReminders({ force });
  return Response.json({ ok: true, ...summary });
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
