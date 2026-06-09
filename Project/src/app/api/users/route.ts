import { NextRequest } from "next/server";
import { db } from "@/db";
import { departments, users } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { requireRole, requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { apiError, getClientIp, handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireUser();
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        active: users.active,
        departmentId: users.departmentId,
        departmentName: departments.name,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .orderBy(asc(users.fullName));
    return Response.json({ items: rows });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const me = await requireRole("admin");
    const body = (await req.json()) as {
      email?: string;
      fullName?: string;
      role?: "admin" | "employee" | "viewer";
      departmentId?: number | null;
    };
    const email = (body.email || "").trim().toLowerCase();
    const fullName = (body.fullName || "").trim();
    if (!email || !fullName)
      return apiError("الاسم والبريد الإلكتروني مطلوبان", 400);

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing.length > 0) return apiError("البريد الإلكتروني مستخدم بالفعل", 409);

    const [u] = await db
      .insert(users)
      .values({
        email,
        fullName,
        passwordHash: "disabled",
        role: body.role ?? "employee",
        departmentId: body.departmentId ?? null,
        active: true,
      })
      .returning();
    await audit({
      userId: me.id,
      action: "create",
      entityType: "user",
      entityId: u.id,
      ip: getClientIp(req),
    });
    return Response.json(
      {
        user: {
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          role: u.role,
          active: u.active,
        },
      },
      { status: 201 },
    );
  } catch (e) {
    return handleApiError(e);
  }
}
