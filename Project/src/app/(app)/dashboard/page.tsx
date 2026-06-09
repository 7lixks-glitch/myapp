"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate, statusLabel } from "@/lib/format";

type Stats = {
  total: number;
  incoming: number;
  outgoing: number;
  inProgress: number;
  archived: number;
  approved: number;
  overdue: number;
  byStatus: { status: string; c: number }[];
  timeline: { day: string; count: number }[];
};

type DocRow = {
  id: number;
  referenceNo: string;
  subject: string;
  direction: "incoming" | "outgoing";
  status: string;
  priority: string;
  correspondent: string;
  createdAt: string;
};

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<DocRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [s, r] = await Promise.all([
        fetch("/api/stats", { cache: "no-store" }).then((x) => x.json()),
        fetch("/api/documents?limit=8", { cache: "no-store" }).then((x) => x.json()),
      ]);
      setStats(s);
      setRecent(r.items || []);
      setLoading(false);
    })().catch(() => setLoading(false));
  }, []);

  const cards = [
    { label: "إجمالي الوثائق", value: stats?.total ?? 0, color: "text-[var(--primary)]" },
    { label: "الواردة", value: stats?.incoming ?? 0, color: "text-blue-500" },
    { label: "الصادرة", value: stats?.outgoing ?? 0, color: "text-emerald-500" },
    { label: "قيد المعالجة", value: stats?.inProgress ?? 0, color: "text-amber-500" },
    { label: "معتمدة", value: stats?.approved ?? 0, color: "text-emerald-600" },
    { label: "مؤرشفة", value: stats?.archived ?? 0, color: "text-slate-500" },
    { label: "متأخرة", value: stats?.overdue ?? 0, color: "text-red-500" },
  ];

  const maxTl = Math.max(1, ...(stats?.timeline.map((p) => p.count) ?? [0]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">لوحة المعلومات</h1>
          <p className="text-sm text-muted">نظرة عامة على نشاط المراسلات.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/incoming/new" className="btn">+ وارد جديد</Link>
          <Link href="/outgoing/new" className="btn btn-primary">+ صادر جديد</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted">{c.label}</div>
            <div className={`text-2xl font-semibold mt-1 ${c.color}`}>
              {loading ? "—" : c.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">آخر 14 يوماً</h2>
            <span className="text-xs text-muted">عدد الوثائق الجديدة يومياً</span>
          </div>
          <div className="h-40 flex items-end gap-1.5" dir="ltr">
            {(stats?.timeline ?? []).map((p, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-[var(--primary)] opacity-80"
                  style={{ height: `${(p.count / maxTl) * 100}%`, minHeight: 2 }}
                  title={`${p.count} وثيقة`}
                />
                <div className="text-[9px] text-muted">
                  {new Date(p.day).getDate()}
                </div>
              </div>
            ))}
            {(!stats?.timeline || stats.timeline.length === 0) && (
              <div className="text-sm text-muted">لا يوجد نشاط بعد.</div>
            )}
          </div>
        </div>
        <div className="card p-4">
          <h2 className="font-semibold mb-3">توزيع الحالات</h2>
          <div className="space-y-2">
            {(stats?.byStatus ?? []).map((s) => (
              <div key={s.status} className="flex items-center justify-between text-sm">
                <span className={`badge badge-${s.status}`}>{statusLabel(s.status)}</span>
                <span className="font-semibold">{s.c}</span>
              </div>
            ))}
            {(!stats || stats.byStatus.length === 0) && (
              <div className="text-sm text-muted">لا توجد وثائق بعد.</div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between px-4 py-3 border-b border-app">
          <h2 className="font-semibold">آخر الوثائق</h2>
          <Link href="/search" className="text-sm text-[var(--primary)] hover:underline">عرض الكل</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>الرقم المرجعي</th>
                <th>الموضوع</th>
                <th>النوع</th>
                <th>الحالة</th>
                <th>الجهة</th>
                <th>تاريخ الإنشاء</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((d) => (
                <tr key={d.id} className="cursor-pointer" onClick={() => (window.location.href = `/documents/${d.id}`)}>
                  <td className="font-mono text-xs" dir="ltr">{d.referenceNo}</td>
                  <td className="max-w-[280px] truncate">{d.subject}</td>
                  <td>{d.direction === "incoming" ? "وارد" : "صادر"}</td>
                  <td><span className={`badge badge-${d.status}`}>{statusLabel(d.status)}</span></td>
                  <td className="truncate max-w-[180px]">{d.correspondent}</td>
                  <td className="text-muted">{formatDate(d.createdAt)}</td>
                </tr>
              ))}
              {recent.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-8">
                    لا توجد وثائق بعد. أنشئ أول وثيقة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
