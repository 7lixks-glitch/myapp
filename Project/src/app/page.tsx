import { redirect } from "next/navigation";
import { ensureBootstrap } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureBootstrap();
  redirect("/dashboard");
}
