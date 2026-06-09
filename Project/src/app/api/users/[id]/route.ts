import { NextRequest } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { apiError, getClientIp, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const me = await requireRole("admin");
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isFinite(id)) return apiError("معرّف غير صالح", 400);

    const body = (await req.json()) as Partial<{
      fullName: string;
      role: "admin" | "employee" | "viewer";
      active: boolean;
      departmentId: number | null;
    }>;

    const updates: Record<string, unknown> = {};
    if (body.fullName !== undefined) updates.fullName = body.fullName;
    if (body.role !== undefined) updates.role = body.role;
    if (body.active !== undefined) updates.active = body.active;
    if (body.departmentId !== undefined) updates.departmentId = body.departmentId;

    const [u] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    if (!u) return apiError("غير موجود", 404);
    await audit({
      userId: me.id,
      action: "update",
      entityType: "user",
      entityId: id,
      details: JSON.stringify(Object.keys(updates)),
      ip: getClientIp(req),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return handleApiError(e);
  }
}
