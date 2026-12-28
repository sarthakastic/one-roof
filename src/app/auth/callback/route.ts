import { NextResponse, type NextRequest } from "next/server";

import { CALLBACK_PATH, googleErrorFrom, NEXT_COOKIE, type GoogleError } from "@/lib/google-auth";
import { safeNextPath, withNext } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/server";

/** Google sends people back here, both after logging in and after connecting an account. */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const next = safeNextPath(request.cookies.get(NEXT_COOKIE)?.value);

  function goTo(path: string) {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.cookies.set(NEXT_COOKIE, "", { path: CALLBACK_PATH, maxAge: 0 });
    return response;
  }

  async function fail(reason: GoogleError) {
    // Someone already logged in was connecting Google from their settings.
    const { data } = await supabase.auth.getUser();
    if (data.user) return goTo(`/settings?google=${reason}`);
    const login = withNext("/login", next);
    return goTo(`${login}${login.includes("?") ? "&" : "?"}error=${reason}`);
  }

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!code) return fail(googleErrorFrom(params));

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Google login failed:", error.code ?? error.name);
    return fail("failed");
  }
  return goTo(next);
}
