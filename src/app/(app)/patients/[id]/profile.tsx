"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Phone, BedDouble, Upload, FileText, Pencil, Trash2, Plus, Award, Camera } from "lucide-react";
import { Avatar, Badge, Button, ButtonLink, Card, ConfirmDialog, Field, Input, Modal, Progress, Select, StatusBadge, Table, Tabs, Td, Textarea, cn } from "@/components/ui";
import { useToast } from "@/components/toast";
import { daysSince, fmtDate, inr } from "@/lib/mock-data";
import { api, ApiError } from "@/lib/api";
import { prepareFile, uploadPatientFile } from "@/lib/patient-files";
import { can } from "@/lib/permissions";
import { useRole } from "@/lib/role";
import { useApi } from "@/lib/use-api";
import { demoProfile, toProfile, type ApiPatientDetail, type ProfileData } from "@/lib/mappers";

const TABS = ["Overview", "Assessment", "Treatment", "Sessions", "Vitals", "Medicines", "Billing", "Family", "Documents"];
const MILESTONES = [1, 7, 30, 60, 90, 180, 365];

const AUDIT_Q = [
  "How often do you have a drink containing alcohol?",
  "How many drinks do you have on a typical day when drinking?",
  "How often do you have six or more drinks on one occasion?",
  "How often in the last year could you not stop drinking once started?",
  "How often did you fail to do what was expected because of drinking?",
  "How often did you need a first drink in the morning?",
  "How often did you feel guilt or remorse after drinking?",
  "How often could you not remember the night before?",
  "Have you or someone else been injured because of your drinking?",
  "Has a relative, friend or doctor suggested you cut down?",
];
const auditRisk = (s: number) => (s >= 20 ? "Severe" : s >= 16 ? "High" : s >= 8 ? "Moderate" : "Low");

const invoiceStatus = (i: { total: number; paid: number }) => (i.paid >= i.total ? "Paid" : i.paid > 0 ? "Partial" : "Unpaid");

export default function PatientProfile({ id }: { id: string }) {
  // Live: GET /api/patients/:id from the backend. Demo: sample data.
  const { data, loading, error, reload, live } = useApi<ProfileData | undefined>(`/patients/${id}`, demoProfile(id), (raw: ApiPatientDetail) => toProfile(raw));
  if (loading && !data) return <p className="py-10 text-center text-muted">Loading patient…</p>;
  if (!data) return (
    <div className="space-y-4 py-10 text-center">
      <p className={error ? "font-semibold text-red-700" : "text-muted"}>{error || "Patient not found."}</p>
      <Link href="/patients" className="font-semibold text-brand-700">Back to patients</Link>
    </div>
  );
  return <Profile id={id} data={data} live={live} reload={reload} />;
}

function Profile({ id, data, live, reload }: { id: string; data: ProfileData; live: boolean; reload: () => Promise<void> }) {
  const { p, plan, vitals, invoices } = data;
  const toast = useToast();
  const [tab, setTab] = useState("Overview");
  const [showAudit, setShowAudit] = useState(false);
  const [answers, setAnswers] = useState<number[]>(Array(10).fill(0));
  const [confirmDoc, setConfirmDoc] = useState<string | null>(null);
  const [auditNotes, setAuditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [demoDocs, setDemoDocs] = useState(data.docs);
  const docs = live ? data.docs : demoDocs;
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const { user } = useRole();
  const canEdit = can(user.role, "patients", "edit");
  const isAdmin = can(user.role, "patients", "full");
  const sober = daysSince(p.soberSince);
  const auditScore = answers.reduce((a, b) => a + b, 0);

  async function addFile(kind: "PHOTO" | "CONSENT", input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ""; // so the same file can be chosen again after an error
    if (!file) return;
    setFileError("");
    if (!live) {
      if (kind === "PHOTO") return toast("Photos are saved only in the live app");
      setDemoDocs([...demoDocs, { id: String(Date.now()), title: file.name, date: new Date().toISOString().slice(0, 10), size: `${Math.round(file.size / 1024)} KB` }]);
      return toast("Document uploaded");
    }
    setUploading(true);
    try {
      await uploadPatientFile(id, kind, await prepareFile(file, kind), kind === "CONSENT" ? file.name.slice(0, 150) : undefined);
      toast(kind === "PHOTO" ? "Photo saved" : "Document uploaded");
      await reload();
    } catch (e) {
      setFileError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function deleteDoc() {
    const doc = docs.find((d) => d.id === confirmDoc);
    if (!doc) return;
    if (!live) { setDemoDocs(demoDocs.filter((d) => d !== doc)); return toast("Document deleted"); }
    try {
      await api(`/patients/${id}/files/${doc.url!.split("/").pop()}`, { method: "DELETE" });
      toast("Document deleted");
      await reload();
    } catch (e) {
      setFileError((e as Error).message);
    }
  }

  async function showAadhaar() {
    try { setAadhaar((await api<{ aadhaar: string }>(`/patients/${id}/aadhaar`)).aadhaar); }
    catch (e) { toast(e instanceof ApiError && e.status === 404 ? "Only the last 4 digits were saved for this patient" : (e as Error).message); }
  }

  async function saveAudit() {
    if (!live) { setShowAudit(false); toast(`Assessment saved: ${auditScore} (${auditRisk(auditScore)})`); return; }
    setSaving(true);
    try {
      // POST /api/assessments: the backend works out the score and risk level from the answers
      await api("/assessments", { method: "POST", json: { patientId: id, type: "AUDIT", answers, notes: auditNotes || undefined } });
      setShowAudit(false); setAnswers(Array(10).fill(0)); setAuditNotes("");
      toast(`Assessment saved: ${auditScore} (${auditRisk(auditScore)})`);
      await reload();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Could not save the assessment");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link href="/patients" className="inline-flex items-center gap-1 font-semibold text-muted hover:text-ink"><ArrowLeft className="size-5" />Patients</Link>

      <Card>
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex flex-col items-center gap-2">
            <Avatar name={p.name} hue={p.photoHue} size={88} src={p.photoUrl} />
            {canEdit && <label className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-semibold text-brand-700"><Camera className="size-4" />{p.photoUrl ? "Change photo" : "Add photo"}<input type="file" accept="image/*" disabled={uploading} className="sr-only" onChange={(e) => addFile("PHOTO", e.target)} /></label>}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3"><h1 className="text-[28px] font-bold leading-tight">{p.name}</h1><StatusBadge status={p.status} /></div>
            <p className="mt-1 text-muted">{[p.regNo, p.age ? `${p.gender}, ${p.age} years` : p.gender, p.address].filter(Boolean).join(" · ")}</p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              <span><span className="text-muted">Substance: </span><b>{p.addiction}</b> ({p.years} yrs)</span>
              {p.bed && <span className="inline-flex items-center gap-1"><BedDouble className="size-5 text-muted" /><b>Bed {p.bed}</b> · Day {daysSince(p.admitDate) + 1}</span>}
              {p.counsellor && <span><span className="text-muted">Counsellor: </span><b>{p.counsellor}</b></span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.guardianPhone && <ButtonLink href={`tel:${p.guardianPhone.replace(/\s/g, "")}`} variant="secondary"><Phone className="size-5" />Call family</ButtonLink>}
            <Button variant="secondary" onClick={() => toast("Edit form opens here")}><Pencil className="size-5" />Edit</Button>
          </div>
        </div>
        {fileError && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 font-semibold text-red-700">{fileError}</p>}
        {/* Sobriety timeline */}
        <div className="mt-6 rounded-2xl bg-brand-50 p-5 dark:bg-brand-900">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-lg"><span className="text-4xl font-bold text-brand-700 dark:text-brand-200">{sober}</span> days sober</p>
            <p className="text-muted">since {fmtDate(p.soberSince)}</p>
          </div>
          <div className="relative mt-5">
            <div className="absolute left-0 right-0 top-3 h-1.5 rounded-full bg-white dark:bg-brand-800" />
            <div className="absolute left-0 top-3 h-1.5 rounded-full bg-brand-500" style={{ width: `${(MILESTONES.filter((m) => sober >= m).length - 1) / (MILESTONES.length - 1) * 100}%` }} />
            <div className="relative flex justify-between">
              {MILESTONES.map((m) => (
                <div key={m} className="flex flex-col items-center gap-1">
                  <span className={cn("flex size-7 items-center justify-center rounded-full border-2", sober >= m ? "border-brand-500 bg-brand-500 text-white" : "border-brand-200 bg-white dark:bg-brand-800")}>{sober >= m && <Award className="size-4" />}</span>
                  <span className="text-sm font-semibold">{m < 365 ? `${m}d` : "1 yr"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Tabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === "Overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Personal details">
            <dl className="grid grid-cols-[140px_1fr] gap-y-2">
              <dt className="text-muted">Mobile</dt><dd>{p.phone || "—"}</dd>
              <dt className="text-muted">Aadhaar</dt><dd>{aadhaar ? aadhaar.replace(/(\d{4})(?=\d)/g, "$1 ") : p.aadhaarLast4 ? `XXXX XXXX ${p.aadhaarLast4}` : "—"}{live && isAdmin && p.aadhaarLast4 && <button onClick={() => (aadhaar ? setAadhaar("") : showAadhaar())} className="ml-3 font-semibold text-brand-700">{aadhaar ? "Hide" : "Show"}</button>}</dd>
              <dt className="text-muted">Address</dt><dd>{p.address || "—"}</dd>
              <dt className="text-muted">Doctor</dt><dd>{p.doctor || "—"}</dd>
              <dt className="text-muted">Admitted</dt><dd>{fmtDate(p.admitDate)}</dd>
              <dt className="text-muted">Allergies</dt><dd>{p.allergies ?? "None recorded"}</dd>
              <dt className="text-muted">Medical</dt><dd>{p.medical ?? "No major illness"}</dd>
            </dl>
          </Card>
          <Card title="Guardian">
            <dl className="grid grid-cols-[140px_1fr] gap-y-2">
              <dt className="text-muted">Name</dt><dd>{p.guardian}</dd>
              <dt className="text-muted">Relation</dt><dd>{p.guardianRelation}</dd>
              <dt className="text-muted">Mobile</dt><dd>{p.guardianPhone}</dd>
            </dl>
          </Card>
          {plan && <Card title="Current plan"><p className="font-semibold">{plan.phase} · {plan.therapy}</p><div className="my-3"><Progress value={plan.progress} /></div><ul className="list-disc space-y-1 pl-5">{plan.goals.map((g) => <li key={g}>{g}</li>)}</ul></Card>}
          <Card title="Latest vitals">
            {vitals[0] ? <div className="grid grid-cols-3 gap-3 text-center">
              {[["BP", vitals[0].bp], ["Pulse", vitals[0].pulse], ["Temp °F", vitals[0].temp], ["Mood", `${vitals[0].mood}/5`], ["Craving", `${vitals[0].craving}/10`], ["Sleep", `${vitals[0].sleep} h`]].map(([l, val]) => (
                <div key={l as string} className="rounded-xl bg-soft p-3"><div className="text-sm text-muted">{l}</div><div className="text-xl font-bold">{val}</div></div>
              ))}
            </div> : <p className="text-muted">No vitals recorded yet.</p>}
          </Card>
        </div>
      )}

      {tab === "Assessment" && (
        <Card title="Assessments" action={<Button onClick={() => setShowAudit(true)}><Plus className="size-5" />New AUDIT</Button>}>
          <Table head={["Date", "Tool", "Score", "Risk", "By"]}>
            {data.assessments.map((a) => (
              <tr key={a.id}><Td>{fmtDate(a.date)}</Td><Td className="font-semibold">{a.type}</Td><Td>{a.score}</Td><Td><StatusBadge status={a.risk} /></Td><Td className="text-muted">{a.by}</Td></tr>
            ))}
          </Table>
          {!data.assessments.length && <p className="mt-3 text-muted">No assessments yet. Tap New AUDIT to add the first one.</p>}
          <p className="mt-3 text-sm text-muted">Tools: AUDIT (alcohol), DAST-10 (drugs), FTND (nicotine), CIWA-Ar (alcohol withdrawal), COWS (opioid withdrawal).</p>
        </Card>
      )}

      {tab === "Treatment" && (plan ? (
        <Card title={`${plan.phase} plan`} action={<ButtonLink href="/treatment" variant="secondary">All plans</ButtonLink>}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div><p className="text-muted">Therapy</p><p className="font-semibold">{plan.therapy}</p></div>
            <div><p className="text-muted">Period</p><p className="font-semibold">{fmtDate(plan.start)} to {fmtDate(plan.end)}</p></div>
            <div><p className="text-muted">Doctor</p><p className="font-semibold">{plan.doctor}</p></div>
          </div>
          <div className="my-5"><div className="mb-1 flex justify-between"><span className="font-semibold">Progress</span><span>{plan.progress}%</span></div><Progress value={plan.progress} /></div>
          <p className="mb-2 font-semibold">Goals</p>
          <ul className="space-y-2">{plan.goals.map((g, i) => <li key={g} className="flex items-center gap-3 rounded-xl bg-soft p-3"><input type="checkbox" defaultChecked={i === 0 && plan.progress > 25} className="size-5 accent-brand-600" />{g}</li>)}</ul>
        </Card>
      ) : <Card><p className="text-muted">No treatment plan yet.</p></Card>)}

      {tab === "Sessions" && (
        <Card title="Counselling sessions" action={<ButtonLink href="/counselling" variant="secondary">Calendar</ButtonLink>}>
          <ul className="divide-y divide-line">
            {data.sessions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="w-40 font-semibold">{s.when}</span>
                <span className="flex-1">{s.title}<span className="block text-sm text-muted">{s.type} · {s.counsellor} · {s.duration} min</span></span>
                <StatusBadge status={s.status} />
              </li>
            ))}
            {!data.sessions.length && <li className="py-3 text-muted">No sessions recorded.</li>}
          </ul>
        </Card>
      )}

      {tab === "Vitals" && (
        <Card title="Daily notes and vitals" action={<ButtonLink href="/daily-care"><Plus className="size-5" />Add today</ButtonLink>}>
          {vitals.length ? <Table head={["Date", "BP", "Pulse", "Temp", "Mood", "Craving", "Sleep", "Note", "By"]}>
            {vitals.map((v) => (
              <tr key={v.id}><Td className="whitespace-nowrap">{fmtDate(v.date)}</Td><Td>{v.bp}</Td><Td className={Number(v.pulse) > 95 ? "font-bold text-red-600" : ""}>{v.pulse}</Td><Td>{v.temp}</Td><Td>{v.mood}/5</Td>
                <Td><span className={Number(v.craving) >= 7 ? "font-bold text-red-600" : Number(v.craving) >= 4 ? "text-amber-700" : ""}>{v.craving}/10</span></Td><Td>{v.sleep} h</Td><Td className="min-w-48">{v.note || "—"}</Td><Td className="text-muted">{v.by}</Td></tr>
            ))}
          </Table> : <p className="text-muted">No vitals recorded yet.</p>}
        </Card>
      )}

      {tab === "Medicines" && (
        <Card title="Prescriptions" action={<ButtonLink href="/medicines" variant="secondary">Medicine round</ButtonLink>}>
          {data.prescriptions.length ? <Table head={["Medicine", "Dose", "Days", "Today"]}>
            {data.prescriptions.map((r) => (
              <tr key={r.id}><Td className="font-semibold">{r.name}</Td><Td>{r.dose}</Td><Td>{r.days}</Td>
                <Td><div className="flex flex-wrap gap-1">{r.slots.map((s) => <Badge key={s} tone={r.given.includes(s) ? "green" : "grey"}>{s}{r.given.includes(s) ? " ✓" : ""}</Badge>)}</div></Td></tr>
            ))}
          </Table> : <p className="text-muted">No active prescriptions.</p>}
        </Card>
      )}

      {tab === "Billing" && (
        <Card title="Invoices" action={<ButtonLink href="/billing">Take payment</ButtonLink>}>
          {invoices.length ? <Table head={["Invoice", "Date", "Total", "Paid", "Balance", "Status", ""]}>
            {invoices.map((i) => (
              <tr key={i.id}><Td className="font-semibold">{i.number}</Td><Td>{fmtDate(i.date)}</Td><Td>{inr(i.total)}</Td><Td>{inr(i.paid)}</Td><Td className="font-semibold">{inr(i.total - i.paid)}</Td><Td><StatusBadge status={invoiceStatus(i)} /></Td>
                <Td><Link className="font-semibold text-brand-700" href={`/billing/${i.id}`}>Receipt</Link></Td></tr>
            ))}
          </Table> : <p className="text-muted">No invoices yet.</p>}
        </Card>
      )}

      {tab === "Family" && (
        <Card title="Family visits" action={<ButtonLink href="/family"><Plus className="size-5" />Book visit</ButtonLink>}>
          <ul className="divide-y divide-line">
            {data.visits.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 py-3"><span className="w-36 font-semibold">{fmtDate(v.date)} {v.time}</span><span className="flex-1">{v.visitor} ({v.relation}){v.notes && <span className="block text-sm text-muted">{v.notes}</span>}</span><StatusBadge status={v.status} /></li>
            ))}
            {!data.visits.length && <li className="py-3 text-muted">No visits recorded.</li>}
          </ul>
        </Card>
      )}

      {tab === "Documents" && (
        <Card title="Documents" action={canEdit && <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-600 px-4 font-semibold text-white"><Upload className="size-5" />{uploading ? "Uploading…" : "Upload"}<input type="file" accept="image/*,application/pdf" disabled={uploading} className="sr-only" onChange={(e) => addFile("CONSENT", e.target)} /></label>}>
          <ul className="divide-y divide-line">
            {docs.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3"><FileText className="size-6 text-brand-600" /><span className="flex-1">{d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="block font-semibold text-brand-700">{d.title}</a> : <span className="block font-semibold">{d.title}</span>}<span className="text-sm text-muted">{fmtDate(d.date)}{d.size && ` · ${d.size}`}</span></span>
                {(!live || isAdmin) && <button aria-label={`Delete ${d.title}`} onClick={() => setConfirmDoc(d.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="size-5" /></button>}</li>
            ))}
            {!docs.length && <li className="py-3 text-muted">No documents uploaded. Add the signed consent form here.</li>}
          </ul>
        </Card>
      )}

      <ConfirmDialog open={!!confirmDoc} onClose={() => setConfirmDoc(null)} title="Delete document?" message="This file will be removed from the patient's record."
        onConfirm={deleteDoc} />

      <Modal open={showAudit} onClose={() => setShowAudit(false)} title="AUDIT assessment" wide
        footer={<><span className="mr-auto self-center text-lg">Score <b>{auditScore}</b> · <StatusBadge status={auditRisk(auditScore)} /></span><Button variant="secondary" onClick={() => setShowAudit(false)}>Cancel</Button><Button onClick={saveAudit} disabled={saving}>{saving ? "Saving…" : "Save"}</Button></>}>
        <ol className="space-y-4">
          {AUDIT_Q.map((q, i) => (
            <li key={q}>
              <p className="mb-2 font-semibold">{i + 1}. {q}</p>
              <div className="flex flex-wrap gap-2">
                {(i >= 8 ? [0, 2, 4] : [0, 1, 2, 3, 4]).map((s) => (
                  <button key={s} onClick={() => setAnswers(answers.map((a, j) => (j === i ? s : a)))}
                    className={cn("min-h-11 min-w-11 rounded-xl border px-3 font-semibold", answers[i] === s ? "border-brand-600 bg-brand-600 text-white" : "border-line")}>{s}</button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <Field label="Notes" className="mt-4"><Textarea value={auditNotes} onChange={(e) => setAuditNotes(e.target.value)} /></Field>
      </Modal>
    </div>
  );
}
