"use client";
import { useEffect, useState } from "react";
import { Button, Card, DataState, Field, Input, Modal, PageHeader, Select, Table, Td, Textarea, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi, useSave, type CenterSettings } from "@/lib/use-api";
import { useI18n, type Lang } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { PERMISSIONS, ROLE_LABEL, ROLES, type ModuleKey } from "@/lib/permissions";
import { NAV } from "@/components/nav";
import { PlanCard } from "./plan-card";

const FEES: [keyof CenterSettings, string][] = [["feeAdmission", "Admission & registration"], ["feeMonthlyStay", "Residential stay (per month)"], ["feeDetoxPerDay", "Detox unit (per day)"], ["feeOpdSession", "OPD counselling session"]];
const DETAILS: (keyof CenterSettings)[] = ["centerName", "centerRegNo", "centerPhone", "centerAddress", "upiId", "gstin"];
type AuditRow = { id: string; action: string; entity: string; createdAt: string; user: { name: string } | null };

export default function SettingsPage() {
  const { saving, save } = useSave();
  const settings = useApi<Partial<CenterSettings>>("/settings", {});
  const [edits, setEdits] = useState<Partial<CenterSettings>>({});
  const value = (k: keyof CenterSettings) => edits[k] ?? settings.data[k] ?? "";
  const input = (k: keyof CenterSettings) => ({ value: value(k), onChange: (e: { target: { value: string } }) => setEdits({ ...edits, [k]: e.target.value }) });
  const [showLog, setShowLog] = useState(false);
  const log = useApi<AuditRow[]>(showLog ? "/settings/audit-log" : null, []);
  const upiOk = !value("upiId") || /^[\w.-]+@[\w.-]+$/.test(value("upiId").trim());

  async function saveKeys(keys: (keyof CenterSettings)[], done: string) {
    const json = Object.fromEntries(keys.map((k) => [k, value(k).trim()]));
    const ok = await save(async () => { await api("/settings", { method: "PUT", json }); await settings.reload(); }, done);
    if (!ok) return;
    setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k as keyof CenterSettings))));
    if (json.centerName && user.center) setUser({ ...user, center: { ...user.center, name: json.centerName } });
  }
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
          <DataState of={[settings]} empty={false}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Centre name" required className="sm:col-span-2"><Input {...input("centerName")} /></Field>
              <Field label="Registration no"><Input {...input("centerRegNo")} /></Field>
              <Field label="Phone"><Input inputMode="tel" {...input("centerPhone")} /></Field>
              <Field label="Address" className="sm:col-span-2" hint="Printed on receipts"><Textarea {...input("centerAddress")} /></Field>
              <Field label="UPI ID for payments" hint={upiOk ? "Patients pay to this ID. Please check it carefully." : "Write it like name@bank"}><Input {...input("upiId")} /></Field>
              <Field label="GSTIN (optional)"><Input {...input("gstin")} /></Field>
            </div>
            <Button className="mt-5" disabled={saving || !value("centerName").trim() || !upiOk} onClick={() => saveKeys(DETAILS, "Centre details saved")}>Save</Button>
          </DataState>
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
          <DataState of={[settings]} empty={false}>
            <div className="grid gap-4 sm:grid-cols-2">
              {FEES.map(([k, l]) => <Field key={k} label={`${l} (₹)`}><Input type="number" min={0} {...input(k)} /></Field>)}
            </div>
            <Button className="mt-5" disabled={saving} onClick={() => saveKeys(FEES.map(([k]) => k), "Fees updated")}>Save</Button>
          </DataState>
        </Card>
        <Card title="Roles and permissions" className="xl:col-span-2">
          <p className="mb-3">Hierarchy: <b>Admin</b> → <b>Accountant / Partner</b> → <b>Doctor</b> → <b>Counsellor</b> and <b>Nurse</b>. Full = add, edit, delete · Edit = add and edit · View = read only.</p>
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
        <Card title="Change history" className="xl:col-span-2">
          <p className="mb-4 text-muted">Every sign-in and change to a record is saved with the staff member&apos;s name and time.</p>
          <Button variant="secondary" onClick={() => setShowLog(true)}>View change history</Button>
        </Card>
      </div>
      <Modal open={showLog} onClose={() => setShowLog(false)} title="Change history (last 200)" wide>
        <DataState of={[log]} empty={!log.data.length && "Nothing recorded yet."}>
          <Table head={["When", "Who", "Action", "Record"]}>
            {log.data.map((r) => <tr key={r.id}><Td className="whitespace-nowrap">{new Date(r.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</Td><Td>{r.user?.name ?? "—"}</Td><Td>{r.action}</Td><Td>{r.entity}</Td></tr>)}
          </Table>
        </DataState>
      </Modal>
    </div>
  );
}
