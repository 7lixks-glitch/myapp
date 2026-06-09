"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Department = { id: number; name: string; code: string };
type UserRow = { id: number; fullName: string; email: string };

export function DocumentForm({ direction }: { direction: "incoming" | "outgoing" }) {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [correspondent, setCorrespondent] = useState("");
  const [contact, setContact] = useState("");
  const [priority, setPriority] = useState<"low" | "normal" | "high" | "urgent">("normal");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [assignedToUserId, setAssignedToUserId] = useState<string>("");
  const [documentDate, setDocumentDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState<string>("");
  const [confidential, setConfidential] = useState(false);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [files, setFiles] = useState<FileList | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/departments").then((r) => r.json()).then((d) => setDepartments(d.items || []));
    fetch("/api/users").then((r) => r.json()).then((d) => setUsers((d.items || []).filter((u: { active: boolean }) => u.active)));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      const r = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          bodyText: body || undefined,
          direction,
          priority,
          correspondent,
          correspondentContact: contact || undefined,
          departmentId: departmentId ? Number(departmentId) : null,
          assignedToUserId: assignedToUserId ? Number(assignedToUserId) : null,
          documentDate: new Date(documentDate).toISOString(),
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          confidential,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setErr(d.error || "فشل الحفظ");
        setSaving(false);
        return;
      }
      const id = d.document.id as number;

      if (files && files.length > 0) {
        const fd = new FormData();
        for (const f of Array.from(files)) fd.append("files", f);
        const up = await fetch(`/api/documents/${id}/files`, { method: "POST", body: fd });
        if (!up.ok) {
          const upd = await up.json();
          setErr(`تم إنشاء الوثيقة، لكن فشل رفع الملفات: ${upd.error || up.statusText}`);
          setSaving(false);
          return;
        }
      }

      router.push(`/documents/${id}`);
    } catch {
      setErr("خطأ في الاتصال");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">
          وثيقة {direction === "incoming" ? "واردة" : "صادرة"} جديدة
        </h1>
        <p className="text-sm text-muted">
          سيتم إنشاء رقم مرجعي تلقائي عند الحفظ.
        </p>
      </div>

      <div className="card p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="label">الموضوع *</label>
          <input className="input mt-1" required value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div>
          <label className="label">{direction === "incoming" ? "المُرسل (من)" : "المستلم (إلى)"} *</label>
          <input className="input mt-1" required value={correspondent} onChange={(e) => setCorrespondent(e.target.value)} />
        </div>
        <div>
          <label className="label">جهة الاتصال (بريد/هاتف)</label>
          <input className="input mt-1" value={contact} onChange={(e) => setContact(e.target.value)} />
        </div>
        <div>
          <label className="label">القسم</label>
          <select className="select mt-1" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">— غير محدد —</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">مُسند إلى</label>
          <select className="select mt-1" value={assignedToUserId} onChange={(e) => setAssignedToUserId(e.target.value)}>
            <option value="">— غير محدد —</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.fullName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">تاريخ الوثيقة</label>
          <input type="date" className="input mt-1" value={documentDate} onChange={(e) => setDocumentDate(e.target.value)} />
        </div>
        <div>
          <label className="label">تاريخ الاستحقاق</label>
          <input type="date" className="input mt-1" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div>
          <label className="label">الأولوية</label>
          <select className="select mt-1" value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}>
            <option value="low">منخفضة</option>
            <option value="normal">عادية</option>
            <option value="high">عالية</option>
            <option value="urgent">عاجلة</option>
          </select>
        </div>
        <div className="flex items-center gap-2 mt-7">
          <input id="confidential" type="checkbox" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} />
          <label htmlFor="confidential" className="text-sm">وثيقة سرية</label>
        </div>
        <div className="md:col-span-2">
          <label className="label">الوصف / المحتوى</label>
          <textarea className="textarea mt-1" rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="ملخص، ملاحظات، مراجع…" />
        </div>
        <div className="md:col-span-2">
          <label className="label">المرفقات (PDF، صور، مستندات ممسوحة)</label>
          <input
            type="file"
            className="mt-1 block w-full text-sm"
            multiple
            accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx,.txt"
            onChange={(e) => setFiles(e.target.files)}
          />
          <div className="text-xs text-muted mt-1">الحد الأقصى 25 ميجابايت لكل ملف. تُخزَّن الملفات بشكل آمن على الخادم.</div>
        </div>
      </div>

      {err && (
        <div className="text-sm text-[var(--danger)] bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] border border-[var(--danger)]/30 rounded-md px-3 py-2">
          {err}
        </div>
      )}

      <div className="flex gap-2 justify-end">
        <button type="button" className="btn" onClick={() => router.back()} disabled={saving}>إلغاء</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? "جارٍ الحفظ…" : "إنشاء الوثيقة"}</button>
      </div>
    </form>
  );
}
