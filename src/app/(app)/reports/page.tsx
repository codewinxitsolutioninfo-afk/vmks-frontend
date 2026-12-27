"use client";
import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { Button, Card, DataState, PageHeader, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { daysAgo, inr } from "@/lib/format";
import { day, invoiceDue, invoiceStatus, invoiceTotal, medicineName, sessionTitle, sessionType, time, title, type ApiAdmission, type ApiFollowUp, type ApiInvoice, type ApiMedicine, type ApiMonth, type ApiSession, type ApiWard } from "@/lib/mappers";
import type { ModuleKey } from "@/lib/permissions";
import { useAccess, useApi, useSave } from "@/lib/use-api";

type Cell = string | number | null | undefined;
type Export = { name: string; module: ModuleKey; head: string[]; rows: () => Promise<Cell[][]> };

const admissions = () => api<ApiAdmission[]>("/admissions");
const invoices = () => api<ApiInvoice[]>("/billing/invoices");
const EXPORTS: Export[] = [
  { name: "Admission register", module: "admissions", head: ["Reg no", "Patient", "Substance", "Type", "Ward", "Bed", "Admitted", "Discharged"],
    rows: async () => (await admissions()).map((a) => [a.patient.regNo, a.patient.name, a.patient.addictionType, a.type, a.bed?.ward.name, a.bed?.number, day(a.admitDate), day(a.dischargeDate)]) },
  { name: "Discharge register", module: "admissions", head: ["Reg no", "Patient", "Admitted", "Discharged", "Note"],
    rows: async () => (await admissions()).filter((a) => a.dischargeDate).map((a) => [a.patient.regNo, a.patient.name, day(a.admitDate), day(a.dischargeDate), a.dischargeNote]) },
  { name: "Bed occupancy today", module: "admissions", head: ["Ward", "Bed", "Status", "Patient", "Reg no", "Admitted"],
    rows: async () => (await api<ApiWard[]>("/admissions/beds")).flatMap((w) => w.beds.map((b) => { const a = b.admissions[0]; return [w.name, b.number, a ? "Occupied" : "Free", a?.patient.name, a?.patient.regNo, day(a?.admitDate)]; })) },
  { name: "Medicine stock and expiry", module: "medicines", head: ["Medicine", "Form", "Batch", "Quantity", "Expiry", "Total stock", "Reorder at"],
    rows: async () => (await api<ApiMedicine[]>("/medicines")).flatMap((m): Cell[][] => m.stock.length ? m.stock.map((b) => [medicineName(m), m.form, b.batchNo, b.quantity, day(b.expiry), m.total, m.reorderAt]) : [[medicineName(m), m.form, "", 0, "", m.total, m.reorderAt]]) },
  { name: "Payments received", module: "billing", head: ["Date", "Invoice", "Patient", "Amount", "Mode", "Reference"],
    rows: async () => (await invoices()).flatMap((i) => i.payments.map((p) => [day(p.paidAt), i.number, i.patient.name, Number(p.amount), p.mode, p.reference])) },
  { name: "Outstanding dues", module: "billing", head: ["Invoice", "Date", "Reg no", "Patient", "Total", "Balance", "Status"],
    rows: async () => (await invoices()).filter((i) => invoiceDue(i) > 0).map((i) => [i.number, day(i.createdAt), i.patient.regNo, i.patient.name, invoiceTotal(i), invoiceDue(i), invoiceStatus(i)]) },
  { name: "Follow-up outcomes and relapse", module: "followUps", head: ["Patient", "By", "Due", "Done", "Relapse", "Outcome"],
    rows: async () => (await api<ApiFollowUp[]>("/follow-ups?view=done")).map((f) => [f.patient.name, f.mode, day(f.dueDate), day(f.doneDate), f.relapse ? "Yes" : "No", f.outcome]) },
  { name: "Counselling sessions (last 90 days)", module: "counselling", head: ["Date", "Time", "Session", "Type", "Patient", "Counsellor", "Minutes", "Status"],
    rows: async () => (await api<ApiSession[]>(`/sessions?from=${daysAgo(90)}&to=${encodeURIComponent(new Date().toISOString())}`)).map((s) => [day(s.startsAt), time(s.startsAt), sessionTitle(s), sessionType(s), s.patient?.name, s.counsellor?.name, s.durationMin, title(s.status)]) },
];

function Bars({ data, keys, colors, fmt = String }: { data: { label: string; values: Record<string, number> }[]; keys: string[]; colors: string[]; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...data.flatMap((d) => keys.map((k) => d.values[k])));
  return (
    <div className="flex h-64 items-end gap-3">
      {data.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center gap-2">
          <div className="flex w-full flex-1 items-end justify-center gap-1">
            {keys.map((k, i) => (
              <div key={k} className="group relative w-full max-w-7 rounded-t-md" style={{ height: `${(d.values[k] / max) * 100}%`, background: colors[i] }}>
                <span className="absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 text-xs text-card group-hover:block">{fmt(d.values[k])}</span>
              </div>
            ))}
          </div>
          <span className="text-sm text-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const may = useAccess();
  const { saving, save } = useSave();
  const [months, setMonths] = useState("6");
  const monthly = useApi<ApiMonth[]>(may("reports") ? `/reports/monthly?months=${months}` : null, []);
  const substances = useApi<{ label: string; value: number }[]>(may("reports") ? "/reports/substances" : null, []);
  const total = substances.data.reduce((s, x) => s + x.value, 0);
  const sum = (k: "admissions" | "discharges" | "relapses" | "revenue") => monthly.data.reduce((s, m) => s + (m[k] ?? 0), 0);
  const money = monthly.data.some((m) => m.revenue !== undefined);
  // Months come oldest first and end with the current one
  const bars = monthly.data.map((m, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (monthly.data.length - 1 - i));
    return { label: d.toLocaleDateString("en-IN", { month: "short" }), values: { admissions: m.admissions, discharges: m.discharges, revenue: m.revenue ?? 0 } };
  });
  const any = sum("admissions") + sum("discharges") > 0;
  const exports = EXPORTS.filter((e) => may(e.module));

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle={`Last ${months} months`}
        actions={<><div className="w-48"><Select value={months} onChange={(e) => setMonths(e.target.value)} options={["3", "6", "12"].map((v) => ({ value: v, label: `Last ${v} months` }))} aria-label="Period" /></div><Button variant="secondary" onClick={() => window.print()}><Printer className="size-5" />Print / PDF</Button></>} />
      <DataState of={[monthly, substances]} empty={false}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[["Admissions", sum("admissions")], ["Discharges", sum("discharges")], ["Relapses", sum("relapses")], ...(money ? [["Revenue", inr(sum("revenue"))]] : [])].map(([l, v]) => (
            <Card key={l}><p className="text-muted">{l}</p><p className="text-3xl font-bold">{v}</p></Card>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Admissions and discharges" action={<div className="flex gap-3 text-sm"><span className="flex items-center gap-1"><span className="size-3 rounded bg-brand-500" />Admitted</span><span className="flex items-center gap-1"><span className="size-3 rounded bg-sky-300" />Discharged</span></div>}>
            {any ? <Bars data={bars} keys={["admissions", "discharges"]} colors={["var(--color-brand-500)", "#7dd3fc"]} /> : <p className="text-muted">No admissions in this period.</p>}
          </Card>
          {money && <Card title="Revenue collected">
            {sum("revenue") > 0 ? <Bars data={bars} keys={["revenue"]} colors={["var(--color-brand-600)"]} fmt={inr} /> : <p className="text-muted">No payments in this period.</p>}
          </Card>}
          <Card title="Patients by substance">
            {!total && <p className="text-muted">No patients registered yet.</p>}
            <ul className="space-y-3">
              {substances.data.map((a) => (
                <li key={a.label}><div className="mb-1 flex justify-between"><span>{a.label}</span><b>{a.value} ({Math.round((a.value / total) * 100)}%)</b></div>
                  <div className="h-3 rounded-full bg-soft"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(a.value / substances.data[0].value) * 100}%` }} /></div></li>
              ))}
            </ul>
          </Card>
          <Card title="Download for Excel" className="no-print">
            <ul className="divide-y divide-line">
              {exports.map((e) => (
                <li key={e.name} className="flex items-center justify-between py-2.5"><span>{e.name}</span>
                  <Button variant="ghost" className="min-h-10" disabled={saving} onClick={() => save(async () => downloadCsv(`${e.name} ${daysAgo(0)}`, e.head, await e.rows()), `${e.name} downloaded`)}><Download className="size-5" />Excel</Button></li>
              ))}
            </ul>
          </Card>
        </div>
      </DataState>
    </div>
  );
}
