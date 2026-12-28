import { Bath, BrushCleaning, ClipboardCheck, CookingPot, Milk, Trash2, Utensils } from "lucide-react";
import { expect, it } from "vitest";

import { choreIcon } from "./chore-icon";

it.each([
  ["Take out the bins", Trash2],
  ["Kachra bahar", Trash2],
  ["Bartan", Utensils],
  ["Clean the bathroom", Bath],
  ["Clean the kitchen", CookingPot],
  ["Jhadu pocha", BrushCleaning],
  ["Doodh lana", Milk],
  // Only whole words count: "combine" isn't a bin.
  ["Combine keys", ClipboardCheck],
])("picks a picture for %s", (title, icon) => {
  expect(choreIcon(title)).toBe(icon);
});
