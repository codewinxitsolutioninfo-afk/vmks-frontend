"use client";
import { useMemo, useState } from "react";
import { Building2, IndianRupee, Plus, Users, CheckCircle2 } from "lucide-react";
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Progress, Select, StatCard, Table, Td } from "@/components/ui";
import { useToast } from "@/components/toast";
import { useApi } from "@/lib/use-api";
import { ApiError, LIVE, api } from "@/lib/api";
import { PLANS, type PlanKey } from "@/lib/permissions";

type Centre = {
  id: string; name: string; code: string; city: string | null; plan: PlanKey; active: boolean; paidUntil: string | null;
  maxBeds: number; maxStaff: number; patients: number; staff: number; beds: number; occupiedBeds: number;
};
type Stats = { centers: number; active: number; patients: number; users: number; monthlyRevenue: number };

const DEMO_CENTRES: Centre[] = [
  { id: "1", name: "Vyasan Mukti Kendra", code: "VMK", city: "Pune", plan: "STANDARD", active: true, paidUntil: "2027-03-31", maxBeds: 80, maxStaff: 25, patients: 214, staff: 9, beds: 32, occupiedBeds: 26 },
  { id: "2", name: "Navjeevan Kendra", code: "NK", city: "Nashik", plan: "BASIC", active: true, paidUntil: "2027-01-15", maxBeds: 30, maxStaff: 8, patients: 61, staff: 4, beds: 15, occupiedBeds: 11 },
  { id: "3", name: "Asha Sankalp Kendra", code: "ASK", city: "Nagpur", plan: "TRIAL", active: true, paidUntil: "2026-12-25", maxBeds: 40, maxStaff: 10, patients: 7, staff: 2, beds: 10, occupiedBeds: 3 },
  { id: "4", name: "Parivartan Kendra", code: "PK", city: "Kolhapur", plan: "PREMIUM", active: false, paidUntil: "2026-11-30", maxBeds: 300, maxStaff: 100, patients: 402, staff: 31, beds: 120, occupiedBeds: 0 },
];
const DEMO_STATS: Stats = { centers: 4, active: 3, patients: 684, users: 46, monthlyRevenue: 5998 };
const PLAN_OPTIONS = (Object.keys(PLANS) as PlanKey[]).map((k) => ({ value: k, label: `${PLANS[k].label} · ₹${PLANS[k].pricePerMonth}/month` }));
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Platform owner (Super Admin) page: every client centre, its plan, usage and status. No patient data is shown here. */
export default function CentresPage() {
  const toast = useToast();
  const stats = useApi<Stats>("/platform/stats", DEMO_STATS);
  const list = useApi<Centre[]>("/platform/centers", DEMO_CENTRES);
  const [local, setLocal] = useState<Centre[] | null>(null);
  const centres = local ?? list.data;
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Centre | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});

  const shown = useMemo(() => centres.filter((c) => `${c.name} ${c.code} ${c.city}`.toLowerCase().includes(q.toLowerCase())), [centres, q]);
  const daysLeft = (d: string | null) => (d ? Math.ceil((new Date(d).getTime() - Date.now()) / 864e5) : null);

  async function patch(c: Centre, body: Partial<Pick<Centre, "plan" | "active" | "paidUntil">>) {
    if (!LIVE) { setLocal(centres.map((x) => (x.id === c.id ? { ...x, ...body, ...(body.plan ? { maxBeds: PLANS[body.plan].maxBeds, maxStaff: PLANS[body.plan].maxStaff } : {}) } : x))); return; }
    await api(`/platform/centers/${c.id}`, { method: "PATCH", json: body });
    setLocal(null); await list.reload(); await stats.reload();
  }

  async function addCentre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setFields({});
    try {
      if (LIVE) { await api("/platform/centers", { method: "POST", json: d }); setLocal(null); await list.reload(); await stats.reload(); }
      else setLocal([{ id: String(Date.now()), name: d.name, code: d.name.split(/\s+/).map((w) => w[0]).join("").toUpperCase(), city: d.city, plan: d.plan as PlanKey, active: true, paidUntil: null, maxBeds: PLANS[d.plan as PlanKey].maxBeds, maxStaff: PLANS[d.plan as PlanKey].maxStaff, patients: 0, staff: 1, beds: 0, occupiedBeds: 0 }, ...centres]);
      setAdding(false); toast("Centre created. Share the Admin login with them.");
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFields(err.fields);
      else toast(err instanceof Error ? err.message : "Could not create centre");
    }
  }

  async function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      await patch(editing, { plan: d.plan as PlanKey, paidUntil: d.paidUntil || null });
      setEditing(null); toast("Plan updated");
    } catch (err) { toast(err instanceof Error ? err.message : "Could not update"); }
  }

  const err = (k: string) => fields[k]?.[0] && <span className="mt-1 block text-sm font-semibold text-red-700">{fields[k][0]}</span>;
  const s = stats.data;

  return (
    <div className="space-y-6">
      <PageHeader title="Centres" subtitle="All client centres using your software" actions={<Button onClick={() => setAdding(true)}><Plus className="size-5" /> Add centre</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Centres" value={s.centers} icon={<Building2 />} note={`${s.active} active`} />
        <StatCard label="Monthly revenue" value={inr(s.monthlyRevenue)} icon={<IndianRupee />} tone="amber" note="From paid plans" />
        <StatCard label="Patients (all centres)" value={s.patients} icon={<Users />} tone="blue" />
        <StatCard label="Staff logins" value={s.users} icon={<CheckCircle2 />} />
      </div>
      <Card title={<span className="whitespace-nowrap">Client centres</span>} action={<Input placeholder="Search name, code or city" value={q} onChange={(e) => setQ(e.target.value)} className="w-full sm:w-72" />}>
        <Table head={["Centre", "Plan", "Renews", "Beds used", "Staff", "Patients", "Status", ""]}>
          {shown.map((c) => {
            const left = daysLeft(c.paidUntil);
            return (
              <tr key={c.id} className="border-t border-line">
                <Td><span className="block font-semibold">{c.name}</span><span className="text-sm text-muted">{c.code} · {c.city ?? "—"}</span></Td>
                <Td><Badge tone={c.plan === "TRIAL" ? "amber" : c.plan === "PREMIUM" ? "blue" : "teal"}>{PLANS[c.plan].label}</Badge></Td>
                <Td>{left === null ? "—" : <span className={left <= 7 ? "font-semibold text-red-700" : ""}>{left > 0 ? `${left} days` : "Expired"}</span>}</Td>
                <Td className="min-w-36"><span className="text-sm">{c.occupiedBeds} / {c.beds} (max {c.maxBeds})</span><Progress value={c.beds ? Math.round((c.occupiedBeds / c.beds) * 100) : 0} /></Td>
                <Td>{c.staff} / {c.maxStaff}</Td>
                <Td>{c.patients}</Td>
                <Td><Badge tone={c.active ? "green" : "grey"}>{c.active ? "Active" : "Paused"}</Badge></Td>
                <Td className="whitespace-nowrap text-right">
                  <Button variant="secondary" onClick={() => setEditing(c)}>Plan</Button>{" "}
                  <Button variant={c.active ? "ghost" : "secondary"} onClick={() => patch(c, { active: !c.active }).then(() => toast(c.active ? "Centre paused" : "Centre resumed"))}>{c.active ? "Pause" : "Resume"}</Button>
                </Td>
              </tr>
            );
          })}
        </Table>
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add a centre" wide
        footer={<><Button variant="secondary" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" form="add-centre">Create centre</Button></>}>
        <form id="add-centre" onSubmit={addCentre} className="grid gap-4 sm:grid-cols-2">
          <Field label="Centre name" required className="sm:col-span-2"><Input name="name" />{err("name")}</Field>
          <Field label="City"><Input name="city" /></Field>
          <Field label="Plan" required><Select name="plan" defaultValue="TRIAL" options={PLAN_OPTIONS} /></Field>
          <Field label="Admin name" required><Input name="adminName" />{err("adminName")}</Field>
          <Field label="Admin email" required><Input name="adminEmail" type="email" />{err("adminEmail")}</Field>
          <Field label="Admin mobile"><Input name="adminPhone" /></Field>
          <Field label="First password" required hint="They should change it after the first login"><Input name="adminPassword" type="password" />{err("adminPassword")}</Field>
        </form>
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Plan for ${editing?.name ?? ""}`}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" form="edit-plan">Save</Button></>}>
        {editing && (
          <form id="edit-plan" onSubmit={saveEdit} className="space-y-4">
            <Field label="Plan"><Select name="plan" defaultValue={editing.plan} options={PLAN_OPTIONS} /></Field>
            <Field label="Paid until" hint="After this date the centre's staff cannot sign in until you extend it"><Input name="paidUntil" type="date" defaultValue={editing.paidUntil?.slice(0, 10) ?? ""} /></Field>
          </form>
        )}
      </Modal>
    </div>
  );
}
