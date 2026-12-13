"use client";
import { Download } from "lucide-react";
import { Button, Card, PageHeader, Select } from "@/components/ui";
import { useToast } from "@/components/toast";
import { ADDICTION_MIX, MONTHLY, inr } from "@/lib/mock-data";

function Bars({ data, keys, colors, fmt = String }: { data: Record<string, number | string>[]; keys: string[]; colors: string[]; fmt?: (n: number) => string }) {
  const max = Math.max(...data.flatMap((d) => keys.map((k) => d[k] as number)));
  return (
    <div className="flex h-64 items-end gap-3">
      {data.map((d) => (
        <div key={d.m as string} className="flex h-full flex-1 flex-col items-center gap-2">
          <div className="flex w-full flex-1 items-end justify-center gap-1">
            {keys.map((k, i) => (
              <div key={k} className="group relative w-full max-w-7 rounded-t-md" style={{ height: `${((d[k] as number) / max) * 100}%`, background: colors[i] }}>
                <span className="absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 text-xs text-card group-hover:block">{fmt(d[k] as number)}</span>
              </div>
            ))}
          </div>
          <span className="text-sm text-muted">{d.m}</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const toast = useToast();
  const total = ADDICTION_MIX.reduce((s, x) => s + x.value, 0);
  const adm = MONTHLY.reduce((s, m) => s + m.admissions, 0);
  const rel = MONTHLY.reduce((s, m) => s + m.relapses, 0);
  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Last 6 months"
        actions={<><div className="w-48"><Select options={["Last 6 months", "This year", "Last year"]} aria-label="Period" /></div><Button variant="secondary" onClick={() => toast("Report downloaded (PDF)")}><Download className="size-5" />Download PDF</Button></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Admissions", adm], ["Discharges", MONTHLY.reduce((s, m) => s + m.discharges, 0)], ["Relapse rate", `${Math.round((rel / adm) * 100)}%`], ["Revenue", inr(MONTHLY.reduce((s, m) => s + m.revenue, 0))]].map(([l, v]) => (
          <Card key={l as string}><p className="text-muted">{l}</p><p className="text-3xl font-bold">{v}</p></Card>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Admissions and discharges" action={<div className="flex gap-3 text-sm"><span className="flex items-center gap-1"><span className="size-3 rounded bg-brand-500" />Admitted</span><span className="flex items-center gap-1"><span className="size-3 rounded bg-sky-300" />Discharged</span></div>}>
          <Bars data={MONTHLY} keys={["admissions", "discharges"]} colors={["var(--color-brand-500)", "#7dd3fc"]} />
        </Card>
        <Card title="Revenue collected">
          <Bars data={MONTHLY} keys={["revenue"]} colors={["var(--color-brand-600)"]} fmt={inr} />
        </Card>
        <Card title="Patients by substance">
          <ul className="space-y-3">
            {ADDICTION_MIX.map((a) => (
              <li key={a.label}><div className="mb-1 flex justify-between"><span>{a.label}</span><b>{Math.round((a.value / total) * 100)}%</b></div>
                <div className="h-3 rounded-full bg-soft"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(a.value / ADDICTION_MIX[0].value) * 100}%` }} /></div></li>
            ))}
          </ul>
        </Card>
        <Card title="Ready-made reports">
          <ul className="divide-y divide-line">
            {["Monthly admission register", "Discharge summary register", "Daily census (bed occupancy)", "Medicine stock & expiry", "Payment collection by mode", "Outstanding dues", "Follow-up outcome & relapse", "Counsellor session log", "Government / NGO grant report"].map((r) => (
              <li key={r} className="flex items-center justify-between py-2.5"><span>{r}</span><Button variant="ghost" className="min-h-10" onClick={() => toast(`${r}: Excel downloaded`)}><Download className="size-5" />Excel</Button></li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
