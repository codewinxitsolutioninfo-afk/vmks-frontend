"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BedDouble, LogIn, LogOut } from "lucide-react";
import { Avatar, Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Td, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { PATIENTS as DEMO_PATIENTS, daysAgo, daysFromNow, daysSince, fmtDate } from "@/lib/mock-data";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { demoAdmissionRows, demoBeds, toAdmissionRows, toBeds, toPatient, type AdmissionRow, type ApiAdmission, type ApiPatient, type ApiWard, type BedView } from "@/lib/mappers";

const DISCHARGE_TYPES = ["Treatment completed", "Against medical advice", "Referred to hospital", "Transferred to OPD"];
const STAYS = [30, 60, 90];

export default function AdmissionsPage() {
  const toast = useToast();
  // Live: beds, admissions and patients from the backend. Demo: sample data kept in this page.
  const bedsApi = useApi("/admissions/beds", demoBeds(), (raw: ApiWard[]) => toBeds(raw));
  const rowsApi = useApi("/admissions", demoAdmissionRows(), (raw: ApiAdmission[]) => toAdmissionRows(raw));
  const patientsApi = useApi("/patients?pageSize=200", DEMO_PATIENTS, (raw: { items: ApiPatient[] }) => raw.items.map(toPatient));
  const live = bedsApi.live;

  const [beds, setBeds] = useState<BedView[]>(bedsApi.data);
  const [rows, setRows] = useState<AdmissionRow[]>(rowsApi.data);
  useEffect(() => setBeds(bedsApi.data), [bedsApi.data]);
  useEffect(() => setRows(rowsApi.data), [rowsApi.data]);

  const [sel, setSel] = useState<BedView | null>(null);
  const [saving, setSaving] = useState(false);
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
  const isFree = (b: BedView) => !b.patient && !b.occupiedByOther;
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
    if (live) {
      setSaving(true);
      try {
        await api("/admissions", { method: "POST", json: { patientId: admitId, bedId: sel.id, type: "IPD", admitDate, expectedDays: stay, reason: reason || undefined } });
        await reloadAll();
      } catch (e) {
        toast(e instanceof ApiError ? e.message : "Could not admit the patient"); setSaving(false); return;
      }
      setSaving(false);
    } else {
      const p = DEMO_PATIENTS.find((x) => x.id === admitId)!;
      setBeds(beds.map((b) => (b.id === sel.id ? { ...b, patient: { id: p.id, name: p.name, regNo: p.regNo, admitDate, hue: p.photoHue } } : b)));
    }
    toast(`${name} admitted to bed ${sel.label}`); setSel(null);
  }

  async function discharge() {
    if (!sel) return;
    if (live) {
      if (!sel.admissionId) return;
      setSaving(true);
      try {
        const note = [dischargeType, summary.trim()].filter(Boolean).join(". ");
        await api(`/admissions/${sel.admissionId}/discharge`, { method: "POST", json: { dischargeNote: note, firstFollowUp: followUp || undefined } });
        await reloadAll();
      } catch (e) {
        toast(e instanceof ApiError ? e.message : "Could not discharge the patient"); setSaving(false); return;
      }
      setSaving(false);
    } else {
      setBeds(beds.map((b) => (b.id === sel.id ? { ...b, patient: undefined, occupiedByOther: false } : b)));
    }
    toast(`Bed ${sel.label} is now free`); setSel(null);
  }

  const loading = bedsApi.loading || rowsApi.loading;
  const error = bedsApi.error || rowsApi.error || patientsApi.error;

  return (
    <div className="space-y-6">
      <PageHeader title="Admissions & beds" subtitle={`${beds.length - free} occupied · ${free} free · tap a bed to admit or discharge`} />
      <div className="flex flex-wrap gap-4 text-[15px]">
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-emerald-500" />Free</span>
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-slate-400" />Occupied</span>
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-amber-500" />Discharge due (30+ days)</span>
      </div>
      {loading && <p className="text-center text-muted">Loading beds…</p>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-center font-semibold text-red-700">{error}</p>}
      {!loading && !error && !beds.length && <Card><p className="text-muted">No wards or beds yet. An Admin can add wards from the backend (POST /api/admissions/wards) or by running the seed.</p></Card>}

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
        {rows.length ? <Table head={["Patient", "Type", "Bed", "Admitted", "Days", "Status"]}>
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
          ? <><Button variant="secondary" onClick={() => setSel(null)}>Close</Button>{sel.patient && <Button variant="danger" onClick={discharge} disabled={saving}><LogOut className="size-5" />{saving ? "Saving…" : "Discharge"}</Button>}</>
          : <><Button variant="secondary" onClick={() => setSel(null)}>Cancel</Button><Button onClick={admit} disabled={!admitId || saving}><LogIn className="size-5" />{saving ? "Saving…" : "Admit"}</Button></>}>
        {sel && !isFree(sel) ? (
          sel.patient ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3"><Avatar name={sel.patient.name} hue={sel.patient.hue} size={56} /><div><p className="text-lg font-bold">{sel.patient.name}</p><p className="text-muted">{sel.patient.regNo} · Day {daysSince(sel.patient.admitDate) + 1}</p></div></div>
              <Field label="Discharge type"><Select options={DISCHARGE_TYPES} value={dischargeType} onChange={(e) => setDischargeType(e.target.value)} /></Field>
              <Field label="Discharge summary"><Textarea placeholder="Condition at discharge, advice, follow-up plan" value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
              <Field label="First follow-up date" hint="A follow-up call is booked for this date."><Input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} /></Field>
              <Link href={`/patients/${sel.patient.id}`} className="font-semibold text-brand-700">Open full profile</Link>
            </div>
          ) : <p className="text-muted">Occupied by an earlier resident (not in demo data).</p>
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
    </div>
  );
}
