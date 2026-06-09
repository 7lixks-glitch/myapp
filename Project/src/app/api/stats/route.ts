import { db } from "@/db";
import { documents } from "@/db/schema";
import { sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser();

    const totalRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents);
    const incomingRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents)
      .where(sql`${documents.direction} = 'incoming'`);
    const outgoingRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents)
      .where(sql`${documents.direction} = 'outgoing'`);
    const inProgressRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents)
      .where(sql`${documents.status} = 'in_progress'`);
    const archivedRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents)
      .where(sql`${documents.status} = 'archived'`);
    const approvedRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents)
      .where(sql`${documents.status} = 'approved'`);
    const overdueRow = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(documents)
      .where(
        sql`${documents.dueDate} IS NOT NULL AND ${documents.dueDate} < now() AND ${documents.status} NOT IN ('archived','approved','rejected')`,
      );

    const byStatusRows = await db
      .select({
        status: documents.status,
        c: sql<number>`count(*)::int`,
      })
      .from(documents)
      .groupBy(documents.status);

    const recentRows = await db.execute(
      sql`SELECT DATE_TRUNC('day', created_at) AS day, COUNT(*)::int AS c
          FROM documents
          WHERE created_at > now() - interval '14 days'
          GROUP BY day
          ORDER BY day ASC`,
    );

    return Response.json({
      total: totalRow[0]?.c ?? 0,
      incoming: incomingRow[0]?.c ?? 0,
      outgoing: outgoingRow[0]?.c ?? 0,
      inProgress: inProgressRow[0]?.c ?? 0,
      archived: archivedRow[0]?.c ?? 0,
      approved: approvedRow[0]?.c ?? 0,
      overdue: overdueRow[0]?.c ?? 0,
      byStatus: byStatusRows,
      timeline: recentRows.rows.map((r) => ({
        day: (r as { day: string | Date }).day,
        count: Number((r as { c: number }).c),
      })),
    });
  } catch (e) {
    return handleApiError(e);
  }
}
