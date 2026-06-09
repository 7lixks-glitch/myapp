// Authentication has been disabled in this deployment.
// A built-in "system" user is used for all operations and audit logging.
import { db } from "@/db";
import { users, departments } from "@/db/schema";
import { eq } from "drizzle-orm";

export type SessionUser = {
  id: number;
  email: string;
  fullName: string;
  role: "admin" | "employee" | "viewer";
  departmentId: number | null;
};

const SYSTEM_EMAIL = "system@cdcs.local";
let cachedUserId: number | null = null;

export async function getOrCreateSystemUser(): Promise<SessionUser> {
  if (cachedUserId) {
    const rows = await db.select().from(users).where(eq(users.id, cachedUserId)).limit(1);
    if (rows[0]) {
      const u = rows[0];
      return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, departmentId: u.departmentId };
    }
  }

  // ensure default department
  let deptId: number | null = null;
  const d = await db.select().from(departments).where(eq(departments.code, "GEN")).limit(1);
  if (d[0]) deptId = d[0].id;

  const existing = await db.select().from(users).where(eq(users.email, SYSTEM_EMAIL)).limit(1);
  if (existing[0]) {
    cachedUserId = existing[0].id;
    const u = existing[0];
    return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, departmentId: u.departmentId };
  }
  const [u] = await db
    .insert(users)
    .values({
      email: SYSTEM_EMAIL,
      fullName: "مستخدم النظام",
      passwordHash: "disabled",
      role: "admin",
      departmentId: deptId,
      active: true,
    })
    .returning();
  cachedUserId = u.id;
  return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, departmentId: u.departmentId };
}

export async function requireUser(): Promise<SessionUser> {
  return getOrCreateSystemUser();
}

export async function requireRole(..._roles: Array<"admin" | "employee" | "viewer">): Promise<SessionUser> {
  void _roles;
  return getOrCreateSystemUser();
}

export async function getCurrentUser(): Promise<SessionUser> {
  return getOrCreateSystemUser();
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}
