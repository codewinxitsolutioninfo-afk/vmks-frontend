"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { UserPlus, Search } from "lucide-react";
import { Avatar, ButtonLink, Input, PageHeader, Select, StatusBadge, Table, Td, cn } from "@/components/ui";
import { PATIENTS as DEMO, daysSince } from "@/lib/mock-data";
import { useApi } from "@/lib/use-api";
import { toPatient, type ApiPatient } from "@/lib/mappers";

const STATUSES = ["All", "Admitted", "OPD", "Follow-up", "Relapsed", "Discharged"];

export default function PatientsPage() {
  // Live: GET /api/patients from the backend. Demo: sample data.
  const { data: PATIENTS, loading, error } = useApi("/patients?pageSize=200", DEMO, (raw: { items: ApiPatient[] }) => raw.items.map(toPatient));
  const TYPES = ["All types", ...Array.from(new Set(PATIENTS.map((p) => p.addiction)))];
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [type, setType] = useState("All types");
  const list = useMemo(() => PATIENTS.filter((p) =>
    (status === "All" || p.status === status) && (type === "All types" || p.addiction === type) &&
    (!q || `${p.name} ${p.regNo} ${p.phone}`.toLowerCase().includes(q.toLowerCase()))), [q, status, type, PATIENTS]);

  return (
    <div>
      <PageHeader title="Patients" subtitle={`${PATIENTS.length} registered · ${PATIENTS.filter((p) => p.status === "Admitted").length} residents in center`}
        actions={<ButtonLink href="/patients/new"><UserPlus className="size-5" />New Patient</ButtonLink>} />

      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn("min-h-10 rounded-full border px-4 font-semibold",
            status === s ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-card text-muted hover:text-ink")}>
            {s} <span className="opacity-70">{s === "All" ? PATIENTS.length : PATIENTS.filter((p) => p.status === s).length}</span>
          </button>
        ))}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_240px]">
        <div className="relative"><Search className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" /><Input className="pl-11" placeholder="Name, reg no or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select options={TYPES} value={type} onChange={(e) => setType(e.target.value)} aria-label="Addiction type" />
      </div>

      {/* Table on tablet/desktop */}
      <div className="hidden md:block">
        <Table head={["Patient", "Reg no", "Addiction", "Counsellor", "Days sober", "Status"]}>
          {list.map((p) => (
            <tr key={p.id} className="hover:bg-soft">
              <Td><Link href={`/patients/${p.id}`} className="flex items-center gap-3"><Avatar name={p.name} hue={p.photoHue} src={p.photoUrl} /><span><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{p.gender}, {p.age} · {p.phone}</span></span></Link></Td>
              <Td className="whitespace-nowrap text-muted">{p.regNo}</Td>
              <Td>{p.addiction}</Td>
              <Td className="text-muted">{p.counsellor}</Td>
              <Td className="font-semibold">{daysSince(p.soberSince)}</Td>
              <Td><StatusBadge status={p.status} /></Td>
            </tr>
          ))}
        </Table>
      </div>
      {/* Cards on phone */}
      <div className="space-y-3 md:hidden">
        {list.map((p) => (
          <Link key={p.id} href={`/patients/${p.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
            <Avatar name={p.name} hue={p.photoHue} src={p.photoUrl} size={48} />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{p.name}</span><span className="block text-sm text-muted">{p.regNo} · {p.addiction}</span></span>
            <StatusBadge status={p.status} />
          </Link>
        ))}
      </div>
      {loading && <p className="mt-6 text-center text-muted">Loading patients…</p>}
      {error && <p className="mt-6 rounded-xl bg-red-50 p-3 text-center font-semibold text-red-700">{error}</p>}
      {!loading && list.length === 0 && <p className="mt-6 text-center text-muted">No patients match these filters.</p>}
    </div>
  );
}
