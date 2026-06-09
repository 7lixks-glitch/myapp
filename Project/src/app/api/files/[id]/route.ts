import { NextRequest } from "next/server";
import { db } from "@/db";
import { files } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { apiError, getClientIp, handleApiError } from "@/lib/api";
import { deleteFile, readFile } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isFinite(id)) return apiError("معرّف غير صالح", 400);
    const rows = await db.select().from(files).where(eq(files.id, id)).limit(1);
    if (rows.length === 0) return apiError("الملف غير موجود", 404);
    const f = rows[0];

    const buf = await readFile(f.storagePath);
    const url = new URL(req.url);
    const download = url.searchParams.get("download") === "1";
    await audit({
      userId: user.id,
      action: download ? "download_file" : "view_file",
      entityType: "file",
      entityId: id,
      ip: getClientIp(req),
    });

    const headers = new Headers();
    headers.set("Content-Type", f.mimeType || "application/octet-stream");
    headers.set("Content-Length", String(f.size));
    headers.set(
      "Content-Disposition",
      `${download ? "attachment" : "inline"}; filename="${encodeURIComponent(
        f.originalName,
      )}"`,
    );
    headers.set("Cache-Control", "private, max-age=300");
    return new Response(new Uint8Array(buf), { headers });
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
    if (user.role === "viewer") return apiError("غير مسموح", 403);
    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isFinite(id)) return apiError("معرّف غير صالح", 400);
    const rows = await db.select().from(files).where(eq(files.id, id)).limit(1);
    if (rows.length === 0) return apiError("الملف غير موجود", 404);
    const f = rows[0];
    await db.delete(files).where(eq(files.id, id));
    await deleteFile(f.storagePath);
    await audit({
      userId: user.id,
      action: "delete_file",
      entityType: "file",
      entityId: id,
      ip: getClientIp(req),
    });
    return Response.json({ ok: true });
  } catch (e) {
    return handleApiError(e);
  }
}
