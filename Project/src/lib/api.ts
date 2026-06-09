import { NextResponse } from "next/server";
import { AuthError } from "@/lib/auth";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleApiError(e: unknown) {
  if (e instanceof AuthError) {
    return apiError(e.message, e.status);
  }
  if (e instanceof Error) {
    // eslint-disable-next-line no-console
    console.error("API error:", e.message);
    return apiError(e.message || "Internal error", 500);
  }
  return apiError("Internal error", 500);
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  const xr = req.headers.get("x-real-ip");
  return xr || "unknown";
}
