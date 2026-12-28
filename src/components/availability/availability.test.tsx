import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { Dashboard } from "@/components/dashboard/dashboard";
import { Toaster } from "@/components/ui/sonner";
import * as api from "@/lib/availability";
import * as chores from "@/lib/chores";
import * as flats from "@/lib/workspaces";

import { AwayForm } from "./away-form";
import { MyAvailability } from "./my-availability";
import { WhoIsAround } from "./who-is-around";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/availability", { spy: true });
vi.mock("@/lib/chores", { spy: true });
vi.mock("@/lib/workspaces", { spy: true });

const today = "2026-12-28"; // a Monday
const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const person = (who: chores.PersonRef, over: Partial<api.PersonAvailability> = {}): api.PersonAvailability => ({
  ...who,
  status: null,
  message: null,
  until: null,
  away: [],
  ...over,
});
const turn = (id: string, due_date: string, over: Partial<chores.Turn> = {}): chores.Turn => ({
  id,
  chore_id: "dishes",
  due_date,
  status: "pending",
  assignee: asha,
  covering_for: null,
  suggested: null,
  closed_by: null,
  closed_at: null,
  ...over,
});

let people: api.PersonAvailability[];
let turns: chores.Turn[];

beforeEach(() => {
  replace.mockReset();
  people = [person(asha), person(rahul)];
  turns = [];
  vi.mocked(api.getAvailability).mockReset().mockImplementation(async () => ({ today, people }));
  vi.mocked(chores.getChoreBoard).mockReset().mockImplementation(async () => ({
    today,
    turns,
    chores: [
      { id: "dishes", title: "Dishes", notes: null, repeat: "daily", interval: 1, weekdays: [], start_date: today, people: [], can_edit: true },
    ],
  }));
  vi.mocked(flats.listMembers).mockResolvedValue([]);
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
});

const show = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {ui}
      <Toaster />
    </QueryClientProvider>,
  );

it("describes people, with being away first", () => {
  const trip = { id: "1", starts_on: "2026-12-27", ends_on: "2026-12-31", note: "Goa" };
  const label = (over: Partial<api.PersonAvailability>) => api.describePerson(person(asha, over), today)?.label;
  expect(label({ away: [trip], status: "busy" })).toBe("Away until Thursday");
  expect(label({ away: [{ ...trip, ends_on: today }] })).toBe("Away today");
  expect(label({ away: [{ ...trip, starts_on: "2026-12-30" }], status: "dnd" })).toBe("Do not disturb");
  expect(label({})).toBeUndefined();
  const until = new Date(2026, 11, 28, 20, 30).toISOString();
  const busy = person(asha, { status: "busy", until });
  expect(api.describePerson(busy, today, new Date(2026, 11, 28, 9))?.label).toMatch(/^Busy until 8:30\spm$/);
});

it("shows on Home who is away", async () => {
  people = [person(asha), person(rahul, { away: [{ id: "1", starts_on: today, ends_on: "2026-12-29", note: "Goa" }] })];
  show(<WhoIsAround flatId="flat" myId="asha" />);
  const link = await screen.findByRole("link");
  expect(link).toHaveTextContent("1 of 2 aroundRahul: Away until tomorrow · Goa");
  // One window each, and only the person at home has theirs lit.
  const lit = (initial: string) => within(link).getByText(initial).previousElementSibling?.classList.contains("fill-background");
  expect([lit("A"), lit("R")]).toEqual([true, false]);
});

it("says on Home when the day's chores are done", async () => {
  turns = [turn("t", today)];
  const { unmount } = show(<WhoIsAround flatId="flat" myId="asha" />);
  expect(await screen.findByText("2 people live here")).toBeInTheDocument();
  expect(screen.queryByText("Today's chores are all done.")).not.toBeInTheDocument();
  unmount();

  turns = [turn("t", today, { status: "done", closed_by: asha, closed_at: "2026-12-28T08:00:00Z" })];
  show(<WhoIsAround flatId="flat" myId="asha" />);
  expect(await screen.findByText("Today's chores are all done.")).toBeInTheDocument();
});

it("saves a status with a message", async () => {
  vi.mocked(api.setPresence).mockImplementation(async (_flat, data) => {
    people = [person(asha, data), person(rahul)];
    return { today, people };
  });
  show(<MyAvailability flatId="flat" myId="asha" />);
  await userEvent.click(await screen.findByRole("button", { name: "Set a status" }));
  await userEvent.click(screen.getByRole("radio", { name: "Do not disturb" }));
  await userEvent.click(screen.getByRole("radio", { name: "Until I change it" }));
  await userEvent.type(screen.getByRole("textbox", { name: /Message/ }), "Sleeping");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("button", { name: "Change status" })).toBeInTheDocument();
  expect(api.setPresence).toHaveBeenCalledWith("flat", { status: "dnd", message: "Sleeping", until: null });
  expect(screen.getByRole("region", { name: "Your status" })).toHaveTextContent("Do not disturb · Sleeping");
});

it("previews which chores need cover and saves the trip", async () => {
  turns = [
    turn("1", "2026-12-29"),
    turn("2", "2026-12-30", { assignee: rahul }),
    turn("3", "2026-12-31"),
    turn("4", "2027-01-05"),
  ];
  vi.mocked(api.addAway).mockImplementation(async () => ({ today, people }));
  show(<AwayForm flatId="flat" myId="asha" />);
  await userEvent.click(await screen.findByRole("button", { name: "Save" }));
  expect(screen.getByLabelText("First day away")).toHaveAccessibleDescription("Pick a date");

  fireEvent.change(screen.getByLabelText("First day away"), { target: { value: "2026-12-29" } });
  fireEvent.change(screen.getByLabelText("Last day away"), { target: { value: "2027-01-02" } });
  expect(screen.getByText("2 turns to cover: Dishes")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/w/flat/flatmates"));
  expect(api.addAway).toHaveBeenCalledWith("flat", {
    starts_on: "2026-12-29",
    ends_on: "2027-01-02",
    note: null,
    cover_chores: true,
  });
});

it("asks to cover a whole chore at once, apart from what's up for grabs", async () => {
  const freed = { assignee: null, covering_for: rahul };
  turns = [
    turn("1", "2026-12-28", { ...freed, suggested: asha }),
    turn("2", "2026-12-30", { ...freed, suggested: asha }),
    turn("3", "2026-12-29", freed),
  ];
  vi.mocked(chores.answerCover).mockImplementation(async (_flat, ids) => {
    turns = turns.map((t) => (ids.includes(t.id) ? { ...t, assignee: asha, suggested: null } : t));
  });
  show(<Dashboard flatId="flat" me={asha} />);
  const asks = within(await screen.findByRole("region", { name: "Can you cover?" }));
  expect(asks.getByText(/Rahul is away/)).toHaveTextContent("Rahul is away · Today; Wednesday");
  expect(within(screen.getByRole("region", { name: "Up for grabs" })).getAllByRole("listitem")).toHaveLength(1);

  await userEvent.click(asks.getByRole("button", { name: "I'll cover all 2: Dishes" }));
  expect(await screen.findByText("Today · You, covering for Rahul")).toBeInTheDocument();
  expect(chores.answerCover).toHaveBeenCalledWith("flat", ["1", "2"], true);
  expect(screen.queryByRole("region", { name: "Can you cover?" })).not.toBeInTheDocument();
});

it("says who a turn belongs to", () => {
  const free = { assignee: null, covering_for: rahul };
  expect(chores.describeWho(turn("1", today, { assignee: null }), "asha")).toBe("Unassigned");
  expect(chores.describeWho(turn("1", today, free), "asha")).toBe("Rahul is away");
  expect(chores.describeWho(turn("1", today, { ...free, suggested: asha }), "rahul")).toBe("You're away, asked Asha");
  const back = chores.applyChange(turn("1", today, { ...free, suggested: asha }), { assignee: rahul }, rahul);
  expect([back.covering_for, back.suggested]).toEqual([null, null]);
});
