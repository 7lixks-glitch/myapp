import { NextRequest } from "next/server";
import { db } from "@/db";
import { documents, files } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { apiError, getClientIp, handleApiError } from "@/lib/api";
import { saveFile } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    if (user.role === "viewer") return apiError("غير مسموح", 403);

    const { id: rawId } = await params;
    const docId = Number(rawId);
    if (!Number.isFinite(docId)) return apiError("معرّف غير صالح", 400);

    const exists = await db
      .select({ id: documents.id })
      .from(documents)
      .where(eq(documents.id, docId))
      .limit(1);
    if (exists.length === 0) return apiError("الوثيقة غير موجودة", 404);

    const form = await req.formData();
    const fileEntries = form.getAll("files");
    if (fileEntries.length === 0) return apiError("لم يتم رفع أي ملف", 400);

    const inserted: number[] = [];
    for (const entry of fileEntries) {
      if (!(entry instanceof File)) continue;
      if (entry.size > MAX_FILE_SIZE) {
        return apiError(`الملف "${entry.name}" يتجاوز الحد الأقصى 25 ميجابايت`, 413);
      }
      const ab = await entry.arrayBuffer();
      const buf = Buffer.from(ab);
      const { relativePath, checksum, size } = await saveFile(buf, entry.name);
      const [row] = await db
        .insert(files)
        .values({
          documentId: docId,
          originalName: entry.name,
          storagePath: relativePath,
          mimeType: entry.type || "application/octet-stream",
          size,
          checksum,
          uploadedByUserId: user.id,
        })
        .returning();
      inserted.push(row.id);
    }

    await audit({
      userId: user.id,
      action: "upload_files",
      entityType: "document",
      entityId: docId,
      details: `${inserted.length} files`,
      ip: getClientIp(req),
    });

    return Response.json({ ok: true, fileIds: inserted });
  } catch (e) {
    return handleApiError(e);
  }
}
