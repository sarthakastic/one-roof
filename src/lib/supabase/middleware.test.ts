import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";

import { updateSession } from "./middleware";

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth: { getUser } }) }));

const open = (path: string) => updateSession(new NextRequest(`http://localhost:3000${path}`));
const loggedIn = (yes: boolean) => getUser.mockResolvedValue({ data: { user: yes ? { id: "asha" } : null } });

beforeEach(() => loggedIn(false));

it("shows visitors the home page without changing the address", async () => {
  const response = await open("/");
  expect(response.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/welcome");
  expect(response.headers.get("location")).toBeNull();
});

it.each(["/privacy", "/terms", "/login", "/invite/abc"])("lets visitors open %s", async (path) => {
  expect((await open(path)).headers.get("location")).toBeNull();
});

it("still sends visitors to log in for everything else", async () => {
  expect((await open("/settings")).headers.get("location")).toBe("http://localhost:3000/login?next=%2Fsettings");
});

it("takes logged-in people to their flat, not the home page", async () => {
  loggedIn(true);
  expect((await open("/")).headers.get("x-middleware-rewrite")).toBeNull();
});
