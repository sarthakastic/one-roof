import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/** The site part of an address in the settings, e.g. "https://api.example.com". */
const origin = (address: string | undefined) => (address ? [new URL(address).origin] : []);

const TURNSTILE = "https://challenges.cloudflare.com";

// What pages may load and talk to. Next.js puts small scripts in the page itself, so those have to
// be allowed; the rest still stops other sites' scripts, and stops data from being sent elsewhere.
const policy: Record<string, string[]> = {
  "default-src": ["'self'"],
  "script-src": ["'self'", "'unsafe-inline'", TURNSTILE, ...(dev ? ["'unsafe-eval'"] : [])],
  "style-src": ["'self'", "'unsafe-inline'"],
  "img-src": ["'self'", "data:", "blob:"],
  "connect-src": [
    "'self'",
    ...origin(process.env.NEXT_PUBLIC_SUPABASE_URL),
    ...origin(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"),
    ...(dev ? ["ws:"] : []),
  ],
  "frame-src": [TURNSTILE],
  "frame-ancestors": ["'none'"],
  "form-action": ["'self'"],
  "base-uri": ["'self'"],
  "object-src": ["'none'"],
};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: Object.entries(policy)
              .map(([name, values]) => `${name} ${values.join(" ")}`)
              .join("; "),
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000" },
          // Only the mic is used, for voice.
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
