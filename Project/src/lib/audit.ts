import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export type AuditParams = {
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: number | null;
  details?: string;
  ip?: string;
};

export async function audit(params: AuditParams) {
  try {
    await db.insert(auditLogs).values({
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details ?? null,
      ip: params.ip ?? null,
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("audit failed", e);
  }
}
