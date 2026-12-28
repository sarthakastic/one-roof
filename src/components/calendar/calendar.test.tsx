import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import * as availability from "@/lib/availability";
import * as api from "@/lib/calendar";
import * as flats from "@/lib/workspaces";

import { CalendarScreen } from "./calendar-screen";
import { EventDetails } from "./event-details";
import { NewEvent } from "./new-event";

const replace = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/availability", { spy: true });
vi.mock("@/lib/calendar", { spy: true });
vi.mock("@/lib/workspaces", { spy: true });

const today = "2026-12-28"; // a Monday
const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const party: api.FlatEvent = {
  id: "party",
  title: "Party",
  notes: "Bring chairs",
  date: "2027-01-02",
  time: "20:00:00",
  created_by: asha,
  cancelled: false,
  can_edit: true,
};

beforeEach(() => {
  search = `date=${today}`;
  replace.mockReset();
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  vi.mocked(api.getCalendar).mockReset().mockImplementation(async () => ({
    today,
    events: [party],
    turns: [{ id: "1", chore_id: "bins", title: "Bins", date: today, status: "pending", person: rahul }],
    favors: [],
    trips: [],
  }));
  vi.mocked(api.getEvent).mockReset().mockImplementation(async () => party);
  vi.mocked(availability.getAvailability).mockResolvedValue({ today, people: [] });
  vi.mocked(flats.listMembers).mockResolvedValue([]);
});

const show = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {ui}
      <Toaster />
    </QueryClientProvider>,
  );
const day = (name: RegExp) => screen.findByRole("button", { name });

it("shows the chosen day, and tapping another changes it", async () => {
  show(<CalendarScreen flatId="flat" myId="asha" />);
  expect(await day(/28 December 2026, 1 item/)).toHaveAttribute("aria-current", "date");
  expect(within(screen.getByRole("region", { name: "Today" })).getByRole("link", { name: /Bins/ })).toHaveAttribute(
    "href",
    "/w/flat/chores/bins",
  );
  await userEvent.click(await day(/2 January 2027/));
  const saturday = within(await screen.findByRole("region", { name: "Saturday" }));
  expect(await saturday.findByRole("link", { name: /Party/ })).toHaveAttribute("href", "/w/flat/calendar/party");
  expect(saturday.getByRole("link", { name: "Add event" })).toHaveAttribute("href", "/w/flat/calendar/new?date=2027-01-02");
  expect(window.location.search).toBe("?date=2027-01-02");
});

it("moves between days and months with the keyboard", async () => {
  show(<CalendarScreen flatId="flat" myId="asha" />);
  (await day(/28 December 2026, 1 item/)).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(await day(/Monday,? 4 January 2027/)).toHaveFocus();
  expect(screen.getByRole("heading", { name: "January 2027" })).toBeInTheDocument();
  await userEvent.keyboard("{ArrowUp}{ArrowRight}");
  expect(await day(/29 December 2026/)).toHaveFocus();
  // Only the chosen day is a Tab stop.
  expect(within(screen.getByRole("grid")).getAllByRole("button").filter((b) => b.tabIndex === 0)).toHaveLength(1);
});

it("filters by type and switches to a week", async () => {
  show(<CalendarScreen flatId="flat" myId="asha" />);
  await day(/28 December 2026, 1 item/);
  await userEvent.click(screen.getByRole("checkbox", { name: "Chores" }));
  expect(screen.getByText("Nothing here with these filters.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("radio", { name: "Week" }));
  expect(screen.getByRole("heading", { name: "28 Dec – 3 Jan" })).toBeInTheDocument();
  expect(screen.getAllByRole("gridcell")).toHaveLength(7);
  expect(api.getCalendar).toHaveBeenLastCalledWith("flat", "2026-12-28", "2027-01-03");
});

it("adds an event on the day it was opened from", async () => {
  search = "date=2027-01-02";
  vi.mocked(api.createEvent).mockReset().mockResolvedValue(party);
  show(<NewEvent flatId="flat" />);
  await userEvent.click(screen.getByRole("button", { name: "Add event" }));
  expect(screen.getByLabelText("What's happening?")).toHaveAccessibleDescription("Say what's happening");
  await userEvent.type(screen.getByLabelText("What's happening?"), "Party");
  fireEvent.change(screen.getByLabelText(/Time/), { target: { value: "20:00" } });
  await userEvent.click(screen.getByRole("button", { name: "Add event" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/w/flat/calendar?date=2027-01-02"));
  expect(api.createEvent).toHaveBeenCalledWith("flat", { title: "Party", date: "2027-01-02", time: "20:00", notes: null });
});

it("edits and cancels an event", async () => {
  let saved = party;
  vi.mocked(api.getEvent).mockImplementation(async () => saved);
  vi.mocked(api.updateEvent).mockImplementation(async (_flat, _id, data) => (saved = { ...party, ...data }));
  vi.mocked(api.cancelEvent).mockResolvedValue(undefined);
  show(<EventDetails flatId="flat" eventId="party" myId="asha" />);
  await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByLabelText(/Time/), { target: { value: "" } });
  await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText(/^Saturday,? 2 January 2027$/)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Cancel event" }));
  await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel event" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/w/flat/calendar?date=2027-01-02"));
  expect(api.cancelEvent).toHaveBeenCalledWith("flat", "party");
});

it("only offers changes to people who can make them", async () => {
  vi.mocked(api.getEvent).mockResolvedValue({ ...party, cancelled: true, can_edit: false });
  show(<EventDetails flatId="flat" eventId="party" myId="rahul" />);
  expect(await screen.findByText("This event was cancelled")).toBeInTheDocument();
  expect(screen.getByText("Added by Asha")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
});
