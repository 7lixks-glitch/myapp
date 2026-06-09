"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

type Me = {
  id: number;
  email: string;
  fullName: string;
  role: "admin" | "employee" | "viewer";
} | null;

const navItems = [
  { href: "/dashboard", label: "لوحة المعلومات", icon: "grid" },
  { href: "/incoming", label: "الوارد", icon: "in" },
  { href: "/outgoing", label: "الصادر", icon: "out" },
  { href: "/archive", label: "الأرشيف", icon: "archive" },
  { href: "/search", label: "بحث", icon: "search" },
];

const adminItems = [
  { href: "/users", label: "المستخدمون", icon: "users" },
  { href: "/departments", label: "الأقسام", icon: "dept" },
  { href: "/audit", label: "سجل التدقيق", icon: "audit" },
];

function Icon({ name }: { name: string }) {
  const c = "currentColor";
  const props = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: c, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "grid":
      return (<svg {...props}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>);
    case "in":
      return (<svg {...props}><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>);
    case "out":
      return (<svg {...props}><path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M5 3h14"/></svg>);
    case "archive":
      return (<svg {...props}><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>);
    case "search":
      return (<svg {...props}><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>);
    case "users":
      return (<svg {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>);
    case "dept":
      return (<svg {...props}><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01"/></svg>);
    case "audit":
      return (<svg {...props}><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>);
    default:
      return null;
  }
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setMe(d.user))
      .catch(() => {});
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  const isAdmin = !me || me.role === "admin";

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static z-40 inset-y-0 right-0 w-64 surface border-l border-app transform transition-transform duration-150 ${
          open ? "translate-x-0" : "translate-x-full"
        } lg:translate-x-0 flex flex-col`}
      >
        <div className="px-5 py-4 border-b border-app flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--primary)] text-white flex items-center justify-center font-bold">ن</div>
          <div>
            <div className="font-semibold leading-tight">CDCS</div>
            <div className="text-[11px] text-muted leading-tight">إدارة المراسلات والوثائق</div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-muted px-3 py-2">مساحة العمل</div>
          {navItems.map((it) => {
            const active = pathname === it.href || pathname.startsWith(it.href + "/");
            return (
              <Link
                key={it.href}
                href={it.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${
                  active ? "bg-[var(--surface-2)] font-medium" : "hover:bg-[var(--surface-2)] text-muted"
                }`}
              >
                <Icon name={it.icon} />
                <span>{it.label}</span>
              </Link>
            );
          })}
          {isAdmin && (
            <>
              <div className="text-[10px] uppercase tracking-wider text-muted px-3 py-2 mt-3">الإدارة</div>
              {adminItems.map((it) => {
                const active = pathname === it.href || pathname.startsWith(it.href + "/");
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${
                      active ? "bg-[var(--surface-2)] font-medium" : "hover:bg-[var(--surface-2)] text-muted"
                    }`}
                  >
                    <Icon name={it.icon} />
                    <span>{it.label}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>
        <div className="p-3 border-t border-app">
          <div className="px-3 py-2 rounded-lg surface-2">
            <div className="text-sm font-medium truncate">وصول مفتوح</div>
            <div className="text-[11px] text-muted truncate">لا يوجد تسجيل دخول</div>
          </div>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 surface border-b border-app flex items-center justify-between px-4 sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <button
              className="btn btn-ghost lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="فتح القائمة"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
            <div className="text-sm text-muted hidden sm:block">نظام إدارة المراسلات والوثائق</div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
