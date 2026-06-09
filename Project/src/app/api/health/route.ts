import { db } from "@/db";
import { sql } from "drizzle-orm";
import { ensureBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    await ensureBootstrap();
    return Response.json({ ok: true, service: "CDCS", time: new Date().toISOString() });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("health failed", e);
    return Response.json({ ok: false }, { status: 500 });
  }
}
