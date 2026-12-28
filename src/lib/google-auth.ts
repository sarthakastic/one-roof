import { safeNextPath } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";

/** WhatsApp login, and sharing invites there, stay off until Meta lets us send codes. */
export const WHATSAPP_LOGIN = process.env.NEXT_PUBLIC_WHATSAPP_LOGIN === "true";

export const CALLBACK_PATH = "/auth/callback";
export const NEXT_COOKIE = "flatops_next";

/** Why a Google login didn't work. The callback puts one of these in the address. */
export const GOOGLE_ERRORS = {
  cancelled: "Google login was cancelled.",
  taken: "That Google account already has its own One Roof account. Choose a different one.",
  failed: "Google login didn't work. Please try again.",
};
export type GoogleError = keyof typeof GOOGLE_ERRORS;

export function googleErrorMessage(reason: string | null | undefined) {
  return reason && Object.hasOwn(GOOGLE_ERRORS, reason) ? GOOGLE_ERRORS[reason as GoogleError] : null;
}

/** Supabase and Google report problems as `error` and `error_code` in the callback address. */
export function googleErrorFrom(params: URLSearchParams): GoogleError {
  if (params.get("error_code") === "identity_already_exists") return "taken";
  if (params.get("error") === "access_denied") return "cancelled";
  return "failed";
}

/**
 * Supabase only returns to addresses on its allow list, so the callback address never changes
 * and the page to open afterwards travels in a cookie instead.
 */
function options(next: string) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie =
    `${NEXT_COOKIE}=${encodeURIComponent(safeNextPath(next))}; path=${CALLBACK_PATH}; max-age=900; samesite=lax${secure}`;
  return {
    redirectTo: `${window.location.origin}${CALLBACK_PATH}`,
    // Otherwise Google silently reuses the last account, even after signing out.
    queryParams: { prompt: "select_account" },
  };
}

/** Both of these leave the page for Google when they succeed. */
export const logInWithGoogle = (next: string) =>
  createClient().auth.signInWithOAuth({ provider: "google", options: options(next) });

export const connectGoogle = () =>
  createClient().auth.linkIdentity({ provider: "google", options: options("/settings?google=connected") });
