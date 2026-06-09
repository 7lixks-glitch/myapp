"use client";
import { useCallback, useEffect, useState } from "react";
import { formatDate, roleLabel } from "@/lib/format";

type UserRow = {
  id: number;
  email: string;
  fullName: string;
  role: "admin" | "employee" | "viewer";
  active: boolean;
  departmentId: number | null;
  departmentName: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};
type Department = { id: number; name: string; code: string };

export default function UsersPage() {
  const [items, setItems] = useState<UserRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"admin" | "employee" | "viewer">("employee");
  const [departmentId, setDepartmentId] = useState<string>("");

  const load = useCallback(async () => {
    setLoading(true);
    const [u, d] = await Promise.all([
      fetch("/api/users").then((r) => r.json()),
      fetch("/api/departments").then((r) => r.json()),
    ]);
    setItems(u.items || []);
    setDepartments(d.items || []);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setCreating(true);
    const r = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email, fullName, role,
        departmentId: departmentId ? Number(departmentId) : null,
      }),
    });
    const d = await r.json();
    setCreating(false);
    if (!r.ok) { setErr(d.error || "فشل"); return; }
    setEmail(""); setFullName(""); setRole("employee"); setDepartmentId("");
    await load();
  }

  async function patch(id: number, body: Partial<UserRow>) {
    await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">المستخدمون</h1>
        <p className="text-sm text-muted">إدارة الحسابات والأدوار. (تم تعطيل تسجيل الدخول — هذه السجلات تُستخدم لإسناد الوثائق وسجل التدقيق فقط.)</p>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold mb-3">إضافة مستخدم</h2>
        <form onSubmit={create} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="label">الاسم الكامل</label>
            <input className="input mt-1" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="lg:col-span-2">
            <label className="label">البريد الإلكتروني</label>
            <input type="email" className="input mt-1" required value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className="label">الدور</label>
            <select className="select mt-1" value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
              <option value="employee">موظف</option>
              <option value="admin">مدير</option>
              <option value="viewer">مطالع</option>
            </select>
          </div>
          <div className="lg:col-span-4">
            <label className="label">القسم</label>
            <select className="select mt-1" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">— لا يوجد —</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" disabled={creating}>{creating ? "جارٍ الإضافة…" : "إضافة"}</button>
        </form>
        {err && <div className="text-sm text-[var(--danger)] mt-2">{err}</div>}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>الاسم</th><th>البريد</th><th>الدور</th><th>القسم</th><th>الحالة</th><th>تاريخ الإضافة</th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td>{u.fullName}</td>
                  <td className="text-muted" dir="ltr">{u.email}</td>
                  <td>
                    <select className="select" style={{ padding: "0.3rem 0.5rem" }} value={u.role} onChange={(e) => patch(u.id, { role: e.target.value as UserRow["role"] })}>
                      <option value="admin">{roleLabel("admin")}</option>
                      <option value="employee">{roleLabel("employee")}</option>
                      <option value="viewer">{roleLabel("viewer")}</option>
                    </select>
                  </td>
                  <td>
                    <select className="select" style={{ padding: "0.3rem 0.5rem" }} value={u.departmentId ?? ""} onChange={(e) => patch(u.id, { departmentId: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">— لا يوجد —</option>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </td>
                  <td>
                    <button className="btn text-xs" onClick={() => patch(u.id, { active: !u.active })}>
                      {u.active ? "مفعّل" : "معطّل"}
                    </button>
                  </td>
                  <td className="text-muted text-xs">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
              {items.length === 0 && !loading && (
                <tr><td colSpan={6} className="text-center text-muted py-8">لا يوجد مستخدمون.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
