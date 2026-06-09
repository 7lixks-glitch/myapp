"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { formatBytes, formatDate, priorityLabel, statusLabel } from "@/lib/format";

type DocFull = {
  document: {
    id: number;
    referenceNo: string;
    subject: string;
    body: string | null;
    direction: "incoming" | "outgoing";
    status: "received" | "in_progress" | "approved" | "rejected" | "archived";
    priority: "low" | "normal" | "high" | "urgent";
    correspondent: string;
    correspondentContact: string | null;
    departmentId: number | null;
    assignedToUserId: number | null;
    documentDate: string;
    dueDate: string | null;
    confidential: boolean;
    createdAt: string;
    updatedAt: string;
    archivedAt: string | null;
  };
  department: { id: number; name: string; code: string } | null;
  assignedTo: { id: number; fullName: string; email: string } | null;
  files: { id: number; originalName: string; mimeType: string; size: number; uploadedAt: string }[];
};

type Me = { id: number; role: "admin" | "employee" | "viewer" } | null;
type Department = { id: number; name: string; code: string };
type UserRow = { id: number; fullName: string; active: boolean };

const STATUSES = ["received", "in_progress", "approved", "rejected", "archived"] as const;

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [data, setData] = useState<DocFull | null>(null);
  const [me, setMe] = useState<Me>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [correspondent, setCorrespondent] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("received");
  const [priority, setPriority] = useState<"low" | "normal" | "high" | "urgent">("normal");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [assignedToUserId, setAssignedToUserId] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [confidential, setConfidential] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/documents/${id}`, { cache: "no-store" });
    if (!r.ok) {
      setErr("فشل التحميل");
      setLoading(false);
      return;
    }
    const d = (await r.json()) as DocFull;
    setData(d);
    setSubject(d.document.subject);
    setBody(d.document.body || "");
    setCorrespondent(d.document.correspondent);
    setContact(d.document.correspondentContact || "");
    setStatus(d.document.status);
    setPriority(d.document.priority);
    setDepartmentId(d.document.departmentId ? String(d.document.departmentId) : "");
    setAssignedToUserId(d.document.assignedToUserId ? String(d.document.assignedToUserId) : "");
    setDueDate(d.document.dueDate ? d.document.dueDate.slice(0, 10) : "");
    setConfidential(d.document.confidential);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setMe(d.user));
    fetch("/api/departments").then((r) => r.json()).then((d) => setDepartments(d.items || []));
    fetch("/api/users").then((r) => r.json()).then((d) => setUsers(d.items || []));
  }, [load]);

  async function save() {
    setSaving(true);
    setErr(null);
    const r = await fetch(`/api/documents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        bodyText: body,
        correspondent,
        correspondentContact: contact || null,
        status,
        priority,
        departmentId: departmentId ? Number(departmentId) : null,
        assignedToUserId: assignedToUserId ? Number(assignedToUserId) : null,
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
    setEditMode(false);
    setSaving(false);
    await load();
  }

  async function quickStatus(s: (typeof STATUSES)[number]) {
    setSaving(true);
    await fetch(`/api/documents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: s }),
    });
    setSaving(false);
    await load();
  }

  async function upload(filesList: FileList | null) {
    if (!filesList || filesList.length === 0) return;
    const fd = new FormData();
    for (const f of Array.from(filesList)) fd.append("files", f);
    setSaving(true);
    const r = await fetch(`/api/documents/${id}/files`, { method: "POST", body: fd });
    if (!r.ok) {
      const d = await r.json();
      setErr(d.error || "فشل الرفع");
    }
    setSaving(false);
    await load();
  }

  async function deleteFile(fid: number) {
    if (!confirm("حذف هذا الملف؟")) return;
    await fetch(`/api/files/${fid}`, { method: "DELETE" });
    await load();
  }

  async function deleteDocument() {
    if (!confirm("حذف هذه الوثيقة وجميع مرفقاتها نهائياً؟")) return;
    const r = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (r.ok) router.push("/dashboard");
  }

  if (loading || !data) {
    return <div className="text-sm text-muted">جارٍ التحميل…</div>;
  }
  const doc = data.document;
  const canEdit = !me || me.role !== "viewer";
  const canDelete = !me || me.role === "admin";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="text-xs text-muted">
            <Link href={doc.direction === "incoming" ? "/incoming" : "/outgoing"} className="hover:underline">
              {doc.direction === "incoming" ? "الواردة" : "الصادرة"}
            </Link>{" "}
            / <span className="font-mono" dir="ltr">{doc.referenceNo}</span>
          </div>
          <h1 className="text-2xl font-semibold mt-1 break-words">{doc.subject}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`badge badge-${doc.status}`}>{statusLabel(doc.status)}</span>
            <span className={`badge badge-${doc.priority}`}>{priorityLabel(doc.priority)}</span>
            {doc.confidential && <span className="badge">🔒 سري</span>}
            <span className="badge">أُنشئت {formatDate(doc.createdAt)}</span>
          </div>
        </div>
        <div className="flex gap-2">
          {canEdit && !editMode && (
            <button className="btn" onClick={() => setEditMode(true)}>تعديل</button>
          )}
          {canEdit && editMode && (
            <>
              <button className="btn" onClick={() => { setEditMode(false); load(); }}>إلغاء</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ"}</button>
            </>
          )}
          {canDelete && !editMode && (
            <button className="btn btn-danger" onClick={deleteDocument}>حذف</button>
          )}
        </div>
      </div>

      {err && (
        <div className="text-sm text-[var(--danger)] bg-[color-mix(in_oklab,var(--danger)_12%,transparent)] border border-[var(--danger)]/30 rounded-md px-3 py-2">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2 space-y-4">
          {editMode ? (
            <div className="space-y-3">
              <div>
                <label className="label">الموضوع</label>
                <input className="input mt-1" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">{doc.direction === "incoming" ? "المُرسل" : "المستلم"}</label>
                  <input className="input mt-1" value={correspondent} onChange={(e) => setCorrespondent(e.target.value)} />
                </div>
                <div>
                  <label className="label">جهة الاتصال</label>
                  <input className="input mt-1" value={contact} onChange={(e) => setContact(e.target.value)} />
                </div>
                <div>
                  <label className="label">الحالة</label>
                  <select className="select mt-1" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                  </select>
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
                <div>
                  <label className="label">القسم</label>
                  <select className="select mt-1" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                    <option value="">— غير محدد —</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">مُسند إلى</label>
                  <select className="select mt-1" value={assignedToUserId} onChange={(e) => setAssignedToUserId(e.target.value)}>
                    <option value="">— غير محدد —</option>
                    {users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">تاريخ الاستحقاق</label>
                  <input type="date" className="input mt-1" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
                <div className="flex items-end gap-2">
                  <input id="conf" type="checkbox" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} />
                  <label htmlFor="conf" className="text-sm">سري</label>
                </div>
              </div>
              <div>
                <label className="label">المحتوى</label>
                <textarea className="textarea mt-1" rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="label">المحتوى</div>
                <div className="mt-1 whitespace-pre-wrap text-sm">{doc.body || <span className="text-muted">لا يوجد وصف.</span>}</div>
              </div>
              <hr className="border-app" />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4 text-sm">
                <Field label={doc.direction === "incoming" ? "المُرسل" : "المستلم"} value={doc.correspondent} />
                <Field label="جهة الاتصال" value={doc.correspondentContact} />
                <Field label="القسم" value={data.department?.name} />
                <Field label="مُسند إلى" value={data.assignedTo?.fullName} />
                <Field label="تاريخ الوثيقة" value={formatDate(doc.documentDate, { dateStyle: "medium" })} />
                <Field label="تاريخ الاستحقاق" value={doc.dueDate ? formatDate(doc.dueDate, { dateStyle: "medium" }) : "—"} />
                <Field label="آخر تحديث" value={formatDate(doc.updatedAt)} />
                {doc.archivedAt && <Field label="تاريخ الأرشفة" value={formatDate(doc.archivedAt)} />}
              </div>
            </>
          )}
        </div>

        <div className="space-y-4">
          {canEdit && !editMode && (
            <div className="card p-4">
              <div className="label">سير العمل</div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => quickStatus(s)}
                    disabled={s === doc.status || saving}
                    className={`btn text-xs ${s === doc.status ? "opacity-50" : ""}`}
                  >
                    {statusLabel(s)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <div className="label">المرفقات ({data.files.length})</div>
              {canEdit && (
                <label className="btn text-xs cursor-pointer">
                  + رفع
                  <input type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)} accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx,.txt" />
                </label>
              )}
            </div>
            <div className="mt-3 space-y-2">
              {data.files.length === 0 && <div className="text-sm text-muted">لا توجد مرفقات.</div>}
              {data.files.map((f) => (
                <div key={f.id} className="surface-2 rounded-lg p-2 flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-[var(--primary)] text-white flex items-center justify-center text-xs flex-shrink-0">
                    {f.mimeType.includes("pdf") ? "PDF" : f.mimeType.startsWith("image") ? "صورة" : "ملف"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">{f.originalName}</div>
                    <div className="text-[11px] text-muted">{formatBytes(f.size)} • {formatDate(f.uploadedAt)}</div>
                  </div>
                  <a href={`/api/files/${f.id}`} target="_blank" rel="noreferrer" className="btn text-xs" title="عرض">عرض</a>
                  <a href={`/api/files/${f.id}?download=1`} className="btn text-xs" title="تنزيل">↓</a>
                  {canEdit && (
                    <button className="btn text-xs" onClick={() => deleteFile(f.id)}>×</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-0.5">{value || <span className="text-muted">—</span>}</div>
    </div>
  );
}
