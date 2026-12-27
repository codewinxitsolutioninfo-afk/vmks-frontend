"use client";
import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Avatar, Badge, Button, Card, DataState, Field, Input, Modal, PageHeader, Progress, Segmented, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { daysAgo, fmtDate } from "@/lib/format";
import { day, hue, type ApiPlan } from "@/lib/mappers";
import { useAccess, useApi, usePatients, useSave, useStaffWithRole } from "@/lib/use-api";

const PHASES = ["Detox", "Rehabilitation", "Aftercare"];
const THERAPIES = ["CBT", "Motivational Enhancement (MET)", "12-step", "Family therapy", "Yoga & meditation", "Occupational therapy", "Medical detox"];
const PHASE_TONE = { Detox: "red", Rehabilitation: "teal", Aftercare: "green" } as const;
type Form = { id?: string; name?: string; patientId: string; doctorId: string; phase: string; therapyType: string; startDate: string; endDate: string; goals: string; progress: number };

export default function TreatmentPage() {
  const may = useAccess();
  const canEdit = may("treatment", "edit");
  const { saving, save } = useSave();
  const [phase, setPhase] = useState("All");
  const [form, setForm] = useState<Form | null>(null);
  const all = useApi<ApiPlan[]>(may("treatment") ? "/treatment-plans" : null, []);
  const patients = usePatients();
  const doctors = useStaffWithRole("DOCTOR");
  const plans = all.data.filter((t) => phase === "All" || t.phase === phase);
  const set = (x: Partial<Form>) => setForm((f) => f && { ...f, ...x });

  function edit(t: ApiPlan) {
    setForm({ id: t.id, name: t.patient.name, patientId: t.patient.id, doctorId: "", phase: t.phase, therapyType: t.therapyType, startDate: day(t.startDate)!, endDate: day(t.endDate) ?? "", goals: t.goals, progress: t.progress });
  }
  async function submit() {
    if (!form) return;
    const { id, name: _name, patientId, doctorId, endDate, ...rest } = form;
    const json = { ...rest, goals: form.goals.trim(), endDate: endDate || undefined };
    const ok = await save(async () => {
      if (id) await api(`/treatment-plans/${id}`, { method: "PATCH", json });
      else await api("/treatment-plans", { method: "POST", json: { ...json, patientId, doctorId } });
      await all.reload();
    }, "Treatment plan saved");
    if (ok) setForm(null);
  }
  const ready = form && form.startDate && form.goals.trim().length > 1 && (form.id || (form.patientId && form.doctorId));

  return (
    <div>
      <PageHeader title="Treatment plans" subtitle="Goals, therapy and progress for each patient"
        actions={canEdit && <Button onClick={() => setForm({ patientId: "", doctorId: doctors[0]?.id ?? "", phase: "Detox", therapyType: THERAPIES[0], startDate: daysAgo(0), endDate: "", goals: "", progress: 0 })}><Plus className="size-5" />New plan</Button>} />
      <div className="mb-5 overflow-x-auto"><Segmented options={["All", ...PHASES]} value={phase} onChange={setPhase} /></div>
      <DataState of={[all]} empty={!plans.length && (phase === "All" ? "No treatment plans yet." : `No plans in ${phase}.`)}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((t) => (
            <Card key={t.id}>
              <Link href={`/patients/${t.patient.id}`} className="flex items-center gap-3"><Avatar name={t.patient.name} hue={hue(t.patient.id)} size={48} /><span className="flex-1"><span className="block text-lg font-bold">{t.patient.name}</span><span className="text-sm text-muted">{t.patient.addictionType}</span></span><Badge tone={PHASE_TONE[t.phase as keyof typeof PHASE_TONE]}>{t.phase}</Badge></Link>
              <p className="mt-4 font-semibold">{t.therapyType}</p>
              <p className="text-sm text-muted">{fmtDate(day(t.startDate))}{t.endDate && ` to ${fmtDate(day(t.endDate))}`}{t.doctor && ` · ${t.doctor.name}`}</p>
              <div className="my-3 flex items-center gap-3"><Progress value={t.progress} /><span className="w-12 text-right font-semibold">{t.progress}%</span></div>
              <ul className="list-disc space-y-1 pl-5 text-[15px]">{t.goals.split("\n").filter((g) => g.trim()).map((g, i) => <li key={i}>{g}</li>)}</ul>
              {canEdit && <Button variant="secondary" className="mt-4" onClick={() => edit(t)}><Pencil className="size-4" />Update</Button>}
            </Card>
          ))}
        </div>
      </DataState>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? `Treatment plan: ${form.name}` : "New treatment plan"} wide
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={submit} disabled={!ready || saving}>{saving ? "Saving…" : "Save plan"}</Button></>}>
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            {!form.id && <>
              <Field label="Patient" required><Select value={form.patientId} onChange={(e) => set({ patientId: e.target.value })} options={[{ value: "", label: "Select patient" }, ...patients.data.filter((p) => p.status !== "Discharged").map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} /></Field>
              <Field label="Doctor" required hint={doctors.length ? undefined : "No doctor yet. The Admin can add one on the Staff page."}><Select value={form.doctorId} onChange={(e) => set({ doctorId: e.target.value })} options={[{ value: "", label: "Select doctor" }, ...doctors.map((d) => ({ value: d.id, label: d.name }))]} /></Field>
            </>}
            <Field label="Phase"><Select value={form.phase} onChange={(e) => set({ phase: e.target.value })} options={PHASES} /></Field>
            <Field label="Therapy"><Select value={form.therapyType} onChange={(e) => set({ therapyType: e.target.value })} options={THERAPIES.includes(form.therapyType) ? THERAPIES : [form.therapyType, ...THERAPIES]} /></Field>
            <Field label="Start date" required><Input type="date" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} /></Field>
            <Field label="End date"><Input type="date" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} /></Field>
            <Field label="Goals (one per line)" required className="sm:col-span-2"><Textarea rows={4} value={form.goals} onChange={(e) => set({ goals: e.target.value })} placeholder={"Stay sober 90 days\nAttend all group sessions"} /></Field>
            <Field label={`Progress: ${form.progress}%`} className="sm:col-span-2"><input type="range" min={0} max={100} step={5} value={form.progress} onChange={(e) => set({ progress: +e.target.value })} className="w-full accent-brand-600" /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
