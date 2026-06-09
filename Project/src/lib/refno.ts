import { db } from "@/db";
import { documents } from "@/db/schema";
import { and, gte, like, sql } from "drizzle-orm";

/**
 * Generate a unique, human-readable reference number.
 *   INC-2026-000123  (incoming)
 *   OUT-2026-000045  (outgoing)
 * Sequence resets per year per direction.
 */
export async function generateReferenceNo(
  direction: "incoming" | "outgoing",
): Promise<string> {
  const prefix = direction === "incoming" ? "INC" : "OUT";
  const year = new Date().getUTCFullYear();
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const like_ = `${prefix}-${year}-%`;

  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(documents)
    .where(
      and(
        gte(documents.createdAt, startOfYear),
        like(documents.referenceNo, like_),
      ),
    );

  const next = (result[0]?.count ?? 0) + 1;
  return `${prefix}-${year}-${String(next).padStart(6, "0")}`;
}
