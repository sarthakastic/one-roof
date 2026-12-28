/** Where to go after logging in. Only pages inside One Roof are allowed; anything else becomes "/". */
export function safeNextPath(value: string | null | undefined) {
  if (!value?.startsWith("/")) return "/";
  try {
    const base = "http://flatops.invalid";
    const url = new URL(value, base);
    // Browsers treat "//host" as another site, even when it only appears after parsing.
    if (url.origin !== base || url.pathname.startsWith("//")) return "/";
    if (url.pathname === "/login") return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}

/** Adds the page to return to, e.g. withNext("/login", "/invite/abc"). */
export function withNext(path: string, next: string) {
  const safe = safeNextPath(next);
  return safe === "/" ? path : `${path}?next=${encodeURIComponent(safe)}`;
}

/** The `next` value of the page currently open. */
export function currentNextPath() {
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}
