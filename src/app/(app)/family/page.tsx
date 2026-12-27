"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Avatar, Button, Card, DataState, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Td, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { daysAgo, fmtDate, isoDate } from "@/lib/format";
import { day, hue, time, type ApiFamilyVisit } from "@/lib/mappers";
import { useAccess, useApi, usePatients, useSave } from "@/lib/use-api";

const RELATIONS = ["Wife", "Husband", "Father", "Mother", "Son", "Daughter", "Brother", "Sister", "Friend", "Other"];
const CHECKED_IN = "Checked in at";

export default function FamilyPage() {
  const may = useAccess();
  const canEdit = may("family", "edit");
  const { saving, save } = useSave();
  const visits = useApi<ApiFamilyVisit[]>(may("family") ? "/family-visits" : null, []);
  const patients = usePatients();
  const [form, setForm] = useState<{ patientId: string; visitor: string; relation: string; phone: string; date: string; time: string; notes: string } | null>(null);
  const today = daysAgo(0);
  const todays = visits.data.filter((v) => day(v.visitAt) === today).sort((a, b) => a.visitAt.localeCompare(b.visitAt));
  // The check-in time is kept in the visit's notes
  const arrived = (v: ApiFamilyVisit) => !!v.notes?.includes(CHECKED_IN);
  const status = (v: ApiFamilyVisit) => (arrived(v) ? "Completed" : day(v.visitAt)! < today ? "Not checked in" : "Scheduled");
  const set = (x: Partial<NonNullable<typeof form>>) => setForm((f) => f && { ...f, ...x });

  async function checkIn(v: ApiFamilyVisit) {
    const stamp = `${CHECKED_IN} ${time(new Date().toISOString())}`;
    await save(async () => {
      await api(`/family-visits/${v.id}`, { method: "PATCH", json: { notes: [v.notes, stamp].filter(Boolean).join(". ") } });
      await visits.reload();
    }, `Check-in: ${v.visitor}`);
  }
  async function book() {
    if (!form) return;
    const json = { patientId: form.patientId, visitor: form.visitor.trim(), relation: form.relation, phone: form.phone.trim() || undefined, notes: form.notes.trim() || undefined, visitAt: new Date(`${form.date}T${form.time}`).toISOString() };
    if (await save(async () => { await api("/family-visits", { method: "POST", json }); await visits.reload(); }, "Visit booked")) setForm(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Family visits" subtitle="Book visits and check visitors in"
        actions={canEdit && <Button onClick={() => setForm({ patientId: "", visitor: "", relation: RELATIONS[0], phone: "", date: isoDate(new Date()), time: "11:00", notes: "" })}><Plus className="size-5" />Book visit</Button>} />
      <DataState of={[visits]} empty={false}>
        <Card title={`Today (${todays.length})`}>
          {!todays.length && <p className="text-muted">No visits booked for today.</p>}
          <div className="grid gap-3 md:grid-cols-2">
            {todays.map((v) => (
              <div key={v.id} className="flex items-center gap-3 rounded-xl bg-soft p-4">
                <Avatar name={v.visitor} hue={hue(v.id)} size={48} />
                <div className="flex-1"><p className="font-bold">{v.visitor} <span className="font-normal text-muted">({v.relation})</span></p><p className="text-muted">to meet {v.patient.name} · {time(v.visitAt)}</p></div>
                {arrived(v) || !canEdit ? <StatusBadge status={status(v)} /> : <Button disabled={saving} onClick={() => checkIn(v)}>Check in</Button>}
              </div>
            ))}
          </div>
        </Card>
        {visits.data.length > 0 && (
          <Table head={["Date", "Time", "Visitor", "Patient", "Phone", "Notes", "Status"]}>
            {visits.data.map((v) => (
              <tr key={v.id}><Td className="whitespace-nowrap">{fmtDate(day(v.visitAt))}</Td><Td>{time(v.visitAt)}</Td><Td className="font-semibold">{v.visitor} <span className="font-normal text-muted">({v.relation})</span></Td>
                <Td>{v.patient.name}</Td><Td className="whitespace-nowrap">{v.phone || "—"}</Td><Td className="min-w-48 text-muted">{v.notes || "—"}</Td><Td><StatusBadge status={status(v)} /></Td></tr>
            ))}
          </Table>
        )}
      </DataState>
      <Modal open={!!form} onClose={() => setForm(null)} title="Book a family visit"
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={book} disabled={saving || !form?.patientId || form.visitor.trim().length < 2 || !form.date || !form.time}>{saving ? "Saving…" : "Book"}</Button></>}>
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Patient" required className="sm:col-span-2" hint="Patients who are admitted now"><Select value={form.patientId} onChange={(e) => set({ patientId: e.target.value })} options={[{ value: "", label: "Select patient" }, ...patients.data.filter((p) => p.status === "Admitted").map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} /></Field>
            <Field label="Visitor name" required><Input value={form.visitor} onChange={(e) => set({ visitor: e.target.value })} /></Field>
            <Field label="Relation"><Select value={form.relation} onChange={(e) => set({ relation: e.target.value })} options={RELATIONS} /></Field>
            <Field label="Mobile"><Input inputMode="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
            <Field label="Date" required><Input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} /></Field>
            <Field label="Time" required><Input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></Field>
            <Field label="Items brought / notes" className="sm:col-span-2"><Textarea value={form.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
