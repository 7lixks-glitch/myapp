import { NextRequest } from "next/server";
import { db } from "@/db";
import { departments, documents, files, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { apiError, getClientIp, handleApiError } from "@/lib/api";
import { deleteFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireUser();
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isFinite(id)) return apiError("معرّف غير صالح", 400);

    const rows = await db
      .select({
        doc: documents,
        department: departments,
        assignedTo: users,
      })
      .from(documents)
      .leftJoin(departments, eq(documents.departmentId, departments.id))
      .leftJoin(users, eq(documents.assignedToUserId, users.id))
      .where(eq(documents.id, id))
      .limit(1);

    if (rows.length === 0) return apiError("الوثيقة غير موجودة", 404);

    const fileRows = await db
      .select({
        id: files.id,
        originalName: files.originalName,
        mimeType: files.mimeType,
        size: files.size,
        uploadedAt: files.uploadedAt,
      })
      .from(files)
      .where(eq(files.documentId, id));

    const r = rows[0];
    return Response.json({
      document: r.doc,
      department: r.department,
      assignedTo: r.assignedTo
        ? { id: r.assignedTo.id, fullName: r.assignedTo.fullName, email: r.assignedTo.email }
        : null,
      files: fileRows,
    });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    if (user.role === "viewer") return apiError("غير مسموح", 403);

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isFinite(id)) return apiError("معرّف غير صالح", 400);

    const body = (await req.json()) as Partial<{
      subject: string;
      bodyText: string;
      status: "received" | "in_progress" | "approved" | "rejected" | "archived";
      priority: "low" | "normal" | "high" | "urgent";
      correspondent: string;
      correspondentContact: string | null;
      departmentId: number | null;
      assignedToUserId: number | null;
      dueDate: string | null;
      confidential: boolean;
    }>;

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (body.subject !== undefined) updates.subject = body.subject;
    if (body.bodyText !== undefined) updates.body = body.bodyText;
    if (body.status !== undefined) {
      updates.status = body.status;
      if (body.status === "archived") updates.archivedAt = new Date();
    }
    if (body.priority !== undefined) updates.priority = body.priority;
    if (body.correspondent !== undefined) updates.correspondent = body.correspondent;
    if (body.correspondentContact !== undefined)
      updates.correspondentContact = body.correspondentContact;
    if (body.departmentId !== undefined) updates.departmentId = body.departmentId;
    if (body.assignedToUserId !== undefined)
      updates.assignedToUserId = body.assignedToUserId;
    if (body.dueDate !== undefined)
      updates.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    if (body.confidential !== undefined) updates.confidential = body.confidential;

    const [doc] = await db
      .update(documents)
      .set(updates)
      .where(eq(documents.id, id))
      .returning();
    if (!doc) return apiError("الوثيقة غير موجودة", 404);

    await audit({
      userId: user.id,
      action: "update",
      entityType: "document",
      entityId: id,
      details: JSON.stringify(Object.keys(updates)),
      ip: getClientIp(req),
    });

    return Response.json({ document: doc });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    if (user.role !== "admin") return apiError("للمدير فقط", 403);

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isFinite(id)) return apiError("معرّف غير صالح", 400);

    const filesToDelete = await db
      .select({ id: files.id, storagePath: files.storagePath })
      .from(files)
      .where(eq(files.documentId, id));

    await db.delete(documents).where(eq(documents.id, id));

    for (const f of filesToDelete) {
      await deleteFile(f.storagePath);
    }

    await audit({
      userId: user.id,
      action: "delete",
      entityType: "document",
      entityId: id,
      ip: getClientIp(req),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return handleApiError(e);
  }
}
