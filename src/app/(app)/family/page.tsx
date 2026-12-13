"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Avatar, Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Td, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { FAMILY_VISITS, PATIENTS, daysAgo, fmtDate, getPatient } from "@/lib/mock-data";

export default function FamilyPage() {
  const toast = useToast();
  const [visits, setVisits] = useState(FAMILY_VISITS);
  const [open, setOpen] = useState(false);
  const today = daysAgo(0);
  const todays = visits.filter((v) => v.date === today);

  return (
    <div className="space-y-6">
      <PageHeader title="Family visits" subtitle="Visiting hours: 11 AM to 1 PM and 4 PM to 6 PM. Sundays: family session." actions={<Button onClick={() => setOpen(true)}><Plus className="size-5" />Book visit</Button>} />
      <Card title={`Today (${todays.length})`}>
        <div className="grid gap-3 md:grid-cols-2">
          {todays.map((v) => { const p = getPatient(v.patientId)!; return (
            <div key={v.id} className="flex items-center gap-3 rounded-xl bg-soft p-4">
              <Avatar name={v.visitor} hue={p.photoHue + 30} size={48} />
              <div className="flex-1"><p className="font-bold">{v.visitor} <span className="font-normal text-muted">({v.relation})</span></p><p className="text-muted">to meet {p.name} · {v.time}</p></div>
              {v.status === "Scheduled" ? <Button onClick={() => { setVisits(visits.map((x) => x.id === v.id ? { ...x, status: "Completed" } : x)); toast(`Check-in: ${v.visitor}`); }}>Check in</Button> : <StatusBadge status="Completed" />}
            </div>
          ); })}
        </div>
      </Card>
      <Table head={["Date", "Time", "Visitor", "Patient", "Phone", "Notes", "Status"]}>
        {visits.map((v) => (
          <tr key={v.id}><Td className="whitespace-nowrap">{fmtDate(v.date)}</Td><Td>{v.time}</Td><Td className="font-semibold">{v.visitor} <span className="font-normal text-muted">({v.relation})</span></Td>
            <Td>{getPatient(v.patientId)?.name}</Td><Td className="whitespace-nowrap">{v.phone}</Td><Td className="min-w-48 text-muted">{v.notes || "—"}</Td><Td><StatusBadge status={v.status} /></Td></tr>
        ))}
      </Table>
      <Modal open={open} onClose={() => setOpen(false)} title="Book a family visit"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => { setOpen(false); toast("Visit booked"); }}>Book</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient" className="sm:col-span-2"><Select options={PATIENTS.filter((p) => p.status === "Admitted").map((p) => p.name)} /></Field>
          <Field label="Visitor name"><Input /></Field>
          <Field label="Relation"><Select options={["Wife", "Husband", "Father", "Mother", "Son", "Daughter", "Brother", "Sister", "Friend"]} /></Field>
          <Field label="Mobile"><Input inputMode="tel" /></Field>
          <Field label="Date"><Input type="date" defaultValue={today} /></Field>
          <Field label="Time"><Select options={["11:00", "11:30", "12:00", "12:30", "16:00", "16:30", "17:00", "17:30"]} /></Field>
          <Field label="Items brought / notes" className="sm:col-span-2"><Textarea /></Field>
        </div>
      </Modal>
    </div>
  );
}
