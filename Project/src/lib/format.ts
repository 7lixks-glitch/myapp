export function formatDate(d: string | Date | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar", opts ?? { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function formatDay(d: string | Date | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(date);
}

export function formatBytes(b: number) {
  if (!b && b !== 0) return "—";
  const units = ["بايت", "ك.ب", "م.ب", "ج.ب"];
  let i = 0;
  let n = b;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function statusLabel(s: string) {
  switch (s) {
    case "received": return "مستلم";
    case "in_progress": return "قيد المعالجة";
    case "approved": return "معتمد";
    case "rejected": return "مرفوض";
    case "archived": return "مؤرشف";
    default: return s;
  }
}

export function priorityLabel(p: string) {
  switch (p) {
    case "low": return "منخفضة";
    case "normal": return "عادية";
    case "high": return "عالية";
    case "urgent": return "عاجلة";
    default: return p;
  }
}

export function roleLabel(r: string) {
  switch (r) {
    case "admin": return "مدير";
    case "employee": return "موظف";
    case "viewer": return "مطالع";
    default: return r;
  }
}

export function directionLabel(d: string) {
  if (d === "incoming") return "وارد";
  if (d === "outgoing") return "صادر";
  return d;
}
