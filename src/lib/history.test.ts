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
    [item("something.new"), "Asha made a change"],
  ])("describes %#", (entry, expected) => {
    expect(describeActivity(entry, "someone-else")).toBe(expected);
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
