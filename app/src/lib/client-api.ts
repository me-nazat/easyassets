export class ClientApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface Envelope<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string };
}

let refreshInFlight: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "include",
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function apiFetch<T>(
  url: string,
  init: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && retryOn401 && !url.startsWith("/api/auth/")) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiFetch<T>(url, init, false);
    }
  }

  const json = (await res.json().catch(() => ({ ok: false }))) as Envelope<T>;
  if (!res.ok || !json.ok) {
    throw new ClientApiError(
      res.status,
      json.error?.code ?? "REQUEST_FAILED",
      json.error?.message ?? `Request failed (${res.status})`
    );
  }

  return json.data as T;
}
