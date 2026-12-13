// Calls the backend (Express on Hostinger). The login cookie is sent with every request.
// If NEXT_PUBLIC_API_URL is empty the app runs in demo mode with data from mock-data.ts.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
export const LIVE = API_URL.length > 0;

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string[]>) { super(message); }
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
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
