import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { FlatNav } from "./flat-nav";

vi.mock("next/navigation", () => ({ usePathname: () => "/w/flat/history" }));

it.each(["bar", "sidebar"] as const)("offers every screen in the %s", (variant) => {
  render(<FlatNav workspaceId="flat" variant={variant} />);
  expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual([
    "Home", "Chores", "Calendar", "Requests", "Flatmates", "Ask AI", "History", "Settings",
    ...(variant === "sidebar" ? ["My account"] : []),
  ]);
  expect(screen.getByRole("link", { current: "page" })).toHaveTextContent("History");
});
