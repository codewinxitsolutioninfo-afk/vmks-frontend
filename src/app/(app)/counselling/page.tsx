"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Segmented, Select, StatusBadge, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { COUNSELLOR_COLORS, PATIENTS, SESSIONS, STAFF, type Session } from "@/lib/mock-data";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const HOURS = Array.from({ length: 9 }, (_, i) => 9 + i); // 9 AM to 5 PM
const TODAY = 2;
const COUNSELLORS = STAFF.filter((s) => s.role === "Counsellor").map((s) => s.name);
const hr = (s: string) => Number(s.split(":")[0]);
const fmt12 = (h: number) => `${h > 12 ? h - 12 : h} ${h >= 12 ? "PM" : "AM"}`;

export default function CounsellingPage() {
  const toast = useToast();
  const [view, setView] = useState("Week");
  const [day, setDay] = useState(TODAY);
  const [sessions, setSessions] = useState<Session[]>(SESSIONS);
  const [who, setWho] = useState("All");
  const [open, setOpen] = useState<Session | "new" | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const shown = sessions.filter((s) => who === "All" || s.counsellor === who);

  function drop(d: number, h: number) {
    if (!drag) return;
    setSessions(sessions.map((s) => (s.id === drag ? { ...s, day: d, start: `${String(h).padStart(2, "0")}:${s.start.split(":")[1]}` } : s)));
    const s = sessions.find((x) => x.id === drag);
    toast(`Moved "${s?.title}" to ${DAYS[d]} ${fmt12(h)}`); setDrag(null);
  }

  const Block = ({ s }: { s: Session }) => (
    <button draggable onDragStart={() => setDrag(s.id)} onClick={() => setOpen(s)}
      className={cn("mb-1 w-full cursor-grab rounded-lg border-l-4 px-2 py-1.5 text-left text-sm leading-tight active:cursor-grabbing", COUNSELLOR_COLORS[s.counsellor], s.status === "Missed" && "opacity-60 line-through")}>
      <span className="block font-semibold">{s.start} {s.title}</span>
      <span className="block opacity-80">{s.type} · {s.duration}m</span>
    </button>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Counselling" subtitle="Drag a session to another slot to reschedule." actions={<Button onClick={() => setOpen("new")}><Plus className="size-5" />New session</Button>} />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented options={["Day", "Week"]} value={view} onChange={setView} />
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-label="Previous" onClick={() => setDay(Math.max(0, day - 1))}><ChevronLeft /></Button>
          <span className="min-w-36 text-center font-semibold">{view === "Week" ? "This week" : `${DAYS[day]}${day === TODAY ? " (today)" : ""}`}</span>
          <Button variant="ghost" aria-label="Next" onClick={() => setDay(Math.min(5, day + 1))}><ChevronRight /></Button>
        </div>
        <div className="w-full sm:w-60"><Select value={who} onChange={(e) => setWho(e.target.value)} options={["All", ...COUNSELLORS]} aria-label="Counsellor" /></div>
        <div className="ml-auto flex flex-wrap gap-3">{COUNSELLORS.map((c) => <span key={c} className={cn("rounded-full border-l-4 px-3 py-1 text-sm font-semibold", COUNSELLOR_COLORS[c])}>{c}</span>)}</div>
      </div>

      <Card className="overflow-x-auto p-0">
        <div className={cn("grid", view === "Week" ? "min-w-[860px] grid-cols-[72px_repeat(6,1fr)]" : "grid-cols-[72px_1fr]")}>
          <div className="border-b border-line" />
          {(view === "Week" ? DAYS.map((_, i) => i) : [day]).map((d) => (
            <div key={d} className={cn("border-b border-l border-line p-3 text-center font-bold", d === TODAY && "bg-brand-50 text-brand-800 dark:bg-brand-900 dark:text-brand-100")}>{DAYS[d]}{d === TODAY && " · Today"}</div>
          ))}
          {HOURS.map((h) => (
            <div key={h} className="contents">
              <div className="border-b border-line p-2 text-right text-sm text-muted">{fmt12(h)}</div>
              {(view === "Week" ? DAYS.map((_, i) => i) : [day]).map((d) => (
                <div key={d} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(d, h)}
                  className={cn("min-h-20 border-b border-l border-line p-1", drag && "hover:bg-brand-50")}>
                  {shown.filter((s) => s.day === d && hr(s.start) === h).map((s) => <Block key={s.id} s={s} />)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open === "new" ? "New session" : "Session details"}
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button><Button onClick={() => { setOpen(null); toast("Session saved"); }}>Save</Button></>}>
        {open && open !== "new" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2"><p className="text-lg font-bold">{open.title}</p><StatusBadge status={open.status} /><Badge tone="teal">{open.type}</Badge></div>
            <p className="text-muted">{DAYS[open.day]} {open.start} · {open.duration} min · {open.counsellor}</p>
            <Field label="Status"><Select defaultValue={open.status} options={["Scheduled", "Completed", "Missed", "Cancelled"]} /></Field>
            <Field label="Session notes (private)"><Textarea rows={5} placeholder="Themes discussed, mood, homework, risk signs" /></Field>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type"><Select options={["Individual", "Group", "Family"]} /></Field>
            <Field label="Counsellor"><Select options={COUNSELLORS} /></Field>
            <Field label="Patient (for individual / family)" className="sm:col-span-2"><Select options={["—", ...PATIENTS.filter((p) => p.status !== "Discharged").map((p) => p.name)]} /></Field>
            <Field label="Day"><Select options={DAYS} /></Field>
            <Field label="Time"><Input type="time" defaultValue="10:00" /></Field>
            <Field label="Duration"><Select options={["45 min", "60 min", "90 min"]} /></Field>
            <Field label="Room"><Select options={["Counselling room 1", "Counselling room 2", "Group hall"]} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
