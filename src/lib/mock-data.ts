// Demo data so every page works before the database is connected.
// Replace with Prisma queries (see src/lib/db.ts) when going live.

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

export const STAFF = [
  { id: "s1", name: "Dr. Sunil Patil", role: "Admin", phone: "98220 11223", email: "sunil@vyasanmukti.in", shift: "Day", active: true },
  { id: "s2", name: "Dr. Meera Kulkarni", role: "Doctor", phone: "98220 44556", email: "meera@vyasanmukti.in", shift: "Day", active: true },
  { id: "s3", name: "Snehal Deshmukh", role: "Counsellor", phone: "97300 12121", email: "snehal@vyasanmukti.in", shift: "Day", active: true },
  { id: "s4", name: "Rahul Jadhav", role: "Counsellor", phone: "97300 34343", email: "rahul@vyasanmukti.in", shift: "Day", active: true },
  { id: "s5", name: "Priya Shinde", role: "Counsellor", phone: "97300 56565", email: "priya@vyasanmukti.in", shift: "Evening", active: true },
  { id: "s6", name: "Sister Asha More", role: "Nurse", phone: "96650 78787", email: "asha@vyasanmukti.in", shift: "Day", active: true },
  { id: "s7", name: "Ganesh Pawar", role: "Nurse", phone: "96650 90909", email: "ganesh@vyasanmukti.in", shift: "Night", active: true },
  { id: "s8", name: "Kavita Joshi", role: "Accountant / Partner", phone: "95520 13131", email: "kavita@vyasanmukti.in", shift: "Day", active: true },
  { id: "s9", name: "Vijay Gaikwad", role: "Nurse", phone: "95520 24242", email: "vijay@vyasanmukti.in", shift: "Night", active: false },
];

export const COUNSELLOR_COLORS: Record<string, string> = {
  "Snehal Deshmukh": "bg-teal-100 border-teal-400 text-teal-900",
  "Rahul Jadhav": "bg-sky-100 border-sky-400 text-sky-900",
  "Priya Shinde": "bg-violet-100 border-violet-400 text-violet-900",
};

const P = (p: Omit<Patient, "photoHue">, i: number): Patient => ({ ...p, photoHue: (i * 47) % 360 });

export const PATIENTS: Patient[] = ([
  { id: "p1", regNo: "VMK-2026-101", name: "Rajesh Bhosale", age: 38, gender: "Male", phone: "98765 43210", address: "Kothrud, Pune", addiction: "Alcohol", years: 12, status: "Admitted", guardian: "Sunita Bhosale", guardianRelation: "Wife", guardianPhone: "98765 00001", admitDate: daysAgo(24), soberSince: daysAgo(24), bed: "A-3", counsellor: "Snehal Deshmukh", doctor: "Dr. Sunil Patil", allergies: "None", medical: "Mild fatty liver, BP under control" },
  { id: "p2", regNo: "VMK-2026-102", name: "Amol Sawant", age: 26, gender: "Male", phone: "98220 55667", address: "Hadapsar, Pune", addiction: "Cannabis (Ganja)", years: 6, status: "Admitted", guardian: "Vasant Sawant", guardianRelation: "Father", guardianPhone: "98220 00002", admitDate: daysAgo(10), soberSince: daysAgo(10), bed: "A-5", counsellor: "Rahul Jadhav", doctor: "Dr. Meera Kulkarni" },
  { id: "p3", regNo: "VMK-2026-103", name: "Santosh Kale", age: 45, gender: "Male", phone: "97654 32100", address: "Chakan, Pune", addiction: "Alcohol", years: 20, status: "Admitted", guardian: "Mangesh Kale", guardianRelation: "Brother", guardianPhone: "97654 00003", admitDate: daysAgo(3), soberSince: daysAgo(3), bed: "D-1", counsellor: "Snehal Deshmukh", doctor: "Dr. Sunil Patil", medical: "Withdrawal tremors, on detox protocol" },
  { id: "p4", regNo: "VMK-2026-104", name: "Nikhil Gaikwad", age: 22, gender: "Male", phone: "90110 22334", address: "Pimpri, Pune", addiction: "Mephedrone (MD)", years: 2, status: "Admitted", guardian: "Lata Gaikwad", guardianRelation: "Mother", guardianPhone: "90110 00004", admitDate: daysAgo(41), soberSince: daysAgo(41), bed: "B-2", counsellor: "Priya Shinde", doctor: "Dr. Meera Kulkarni" },
  { id: "p5", regNo: "VMK-2026-105", name: "Sanjay Mane", age: 52, gender: "Male", phone: "94220 77889", address: "Satara", addiction: "Tobacco & Alcohol", years: 30, status: "Admitted", guardian: "Rohit Mane", guardianRelation: "Son", guardianPhone: "94220 00005", admitDate: daysAgo(17), soberSince: daysAgo(17), bed: "A-8", counsellor: "Rahul Jadhav", doctor: "Dr. Sunil Patil", medical: "Type 2 diabetes" },
  { id: "p6", regNo: "VMK-2026-106", name: "Pooja Thorat", age: 29, gender: "Female", phone: "88880 11223", address: "Wakad, Pune", addiction: "Prescription sedatives", years: 4, status: "Admitted", guardian: "Kiran Thorat", guardianRelation: "Husband", guardianPhone: "88880 00006", admitDate: daysAgo(15), soberSince: daysAgo(15), bed: "W-2", counsellor: "Priya Shinde", doctor: "Dr. Meera Kulkarni" },
  { id: "p7", regNo: "VMK-2026-107", name: "Vikas Shinde", age: 34, gender: "Male", phone: "77440 99887", address: "Baramati", addiction: "Alcohol", years: 9, status: "OPD", guardian: "Anita Shinde", guardianRelation: "Wife", guardianPhone: "77440 00007", soberSince: daysAgo(68), counsellor: "Snehal Deshmukh", doctor: "Dr. Sunil Patil" },
  { id: "p8", regNo: "VMK-2026-108", name: "Ganesh Waghmare", age: 41, gender: "Male", phone: "99700 66554", address: "Shirur", addiction: "Gutkha / Tobacco", years: 18, status: "OPD", guardian: "Shobha Waghmare", guardianRelation: "Wife", guardianPhone: "99700 00008", soberSince: daysAgo(33), counsellor: "Rahul Jadhav", doctor: "Dr. Meera Kulkarni" },
  { id: "p9", regNo: "VMK-2026-109", name: "Prakash Jagtap", age: 48, gender: "Male", phone: "98500 12345", address: "Daund", addiction: "Alcohol", years: 22, status: "Relapsed", guardian: "Meena Jagtap", guardianRelation: "Wife", guardianPhone: "98500 00009", soberSince: daysAgo(4), counsellor: "Snehal Deshmukh", doctor: "Dr. Sunil Patil" },
  { id: "p10", regNo: "VMK-2026-110", name: "Akash Pawar", age: 24, gender: "Male", phone: "93250 67890", address: "Nigdi, Pune", addiction: "Cannabis (Ganja)", years: 5, status: "Follow-up", guardian: "Sudhir Pawar", guardianRelation: "Father", guardianPhone: "93250 00010", soberSince: daysAgo(150), counsellor: "Rahul Jadhav", doctor: "Dr. Meera Kulkarni" },
  { id: "p11", regNo: "VMK-2026-111", name: "Mahesh Chavan", age: 36, gender: "Male", phone: "91580 24680", address: "Lonavala", addiction: "Alcohol", years: 11, status: "Discharged", guardian: "Rekha Chavan", guardianRelation: "Mother", guardianPhone: "91580 00011", soberSince: daysAgo(96), counsellor: "Priya Shinde", doctor: "Dr. Sunil Patil" },
  { id: "p12", regNo: "VMK-2026-112", name: "Sachin Kadam", age: 31, gender: "Male", phone: "90960 13579", address: "Bhosari, Pune", addiction: "Heroin (Brown sugar)", years: 3, status: "Admitted", guardian: "Usha Kadam", guardianRelation: "Mother", guardianPhone: "90960 00012", admitDate: daysAgo(1), soberSince: daysAgo(1), bed: "D-2", counsellor: "Rahul Jadhav", doctor: "Dr. Meera Kulkarni", medical: "Opioid withdrawal, monitoring COWS score" },
  { id: "p13", regNo: "VMK-2026-113", name: "Sunita Gore", age: 44, gender: "Female", phone: "87670 11122", address: "Kharadi, Pune", addiction: "Alcohol", years: 7, status: "Follow-up", guardian: "Ajay Gore", guardianRelation: "Son", guardianPhone: "87670 00013", soberSince: daysAgo(210), counsellor: "Priya Shinde", doctor: "Dr. Meera Kulkarni" },
  { id: "p14", regNo: "VMK-2026-114", name: "Dattatray Nikam", age: 57, gender: "Male", phone: "94030 33445", address: "Junnar", addiction: "Alcohol", years: 28, status: "Admitted", guardian: "Swati Nikam", guardianRelation: "Daughter", guardianPhone: "94030 00014", admitDate: daysAgo(0), soberSince: daysAgo(0), bed: "B-6", counsellor: "Snehal Deshmukh", doctor: "Dr. Sunil Patil" },
] as Omit<Patient, "photoHue">[]).map(P);

export const getPatient = (id: string) => PATIENTS.find((p) => p.id === id);
export const patientByName = (name: string) => PATIENTS.find((p) => p.name === name);

export interface Bed { id: string; ward: string; number: string; patientId?: string }
const wardBeds = (prefix: string, ward: string, n: number): Bed[] =>
  Array.from({ length: n }, (_, i) => {
    const id = `${prefix}-${i + 1}`;
    return { id, ward, number: String(i + 1), patientId: PATIENTS.find((p) => p.bed === id && p.status === "Admitted")?.id };
  });
export const BEDS: Bed[] = [
  ...wardBeds("A", "Men's Ward A", 12),
  ...wardBeds("B", "Men's Ward B", 10),
  ...wardBeds("W", "Women's Ward", 6),
  ...wardBeds("D", "Detox Unit", 4),
];
// a few extra occupied beds from earlier patients (not in list) to look realistic
["A-1", "A-2", "A-6", "A-7", "A-10", "B-1", "B-4", "B-5", "B-8", "W-1", "W-4"].forEach((id) => {
  const b = BEDS.find((x) => x.id === id); if (b && !b.patientId) b.patientId = "other";
});

export interface Session {
  id: string; day: number; /* 0=Mon */ start: string; duration: number; counsellor: string;
  type: "Individual" | "Group" | "Family"; title: string; patientId?: string; status: "Scheduled" | "Completed" | "Missed";
}
export const SESSIONS: Session[] = [
  { id: "c1", day: 0, start: "09:30", duration: 60, counsellor: "Snehal Deshmukh", type: "Group", title: "Morning group: Triggers & coping", status: "Completed" },
  { id: "c2", day: 0, start: "11:00", duration: 45, counsellor: "Snehal Deshmukh", type: "Individual", title: "Rajesh Bhosale", patientId: "p1", status: "Completed" },
  { id: "c3", day: 0, start: "12:00", duration: 45, counsellor: "Rahul Jadhav", type: "Individual", title: "Amol Sawant", patientId: "p2", status: "Completed" },
  { id: "c4", day: 1, start: "10:00", duration: 45, counsellor: "Priya Shinde", type: "Individual", title: "Pooja Thorat", patientId: "p6", status: "Completed" },
  { id: "c5", day: 1, start: "15:00", duration: 60, counsellor: "Rahul Jadhav", type: "Family", title: "Sawant family meeting", patientId: "p2", status: "Missed" },
  { id: "c6", day: 2, start: "09:30", duration: 60, counsellor: "Priya Shinde", type: "Group", title: "Relapse prevention (CBT)", status: "Scheduled" },
  { id: "c7", day: 2, start: "11:00", duration: 45, counsellor: "Snehal Deshmukh", type: "Individual", title: "Santosh Kale", patientId: "p3", status: "Scheduled" },
  { id: "c8", day: 2, start: "12:00", duration: 45, counsellor: "Rahul Jadhav", type: "Individual", title: "Sanjay Mane", patientId: "p5", status: "Scheduled" },
  { id: "c9", day: 2, start: "16:00", duration: 60, counsellor: "Snehal Deshmukh", type: "Family", title: "Bhosale family meeting", patientId: "p1", status: "Scheduled" },
  { id: "c10", day: 3, start: "10:00", duration: 45, counsellor: "Priya Shinde", type: "Individual", title: "Nikhil Gaikwad", patientId: "p4", status: "Scheduled" },
  { id: "c11", day: 3, start: "14:00", duration: 45, counsellor: "Rahul Jadhav", type: "Individual", title: "Sachin Kadam", patientId: "p12", status: "Scheduled" },
  { id: "c12", day: 4, start: "09:30", duration: 60, counsellor: "Rahul Jadhav", type: "Group", title: "Yoga & mindfulness", status: "Scheduled" },
  { id: "c13", day: 4, start: "11:30", duration: 45, counsellor: "Snehal Deshmukh", type: "Individual", title: "Dattatray Nikam", patientId: "p14", status: "Scheduled" },
  { id: "c14", day: 5, start: "10:00", duration: 90, counsellor: "Priya Shinde", type: "Group", title: "Family day: open session", status: "Scheduled" },
];

export const ASSESSMENTS = [
  { id: "a1", patientId: "p1", type: "AUDIT", score: 27, risk: "Severe", date: daysAgo(24), by: "Dr. Sunil Patil" },
  { id: "a2", patientId: "p1", type: "AUDIT", score: 14, risk: "Moderate", date: daysAgo(3), by: "Snehal Deshmukh" },
  { id: "a3", patientId: "p2", type: "DAST-10", score: 7, risk: "High", date: daysAgo(10), by: "Dr. Meera Kulkarni" },
  { id: "a4", patientId: "p3", type: "CIWA-Ar", score: 18, risk: "Moderate", date: daysAgo(2), by: "Dr. Sunil Patil" },
  { id: "a5", patientId: "p12", type: "COWS", score: 14, risk: "Moderate", date: daysAgo(0), by: "Dr. Meera Kulkarni" },
];

export const TREATMENT_PLANS = [
  { id: "t1", patientId: "p1", phase: "Rehabilitation", therapy: "CBT + 12-step", goals: ["Stay sober 90 days", "Rebuild trust with family", "Return to work part-time"], start: daysAgo(24), end: daysFromNow(66), progress: 30, doctor: "Dr. Sunil Patil" },
  { id: "t2", patientId: "p2", phase: "Rehabilitation", therapy: "MET + Occupational therapy", goals: ["Daily routine without cannabis", "Finish ITI course"], start: daysAgo(10), end: daysFromNow(50), progress: 15, doctor: "Dr. Meera Kulkarni" },
  { id: "t3", patientId: "p3", phase: "Detox", therapy: "Medical detox", goals: ["Safe withdrawal", "Stabilise sleep and appetite"], start: daysAgo(3), end: daysFromNow(7), progress: 40, doctor: "Dr. Sunil Patil" },
  { id: "t4", patientId: "p4", phase: "Rehabilitation", therapy: "CBT + Yoga", goals: ["Manage cravings", "Avoid old peer group", "Family therapy x4"], start: daysAgo(41), end: daysFromNow(19), progress: 70, doctor: "Dr. Meera Kulkarni" },
  { id: "t5", patientId: "p5", phase: "Rehabilitation", therapy: "12-step + Diabetes care", goals: ["Quit tobacco", "Sugar under control"], start: daysAgo(17), end: daysFromNow(43), progress: 35, doctor: "Dr. Sunil Patil" },
  { id: "t6", patientId: "p6", phase: "Rehabilitation", therapy: "CBT + Tapering", goals: ["Taper sedatives safely", "Sleep without medicine"], start: daysAgo(15), end: daysFromNow(45), progress: 30, doctor: "Dr. Meera Kulkarni" },
  { id: "t7", patientId: "p7", phase: "Aftercare", therapy: "Weekly OPD counselling", goals: ["Attend AA meetings", "Monthly check-in"], start: daysAgo(68), end: daysFromNow(120), progress: 55, doctor: "Dr. Sunil Patil" },
  { id: "t8", patientId: "p12", phase: "Detox", therapy: "Opioid detox (Buprenorphine)", goals: ["Manage withdrawal", "Start counselling day 5"], start: daysAgo(1), end: daysFromNow(10), progress: 10, doctor: "Dr. Meera Kulkarni" },
  { id: "t9", patientId: "p14", phase: "Detox", therapy: "Medical detox", goals: ["Safe withdrawal", "Nutrition"], start: daysAgo(0), end: daysFromNow(10), progress: 5, doctor: "Dr. Sunil Patil" },
];

export const VITALS = [
  { patientId: "p1", date: daysAgo(0), bp: "128/84", pulse: 78, temp: 98.4, mood: 4, craving: 3, sleep: 7, by: "Sister Asha More", note: "Attended yoga, eating well." },
  { patientId: "p1", date: daysAgo(1), bp: "130/86", pulse: 80, temp: 98.6, mood: 3, craving: 4, sleep: 6, by: "Sister Asha More", note: "Missed family call, felt low in evening." },
  { patientId: "p1", date: daysAgo(2), bp: "132/88", pulse: 82, temp: 98.5, mood: 3, craving: 5, sleep: 6, by: "Ganesh Pawar", note: "" },
  { patientId: "p2", date: daysAgo(0), bp: "118/76", pulse: 72, temp: 98.2, mood: 3, craving: 6, sleep: 5, by: "Sister Asha More", note: "Restless at night." },
  { patientId: "p3", date: daysAgo(0), bp: "146/94", pulse: 98, temp: 99.1, mood: 2, craving: 8, sleep: 4, by: "Sister Asha More", note: "Tremors, sweating. Doctor informed." },
  { patientId: "p4", date: daysAgo(0), bp: "120/78", pulse: 70, temp: 98.3, mood: 4, craving: 2, sleep: 8, by: "Sister Asha More", note: "" },
  { patientId: "p5", date: daysAgo(0), bp: "136/88", pulse: 76, temp: 98.4, mood: 4, craving: 3, sleep: 7, by: "Sister Asha More", note: "Fasting sugar 142." },
  { patientId: "p6", date: daysAgo(0), bp: "112/72", pulse: 74, temp: 98.2, mood: 3, craving: 4, sleep: 6, by: "Sister Asha More", note: "" },
  { patientId: "p12", date: daysAgo(0), bp: "138/90", pulse: 104, temp: 99.4, mood: 2, craving: 9, sleep: 3, by: "Sister Asha More", note: "COWS 14, body ache. Doctor informed." },
];

export const MEDICINES = [
  { id: "m1", name: "Chlordiazepoxide", strength: "25 mg", form: "Tablet", stock: 180, reorderAt: 100, expiry: daysFromNow(240), batch: "CDZ2405" },
  { id: "m2", name: "Thiamine", strength: "100 mg", form: "Tablet", stock: 420, reorderAt: 150, expiry: daysFromNow(400), batch: "THM2411" },
  { id: "m3", name: "Naltrexone", strength: "50 mg", form: "Tablet", stock: 36, reorderAt: 60, expiry: daysFromNow(180), batch: "NTX2402" },
  { id: "m4", name: "Buprenorphine", strength: "2 mg", form: "Sublingual tab", stock: 48, reorderAt: 40, expiry: daysFromNow(150), batch: "BUP2408" },
  { id: "m5", name: "Multivitamin B-complex", strength: "", form: "Tablet", stock: 650, reorderAt: 200, expiry: daysFromNow(500), batch: "MVB2412" },
  { id: "m6", name: "Lorazepam", strength: "2 mg", form: "Tablet", stock: 22, reorderAt: 30, expiry: daysFromNow(35), batch: "LRZ2312" },
  { id: "m7", name: "Nicotine gum", strength: "2 mg", form: "Gum", stock: 90, reorderAt: 50, expiry: daysFromNow(300), batch: "NCG2409" },
  { id: "m8", name: "Ondansetron", strength: "4 mg", form: "Tablet", stock: 140, reorderAt: 50, expiry: daysFromNow(20), batch: "OND2310" },
];

export const PRESCRIPTIONS = [
  { id: "rx1", patientId: "p3", medicineId: "m1", dose: "1-1-1", days: 7, slots: ["Morning", "Afternoon", "Night"], given: ["Morning"] },
  { id: "rx2", patientId: "p3", medicineId: "m2", dose: "1-0-0", days: 30, slots: ["Morning"], given: ["Morning"] },
  { id: "rx3", patientId: "p1", medicineId: "m3", dose: "1-0-0", days: 90, slots: ["Morning"], given: ["Morning"] },
  { id: "rx4", patientId: "p1", medicineId: "m5", dose: "0-1-0", days: 30, slots: ["Afternoon"], given: [] },
  { id: "rx5", patientId: "p12", medicineId: "m4", dose: "1-0-1", days: 10, slots: ["Morning", "Night"], given: ["Morning"] },
  { id: "rx6", patientId: "p12", medicineId: "m8", dose: "SOS", days: 5, slots: ["Afternoon"], given: [] },
  { id: "rx7", patientId: "p5", medicineId: "m7", dose: "As needed (max 8)", days: 30, slots: ["Morning", "Afternoon"], given: ["Morning"] },
  { id: "rx8", patientId: "p14", medicineId: "m1", dose: "1-1-1", days: 7, slots: ["Morning", "Afternoon", "Night"], given: [] },
  { id: "rx9", patientId: "p14", medicineId: "m2", dose: "1-0-0", days: 30, slots: ["Morning"], given: [] },
];

export interface Invoice { id: string; number: string; patientId: string; date: string; items: { label: string; qty: number; rate: number }[]; paid: number; mode?: string }
export const INVOICES: Invoice[] = [
  { id: "i1", number: "INV-0451", patientId: "p1", date: daysAgo(24), items: [{ label: "Admission & registration", qty: 1, rate: 2000 }, { label: "Residential stay (per month)", qty: 1, rate: 18000 }, { label: "Medicines", qty: 1, rate: 1500 }], paid: 21500, mode: "UPI" },
  { id: "i2", number: "INV-0462", patientId: "p2", date: daysAgo(10), items: [{ label: "Admission & registration", qty: 1, rate: 2000 }, { label: "Residential stay (per month)", qty: 1, rate: 18000 }], paid: 10000, mode: "Cash" },
  { id: "i3", number: "INV-0470", patientId: "p3", date: daysAgo(3), items: [{ label: "Admission & registration", qty: 1, rate: 2000 }, { label: "Detox unit (per day)", qty: 7, rate: 1200 }, { label: "Lab tests", qty: 1, rate: 1800 }], paid: 0 },
  { id: "i4", number: "INV-0455", patientId: "p4", date: daysAgo(11), items: [{ label: "Residential stay (per month)", qty: 1, rate: 18000 }], paid: 18000, mode: "Bank" },
  { id: "i5", number: "INV-0458", patientId: "p5", date: daysAgo(17), items: [{ label: "Admission & registration", qty: 1, rate: 2000 }, { label: "Residential stay (per month)", qty: 1, rate: 18000 }], paid: 15000, mode: "UPI" },
  { id: "i6", number: "INV-0466", patientId: "p7", date: daysAgo(6), items: [{ label: "OPD counselling session", qty: 4, rate: 500 }], paid: 2000, mode: "UPI" },
  { id: "i7", number: "INV-0473", patientId: "p12", date: daysAgo(1), items: [{ label: "Admission & registration", qty: 1, rate: 2000 }, { label: "Detox unit (per day)", qty: 10, rate: 1200 }], paid: 5000, mode: "Cash" },
  { id: "i8", number: "INV-0474", patientId: "p14", date: daysAgo(0), items: [{ label: "Admission & registration", qty: 1, rate: 2000 }, { label: "Detox unit (per day)", qty: 10, rate: 1200 }], paid: 0 },
];
export const invoiceTotal = (i: Invoice) => i.items.reduce((s, x) => s + x.qty * x.rate, 0);
export const invoiceStatus = (i: Invoice) => (i.paid >= invoiceTotal(i) ? "Paid" : i.paid > 0 ? "Partial" : "Unpaid");

export const FOLLOW_UPS = [
  { id: "f1", patientId: "p7", due: daysAgo(0), mode: "Call", done: false, relapse: false, outcome: "" },
  { id: "f2", patientId: "p10", due: daysAgo(0), mode: "Visit", done: false, relapse: false, outcome: "" },
  { id: "f3", patientId: "p13", due: daysAgo(2), mode: "Call", done: false, relapse: false, outcome: "" },
  { id: "f4", patientId: "p11", due: daysFromNow(3), mode: "Call", done: false, relapse: false, outcome: "" },
  { id: "f5", patientId: "p8", due: daysFromNow(5), mode: "Visit", done: false, relapse: false, outcome: "" },
  { id: "f6", patientId: "p9", due: daysAgo(5), mode: "Call", done: true, relapse: true, outcome: "Drank at a wedding. Re-admission advised, family agreed to visit." },
  { id: "f7", patientId: "p10", due: daysAgo(30), mode: "Visit", done: true, relapse: false, outcome: "Doing well, working at a garage." },
  { id: "f8", patientId: "p13", due: daysAgo(32), mode: "Call", done: true, relapse: false, outcome: "Sober, attending AA weekly." },
];

export const FAMILY_VISITS = [
  { id: "v1", patientId: "p1", visitor: "Sunita Bhosale", relation: "Wife", phone: "98765 00001", date: daysAgo(0), time: "11:00", status: "Scheduled", notes: "" },
  { id: "v2", patientId: "p4", visitor: "Lata Gaikwad", relation: "Mother", phone: "90110 00004", date: daysAgo(0), time: "16:00", status: "Scheduled", notes: "" },
  { id: "v3", patientId: "p5", visitor: "Rohit Mane", relation: "Son", phone: "94220 00005", date: daysAgo(3), time: "12:00", status: "Completed", notes: "Brought clothes. Positive meeting." },
  { id: "v4", patientId: "p2", visitor: "Vasant Sawant", relation: "Father", phone: "98220 00002", date: daysAgo(6), time: "15:00", status: "Completed", notes: "Discussed ITI course plan." },
  { id: "v5", patientId: "p6", visitor: "Kiran Thorat", relation: "Husband", phone: "88880 00006", date: daysFromNow(2), time: "11:30", status: "Scheduled", notes: "" },
];

export const DOCUMENTS = [
  { id: "d1", patientId: "p1", title: "Admission consent form", date: daysAgo(24), size: "412 KB" },
  { id: "d2", patientId: "p1", title: "Guardian ID proof", date: daysAgo(24), size: "1.1 MB" },
  { id: "d3", patientId: "p1", title: "Liver function test report", date: daysAgo(20), size: "680 KB" },
];

export const MONTHLY = [
  { m: "Jul", admissions: 14, discharges: 11, relapses: 2, revenue: 312000 },
  { m: "Aug", admissions: 17, discharges: 13, relapses: 3, revenue: 356000 },
  { m: "Sep", admissions: 12, discharges: 15, relapses: 1, revenue: 298000 },
  { m: "Oct", admissions: 19, discharges: 14, relapses: 2, revenue: 402000 },
  { m: "Nov", admissions: 16, discharges: 17, relapses: 3, revenue: 381000 },
  { m: "Dec", admissions: 9, discharges: 6, relapses: 1, revenue: 214000 },
];

export const ADDICTION_MIX = [
  { label: "Alcohol", value: 52 },
  { label: "Cannabis", value: 14 },
  { label: "Tobacco / Gutkha", value: 12 },
  { label: "Opioids", value: 9 },
  { label: "Mephedrone / Stimulants", value: 7 },
  { label: "Sedatives", value: 6 },
];
