import { getCurrentUser } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import { ensureBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureBootstrap();
    const user = await getCurrentUser();
    return Response.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        departmentId: user.departmentId,
      },
    });
  } catch (e) {
    return handleApiError(e);
  }
}
