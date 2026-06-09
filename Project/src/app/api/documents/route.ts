import { NextRequest } from "next/server";
import { db } from "@/db";
import { departments, documents, users } from "@/db/schema";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { generateReferenceNo } from "@/lib/refno";
import { apiError, getClientIp, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireUser();
    const url = new URL(req.url);
    const direction = url.searchParams.get("direction"); // incoming/outgoing/null
    const status = url.searchParams.get("status");
    const q = url.searchParams.get("q")?.trim();
    const archived = url.searchParams.get("archived"); // 'true' | 'false' | null
    const limit = Math.min(Number(url.searchParams.get("limit") || 50), 200);
    const offset = Math.max(Number(url.searchParams.get("offset") || 0), 0);

    const conditions = [] as ReturnType<typeof eq>[];
    if (direction === "incoming" || direction === "outgoing") {
      conditions.push(eq(documents.direction, direction));
    }
    if (
      status &&
      ["received", "in_progress", "approved", "rejected", "archived"].includes(status)
    ) {
      conditions.push(
        eq(
          documents.status,
          status as "received" | "in_progress" | "approved" | "rejected" | "archived",
        ),
      );
    }
    if (archived === "true") {
      conditions.push(eq(documents.status, "archived"));
    } else if (archived === "false") {
      conditions.push(sql`${documents.status} <> 'archived'` as unknown as ReturnType<typeof eq>);
    }
    if (q) {
      const like = `%${q}%`;
      conditions.push(
        or(
          ilike(documents.subject, like),
          ilike(documents.referenceNo, like),
          ilike(documents.correspondent, like),
          ilike(documents.body, like),
        ) as unknown as ReturnType<typeof eq>,
      );
    }

    const whereExpr =
      conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select({
        id: documents.id,
        referenceNo: documents.referenceNo,
        subject: documents.subject,
        direction: documents.direction,
        status: documents.status,
        priority: documents.priority,
        correspondent: documents.correspondent,
        documentDate: documents.documentDate,
        dueDate: documents.dueDate,
        confidential: documents.confidential,
        createdAt: documents.createdAt,
        departmentName: departments.name,
        assignedToName: users.fullName,
      })
      .from(documents)
      .leftJoin(departments, eq(documents.departmentId, departments.id))
      .leftJoin(users, eq(documents.assignedToUserId, users.id))
      .where(whereExpr)
      .orderBy(desc(documents.createdAt))
      .limit(limit)
      .offset(offset);

    const totalRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documents)
      .where(whereExpr);
    const total = totalRows[0]?.count ?? 0;

    return Response.json({ items: rows, total, limit, offset });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    if (user.role === "viewer") return apiError("غير مسموح", 403);

    const body = (await req.json()) as {
      subject?: string;
      bodyText?: string;
      direction?: "incoming" | "outgoing";
      priority?: "low" | "normal" | "high" | "urgent";
      correspondent?: string;
      correspondentContact?: string;
      departmentId?: number | null;
      assignedToUserId?: number | null;
      documentDate?: string;
      dueDate?: string | null;
      confidential?: boolean;
    };

    const subject = (body.subject || "").trim();
    const direction = body.direction;
    const correspondent = (body.correspondent || "").trim();

    if (!subject) return apiError("الموضوع مطلوب", 400);
    if (direction !== "incoming" && direction !== "outgoing")
      return apiError("نوع الوثيقة يجب أن يكون وارد أو صادر", 400);
    if (!correspondent) return apiError("جهة المراسلة مطلوبة", 400);

    const refNo = await generateReferenceNo(direction);

    const [doc] = await db
      .insert(documents)
      .values({
        referenceNo: refNo,
        subject,
        body: body.bodyText ?? null,
        direction,
        status: "received",
        priority: body.priority ?? "normal",
        correspondent,
        correspondentContact: body.correspondentContact ?? null,
        departmentId: body.departmentId ?? user.departmentId ?? null,
        assignedToUserId: body.assignedToUserId ?? null,
        createdByUserId: user.id,
        documentDate: body.documentDate ? new Date(body.documentDate) : new Date(),
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        confidential: !!body.confidential,
      })
      .returning();

    await audit({
      userId: user.id,
      action: "create",
      entityType: "document",
      entityId: doc.id,
      details: `Created ${direction} document ${refNo}`,
      ip: getClientIp(req),
    });

    return Response.json({ document: doc }, { status: 201 });
  } catch (e) {
    return handleApiError(e);
  }
}
