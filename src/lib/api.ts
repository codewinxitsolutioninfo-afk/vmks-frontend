// Calls the backend (Express on Hostinger). The login cookie is sent with every request.
// NEXT_PUBLIC_API_URL must be set. Without it nothing can load, and every page says so.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
export const NOT_CONNECTED = API_URL ? "" : "This website is not connected to the server. NEXT_PUBLIC_API_URL is missing in Vercel.";

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string[]>) { super(message); }
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  if (NOT_CONNECTED) throw new ApiError(0, NOT_CONNECTED);
  const { json, headers, ...rest } = init;
  const res = await fetch(`${API_URL}/api${path}`, {
    credentials: "include",
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : init.body,
    ...rest,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined" && !/^\/(login|signup)/.test(location.pathname)) location.href = "/login";
    throw new ApiError(res.status, data.error ?? "Something went wrong", data.fields);
  }
  return data as T;
}

/** A message people can act on. For form errors it names the first field that is wrong. */
export function errorText(e: unknown, fallback = "Something went wrong") {
  if (e instanceof ApiError && e.fields) {
    const [field, messages] = Object.entries(e.fields)[0] ?? [];
    if (field && messages?.[0]) return `${field}: ${messages[0]}`;
  }
  // fetch() rejects with a TypeError when the server cannot be reached
  if (e instanceof TypeError) return "Could not reach the server. Check your internet and try again.";
  return e instanceof Error ? e.message : fallback;
}
