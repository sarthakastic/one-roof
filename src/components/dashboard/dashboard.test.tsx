import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { ApiError } from "@/lib/api";
import * as api from "@/lib/chores";
import { dashboardOf } from "@/lib/dashboard";
import * as flats from "@/lib/workspaces";

import { Dashboard } from "./dashboard";

vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/chores", { spy: true });
vi.mock("@/lib/workspaces", { spy: true });

const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const today = "2026-12-22";

const titles = { dishes: "Dishes", bins: "Bins", plants: "Plants", water: "Water" };
const turn = (id: string, chore_id: string, due_date: string, over: Partial<api.Turn> = {}): api.Turn => ({
  id,
  chore_id,
  due_date,
  status: "pending",
  assignee: asha,
  covering_for: null,
  suggested: null,
  closed_by: null,
  closed_at: null,
  ...over,
});
const done = (by: api.PersonRef) => ({ status: "done" as const, closed_by: by, closed_at: "2026-12-22T08:00:00Z" });

let board: api.ChoreBoard;

beforeEach(() => {
  board = {
    today,
    chores: Object.entries(titles).map(([id, title]) => ({
      id,
      title,
      notes: null,
      repeat: "daily",
      interval: 1,
      weekdays: [],
      start_date: today,
      people: [],
      can_edit: true,
    })),
    turns: [
      turn("p1", "plants", "2026-12-20", { assignee: rahul }),
      turn("p2", "plants", "2026-12-21", { assignee: rahul }),
      turn("d1", "dishes", today),
      turn("b1", "bins", today, { assignee: null }),
      turn("w1", "water", today, { assignee: rahul, status: "doing" }),
      turn("d2", "dishes", "2026-12-23"),
    ],
  };
  vi.mocked(api.getChoreBoard).mockReset().mockImplementation(async () => structuredClone(board));
  // Plays the server: applies the change and returns the turn.
  vi.mocked(api.updateTurn).mockReset().mockImplementation(async (_flat, id, change) => {
    const i = board.turns.findIndex((t) => t.id === id);
    return (board.turns[i] = api.applyChange(board.turns[i], change, asha));
  });
  vi.mocked(flats.listMembers).mockResolvedValue(
    [asha, rahul].map((p) => ({ ...p, avatar_url: null, role: "member" as const, joined_at: "2026-12-01T00:00:00Z" })),
  );
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
});

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Dashboard flatId="flat" me={asha} />
      <Toaster />
    </QueryClientProvider>,
  );
}
const section = (name: string) => within(screen.getByRole("region", { name }));

it("shows each open chore in one section", async () => {
  show();
  expect(await screen.findByRole("heading", { name: "Your turn today · 1 to do" })).toBeInTheDocument();
  expect(section("Your turn today").getAllByRole("link").map((l) => l.textContent)).toEqual(["Dishes"]);
  expect(section("Overdue").getAllByRole("link").map((l) => l.textContent)).toEqual(["Plants"]);
  expect(section("Up for grabs").getAllByRole("link").map((l) => l.textContent)).toEqual(["Bins"]);
  expect(section("Flat today").getByText("0 of 3 done")).toBeInTheDocument();
  expect(section("Flat today").getByText("Rahul is doing Water")).toBeInTheDocument();
});

it("ticks a chore off, updates the flat's progress and can undo", async () => {
  show();
  await userEvent.click(await screen.findByRole("checkbox", { name: "Dishes, Today" }));
  expect(await screen.findByText("Nothing for you today 🎉")).toBeInTheDocument();
  expect(screen.getByText("Next up: Dishes, tomorrow")).toBeInTheDocument();
  expect(section("Flat today").getByText("1 of 3 done")).toBeInTheDocument();
  expect(section("Flat today").getByRole("list", { name: "Done today" })).toHaveTextContent("You did Dishes");

  await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
  expect(await section("Your turn today").findByRole("checkbox", { name: "Dishes, Today" })).not.toBeChecked();
  await waitFor(() => expect(board.turns.find((t) => t.id === "d1")?.status).toBe("pending"));
});

it("takes a chore nobody has", async () => {
  show();
  await userEvent.click(await screen.findByRole("button", { name: "I'll do it: Bins, Today" }));
  expect(await section("Your turn today").findByText("Bins")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Up for grabs" })).not.toBeInTheDocument();
  expect(await screen.findByText("Bins is yours now")).toBeInTheDocument();
  expect(api.updateTurn).toHaveBeenCalledWith("flat", "b1", { assignee: asha });
});

it("puts a chore back when a flatmate got there first", async () => {
  // A real answer takes a moment. An instant one can remove the first message before it has been drawn.
  vi.mocked(api.updateTurn).mockImplementation(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    throw new ApiError(409, "Someone already marked this as done");
  });
  show();
  await userEvent.click(await screen.findByRole("button", { name: "I'll do it: Bins, Today" }));
  expect(await screen.findByText("Someone already marked this as done")).toBeInTheDocument();
  expect(section("Up for grabs").getByText("Bins")).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText("Bins is yours now")).not.toBeInTheDocument());
});

it("invites a new flat to add its first chore", async () => {
  board = { today, chores: [], turns: [] };
  show();
  expect(await screen.findByRole("link", { name: "Add a chore" })).toHaveAttribute("href", "/w/flat/chores/new");
});

it("puts my missed chores first and unassigned ones up for grabs", () => {
  const { overdue, upForGrabs } = dashboardOf(
    {
      ...board,
      turns: [
        turn("p", "plants", "2026-12-19", { assignee: rahul }),
        turn("d", "dishes", "2026-12-20"),
        turn("d-later", "dishes", "2026-12-21", { assignee: rahul }),
        turn("w", "water", "2026-12-24", { assignee: null }),
        turn("b", "bins", "2026-12-21", { assignee: null }),
      ],
    },
    "asha",
  );
  expect(overdue.map((g) => g.latest.id)).toEqual(["d-later", "p"]);
  expect(upForGrabs.map((t) => t.id)).toEqual(["b", "w"]);
});

it("counts only today's chores, but credits everything done today", () => {
  const { progress, doneBy } = dashboardOf(
    {
      ...board,
      turns: [
        turn("a", "dishes", today, done(rahul)),
        turn("b", "bins", today, { status: "skipped", closed_by: asha }),
        turn("c", "plants", "2026-12-20", done(rahul)),
        turn("d", "water", today),
      ],
    },
    "asha",
  );
  expect(progress).toEqual({ done: 1, total: 2 });
  expect(doneBy.map((d) => [d.person.name, d.turns.map((t) => t.id)])).toEqual([["Rahul", ["a", "c"]]]);
});
