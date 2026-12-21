const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:4000";

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  meta?: { page?: number; limit?: number; total?: number; totalPages?: number };
  error?: { code: string; message: string; details?: unknown };
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });
    const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
    if (!json) {
      return {
        ok: false,
        error: { code: "INVALID_RESPONSE", message: `HTTP ${res.status}` },
      };
    }
    return json;
  } catch {
    return {
      ok: false,
      error: {
        code: "NETWORK_ERROR",
        message: "Cannot reach ReproBug API. Check that the backend server is running.",
      },
    };
  }
}

export { API_BASE };
