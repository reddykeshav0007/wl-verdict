export const LEDGER_CHANGED_EVENT = "wl:ledger-changed";

export function notifyLedgerChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(LEDGER_CHANGED_EVENT));
  }
}

export async function fetchWithClerkAuth(
  input: string,
  getToken: () => Promise<string | null>,
  init?: RequestInit,
): Promise<Response> {
  const token = await getToken();
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(input, {
    ...init,
    headers,
  });
}

export async function apiJson<T>(
  input: string,
  options?: {
    getToken?: () => Promise<string | null>;
    method?: string;
    body?: unknown;
    signal?: AbortSignal;
  },
): Promise<T> {
  const headers = new Headers();
  if (options?.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const init: RequestInit = {
    method: options?.method ?? "GET",
    headers,
    signal: options?.signal,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  };

  const res = options?.getToken
    ? await fetchWithClerkAuth(input, options.getToken, init)
    : await fetch(input, init);

  let payload: unknown = null;
  let invalidJson = false;
  try {
    payload = await res.json();
  } catch {
    invalidJson = true;
  }

  if (!res.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof (payload as { error?: unknown }).error === "string"
        ? (payload as { error: string }).error
        : `Request failed (${res.status}).`;
    throw new Error(message);
  }

  if (invalidJson) {
    throw new Error("Received an unexpected non-JSON response from the server.");
  }

  return payload as T;
}
