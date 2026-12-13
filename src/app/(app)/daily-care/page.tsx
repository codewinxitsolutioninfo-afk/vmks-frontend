"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, ClipboardPen } from "lucide-react";
import { Avatar, Button, Card, Field, Input, Modal, PageHeader, Select, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { PATIENTS, VITALS, daysAgo, daysSince, type Patient } from "@/lib/mock-data";

const MOODS = ["😞", "🙁", "😐", "🙂", "😊"];

export default function DailyCarePage() {
  const toast = useToast();
  const residents = PATIENTS.filter((p) => p.status === "Admitted");
  const [done, setDone] = useState<string[]>(VITALS.filter((v) => v.date === daysAgo(0)).map((v) => v.patientId));
  const [sel, setSel] = useState<Patient | null>(null);
  const [mood, setMood] = useState(3);
  const [craving, setCraving] = useState(3);

  function save() {
    if (!sel) return;
    setDone([...done, sel.id]); toast(`Saved vitals for ${sel.name}`); setSel(null);
  }

  return (
    <div>
      <PageHeader title="Daily care & vitals" subtitle={`${done.length} of ${residents.length} residents checked today`} />
      <div className="mb-5 h-3 rounded-full bg-soft"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(done.length / residents.length) * 100}%` }} /></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {residents.map((p) => {
          const v = VITALS.find((x) => x.patientId === p.id && x.date === daysAgo(0));
          const isDone = done.includes(p.id);
          const alert = v && (v.pulse > 95 || v.craving >= 8);
          return (
            <Card key={p.id} className={cn(alert && "border-red-300")}>
              <div className="flex items-center gap-3">
                <Avatar name={p.name} hue={p.photoHue} size={48} />
                <div className="flex-1"><Link href={`/patients/${p.id}`} className="block font-bold">{p.name}</Link><span className="text-sm text-muted">Bed {p.bed} · Day {daysSince(p.admitDate) + 1}</span></div>
                {isDone ? <span className="flex items-center gap-1 font-semibold text-brand-700"><Check className="size-5" />Done</span> : <Button onClick={() => setSel(p)}><ClipboardPen className="size-5" />Record</Button>}
              </div>
              {v && <p className={cn("mt-3 text-[15px]", alert ? "font-semibold text-red-700" : "text-muted")}>BP {v.bp} · Pulse {v.pulse} · Craving {v.craving}/10{v.note && ` · ${v.note}`}</p>}
            </Card>
          );
        })}
      </div>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Today's check: ${sel.name}` : ""} wide
        footer={<><Button variant="secondary" onClick={() => setSel(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="BP"><Input placeholder="120/80" /></Field>
          <Field label="Pulse"><Input type="number" inputMode="numeric" /></Field>
          <Field label="Temperature (°F)"><Input type="number" step="0.1" inputMode="decimal" /></Field>
          <Field label="Weight (kg)"><Input type="number" inputMode="decimal" /></Field>
          <Field label="Sleep (hours)"><Input type="number" inputMode="decimal" /></Field>
          <Field label="Withdrawal signs"><Select options={["None", "Tremors", "Sweating", "Anxiety", "Body ache", "Vomiting", "Seizure: call doctor"]} /></Field>
        </div>
        <Field label="Mood" className="mt-4">
          <div className="flex gap-2">{MOODS.map((m, i) => <button key={i} type="button" onClick={() => setMood(i + 1)} className={cn("size-14 rounded-xl border text-2xl", mood === i + 1 ? "border-brand-600 bg-brand-50" : "border-line")} aria-label={`Mood ${i + 1}`}>{m}</button>)}</div>
        </Field>
        <Field label={`Craving: ${craving} / 10`} className="mt-4"><input type="range" min={0} max={10} value={craving} onChange={(e) => setCraving(+e.target.value)} className="w-full accent-brand-600" /></Field>
        {craving >= 8 && <p className="mt-2 rounded-xl bg-red-50 p-3 font-semibold text-red-700">High craving: the counsellor on duty will be notified.</p>}
        <Field label="Note" className="mt-4"><Textarea placeholder="Food, activities, behaviour, complaints" /></Field>
      </Modal>
    </div>
  );
}
