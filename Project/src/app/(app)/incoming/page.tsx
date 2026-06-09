"use client";
import { DocumentList } from "@/components/DocumentList";

export default function IncomingPage() {
  return <DocumentList title="المراسلات الواردة" direction="incoming" newHref="/incoming/new" />;
}
