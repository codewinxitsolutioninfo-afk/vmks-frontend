"use client";
import Link from "next/link";
import { ArrowLeft, Printer, Leaf } from "lucide-react";
import { Button, StatusBadge } from "@/components/ui";
import { INVOICES, fmtDate, getPatient, inr, invoiceStatus, invoiceTotal } from "@/lib/mock-data";

export default function Receipt({ id }: { id: string }) {
  const inv = INVOICES.find((i) => i.id === id)!;
  const p = getPatient(inv.patientId)!;
  const total = invoiceTotal(inv);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-5 flex flex-wrap items-center gap-3">
        <Link href="/billing" className="mr-auto inline-flex items-center gap-1 font-semibold text-muted"><ArrowLeft className="size-5" />Billing</Link>
        <Button onClick={() => window.print()}><Printer className="size-5" />Print</Button>
      </div>
      <div className="print-area rounded-2xl border border-line bg-white p-8 text-slate-900 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-xl bg-brand-600 text-white"><Leaf /></span>
            <div><p className="text-xl font-bold">Vyasan Mukti Kendra</p><p className="text-sm text-slate-500">De-addiction & Rehabilitation Centre · Pune, Maharashtra</p></div></div>
          <div className="text-right"><p className="text-2xl font-bold">Receipt</p><p className="text-slate-500">{inv.number}</p><p className="text-slate-500">{fmtDate(inv.date)}</p></div>
        </div>
        <div className="grid gap-4 py-6 sm:grid-cols-2">
          <div><p className="text-sm text-slate-500">Patient</p><p className="font-bold">{p.name}</p><p className="text-slate-600">{p.regNo}</p></div>
          <div><p className="text-sm text-slate-500">Guardian</p><p className="font-bold">{p.guardian}</p><p className="text-slate-600">{p.guardianPhone}</p></div>
        </div>
        <table className="w-full">
          <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-2">Item</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Rate</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>{inv.items.map((it) => <tr key={it.label} className="border-b border-slate-100"><td className="py-2.5">{it.label}</td><td className="py-2.5 text-right">{it.qty}</td><td className="py-2.5 text-right">{inr(it.rate)}</td><td className="py-2.5 text-right">{inr(it.qty * it.rate)}</td></tr>)}</tbody>
        </table>
        <div className="ml-auto mt-4 w-full max-w-xs space-y-1">
          <div className="flex justify-between"><span>Total</span><b>{inr(total)}</b></div>
          <div className="flex justify-between"><span>Paid {inv.mode && `(${inv.mode})`}</span><b>{inr(inv.paid)}</b></div>
          <div className="flex justify-between border-t border-slate-200 pt-1 text-lg"><span>Balance</span><b>{inr(total - inv.paid)}</b></div>
          <div className="pt-2 text-right"><StatusBadge status={invoiceStatus(inv)} /></div>
        </div>
        <p className="mt-10 text-center text-sm text-slate-500">This is a computer-generated receipt. For queries call the centre office.</p>
      </div>
    </div>
  );
}
