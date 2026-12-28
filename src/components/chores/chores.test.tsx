import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { ApiError } from "@/lib/api";
import * as api from "@/lib/chores";
import { getChoresView } from "@/lib/chores-view";
import * as flats from "@/lib/workspaces";

import { ChoresScreen } from "./chores-screen";
import { ChoreForm } from "./chore-form";

vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/chores", { spy: true });
vi.mock("@/lib/workspaces", { spy: true });

const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const today = "2026-12-22";

const chore = (id: string, title: string): api.Chore => ({
  id,
  title,
  notes: null,
  repeat: "daily",
  interval: 1,
  weekdays: [],
  start_date: today,
  people: [asha, rahul],
  can_edit: true,
});
const turn = (id: string, chore_id: string, due_date: string, assignee: api.PersonRef | null): api.Turn => ({
  id,
  chore_id,
  due_date,
  status: "pending",
  assignee,
  covering_for: null,
  suggested: null,
  closed_by: null,
  closed_at: null,
});

function show(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      {ui}
      <Toaster />
    </QueryClientProvider>,
  );
}

let board: api.ChoreBoard;

beforeEach(() => {
  localStorage.clear();
  vi.mocked(api.getChoreBoard).mockReset().mockImplementation(async () => structuredClone(board));
  vi.mocked(api.updateTurn).mockReset();
  vi.mocked(flats.listMembers).mockResolvedValue(
    [asha, rahul].map((p) => ({ ...p, avatar_url: null, role: "member" as const, joined_at: "2026-12-01T00:00:00Z" })),
  );
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  board = {
    today,
    chores: [chore("dishes", "Dishes"), chore("bins", "Bins")],
    turns: [
      turn("d0", "dishes", "2026-12-20", rahul),
      turn("d1", "dishes", "2026-12-21", rahul),
      turn("d2", "dishes", today, asha),
      turn("b2", "bins", today, null),
      turn("d3", "dishes", "2026-12-23", rahul),
    ],
  };
});

const section = (name: string) => within(screen.getByRole("region", { name }));

describe("ChoresScreen", () => {
  it("ticks a chore off straight away, before the server answers", async () => {
    let answer!: (turn: api.Turn) => void;
    vi.mocked(api.updateTurn).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    show(<ChoresScreen flatId="flat" me={asha} />);

    await userEvent.click(await screen.findByRole("checkbox", { name: "Dishes, Today" }));
    const done = await waitFor(() => section("Finished today").getByRole("checkbox", { name: "Dishes, Today" }));
    expect(done).toBeChecked();
    expect(section("Finished today").getByText("Done by you")).toBeInTheDocument();
    expect(api.updateTurn).toHaveBeenCalledWith("flat", "d2", { status: "done" });

    board.turns[2] = { ...board.turns[2], status: "done", closed_by: asha, closed_at: "2026-12-22T10:00:00Z" };
    answer(board.turns[2]);
    await waitFor(() => expect(api.getChoreBoard).toHaveBeenCalledTimes(2));
    expect(section("Finished today").getByRole("button", { name: "Undo Dishes" })).toBeInTheDocument();
  });

  it("puts the turn back and explains when saving fails", async () => {
    vi.mocked(api.updateTurn).mockRejectedValue(new ApiError(409, "Someone already marked this as skipped"));
    show(<ChoresScreen flatId="flat" me={asha} />);
    await userEvent.click(await screen.findByRole("checkbox", { name: "Bins, Today" }));
    expect(await screen.findByText("Someone already marked this as skipped")).toBeInTheDocument();
    expect(section("Today").getByRole("checkbox", { name: "Bins, Today" })).not.toBeChecked();
  });

  it("tucks away earlier misses", async () => {
    show(<ChoresScreen flatId="flat" me={asha} />);
    await screen.findByRole("region", { name: "Overdue" });
    expect(section("Overdue").getAllByRole("checkbox")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Dishes: show 1 earlier" }));
    expect(section("Overdue").getAllByRole("checkbox")).toHaveLength(2);
  });

  it("filters to my chores", async () => {
    show(<ChoresScreen flatId="flat" me={asha} />);
    await userEvent.click(await screen.findByRole("radio", { name: "Mine" }));
    expect(screen.queryByRole("region", { name: "Overdue" })).not.toBeInTheDocument();
    expect(section("Today").getAllByRole("checkbox")).toHaveLength(1);
  });

  it("filters to unassigned chores, in the list and on the board", async () => {
    show(<ChoresScreen flatId="flat" me={asha} />);
    await userEvent.click(await screen.findByRole("radio", { name: "Unassigned 1" }));
    expect(screen.getAllByRole("checkbox").map((c) => c.getAttribute("aria-label"))).toEqual(["Bins, Today"]);
    expect(section("Today").getByText("Today · Unassigned")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Board" }));
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Upcoming 0", "To do 1", "Doing 0", "Done 0"]);
  });

  it("counts what's left today and marks one-time chores", async () => {
    board.chores[1].repeat = "once";
    show(<ChoresScreen flatId="flat" me={asha} />);
    expect(await screen.findByRole("heading", { name: "Today · 2 to do" })).toBeInTheDocument();
    expect(screen.getAllByText("One time")).toHaveLength(1);
    await userEvent.click(screen.getByRole("radio", { name: "Board" }));
    expect(section("To do").getAllByText("One time")).toHaveLength(1);
  });

  it("gives a turn to someone else", async () => {
    vi.mocked(api.updateTurn).mockImplementation(
      async () => (board.turns[2] = { ...board.turns[2], assignee: rahul }),
    );
    show(<ChoresScreen flatId="flat" me={asha} />);
    await userEvent.click(await screen.findByRole("button", { name: "More for Dishes, Today" }));
    const menu = within(await screen.findByRole("menu"));
    expect(menu.queryByRole("menuitem", { name: "You" })).not.toBeInTheDocument();
    await userEvent.click(menu.getByRole("menuitem", { name: "Rahul" }));
    expect(api.updateTurn).toHaveBeenCalledWith("flat", "d2", { assignee: rahul });
    expect(await screen.findByText("Today · Rahul")).toBeInTheDocument();
  });

  it("invites people to add the first chore", async () => {
    board = { today, chores: [], turns: [] };
    show(<ChoresScreen flatId="flat" me={asha} />);
    expect(await screen.findByText("No chores yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a chore" })).toHaveAttribute("href", "/w/flat/chores/new");
  });
});

describe("board layout", () => {
  const openBoard = async () => {
    show(<ChoresScreen flatId="flat" me={asha} />);
    await userEvent.click(await screen.findByRole("radio", { name: "Board" }));
  };
  // Plays the server: applies the change and returns the turn.
  const serve = () =>
    vi.mocked(api.updateTurn).mockImplementation(async (_flat, id, change) => {
      const i = board.turns.findIndex((t) => t.id === id);
      return (board.turns[i] = api.applyChange(board.turns[i], change, asha));
    });

  it("counts each stage and remembers the layout", async () => {
    await openBoard();
    // The missed turns share one card.
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Upcoming 1", "To do 3", "Doing 0", "Done 0"]);
    const late = within(section("To do").getByRole("list", { name: "Overdue" }));
    expect(late.getByText("Missed 2 times")).toBeInTheDocument();
    expect(within(section("To do").getByRole("list", { name: "Today" })).getByText("Bins")).toBeInTheDocument();
    expect(section("Upcoming").getByRole("list", { name: "Tomorrow" })).toBeInTheDocument();
    expect(getChoresView()).toBe("board");
  });

  it("starts someone else's turn, then undoes it", async () => {
    serve();
    await openBoard();
    await userEvent.click(section("Upcoming").getByRole("button", { name: "Start early: Dishes, Tomorrow" }));
    expect(await section("Doing").findByText("You")).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));
    expect(await section("Upcoming").findByText("Rahul")).toBeInTheDocument();
    await waitFor(() =>
      expect(api.updateTurn).toHaveBeenLastCalledWith("flat", "d3", { status: "pending", assignee: rahul }),
    );
  });

  it("offers only the stages a turn can move to", async () => {
    serve();
    await openBoard();
    await userEvent.click(section("To do").getByRole("button", { name: "More for Bins, Today" }));
    const menu = within(await screen.findByRole("menu"));
    expect(menu.getByRole("menuitem", { name: "Doing" })).toBeInTheDocument();
    expect(menu.queryByRole("menuitem", { name: "Upcoming" })).not.toBeInTheDocument();
    await userEvent.click(menu.getByRole("menuitem", { name: "Done" }));
    expect(await section("Done").findByText("Bins")).toBeInTheDocument();
  });
});

describe("ChoreForm", () => {
  const onSubmit = vi.fn();
  const form = (initial?: api.ChoreInput) =>
    show(
      <ChoreForm
        initial={initial}
        flatmates={[asha, rahul]}
        today={today}
        submitLabel="Add chore"
        busy={false}
        onSubmit={onSubmit}
      />,
    );
  const submit = () => userEvent.click(screen.getByRole("button", { name: "Add chore" }));
  beforeEach(() => void onSubmit.mockReset());

  it("keeps the order people were picked in", async () => {
    form();
    await userEvent.type(screen.getByLabelText("What needs doing?"), " Kitchen ");
    await userEvent.click(screen.getByRole("checkbox", { name: "Rahul" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Asha" }));
    expect(screen.getByRole("status")).toHaveTextContent("Every week on TueRahul → Asha, then back to Rahul");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({
      title: "Kitchen",
      notes: null,
      repeat: "weekly",
      interval: 1,
      weekdays: [1],
      start_date: today,
      people: ["rahul", "asha"],
    });
  });

  it("gives a one-off chore to one person only", async () => {
    form();
    await userEvent.type(screen.getByLabelText("What needs doing?"), "Fix tap");
    await userEvent.click(screen.getByRole("checkbox", { name: "Asha" }));
    await userEvent.click(screen.getByRole("radio", { name: "One time" }));
    expect(screen.queryByRole("group", { name: "How often?" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "Rahul" }));
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ repeat: "once", weekdays: [], people: ["rahul"] }));
  });

  it("can go back to unassigned", async () => {
    form({ ...chore("dishes", "Dishes"), people: ["asha", "rahul"] });
    expect(screen.getByRole("checkbox", { name: "Unassigned" })).not.toBeChecked();
    await userEvent.click(screen.getByRole("checkbox", { name: "Unassigned" }));
    expect(screen.getByRole("status")).toHaveTextContent("Unassigned");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ people: [] }));
  });

  it("keeps the frequency when switching to one time and back", async () => {
    form();
    await userEvent.click(screen.getByRole("radio", { name: "Monthly" }));
    await userEvent.click(screen.getByRole("radio", { name: "One time" }));
    expect(screen.getByRole("status")).toHaveTextContent("One time, on 22 December");
    await userEvent.click(screen.getByRole("radio", { name: "Repeats" }));
    expect(screen.getByRole("radio", { name: "Monthly" })).toBeChecked();
  });

  it("points out what's missing", async () => {
    form();
    await userEvent.click(screen.getByRole("checkbox", { name: "Tue" }));
    fireEvent.change(screen.getByLabelText("Starting"), { target: { value: "2026-12-01" } });
    await submit();
    expect(screen.getByLabelText("What needs doing?")).toHaveFocus();
    expect(screen.getByText("Pick at least one day")).toBeInTheDocument();
    expect(screen.getByText("Pick today or a later date")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets an old chore keep its start date", async () => {
    form({ ...chore("dishes", "Dishes"), start_date: "2026-01-05", people: [] });
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ start_date: "2026-01-05", people: [] }));
  });
});
