"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, CheckCircle2, Leaf } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { useRole, type CenterInfo, type Role } from "@/lib/role";
import { ApiError, LIVE, api } from "@/lib/api";

/** A new de-addiction centre signs up here and gets a 14-day free trial. The person signing up becomes its Admin. */
export default function SignupPage() {
  const router = useRouter();
  const { setUser } = useRole();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const json = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setError(""); setFields({});
    if (json.password !== json.confirm) return setFields({ confirm: ["Passwords do not match"] });
    if (!LIVE) {
      setUser({ name: json.adminName || "Admin", role: "ADMIN", center: { name: json.centerName || "New Centre", code: "NEW", plan: "TRIAL" } });
      return router.push("/dashboard");
    }
    setBusy(true);
    try {
      const { user } = await api<{ user: { name: string; role: Role; center: CenterInfo } }>("/auth/signup", { method: "POST", json });
      setUser({ name: user.name, role: user.role, center: user.center });
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.fields) setFields(err.fields);
      setError(err instanceof Error ? err.message : "Could not sign up");
    } finally { setBusy(false); }
  }

  const err = (k: string) => fields[k]?.[0] && <span className="mt-1 block text-sm font-semibold text-red-700">{fields[k][0]}</span>;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
        <div className="flex items-center gap-3 text-xl font-bold"><span className="flex size-11 items-center justify-center rounded-xl bg-white/15"><Leaf /></span>Vyasan Mukti Software</div>
        <div>
          <p className="text-4xl font-bold leading-tight">Run your de-addiction centre<br />from one place.</p>
          <ul className="mt-6 space-y-3 text-lg text-brand-100">
            {["Patients, beds, counselling, medicines and billing", "Separate logins for Admin, Accountant, Doctor, Counsellor and Nurse", "Marathi, Hindi and English", "Your data is private to your centre"].map((t) => (
              <li key={t} className="flex gap-3"><CheckCircle2 className="mt-1 size-5 shrink-0" />{t}</li>
            ))}
          </ul>
        </div>
        <p className="text-brand-200">14 days free. No card needed.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-lg space-y-5">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold"><Building2 className="size-7 text-brand-600" /> Register your centre</h1>
            <p className="mt-1 text-muted">Start a 14-day free trial. You will be the Admin and can add your staff after this.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Centre name" required className="sm:col-span-2"><Input name="centerName" placeholder="Navjeevan Vyasan Mukti Kendra" />{err("centerName")}</Field>
            <Field label="City" required><Input name="city" placeholder="Nashik" />{err("city")}</Field>
            <Field label="Mobile number" required><Input name="phone" inputMode="numeric" placeholder="98220 11223" />{err("phone")}</Field>
            <Field label="Your name" required><Input name="adminName" placeholder="Dr. Anil Kale" />{err("adminName")}</Field>
            <Field label="Email" required><Input name="email" type="email" placeholder="you@centre.in" />{err("email")}</Field>
            <Field label="Password" required hint="At least 8 characters"><Input name="password" type="password" autoComplete="new-password" />{err("password")}</Field>
            <Field label="Confirm password" required><Input name="confirm" type="password" autoComplete="new-password" />{err("confirm")}</Field>
          </div>
          {error && !Object.keys(fields).length && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full min-h-12 text-lg">{busy ? "Creating…" : "Start free trial"}</Button>
          <p className="text-center text-muted">Already registered? <Link href="/login" className="font-semibold text-brand-700 underline">Sign in</Link></p>
        </form>
      </div>
    </div>
  );
}
