import { NextRequest } from "next/server";
import { db } from "@/db";
import { departments } from "@/db/schema";
import { asc } from "drizzle-orm";
import { requireRole, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { apiError, getClientIp, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser();
    const rows = await db
      .select()
      .from(departments)
      .orderBy(asc(departments.name));
    return Response.json({ items: rows });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("admin");
    const body = (await req.json()) as {
      name?: string;
      code?: string;
      description?: string;
    };
    const name = (body.name || "").trim();
    const code = (body.code || "").trim().toUpperCase();
    if (!name || !code) return apiError("الاسم والرمز مطلوبان", 400);
    const [d] = await db
      .insert(departments)
      .values({ name, code, description: body.description ?? null })
      .returning();
    await audit({
      userId: user.id,
      action: "create",
      entityType: "department",
      entityId: d.id,
      ip: getClientIp(req),
    });
    return Response.json({ department: d }, { status: 201 });
  } catch (e) {
    return handleApiError(e);
  }
}
