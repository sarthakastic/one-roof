import { withNext } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function errorMessage(error: unknown) {
  // fetch() throws a TypeError when the server can't be reached.
  if (error instanceof TypeError) return "Can't reach the server. Check your connection.";
  return error instanceof Error ? error.message : "Something went wrong";
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const headers = new Headers(init.headers);
  if (session) headers.set("Authorization", `Bearer ${session.access_token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (response.status === 401) {
    await supabase.auth.signOut();
    window.location.assign(withNext("/login", window.location.pathname));
    throw new ApiError(401, "Session expired");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    // Validation errors (422) carry a list instead of a message.
    const message =
      typeof body?.detail === "string"
        ? body.detail
        : response.status === 422
          ? "Please check the details and try again"
          : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }
  return response;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await request(path, init);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const CUT_OFF = "The connection dropped before the answer was finished.";

/**
 * Reads server-sent events: tells `onEvent` what happens along the way and returns the final result.
 * EventSource can't do this, because it can't send a body or a login.
 */
export async function apiStream<Event extends { type: string }, Result>(
  path: string,
  init: RequestInit,
  onEvent: (event: Event) => void | Promise<void>,
): Promise<Result> {
  const { body } = await request(path, init);
  if (!body) throw new Error(CUT_OFF);
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw new Error(CUT_OFF);
      // An event can arrive in pieces, or several at once.
      const lines = (waiting + value).split("\n");
      waiting = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const event = JSON.parse(line.slice(5));
        if (event.type === "done") return event.result;
        if (event.type === "error") throw new Error(event.message);
        await onEvent(event);
      }
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

export type Me = {
  id: string;
  phone: string | null;
  email: string | null;
  name: string | null;
  avatar_url: string | null;
  needs_profile: boolean;
  /** Trying a sample flat without logging in. */
  is_demo: boolean;
  whatsapp: { verified_at: string | null; opted_in: boolean };
};

export const getMe = () => apiFetch<Me>("/me");

export const updateMe = (data: { name?: string; avatar_url?: string | null }) =>
  apiFetch<Me>("/me", { method: "PATCH", body: JSON.stringify(data) });

export const deleteMe = () => apiFetch<void>("/me", { method: "DELETE" });
