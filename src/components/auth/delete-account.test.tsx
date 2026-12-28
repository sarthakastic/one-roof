import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { ApiError, deleteMe } from "@/lib/api";

import { DeleteAccount } from "./delete-account";

const { signOut } = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth: { signOut } }) }));
vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), deleteMe: vi.fn() }));

const assign = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  signOut.mockResolvedValue({ error: null });
  vi.spyOn(window.location, "assign").mockImplementation(assign);
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteAccount />
      <Toaster />
    </QueryClientProvider>,
  );
});

async function openDialog() {
  await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
  return within(await screen.findByRole("alertdialog"));
}

it("does nothing until it's confirmed", async () => {
  const dialog = await openDialog();
  await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
  expect(deleteMe).not.toHaveBeenCalled();
});

it("clears this browser and leaves the app", async () => {
  vi.mocked(deleteMe).mockResolvedValue(undefined);
  const dialog = await openDialog();
  await userEvent.click(dialog.getByRole("button", { name: "Delete account" }));
  await waitFor(() => expect(assign).toHaveBeenCalledWith("/"));
  expect(signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("says why it can't be deleted and keeps the person logged in", async () => {
  const reason = "Make someone else an admin of Sunrise 402 before you leave";
  vi.mocked(deleteMe).mockRejectedValue(new ApiError(409, reason));
  const dialog = await openDialog();
  await userEvent.click(dialog.getByRole("button", { name: "Delete account" }));
  expect(await screen.findByText(reason)).toBeInTheDocument();
  expect(signOut).not.toHaveBeenCalled();
  expect(assign).not.toHaveBeenCalled();
});
