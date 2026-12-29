import { apiFetch } from "@/lib/api";
import { createClient } from "@/lib/supabase/client";

/**
 * Logs the visitor in as a guest and returns the address of their own sample flat.
 * Someone who already has an account just goes to their flats.
 */
export async function openDemo(): Promise<string> {
  const { auth } = createClient();
  const { data } = await auth.getSession();
  if (data.session && !data.session.user.is_anonymous) return "/";
  if (!data.session) {
    const { error } = await auth.signInAnonymously();
    if (error) throw new Error("The demo isn't available right now. Please try again later.");
  }
  try {
    const { workspace_id } = await apiFetch<{ workspace_id: string }>("/demo", { method: "POST" });
    return `/w/${workspace_id}`;
  } catch (error) {
    // Without a flat, a guest would be stuck on the page that asks for their name.
    await auth.signOut();
    throw error;
  }
}
