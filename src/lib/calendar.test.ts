import { expect, it } from "vitest";

import { addMonths, dateForKey, isDate, itemsByDate, weeksAround, type Calendar, type Filters } from "./calendar";

it("covers a month in whole weeks from Monday", () => {
  const january = weeksAround("2027-01-15", "month");
  expect(january).toHaveLength(5);
  expect([january[0][0], january[4][6]]).toEqual(["2026-12-28", "2027-01-31"]);
  expect(weeksAround("2027-02-28", "month")).toHaveLength(4);
  expect(weeksAround("2027-05-01", "month")).toHaveLength(6);
  expect(weeksAround("2027-01-03", "week")).toEqual([
    ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"],
  ]);
});

it("moves by month without skipping short ones", () => {
  expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  expect(addMonths("2027-01-15", -1)).toBe("2026-12-15");
  expect(addMonths("2026-12-31", 2)).toBe("2027-02-28");
});

it("moves by key", () => {
  const from = (key: string) => dateForKey(key, "2026-12-31"); // a Thursday
  expect(["ArrowRight", "ArrowUp", "Home", "End", "PageDown", "a"].map(from)).toEqual([
    "2027-01-01",
    "2026-12-24",
    "2026-12-28",
    "2027-01-03",
    "2027-01-31",
    null,
  ]);
});

it("only accepts real dates from the address", () => {
  expect(["2026-12-28", "2026-02-30", "soon", null].map(isDate)).toEqual([true, false, false, false]);
});

const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const calendar: Calendar = {
  today: "2026-12-29",
  events: [
    { id: "e", title: "Party", notes: null, date: "2026-12-29", time: null, created_by: rahul, cancelled: false, can_edit: false },
  ],
  turns: [
    { id: "1", chore_id: "bins", title: "Bins", date: "2026-12-28", status: "pending", person: rahul },
    { id: "2", chore_id: null, title: "Old chore", date: "2026-12-28", status: "done", person: asha },
    { id: "3", chore_id: "bins", title: "Bins", date: "2026-12-29", status: "pending", person: null },
  ],
  favors: [{ id: "f", title: "Milk", date: "2026-12-29", time: "17:30:00", status: "accepted", requester: rahul, helper: asha }],
  // Starts before and ends after the days shown.
  trips: [{ id: "t", person: rahul, starts_on: "2026-12-01", ends_on: "2027-01-08", note: "Goa" }],
};
const days = ["2026-12-28", "2026-12-29"];
const see = (filters: Partial<Filters> = {}) =>
  [...itemsByDate(calendar, days, { hidden: [], personId: null, ...filters }, "flat", "asha").values()].map((items) =>
    // Times come with a narrow space before "pm".
    items.map((i) => `${i.title} | ${i.detail}`.replace(/\s/g, " ")),
  );

it("lists everything by day", () => {
  expect(see()).toEqual([
    ["Rahul away | Until 8 Jan · Goa", "Bins | Rahul · Not done", "Old chore | Done by you"],
    ["Rahul away | Until 8 Jan · Goa", "Party | All day", "Milk | 5:30 pm · For Rahul · You will help", "Bins | Unassigned"],
  ]);
  const [, , old] = itemsByDate(calendar, days, { hidden: [], personId: null }, "flat", "asha").get("2026-12-28")!;
  expect(old.href).toBeNull();
});

it("filters by type and person, keeping flat events for everyone", () => {
  expect(see({ hidden: ["chore", "trip"] })).toEqual([[], ["Party | All day", "Milk | 5:30 pm · For Rahul · You will help"]]);
  expect(see({ personId: "asha" })).toEqual([
    ["Old chore | Done by you"],
    ["Party | All day", "Milk | 5:30 pm · For Rahul · You will help"],
  ]);
});
