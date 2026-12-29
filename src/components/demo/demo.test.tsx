import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { openDemo } from "@/lib/demo";

import { DemoBar } from "./demo-bar";
import { DemoButton } from "./demo-button";

const { auth, apiFetch, toast, me, signOut } = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), signInAnonymously: vi.fn(), signOut: vi.fn() },
  apiFetch: vi.fn(),
  toast: { error: vi.fn() },
  me: { is_demo: true },
  signOut: vi.fn(),
}));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth }) }));
vi.mock("@/lib/api", () => ({ apiFetch, errorMessage: (e: Error) => e.message }));
vi.mock("sonner", () => ({ toast }));
vi.mock("@/components/auth/use-me", () => ({ useMe: () => ({ me }) }));
vi.mock("@/components/auth/use-sign-out", () => ({ useSignOut: () => signOut }));

beforeEach(() => {
  vi.resetAllMocks();
  auth.getSession.mockResolvedValue({ data: { session: null } });
  auth.signInAnonymously.mockResolvedValue({ error: null });
  apiFetch.mockResolvedValue({ workspace_id: "sample" });
});

it("logs a visitor in as a guest and opens their flat", async () => {
  await expect(openDemo()).resolves.toBe("/w/sample");
  expect(auth.signInAnonymously).toHaveBeenCalledOnce();
});

it("takes a returning guest back without a new login", async () => {
  auth.getSession.mockResolvedValue({ data: { session: { user: { is_anonymous: true } } } });
  await expect(openDemo()).resolves.toBe("/w/sample");
  expect(auth.signInAnonymously).not.toHaveBeenCalled();
});

it("leaves people with an account logged in", async () => {
  auth.getSession.mockResolvedValue({ data: { session: { user: { is_anonymous: false } } } });
  await expect(openDemo()).resolves.toBe("/");
  expect(apiFetch).not.toHaveBeenCalled();
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("says so and undoes the guest login when there's no flat", async () => {
  apiFetch.mockRejectedValue(new Error("The demo is very busy today."));
  render(<DemoButton />);
  await userEvent.click(screen.getByRole("button", { name: "Try the demo" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("The demo is very busy today."));
  expect(auth.signOut).toHaveBeenCalledOnce();
  expect(screen.getByRole("button", { name: "Try the demo" })).toBeEnabled();
});

it("only shows the bar in the demo", async () => {
  const { rerender } = render(<DemoBar />);
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
  expect(signOut).toHaveBeenCalledOnce();
  me.is_demo = false;
  rerender(<DemoBar key="again" />);
  expect(screen.queryByText("This is a demo.")).not.toBeInTheDocument();
});
