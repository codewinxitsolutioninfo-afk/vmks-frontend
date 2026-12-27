"use client";
import Link from "next/link";
import { useState } from "react";
import { BedDouble, Plus, LogIn, LogOut } from "lucide-react";
import { Avatar, Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Td, Textarea, cn } from "@/components/ui";
import { daysAgo, daysFromNow, daysSince, fmtDate } from "@/lib/format";
import { api } from "@/lib/api";
import { useAccess, useApi, usePatients, useSave } from "@/lib/use-api";
import { toAdmissionRows, toBeds, type AdmissionRow, type ApiAdmission, type ApiWard, type BedView } from "@/lib/mappers";

const DISCHARGE_TYPES = ["Treatment completed", "Against medical advice", "Referred to hospital", "Transferred to OPD"];
const STAYS = [30, 60, 90];

export default function AdmissionsPage() {
  const { saving, save } = useSave();
  const may = useAccess();
  const bedsApi = useApi<BedView[]>("/admissions/beds", [], (raw: ApiWard[]) => toBeds(raw));
  const rowsApi = useApi<AdmissionRow[]>("/admissions", [], (raw: ApiAdmission[]) => toAdmissionRows(raw));
  const patientsApi = usePatients();
  const beds = bedsApi.data;
  const rows = rowsApi.data;
  const [ward, setWard] = useState<{ name: string; prefix: string; beds: number; gender: string } | null>(null);

  const [sel, setSel] = useState<BedView | null>(null);
  // Admit form
  const [admitId, setAdmitId] = useState("");
  const [admitDate, setAdmitDate] = useState(daysAgo(0));
  const [stay, setStay] = useState(STAYS[0]);
  const [reason, setReason] = useState("");
  // Discharge form
  const [dischargeType, setDischargeType] = useState(DISCHARGE_TYPES[0]);
  const [summary, setSummary] = useState("");
  const [followUp, setFollowUp] = useState(daysFromNow(7));

  const wards = Array.from(new Set(beds.map((b) => b.ward)));
  const isFree = (b: BedView) => !b.patient;
  const free = beds.filter(isFree).length;
  const inBed = new Set(beds.map((b) => b.patient?.id).filter(Boolean));
  const waiting = patientsApi.data.filter((p) => p.status !== "Admitted" && !inBed.has(p.id));

  function open(b: BedView) {
    setSel(b); setAdmitId(""); setAdmitDate(daysAgo(0)); setStay(STAYS[0]); setReason("");
    setDischargeType(DISCHARGE_TYPES[0]); setSummary(""); setFollowUp(daysFromNow(7));
  }
  async function reloadAll() { await Promise.all([bedsApi.reload(), rowsApi.reload(), patientsApi.reload()]); }

  async function admit() {
    if (!sel || !admitId) return;
    const name = waiting.find((p) => p.id === admitId)?.name ?? "Patient";
    const ok = await save(async () => {
      await api("/admissions", { method: "POST", json: { patientId: admitId, bedId: sel.id, type: "IPD", admitDate, expectedDays: stay, reason: reason || undefined } });
      await reloadAll();
    }, `${name} admitted to bed ${sel.label}`);
    if (ok) setSel(null);
  }

  async function discharge() {
    if (!sel?.admissionId) return;
    const note = [dischargeType, summary.trim()].filter(Boolean).join(". ");
    const ok = await save(async () => {
      await api(`/admissions/${sel.admissionId}/discharge`, { method: "POST", json: { dischargeNote: note, firstFollowUp: followUp || undefined } });
      await reloadAll();
    }, `Bed ${sel.label} is now free`);
    if (ok) setSel(null);
  }

  async function addWard() {
    if (!ward) return;
    const ok = await save(async () => {
      await api("/admissions/wards", { method: "POST", json: { ...ward, gender: ward.gender || undefined } });
      await bedsApi.reload();
    }, `${ward.name} added with ${ward.beds} beds`);
    if (ok) setWard(null);
  }

  const loading = bedsApi.loading || rowsApi.loading;
  const error = bedsApi.error || rowsApi.error || patientsApi.error;

  return (
    <div className="space-y-6">
      <PageHeader title="Admissions & beds" subtitle={`${beds.length - free} occupied · ${free} free · tap a bed to admit or discharge`}
        actions={may("admissions", "full") && <Button onClick={() => setWard({ name: "", prefix: "", beds: 10, gender: "" })}><Plus className="size-5" />Add ward</Button>} />
      <div className="flex flex-wrap gap-4 text-[15px]">
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-emerald-500" />Free</span>
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-slate-400" />Occupied</span>
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-amber-500" />Discharge due (30+ days)</span>
      </div>
      {loading && <p className="text-center text-muted">Loading beds…</p>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-center font-semibold text-red-700">{error}</p>}
      {!loading && !error && !beds.length && <Card><p className="text-muted">No wards or beds yet. {may("admissions", "full") ? "Tap Add ward to create the first one." : "Ask your Admin to add them."}</p></Card>}

      {wards.map((w) => {
        const wb = beds.filter((b) => b.ward === w);
        return (
          <Card key={w} title={w} action={<span className="text-muted">{wb.filter(isFree).length} of {wb.length} free</span>}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {wb.map((b) => {
                const p = b.patient;
                const due = p && daysSince(p.admitDate) >= 30;
                return (
                  <button key={b.id} onClick={() => open(b)}
                    className={cn("flex min-h-28 flex-col items-start justify-between rounded-2xl border-2 p-3 text-left transition-transform hover:-translate-y-0.5",
                      isFree(b) ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950" : due ? "border-amber-400 bg-amber-50 dark:bg-amber-950" : "border-slate-300 bg-slate-100 dark:border-slate-600 dark:bg-slate-800")}>
                    <span className="flex w-full items-center justify-between"><span className="text-lg font-bold">{b.label}</span><BedDouble className={cn("size-5", isFree(b) ? "text-emerald-600" : "text-slate-500")} /></span>
                    {!isFree(b) ? (
                      <span className="text-[15px] leading-tight"><span className="block font-semibold">{p ? p.name : "Resident"}</span>{p && <span className="text-sm text-muted">Day {daysSince(p.admitDate) + 1}</span>}</span>
                    ) : <span className="font-semibold text-emerald-700 dark:text-emerald-300">Free</span>}
                  </button>
                );
              })}
            </div>
          </Card>
        );
      })}

      <Card title="Recent admissions and discharges">
        {rowsApi.loading || rowsApi.error ? null : rows.length ? <Table head={["Patient", "Type", "Bed", "Admitted", "Days", "Status"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td><Link href={`/patients/${r.patientId}`} className="flex items-center gap-3 font-semibold"><Avatar name={r.name} hue={r.hue} size={36} />{r.name}</Link></Td>
              <Td>{r.type}</Td><Td>{r.bed ?? "—"}</Td><Td className="whitespace-nowrap">{fmtDate(r.admitDate)}</Td>
              <Td>{r.dischargeDate ? `Discharged ${fmtDate(r.dischargeDate)}` : r.type === "IPD" ? daysSince(r.admitDate) + 1 : "—"}</Td><Td><StatusBadge status={r.status} /></Td>
            </tr>
          ))}
        </Table> : <p className="text-muted">No admissions yet. Tap a free bed to admit the first patient.</p>}
      </Card>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Bed ${sel.label} · ${sel.ward}` : ""}
        footer={sel && !isFree(sel)
          ? <><Button variant="secondary" onClick={() => setSel(null)}>Close</Button>{may("admissions", "edit") && <Button variant="danger" onClick={discharge} disabled={saving}><LogOut className="size-5" />{saving ? "Saving…" : "Discharge"}</Button>}</>
          : <><Button variant="secondary" onClick={() => setSel(null)}>Cancel</Button><Button onClick={admit} disabled={!admitId || !admitDate || saving || !may("admissions", "edit")}><LogIn className="size-5" />{saving ? "Saving…" : "Admit"}</Button></>}>
        {sel && !isFree(sel) ? (
          sel.patient ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3"><Avatar name={sel.patient.name} hue={sel.patient.hue} size={56} /><div><p className="text-lg font-bold">{sel.patient.name}</p><p className="text-muted">{sel.patient.regNo} · Day {daysSince(sel.patient.admitDate) + 1}</p></div></div>
              <Field label="Discharge type"><Select options={DISCHARGE_TYPES} value={dischargeType} onChange={(e) => setDischargeType(e.target.value)} /></Field>
              <Field label="Discharge summary"><Textarea placeholder="Condition at discharge, advice, follow-up plan" value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
              <Field label="First follow-up date" hint="A follow-up call is booked for this date."><Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} /></Field>
              <Link href={`/patients/${sel.patient.id}`} className="font-semibold text-brand-700">Open full profile</Link>
            </div>
          ) : null
        ) : (
          <div className="space-y-4">
            <Field label="Patient" required hint="Patients who are not admitted right now are listed. Register new patients first.">
              <Select value={admitId} onChange={(e) => setAdmitId(e.target.value)} options={[{ value: "", label: "Select patient" }, ...waiting.map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Admit date"><Input type="date" value={admitDate} onChange={(e) => setAdmitDate(e.target.value)} /></Field>
              <Field label="Expected stay"><Select options={STAYS.map((d) => ({ value: String(d), label: `${d} days` }))} value={String(stay)} onChange={(e) => setStay(Number(e.target.value))} /></Field>
            </div>
            <Field label="Reason for admission"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!ward} onClose={() => setWard(null)} title="Add ward"
        footer={<><Button variant="secondary" onClick={() => setWard(null)}>Cancel</Button><Button onClick={addWard} disabled={saving || !ward || ward.name.trim().length < 2 || !ward.prefix.trim() || !(ward.beds > 0)}>{saving ? "Saving…" : "Add ward"}</Button></>}>
        {ward && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ward name" required className="sm:col-span-2"><Input value={ward.name} onChange={(e) => setWard({ ...ward, name: e.target.value })} /></Field>
            <Field label="Bed letter" required hint={`Beds will be ${ward.prefix || "A"}-1, ${ward.prefix || "A"}-2…`}><Input maxLength={3} value={ward.prefix} onChange={(e) => setWard({ ...ward, prefix: e.target.value.toUpperCase() })} /></Field>
            <Field label="Number of beds" required><Input type="number" min={1} max={100} value={ward.beds || ""} onChange={(e) => setWard({ ...ward, beds: +e.target.value })} /></Field>
            <Field label="For"><Select value={ward.gender} onChange={(e) => setWard({ ...ward, gender: e.target.value })} options={[{ value: "", label: "Everyone" }, { value: "MALE", label: "Men" }, { value: "FEMALE", label: "Women" }]} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
