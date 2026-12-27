"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Badge, Button, Card, DataState, Field, Input, Modal, PageHeader, Segmented, Select, StatusBadge, Textarea, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, isoDate } from "@/lib/format";
import { sessionTitle, sessionType, time, title, type ApiSession } from "@/lib/mappers";
import { useAccess, useApi, usePatients, useSave, useStaffWithRole } from "@/lib/use-api";

const COLORS = [
  "bg-teal-100 border-teal-400 text-teal-900", "bg-sky-100 border-sky-400 text-sky-900", "bg-violet-100 border-violet-400 text-violet-900",
  "bg-amber-100 border-amber-400 text-amber-900", "bg-rose-100 border-rose-400 text-rose-900", "bg-lime-100 border-lime-400 text-lime-900",
];
const fmt12 = (h: number) => `${h % 12 || 12} ${h >= 12 ? "PM" : "AM"}`;
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const midnight = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const monday = (d: Date) => addDays(midnight(d), -((d.getDay() + 6) % 7));
const dayName = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

type NewSession = { type: string; counsellorId: string; patientId: string; title: string; date: string; time: string; durationMin: string };

export default function CounsellingPage() {
  const may = useAccess();
  const canEdit = may("counselling", "edit");
  const { saving, save } = useSave();
  const [view, setView] = useState("Week");
  const [date, setDate] = useState(() => midnight(new Date()));
  const [who, setWho] = useState("");
  const [open, setOpen] = useState<ApiSession | null>(null);
  const [status, setStatus] = useState("SCHEDULED");
  const [notes, setNotes] = useState("");
  const [form, setForm] = useState<NewSession | null>(null);
  const [drag, setDrag] = useState<ApiSession | null>(null);

  const start = monday(date);
  const week = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const range = `from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(new Date(addDays(start, 7).getTime() - 1).toISOString())}`;
  const sessions = useApi<ApiSession[]>(may("counselling") ? `/sessions?${range}` : null, []);
  const counsellors = useStaffWithRole("COUNSELLOR");
  const patients = usePatients();

  const days = view === "Week" ? week : [date];
  const today = isoDate(new Date());
  const shown = sessions.data.filter((s) => !who || s.counsellorId === who);
  // 9 AM to 5 PM, stretched when a session is earlier or later
  const used = shown.map((s) => new Date(s.startsAt).getHours());
  const first = Math.min(9, ...used), last = Math.max(17, ...used);
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const color = (id: string) => COLORS[Math.max(0, counsellors.findIndex((c) => c.id === id)) % COLORS.length];

  function show(s: ApiSession) { setOpen(s); setStatus(s.status); setNotes(s.notes ?? ""); }
  function startNew() {
    setForm({ type: "INDIVIDUAL", counsellorId: counsellors[0]?.id ?? "", patientId: "", title: "", date: isoDate(view === "Day" ? date : new Date()), time: "10:00", durationMin: "45" });
  }

  async function drop(d: Date, h: number) {
    if (!drag) return;
    const to = new Date(d); to.setHours(h, new Date(drag.startsAt).getMinutes(), 0, 0);
    const s = drag; setDrag(null);
    if (to.getTime() === new Date(s.startsAt).getTime()) return;
    await save(async () => {
      await api(`/sessions/${s.id}`, { method: "PATCH", json: { startsAt: to.toISOString() } });
      await sessions.reload();
    }, `Moved "${sessionTitle(s)}" to ${dayName(d)}, ${fmt12(h)}`);
  }
  async function saveDetails() {
    if (!open) return;
    if (await save(async () => { await api(`/sessions/${open.id}`, { method: "PATCH", json: { status, notes } }); await sessions.reload(); }, "Session saved")) setOpen(null);
  }
  async function create() {
    if (!form) return;
    const json = {
      type: form.type, counsellorId: form.counsellorId, patientId: form.type === "GROUP" ? undefined : form.patientId, title: form.title.trim() || undefined,
      startsAt: new Date(`${form.date}T${form.time}`).toISOString(), durationMin: Number(form.durationMin),
    };
    if (await save(async () => { await api("/sessions", { method: "POST", json }); await sessions.reload(); }, "Session booked")) setForm(null);
  }
  const ready = form && form.counsellorId && form.date && form.time && (form.type === "GROUP" || form.patientId);

  return (
    <div className="space-y-5">
      <PageHeader title="Counselling" subtitle={canEdit ? "Drag a session to another slot to reschedule." : "Session calendar"} actions={canEdit && <Button onClick={startNew}><Plus className="size-5" />New session</Button>} />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented options={["Day", "Week"]} value={view} onChange={setView} />
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-label="Previous" onClick={() => setDate(addDays(date, view === "Week" ? -7 : -1))}><ChevronLeft /></Button>
          <span className="min-w-36 text-center font-semibold">{view === "Week" ? `${dayName(week[0])} to ${dayName(week[6])}` : dayName(date)}</span>
          <Button variant="ghost" aria-label="Next" onClick={() => setDate(addDays(date, view === "Week" ? 7 : 1))}><ChevronRight /></Button>
          <Button variant="secondary" onClick={() => setDate(midnight(new Date()))}>Today</Button>
        </div>
        <div className="w-full sm:w-60"><Select value={who} onChange={(e) => setWho(e.target.value)} options={[{ value: "", label: "All counsellors" }, ...counsellors.map((c) => ({ value: c.id, label: c.name }))]} aria-label="Counsellor" /></div>
        <div className="ml-auto flex flex-wrap gap-3">{counsellors.map((c) => <span key={c.id} className={cn("rounded-full border-l-4 px-3 py-1 text-sm font-semibold", color(c.id))}>{c.name}</span>)}</div>
      </div>

      <DataState of={[sessions]} empty={false}>
        {!shown.length && <p className="text-muted">No sessions booked {view === "Week" ? "in this week" : "yet"}.</p>}
        <Card className="overflow-x-auto p-0">
          <div className={cn("grid", view === "Week" ? "min-w-[980px] grid-cols-[72px_repeat(7,1fr)]" : "grid-cols-[72px_1fr]")}>
            <div className="border-b border-line" />
            {days.map((d) => { const isToday = isoDate(d) === today; return (
              <div key={isoDate(d)} className={cn("border-b border-l border-line p-3 text-center font-bold", isToday && "bg-brand-50 text-brand-800 dark:bg-brand-900 dark:text-brand-100")}>{dayName(d)}</div>
            ); })}
            {hours.map((h) => (
              <div key={h} className="contents">
                <div className="border-b border-line p-2 text-right text-sm text-muted">{fmt12(h)}</div>
                {days.map((d) => (
                  <div key={isoDate(d)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(d, h)} className={cn("min-h-20 border-b border-l border-line p-1", drag && "hover:bg-brand-50")}>
                    {shown.filter((s) => { const at = new Date(s.startsAt); return isoDate(at) === isoDate(d) && at.getHours() === h; }).map((s) => (
                      <button key={s.id} draggable={canEdit} onDragStart={() => setDrag(s)} onDragEnd={() => setDrag(null)} onClick={() => show(s)}
                        className={cn("mb-1 w-full rounded-lg border-l-4 px-2 py-1.5 text-left text-sm leading-tight", canEdit && "cursor-grab active:cursor-grabbing", color(s.counsellorId), ["MISSED", "CANCELLED"].includes(s.status) && "opacity-60 line-through")}>
                        <span className="block font-semibold">{time(s.startsAt)} {sessionTitle(s)}</span>
                        <span className="block opacity-80">{sessionType(s)} · {s.durationMin}m</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </DataState>

      <Modal open={!!open} onClose={() => setOpen(null)} title="Session details"
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>{canEdit ? "Cancel" : "Close"}</Button>{canEdit && <Button onClick={saveDetails} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>}</>}>
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2"><p className="text-lg font-bold">{sessionTitle(open)}</p><StatusBadge status={title(open.status)} /><Badge tone="teal">{sessionType(open)}</Badge></div>
            <p className="text-muted">{[fmtDate(isoDate(new Date(open.startsAt))), time(open.startsAt), `${open.durationMin} min`, open.patient?.name, open.counsellor?.name].filter(Boolean).join(" · ")}</p>
            {canEdit && <>
              <Field label="Status"><Select value={status} onChange={(e) => setStatus(e.target.value)} options={["SCHEDULED", "COMPLETED", "MISSED", "CANCELLED"].map((v) => ({ value: v, label: title(v) }))} /></Field>
              <Field label="Session notes (private)"><Textarea rows={5} placeholder="Themes discussed, mood, homework, risk signs" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            </>}
          </div>
        )}
      </Modal>

      <Modal open={!!form} onClose={() => setForm(null)} title="New session"
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={create} disabled={!ready || saving}>{saving ? "Saving…" : "Save"}</Button></>}>
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type"><Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={["INDIVIDUAL", "GROUP", "FAMILY"].map((v) => ({ value: v, label: title(v) }))} /></Field>
            <Field label="Counsellor" required hint={counsellors.length ? undefined : "No counsellor yet. The Admin can add one on the Staff page."}><Select value={form.counsellorId} onChange={(e) => setForm({ ...form, counsellorId: e.target.value })} options={[{ value: "", label: "Select counsellor" }, ...counsellors.map((c) => ({ value: c.id, label: c.name }))]} /></Field>
            {form.type !== "GROUP" && <Field label="Patient" required className="sm:col-span-2"><Select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} options={[{ value: "", label: "Select patient" }, ...patients.data.filter((p) => p.status !== "Discharged").map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} /></Field>}
            <Field label="Title (optional)" className="sm:col-span-2"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={form.type === "GROUP" ? "e.g. Relapse prevention" : "Patient name is used if empty"} /></Field>
            <Field label="Date" required><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Time" required><Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
            <Field label="Duration"><Select value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} options={["30", "45", "60", "90"].map((v) => ({ value: v, label: `${v} min` }))} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
