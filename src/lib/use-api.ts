"use client";
import { useCallback, useEffect, useState } from "react";
import { LIVE, api } from "./api";

/** Load data from the backend; in demo mode (no API URL) returns the fallback instead. */
export function useApi<T>(path: string, fallback: T, map?: (raw: never) => T) {
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState(LIVE);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    if (!LIVE) return;
    setLoading(true);
    try {
      const raw = await api<never>(path);
      setData(map ? map(raw) : (raw as T));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload, live: LIVE };
}
