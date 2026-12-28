import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { ApiError } from "@/lib/api";
import * as api from "@/lib/requests";
import * as flats from "@/lib/workspaces";

import { RequestForm } from "./request-form";
import { RequestsForMe } from "./requests-for-me";
import { RequestsScreen } from "./requests-screen";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/requests", { spy: true });
vi.mock("@/lib/workspaces", { spy: true });

const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const priya = { user_id: "priya", name: "Priya" };
const today = "2026-12-27";

const favor = (id: string, over: Partial<api.FavorRequest> = {}): api.FavorRequest => ({
  id,
  title: id,
  notes: null,
  needed_by: null,
  needed_time: null,
  status: "open",
  requester: rahul,
  asked: null,
  helper: null,
  created_at: "2026-12-27T08:00:00Z",
  closed_at: null,
  ...over,
});

let requests: api.FavorRequest[];

beforeEach(() => {
  replace.mockReset();
  requests = [];
  vi.mocked(api.listRequests).mockReset().mockImplementation(async () => structuredClone({ today, requests }));
  // Plays the server, for Asha.
  vi.mocked(api.changeRequest).mockReset().mockImplementation(async (_flat, id, action) => {
    const i = requests.findIndex((r) => r.id === id);
    const changes: Record<api.RequestAction, Partial<api.FavorRequest>> = {
      accept: { status: "accepted", helper: asha },
      decline: { asked: null },
      release: { status: "open", helper: null, asked: null },
      done: { status: "done", closed_at: "2026-12-27T09:00:00Z" },
      cancel: { status: "cancelled", closed_at: "2026-12-27T09:00:00Z" },
      reopen: { status: requests[i].helper ? "accepted" : "open", closed_at: null },
    };
    return (requests[i] = { ...requests[i], ...changes[action] });
  });
  vi.mocked(flats.listMembers).mockResolvedValue(
    [asha, rahul, priya].map((p) => ({ ...p, avatar_url: null, role: "member" as const, joined_at: "2026-12-01T00:00:00Z" })),
  );
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
});

function show(ui: React.ReactNode = <RequestsScreen flatId="flat" myId="asha" />) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {ui}
      <Toaster />
    </QueryClientProvider>,
  );
}
const section = (name: string) => within(screen.getByRole("region", { name }));
const button = (name: string) => screen.getByRole("button", { name });

it("puts each request in one section with the right actions", async () => {
  requests = [
    favor("Key", { asked: asha, needed_by: "2026-12-26" }),
    favor("Milk", { needed_by: today, needed_time: "17:30:00" }),
    favor("Eggs", { status: "accepted", helper: asha }),
    favor("Parcel", { status: "accepted", helper: priya }),
    favor("Charger", { requester: asha, asked: rahul }),
    favor("Rice", { status: "done", helper: priya, closed_at: "2026-12-26T09:00:00Z" }),
  ];
  show();
  expect(await screen.findByRole("region", { name: "Asked of you" })).toHaveTextContent("Was needed yesterday");
  expect(section("Asked of you").getAllByRole("button").map((b) => b.textContent)).toEqual(["I'll do it", "I can't"]);
  expect(screen.getByRole("region", { name: "Need a hand" })).toHaveTextContent(
    /Rahul · Asked everyone · Needed today, 5:30\spm/,
  );
  expect(section("You're helping").getAllByRole("button").map((b) => b.textContent)).toEqual([
    "Mark as done",
    "Can't do it after all",
  ]);
  expect(section("Already taken").queryByRole("button")).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "You asked" })).toHaveTextContent("You · Asked Rahul");
  expect(section("Closed in the last 2 weeks").queryByRole("button")).not.toBeInTheDocument();
});

it("takes a request, finishes it and undoes that", async () => {
  requests = [favor("Milk")];
  show();
  await userEvent.click(await screen.findByRole("button", { name: "I'll do it: Milk" }));
  expect(await screen.findByText("Thanks! Rahul knows you're on it")).toBeInTheDocument();
  await userEvent.click(button("Mark as done: Milk"));
  expect(await screen.findByText("“Milk” is done 🎉")).toBeInTheDocument();
  expect(section("Closed in the last 2 weeks").getByText("Milk")).toBeInTheDocument();

  await userEvent.click(button("Undo"));
  expect(await screen.findByRole("region", { name: "You're helping" })).toHaveTextContent("Milk");
  expect(requests[0].status).toBe("accepted");
});

it("says who got there first and reloads", async () => {
  requests = [favor("Milk")];
  show();
  vi.mocked(api.changeRequest).mockImplementation(async () => {
    requests = [favor("Milk", { status: "accepted", helper: priya })];
    throw new ApiError(409, "Priya is already helping with this");
  });
  await userEvent.click(await screen.findByRole("button", { name: "I'll do it: Milk" }));
  expect(await screen.findByText("Priya is already helping with this")).toBeInTheDocument();
  expect(await screen.findByRole("region", { name: "Already taken" })).toHaveTextContent("Priya is on it");
});

it("shows up to three waiting favors on Home, and nothing when there are none", async () => {
  requests = [favor("a"), favor("b"), favor("c"), favor("d", { asked: asha }), favor("mine", { requester: asha })];
  show(<RequestsForMe flatId="flat" myId="asha" />);
  const home = within(await screen.findByRole("region", { name: "Favors" }));
  expect(home.getAllByRole("button", { name: /I'll do it/ })).toHaveLength(3);
  expect(home.getByRole("button", { name: "I'll do it: d" })).toBeInTheDocument();
  expect(home.getByRole("link", { name: "1 more in Requests" })).toHaveAttribute("href", "/w/flat/requests");
});

it("asks one flatmate", async () => {
  vi.mocked(api.createRequest).mockResolvedValue(favor("Milk", { requester: asha, asked: rahul }));
  show(<RequestForm flatId="flat" myId="asha" />);
  await userEvent.click(await screen.findByRole("button", { name: "Ask" }));
  expect(screen.getByRole("textbox", { name: "What do you need?" })).toHaveAccessibleDescription("Say what you need");
  expect(api.createRequest).not.toHaveBeenCalled();

  expect(screen.getAllByRole("radio").map((r) => r.closest("label")?.textContent)).toEqual(["Everyone", "Rahul", "Priya"]);
  await userEvent.type(screen.getByRole("textbox", { name: "What do you need?" }), " Milk ");
  await userEvent.click(screen.getByRole("radio", { name: "Rahul" }));
  await userEvent.click(screen.getByRole("button", { name: "Ask" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/w/flat/requests"));
  expect(api.createRequest).toHaveBeenCalledWith("flat", {
    title: "Milk",
    notes: null,
    needed_by: null,
    needed_time: null,
    asked_id: "rahul",
  });
});

it("needs a date before a time", async () => {
  vi.mocked(api.createRequest).mockReset().mockResolvedValue(favor("Milk", { requester: asha }));
  show(<RequestForm flatId="flat" myId="asha" />);
  await userEvent.type(await screen.findByRole("textbox", { name: "What do you need?" }), "Milk");
  fireEvent.change(screen.getByLabelText(/^Time/), { target: { value: "17:30" } });
  await userEvent.click(screen.getByRole("button", { name: "Ask" }));
  expect(screen.getByLabelText(/^Needed by/)).toHaveAccessibleDescription("Pick a date for that time");
  expect(api.createRequest).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText(/^Needed by/), { target: { value: today } });
  await userEvent.click(screen.getByRole("button", { name: "Ask" }));
  expect(api.createRequest).toHaveBeenCalledWith(
    "flat",
    expect.objectContaining({ needed_by: today, needed_time: "17:30" }),
  );
});
