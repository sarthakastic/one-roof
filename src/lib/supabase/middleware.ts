import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { CALLBACK_PATH } from "@/lib/google-auth";
import { safeNextPath, withNext } from "@/lib/next-path";

const PUBLIC_PATHS = ["/login", "/invite", "/welcome", "/privacy", "/terms"];

export async function updateSession(request: NextRequest) {
  // The callback reads and writes the login cookies itself. Refreshing them here could undo that.
  if (request.nextUrl.pathname === CALLBACK_PATH) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Refreshes the session cookie when needed. Do not run code between client creation and this call.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

  // Visitors see the home page at the site's own address.
  if (!user && path === "/") {
    const home = NextResponse.rewrite(new URL("/welcome", request.url), { request });
    return keepCookies(response, home);
  }
  if (!user && !isPublic) {
    return redirectPreservingCookies(request, response, withNext("/login", path + request.nextUrl.search));
  }
  if (user && path === "/login") {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return redirectPreservingCookies(request, response, next);
  }
  return response;
}

function redirectPreservingCookies(request: NextRequest, response: NextResponse, path: string) {
  return keepCookies(response, NextResponse.redirect(new URL(path, request.url)));
}

function keepCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  return to;
}
