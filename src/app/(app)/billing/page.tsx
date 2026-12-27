"use client";
import Link from "next/link";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { IndianRupee, Plus, Trash2, Smartphone, Banknote, CreditCard, Landmark } from "lucide-react";
import { Avatar, Button, DataState, Field, Input, Modal, PageHeader, Segmented, Select, StatCard, StatusBadge, Table, Td, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { daysAgo, fmtDate, inr } from "@/lib/format";
import { day, hue, invoiceDue, invoiceStatus, invoiceTotal, type ApiInvoice } from "@/lib/mappers";
import { useAccess, useApi, useCenterSettings, usePatients, useSave, type CenterSettings } from "@/lib/use-api";

const MODES = [{ k: "UPI", label: "UPI", icon: Smartphone }, { k: "CASH", label: "Cash", icon: Banknote }, { k: "CARD", label: "Card", icon: CreditCard }, { k: "BANK", label: "Bank", icon: Landmark }];
const FEES: { label: string; key?: keyof CenterSettings }[] = [
  { label: "Admission & registration", key: "feeAdmission" }, { label: "Residential stay (per month)", key: "feeMonthlyStay" }, { label: "Detox unit (per day)", key: "feeDetoxPerDay" },
  { label: "OPD counselling session", key: "feeOpdSession" }, { label: "Medicines" }, { label: "Lab tests" }, { label: "Family therapy session" },
];

export default function BillingPage() {
  const may = useAccess();
  const canEdit = may("billing", "edit");
  const { saving, save } = useSave();
  const invoices = useApi<ApiInvoice[]>(may("billing") ? "/billing/invoices" : null, []);
  const patients = usePatients();
  const { data: center } = useCenterSettings();
  const [filter, setFilter] = useState("All");
  const [pay, setPay] = useState<ApiInvoice | null>(null);
  const [mode, setMode] = useState("UPI");
  const [amount, setAmount] = useState(0);
  const [reference, setReference] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [patientId, setPatientId] = useState("");
  const [items, setItems] = useState<{ label: string; qty: number; rate: number }[]>([]);

  const month = daysAgo(0).slice(0, 7);
  const inMonth = (d: string) => day(d)!.startsWith(month);
  const list = invoices.data.filter((i) => filter === "All" || invoiceStatus(i) === filter);
  const billed = invoices.data.filter((i) => inMonth(i.createdAt)).reduce((s, i) => s + invoiceTotal(i), 0);
  const collected = invoices.data.flatMap((i) => i.payments).filter((p) => inMonth(p.paidAt)).reduce((s, p) => s + Number(p.amount), 0);
  const pending = invoices.data.reduce((s, i) => s + Math.max(0, invoiceDue(i)), 0);

  const rate = (label: string) => { const key = FEES.find((f) => f.label === label)?.key; return key ? Number(center[key]) || 0 : 0; };
  const setItem = (idx: number, x: Partial<(typeof items)[number]>) => setItems(items.map((it, j) => (j === idx ? { ...it, ...x } : it)));
  const newTotal = items.reduce((s, x) => s + x.qty * x.rate, 0);
  const upi = pay && center.upiId ? `upi://pay?pa=${encodeURIComponent(center.upiId)}&pn=${encodeURIComponent(center.centerName ?? "")}&am=${amount}&cu=INR&tn=${encodeURIComponent(pay.number)}` : "";

  function openNew() { setPatientId(""); setItems([{ label: FEES[0].label, qty: 1, rate: rate(FEES[0].label) }]); setNewOpen(true); }
  function openPay(i: ApiInvoice) { setPay(i); setAmount(invoiceDue(i)); setMode("UPI"); setReference(""); }
  async function confirmPay() {
    if (!pay) return;
    const ok = await save(async () => {
      await api(`/billing/invoices/${pay.id}/payments`, { method: "POST", json: { amount, mode, reference: reference.trim() || undefined } });
      await invoices.reload();
    }, `${inr(amount)} received from ${pay.patient.name}`);
    if (ok) setPay(null);
  }
  async function createInvoice() {
    const p = patients.data.find((x) => x.id === patientId);
    if (!p) return;
    let made: ApiInvoice | undefined;
    const ok = await save(async () => {
      made = await api<ApiInvoice>("/billing/invoices", { method: "POST", json: { patientId, items } });
      await invoices.reload();
    }, "Invoice created");
    if (ok && made) { setNewOpen(false); openPay({ ...made, patient: p, payments: [] }); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" subtitle="Invoices, payments and receipts" actions={canEdit && <Button onClick={openNew}><Plus className="size-5" />New invoice</Button>} />
      <DataState of={[invoices]} empty={false}>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Billed this month" value={inr(billed)} icon={<IndianRupee />} />
          <StatCard label="Collected this month" value={inr(collected)} icon={<IndianRupee />} tone="blue" />
          <StatCard label="Pending (all invoices)" value={inr(pending)} icon={<IndianRupee />} tone="amber" />
        </div>
        <Segmented options={["All", "Unpaid", "Partial", "Paid"]} value={filter} onChange={setFilter} />
        {!list.length ? <p className="text-muted">{invoices.data.length ? "No invoices match this filter." : "No invoices yet."}</p> : (
          <Table head={["Invoice", "Patient", "Date", "Total", "Balance", "Status", ""]}>
            {list.map((i) => { const due = invoiceDue(i); return (
              <tr key={i.id} className="hover:bg-soft">
                <Td className="font-semibold">{i.number}</Td>
                <Td><span className="flex items-center gap-2"><Avatar name={i.patient.name} hue={hue(i.patient.id)} size={32} />{i.patient.name}</span></Td>
                <Td className="whitespace-nowrap">{fmtDate(day(i.createdAt))}</Td><Td>{inr(invoiceTotal(i))}</Td>
                <Td className={cn("font-bold", due > 0 && "text-red-600")}>{inr(due)}</Td><Td><StatusBadge status={invoiceStatus(i)} /></Td>
                <Td><div className="flex justify-end gap-2">{due > 0 && canEdit && <Button className="min-h-10" onClick={() => openPay(i)}>Take payment</Button>}<Link href={`/billing/${i.id}`} className="inline-flex min-h-10 items-center rounded-xl border border-line px-3 font-semibold">Receipt</Link></div></Td>
              </tr>
            ); })}
          </Table>
        )}
      </DataState>

      <Modal open={!!pay} onClose={() => setPay(null)} title={pay ? `Payment · ${pay.number}` : ""}
        footer={<><Button variant="secondary" onClick={() => setPay(null)}>Cancel</Button><Button onClick={confirmPay} disabled={saving || amount <= 0 || !pay || amount > invoiceDue(pay)}>{saving ? "Saving…" : `Confirm ${inr(amount)} received`}</Button></>}>
        {pay && (
          <div className="space-y-4">
            <p className="text-muted">{pay.patient.name} · balance {inr(invoiceDue(pay))}</p>
            <Field label="Amount (₹)" hint={amount > invoiceDue(pay) ? "This is more than the balance." : undefined}><Input type="number" value={amount || ""} onChange={(e) => setAmount(+e.target.value)} /></Field>
            <div className="grid grid-cols-4 gap-2">
              {MODES.map(({ k, label, icon: Icon }) => (
                <button key={k} onClick={() => setMode(k)} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border font-semibold", mode === k ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line")}><Icon className="size-5" />{label}</button>
              ))}
            </div>
            {mode === "UPI" && (upi ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl bg-soft p-5">
                <div className="rounded-xl bg-white p-3"><QRCodeSVG value={upi} size={190} /></div>
                <p className="text-lg font-bold">{inr(amount)}</p>
                <p className="text-sm text-muted">Scan with GPay, PhonePe, Paytm or BHIM · {center.upiId}</p>
              </div>
            ) : <p className="rounded-xl bg-amber-50 p-3 text-amber-800">No QR code yet. The Admin can add the centre&apos;s UPI ID in Settings.</p>)}
            {mode !== "CASH" && <Field label="Reference / transaction no"><Input value={reference} onChange={(e) => setReference(e.target.value)} /></Field>}
          </div>
        )}
      </Modal>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New invoice" wide
        footer={<><span className="mr-auto self-center text-lg">Total <b>{inr(newTotal)}</b></span><Button variant="secondary" onClick={() => setNewOpen(false)}>Cancel</Button><Button onClick={createInvoice} disabled={saving || !patientId || newTotal <= 0 || items.some((x) => x.qty <= 0 || x.rate < 0)}>{saving ? "Saving…" : "Create and take payment"}</Button></>}>
        <Field label="Patient" required><Select value={patientId} onChange={(e) => setPatientId(e.target.value)} options={[{ value: "", label: "Select patient" }, ...patients.data.map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))]} /></Field>
        <div className="mt-4 space-y-3">
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_70px_110px_44px] items-end gap-2">
              <Field label={idx === 0 ? "Item" : ""}><Select value={it.label} onChange={(e) => setItem(idx, { label: e.target.value, rate: rate(e.target.value) })} options={FEES.map((f) => f.label)} /></Field>
              <Field label={idx === 0 ? "Qty" : ""}><Input type="number" min={1} value={it.qty || ""} onChange={(e) => setItem(idx, { qty: +e.target.value })} /></Field>
              <Field label={idx === 0 ? "Rate ₹" : ""}><Input type="number" min={0} value={it.rate || ""} onChange={(e) => setItem(idx, { rate: +e.target.value })} /></Field>
              <button aria-label="Remove item" onClick={() => setItems(items.filter((_, j) => j !== idx))} className="flex min-h-11 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"><Trash2 className="size-5" /></button>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setItems([...items, { label: FEES[1].label, qty: 1, rate: rate(FEES[1].label) }])}><Plus className="size-5" />Add item</Button>
        </div>
      </Modal>
    </div>
  );
}
