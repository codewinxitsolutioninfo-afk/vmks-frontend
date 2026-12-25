"use client";
import Link from "next/link";
import { BedDouble, CalendarClock, ChevronRight, IndianRupee, PhoneCall, UserPlus, Users, LogIn, AlertTriangle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Avatar, ButtonLink, Card, StatCard, StatusBadge } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { can, type ModuleKey } from "@/lib/permissions";
import { useRole } from "@/lib/role";
import { useApi } from "@/lib/use-api";
import { alertText, day, hue, invoiceDue, sessionTitle, sessionType, time, type ApiAdmission, type ApiAlert, type ApiDashboard, type ApiFamilyVisit, type ApiFollowUp, type ApiInvoice, type ApiMedicine, type ApiSession } from "@/lib/mappers";
import { daysAgo, daysSince, fmtDate, inr } from "@/lib/mock-data";

/** Start and end of today in the user's own time zone, for /sessions */
function todayRange() {
  const from = new Date(); from.setHours(0, 0, 0, 0);
  const to = new Date(from); to.setHours(23, 59, 59, 999);
  return `from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;
}

/** Card body: loading, error or empty message, otherwise the list. */
function Body({ of, empty, children }: { of: { loading: boolean; error: string }[]; empty: string | false; children: ReactNode }) {
  const error = of.find((x) => x.error)?.error;
  if (error) return <p className="font-semibold text-red-700">{error}</p>;
  if (of.some((x) => x.loading)) return <p className="text-muted">Loading…</p>;
  return empty ? <p className="text-muted">{empty}</p> : <>{children}</>;
}

// Everything here comes from the centre's own records. There is no sample data on this page.
export default function Dashboard() {
  const { t } = useI18n();
  const { user } = useRole();
  const [sessionsPath] = useState(() => `/sessions?${todayRange()}`);
  const today = daysAgo(0);
  // Ask only for what this role may see (user.name is empty until sign-in is confirmed)
  const sees = (module: ModuleKey) => !!user.name && can(user.role, module);
  const path = (module: ModuleKey, url: string) => (sees(module) ? url : null);

  const numbers = useApi<ApiDashboard | null>(path("dashboard", "/reports/dashboard"), null);
  const alerts = useApi<ApiAlert[]>(path("dashboard", "/vitals/alerts"), []);
  const sessions = useApi<ApiSession[]>(path("counselling", sessionsPath), []);
  const admissions = useApi<ApiAdmission[]>(path("admissions", "/admissions"), []);
  const due = useApi<ApiFollowUp[]>(path("followUps", "/follow-ups?view=due"), []);
  const upcoming = useApi<ApiFollowUp[]>(path("followUps", "/follow-ups?view=upcoming"), []);
  const visits = useApi<ApiFamilyVisit[]>(path("family", "/family-visits"), []);
  const invoices = useApi<ApiInvoice[]>(path("billing", "/billing/invoices"), []);
  const medicines = useApi<ApiMedicine[]>(path("medicines", "/medicines"), []);

  const n = numbers.data;
  const num = (v?: number) => v ?? "—";
  const current = admissions.data.filter((a) => !a.dischargeDate).slice(0, 5);
  const followUps = [...due.data, ...upcoming.data];
  const todaysSessions = sessions.data.filter((s) => s.status !== "CANCELLED");

  // Today's tasks are worked out from visits, follow-ups, unpaid invoices and medicine stock
  const lowStock = medicines.data.filter((m) => m.lowStock).map((m) => m.name);
  const tasks: { id: string; text: string; note: string; when: string; href: string }[] = [
    ...visits.data.filter((v) => day(v.visitAt) === today).sort((a, b) => a.visitAt.localeCompare(b.visitAt))
      .map((v) => ({ id: v.id, text: `Family visit: ${v.visitor} for ${v.patient.name}`, note: v.relation, when: time(v.visitAt), href: `/patients/${v.patient.id}` })),
    ...followUps.filter((f) => day(f.dueDate)! <= today)
      .map((f) => ({ id: f.id, text: `Follow-up: ${f.patient.name}`, note: f.mode, when: day(f.dueDate)! < today ? "Overdue" : "Today", href: `/patients/${f.patient.id}` })),
    ...invoices.data.filter((i) => i.status !== "PAID" && invoiceDue(i) > 0)
      .map((i) => ({ id: i.id, text: `Collect payment: ${i.patient.name}`, note: i.number, when: inr(invoiceDue(i)), href: `/patients/${i.patient.id}` })),
    ...(lowStock.length ? [{ id: "stock", text: `Order medicines: ${lowStock.slice(0, 3).join(", ")}${lowStock.length > 3 ? ` and ${lowStock.length - 3} more` : ""}`, note: "Below reorder level", when: "", href: "/medicines" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="text-[28px] font-bold">{t("goodMorning")}, {user.name.split(" ").slice(0, 2).join(" ")}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/patients/new"><UserPlus className="size-5" />{t("newPatient")}</ButtonLink>
          <ButtonLink href="/admissions" variant="secondary"><LogIn className="size-5" />{t("newAdmission")}</ButtonLink>
          <ButtonLink href="/billing" variant="secondary"><IndianRupee className="size-5" />{t("takePayment")}</ButtonLink>
        </div>
      </div>

      {numbers.error && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">{numbers.error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label={t("inCenter")} value={num(n?.inCenter)} icon={<Users />} href="/patients" note={n ? `${n.admittedToday} ${t("admittedToday").toLowerCase()}` : undefined} />
        <StatCard label={t("bedsFree")} value={n ? `${n.freeBeds} / ${n.beds}` : "—"} icon={<BedDouble />} href="/admissions" tone="blue" />
        <StatCard label={t("sessionsToday")} value={num(n?.sessionsToday)} icon={<CalendarClock />} href="/counselling" />
        {sees("billing") && <StatCard label={t("pendingPayments")} value={n ? inr(n.pendingAmount ?? 0) : "—"} icon={<IndianRupee />} href="/billing" tone="amber" note={n ? `${n.pendingInvoices ?? 0} invoices` : undefined} />}
        <StatCard label={t("followUpsDue")} value={num(n?.followUpsDue)} icon={<PhoneCall />} href="/follow-ups" tone={n?.followUpsDue ? "amber" : "teal"} />
        <StatCard label={t("admittedToday")} value={num(n?.admittedToday)} icon={<LogIn />} href="/admissions" />
      </div>

      {alerts.error && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">Could not load health alerts: {alerts.error}</p>}
      {alerts.data.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          <p className="flex items-center gap-2 font-bold"><AlertTriangle className="size-5" /> Needs attention</p>
          <ul className="mt-2 space-y-1">
            {alerts.data.map((a) => (
              <li key={a.id}><Link className="font-semibold underline" href={`/patients/${a.patient.id}`}>{a.patient.name}</Link>: {alertText(a)}. {a.note}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title={t("todaysTasks")} className="xl:col-span-2" action={tasks.length > 0 && <span className="text-muted">{tasks.length}</span>}>
          <Body of={[visits, due, upcoming, invoices, medicines]} empty={!tasks.length && "Nothing pending today."}>
            <ul className="divide-y divide-line">
              {tasks.slice(0, 8).map((task) => (
                <li key={task.id}>
                  <Link href={task.href} className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1"><span className="block">{task.text}</span><span className="block text-sm text-muted">{task.note}</span></span>
                    <span className="whitespace-nowrap text-muted">{task.when}</span>
                    <ChevronRight className="size-5 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
            {tasks.length > 8 && <p className="pt-3 text-sm text-muted">and {tasks.length - 8} more</p>}
          </Body>
        </Card>

        {sees("counselling") && (
          <Card title="Today's sessions" action={<Link href="/counselling" className="font-semibold text-brand-700">Calendar</Link>}>
            <Body of={[sessions]} empty={!todaysSessions.length && "No sessions booked for today."}>
              <ul className="space-y-3">
                {todaysSessions.map((s) => (
                  <li key={s.id} className="flex gap-3">
                    <span className="w-14 shrink-0 font-bold">{time(s.startsAt)}</span>
                    <span className="min-w-0"><span className="block font-semibold">{sessionTitle(s)}</span><span className="block text-sm text-muted">{[sessionType(s), s.counsellor?.name].filter(Boolean).join(" · ")}</span></span>
                  </li>
                ))}
              </ul>
            </Body>
          </Card>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {sees("admissions") && (
          <Card title="Recent admissions" action={<Link href="/patients" className="font-semibold text-brand-700">All patients</Link>}>
            <Body of={[admissions]} empty={!current.length && "No patients are admitted right now."}>
              <ul className="divide-y divide-line">
                {current.map((a) => (
                  <li key={a.id}>
                    <Link href={`/patients/${a.patient.id}`} className="flex items-center gap-3 py-3">
                      <Avatar name={a.patient.name} hue={hue(a.patient.id)} />
                      <span className="min-w-0 flex-1"><span className="block font-semibold">{a.patient.name}</span><span className="block text-sm text-muted">{a.patient.addictionType} · {a.bed ? `Bed ${a.bed.number}` : a.type}</span></span>
                      <span className="text-right text-sm text-muted">Day {daysSince(day(a.admitDate)) + 1}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Body>
          </Card>
        )}
        {sees("followUps") && (
          <Card title="Follow-ups due" action={<Link href="/follow-ups" className="font-semibold text-brand-700">Open</Link>}>
            <Body of={[due, upcoming]} empty={!followUps.length && "No follow-ups due."}>
              <ul className="divide-y divide-line">
                {followUps.slice(0, 5).map((f) => { const on = day(f.dueDate)!; return (
                  <li key={f.id}>
                    <Link href={`/patients/${f.patient.id}`} className="flex items-center gap-3 py-3">
                      <Avatar name={f.patient.name} hue={hue(f.patient.id)} />
                      <span className="min-w-0 flex-1"><span className="block font-semibold">{f.patient.name}</span><span className="block text-sm text-muted">{f.mode}{f.patient.soberSince && ` · ${daysSince(day(f.patient.soberSince))} days sober`}</span></span>
                      {on < today ? <StatusBadge status="Overdue" /> : on === today ? <span className="font-semibold text-amber-700">Today</span> : <span className="text-sm text-muted">{fmtDate(on)}</span>}
                    </Link>
                  </li>
                ); })}
              </ul>
            </Body>
          </Card>
        )}
      </div>
    </div>
  );
}
