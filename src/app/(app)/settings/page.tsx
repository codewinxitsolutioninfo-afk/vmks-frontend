"use client";
import { useEffect, useState } from "react";
import { Button, Card, Field, Input, PageHeader, Select, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useI18n, type Lang } from "@/lib/i18n";
import { ROLE_LABEL, ROLES, useRole } from "@/lib/role";
import { PERMISSIONS, type ModuleKey } from "@/lib/permissions";
import { NAV } from "@/components/nav";
import { PlanCard } from "./plan-card";

export default function SettingsPage() {
  const toast = useToast();
  const { lang, setLang, t } = useI18n();
  const { user, setUser } = useRole();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  function toggleDark(v: boolean) { setDark(v); document.documentElement.classList.toggle("dark", v); localStorage.setItem("vm-theme", v ? "dark" : "light"); }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Centre details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Centre name" className="sm:col-span-2"><Input defaultValue="Vyasan Mukti Kendra" /></Field>
            <Field label="Registration no"><Input defaultValue="MH/PUNE/DA/2019/0142" /></Field>
            <Field label="Phone"><Input defaultValue="020 2545 1234" /></Field>
            <Field label="Address" className="sm:col-span-2"><Textarea defaultValue="Survey No. 42, Near Ganesh Mandir, Kothrud, Pune 411038" /></Field>
            <Field label="UPI ID for payments"><Input defaultValue="vyasanmukti@upi" /></Field>
            <Field label="GSTIN (optional)"><Input /></Field>
          </div>
          <Button className="mt-5" onClick={() => toast("Saved")}>Save</Button>
        </Card>
        <PlanCard />
        <Card title="Display">
          <div className="space-y-5">
            <Field label="Language">
              <Select value={lang} onChange={(e) => setLang(e.target.value as Lang)} options={[{ value: "mr", label: "मराठी (Marathi)" }, { value: "hi", label: "हिंदी (Hindi)" }, { value: "en", label: "English" }]} />
            </Field>
            <label className="flex items-center justify-between gap-4 rounded-xl border border-line p-4">
              <span><span className="block font-semibold">Dark mode</span><span className="text-sm text-muted">Easier on the eyes for night shift</span></span>
              <input type="checkbox" className="size-6 accent-brand-600" checked={dark} onChange={(e) => toggleDark(e.target.checked)} />
            </label>
          </div>
        </Card>
        <Card title="Fees">
          <div className="grid gap-4 sm:grid-cols-2">
            {[["Admission & registration", 2000], ["Residential stay (per month)", 18000], ["Detox unit (per day)", 1200], ["OPD counselling session", 500]].map(([l, v]) => (
              <Field key={l as string} label={`${l} (₹)`}><Input type="number" defaultValue={v as number} /></Field>
            ))}
          </div>
          <Button className="mt-5" onClick={() => toast("Fees updated")}>Save</Button>
        </Card>
        <Card title="Roles and permissions" className="xl:col-span-2">
          <p className="mb-3">Hierarchy: <b>Admin</b> → <b>Accountant / Partner</b> → <b>Doctor</b> → <b>Counsellor</b> and <b>Nurse</b>. Full = add, edit, delete · Edit = add and edit · View = read only.</p>
          <p className="mb-3 text-muted">Demo: switch role to see each menu. Currently: <b className="text-ink">{ROLE_LABEL[user.role]}</b></p>
          <div className="mb-4 flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button key={r} onClick={() => setUser({ ...user, role: r })} className={cn("min-h-11 rounded-xl border px-4 font-semibold", user.role === r ? "border-brand-600 bg-brand-600 text-white" : "border-line")}>{ROLE_LABEL[r]}</button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="text-muted"><th className="py-2 pr-4">Menu</th>{ROLES.map((r) => <th key={r} className="px-2 py-2 text-center">{ROLE_LABEL[r]}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {NAV.filter((n) => n.key in PERMISSIONS).map((n) => (
                  <tr key={n.key}><td className="py-2 pr-4 font-semibold">{t(n.key)}</td>{ROLES.map((r) => <td key={r} className="px-2 py-2 text-center">{(() => { const a = PERMISSIONS[n.key as ModuleKey][r]; return a === "none" ? <span className="text-muted">—</span> : <span className={cn("rounded-full px-2 py-0.5 text-sm font-semibold", a === "full" ? "bg-brand-600 text-white" : a === "edit" ? "bg-brand-100 text-brand-800" : "bg-soft text-muted")}>{a === "full" ? "Full" : a === "edit" ? "Edit" : "View"}</span>; })()}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Data & backup" className="xl:col-span-2">
          <p className="text-muted">Daily automatic backup of the MySQL database is set up from your hosting panel. Every change to patient records is saved in the audit log.</p>
          <div className="mt-4 flex flex-wrap gap-3"><Button variant="secondary" onClick={() => toast("Backup started")}>Back up now</Button><Button variant="secondary" onClick={() => toast("Audit log opened")}>View audit log</Button></div>
        </Card>
      </div>
    </div>
  );
}
