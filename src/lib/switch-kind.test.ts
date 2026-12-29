import { expect, it } from "vitest";

import type { Draft } from "./quick-add";
import { switchDraft, type SwitchKind } from "./switch-kind";

const today = "2026-12-29"; // a Tuesday
const turned = (to: SwitchKind, over: Partial<Draft>) =>
  switchDraft(
    {
      kind: "favor", title: "Tap", notes: null, date: null, end_date: null, time: null, repeat: "once", interval: 1,
      weekdays: [], people: [], warnings: [], ...over,
    },
    to,
    "me",
    today,
  );

// These match tests/test_switch.py on the server.
it("asks one person or everyone", () => {
  const asked = (people: string[]) => turned("favor", { kind: "chore", repeat: "daily", people }).people;
  expect(asked(["rahul"])).toEqual(["rahul"]);
  expect(asked(["me"])).toEqual([]);
  expect(asked(["me", "rahul"])).toEqual(["rahul"]);
  expect(asked(["rahul", "priya"])).toEqual([]);
});

it("keeps a chore's time in its notes, and finds it again", () => {
  const chore = turned("chore", { kind: "event", date: today, time: "00:05:00", notes: "Bring a ladder" });
  expect(chore).toMatchObject({ notes: "Bring a ladder · At 12:05 am", time: null });
  expect(switchDraft(chore, "event", "me", today)).toMatchObject({ notes: "Bring a ladder", time: "00:05" });
  expect(turned("event", { kind: "chore", notes: "At 9 pm" })).toMatchObject({ notes: null, time: "21:00" });
  expect(turned("event", { kind: "chore", notes: "Meet at 9 pm" })).toMatchObject({ notes: "Meet at 9 pm", time: null });
  expect(turned("chore", { kind: "event", date: today, time: "16:00", notes: "x".repeat(500) }).notes!.length).toBeLessThanOrEqual(500);
});

it("picks a day when the new kind needs one", () => {
  expect(turned("event", {}).date).toBe(today);
  expect(turned("event", { kind: "chore", repeat: "weekly", weekdays: [4] }).date).toBe("2027-01-01");
  expect(turned("favor", { kind: "chore" }).date).toBeNull();
  expect(turned("favor", { kind: "chore", notes: "At 9 pm" }).date).toBe(today);
});

it("words warnings about people for the new kind", () => {
  const warnings = ["A one-time chore can only go to one person.", "Check the date."];
  expect(turned("favor", { kind: "chore", warnings }).warnings).toEqual([
    "You can ask one person or everyone, so this asks everyone.",
    "Check the date.",
  ]);
  expect(turned("event", { kind: "chore", warnings }).warnings).toEqual(["Check the date."]);
});
