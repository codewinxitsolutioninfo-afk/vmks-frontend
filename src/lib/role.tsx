"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";

import { ROLE_ACCESS, ROLE_LABEL, ROLES, type Role } from "./permissions";
export { ROLE_ACCESS, ROLE_LABEL, ROLES, type Role };

export type CenterInfo = { name: string; code: string; plan: string; paidUntil?: string | null };
type User = { id?: string; name: string; role: Role; center?: CenterInfo | null };
// No name until the signed-in user is known
const DEFAULT: User = { name: "", role: "ADMIN", center: null };

const Ctx = createContext<{ user: User; setUser: (u: User) => void }>({ user: DEFAULT, setUser: () => {} });

export function RoleProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User>(DEFAULT);
  useEffect(() => {
    try { const s = localStorage.getItem("vm-user"); if (s) setUserState(JSON.parse(s)); } catch {}
    // The backend decides who is signed in
    if (!location.pathname.startsWith("/login")) {
      api<{ user: User }>("/auth/me").then(({ user }) => setUser({ id: user.id, name: user.name, role: user.role, center: user.center })).catch(() => {});
    }
  }, []);
  const setUser = (u: User) => { setUserState(u); localStorage.setItem("vm-user", JSON.stringify(u)); };
  return <Ctx.Provider value={{ user, setUser }}>{children}</Ctx.Provider>;
}

export const useRole = () => useContext(Ctx);
