"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { IndianRupee, Plus, Trash2, Smartphone, Banknote, CreditCard, Landmark } from "lucide-react";
import { Avatar, Button, Card, Field, Input, Modal, PageHeader, Segmented, Select, StatCard, StatusBadge, Table, Td, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { INVOICES, PATIENTS, fmtDate, getPatient, inr, invoiceStatus, invoiceTotal, type Invoice } from "@/lib/mock-data";

const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID || "vyasanmukti@upi";
const CENTER = process.env.NEXT_PUBLIC_CENTER_NAME || "Vyasan Mukti Kendra";
const MODES = [{ k: "UPI", icon: Smartphone }, { k: "Cash", icon: Banknote }, { k: "Card", icon: CreditCard }, { k: "Bank", icon: Landmark }];
const FEES = ["Admission & registration", "Residential stay (per month)", "Detox unit (per day)", "OPD counselling session", "Medicines", "Lab tests", "Family therapy session"];

export default function BillingPage() {
  const toast = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>(INVOICES);
  const [filter, setFilter] = useState("All");
  const [pay, setPay] = useState<Invoice | null>(null);
  const [mode, setMode] = useState("UPI");
  const [amount, setAmount] = useState(0);
  const [newOpen, setNewOpen] = useState(false);
  const [items, setItems] = useState([{ label: FEES[0], qty: 1, rate: 2000 }]);
  const [patientId, setPatientId] = useState(PATIENTS[0].id);

  const list = invoices.filter((i) => filter === "All" || invoiceStatus(i) === filter);
  const totals = useMemo(() => ({
    billed: invoices.reduce((s, i) => s + invoiceTotal(i), 0),
    paid: invoices.reduce((s, i) => s + i.paid, 0),
  }), [invoices]);

  function openPay(i: Invoice) { setPay(i); setAmount(invoiceTotal(i) - i.paid); setMode("UPI"); }
  function confirmPay() {
    if (!pay) return;
    setInvoices(invoices.map((i) => (i.id === pay.id ? { ...i, paid: i.paid + amount, mode } : i)));
    toast(`${inr(amount)} received from ${getPatient(pay.patientId)?.name}`); setPay(null);
  }
  function createInvoice() {
    const inv: Invoice = { id: `n${Date.now()}`, number: `INV-0${475 + invoices.length - INVOICES.length}`, patientId, date: new Date().toISOString().slice(0, 10), items, paid: 0 };
    setInvoices([inv, ...invoices]); setNewOpen(false); toast(`Invoice ${inv.number} created`); openPay(inv);
  }
  const upi = pay ? `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(CENTER)}&am=${amount}&cu=INR&tn=${pay.number}` : "";
  const newTotal = items.reduce((s, x) => s + x.qty * x.rate, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" subtitle="Invoices, payments and receipts" actions={<Button onClick={() => setNewOpen(true)}><Plus className="size-5" />New invoice</Button>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Billed this month" value={inr(totals.billed)} icon={<IndianRupee />} />
        <StatCard label="Collected" value={inr(totals.paid)} icon={<IndianRupee />} tone="blue" />
        <StatCard label="Pending" value={inr(totals.billed - totals.paid)} icon={<IndianRupee />} tone="amber" />
      </div>
      <Segmented options={["All", "Unpaid", "Partial", "Paid"]} value={filter} onChange={setFilter} />
      <Table head={["Invoice", "Patient", "Date", "Total", "Balance", "Status", ""]}>
        {list.map((i) => { const p = getPatient(i.patientId)!; const bal = invoiceTotal(i) - i.paid; return (
          <tr key={i.id} className="hover:bg-soft">
            <Td className="font-semibold">{i.number}</Td>
            <Td><span className="flex items-center gap-2"><Avatar name={p.name} hue={p.photoHue} size={32} />{p.name}</span></Td>
            <Td className="whitespace-nowrap">{fmtDate(i.date)}</Td><Td>{inr(invoiceTotal(i))}</Td>
            <Td className={cn("font-bold", bal > 0 && "text-red-600")}>{inr(bal)}</Td><Td><StatusBadge status={invoiceStatus(i)} /></Td>
            <Td><div className="flex justify-end gap-2">{bal > 0 && <Button className="min-h-10" onClick={() => openPay(i)}>Take payment</Button>}<Link href={`/billing/${i.id}`} className="inline-flex min-h-10 items-center rounded-xl border border-line px-3 font-semibold">Receipt</Link></div></Td>
          </tr>
        ); })}
      </Table>

      <Modal open={!!pay} onClose={() => setPay(null)} title={pay ? `Payment · ${pay.number}` : ""}
        footer={<><Button variant="secondary" onClick={() => setPay(null)}>Cancel</Button><Button onClick={confirmPay} disabled={amount <= 0}>Confirm {inr(amount)} received</Button></>}>
        {pay && (
          <div className="space-y-4">
            <p className="text-muted">{getPatient(pay.patientId)?.name} · balance {inr(invoiceTotal(pay) - pay.paid)}</p>
            <Field label="Amount (₹)"><Input type="number" value={amount} onChange={(e) => setAmount(+e.target.value)} /></Field>
            <div className="grid grid-cols-4 gap-2">
              {MODES.map(({ k, icon: Icon }) => (
                <button key={k} onClick={() => setMode(k)} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border font-semibold", mode === k ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line")}><Icon className="size-5" />{k}</button>
              ))}
            </div>
            {mode === "UPI" && (
              <div className="flex flex-col items-center gap-2 rounded-2xl bg-soft p-5">
                <div className="rounded-xl bg-white p-3"><QRCodeSVG value={upi} size={190} /></div>
                <p className="text-lg font-bold">{inr(amount)}</p>
                <p className="text-sm text-muted">Scan with GPay, PhonePe, Paytm or BHIM · {UPI_ID}</p>
              </div>
            )}
            {mode !== "UPI" && mode !== "Cash" && <Field label="Reference / transaction no"><Input /></Field>}
          </div>
        )}
      </Modal>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New invoice" wide
        footer={<><span className="mr-auto self-center text-lg">Total <b>{inr(newTotal)}</b></span><Button variant="secondary" onClick={() => setNewOpen(false)}>Cancel</Button><Button onClick={createInvoice}>Create and take payment</Button></>}>
        <Field label="Patient"><Select value={patientId} onChange={(e) => setPatientId(e.target.value)} options={PATIENTS.map((p) => ({ value: p.id, label: `${p.name} (${p.regNo})` }))} /></Field>
        <div className="mt-4 space-y-3">
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_70px_110px_44px] items-end gap-2">
              <Field label={idx === 0 ? "Item" : ""}><Select value={it.label} onChange={(e) => setItems(items.map((x, j) => j === idx ? { ...x, label: e.target.value } : x))} options={FEES} /></Field>
              <Field label={idx === 0 ? "Qty" : ""}><Input type="number" value={it.qty} onChange={(e) => setItems(items.map((x, j) => j === idx ? { ...x, qty: +e.target.value } : x))} /></Field>
              <Field label={idx === 0 ? "Rate ₹" : ""}><Input type="number" value={it.rate} onChange={(e) => setItems(items.map((x, j) => j === idx ? { ...x, rate: +e.target.value } : x))} /></Field>
              <button aria-label="Remove item" onClick={() => setItems(items.filter((_, j) => j !== idx))} className="flex min-h-11 items-center justify-center rounded-xl text-red-600 hover:bg-red-50"><Trash2 className="size-5" /></button>
            </div>
          ))}
          <Button variant="secondary" onClick={() => setItems([...items, { label: FEES[1], qty: 1, rate: 18000 }])}><Plus className="size-5" />Add item</Button>
        </div>
      </Modal>
    </div>
  );
}
