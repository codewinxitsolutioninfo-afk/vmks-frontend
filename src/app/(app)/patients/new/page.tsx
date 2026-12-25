"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Upload, Camera } from "lucide-react";
import { Button, ButtonLink, Card, Field, Input, PageHeader, Select, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { LIVE, api, ApiError } from "@/lib/api";
import { prepareFile, uploadPatientFile } from "@/lib/patient-files";
import { isoDate } from "@/lib/mock-data";

const STEPS = ["Personal", "Guardian", "Addiction history", "Medical", "Consent"];
type Form = Record<string, string>;
const KEY = "vm-new-patient-draft";

const digits = (s = "") => s.replace(/\D/g, "");
const showAadhaar = (s: string) => digits(s).slice(0, 12).replace(/(\d{4})(?=\d)/g, "$1 ");
const badMobile = (s?: string) => (/^[6-9]\d{9}$/.test((s ?? "").replace(/\s/g, "")) ? "" : "Enter a 10-digit mobile number");

/** What is wrong with the filled-in values of a step: field name → message. Empty fields are handled by `required`. */
function check(step: number, f: Form): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0) {
    if (f.phone) e.phone = badMobile(f.phone);
    if (f.aadhaar && digits(f.aadhaar).length !== 12) e.aadhaar = "Aadhaar number must be 12 digits. You can also leave it empty.";
    if (f.dob && (f.dob.length !== 10 || f.dob < "1900-01-01" || f.dob > isoDate(new Date()))) e.dob = "Check the date of birth";
  }
  if (step === 1 && f.guardianPhone) e.guardianPhone = badMobile(f.guardianPhone);
  if (step === 2 && f.years && !(Number(f.years) >= 0 && Number(f.years) <= 100 && Number.isInteger(Number(f.years)))) e.years = "Enter whole years, for example 5";
  return Object.fromEntries(Object.entries(e).filter(([, m]) => m));
}

export default function NewPatientPage() {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>({});
  const [savedAt, setSavedAt] = useState<string>("");
  const [errors, setErrors] = useState<string[]>([]);
  const [apiError, setApiError] = useState("");
  const [invalid, setInvalid] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ id: string; regNo: string; failed: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  // Files can't be kept in the saved draft, so they are chosen again after a page refresh
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [consentFile, setConsentFile] = useState<{ blob: Blob; name: string } | null>(null);
  const [fileError, setFileError] = useState<{ PHOTO?: string; CONSENT?: string }>({});

  useEffect(() => { try { const d = localStorage.getItem(KEY); if (d) setF(JSON.parse(d)); } catch {} }, []);
  useEffect(() => {
    if (!Object.keys(f).length) return;
    const id = setTimeout(() => { const { aadhaar: _private, ...draft } = f; /* never leave an Aadhaar number on a shared computer */ localStorage.setItem(KEY, JSON.stringify(draft)); setSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })); }, 600);
    return () => clearTimeout(id);
  }, [f]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const v = (k: string) => f[k] ?? "";
  const required: Record<number, string[]> = { 0: ["name", "gender", "phone"], 1: ["guardianName", "guardianPhone"], 2: ["addiction"], 4: ["consent"] };

  async function pick(kind: "PHOTO" | "CONSENT", input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ""; // so the same file can be chosen again
    if (!file) return;
    try {
      const blob = await prepareFile(file, kind);
      if (kind === "PHOTO") setPhoto({ blob, url: URL.createObjectURL(blob) });
      else setConsentFile({ blob, name: file.name });
      setFileError((x) => ({ ...x, [kind]: undefined }));
    } catch (e) {
      setFileError((x) => ({ ...x, [kind]: (e as Error).message }));
    }
  }

  async function next() {
    if (busy) return;
    const missing = (required[step] ?? []).filter((k) => !f[k]);
    setErrors(missing);
    const wrong = check(step, f);
    setInvalid(wrong);
    if (missing.length || Object.keys(wrong).length) return;
    if (step < STEPS.length - 1) return setStep(step + 1);
    if (!LIVE) { localStorage.removeItem(KEY); toast("Patient registered: VMK-2026-115"); return router.push("/patients"); }
    // An old saved draft can hold a value from before these checks: go back to the step that needs fixing
    const badStep = STEPS.findIndex((_, i) => Object.keys(check(i, f)).length > 0);
    if (badStep >= 0) { setInvalid(check(badStep, f)); return setStep(badStep); }
    // Live: POST /api/patients
    setBusy(true); setApiError("");
    try {
      const p = await api<{ id: string; regNo: string; aadhaarSaved?: boolean }>("/patients", { method: "POST", json: {
        name: f.name, gender: (f.gender || "Male").toUpperCase(), phone: f.phone, dob: f.dob || undefined, address: f.address || undefined,
        aadhaar: digits(f.aadhaar) || undefined, aadhaarLast4: digits(f.aadhaar).slice(-4) || undefined, addictionType: f.addiction, addictionYears: f.years ? Number(f.years) : undefined,
        substances: f.other || undefined, medicalHistory: [f.illness, f.meds && `Medicines: ${f.meds}`].filter(Boolean).join(". ") || undefined,
        allergies: f.allergies || undefined, guardianName: f.guardianName, guardianRelation: f.guardianRelation || undefined, guardianPhone: f.guardianPhone,
      } });
      // The patient is saved now. A failed upload must not look like a failed registration, or staff would register twice.
      localStorage.removeItem(KEY);
      const failed: string[] = [];
      if (f.aadhaar && !p.aadhaarSaved) failed.push("full Aadhaar number");
      if (photo) await uploadPatientFile(p.id, "PHOTO", photo.blob).catch(() => failed.push("photo"));
      if (consentFile) await uploadPatientFile(p.id, "CONSENT", consentFile.blob).catch(() => failed.push("consent form"));
      if (failed.length) return setDone({ id: p.id, regNo: p.regNo, failed });
      toast(`Patient registered: ${p.regNo}`); router.push("/patients");
    } catch (e) {
      setApiError(e instanceof ApiError && e.fields ? Object.values(e.fields).map((v) => v[0]).join(" · ") : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const err = (k: string) => errors.includes(k) || invalid[k] ? "border-red-500" : "";

  if (done) return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`Patient registered: ${done.regNo}`} />
      <Card>
        <p className="font-semibold">The patient is saved, but this could not be saved: {done.failed.join(", ")}.</p>
        <p className="mt-2 text-muted">Please don&apos;t register the patient again. You can add the photo and consent form from the patient&apos;s page.</p>
        <div className="mt-4"><ButtonLink href={`/patients/${done.id}`}>Open patient</ButtonLink></div>
      </Card>
    </div>
  );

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
              {/* eslint-disable-next-line @next/next/no-img-element -- preview of a file on this device */}
              {photo ? <img src={photo.url} alt="Patient photo" className="size-24 rounded-2xl object-cover" /> : <div className="flex size-24 items-center justify-center rounded-2xl bg-soft text-muted"><Camera className="size-8" /></div>}
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:bg-soft"><Upload className="size-5" />{photo ? "Change photo" : "Add photo (optional)"}<input type="file" accept="image/*" className="sr-only" onChange={(e) => pick("PHOTO", e.target)} /></label>
              {photo && <button onClick={() => setPhoto(null)} className="min-h-11 font-semibold text-red-600">Remove</button>}
              {fileError.PHOTO && <p role="alert" className="font-semibold text-red-600">{fileError.PHOTO}</p>}
            </div>
            <Field label="Full name" required className="sm:col-span-2"><Input className={err("name")} value={v("name")} onChange={set("name")} placeholder="e.g. Ramesh Dattatray Patil" /></Field>
            <Field label="Date of birth"><Input type="date" className={err("dob")} min="1900-01-01" max={isoDate(new Date())} value={v("dob")} onChange={set("dob")} /></Field>
            <Field label="Gender" required><Select className={err("gender")} value={v("gender")} onChange={set("gender")} options={[{ value: "", label: "Select" }, "Male", "Female", "Other"]} /></Field>
            <Field label="Mobile number" required><Input className={err("phone")} inputMode="tel" value={v("phone")} onChange={set("phone")} placeholder="10-digit mobile" /></Field>
            <Field label="Aadhaar number (optional)" hint="12 digits"><Input className={err("aadhaar")} inputMode="numeric" autoComplete="off" value={v("aadhaar")} onChange={(e) => setF({ ...f, aadhaar: showAadhaar(e.target.value) })} placeholder="1234 5678 9012" /></Field>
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
            <Field label="Years of use"><Input type="number" className={err("years")} min={0} max={100} value={v("years")} onChange={set("years")} /></Field>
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
            <Field label="Upload signed consent form (photo or PDF, optional)">
              <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-muted hover:bg-soft">{consentFile ? <><Check className="text-brand-600" /><span className="px-3 text-center font-semibold break-all text-ink">{consentFile.name}</span>Tap to change</> : <><Upload />Tap to upload</>}<input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => pick("CONSENT", e.target)} /></label>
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
        {step === 4 && consentFile && <button onClick={() => setConsentFile(null)} className="mt-3 min-h-11 font-semibold text-red-600">Remove consent form</button>}
        {step === 4 && fileError.CONSENT && <p role="alert" className="mt-4 font-semibold text-red-600">{fileError.CONSENT}</p>}
        {Object.values(invalid).map((m) => <p key={m} role="alert" className="mt-4 font-semibold text-red-600">{m}</p>)}
        {errors.length > 0 && <p className="mt-4 font-semibold text-red-600">Please fill the fields marked in red.</p>}
        {apiError && <p className="mt-4 rounded-xl bg-red-50 p-3 font-semibold text-red-700">{apiError}</p>}
      </Card>

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => { setInvalid({}); setErrors([]); setStep(Math.max(0, step - 1)); }} disabled={step === 0 || busy}><ChevronLeft className="size-5" />Back</Button>
        <span className="text-sm text-muted">{savedAt && `Saved ${savedAt}`}</span>
        <Button onClick={next} disabled={busy}>{busy ? "Saving…" : step === STEPS.length - 1 ? <>Register patient <Check className="size-5" /></> : <>Next <ChevronRight className="size-5" /></>}</Button>
      </div>
    </div>
  );
}
