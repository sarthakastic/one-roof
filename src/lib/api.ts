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

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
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
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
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
