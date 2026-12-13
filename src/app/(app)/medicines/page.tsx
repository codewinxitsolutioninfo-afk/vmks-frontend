"use client";
import { useState } from "react";
import { Plus, PackagePlus } from "lucide-react";
import { Avatar, Badge, Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Tabs, Td, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { MEDICINES, PATIENTS, PRESCRIPTIONS, daysSince, daysAgo, fmtDate, getPatient } from "@/lib/mock-data";

const SLOTS = ["Morning", "Afternoon", "Night"];

export default function MedicinesPage() {
  const toast = useToast();
  const [tab, setTab] = useState("Medicine round");
  const [slot, setSlot] = useState("Morning");
  const [given, setGiven] = useState<Record<string, string[]>>(Object.fromEntries(PRESCRIPTIONS.map((r) => [r.id, r.given])));
  const [modal, setModal] = useState<"" | "rx" | "stock">("");
  const daysLeft = (iso: string) => Math.round((new Date(iso + "T00:00:00").getTime() - Date.now()) / 86400000);
  const lowCount = MEDICINES.filter((m) => m.stock < m.reorderAt).length;

  const round = PRESCRIPTIONS.filter((r) => r.slots.includes(slot));
  const byPatient = Array.from(new Set(round.map((r) => r.patientId)));

  return (
    <div>
      <PageHeader title="Medicines" subtitle={`${lowCount} medicines below reorder level`}
        actions={<><Button variant="secondary" onClick={() => setModal("stock")}><PackagePlus className="size-5" />Add stock</Button><Button onClick={() => setModal("rx")}><Plus className="size-5" />Prescribe</Button></>} />
      <Tabs tabs={["Medicine round", "Stock", "Prescriptions"]} value={tab} onChange={setTab} />
      <div className="mt-5">
        {tab === "Medicine round" && (
          <>
            <div className="mb-4 flex gap-2">{SLOTS.map((s) => <button key={s} onClick={() => setSlot(s)} className={cn("min-h-11 rounded-xl border px-5 font-semibold", slot === s ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-card")}>{s}</button>)}</div>
            <div className="grid gap-3 md:grid-cols-2">
              {byPatient.map((pid) => { const p = getPatient(pid)!; return (
                <Card key={pid}>
                  <div className="mb-3 flex items-center gap-3"><Avatar name={p.name} hue={p.photoHue} /><div><p className="font-bold">{p.name}</p><p className="text-sm text-muted">Bed {p.bed}</p></div></div>
                  <ul className="space-y-2">
                    {round.filter((r) => r.patientId === pid).map((r) => { const m = MEDICINES.find((x) => x.id === r.medicineId)!; const ok = given[r.id]?.includes(slot); return (
                      <li key={r.id} className="flex items-center gap-3 rounded-xl bg-soft p-3">
                        <span className="flex-1"><b>{m.name} {m.strength}</b><span className="block text-sm text-muted">{r.dose}</span></span>
                        {ok ? <Badge tone="green">Given ✓</Badge> : <Button className="min-h-10" onClick={() => { setGiven({ ...given, [r.id]: [...(given[r.id] ?? []), slot] }); toast(`${m.name} given to ${p.name}`); }}>Mark given</Button>}
                      </li>
                    ); })}
                  </ul>
                </Card>
              ); })}
            </div>
          </>
        )}
        {tab === "Stock" && (
          <Table head={["Medicine", "Form", "Batch", "In stock", "Reorder at", "Expiry", "Status"]}>
            {MEDICINES.map((m) => { const low = m.stock < m.reorderAt; const exp = daysLeft(m.expiry) <= 45; return (
              <tr key={m.id}><Td className="font-semibold">{m.name} {m.strength}</Td><Td>{m.form}</Td><Td className="text-muted">{m.batch}</Td>
                <Td className={cn("font-bold", low && "text-amber-700")}>{m.stock}</Td><Td>{m.reorderAt}</Td><Td className={cn("whitespace-nowrap", exp && "font-semibold text-red-600")}>{fmtDate(m.expiry)}</Td>
                <Td><div className="flex gap-1">{low && <StatusBadge status="Low stock" />}{exp && <StatusBadge status="Expiring" />}{!low && !exp && <Badge tone="green">OK</Badge>}</div></Td></tr>
            ); })}
          </Table>
        )}
        {tab === "Prescriptions" && (
          <Table head={["Patient", "Medicine", "Dose", "Days", "Started"]}>
            {PRESCRIPTIONS.map((r) => { const m = MEDICINES.find((x) => x.id === r.medicineId)!; const p = getPatient(r.patientId)!; return (
              <tr key={r.id}><Td className="font-semibold">{p.name}</Td><Td>{m.name} {m.strength}</Td><Td>{r.dose}</Td><Td>{r.days}</Td><Td>{fmtDate(p.admitDate ?? daysAgo(5))}</Td></tr>
            ); })}
          </Table>
        )}
      </div>

      <Modal open={modal === "rx"} onClose={() => setModal("")} title="New prescription"
        footer={<><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button onClick={() => { setModal(""); toast("Prescription saved"); }}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient" className="sm:col-span-2"><Select options={PATIENTS.filter((p) => p.status === "Admitted").map((p) => p.name)} /></Field>
          <Field label="Medicine" className="sm:col-span-2"><Select options={MEDICINES.map((m) => `${m.name} ${m.strength}`)} /></Field>
          <Field label="Dose" hint="Morning-Afternoon-Night"><Select options={["1-0-0", "0-1-0", "0-0-1", "1-0-1", "1-1-1", "SOS"]} /></Field>
          <Field label="Days"><Input type="number" defaultValue={7} /></Field>
        </div>
      </Modal>
      <Modal open={modal === "stock"} onClose={() => setModal("")} title="Add stock"
        footer={<><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button onClick={() => { setModal(""); toast("Stock added"); }}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Medicine" className="sm:col-span-2"><Select options={MEDICINES.map((m) => `${m.name} ${m.strength}`)} /></Field>
          <Field label="Batch no"><Input /></Field>
          <Field label="Quantity"><Input type="number" /></Field>
          <Field label="Expiry"><Input type="date" /></Field>
          <Field label="Supplier"><Input /></Field>
        </div>
      </Modal>
    </div>
  );
}
