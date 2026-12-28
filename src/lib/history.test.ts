import { describe, expect, it } from "vitest";

import { describeActivity, groupByDay } from "./history";
import type { HistoryItem } from "./workspaces";

const item = (action: string, data = {}, extra: Partial<HistoryItem> = {}): HistoryItem => ({
  id: 1,
  actor_id: "asha",
  action,
  data: { actor_name: "Asha", ...data },
  created_at: "2026-12-22T10:00:00Z",
  ...extra,
});

describe("describeActivity", () => {
  it.each([
    [item("workspace.created", { workspace_name: "Sunrise" }), "Asha created Sunrise"],
    [item("member.removed", { member_id: "rahul", member_name: "Rahul" }), "Asha removed Rahul from the flat"],
    [item("member.role_changed", { member_id: "rahul", member_name: "Rahul", role: "admin" }), "Asha made Rahul an admin"],
    [item("member.role_changed", { member_id: "asha", member_name: "Asha", role: "member" }), "Asha stepped down as admin"],
    [
      item("workspace.updated", {
        changes: { name: { from: "A", to: "B" }, property_type: { from: "pg", to: "house" }, address: {} },
      }),
      "Asha renamed the flat to B, changed the type to House and updated the address",
    ],
    [item("chore.created", { title: "Bins" }), "Asha added the chore Bins"],
    [
      item("chore.updated", { title: "Wash up", old_title: "Dishes", changes: ["title", "schedule", "people"] }),
      "Asha renamed the chore Dishes to Wash up and changed the schedule and people",
    ],
    [item("chore.updated", { title: "Bins", changes: ["notes"] }), "Asha changed the notes for Bins"],
    [item("chore.done", { title: "Bins" }), "Asha did Bins"],
    [item("chore.done", { title: "Bins", member_id: "rahul", member_name: "Rahul" }), "Asha did Bins for Rahul"],
    [item("chore.started", { title: "Bins" }), "Asha started Bins"],
    [item("chore.reopened", { title: "Bins", was: "skipped" }), "Asha marked Bins as not skipped"],
    [item("chore.reassigned", { title: "Bins" }), "Asha left Bins for anyone to do"],
    [item("chore.reassigned", { title: "Bins", member_id: "asha", member_name: "Asha" }), "Asha took over Bins"],
    [
      item("chore.handed_over", { member_id: "rahul", member_name: "Rahul", titles: ["Bins", "Dishes"] }),
      "Rahul's chores were passed on: Bins and Dishes",
    ],
    [item("request.created", { title: "Buy milk" }), "Asha asked for a favor: “Buy milk”"],
    [
      item("request.created", { title: "Buy milk", member_id: "rahul", member_name: "Rahul" }),
      "Asha asked Rahul: “Buy milk”",
    ],
    [item("request.done", { title: "Buy milk", member_id: "rahul", member_name: "Rahul" }), "Asha said Rahul did “Buy milk”"],
    [
      item("request.closed_out", { member_id: "rahul", member_name: "Rahul", cancelled: ["Key"], reopened: ["Milk", "Eggs"] }),
      "Rahul's requests were closed: “Key”, and someone else is needed for “Milk” and “Eggs”",
    ],
    [
      item("request.closed_out", { member_id: "rahul", member_name: "Rahul", cancelled: [], reopened: ["Milk"] }),
      "Someone else is needed for “Milk”",
    ],
    [
      item("chore.covered", { title: "Bins", member_id: "rahul", member_name: "Rahul", count: 3 }),
      "Asha offered to cover Bins for Rahul (3 turns)",
    ],
    [
      item("chore.cover_declined", { title: "Bins", member_id: "rahul", member_name: "Rahul", count: 1 }),
      "Asha can't cover Bins for Rahul",
    ],
    [item("away.added", { starts_on: "2026-12-30", ends_on: "2027-01-02" }), "Asha will be away 30 Dec – 2 Jan"],
    [item("away.cancelled", { starts_on: "2027-01-03", ends_on: "2027-01-03" }), "Asha won't be away 3 Jan after all"],
    [item("away.ended_early", { starts_on: "2027-01-03", ends_on: "2027-01-08" }), "Asha came back early (was away 3 – 8 Jan)"],
    [item("event.added", { title: "Party", date: "2027-01-02", time: "20:00" }), expect.stringMatching(/^Asha added “Party” for 2 Jan, 8:00\spm$/)],
    [item("event.cancelled", { title: "Party", date: "2027-01-02", time: null }), "Asha cancelled “Party” (2 Jan)"],
    [
      item("event.updated", { title: "Dinner", old_title: "Party", date: "2027-01-03", time: null, changes: ["title", "date"] }),
      "Asha renamed “Party” to “Dinner” and moved it to 3 Jan",
    ],
    [item("something.new"), "Asha made a change"],
  ])("describes %#", (entry, expected) => {
    expect(describeActivity(entry, "someone-else")).toEqual(expected);
  });

  it("says you when it's about the reader", () => {
    expect(describeActivity(item("member.left"), "asha")).toBe("You left the flat");
    const removed = item("member.removed", { member_id: "rahul", member_name: "Rahul" });
    expect(describeActivity(removed, "rahul")).toBe("Asha removed you from the flat");
  });
});

it("groups entries by local day", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  const items = ["2026-12-22T10:00:00Z", "2026-12-22T01:00:00Z", "2026-12-21T10:00:00Z", "2026-12-01T10:00:00Z"].map(
    (created_at, id) => item("member.joined", {}, { id, created_at }),
  );
  expect(groupByDay(items, now).map((g) => [g.label, g.items.length])).toEqual([
    ["Today", 2],
    ["Yesterday", 1],
    ["1 December 2026", 1],
  ]);
});
