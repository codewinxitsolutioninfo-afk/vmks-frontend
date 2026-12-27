"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, Search, Leaf, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { NAV } from "./nav";
import { useI18n, type Lang } from "@/lib/i18n";
import { ROLE_ACCESS, ROLE_LABEL, useRole } from "@/lib/role";
import { can } from "@/lib/permissions";
import { useApi } from "@/lib/use-api";
import { alertText, toPatient, type ApiAlert, type ApiDashboard, type ApiMedicine, type ApiPatient } from "@/lib/mappers";
import type { Patient } from "@/lib/format";
import { Avatar, StatusBadge, cn } from "./ui";
import { api } from "@/lib/api";

function useNav() {
  const { user } = useRole();
  return NAV.filter((n) => ROLE_ACCESS[user.role].includes(n.key));
}

function Brand() {
  const { user } = useRole();
  const home = user.role === "SUPER_ADMIN" ? "/centres" : "/dashboard";
  return (
    <Link href={home} className="flex items-center gap-2.5 px-2">
      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white"><Leaf className="size-5" /></span>
      <span className="leading-tight">
        <span className="block text-lg font-bold">Vyasan Mukti</span>
        <span className="block max-w-40 truncate text-sm text-muted">{user.role === "SUPER_ADMIN" ? "Platform owner" : user.center ? `${user.center.name} · ${user.center.code}` : "Kendra"}</span>
      </span>
    </Link>
  );
}

function Sidebar() {
  const nav = useNav();
  const path = usePathname();
  const { t } = useI18n();
  return (
    <aside className="no-print fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-card lg:flex">
      <div className="py-5 px-3"><Brand /></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {nav.map(({ key, href, icon: Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <Link key={key} href={href}
              className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors",
                active ? "bg-brand-50 text-brand-800 dark:bg-brand-900 dark:text-brand-100" : "text-muted hover:bg-soft hover:text-ink")}>
              <Icon className="size-5 shrink-0" /> {t(key)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

function MobileNav() {
  const nav = useNav();
  const path = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const main = nav.slice(0, 4);
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-card lg:hidden">
        {main.map(({ key, href, icon: Icon }) => (
          <Link key={key} href={href} className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold",
            path.startsWith(href) ? "text-brand-700 dark:text-brand-300" : "text-muted")}>
            <Icon className="size-6" /><span className="max-w-full truncate px-1">{t(key)}</span>
          </Link>
        ))}
        <button onClick={() => setOpen(true)} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold text-muted">
          <Menu className="size-6" />{t("more")}
        </button>
      </nav>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-card p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><Brand /><button aria-label="Close" onClick={() => setOpen(false)} className="p-2"><X /></button></div>
            <div className="grid grid-cols-3 gap-2">
              {nav.map(({ key, href, icon: Icon }) => (
                <Link key={key} href={href} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl bg-soft p-2 text-center text-sm font-semibold">
                  <Icon className="size-6 text-brand-700" />{t(key)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function PatientSearch() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const router = useRouter();
  // Wait until typing stops, then search the centre's own patients
  const [term, setTerm] = useState("");
  useEffect(() => { const id = setTimeout(() => setTerm(q.trim()), 250); return () => clearTimeout(id); }, [q]);
  const { data, loading, error } = useApi<Patient[]>(term ? `/patients?pageSize=6&q=${encodeURIComponent(term)}` : null, [], (raw: { items: ApiPatient[] }) => raw.items.map(toPatient));
  const searching = loading || term !== q.trim();
  const results = searching ? [] : data;
  return (
    <div className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" />
      <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
        onKeyDown={(e) => { if (e.key === "Enter" && results[0]) { router.push(`/patients/${results[0].id}`); setQ(""); } }}
        placeholder={t("search")} aria-label={t("search")}
        className="min-h-11 w-full rounded-xl border border-line bg-soft pl-11 pr-3 text-base placeholder:text-muted focus:border-brand-500 focus:bg-card focus:outline-none" />
      {focus && q.trim() && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-card shadow-lg">
          {results.length === 0 ? <p className="p-4 text-muted">{searching ? "Searching…" : error || `No patient found for “${q}”.`}</p> :
            results.map((p) => (
              <Link key={p.id} href={`/patients/${p.id}`} onClick={() => setQ("")} className="flex items-center gap-3 px-4 py-2.5 hover:bg-soft">
                <Avatar name={p.name} hue={p.photoHue} size={36} />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{p.regNo} · {p.phone}</span></span>
                <StatusBadge status={p.status} />
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}

const LANGS: { v: Lang; l: string }[] = [{ v: "mr", l: "मराठी" }, { v: "hi", l: "हिंदी" }, { v: "en", l: "EN" }];

/** Bell menu: worked out from the centre's own records. */
function useNotifications() {
  const { user } = useRole();
  const staff = !!user.name && user.role !== "SUPER_ADMIN";
  const { data: alerts } = useApi<ApiAlert[]>(staff ? "/vitals/alerts" : null, []);
  const { data: numbers } = useApi<ApiDashboard | null>(staff ? "/reports/dashboard" : null, null);
  const { data: medicines } = useApi<ApiMedicine[]>(staff && can(user.role, "medicines") ? "/medicines" : null, []);
  const list = alerts.map((a) => ({ id: a.id, text: `${a.patient.name}: ${alertText(a)}`, tone: "text-red-600", href: `/patients/${a.patient.id}` }));
  const low = medicines.filter((m) => m.lowStock).length;
  if (low) list.push({ id: "stock", text: `${low} ${low === 1 ? "medicine is" : "medicines are"} below reorder level`, tone: "text-amber-600", href: "/medicines" });
  const due = numbers?.followUpsDue ?? 0;
  if (due && can(user.role, "followUps")) list.push({ id: "follow-ups", text: `${due} ${due === 1 ? "follow-up" : "follow-ups"} due`, tone: "text-brand-700", href: "/follow-ups" });
  return list;
}

function TopBar() {
  const { lang, setLang, t } = useI18n();
  const { user } = useRole();
  const router = useRouter();
  const notifications = useNotifications();
  const [menu, setMenu] = useState<"" | "bell" | "profile">("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setMenu(""); };
    document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h);
  }, []);
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 lg:px-8">
        <div className="lg:hidden"><Link href="/dashboard" className="flex size-10 items-center justify-center rounded-xl bg-brand-600 text-white"><Leaf className="size-5" /></Link></div>
        {user.role !== "SUPER_ADMIN" && <PatientSearch />}
        <div ref={ref} className="ml-auto flex items-center gap-2">
          <div className="hidden sm:inline-flex rounded-xl bg-soft p-1" role="group" aria-label="Language">
            {LANGS.map((x) => (
              <button key={x.v} onClick={() => setLang(x.v)} className={cn("min-h-9 rounded-lg px-3 text-[15px] font-semibold", lang === x.v ? "bg-card shadow-sm" : "text-muted")}>{x.l}</button>
            ))}
          </div>
          <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="sm:hidden min-h-11 rounded-xl border border-line bg-card px-2">
            {LANGS.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
          </select>
          <div className="relative">
            <button aria-label="Notifications" onClick={() => setMenu(menu === "bell" ? "" : "bell")} className="relative rounded-xl p-2.5 hover:bg-soft">
              <Bell className="size-6" />{notifications.length > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-red-500 ring-2 ring-card" />}
            </button>
            {menu === "bell" && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-line bg-card p-2 shadow-lg">
                <p className="px-3 py-2 font-bold">Notifications</p>
                {notifications.map((n) => <Link key={n.id} href={n.href} onClick={() => setMenu("")} className={cn("block rounded-lg px-3 py-2 font-semibold hover:bg-soft", n.tone)}>{n.text}</Link>)}
                {!notifications.length && <p className="px-3 py-2 text-muted">Nothing new.</p>}
              </div>
            )}
          </div>
          <div className="relative">
            <button onClick={() => setMenu(menu === "profile" ? "" : "profile")} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-soft">
              <Avatar name={user.name} hue={170} size={36} />
              <span className="hidden text-left md:block"><span className="block font-semibold leading-tight">{user.name}</span><span className="block text-sm text-muted">{ROLE_LABEL[user.role]}</span></span>
              <ChevronDown className="hidden size-4 md:block" />
            </button>
            {menu === "profile" && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-line bg-card p-2 shadow-lg">
                <Link href="/settings" className="block rounded-lg px-3 py-2.5 font-semibold hover:bg-soft">{t("settings")}</Link>
                <button onClick={async () => { await api("/auth/logout", { method: "POST" }).catch(() => {}); localStorage.removeItem("vm-user"); router.push("/login"); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 font-semibold text-red-600 hover:bg-soft"><LogOut className="size-5" />{t("logout")}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/** Keeps the platform owner on /centres and centre staff away from it. */
function useHomeGuard() {
  const { user } = useRole();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (user.role === "SUPER_ADMIN" && !path.startsWith("/centres")) router.replace("/centres");
    if (user.role !== "SUPER_ADMIN" && path.startsWith("/centres")) router.replace("/dashboard");
  }, [user.role, path, router]);
}

export function AppShell({ children }: { children: ReactNode }) {
  useHomeGuard();
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="lg:pl-64">
        <TopBar />
        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 lg:px-8 lg:pb-10">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
