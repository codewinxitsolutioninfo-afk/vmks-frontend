"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, Input, Modal, PageHeader, Progress, Segmented, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { PATIENTS, STAFF, TREATMENT_PLANS, fmtDate, getPatient } from "@/lib/mock-data";

const PHASES = ["All", "Detox", "Rehabilitation", "Aftercare"];
const PHASE_TONE = { Detox: "red", Rehabilitation: "teal", Aftercare: "green" } as const;

export default function TreatmentPage() {
  const toast = useToast();
  const [phase, setPhase] = useState("All");
  const [open, setOpen] = useState(false);
  const plans = TREATMENT_PLANS.filter((t) => phase === "All" || t.phase === phase);

  return (
    <div>
      <PageHeader title="Treatment plans" subtitle="Goals, therapy and progress for each patient" actions={<Button onClick={() => setOpen(true)}><Plus className="size-5" />New plan</Button>} />
      <div className="mb-5"><Segmented options={PHASES} value={phase} onChange={setPhase} /></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((t) => { const p = getPatient(t.patientId)!; return (
          <Card key={t.id}>
            <Link href={`/patients/${p.id}`} className="flex items-center gap-3"><Avatar name={p.name} hue={p.photoHue} size={48} /><span className="flex-1"><span className="block text-lg font-bold">{p.name}</span><span className="text-sm text-muted">{p.addiction}</span></span><Badge tone={PHASE_TONE[t.phase as keyof typeof PHASE_TONE]}>{t.phase}</Badge></Link>
            <p className="mt-4 font-semibold">{t.therapy}</p>
            <p className="text-sm text-muted">{fmtDate(t.start)} to {fmtDate(t.end)} · {t.doctor}</p>
            <div className="my-3 flex items-center gap-3"><Progress value={t.progress} /><span className="w-12 text-right font-semibold">{t.progress}%</span></div>
            <ul className="list-disc space-y-1 pl-5 text-[15px]">{t.goals.map((g) => <li key={g}>{g}</li>)}</ul>
          </Card>
        ); })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New treatment plan" wide
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { setOpen(false); toast("Treatment plan saved"); }}>Save plan</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient" required><Select options={PATIENTS.filter((p) => p.status !== "Discharged").map((p) => p.name)} /></Field>
          <Field label="Doctor"><Select options={STAFF.filter((s) => s.role === "Doctor").map((s) => s.name)} /></Field>
          <Field label="Phase"><Select options={["Detox", "Rehabilitation", "Aftercare"]} /></Field>
          <Field label="Therapy"><Select options={["CBT", "Motivational Enhancement (MET)", "12-step", "Family therapy", "Yoga & meditation", "Occupational therapy", "Medical detox"]} /></Field>
          <Field label="Start date"><Input type="date" /></Field>
          <Field label="End date"><Input type="date" /></Field>
          <Field label="Goals (one per line)" className="sm:col-span-2"><Textarea rows={4} placeholder={"Stay sober 90 days\nAttend all group sessions\nRebuild family trust"} /></Field>
        </div>
      </Modal>
    </div>
  );
}
