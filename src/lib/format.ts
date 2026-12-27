// Shared types, dates and money. There is no sample data in this app: every record comes from the backend.

export type PatientStatus = "Admitted" | "OPD" | "Discharged" | "Relapsed" | "Follow-up";

export interface Patient {
  id: string; regNo: string; name: string; age: number; gender: "Male" | "Female";
  phone: string; address: string; addiction: string; years: number; status: PatientStatus;
  guardian: string; guardianRelation: string; guardianPhone: string; admitDate?: string;
  soberSince?: string; bed?: string; counsellor: string; doctor: string; photoHue: number;
  allergies?: string; medical?: string; photoUrl?: string; aadhaarLast4?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
export function isoDate(d: Date) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function daysAgo(n: number) { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); }
export function daysFromNow(n: number) { return daysAgo(-n); }
export function daysSince(iso?: string) {
  if (!iso) return 0;
  const [y, m, d] = iso.split("-").map(Number);
  return Math.max(0, Math.round((Date.now() - new Date(y, m - 1, d).getTime()) / 86400000));
}
export function fmtDate(iso?: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
