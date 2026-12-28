import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import * as api from "@/lib/api";
import * as invites from "@/lib/invites";

import { InvitePanel } from "./invite-panel";
import { JoinFlat } from "./join-flat";

const { router, auth } = vi.hoisted(() => ({
  router: { replace: vi.fn() },
  auth: { session: null as object | null },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: auth.session } }) } }),
}));
vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/invites", { spy: true });

const preview = { workspace_name: "Sunrise 402", inviter_name: "Asha", workspace_id: null };
const me = { id: "rahul", name: "Rahul", needs_profile: false } as api.Me;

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
  auth.session = null;
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
});

describe("JoinFlat", () => {
  const join = async () => userEvent.click(await screen.findByRole("button", { name: "Join flat" }));

  it("sends logged-out people to log in and back", async () => {
    vi.mocked(invites.previewInvite).mockResolvedValue(preview);
    show(<JoinFlat code="abc" />);
    expect(await screen.findByText("Join Sunrise 402")).toBeInTheDocument();
    expect(screen.getByText("You'll log in first.")).toBeInTheDocument();
    await join();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?next=%2Finvite%2Fabc"));
    expect(invites.joinInvite).not.toHaveBeenCalled();
  });

  it("asks for a name before joining", async () => {
    auth.session = {};
    vi.mocked(invites.previewInvite).mockResolvedValue(preview);
    vi.mocked(api.getMe).mockResolvedValue({ ...me, name: null, needs_profile: true });
    show(<JoinFlat code="abc" />);
    await join();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/onboarding/profile?next=%2Finvite%2Fabc"));
    expect(invites.joinInvite).not.toHaveBeenCalled();
  });

  it("joins and opens the flat", async () => {
    auth.session = {};
    vi.mocked(invites.previewInvite).mockResolvedValue(preview);
    vi.mocked(api.getMe).mockResolvedValue(me);
    vi.mocked(invites.joinInvite).mockResolvedValue({ workspace_id: "flat" });
    show(<JoinFlat code="abc" />);
    await join();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/w/flat"));
  });

  it("opens the flat for someone who already lives there", async () => {
    vi.mocked(invites.previewInvite).mockResolvedValue({ ...preview, workspace_id: "flat" });
    show(<JoinFlat code="abc" />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/w/flat"));
    expect(screen.queryByRole("button", { name: "Join flat" })).not.toBeInTheDocument();
  });

  it("explains a dead link", async () => {
    vi.mocked(invites.previewInvite).mockRejectedValue(new api.ApiError(410, "This invite link has expired"));
    show(<JoinFlat code="abc" />);
    expect(await screen.findByText(/This invite link has expired. Ask your flatmate/)).toBeInTheDocument();
  });
});

describe("InvitePanel", () => {
  const link = { code: "abc", expires_at: "2026-12-29T10:00:00Z" };

  it("creates a link to copy, and cancels it only after confirming", async () => {
    vi.mocked(invites.getInvite).mockResolvedValue(null);
    vi.mocked(invites.createInvite).mockResolvedValue(link);
    vi.mocked(invites.cancelInvite).mockResolvedValue(undefined);
    show(<InvitePanel workspaceId="flat" flatName="Tom & Co" showWhatsApp={false} />);

    await userEvent.click(await screen.findByRole("button", { name: "Create invite link" }));
    const url = `${window.location.origin}/invite/abc`;
    expect(await screen.findByLabelText("Invite link")).toHaveValue(url);
    expect(screen.getByText(/until 29 December 2026/)).toBeInTheDocument();
    const share = screen.getByRole("button", { name: "Share on WhatsApp" });
    expect(share).toBeDisabled();
    expect(share).toHaveAccessibleDescription("WhatsApp features will be enabled soon.");
    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(url);

    await userEvent.click(screen.getByRole("button", { name: "Cancel link" }));
    expect(invites.cancelInvite).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel link" }));
    expect(await screen.findByRole("button", { name: "Create invite link" })).toBeInTheDocument();
  });

  it("shares on WhatsApp once that's turned on", async () => {
    vi.mocked(invites.getInvite).mockResolvedValue(link);
    show(<InvitePanel workspaceId="flat" flatName="Tom & Co" showWhatsApp />);
    const share = new URL((await screen.findByRole("link", { name: "Share on WhatsApp" })).getAttribute("href")!);
    expect(share.searchParams.get("text")).toBe(`Join Tom & Co on One Roof: ${window.location.origin}/invite/abc`);
    expect(screen.queryByText(/enabled soon/)).not.toBeInTheDocument();
  });
});
