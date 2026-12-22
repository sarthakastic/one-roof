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
    window.location.assign("/login");
    throw new ApiError(401, "Session expired");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body?.detail ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export type Me = {
  id: string;
  phone: string;
  name: string | null;
  avatar_url: string | null;
  needs_profile: boolean;
  whatsapp: { verified_at: string | null; opted_in: boolean };
};

export const getMe = () => apiFetch<Me>("/me");

export const updateMe = (data: { name?: string; avatar_url?: string | null }) =>
  apiFetch<Me>("/me", { method: "PATCH", body: JSON.stringify(data) });
