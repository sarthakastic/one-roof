import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import FlatHomePage from "./page";

const { flat } = vi.hoisted(() => ({ flat: { role: "admin", property_type: "apartment", city: "Bengaluru" } }));
vi.mock("next/navigation", () => ({ useParams: () => ({ workspaceId: "flat" }) }));
vi.mock("@/components/workspaces/queries", () => ({ useWorkspace: () => ({ data: flat }) }));
// Everything below the greeting has its own tests.
vi.mock("@/components/auth/use-me", () => ({ useMe: () => ({ me: null }) }));
vi.mock("@/components/workspaces/history-list", () => ({ HistoryList: () => null }));
vi.mock("@/components/workspaces/past-flats", () => ({ PastFlats: () => null }));

it("takes admins to the invite link", () => {
  flat.role = "admin";
  render(<FlatHomePage />);
  expect(screen.getByRole("link", { name: "Invite flatmates" })).toHaveAttribute("href", "/w/flat/flatmates");
});

it("doesn't offer it to people who can't invite", () => {
  flat.role = "member";
  render(<FlatHomePage />);
  expect(screen.queryByRole("link", { name: "Invite flatmates" })).not.toBeInTheDocument();
});
