"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Upload, Camera } from "lucide-react";
import { Button, Card, Field, Input, PageHeader, Select, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { LIVE, api, ApiError } from "@/lib/api";

const STEPS = ["Personal", "Guardian", "Addiction history", "Medical", "Consent"];
type Form = Record<string, string>;
const KEY = "vm-new-patient-draft";

export default function NewPatientPage() {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>({});
  const [savedAt, setSavedAt] = useState<string>("");
  const [errors, setErrors] = useState<string[]>([]);
  const [apiError, setApiError] = useState("");

  useEffect(() => { try { const d = localStorage.getItem(KEY); if (d) setF(JSON.parse(d)); } catch {} }, []);
  useEffect(() => {
    if (!Object.keys(f).length) return;
    const id = setTimeout(() => { localStorage.setItem(KEY, JSON.stringify(f)); setSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })); }, 600);
    return () => clearTimeout(id);
  }, [f]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const v = (k: string) => f[k] ?? "";
  const required: Record<number, string[]> = { 0: ["name", "gender", "phone"], 1: ["guardianName", "guardianPhone"], 2: ["addiction"], 4: ["consent"] };

  async function next() {
    const missing = (required[step] ?? []).filter((k) => !f[k]);
    setErrors(missing);
    if (missing.length) return;
    if (step < STEPS.length - 1) return setStep(step + 1);
    if (!LIVE) { localStorage.removeItem(KEY); toast("Patient registered: VMK-2026-115"); return router.push("/patients"); }
    // Live: POST /api/patients
    try {
      const p = await api<{ id: string; regNo: string }>("/patients", { method: "POST", json: {
        name: f.name, gender: (f.gender || "Male").toUpperCase(), phone: f.phone, dob: f.dob || undefined, address: f.address || undefined,
        aadhaarLast4: f.aadhaar || undefined, addictionType: f.addiction, addictionYears: f.years ? Number(f.years) : undefined,
        substances: f.other || undefined, medicalHistory: [f.illness, f.meds && `Medicines: ${f.meds}`].filter(Boolean).join(". ") || undefined,
        allergies: f.allergies || undefined, guardianName: f.guardianName, guardianRelation: f.guardianRelation || undefined, guardianPhone: f.guardianPhone,
      } });
      localStorage.removeItem(KEY); toast(`Patient registered: ${p.regNo}`); router.push("/patients");
    } catch (e) {
      setApiError(e instanceof ApiError && e.fields ? Object.entries(e.fields).map(([k, v]) => `${k}: ${v.join(", ")}`).join(" · ") : (e as Error).message);
    }
  }
  const err = (k: string) => errors.includes(k) ? "border-red-500" : "";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="New patient" subtitle="Fill step by step. Your progress is saved automatically." />
      <ol className="mb-6 grid grid-cols-5 gap-2">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button onClick={() => i < step && setStep(i)} className="w-full text-left" disabled={i > step}>
              <div className={cn("h-2 rounded-full", i <= step ? "bg-brand-500" : "bg-line")} />
              <span className={cn("mt-2 hidden text-sm font-semibold sm:block", i === step ? "text-ink" : "text-muted")}>{i < step && <Check className="inline size-4 text-brand-600" />} {s}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mb-3 text-muted sm:hidden">Step {step + 1} of {STEPS.length}: <b className="text-ink">{STEPS[step]}</b></p>

      <Card>
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              <div className="flex size-24 items-center justify-center rounded-2xl bg-soft text-muted"><Camera className="size-8" /></div>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-soft"><Upload className="size-5" />Add photo<input type="file" accept="image/*" capture="user" className="sr-only" /></label>
            </div>
            <Field label="Full name" required className="sm:col-span-2"><Input className={err("name")} value={v("name")} onChange={set("name")} placeholder="e.g. Ramesh Dattatray Patil" /></Field>
            <Field label="Date of birth"><Input type="date" value={v("dob")} onChange={set("dob")} /></Field>
            <Field label="Gender" required><Select className={err("gender")} value={v("gender")} onChange={set("gender")} options={[{ value: "", label: "Select" }, "Male", "Female", "Other"]} /></Field>
            <Field label="Mobile number" required><Input className={err("phone")} inputMode="tel" value={v("phone")} onChange={set("phone")} placeholder="10-digit mobile" /></Field>
            <Field label="Aadhaar (last 4 digits)"><Input inputMode="numeric" maxLength={4} value={v("aadhaar")} onChange={set("aadhaar")} /></Field>
            <Field label="Address" className="sm:col-span-2"><Textarea value={v("address")} onChange={set("address")} /></Field>
            <Field label="Occupation"><Input value={v("occupation")} onChange={set("occupation")} /></Field>
            <Field label="Marital status"><Select value={v("marital")} onChange={set("marital")} options={["", "Single", "Married", "Separated", "Widowed"]} /></Field>
          </div>
        )}
        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Guardian name" required><Input className={err("guardianName")} value={v("guardianName")} onChange={set("guardianName")} /></Field>
            <Field label="Relation"><Select value={v("guardianRelation")} onChange={set("guardianRelation")} options={["", "Wife", "Husband", "Father", "Mother", "Son", "Daughter", "Brother", "Sister", "Other"]} /></Field>
            <Field label="Guardian mobile" required><Input className={err("guardianPhone")} inputMode="tel" value={v("guardianPhone")} onChange={set("guardianPhone")} /></Field>
            <Field label="Alternate mobile"><Input inputMode="tel" value={v("guardianPhone2")} onChange={set("guardianPhone2")} /></Field>
            <Field label="Guardian address (if different)" className="sm:col-span-2"><Textarea value={v("guardianAddress")} onChange={set("guardianAddress")} /></Field>
            <Field label="Referred by"><Select value={v("referred")} onChange={set("referred")} options={["", "Family", "Doctor / Hospital", "Former resident", "NGO / AA group", "Police / Court", "Self"]} /></Field>
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Main substance" required><Select className={err("addiction")} value={v("addiction")} onChange={set("addiction")} options={["", "Alcohol", "Cannabis (Ganja)", "Tobacco / Gutkha", "Heroin (Brown sugar)", "Mephedrone (MD)", "Prescription sedatives", "Inhalants (Whitener)", "Gambling / Mobile", "Other"]} /></Field>
            <Field label="Other substances"><Input value={v("other")} onChange={set("other")} placeholder="e.g. Tobacco" /></Field>
            <Field label="Years of use"><Input type="number" min={0} value={v("years")} onChange={set("years")} /></Field>
            <Field label="Daily quantity"><Input value={v("qty")} onChange={set("qty")} placeholder="e.g. 1 quarter (180 ml)" /></Field>
            <Field label="Last use"><Input type="date" value={v("lastUse")} onChange={set("lastUse")} /></Field>
            <Field label="Previous treatment attempts"><Select value={v("prev")} onChange={set("prev")} options={["None", "1", "2", "3 or more"]} /></Field>
            <Field label="Admission type"><Select value={v("type")} onChange={set("type")} options={["IPD (Residential)", "OPD"]} /></Field>
            <Field label="Expected stay"><Select value={v("stay")} onChange={set("stay")} options={["30 days", "60 days", "90 days", "6 months"]} /></Field>
            <Field label="Notes from family" className="sm:col-span-2"><Textarea value={v("history")} onChange={set("history")} placeholder="Triggers, behaviour at home, legal or work problems" /></Field>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Known illnesses" className="sm:col-span-2"><Textarea value={v("illness")} onChange={set("illness")} placeholder="Diabetes, BP, liver, seizures, mental health history" /></Field>
            <Field label="Allergies"><Input value={v("allergies")} onChange={set("allergies")} placeholder="None" /></Field>
            <Field label="Current medicines"><Input value={v("meds")} onChange={set("meds")} /></Field>
            <Field label="BP"><Input value={v("bp")} onChange={set("bp")} placeholder="120/80" /></Field>
            <Field label="Pulse"><Input type="number" value={v("pulse")} onChange={set("pulse")} /></Field>
            <Field label="Weight (kg)"><Input type="number" value={v("weight")} onChange={set("weight")} /></Field>
            <Field label="Withdrawal signs now?"><Select value={v("withdrawal")} onChange={set("withdrawal")} options={["None", "Mild", "Moderate", "Severe: inform doctor"]} /></Field>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-xl bg-soft p-4 leading-relaxed">
              <p className="font-semibold">Consent for admission and treatment</p>
              <p className="mt-2 text-muted">I agree that the patient is admitted voluntarily (or with my consent as guardian) for de-addiction treatment, including medical detox, counselling and rehabilitation. Patient information will be kept private as per the Mental Healthcare Act, 2017.</p>
            </div>
            <Field label="Upload signed consent form (photo or PDF)">
              <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-muted hover:bg-soft"><Upload />Tap to upload<input type="file" accept="image/*,application/pdf" className="sr-only" /></label>
            </Field>
            <label className={cn("flex items-start gap-3 rounded-xl border p-4", errors.includes("consent") ? "border-red-500" : "border-line")}>
              <input type="checkbox" className="mt-1 size-5 accent-brand-600" checked={f.consent === "yes"} onChange={(e) => setF({ ...f, consent: e.target.checked ? "yes" : "" })} />
              <span>Guardian has read the consent form and signed it.</span>
            </label>
            <div className="rounded-xl border border-line p-4">
              <p className="font-semibold">Summary</p>
              <p className="text-muted">{f.name || "—"} · {f.gender || "—"} · {f.phone || "—"}</p>
              <p className="text-muted">Guardian: {f.guardianName || "—"} ({f.guardianRelation || "—"}) · {f.guardianPhone || "—"}</p>
              <p className="text-muted">Substance: {f.addiction || "—"} · {f.type || "IPD (Residential)"}</p>
            </div>
          </div>
        )}
        {errors.length > 0 && <p className="mt-4 font-semibold text-red-600">Please fill the fields marked in red.</p>}
        {apiError && <p className="mt-4 rounded-xl bg-red-50 p-3 font-semibold text-red-700">{apiError}</p>}
      </Card>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}><ChevronLeft className="size-5" />Back</Button>
        <span className="text-sm text-muted">{savedAt && `Saved ${savedAt}`}</span>
        <Button onClick={next}>{step === STEPS.length - 1 ? <>Register patient <Check className="size-5" /></> : <>Next <ChevronRight className="size-5" /></>}</Button>
      </div>
    </div>
  );
}
