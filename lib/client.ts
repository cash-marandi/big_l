// Client-side API + toast helpers used by dashboard components.

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
        ? body
        : JSON.stringify(body),
    cache: "no-store",
  });

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      (data as { error?: string })?.error ||
      (typeof data === "string" && data) ||
      `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export const api = {
  get: <T = unknown>(path: string) => request<T>("GET", path),
  post: <T = unknown>(path: string, body?: unknown) =>
    request<T>("POST", path, body),
  put: <T = unknown>(path: string, body?: unknown) =>
    request<T>("PUT", path, body),
  patch: <T = unknown>(path: string, body?: unknown) =>
    request<T>("PATCH", path, body),
  del: <T = unknown>(path: string) => request<T>("DELETE", path),
};

/* ---------------------------------- Toasts --------------------------------- */

export type ToastKind = "success" | "error" | "info";
export interface ToastPayload {
  message: string;
  kind: ToastKind;
  id: number;
}

const TOAST_EVENT = "sg-toast";

export function toast(message: string, kind: ToastKind = "success") {
  if (typeof window === "undefined") return;
  const payload: ToastPayload = { message, kind, id: Date.now() + Math.random() };
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: payload }));
}

export const TOAST_EVENT_NAME = TOAST_EVENT;

/* --------------------------------- AI helper ------------------------------- */

export async function runAI<T = unknown>(
  tool: string,
  payload: Record<string, unknown> = {}
): Promise<{ result: string; parsed: T; model: string }> {
  return api.post("/api/ai", { tool, payload });
}