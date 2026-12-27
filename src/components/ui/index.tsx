"use client";
import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "danger";
const variants: Record<Variant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm",
  secondary: "bg-card text-ink border border-line hover:bg-soft",
  ghost: "text-ink hover:bg-soft",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const base = "inline-flex items-center justify-center gap-2 rounded-xl px-4 min-h-11 text-base font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";

export function Button({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={cn(base, variants[variant], className)} {...p} />;
}
export function ButtonLink({ href, variant = "primary", className, children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return <Link href={href} className={cn(base, variants[variant], className)}>{children}</Link>;
}

export function Card({ className, children, title, action }: { className?: string; children: ReactNode; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl bg-card border border-line p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const tones = {
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-800",
  teal: "bg-brand-50 text-brand-800 ring-brand-200 dark:bg-brand-900 dark:text-brand-100 dark:ring-brand-700",
  amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800",
  red: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-800",
  grey: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
  blue: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-800",
};
export type Tone = keyof typeof tones;
export function Badge({ tone = "grey", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ring-1 whitespace-nowrap", tones[tone])}>{children}</span>;
}
export const STATUS_TONE: Record<string, Tone> = {
  Admitted: "teal", OPD: "blue", Discharged: "grey", Relapsed: "red", "Follow-up": "amber",
  Paid: "green", Partial: "amber", Unpaid: "red", Scheduled: "blue", Completed: "green", Missed: "red", Overdue: "red", Due: "amber", Done: "green", "Low stock": "amber", "Expiring": "red",
  Active: "green", Inactive: "grey", Low: "green", Moderate: "amber", High: "red", Severe: "red",
};
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={STATUS_TONE[status] ?? "grey"}>{status}</Badge>;

const field = "w-full rounded-xl border border-line bg-card px-3.5 min-h-11 text-base text-ink placeholder:text-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200";
export function Input(p: InputHTMLAttributes<HTMLInputElement>) { return <input {...p} className={cn(field, p.className)} />; }
export function Select({ options, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { options: (string | { value: string; label: string })[] }) {
  return (
    <select {...p} className={cn(field, "pr-8", p.className)}>
      {options.map((o) => typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
export function Textarea(p: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea rows={3} {...p} className={cn(field, "py-2.5", p.className)} />; }
export function Field({ label, hint, children, required, className }: { label: string; hint?: string; children: ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[15px] font-semibold">{label}{required && <span className="text-red-600"> *</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={cn("w-full max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-card border border-line shadow-xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-card px-5 py-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-soft"><X className="size-5" /></button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = "Yes, delete" }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; confirmLabel?: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></>}>
      <p className="text-muted">{message}</p>
    </Modal>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <div className="-mx-1 flex gap-1 overflow-x-auto border-b border-line px-1" role="tablist">
      {tabs.map((t) => (
        <button key={t} role="tab" aria-selected={value === t} onClick={() => onChange(t)}
          className={cn("min-h-11 whitespace-nowrap border-b-[3px] px-4 font-semibold transition-colors",
            value === t ? "border-brand-600 text-brand-700 dark:text-brand-300" : "border-transparent text-muted hover:text-ink")}>
          {t}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-soft p-1">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={cn("min-h-10 rounded-lg px-4 font-semibold", value === o ? "bg-card shadow-sm text-ink" : "text-muted")}>{o}</button>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-bold leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon, tone = "teal", href, note }: { label: string; value: ReactNode; icon: ReactNode; tone?: "teal" | "amber" | "red" | "blue"; href?: string; note?: string }) {
  const t = { teal: "bg-brand-50 text-brand-700", amber: "bg-amber-50 text-amber-700", red: "bg-red-50 text-red-700", blue: "bg-sky-50 text-sky-700" }[tone];
  const inner = (
    <div className="flex items-start gap-4 rounded-2xl border border-line bg-card p-5 h-full transition-shadow hover:shadow-md">
      <div className={cn("rounded-xl p-3", t)}>{icon}</div>
      <div className="min-w-0">
        <div className="text-[15px] text-muted">{label}</div>
        <div className="text-3xl font-bold leading-tight">{value}</div>
        {note && <div className="text-sm text-muted">{note}</div>}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

export function Avatar({ name, hue = 170, size = 40, src }: { name: string; hue?: number; size?: number; src?: string }) {
  const [broken, setBroken] = useState("");
  // eslint-disable-next-line @next/next/no-img-element -- private photo from the backend, needs the login cookie
  if (src && src !== broken) return <img src={src} alt="" onError={() => setBroken(src)} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  const initials = name.replace(/^(Dr\.|Sister)\s+/, "").split(" ").map((s) => s[0]).slice(0, 2).join("");
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue} 45% 45%)` }}>{initials}</span>
  );
}

export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "amber" | "red" }) {
  const c = { brand: "bg-brand-500", amber: "bg-amber-500", red: "bg-red-500" }[tone];
  return <div className="h-2.5 w-full rounded-full bg-soft"><div className={cn("h-full rounded-full", c)} style={{ width: `${Math.min(100, value)}%` }} /></div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line p-10 text-center"><p className="font-semibold">{title}</p>{children && <div className="mt-2 text-muted">{children}</div>}</div>;
}

/** Loading, error or empty message for a list; otherwise the list itself. */
export function DataState({ of, empty, children }: { of: { loading: boolean; error: string }[]; empty: string | false; children: ReactNode }) {
  const error = of.find((x) => x.error)?.error;
  if (error) return <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">{error}</p>;
  if (of.some((x) => x.loading)) return <p className="text-muted">Loading…</p>;
  return empty ? <p className="text-muted">{empty}</p> : <>{children}</>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-card">
      <table className="w-full text-left">
        <thead className="bg-soft text-[15px] text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className }: { children?: ReactNode; className?: string }) => <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
