"use client";
import { useState } from "react";
import { PackagePlus, Pill, Plus } from "lucide-react";
import { Avatar, Badge, Button, Card, DataState, Field, Input, Modal, PageHeader, Select, StatusBadge, Table, Tabs, Td, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { daysSince, fmtDate } from "@/lib/format";
import { day, hue, medicineName, slotsFor, type ApiAdmission, type ApiMedicine, type ApiPrescription } from "@/lib/mappers";
import { useRole } from "@/lib/role";
import { useAccess, useApi, usePatients, useSave } from "@/lib/use-api";

const SLOTS = ["Morning", "Afternoon", "Night"];
const DOSES = ["1-0-0", "0-1-0", "0-0-1", "1-0-1", "1-1-1", "SOS"];
const FORMS = ["Tablet", "Capsule", "Syrup", "Injection", "Sublingual tab", "Gum", "Other"];
type Form =
  | { kind: "rx"; patientId: string; medicineId: string; dose: string; days: string }
  | { kind: "stock"; medicineId: string; batchNo: string; quantity: string; expiry: string }
  | { kind: "medicine"; name: string; form: string; strength: string; reorderAt: string };
const DONE = { rx: "Prescription saved", stock: "Stock added", medicine: "Medicine added" };
const PATHS = { rx: "/medicines/prescriptions", stock: "/medicines/stock", medicine: "/medicines" };
const TITLES = { rx: "New prescription", stock: "Add stock", medicine: "Add medicine" };

export default function MedicinesPage() {
  const may = useAccess();
  const { user } = useRole();
  const canEdit = may("medicines", "edit");
  const canPrescribe = canEdit && (user.role === "ADMIN" || user.role === "DOCTOR");
  const { saving, save } = useSave();
  const [tab, setTab] = useState("Medicine round");
  const [slot, setSlot] = useState("Morning");
  const [form, setForm] = useState<Form | null>(null);
  const medicines = useApi<ApiMedicine[]>(may("medicines") ? "/medicines" : null, []);
  const rx = useApi<ApiPrescription[]>(may("medicines") ? "/medicines/prescriptions" : null, []);
  const admissions = useApi<ApiAdmission[]>(may("admissions") ? "/admissions" : null, []);
  const patients = usePatients();

  const low = medicines.data.filter((m) => m.lowStock).length;
  // The round holds only courses that are still running
  const running = rx.data.filter((r) => daysSince(day(r.startDate)) < r.days);
  const round = running.filter((r) => r.dose === "SOS" || slotsFor(r.dose).includes(slot));
  const byPatient = Array.from(new Map(round.map((r) => [r.patient.id, r.patient])).values());
  const bed = (id: string) => admissions.data.find((a) => a.patient.id === id && !a.dischargeDate)?.bed?.number;
  const medicineOptions = [{ value: "", label: "Select medicine" }, ...medicines.data.map((m) => ({ value: m.id, label: medicineName(m) }))];
  const set = (x: object) => setForm((f) => f && ({ ...f, ...x } as Form));

  async function give(r: ApiPrescription) {
    await save(async () => {
      await api(`/medicines/prescriptions/${r.id}/dose`, { method: "POST", json: { slot } });
      await Promise.all([rx.reload(), medicines.reload()]);
    }, `${r.medicine.name} given to ${r.patient.name}`);
  }
  async function submit() {
    if (!form) return;
    const { kind, ...json } = form;
    const ok = await save(async () => {
      await api(PATHS[kind], { method: "POST", json: kind === "medicine" ? { ...json, strength: form.strength.trim() || undefined } : json });
      await Promise.all([rx.reload(), medicines.reload()]);
    }, DONE[kind]);
    if (ok) setForm(null);
  }
  const ready = !!form && (form.kind === "rx" ? form.patientId && form.medicineId && Number(form.days) > 0
    : form.kind === "stock" ? form.medicineId && form.batchNo.trim() && Number(form.quantity) > 0 && form.expiry : form.name.trim().length > 1);

  return (
    <div>
      <PageHeader title="Medicines" subtitle={`${low} ${low === 1 ? "medicine" : "medicines"} below reorder level`}
        actions={<>
          {may("medicines", "full") && <Button variant="secondary" onClick={() => setForm({ kind: "medicine", name: "", form: FORMS[0], strength: "", reorderAt: "20" })}><Pill className="size-5" />Add medicine</Button>}
          {canEdit && <Button variant="secondary" onClick={() => setForm({ kind: "stock", medicineId: "", batchNo: "", quantity: "", expiry: "" })}><PackagePlus className="size-5" />Add stock</Button>}
          {canPrescribe && <Button onClick={() => setForm({ kind: "rx", patientId: "", medicineId: "", dose: DOSES[0], days: "7" })}><Plus className="size-5" />Prescribe</Button>}
        </>} />
      <Tabs tabs={["Medicine round", "Stock", "Prescriptions"]} value={tab} onChange={setTab} />
      <div className="mt-5">
        {tab === "Medicine round" && (
          <>
            <div className="mb-4 flex gap-2">{SLOTS.map((s) => <button key={s} onClick={() => setSlot(s)} className={cn("min-h-11 rounded-xl border px-5 font-semibold", slot === s ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-card")}>{s}</button>)}</div>
            <DataState of={[rx]} empty={!round.length && `No medicines to give in the ${slot.toLowerCase()}.`}>
              <div className="grid gap-3 md:grid-cols-2">
                {byPatient.map((p) => (
                  <Card key={p.id}>
                    <div className="mb-3 flex items-center gap-3"><Avatar name={p.name} hue={hue(p.id)} /><div><p className="font-bold">{p.name}</p>{bed(p.id) && <p className="text-sm text-muted">Bed {bed(p.id)}</p>}</div></div>
                    <ul className="space-y-2">
                      {round.filter((r) => r.patient.id === p.id).map((r) => (
                        <li key={r.id} className="flex items-center gap-3 rounded-xl bg-soft p-3">
                          <span className="flex-1"><b>{medicineName(r.medicine)}</b><span className="block text-sm text-muted">{r.dose === "SOS" ? "SOS (only if needed)" : r.dose}</span></span>
                          {r.doses.some((d) => d.slot === slot) ? <Badge tone="green">Given ✓</Badge> : canEdit && <Button className="min-h-10" disabled={saving} onClick={() => give(r)}>Mark given</Button>}
                        </li>
                      ))}
                    </ul>
                  </Card>
                ))}
              </div>
            </DataState>
          </>
        )}
        {tab === "Stock" && (
          <DataState of={[medicines]} empty={!medicines.data.length && (may("medicines", "full") ? "No medicines yet. Tap Add medicine to create your list." : "No medicines yet. Ask your Admin to add them.")}>
            <Table head={["Medicine", "Form", "Batch", "In stock", "Reorder at", "Next expiry", "Status"]}>
              {medicines.data.map((m) => (
                <tr key={m.id}><Td className="font-semibold">{medicineName(m)}</Td><Td>{m.form}</Td><Td className="text-muted">{m.stock.map((b) => b.batchNo).join(", ") || "—"}</Td>
                  <Td className={cn("font-bold", m.lowStock && "text-amber-700")}>{m.total}</Td><Td>{m.reorderAt}</Td><Td className={cn("whitespace-nowrap", m.expiringSoon && "font-semibold text-red-600")}>{fmtDate(day(m.nextExpiry))}</Td>
                  <Td><div className="flex gap-1">{m.lowStock && <StatusBadge status="Low stock" />}{m.expiringSoon && <StatusBadge status="Expiring" />}{!m.lowStock && !m.expiringSoon && <Badge tone="green">OK</Badge>}</div></Td></tr>
              ))}
            </Table>
          </DataState>
        )}
        {tab === "Prescriptions" && (
          <DataState of={[rx]} empty={!rx.data.length && "No prescriptions yet."}>
            <Table head={["Patient", "Medicine", "Dose", "Days", "Started", "Status"]}>
              {rx.data.map((r) => (
                <tr key={r.id}><Td className="font-semibold">{r.patient.name}</Td><Td>{medicineName(r.medicine)}</Td><Td>{r.dose}</Td><Td>{r.days}</Td><Td>{fmtDate(day(r.startDate))}</Td><Td>{running.includes(r) ? <Badge tone="green">Running</Badge> : <Badge>Finished</Badge>}</Td></tr>
              ))}
            </Table>
          </DataState>
        )}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form ? TITLES[form.kind] : ""}
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={submit} disabled={!ready || saving}>{saving ? "Saving…" : "Save"}</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          {form?.kind === "rx" && <>
            <Field label="Patient" required className="sm:col-span-2"><Select value={form.patientId} onChange={(e) => set({ patientId: e.target.value })} options={[{ value: "", label: "Select patient" }, ...patients.data.filter((p) => p.status !== "Discharged").map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} /></Field>
            <Field label="Medicine" required className="sm:col-span-2" hint={medicines.data.length ? undefined : "No medicines yet. The Admin can add them with Add medicine."}><Select value={form.medicineId} onChange={(e) => set({ medicineId: e.target.value })} options={medicineOptions} /></Field>
            <Field label="Dose" hint="Morning-Afternoon-Night"><Select value={form.dose} onChange={(e) => set({ dose: e.target.value })} options={DOSES} /></Field>
            <Field label="Days" required><Input type="number" min={1} value={form.days} onChange={(e) => set({ days: e.target.value })} /></Field>
          </>}
          {form?.kind === "stock" && <>
            <Field label="Medicine" required className="sm:col-span-2"><Select value={form.medicineId} onChange={(e) => set({ medicineId: e.target.value })} options={medicineOptions} /></Field>
            <Field label="Batch no" required><Input value={form.batchNo} onChange={(e) => set({ batchNo: e.target.value })} /></Field>
            <Field label="Quantity" required><Input type="number" min={1} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} /></Field>
            <Field label="Expiry" required><Input type="date" value={form.expiry} onChange={(e) => set({ expiry: e.target.value })} /></Field>
          </>}
          {form?.kind === "medicine" && <>
            <Field label="Medicine name" required className="sm:col-span-2"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="Form"><Select value={form.form} onChange={(e) => set({ form: e.target.value })} options={FORMS} /></Field>
            <Field label="Strength"><Input placeholder="e.g. 50 mg" value={form.strength} onChange={(e) => set({ strength: e.target.value })} /></Field>
            <Field label="Reorder at" hint="Warn when stock goes below this"><Input type="number" min={0} value={form.reorderAt} onChange={(e) => set({ reorderAt: e.target.value })} /></Field>
          </>}
        </div>
      </Modal>
    </div>
  );
}
