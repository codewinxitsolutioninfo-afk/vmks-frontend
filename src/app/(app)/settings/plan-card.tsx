"use client";
import { Badge, Card, Progress } from "@/components/ui";
import { useApi } from "@/lib/use-api";

type PlanInfo = {
  plan: string; planLabel: string; pricePerMonth: number; paidUntil: string | null;
  usage: { beds: number; maxBeds: number; staff: number; maxStaff: number; patients: number };
};
const DEMO: PlanInfo = {
  plan: "STANDARD", planLabel: "Standard", pricePerMonth: 3999, paidUntil: "2027-03-31",
  usage: { beds: 32, maxBeds: 80, staff: 9, maxStaff: 25, patients: 214 },
};

/** Shows the centre's SaaS plan, renewal date and how much of the limits are used. */
export function PlanCard() {
  const { data: p } = useApi<PlanInfo>("/settings/plan", DEMO);
  const days = p.paidUntil ? Math.ceil((new Date(p.paidUntil).getTime() - Date.now()) / 864e5) : null;
  const pct = (a: number, b: number) => Math.min(100, Math.round((a / Math.max(b, 1)) * 100));
  return (
    <Card title="Your plan" action={<Badge tone={p.plan === "TRIAL" ? "amber" : "teal"}>{p.planLabel}</Badge>}>
      <div className="space-y-4">
        <p className="text-2xl font-bold">₹{p.pricePerMonth.toLocaleString("en-IN")}<span className="text-base font-normal text-muted"> / month</span></p>
        {days !== null && (
          <p className={days <= 7 ? "font-semibold text-red-700" : "text-muted"}>
            {days > 0 ? `Renews in ${days} days (${new Date(p.paidUntil!).toLocaleDateString("en-IN")})` : "Plan expired. Please renew to keep using the software."}
          </p>
        )}
        <div><div className="mb-1 flex justify-between"><span>Beds</span><span className="font-semibold">{p.usage.beds} / {p.usage.maxBeds}</span></div>
          <Progress value={pct(p.usage.beds, p.usage.maxBeds)} tone={pct(p.usage.beds, p.usage.maxBeds) > 90 ? "red" : "brand"} /></div>
        <div><div className="mb-1 flex justify-between"><span>Staff logins</span><span className="font-semibold">{p.usage.staff} / {p.usage.maxStaff}</span></div>
          <Progress value={pct(p.usage.staff, p.usage.maxStaff)} tone={pct(p.usage.staff, p.usage.maxStaff) > 90 ? "red" : "brand"} /></div>
        <p className="text-sm text-muted">Need more beds or staff? Contact the software owner to upgrade your plan.</p>
      </div>
    </Card>
  );
}
