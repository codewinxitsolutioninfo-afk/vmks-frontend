// Convert backend records to the shapes the pages use.
import { API_URL } from "./api";
import type { CenterRole } from "./permissions";
import { fmtDate, isoDate, type Patient, type PatientStatus } from "./format";

const STATUS: Record<string, PatientStatus> = { ADMITTED: "Admitted", OPD: "OPD", DISCHARGED: "Discharged", RELAPSED: "Relapsed", FOLLOW_UP: "Follow-up" };

export interface ApiPatient {
  id: string; regNo: string; name: string; dob: string | null; gender: string; phone: string | null; address: string | null;
  addictionType: string; addictionYears: number | null; status: string; guardianName: string | null; guardianRelation: string | null;
  guardianPhone: string | null; soberSince: string | null; allergies: string | null; medicalHistory: string | null;
  photoUrl: string | null; aadhaarLast4: string | null;
}

/** Uploaded files are stored as a path on the backend, e.g. /api/patients/…/files/… */
const fileUrl = (u: string) => (u.startsWith("/") ? API_URL + u : u);


export const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const age = (dob: string | null) => (dob ? Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000) : 0);

export const toPatient = (p: ApiPatient): Patient => ({
  id: p.id, regNo: p.regNo, name: p.name, age: age(p.dob), gender: p.gender === "FEMALE" ? "Female" : "Male",
  phone: p.phone ?? "", address: p.address ?? "", addiction: p.addictionType, years: p.addictionYears ?? 0,
  status: STATUS[p.status] ?? "OPD", guardian: p.guardianName ?? "", guardianRelation: p.guardianRelation ?? "",
  guardianPhone: p.guardianPhone ?? "", soberSince: p.soberSince?.slice(0, 10), counsellor: "", doctor: "",
  photoHue: hue(p.id), allergies: p.allergies ?? undefined, medical: p.medicalHistory ?? undefined,
  photoUrl: p.photoUrl ? fileUrl(p.photoUrl) : undefined, aadhaarLast4: p.aadhaarLast4 ?? undefined,
});

// ---------- Patient profile (GET /api/patients/:id) ----------

type Named = { name: string } | null;
export interface ApiPatientDetail extends ApiPatient {
  admissions: { id: string; type: string; admitDate: string; dischargeDate: string | null; bed: { number: string; ward: { name: string } } | null }[];
  assessments: { id: string; type: string; score: number; riskLevel: string; date: string; notes: string | null; assessedBy: Named }[];
  treatmentPlans: { id: string; phase: string; therapyType: string; goals: string; startDate: string; endDate: string | null; progress: number; doctor: Named }[];
  dailyNotes: { id: string; date: string; bpSys: number | null; bpDia: number | null; pulse: number | null; tempF: string | null; sleepHrs: string | null; mood: number | null; craving: number | null; note: string | null; nurse: Named }[];
  prescriptions: { id: string; dose: string; days: number; medicine: { name: string; strength: string | null }; doses: { slot: string }[] }[];
  invoices: { id: string; number: string; createdAt: string; total: string; discount: string; payments: { amount: string }[] }[];
  familyVisits: { id: string; visitor: string; relation: string; visitAt: string; notes: string | null }[];
  sessions: { id: string; type: string; title: string | null; startsAt: string; durationMin: number; status: string; counsellor: Named }[];
  consents: { id: string; title: string; fileUrl: string; signedDate: string }[];
}

/** Everything the profile page shows. */
export interface ProfileData {
  p: Patient;
  assessments: { id: string; type: string; score: number; risk: string; date: string; by: string }[];
  plan?: { phase: string; therapy: string; goals: string[]; start: string; end?: string; progress: number; doctor: string };
  vitals: { id: string; date: string; bp: string; pulse: number | string; temp: number | string; mood: number | string; craving: number | string; sleep: number | string; note: string; by: string }[];
  prescriptions: { id: string; name: string; dose: string; days: number; slots: string[]; given: string[] }[];
  invoices: { id: string; number: string; date: string; total: number; paid: number }[];
  visits: { id: string; date: string; time: string; visitor: string; relation: string; notes: string; status: string }[];
  sessions: { id: string; when: string; title: string; type: string; counsellor: string; duration: number; status: string }[];
  docs: { id: string; title: string; date: string; size?: string; url?: string }[];
}

export const day = (d?: string | null) => (d ? isoDate(new Date(d)) : undefined);
export const time = (d: string) => new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
export const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
// "1-0-1" means morning, afternoon, night
export const slotsFor = (dose: string) => {
  const m = dose.match(/^(\d)-(\d)-(\d)$/);
  if (!m) return ["Morning"];
  return (["Morning", "Afternoon", "Night"] as const).filter((_, i) => m[i + 1] !== "0");
};

export function toProfile(d: ApiPatientDetail): ProfileData {
  const current = d.admissions.find((a) => !a.dischargeDate);
  const lastPlan = d.treatmentPlans[0];
  const p: Patient = {
    ...toPatient(d),
    admitDate: day(current?.admitDate),
    bed: current?.bed?.number,
    doctor: lastPlan?.doctor?.name ?? "",
    counsellor: d.sessions.find((s) => s.counsellor)?.counsellor?.name ?? "",
  };
  return {
    p,
    assessments: d.assessments.map((a) => ({ id: a.id, type: a.type, score: a.score, risk: a.riskLevel, date: day(a.date)!, by: a.assessedBy?.name ?? "" })),
    plan: lastPlan && {
      phase: lastPlan.phase, therapy: lastPlan.therapyType, goals: lastPlan.goals.split("\n").map((g) => g.trim()).filter(Boolean),
      start: day(lastPlan.startDate)!, end: day(lastPlan.endDate), progress: lastPlan.progress, doctor: lastPlan.doctor?.name ?? "",
    },
    vitals: d.dailyNotes.map((v) => ({
      id: v.id, date: day(v.date)!, bp: v.bpSys && v.bpDia ? `${v.bpSys}/${v.bpDia}` : "—", pulse: v.pulse ?? "—", temp: v.tempF ? Number(v.tempF) : "—",
      mood: v.mood ?? "—", craving: v.craving ?? "—", sleep: v.sleepHrs ? Number(v.sleepHrs) : "—", note: v.note ?? "", by: v.nurse?.name ?? "",
    })),
    prescriptions: d.prescriptions.map((r) => ({
      id: r.id, name: [r.medicine.name, r.medicine.strength].filter(Boolean).join(" "), dose: r.dose, days: r.days,
      slots: slotsFor(r.dose), given: r.doses.map((x) => x.slot),
    })),
    invoices: d.invoices.map((i) => ({
      id: i.id, number: i.number, date: day(i.createdAt)!, total: Number(i.total) - Number(i.discount), paid: i.payments.reduce((s, x) => s + Number(x.amount), 0),
    })),
    visits: d.familyVisits.map((v) => ({
      id: v.id, date: day(v.visitAt)!, time: time(v.visitAt), visitor: v.visitor, relation: v.relation, notes: v.notes ?? "",
      status: new Date(v.visitAt) > new Date() ? "Scheduled" : "Completed",
    })),
    sessions: d.sessions.map((s) => ({
      id: s.id, when: `${fmtDate(day(s.startsAt))} ${time(s.startsAt)}`, title: s.title ?? `${title(s.type)} session`, type: title(s.type),
      counsellor: s.counsellor?.name ?? "", duration: s.durationMin, status: title(s.status),
    })),
    docs: d.consents.map((c) => ({ id: c.id, title: c.title, date: day(c.signedDate)!, url: fileUrl(c.fileUrl) })),
  };
}

// ---------- Admissions & beds (GET /api/admissions/beds, GET /api/admissions) ----------

export interface ApiWard {
  id: string; name: string;
  beds: { id: string; number: string; admissions: { id: string; admitDate: string; patient: { id: string; name: string; regNo: string } }[] }[];
}
export interface ApiAdmission {
  id: string; type: string; admitDate: string; dischargeDate: string | null; dischargeNote: string | null;
  patient: ApiPatient; bed: { number: string; ward: { name: string } } | null;
}

/** One bed tile. `admissionId` is needed to discharge. */
export interface BedView {
  id: string; label: string; ward: string; admissionId?: string;
  patient?: { id: string; name: string; regNo: string; admitDate?: string; hue: number };
}
export interface AdmissionRow { id: string; patientId: string; name: string; hue: number; type: string; bed?: string; admitDate: string; dischargeDate?: string; status: PatientStatus }

// Sort beds as A-1, A-2 … A-10 (not A-1, A-10, A-2)
const byNumber = (x: { number: string }, y: { number: string }) => x.number.localeCompare(y.number, undefined, { numeric: true });

export const toBeds = (wards: ApiWard[]): BedView[] =>
  wards.flatMap((w) => [...w.beds].sort(byNumber).map((b) => {
    const a = b.admissions[0];
    return {
      id: b.id, label: b.number, ward: w.name, admissionId: a?.id,
      patient: a && { id: a.patient.id, name: a.patient.name, regNo: a.patient.regNo, admitDate: day(a.admitDate), hue: hue(a.patient.id) },
    };
  }));

export const toAdmissionRows = (list: ApiAdmission[]): AdmissionRow[] =>
  list.map((a) => ({
    id: a.id, patientId: a.patient.id, name: a.patient.name, hue: hue(a.patient.id), type: a.type, bed: a.bed?.number,
    admitDate: day(a.admitDate)!, dischargeDate: day(a.dischargeDate), status: STATUS[a.patient.status] ?? "OPD",
  }));

// ---------- Dashboard and top bar ----------

export interface ApiDashboard { inCenter: number; beds: number; freeBeds: number; sessionsToday: number; followUpsDue: number; admittedToday: number; pendingInvoices?: number; pendingAmount?: number }
export interface ApiAlert { id: string; pulse: number | null; craving: number | null; note: string | null; patient: { id: string; name: string } }
interface PersonRef { id: string; name: string }
export interface ApiFollowUp { id: string; dueDate: string; doneDate: string | null; mode: string; outcome: string | null; relapse: boolean; patient: PersonRef & { phone: string | null; guardianPhone: string | null; soberSince: string | null } }
export interface ApiSession { id: string; type: string; title: string | null; startsAt: string; durationMin: number; status: string; notes?: string | null; counsellorId: string; patient: PersonRef | null; counsellor: PersonRef | null }
export interface ApiFamilyVisit { id: string; visitor: string; relation: string; phone: string | null; visitAt: string; notes: string | null; patient: PersonRef }
export interface ApiPayment { id: string; amount: string; mode: string; reference: string | null; paidAt: string }
export interface ApiInvoice { id: string; number: string; createdAt: string; items: { label: string; qty: number; rate: number }[]; total: string; discount: string; status: string; patient: PersonRef & { regNo: string }; payments: ApiPayment[] }
export interface ApiMedicine { id: string; name: string; form: string; strength: string | null; reorderAt: number; total: number; nextExpiry: string | null; lowStock: boolean; expiringSoon: boolean; stock: { id: string; batchNo: string; quantity: number; expiry: string }[] }
export interface ApiPrescription { id: string; dose: string; days: number; startDate: string; patient: PersonRef; medicine: { name: string; strength: string | null }; doses: { slot: string }[] }
export interface ApiPlan { id: string; phase: string; therapyType: string; goals: string; startDate: string; endDate: string | null; progress: number; patient: PersonRef & { addictionType: string }; doctor: { name: string } | null }
export interface ApiResident { id: string; name: string; regNo: string; dailyNotes: { id: string; bpSys: number | null; bpDia: number | null; pulse: number | null; craving: number | null; note: string | null }[] }
export interface ApiStaff { id: string; name: string; email: string; phone: string | null; role: CenterRole; active: boolean }
export interface ApiMonth { month: string; admissions: number; discharges: number; relapses: number; revenue?: number }

export const medicineName = (m: { name: string; strength: string | null }) => [m.name, m.strength].filter(Boolean).join(" ");
export const invoiceTotal = (i: ApiInvoice) => Number(i.total) - Number(i.discount);
export const invoiceStatus = (i: ApiInvoice) => (invoiceDue(i) <= 0 ? "Paid" : i.payments.length ? "Partial" : "Unpaid");
export const sessionTitle = (s: ApiSession) => s.title || s.patient?.name || `${title(s.type)} session`;
export const sessionType = (s: ApiSession) => title(s.type);
export const invoiceDue = (i: ApiInvoice) => Number(i.total) - Number(i.discount) - i.payments.reduce((sum, p) => sum + Number(p.amount), 0);
export const alertText = (a: ApiAlert) =>
  [a.pulse != null && `pulse ${a.pulse}`, a.craving != null && `craving ${a.craving}/10`].filter(Boolean).join(", ");
