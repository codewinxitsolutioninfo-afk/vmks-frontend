"use client";
import Link from "next/link";
import { useState } from "react";
import { Phone } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, Modal, PageHeader, Segmented, Select, StatusBadge, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { FOLLOW_UPS, PATIENTS, daysAgo, daysSince, fmtDate, getPatient } from "@/lib/mock-data";

type F = (typeof FOLLOW_UPS)[number];

export default function FollowUpsPage() {
  const toast = useToast();
  const [items, setItems] = useState(FOLLOW_UPS);
  const [view, setView] = useState("Due");
  const [sel, setSel] = useState<F | null>(null);
  const [relapse, setRelapse] = useState("No");
  const today = daysAgo(0);
  const list = items.filter((f) => (view === "Due" ? !f.done && f.due <= today : view === "Upcoming" ? !f.done && f.due > today : f.done));
  const relapses = items.filter((f) => f.relapse).length;
  const doneCount = items.filter((f) => f.done).length;

  function save() {
    if (!sel) return;
    setItems(items.map((f) => (f.id === sel.id ? { ...f, done: true, relapse: relapse === "Yes", outcome: "Recorded today" } : f)));
    toast(relapse === "Yes" ? "Relapse recorded. Counsellor alerted." : "Follow-up saved"); setSel(null); setRelapse("No");
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Follow-ups & relapse" subtitle="Stay in touch after discharge: 7, 30, 90, 180 and 365 days" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-muted">Discharged and in follow-up</p><p className="text-3xl font-bold">{PATIENTS.filter((p) => ["Follow-up", "Discharged", "OPD"].includes(p.status)).length}</p></Card>
        <Card><p className="text-muted">Sober at last contact</p><p className="text-3xl font-bold text-brand-700">{doneCount ? Math.round(((doneCount - relapses) / doneCount) * 100) : 0}%</p></Card>
        <Card><p className="text-muted">Relapses recorded</p><p className="text-3xl font-bold text-red-600">{relapses}</p></Card>
      </div>
      <Segmented options={["Due", "Upcoming", "Completed"]} value={view} onChange={setView} />
      <div className="space-y-3">
        {list.map((f) => { const p = getPatient(f.patientId)!; return (
          <Card key={f.id} className={cn(f.relapse && "border-red-300")}>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar name={p.name} hue={p.photoHue} size={48} />
              <div className="min-w-48 flex-1">
                <Link href={`/patients/${p.id}`} className="text-lg font-bold">{p.name}</Link>
                <p className="text-muted">{p.addiction} · {daysSince(p.soberSince)} days sober · {f.mode} {f.done ? "on" : "due"} {fmtDate(f.due)}</p>
                {f.outcome && <p className="mt-1">{f.outcome}</p>}
              </div>
              {f.done ? (f.relapse ? <Badge tone="red">Relapse</Badge> : <StatusBadge status="Done" />) : (
                <div className="flex flex-wrap gap-2">
                  {f.due < today && <StatusBadge status="Overdue" />}
                  <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold"><Phone className="size-5" />Call</a>
                  <Button onClick={() => setSel(f)}>Record outcome</Button>
                </div>
              )}
            </div>
          </Card>
        ); })}
        {!list.length && <p className="text-muted">Nothing here.</p>}
      </div>

      <Modal open={!!sel} onClose={() => setSel(null)} title="Follow-up outcome"
        footer={<><Button variant="secondary" onClick={() => setSel(null)}>Cancel</Button><Button onClick={save}>Save</Button></>}>
        <div className="space-y-4">
          <Field label="Spoke with"><Select options={["Patient", "Guardian", "Both", "Could not reach"]} /></Field>
          <Field label="Any relapse since last contact?"><Select value={relapse} onChange={(e) => setRelapse(e.target.value)} options={["No", "Yes"]} /></Field>
          {relapse === "Yes" && <Field label="Action"><Select options={["Re-admission advised", "OPD counselling booked", "Family meeting booked", "Refused help"]} /></Field>}
          <Field label="Notes"><Textarea placeholder="Work, family, health, AA meetings" /></Field>
          <Field label="Next follow-up"><Select options={["In 7 days", "In 30 days", "In 90 days", "No more follow-up"]} /></Field>
        </div>
      </Modal>
    </div>
  );
}
