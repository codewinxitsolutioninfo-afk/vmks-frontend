"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Leaf, LogIn } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import Link from "next/link";
import { DEMO_CENTER, ROLE_LABEL, ROLES, useRole, type CenterInfo, type Role } from "@/lib/role";
import { useI18n, type Lang } from "@/lib/i18n";
import { LIVE, api } from "@/lib/api";

const DEMO: Record<Role, string> = {
  SUPER_ADMIN: "Platform Owner",
  ADMIN: "Dr. Sunil Patil", ACCOUNTANT: "Kavita Joshi", DOCTOR: "Dr. Meera Kulkarni", COUNSELLOR: "Snehal Deshmukh", NURSE: "Sister Asha More",
};

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useRole();
  const { lang, setLang } = useI18n();
  const [role, setRole] = useState<Role>("ADMIN");
  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const login = String(f.get("phone") ?? ""), password = String(f.get("password") ?? "");
    if (!login || !password) return setError("Please enter your mobile number or email and password.");
    if (!LIVE) { setUser({ name: DEMO[role], role, center: role === "SUPER_ADMIN" ? null : DEMO_CENTER }); return router.push(role === "SUPER_ADMIN" ? "/centres" : "/dashboard"); }
    setBusy(true); setError("");
    try {
      const { user } = await api<{ user: { name: string; role: Role; center: CenterInfo | null } }>("/auth/login", { method: "POST", json: { login, password } });
      setUser({ name: user.name, role: user.role, center: user.center });
      router.push(user.role === "SUPER_ADMIN" ? "/centres" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
    } finally { setBusy(false); }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
        <div className="flex items-center gap-3 text-xl font-bold"><span className="flex size-11 items-center justify-center rounded-xl bg-white/15"><Leaf /></span>Vyasan Mukti Kendra</div>
        <div>
          <p className="text-4xl font-bold leading-tight">व्यसनमुक्त जीवनाकडे,<br />एक पाऊल रोज.</p>
          <p className="mt-4 max-w-md text-lg text-brand-100">Every resident, session, medicine and payment in one calm place, for the whole care team.</p>
        </div>
        <p className="text-brand-200">Patient data is private. Only authorised staff may sign in.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-md space-y-5">
          <div className="flex items-center gap-3 lg:hidden"><span className="flex size-11 items-center justify-center rounded-xl bg-brand-600 text-white"><Leaf /></span><span className="text-xl font-bold">Vyasan Mukti Kendra</span></div>
          <div>
            <h1 className="text-3xl font-bold">Staff sign in</h1>
            <p className="mt-1 text-muted">Use your mobile number or email.</p>
          </div>
          <Field label="Mobile number or email" required><Input name="phone" autoComplete="username" placeholder="98220 11223" defaultValue={LIVE ? "" : "98220 11223"} /></Field>
          <Field label="Password" required><Input name="password" type="password" autoComplete="current-password" defaultValue={LIVE ? "" : "demo1234"} /></Field>
          {!LIVE && <Field label="Sign in as (demo)" hint="In the live app your role comes from your account. Here you can try each role's menu.">
            <div className="grid grid-cols-2 gap-2">
              {([...ROLES, "SUPER_ADMIN"] as Role[]).map((r) => (
                <button type="button" key={r} onClick={() => setRole(r)}
                  className={`min-h-11 rounded-xl border px-3 font-semibold ${role === r ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line bg-card"}`}>{ROLE_LABEL[r]}</button>
              ))}
            </div>
          </Field>}
          {error && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-700">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full min-h-12 text-lg"><LogIn className="size-5" /> Sign in</Button>
          <p className="text-center text-muted">New centre? <Link href="/signup" className="font-semibold text-brand-700 underline">Start a 14-day free trial</Link></p>
          <div className="flex justify-center gap-2">
            {(["mr", "hi", "en"] as Lang[]).map((l) => (
              <button type="button" key={l} onClick={() => setLang(l)} className={`rounded-lg px-3 py-1.5 font-semibold ${lang === l ? "bg-soft" : "text-muted"}`}>{l === "mr" ? "मराठी" : l === "hi" ? "हिंदी" : "English"}</button>
            ))}
          </div>
        </form>
      </div>
    </div>
  );
}
