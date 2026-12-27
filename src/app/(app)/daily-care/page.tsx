"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, ClipboardPen } from "lucide-react";
import { Avatar, Button, Card, DataState, Field, Input, Modal, PageHeader, Select, Textarea, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { daysSince } from "@/lib/format";
import { day, hue, type ApiAdmission, type ApiResident } from "@/lib/mappers";
import { useAccess, useApi, useSave } from "@/lib/use-api";

const MOODS = ["😞", "🙁", "😐", "🙂", "😊"];
const BLANK = { bp: "", pulse: "", tempF: "", weightKg: "", sleepHrs: "", withdrawal: "None", note: "" };

export default function DailyCarePage() {
  const may = useAccess();
  const { saving, save } = useSave();
  const residents = useApi<ApiResident[]>(may("dailyCare") ? "/vitals/today" : null, []);
  const admissions = useApi<ApiAdmission[]>(may("admissions") ? "/admissions" : null, []);
  const [sel, setSel] = useState<ApiResident | null>(null);
  const [f, setF] = useState(BLANK);
  const [mood, setMood] = useState(3);
  const [craving, setCraving] = useState(0);
  const [bpError, setBpError] = useState("");
  const total = residents.data.length;
  const done = residents.data.filter((r) => r.dailyNotes.length).length;
  const set = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function open(r: ApiResident) { setSel(r); setF(BLANK); setMood(3); setCraving(0); setBpError(""); }
  async function submit() {
    if (!sel) return;
    const bp = f.bp.trim().match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/);
    if (f.bp.trim() && !bp) return setBpError("Write BP like 120/80");
    setBpError("");
    const json = {
      patientId: sel.id, bpSys: bp?.[1], bpDia: bp?.[2], pulse: f.pulse || undefined, tempF: f.tempF || undefined, weightKg: f.weightKg || undefined, sleepHrs: f.sleepHrs || undefined,
      mood, craving, withdrawal: f.withdrawal === "None" ? undefined : f.withdrawal, note: f.note.trim() || undefined,
    };
    if (await save(async () => { await api("/vitals", { method: "POST", json }); await residents.reload(); }, `Saved vitals for ${sel.name}`)) setSel(null);
  }

  return (
    <div>
      <PageHeader title="Daily care & vitals" subtitle={`${done} of ${total} residents checked today`} />
      <div className="mb-5 h-3 rounded-full bg-soft"><div className="h-full rounded-full bg-brand-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
      <DataState of={[residents]} empty={!total && "No patients are admitted right now."}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {residents.data.map((p) => {
            const v = p.dailyNotes[0];
            const stay = admissions.data.find((a) => a.patient.id === p.id && !a.dischargeDate);
            const alert = v && ((v.pulse ?? 0) > 95 || (v.craving ?? 0) >= 8);
            return (
              <Card key={p.id} className={cn(alert && "border-red-300")}>
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} hue={hue(p.id)} size={48} />
                  <div className="flex-1"><Link href={`/patients/${p.id}`} className="block font-bold">{p.name}</Link><span className="text-sm text-muted">{stay ? [stay.bed && `Bed ${stay.bed.number}`, `Day ${daysSince(day(stay.admitDate)) + 1}`].filter(Boolean).join(" · ") : p.regNo}</span></div>
                  {v ? <span className="flex items-center gap-1 font-semibold text-brand-700"><Check className="size-5" />Done</span> : may("dailyCare", "edit") && <Button onClick={() => open(p)}><ClipboardPen className="size-5" />Record</Button>}
                </div>
                {v && <p className={cn("mt-3 text-[15px]", alert ? "font-semibold text-red-700" : "text-muted")}>{[v.bpSys && v.bpDia && `BP ${v.bpSys}/${v.bpDia}`, v.pulse != null && `Pulse ${v.pulse}`, v.craving != null && `Craving ${v.craving}/10`, v.note].filter(Boolean).join(" · ")}</p>}
              </Card>
            );
          })}
        </div>
      </DataState>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Today's check: ${sel.name}` : ""} wide
        footer={<><Button variant="secondary" onClick={() => setSel(null)}>Cancel</Button><Button onClick={submit} disabled={saving}>{saving ? "Saving…" : "Save"}</Button></>}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="BP" hint={bpError || undefined}><Input placeholder="120/80" value={f.bp} onChange={set("bp")} className={bpError && "border-red-500"} /></Field>
          <Field label="Pulse"><Input type="number" inputMode="numeric" value={f.pulse} onChange={set("pulse")} /></Field>
          <Field label="Temperature (°F)"><Input type="number" step="0.1" inputMode="decimal" value={f.tempF} onChange={set("tempF")} /></Field>
          <Field label="Weight (kg)"><Input type="number" inputMode="decimal" value={f.weightKg} onChange={set("weightKg")} /></Field>
          <Field label="Sleep (hours)"><Input type="number" inputMode="decimal" value={f.sleepHrs} onChange={set("sleepHrs")} /></Field>
          <Field label="Withdrawal signs"><Select value={f.withdrawal} onChange={set("withdrawal")} options={["None", "Tremors", "Sweating", "Anxiety", "Body ache", "Vomiting", "Seizure: call doctor"]} /></Field>
        </div>
        <Field label="Mood" className="mt-4">
          <div className="flex gap-2">{MOODS.map((m, i) => <button key={i} type="button" onClick={() => setMood(i + 1)} className={cn("size-14 rounded-xl border text-2xl", mood === i + 1 ? "border-brand-600 bg-brand-50" : "border-line")} aria-label={`Mood ${i + 1}`}>{m}</button>)}</div>
        </Field>
        <Field label={`Craving: ${craving} / 10`} className="mt-4"><input type="range" min={0} max={10} value={craving} onChange={(e) => setCraving(+e.target.value)} className="w-full accent-brand-600" /></Field>
        {craving >= 8 && <p className="mt-2 rounded-xl bg-red-50 p-3 font-semibold text-red-700">High craving: this will show as an alert on the dashboard. Please also tell the counsellor.</p>}
        <Field label="Note" className="mt-4"><Textarea placeholder="Food, activities, behaviour, complaints" value={f.note} onChange={set("note")} /></Field>
      </Modal>
    </div>
  );
}
