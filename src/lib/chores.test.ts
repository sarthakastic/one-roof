import { describe, expect, it } from "vitest";

import {
  applyChange,
  describePeople,
  describeRepeat,
  countUnassigned,
  dueLabel,
  groupByDate,
  groupTurns,
  moveTo,
  stageOf,
  undoOf,
  weekdayOf,
  type Repeat,
  type Stage,
  type Turn,
} from "./chores";

const today = "2026-12-22"; // a Tuesday

const rule = (repeat: Repeat, over = {}) =>
  describeRepeat({ repeat, interval: 1, weekdays: [], start_date: today, ...over });

it("describes schedules in plain words", () => {
  expect(rule("once")).toBe("One time, on 22 December");
  expect(rule("daily")).toBe("Every day");
  expect(rule("daily", { interval: 3 })).toBe("Every 3 days");
  expect(rule("weekly", { weekdays: [0, 3] })).toBe("Every week on Mon, Thu");
  expect(rule("weekly", { weekdays: [0, 1, 2, 3, 4, 5, 6] })).toBe("Every day");
  expect(rule("monthly", { interval: 2 })).toBe("Every 2 months on the 22nd");
  expect(rule("monthly", { start_date: "2026-12-11" })).toBe("Every month on the 11th");
  expect(rule("monthly", { start_date: "2026-12-31" })).toBe("Every month on the 31st, or the last day");
});

it("describes who does it", () => {
  expect(describePeople([])).toBe("Unassigned");
  expect(describePeople(["Asha"])).toBe("Asha");
  expect(describePeople(["Asha", "Rahul"])).toBe("Asha → Rahul, then back to Asha");
});

it("labels due dates by the flat's today", () => {
  expect(weekdayOf(today)).toBe(1);
  expect(dueLabel(today, today)).toBe("Today");
  expect(dueLabel("2026-12-21", today)).toBe("Yesterday");
  expect(dueLabel("2026-12-23", today)).toBe("Tomorrow");
  expect(dueLabel("2026-12-26", today)).toBe("Saturday");
  expect(dueLabel("2027-01-04", today)).toContain("2027");
});

const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const turn = (id: string, due_date: string, over: Partial<Turn> = {}): Turn => ({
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

describe("moving turns", () => {
  const now = turn("now", today);
  const late = turn("late", "2026-12-20");
  const later = turn("later", "2026-12-24");

  it("lands where it was dropped, from every stage", () => {
    for (const start of [now, late, later]) {
      for (const from of ["todo", "doing", "done"] as Stage[]) {
        const first = moveTo(from, start, today);
        const placed = first ? applyChange(start, first, asha) : start;
        expect(stageOf(placed, today)).toBe(from);
        for (const to of ["upcoming", "todo", "doing", "done"] as Stage[]) {
          const change = moveTo(to, placed, today);
          if (to === from || (to === "upcoming" && start !== later)) expect(change).toBeNull();
          else expect(stageOf(applyChange(placed, change!, asha), today)).toBe(to);
        }
      }
    }
  });

  it("gives a started turn to whoever started it, and undoes that", () => {
    const started = applyChange(now, { status: "doing" }, rahul);
    expect(started.assignee).toEqual(rahul);
    expect(applyChange(started, undoOf(now, "rahul")!, rahul)).toEqual(now);
  });

  it("won't undo reopening someone else's work", () => {
    const done = applyChange(now, { status: "done" }, rahul);
    expect(undoOf(done, "asha")).toBeNull();
    expect(undoOf(done, "rahul")).toEqual({ status: "done" });
  });
});

describe("groupTurns", () => {
  const board = {
    today,
    chores: [],
    turns: [
      turn("a", "2026-12-20"),
      turn("b", "2026-12-21"),
      turn("c", today, { assignee: rahul }),
      turn("d", "2026-12-23"),
      turn("e", "2026-12-24"),
      turn("f", today, { chore_id: "bins", status: "done", closed_by: rahul }),
    ],
  };

  it("puts the latest miss first and shows one upcoming turn per chore", () => {
    const groups = groupTurns(board);
    expect(groups.overdue.map((g) => [g.latest.id, g.older.map((t) => t.id)])).toEqual([["b", ["a"]]]);
    expect(groups.dueToday.map((t) => t.id)).toEqual(["c"]);
    expect(groups.upcoming.map((t) => t.id)).toEqual(["d"]);
    expect(groups.finished.map((t) => t.id)).toEqual(["f"]);
  });

  it("keeps started turns and ones pulled forward out of the date groups", () => {
    const groups = groupTurns({
      ...board,
      turns: [
        turn("a", "2026-12-20", { status: "doing" }),
        turn("b", "2026-12-23", { status: "todo" }),
        turn("c", "2026-12-24", { chore_id: "bins" }),
        turn("d", "2026-12-21", { status: "todo" }),
      ],
    });
    expect(groups.doing.map((t) => t.id)).toEqual(["a"]);
    expect(groups.dueToday.map((t) => t.id)).toEqual(["b"]);
    expect(groups.upcoming.map((t) => t.id)).toEqual(["c"]);
    expect(groups.overdue.map((g) => g.latest.id)).toEqual(["d"]);
  });

  it("doesn't refill Upcoming when a turn is moved ahead", () => {
    const next = turn("fri", "2026-12-25", { assignee: null });
    const after = turn("next-fri", "2027-01-01", { assignee: null });
    const upcoming = (first: Turn, onlyFor?: null) =>
      groupTurns({ ...board, turns: [first, after] }, onlyFor).upcoming.map((t) => t.id);
    expect(upcoming(next)).toEqual(["fri"]);
    for (const status of ["todo", "doing", "done"] as const) {
      const moved = applyChange(next, { status }, asha);
      expect(upcoming(moved)).toEqual([]);
      // Starting it assigns it, so it leaves this filter, but still counts.
      expect(upcoming(moved, null)).toEqual([]);
    }
    expect(upcoming(applyChange(next, { status: "skipped" }, asha))).toEqual(["next-fri"]);
  });

  it("finds open turns nobody has taken, counting a chore's misses once", () => {
    const free = { assignee: null };
    const flat = {
      ...board,
      turns: [
        turn("a", "2026-12-20", free),
        turn("b", "2026-12-21", free),
        turn("c", today, free),
        turn("d", today),
        turn("e", today, { ...free, status: "done", closed_by: asha }),
        turn("f", "2026-12-23", free),
      ],
    };
    const groups = groupTurns(flat, null);
    expect(groups.overdue.map((g) => g.latest.id)).toEqual(["b"]);
    expect(groups.dueToday.map((t) => t.id)).toEqual(["c"]);
    expect(groups.finished).toEqual([]);
    expect(countUnassigned(flat)).toBe(3);
  });

  it("puts board cards under dates, earliest first", () => {
    const cards = [
      turn("later", "2026-12-24"),
      turn("now", today),
      turn("b", "2026-12-21"),
      turn("a", "2026-12-19"),
      turn("next", "2026-12-23"),
    ];
    expect(groupByDate(cards, today).map((g) => [g.label, g.turns.map((t) => t.id)])).toEqual([
      ["Overdue", ["a", "b"]],
      ["Today", ["now"]],
      ["Tomorrow", ["next"]],
      ["Thursday", ["later"]],
    ]);
    const done = turn("x", "2026-12-19", { status: "done", closed_by: asha });
    expect(groupByDate([done], today)).toEqual([{ label: "Finished today", overdue: false, turns: [done] }]);
  });

  it("filters to one person, crediting whoever did the work", () => {
    const groups = groupTurns(board, "rahul");
    expect(groups.overdue).toEqual([]);
    expect(groups.dueToday.map((t) => t.id)).toEqual(["c"]);
    expect(groups.finished.map((t) => t.id)).toEqual(["f"]);
  });
});
