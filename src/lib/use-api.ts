"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LIVE, api } from "./api";

/**
 * Load data from the backend; in demo mode (no API URL) returns the fallback instead.
 * Pass `null` as the path to load nothing, e.g. when the user's role may not see that data.
 */
export function useApi<T>(path: string | null, fallback: T, map?: (raw: never) => T) {
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState(LIVE);
  const [error, setError] = useState("");
  // Only the newest request may update the page (the path can change while one is running)
  const latest = useRef(0);
  const reload = useCallback(async () => {
    if (!LIVE) return;
    const request = ++latest.current;
    if (!path) { setData(fallback); setError(""); setLoading(false); return; }
    setLoading(true);
    try {
      const raw = await api<never>(path);
      if (request !== latest.current) return;
      setData(map ? map(raw) : (raw as T));
      setError("");
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error ? e.message : "Could not load");
    } finally {
      if (request === latest.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload, live: LIVE };
}
