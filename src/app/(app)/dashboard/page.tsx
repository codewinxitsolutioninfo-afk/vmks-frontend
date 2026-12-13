"use client";
import Link from "next/link";
import { BedDouble, CalendarClock, IndianRupee, PhoneCall, UserPlus, Users, LogIn, AlertTriangle, CheckCircle2, Circle } from "lucide-react";
import { useState } from "react";
import { Avatar, ButtonLink, Card, StatCard, StatusBadge, cn } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { useApi } from "@/lib/use-api";
import { BEDS, FOLLOW_UPS, INVOICES, PATIENTS, SESSIONS, VITALS, daysAgo, daysSince, getPatient, inr, invoiceStatus, invoiceTotal } from "@/lib/mock-data";

const TASKS = [
  { id: 1, text: "Morning medicines round (Ward A, B, Detox)", time: "8:00 AM", who: "Nurse" },
  { id: 2, text: "Group session: Relapse prevention (CBT)", time: "9:30 AM", who: "Priya Shinde" },
  { id: 3, text: "Santosh Kale: CIWA check every 4 hours", time: "10:00 AM", who: "Dr. Sunil Patil" },
  { id: 4, text: "Family visit: Sunita Bhosale for Rajesh", time: "11:00 AM", who: "Reception" },
  { id: 5, text: "Call Vikas Shinde (90-day follow-up)", time: "12:00 PM", who: "Snehal Deshmukh" },
  { id: 6, text: "Collect pending payment: Santosh Kale", time: "3:00 PM", who: "Kavita Joshi" },
  { id: 7, text: "Order Lorazepam and Naltrexone stock", time: "5:00 PM", who: "Admin" },
];

export default function Dashboard() {
  const { t } = useI18n();
  const { user } = useRole();
  const [done, setDone] = useState<number[]>([1]);
  const admitted = PATIENTS.filter((p) => p.status === "Admitted");
  const today = daysAgo(0);
  const admittedToday = admitted.filter((p) => p.admitDate === today);
  const freeBeds = BEDS.filter((b) => !b.patientId).length;
  const sessionsToday = SESSIONS.filter((s) => s.day === 2);
  const pending = INVOICES.filter((i) => invoiceStatus(i) !== "Paid");
  const pendingAmt = pending.reduce((s, i) => s + invoiceTotal(i) - i.paid, 0);
  const dueFollow = FOLLOW_UPS.filter((f) => !f.done && f.due <= today);
  // Live: numbers from GET /api/reports/dashboard
  const { data: live } = useApi<{ inCenter: number; beds: number; freeBeds: number; sessionsToday: number; followUpsDue: number; admittedToday: number; pendingInvoices?: number; pendingAmount?: number } | null>("/reports/dashboard", null);
  const alerts = VITALS.filter((v) => v.date === today && (v.pulse > 95 || v.craving >= 8));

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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label={t("inCenter")} value={live ? live.inCenter : admitted.length + 11} icon={<Users />} href="/patients" note={`${live ? live.admittedToday : admittedToday.length} ${t("admittedToday").toLowerCase()}`} />
        <StatCard label={t("bedsFree")} value={live ? `${live.freeBeds} / ${live.beds}` : `${freeBeds} / ${BEDS.length}`} icon={<BedDouble />} href="/admissions" tone="blue" />
        <StatCard label={t("sessionsToday")} value={live ? live.sessionsToday : sessionsToday.length} icon={<CalendarClock />} href="/counselling" />
        <StatCard label={t("pendingPayments")} value={inr(live ? live.pendingAmount ?? 0 : pendingAmt)} icon={<IndianRupee />} href="/billing" tone="amber" note={`${live ? live.pendingInvoices ?? 0 : pending.length} invoices`} />
        <StatCard label={t("followUpsDue")} value={live ? live.followUpsDue : dueFollow.length} icon={<PhoneCall />} href="/follow-ups" tone={dueFollow.length ? "amber" : "teal"} />
        <StatCard label={t("admittedToday")} value={live ? live.admittedToday : admittedToday.length} icon={<LogIn />} href="/admissions" />
      </div>

      {alerts.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          <p className="flex items-center gap-2 font-bold"><AlertTriangle className="size-5" /> Needs attention</p>
          <ul className="mt-2 space-y-1">
            {alerts.map((v) => { const p = getPatient(v.patientId)!; return (
              <li key={v.patientId}><Link className="font-semibold underline" href={`/patients/${p.id}`}>{p.name}</Link>: pulse {v.pulse}, craving {v.craving}/10. {v.note}</li>
            ); })}
          </ul>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title={t("todaysTasks")} className="xl:col-span-2" action={<span className="text-muted">{done.length} of {TASKS.length} done</span>}>
          <ul className="divide-y divide-line">
            {TASKS.map((task) => {
              const isDone = done.includes(task.id);
              return (
                <li key={task.id}>
                  <button onClick={() => setDone(isDone ? done.filter((d) => d !== task.id) : [...done, task.id])} className="flex w-full items-center gap-3 py-3 text-left">
                    {isDone ? <CheckCircle2 className="size-6 shrink-0 text-brand-600" /> : <Circle className="size-6 shrink-0 text-line" />}
                    <span className="flex-1"><span className={cn("block", isDone && "text-muted line-through")}>{task.text}</span><span className="block text-sm text-muted">{task.who}</span></span>
                    <span className="whitespace-nowrap text-muted">{task.time}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card title="Today's sessions" action={<Link href="/counselling" className="font-semibold text-brand-700">Calendar</Link>}>
          <ul className="space-y-3">
            {sessionsToday.map((s) => (
              <li key={s.id} className="flex gap-3">
                <span className="w-14 shrink-0 font-bold">{s.start}</span>
                <span className="min-w-0"><span className="block font-semibold">{s.title}</span><span className="block text-sm text-muted">{s.type} · {s.counsellor}</span></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Recent admissions" action={<Link href="/patients" className="font-semibold text-brand-700">All patients</Link>}>
          <ul className="divide-y divide-line">
            {[...admitted].sort((a, b) => (b.admitDate! > a.admitDate! ? 1 : -1)).slice(0, 5).map((p) => (
              <li key={p.id}>
                <Link href={`/patients/${p.id}`} className="flex items-center gap-3 py-3">
                  <Avatar name={p.name} hue={p.photoHue} />
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{p.addiction} · Bed {p.bed}</span></span>
                  <span className="text-right text-sm text-muted">Day {daysSince(p.admitDate) + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Follow-ups due" action={<Link href="/follow-ups" className="font-semibold text-brand-700">Open</Link>}>
          <ul className="divide-y divide-line">
            {FOLLOW_UPS.filter((f) => !f.done).map((f) => { const p = getPatient(f.patientId)!; return (
              <li key={f.id} className="flex items-center gap-3 py-3">
                <Avatar name={p.name} hue={p.photoHue} />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{f.mode} · {daysSince(p.soberSince)} days sober</span></span>
                {f.due < today ? <StatusBadge status="Overdue" /> : f.due === today ? <span className="font-semibold text-amber-700">Today</span> : <span className="text-sm text-muted">Upcoming</span>}
              </li>
            ); })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
