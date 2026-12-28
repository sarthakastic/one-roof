import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import * as api from "@/lib/notifications";

import { NotificationBell } from "./notification-bell";
import { NotificationList } from "./notification-list";
import { useRefreshOnNews } from "./queries";

vi.mock("@/lib/notifications", { spy: true });

const note = (id: number, action: string, data = {}, over: Partial<api.AppNotification> = {}): api.AppNotification => ({
  id,
  workspace_id: "flat",
  action,
  data: { actor_name: "Rahul", workspace_name: "Sunrise", title: "Milk", ...data },
  created_at: "2026-12-20T08:00:00Z",
  read_at: null,
  ...over,
});

let queryClient: QueryClient;
let unread: number;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  unread = 2;
  vi.mocked(api.countUnread).mockReset().mockImplementation(async () => ({ count: unread }));
  vi.mocked(api.markRead).mockReset().mockImplementation(async () => ({ count: (unread = 0) }));
});

const show = (ui: React.ReactNode) => render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);

it("opening the list clears the bell but keeps new ones marked", async () => {
  vi.mocked(api.listNotifications).mockResolvedValue({
    items: [
      note(3, "request.asked_you"),
      note(2, "chore.given", { title: "Bins", chore_id: "c1" }, { workspace_id: "other", data: { actor_name: "Rahul", workspace_name: "Lake View", title: "Bins", chore_id: "c1" } }),
      note(1, "request.done", {}, { read_at: "2026-12-20T09:00:00Z" }),
    ],
    next_cursor: null,
  });
  show(
    <>
      <NotificationBell flatId="flat" />
      <NotificationList flatId="flat" />
    </>,
  );
  const links = await screen.findAllByRole("link", { name: /Milk|Bins/ });
  expect(links.map((l) => l.getAttribute("href"))).toEqual(["/w/flat/requests", "/w/other/chores/c1", "/w/flat/requests"]);
  expect(links[0]).toHaveTextContent("New: Rahul asked you: “Milk”");
  expect(links[1]).toHaveTextContent("Lake View · ");
  expect(links[2]).not.toHaveTextContent("New:");

  await waitFor(() => expect(screen.getByRole("link", { name: "Notifications" })).toBeInTheDocument());
  expect(vi.mocked(api.markRead).mock.calls.map(([id]) => id)).toEqual([3]);
  expect(links[0]).toHaveTextContent("New:");
});

it("reloads the flat only when something new arrives", async () => {
  function Probe() {
    useRefreshOnNews("flat");
    return <NotificationBell flatId="flat" />;
  }
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  show(<Probe />);
  expect(await screen.findByRole("link", { name: "Notifications, 2 new" })).toBeInTheDocument();
  expect(invalidate).not.toHaveBeenCalled();

  unread = 3;
  await queryClient.refetchQueries({ queryKey: ["notifications", "unread"] });
  await screen.findByRole("link", { name: "Notifications, 3 new" });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["workspace", "flat"] });
});

it.each([
  ["request.needs_someone", { member_name: "Asha" }, "Asha still needs a hand: “Milk”"],
  ["request.closed_on_leaving", { member_name: "Priya" }, "Priya left the flat, so “Milk” is no longer needed"],
  ["member.removed", {}, "Rahul removed you from Sunrise"],
  ["something.new", {}, "Something changed in Sunrise"],
])("describes %s", (action, data, expected) => {
  expect(api.describeNotification(note(1, action, data))).toBe(expected);
});
