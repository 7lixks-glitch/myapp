"use client";
import { DocumentList } from "@/components/DocumentList";

export default function OutgoingPage() {
  return <DocumentList title="المراسلات الصادرة" direction="outgoing" newHref="/outgoing/new" />;
}
