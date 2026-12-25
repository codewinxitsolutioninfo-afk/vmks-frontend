"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { LIVE, api } from "./api";

import { ROLE_ACCESS, ROLE_LABEL, ROLES, type Role } from "./permissions";
export { ROLE_ACCESS, ROLE_LABEL, ROLES, type Role };

export type CenterInfo = { name: string; code: string; plan: string; paidUntil?: string | null };
type User = { name: string; role: Role; center?: CenterInfo | null };
const DEMO_CENTER: CenterInfo = { name: "Vyasan Mukti Kendra", code: "VMK", plan: "STANDARD" };
// Live mode starts with no name until the signed-in user is known, so a sample name never shows.
const DEFAULT: User = LIVE ? { name: "", role: "ADMIN", center: null } : { name: "Dr. Sunil Patil", role: "ADMIN", center: DEMO_CENTER };
export { DEMO_CENTER };

const Ctx = createContext<{ user: User; setUser: (u: User) => void }>({ user: DEFAULT, setUser: () => {} });

export function RoleProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User>(DEFAULT);
  useEffect(() => {
    try { const s = localStorage.getItem("vm-user"); if (s) setUserState(JSON.parse(s)); } catch {}
    // Live mode: the backend decides who is signed in
    if (LIVE && !location.pathname.startsWith("/login")) {
      api<{ user: User }>("/auth/me").then(({ user }) => setUser({ name: user.name, role: user.role, center: user.center })).catch(() => {});
    }
  }, []);
  const setUser = (u: User) => { setUserState(u); localStorage.setItem("vm-user", JSON.stringify(u)); };
  return <Ctx.Provider value={{ user, setUser }}>{children}</Ctx.Provider>;
}

export const useRole = () => useContext(Ctx);
