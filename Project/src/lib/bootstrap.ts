import { db } from "@/db";
import { departments } from "@/db/schema";
import { getOrCreateSystemUser } from "@/lib/auth";
import { eq } from "drizzle-orm";

let bootstrapped = false;
let bootstrapPromise: Promise<void> | null = null;

/**
 * Ensures the system has a default department and a system user.
 * Authentication has been removed — the system runs in open-access mode.
 */
export async function ensureBootstrap(): Promise<void> {
  if (bootstrapped) return;
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    try {
      const code = "GEN";
      const existingDept = await db
        .select()
        .from(departments)
        .where(eq(departments.code, code))
        .limit(1);
      if (existingDept.length === 0) {
        await db.insert(departments).values({
          name: "الإدارة العامة",
          code,
          description: "القسم الافتراضي للمراسلات الواردة والصادرة.",
        });
      }

      await getOrCreateSystemUser();
      bootstrapped = true;
    } catch (err) {
      bootstrapPromise = null;
      throw err;
    }
  })();

  return bootstrapPromise;
}
