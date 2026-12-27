"use client";
import Link from "next/link";
import { useState } from "react";
import { Phone, Plus } from "lucide-react";
import { Avatar, Badge, Button, Card, DataState, Field, Input, Modal, PageHeader, Segmented, Select, StatusBadge, Textarea, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { daysAgo, daysFromNow, daysSince, fmtDate } from "@/lib/format";
import { day, hue, type ApiFollowUp } from "@/lib/mappers";
import { useAccess, useApi, usePatients, useSave } from "@/lib/use-api";

const NEXT = [{ value: "7", label: "In 7 days" }, { value: "30", label: "In 30 days" }, { value: "90", label: "In 90 days" }, { value: "", label: "No more follow-up" }];
const ACTIONS = ["Re-admission advised", "OPD counselling booked", "Family meeting booked", "Refused help"];
const BLANK = { spoke: "Patient", relapse: "No", action: ACTIONS[0], notes: "", next: "30" };

export default function FollowUpsPage() {
  const may = useAccess();
  const canEdit = may("followUps", "edit");
  const { saving, save } = useSave();
  const path = (view: string) => (may("followUps") ? `/follow-ups?view=${view}` : null);
  const dueApi = useApi<ApiFollowUp[]>(path("due"), []);
  const upcomingApi = useApi<ApiFollowUp[]>(path("upcoming"), []);
  const doneApi = useApi<ApiFollowUp[]>(path("done"), []);
  const patients = usePatients();
  const [view, setView] = useState("Due");
  const [sel, setSel] = useState<ApiFollowUp | null>(null);
  const [f, setF] = useState(BLANK);
  const [form, setForm] = useState<{ patientId: string; dueDate: string; mode: string } | null>(null);

  const today = daysAgo(0);
  const pending = [...dueApi.data, ...upcomingApi.data];
  const done = [...doneApi.data].reverse();
  const list = view === "Completed" ? done : pending.filter((x) => (view === "Due" ? day(x.dueDate)! <= today : day(x.dueDate)! > today));
  const relapses = done.filter((x) => x.relapse).length;
  const reached = done.filter((x) => !x.outcome?.includes("Could not reach"));
  const reloadAll = () => Promise.all([dueApi.reload(), upcomingApi.reload(), doneApi.reload(), patients.reload()]);

  async function record() {
    if (!sel) return;
    const relapse = f.relapse === "Yes";
    const outcome = [`Spoke with: ${f.spoke}`, relapse && f.action, f.notes.trim()].filter(Boolean).join(". ");
    const ok = await save(async () => {
      await api(`/follow-ups/${sel.id}/outcome`, { method: "POST", json: { outcome, relapse, nextDueDate: f.next ? daysFromNow(Number(f.next)) : undefined } });
      await reloadAll();
    }, relapse ? "Relapse recorded" : "Follow-up saved");
    if (ok) setSel(null);
  }
  async function add() {
    if (!form) return;
    if (await save(async () => { await api("/follow-ups", { method: "POST", json: form }); await reloadAll(); }, "Follow-up added")) setForm(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Follow-ups & relapse" subtitle="Stay in touch after discharge: 7, 30, 90, 180 and 365 days"
        actions={canEdit && <Button onClick={() => setForm({ patientId: "", dueDate: daysFromNow(7), mode: "Call" })}><Plus className="size-5" />Add follow-up</Button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-muted">Discharged and in follow-up</p><p className="text-3xl font-bold">{patients.data.filter((p) => ["Follow-up", "Discharged", "OPD"].includes(p.status)).length}</p></Card>
        <Card><p className="text-muted">Sober at last contact</p><p className="text-3xl font-bold text-brand-700">{reached.length ? `${Math.round((reached.filter((x) => !x.relapse).length / reached.length) * 100)}%` : "—"}</p></Card>
        <Card><p className="text-muted">Relapses recorded</p><p className="text-3xl font-bold text-red-600">{relapses}</p></Card>
      </div>
      <Segmented options={["Due", "Upcoming", "Completed"]} value={view} onChange={setView} />
      <DataState of={[dueApi, upcomingApi, doneApi]} empty={!list.length && { Due: "No follow-ups are due.", Upcoming: "No upcoming follow-ups.", Completed: "No completed follow-ups yet." }[view]!}>
        <div className="space-y-3">
          {list.map((x) => { const p = x.patient; const phone = p.phone || p.guardianPhone; return (
            <Card key={x.id} className={cn(x.relapse && "border-red-300")}>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={p.name} hue={hue(p.id)} size={48} />
                <div className="min-w-48 flex-1">
                  <Link href={`/patients/${p.id}`} className="text-lg font-bold">{p.name}</Link>
                  <p className="text-muted">{[p.soberSince && `${daysSince(day(p.soberSince))} days sober`, x.doneDate ? `${x.mode} on ${fmtDate(day(x.doneDate))}` : `${x.mode} due ${fmtDate(day(x.dueDate))}`].filter(Boolean).join(" · ")}</p>
                  {x.outcome && <p className="mt-1">{x.outcome}</p>}
                </div>
                {x.doneDate ? (x.relapse ? <Badge tone="red">Relapse</Badge> : <StatusBadge status="Done" />) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {day(x.dueDate)! < today && <StatusBadge status="Overdue" />}
                    {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold"><Phone className="size-5" />Call</a>}
                    {canEdit && <Button onClick={() => { setSel(x); setF(BLANK); }}>Record outcome</Button>}
                  </div>
                )}
              </div>
            </Card>
          ); })}
        </div>
      </DataState>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Follow-up: ${sel.patient.name}` : ""}
        footer={<><Button variant="secondary" onClick={() => setSel(null)}>Cancel</Button><Button onClick={record} disabled={saving}>{saving ? "Saving…" : "Save"}</Button></>}>
        <div className="space-y-4">
          <Field label="Spoke with"><Select value={f.spoke} onChange={(e) => setF({ ...f, spoke: e.target.value })} options={["Patient", "Guardian", "Both", "Could not reach"]} /></Field>
          <Field label="Any relapse since last contact?"><Select value={f.relapse} onChange={(e) => setF({ ...f, relapse: e.target.value })} options={["No", "Yes"]} /></Field>
          {f.relapse === "Yes" && <Field label="Action"><Select value={f.action} onChange={(e) => setF({ ...f, action: e.target.value })} options={ACTIONS} /></Field>}
          <Field label="Notes"><Textarea placeholder="Work, family, health, AA meetings" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          <Field label="Next follow-up"><Select value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} options={NEXT} /></Field>
        </div>
      </Modal>
      <Modal open={!!form} onClose={() => setForm(null)} title="Add follow-up"
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={add} disabled={saving || !form?.patientId || !form.dueDate}>{saving ? "Saving…" : "Save"}</Button></>}>
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Patient" required className="sm:col-span-2"><Select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} options={[{ value: "", label: "Select patient" }, ...patients.data.map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} /></Field>
            <Field label="Date" required><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
            <Field label="By"><Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} options={["Call", "Visit"]} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
