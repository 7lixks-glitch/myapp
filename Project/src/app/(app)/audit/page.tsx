"use client";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";

type LogRow = {
  id: number;
  action: string;
  entityType: string;
  entityId: number | null;
  details: string | null;
  ip: string | null;
  createdAt: string;
  userId: number | null;
  userName: string | null;
  userEmail: string | null;
};

const ACTION_LABELS: Record<string, string> = {
  create: "إنشاء",
  update: "تعديل",
  delete: "حذف",
  upload_files: "رفع ملفات",
  view_file: "عرض ملف",
  download_file: "تنزيل ملف",
  delete_file: "حذف ملف",
  login: "تسجيل دخول",
  logout: "تسجيل خروج",
};

const ENTITY_LABELS: Record<string, string> = {
  user: "مستخدم",
  document: "وثيقة",
  department: "قسم",
  file: "ملف",
};

export default function AuditPage() {
  const [items, setItems] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [offset, setOffset] = useState(0);
  const limit = 100;

  useEffect(() => {
    setLoading(true);
    fetch(`/api/audit?limit=${limit}&offset=${offset}`).then((r) => r.json()).then((d) => {
      setItems(d.items || []);
      setLoading(false);
    });
  }, [offset]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">سجل التدقيق</h1>
        <p className="text-sm text-muted">سجل كامل لجميع عمليات المستخدمين.</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>التاريخ</th><th>المستخدم</th><th>الإجراء</th><th>الكيان</th><th>التفاصيل</th><th>IP</th>
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id}>
                  <td className="text-muted text-xs whitespace-nowrap">{formatDate(l.createdAt)}</td>
                  <td>
                    <div className="text-sm">{l.userName || "—"}</div>
                    <div className="text-[11px] text-muted" dir="ltr">{l.userEmail}</div>
                  </td>
                  <td><span className="badge">{ACTION_LABELS[l.action] || l.action}</span></td>
                  <td>
                    <div className="text-sm">{ENTITY_LABELS[l.entityType] || l.entityType}</div>
                    {l.entityId && <div className="text-[11px] text-muted">#{l.entityId}</div>}
                  </td>
                  <td className="text-xs text-muted max-w-[420px] truncate" title={l.details ?? undefined}>{l.details || "—"}</td>
                  <td className="text-xs text-muted" dir="ltr">{l.ip || "—"}</td>
                </tr>
              ))}
              {items.length === 0 && !loading && (
                <tr><td colSpan={6} className="text-center text-muted py-8">لا توجد عمليات.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-3 py-2 border-t border-app text-sm">
          <div className="text-muted">عرض {items.length} عملية</div>
          <div className="flex gap-2">
            <button className="btn" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>السابق</button>
            <button className="btn" disabled={items.length < limit} onClick={() => setOffset(offset + limit)}>التالي</button>
          </div>
        </div>
      </div>
    </div>
  );
}
