"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { api, errorText } from "./api";
import { can } from "./permissions";
import { toPatient, type ApiPatient } from "./mappers";
import type { Patient } from "./format";
import { useRole } from "./role";

/**
 * Load data from the backend. `empty` is what the page shows until the data arrives.
 * Pass `null` as the path to load nothing, e.g. when the user's role may not see that data.
 */
export function useApi<T>(path: string | null, empty: T, map?: (raw: never) => T) {
  const [data, setData] = useState<T>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Only the newest request may update the page (the path can change while one is running)
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const request = ++latest.current;
    if (!path) { setData(empty); setError(""); setLoading(false); return; }
    try {
      const raw = await api<never>(path);
      if (request !== latest.current) return;
      setData(map ? map(raw) : (raw as T));
      setError("");
    } catch (e) {
      if (request === latest.current) setError(errorText(e, "Could not load"));
    } finally {
      if (request === latest.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => { setLoading(true); reload(); }, [reload]);
  return { data, loading, error, reload };
}

/** Run a save. Shows `done` when it worked or the reason when it did not, and returns whether it worked. */
export function useSave() {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  async function save(action: () => Promise<unknown>, done: string) {
    setSaving(true);
    try { await action(); toast(done); return true; }
    catch (e) { toast(errorText(e, "Could not save"), "error"); return false; }
    finally { setSaving(false); }
  }
  return { saving, save };
}

export const usePatients = () =>
  useApi<Patient[]>("/patients?pageSize=200", [], (raw: { items: ApiPatient[] }) => raw.items.map(toPatient));

/** Staff with one role, for dropdowns. */
export function useStaffWithRole(role: "DOCTOR" | "COUNSELLOR") {
  const { user } = useRole();
  const { data, error } = useApi<{ id: string; name: string; role: string }[]>(user.name ? "/staff/names" : null, []);
  const list = data.filter((s) => s.role === role);
  // Someone can always choose themselves, even if the list could not be loaded
  if (!list.length && error && user.role === role && user.id) return [{ id: user.id, name: user.name }];
  return list;
}

export interface CenterSettings { centerName: string; centerRegNo: string; centerPhone: string; centerAddress: string; upiId: string; gstin: string; feeAdmission: string; feeMonthlyStay: string; feeDetoxPerDay: string; feeOpdSession: string }

/** Centre name, address, UPI ID and fees, for invoices and receipts. */
export const useCenterSettings = () => useApi<Partial<CenterSettings>>("/settings/center", {});

/** `may("billing", "edit")`: false until the signed-in user is known. */
export function useAccess() {
  const { user } = useRole();
  return (module: Parameters<typeof can>[1], need: Parameters<typeof can>[2] = "view") => !!user.name && can(user.role, module, need);
}
