"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { formatDate, priorityLabel, statusLabel } from "@/lib/format";

export type DocRow = {
  id: number;
  referenceNo: string;
  subject: string;
  direction: "incoming" | "outgoing";
  status: string;
  priority: string;
  correspondent: string;
  documentDate: string;
  dueDate: string | null;
  confidential: boolean;
  createdAt: string;
  departmentName: string | null;
  assignedToName: string | null;
};

const STATUSES = ["", "received", "in_progress", "approved", "rejected", "archived"];

export function DocumentList({
  title,
  direction,
  archivedOnly,
  newHref,
}: {
  title: string;
  direction?: "incoming" | "outgoing";
  archivedOnly?: boolean;
  newHref?: string;
}) {
  const [items, setItems] = useState<DocRow[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const limit = 25;

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (direction) params.set("direction", direction);
    if (archivedOnly) params.set("archived", "true");
    else params.set("archived", "false");
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    params.set("limit", String(limit));
    params.set("offset", String(offset));
    const r = await fetch(`/api/documents?${params.toString()}`, { cache: "no-store" });
    const d = await r.json();
    setItems(d.items || []);
    setTotal(d.total || 0);
    setLoading(false);
  }, [direction, archivedOnly, q, status, offset]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm text-muted">
            إجمالي {total} وثيقة
          </p>
        </div>
        {newHref && (
          <Link href={newHref} className="btn btn-primary">+ وثيقة جديدة</Link>
        )}
      </div>

      <div className="card p-3 flex flex-col sm:flex-row gap-2">
        <input
          className="input flex-1"
          placeholder="ابحث في الموضوع، الرقم المرجعي، الجهة…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOffset(0); }}
        />
        {!archivedOnly && (
          <select className="select sm:w-48" value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s ? statusLabel(s) : "كل الحالات"}</option>
            ))}
          </select>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>الرقم المرجعي</th>
                <th>الموضوع</th>
                <th>الجهة</th>
                <th>الحالة</th>
                <th>الأولوية</th>
                <th>تاريخ الوثيقة</th>
                <th>تاريخ الاستحقاق</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="cursor-pointer" onClick={() => (window.location.href = `/documents/${d.id}`)}>
                  <td className="font-mono text-xs whitespace-nowrap" dir="ltr">
                    {d.referenceNo}
                    {d.confidential && <span className="ml-2 badge" title="سري">🔒</span>}
                  </td>
                  <td className="max-w-[320px] truncate">{d.subject}</td>
                  <td className="max-w-[200px] truncate">{d.correspondent}</td>
                  <td><span className={`badge badge-${d.status}`}>{statusLabel(d.status)}</span></td>
                  <td><span className={`badge badge-${d.priority}`}>{priorityLabel(d.priority)}</span></td>
                  <td className="whitespace-nowrap text-muted">{formatDate(d.documentDate, { dateStyle: "medium" })}</td>
                  <td className="whitespace-nowrap text-muted">{d.dueDate ? formatDate(d.dueDate, { dateStyle: "medium" }) : "—"}</td>
                </tr>
              ))}
              {items.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-10">
                    لا توجد وثائق.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-10">جارٍ التحميل…</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-3 py-2 border-t border-app text-sm">
          <div className="text-muted">
            عرض {items.length === 0 ? 0 : offset + 1}–{offset + items.length} من {total}
          </div>
          <div className="flex gap-2">
            <button
              className="btn"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - limit))}
            >السابق</button>
            <button
              className="btn"
              disabled={offset + limit >= total}
              onClick={() => setOffset(offset + limit)}
            >التالي</button>
          </div>
        </div>
      </div>
    </div>
  );
}
