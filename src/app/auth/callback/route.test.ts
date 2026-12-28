// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { GET } from "./route";

const { auth } = vi.hoisted(() => ({ auth: { exchangeCodeForSession: vi.fn(), getUser: vi.fn() } }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));

async function open(query: string, next?: string) {
  const headers = next ? { cookie: `flatops_next=${encodeURIComponent(next)}` } : undefined;
  const response = await GET(new NextRequest(`http://localhost:3000/auth/callback?${query}`, { headers }));
  expect(response.headers.get("set-cookie")).toMatch(/flatops_next=;.*Max-Age=0/);
  return response.headers.get("location")!.replace("http://localhost:3000", "");
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  auth.exchangeCodeForSession.mockResolvedValue({ error: null });
  auth.getUser.mockResolvedValue({ data: { user: null } });
});

it("logs in and opens the page they came for", async () => {
  expect(await open("code=abc", "/invite/xyz")).toBe("/invite/xyz");
  expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("abc");
  expect(await open("code=abc")).toBe("/");
});

it("never sends anyone to another site", async () => {
  expect(await open("code=abc", "//evil.example")).toBe("/");
  expect(await open("code=abc", "https://evil.example")).toBe("/");
});

it("goes back to login after cancelling, keeping the invite", async () => {
  expect(await open("error=access_denied", "/invite/xyz")).toBe("/login?next=%2Finvite%2Fxyz&error=cancelled");
  expect(await open("error=access_denied")).toBe("/login?error=cancelled");
  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
});

it("goes back to login when the code can't be used", async () => {
  auth.exchangeCodeForSession.mockResolvedValue({ error: { code: "bad_code_verifier" } });
  expect(await open("code=old")).toBe("/login?error=failed");
});

it("goes back to settings when connecting an account fails", async () => {
  auth.getUser.mockResolvedValue({ data: { user: { id: "asha" } } });
  const taken = "error=server_error&error_code=identity_already_exists";
  expect(await open(taken, "/settings?google=connected")).toBe("/settings?google=taken");
});
