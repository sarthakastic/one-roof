import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { AssistantScreen } from "@/components/assistant/assistant-screen";
import { AwayForm } from "@/components/availability/away-form";
import { NewEvent } from "@/components/calendar/new-event";
import { ChoreEditor } from "@/components/chores/chore-editor";
import { RequestForm } from "@/components/requests/request-form";
import { ApiError } from "@/lib/api";
import * as availability from "@/lib/availability";
import * as assistant from "@/lib/assistant";
import * as chores from "@/lib/chores";
import * as api from "@/lib/quick-add";
import * as requests from "@/lib/requests";
import * as flats from "@/lib/workspaces";

import { QuickAdd } from "./quick-add";

const push = vi.fn();
const replace = vi.fn();
vi.mock("@/components/auth/use-me", () => ({ useMe: () => ({ me: { id: "asha" } }) }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
  useParams: () => ({ workspaceId: "flat" }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/assistant", { spy: true });
vi.mock("@/lib/availability", { spy: true });
vi.mock("@/lib/chores", { spy: true });
vi.mock("@/lib/quick-add", { spy: true });
vi.mock("@/lib/requests", { spy: true });
vi.mock("@/lib/workspaces", { spy: true });

const today = "2026-12-28";
const draft = (over: Partial<api.Draft>): api.Draft => ({
  kind: "favor",
  title: "",
  notes: null,
  date: null,
  end_date: null,
  time: null,
  repeat: "once",
  interval: 1,
  weekdays: [],
  people: [],
  warnings: [],
  ...over,
});

let client: QueryClient;

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  push.mockReset();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.mocked(api.quickAdd).mockReset();
  vi.mocked(chores.getChoreBoard).mockResolvedValue({ today, chores: [], turns: [] });
  vi.mocked(requests.listRequests).mockResolvedValue({ today, requests: [] });
  vi.mocked(availability.getAvailability).mockResolvedValue({ today, people: [] });
  vi.mocked(flats.listMembers).mockResolvedValue(
    ["Asha", "Rahul"].map((name) => ({
      user_id: name.toLowerCase(),
      name,
      avatar_url: null,
      role: "member" as const,
      joined_at: "2026-12-01T00:00:00Z",
    })),
  );
});

const show = (ui: React.ReactNode) => render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
const box = () => screen.getByLabelText("Quick add with AI");

/** Types a sentence that the server reads as `result`. */
async function add(result: Partial<api.Draft>) {
  vi.mocked(api.quickAdd).mockResolvedValue(draft(result));
  const { unmount } = show(<QuickAdd flatId="flat" />);
  await userEvent.type(box(), "  something {Enter}");
  expect(api.quickAdd).toHaveBeenCalledWith("flat", "something");
  await waitFor(() => expect(push).toHaveBeenCalled());
  unmount();
}

it("opens the favor form filled in, once", async () => {
  await add({ title: "Pick up my parcel", date: "2026-12-29", time: "17:00:00", people: ["rahul"], warnings: ["Look here."] });
  expect(push).toHaveBeenCalledWith("/w/flat/requests/new");

  const { unmount } = show(<RequestForm flatId="flat" myId="asha" />);
  expect(await screen.findByLabelText("What do you need?")).toHaveValue("Pick up my parcel");
  expect(screen.getByLabelText(/Needed by/)).toHaveValue("2026-12-29");
  expect(screen.getByLabelText(/^Time/)).toHaveValue("17:00");
  expect(screen.getByRole("radio", { name: "Rahul" })).toBeChecked();
  expect(screen.getByText(/Filled in for you/)).toBeInTheDocument();
  expect(screen.getByText("Look here.")).toBeInTheDocument();
  unmount();

  show(<RequestForm flatId="flat" myId="asha" />);
  expect(await screen.findByLabelText("What do you need?")).toHaveValue("");
  expect(screen.queryByText(/Filled in for you/)).not.toBeInTheDocument();
});

it("fills in a repeating chore", async () => {
  await add({ kind: "chore", title: "Clean the kitchen", repeat: "weekly", interval: 2, weekdays: [6], people: ["rahul"] });
  expect(push).toHaveBeenCalledWith("/w/flat/chores/new");
  show(<ChoreEditor />);
  expect(await screen.findByLabelText("What needs doing?")).toHaveValue("Clean the kitchen");
  expect(screen.getByRole("radio", { name: "Weekly" })).toBeChecked();
  expect(screen.getByLabelText("Repeat every")).toHaveValue(2);
  expect(screen.getByRole("checkbox", { name: "Sun" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Rahul" })).toBeChecked();
  // No day was given, so it starts today.
  expect(screen.getByLabelText("Starting")).toHaveValue(today);
});

it("fills in an event", async () => {
  await add({ kind: "event", title: "Plumber visit", date: "2026-12-30", time: "16:00:00" });
  expect(push).toHaveBeenCalledWith("/w/flat/calendar/new");
  show(<NewEvent flatId="flat" />);
  expect(screen.getByLabelText("What's happening?")).toHaveValue("Plumber visit");
  expect(screen.getByLabelText("Date")).toHaveValue("2026-12-30");
  expect(screen.getByLabelText(/^Time/)).toHaveValue("16:00");
});

it("fills in days away", async () => {
  await add({ kind: "away", date: "2027-01-03", end_date: "2027-01-07", notes: "Going home" });
  expect(push).toHaveBeenCalledWith("/w/flat/away");
  show(<AwayForm flatId="flat" myId="asha" />);
  expect(await screen.findByLabelText("First day away")).toHaveValue("2027-01-03");
  expect(screen.getByLabelText("Last day away")).toHaveValue("2027-01-07");
  expect(screen.getByLabelText(/^Note/)).toHaveValue("Going home");
});

it("carries what's in a form to another one, with changes made by hand", async () => {
  await add({ title: "Tap", date: "2026-12-29", time: "17:00:00", people: ["rahul"] });
  const favor = show(<RequestForm flatId="flat" myId="asha" />);
  await userEvent.type(await screen.findByLabelText("What do you need?"), " leaking");
  await userEvent.click(screen.getByRole("button", { name: "Make it a chore" }));
  expect(replace).toHaveBeenLastCalledWith("/w/flat/chores/new");
  favor.unmount();

  const chore = show(<ChoreEditor />);
  expect(await screen.findByLabelText("What needs doing?")).toHaveValue("Tap leaking");
  expect(screen.getByRole("radio", { name: "One time" })).toBeChecked();
  expect(screen.getByLabelText("Due on")).toHaveValue("2026-12-29");
  expect(screen.getByRole("checkbox", { name: "Rahul" })).toBeChecked();
  expect(screen.getByLabelText(/^Notes/)).toHaveValue("At 5:00 pm");
  await userEvent.click(screen.getByRole("button", { name: "Make it an event" }));
  expect(replace).toHaveBeenLastCalledWith("/w/flat/calendar/new");
  chore.unmount();

  show(<NewEvent flatId="flat" />);
  expect(screen.getByLabelText("What's happening?")).toHaveValue("Tap leaking");
  expect(screen.getByLabelText(/^Time/)).toHaveValue("17:00");
  expect(screen.getByLabelText(/^Notes/)).toHaveValue("");
});

it("leaves a draft for another form alone", async () => {
  await add({ kind: "event", title: "Plumber visit" });
  show(<RequestForm flatId="flat" myId="asha" />);
  expect(await screen.findByLabelText("What do you need?")).toHaveValue("");
});

it("hands commands and questions to the assistant", async () => {
  vi.mocked(api.quickAdd).mockResolvedValue(draft({ kind: null }));
  vi.mocked(assistant.askAssistant).mockResolvedValue({ text: "Sure.", sources: [], proposals: [], today });
  const { unmount } = show(<QuickAdd flatId="flat" />);
  await userEvent.type(box(), "bartan ho gaye{Enter}");
  await waitFor(() => expect(push).toHaveBeenCalledWith("/w/flat/assistant"));
  unmount();
  expect(assistant.askAssistant).toHaveBeenCalledWith(
    "flat", [{ role: "user", text: "bartan ho gaye" }], expect.any(Function), expect.any(AbortSignal),
  );
  show(<AssistantScreen flatId="flat" me={{ user_id: "asha", name: "Asha" }} />);
  expect(screen.getByText("bartan ho gaye")).toBeInTheDocument();
  expect(await screen.findByText("Sure.")).toBeInTheDocument();
});

it("explains what it can't add and keeps the text", async () => {
  vi.mocked(api.quickAdd).mockResolvedValue(draft({ kind: null, warnings: ["You can only add days away for yourself."] }));
  show(<QuickAdd flatId="flat" />);
  await userEvent.type(box(), "hello{Enter}");
  expect(await screen.findByRole("alert")).toHaveTextContent("only add days away for yourself");
  expect(box()).toHaveValue("hello");
  expect(push).not.toHaveBeenCalled();
  await userEvent.type(box(), "!");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("shows the server's reason when it fails, and can be tried again", async () => {
  vi.mocked(api.quickAdd).mockRejectedValue(new ApiError(503, "Quick add is busy right now."));
  show(<QuickAdd flatId="flat" />);
  await userEvent.type(box(), "buy milk{Enter}");
  expect(await screen.findByRole("alert")).toHaveTextContent("busy right now");
  expect(screen.getByRole("button", { name: "Go" })).toBeEnabled();
});

it("doesn't send an empty sentence", async () => {
  show(<QuickAdd flatId="flat" />);
  expect(screen.getByRole("button", { name: "Go" })).toBeDisabled();
  await userEvent.type(box(), "   {Enter}");
  expect(api.quickAdd).not.toHaveBeenCalled();
});
