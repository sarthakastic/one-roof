import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { ApiError } from "@/lib/api";
import * as api from "@/lib/workspaces";

import { MemberList } from "./member-list";
import { PastFlats } from "./past-flats";
import { WorkspaceForm } from "./workspace-form";

vi.mock("@/lib/workspaces", { spy: true });

const members: api.Member[] = [
  { user_id: "asha", name: "Asha", avatar_url: null, role: "admin", joined_at: "2026-12-01T00:00:00Z" },
  { user_id: "rahul", name: "Rahul", avatar_url: null, role: "member", joined_at: "2026-12-02T00:00:00Z" },
];

function show(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      {ui}
      <Toaster />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe("WorkspaceForm", () => {
  it("shows what's missing and moves focus to it", async () => {
    const onSubmit = vi.fn();
    show(<WorkspaceForm submitLabel="Create flat" busyLabel="…" busy={false} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Create flat" }));

    expect(screen.getByLabelText("Flat name")).toHaveFocus();
    expect(screen.getByLabelText("Flat name")).toHaveAccessibleDescription("Give your flat a name");
    expect(screen.getByLabelText("City")).toBeInvalid();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits tidy values", async () => {
    const onSubmit = vi.fn();
    show(<WorkspaceForm submitLabel="Create flat" busyLabel="…" busy={false} onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("Flat name"), " Sunrise 402 ");
    await userEvent.click(screen.getByRole("radio", { name: "PG" }));
    await userEvent.type(screen.getByLabelText("City"), "Pune");
    await userEvent.click(screen.getByRole("button", { name: "Create flat" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Sunrise 402",
      property_type: "pg",
      city: "Pune",
      resident_count: 2,
      address: null,
    });
  });
});

describe("MemberList", () => {
  const list = (isAdmin: boolean) => <MemberList workspaceId="flat" myId="asha" isAdmin={isAdmin} />;

  it("hides management from regular members", async () => {
    vi.mocked(api.listMembers).mockResolvedValue(members);
    show(list(false));
    expect(await screen.findByText("Rahul")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Manage/ })).not.toBeInTheDocument();
  });

  it("removes someone only after confirming", async () => {
    vi.mocked(api.listMembers).mockResolvedValueOnce(members).mockResolvedValue([members[0]]);
    vi.mocked(api.endStay).mockResolvedValue(undefined);
    show(list(true));
    await userEvent.click(await screen.findByRole("button", { name: "Manage Rahul" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove from flat" }));
    expect(api.endStay).not.toHaveBeenCalled();

    const dialog = await screen.findByRole("alertdialog", { name: "Remove Rahul?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(api.endStay).toHaveBeenCalledWith("flat", "rahul"));
    await waitFor(() => expect(screen.queryByText("Rahul")).not.toBeInTheDocument());
  });

  it("puts the role back and explains when the server refuses", async () => {
    vi.mocked(api.listMembers).mockResolvedValue(members);
    let refuse!: (error: Error) => void;
    vi.mocked(api.changeRole).mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    show(list(true));
    await userEvent.click(await screen.findByRole("button", { name: "Manage Rahul" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Make admin" }));

    await waitFor(() => expect(screen.getAllByText("Admin")).toHaveLength(2)); // shown before the reply
    refuse(new ApiError(403, "Only an admin can do that"));
    expect(await screen.findByText("Only an admin can do that")).toBeInTheDocument();
    expect(screen.getAllByText("Admin")).toHaveLength(1);
  });
});

describe("PastFlats", () => {
  it("removes a flat from the dashboard and can undo it", async () => {
    let hidden = false;
    vi.mocked(api.listWorkspaces).mockImplementation(async () => ({
      current: [],
      past: [
        {
          id: "old",
          name: "Old Flat",
          property_type: "house",
          city: "Pune",
          left_at: "2026-03-12T10:00:00Z",
          left_reason: "left",
          hidden,
        },
      ],
    }));
    vi.mocked(api.setHidden).mockImplementation(async (_id, value) => {
      hidden = value;
    });
    show(<PastFlats />);
    expect(await screen.findByText(/You left on 12 March 2026/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Old Flat from dashboard" }));
    await waitFor(() => expect(screen.queryByText("Past flats")).not.toBeInTheDocument());

    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(await screen.findByText("Old Flat")).toBeInTheDocument();
    expect(api.setHidden).toHaveBeenLastCalledWith("old", false);
  });
});
