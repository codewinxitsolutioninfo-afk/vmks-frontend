"use client";
import { useEffect, type ReactNode } from "react";
import { I18nProvider } from "@/lib/i18n";
import { RoleProvider } from "@/lib/role";
import { ToastProvider } from "./toast";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (localStorage.getItem("vm-theme") === "dark") document.documentElement.classList.add("dark");
  }, []);
  return <I18nProvider><RoleProvider><ToastProvider>{children}</ToastProvider></RoleProvider></I18nProvider>;
}
