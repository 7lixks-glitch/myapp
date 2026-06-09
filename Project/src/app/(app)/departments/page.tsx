"use client";
import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/format";

type Department = { id: number; name: string; code: string; description: string | null; createdAt: string };

export default function DepartmentsPage() {
  const [items, setItems] = useState<Department[]>([]);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/departments");
    const d = await r.json();
    setItems(d.items || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setCreating(true);
    const r = await fetch("/api/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, code, description: description || undefined }),
    });
    const d = await r.json();
    setCreating(false);
    if (!r.ok) { setErr(d.error || "فشل"); return; }
    setName(""); setCode(""); setDescription("");
    await load();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">الأقسام</h1>
        <p className="text-sm text-muted">الوحدات التنظيمية المسؤولة عن المراسلات.</p>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-3">إضافة قسم</h2>
        <form onSubmit={create} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="label">الاسم</label>
            <input className="input mt-1" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">الرمز</label>
            <input className="input mt-1" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={32} dir="ltr" />
          </div>
          <button className="btn btn-primary" disabled={creating}>{creating ? "جارٍ الإضافة…" : "إضافة"}</button>
          <div className="sm:col-span-4">
            <label className="label">الوصف</label>
            <textarea className="textarea mt-1" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </form>
        {err && <div className="text-sm text-[var(--danger)] mt-2">{err}</div>}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>الرمز</th><th>الاسم</th><th>الوصف</th><th>تاريخ الإضافة</th></tr></thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id}>
                  <td className="font-mono text-xs" dir="ltr">{d.code}</td>
                  <td>{d.name}</td>
                  <td className="text-muted">{d.description || "—"}</td>
                  <td className="text-muted text-xs">{formatDate(d.createdAt)}</td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={4} className="text-center text-muted py-8">لا توجد أقسام.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
