import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { draftKey } from "@/components/quick-add/use-draft";
import { ApiError, apiStream } from "@/lib/api";
import type { Proposal, TurnProposal } from "@/lib/assistant";
import * as calendar from "@/lib/calendar";
import * as chores from "@/lib/chores";
import type { Draft } from "@/lib/quick-add";
import * as requests from "@/lib/requests";

import { AssistantScreen } from "./assistant-screen";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/api", { spy: true });
vi.mock("@/lib/calendar", { spy: true });
vi.mock("@/lib/chores", { spy: true });
vi.mock("@/lib/requests", { spy: true });

const today = "2026-12-28";
const asha = { user_id: "asha", name: "Asha" };
const rahul = { user_id: "rahul", name: "Rahul" };
const turn = (over: Partial<chores.Turn> = {}): chores.Turn => ({
  id: "t1",
  chore_id: "c1",
  due_date: today,
  status: "pending",
  assignee: rahul,
  covering_for: null,
  suggested: null,
  closed_by: null,
  closed_at: null,
  ...over,
});
const done = turn({ status: "done", closed_by: asha, closed_at: "2026-12-28T10:00:00Z" });
const move = (over: Partial<TurnProposal> = {}): TurnProposal => ({
  type: "turn", title: "Wash the dishes", turn: turn(), to: "done", status: "done", give: false, assignee: null, ...over,
});
const draft = (over: Partial<Draft>, people = [] as chores.PersonRef[]): Proposal => ({
  type: "draft",
  people,
  draft: {
    kind: "favor", title: "Buy milk", notes: null, date: null, end_date: null, time: null, repeat: "once", interval: 1,
    weekdays: [], people: people.map((p) => p.user_id), warnings: [], ...over,
  },
});

let client: QueryClient;
beforeEach(() => {
  push.mockReset();
  client = new QueryClient();
  Element.prototype.scrollIntoView = vi.fn();
  for (const f of [apiStream, chores.getChoreBoard, chores.updateTurn, chores.createChore, requests.createRequest, requests.changeRequest, calendar.createEvent])
    vi.mocked(f as typeof apiStream).mockReset();
});

const board = (...turns: chores.Turn[]) => vi.mocked(chores.getChoreBoard).mockResolvedValue({ today, chores: [], turns });
const show = () =>
  render(
    <QueryClientProvider client={client}>
      <AssistantScreen flatId="flat" me={asha} />
    </QueryClientProvider>,
  );

/** Says something that the assistant answers with these cards. */
async function say(...proposals: Proposal[]) {
  vi.mocked(apiStream).mockResolvedValueOnce({ text: "", sources: [], proposals, today });
  await userEvent.type(screen.getByLabelText("Your message"), "do it{Enter}");
  await screen.findAllByRole("button", { name: "No" });
}
const tap = (name: string) => userEvent.click(screen.getByRole("button", { name }));

it("moves a card only after approval, and undoes it", async () => {
  board(turn());
  vi.mocked(chores.updateTurn).mockResolvedValueOnce(done).mockResolvedValueOnce(turn());
  show();
  await say(move());
  expect(screen.getByRole("region", { name: "Wash the dishes: To do → Done · Today" })).toBeInTheDocument();
  expect(chores.updateTurn).not.toHaveBeenCalled();
  await tap("Approve");
  expect(await screen.findByText("Saved")).toBeInTheDocument();
  expect(chores.updateTurn).toHaveBeenCalledWith("flat", "t1", { status: "done" });
  await waitFor(() => expect(screen.getByText("Saved")).toHaveFocus());

  board(done);
  await tap("Undo");
  expect(await screen.findByText("Undone")).toBeInTheDocument();
  expect(chores.updateTurn).toHaveBeenLastCalledWith("flat", "t1", { status: "pending", assignee: rahul });
});

it("doesn't overwrite what a flatmate changed in the meantime", async () => {
  board(turn({ status: "done", closed_by: rahul }));
  show();
  await say(move({ to: "doing", status: "doing" }));
  await tap("Approve");
  expect(await screen.findByRole("alert")).toHaveTextContent("changed since");
  expect(chores.updateTurn).not.toHaveBeenCalled();
});

it("says who got there first, without an undo", async () => {
  board(turn());
  vi.mocked(chores.updateTurn).mockResolvedValue({ ...done, closed_by: rahul });
  show();
  await say(move());
  await tap("Approve");
  expect(await screen.findByText("Rahul got there first")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
});

it("hands a chore over", async () => {
  board(turn());
  vi.mocked(chores.updateTurn).mockResolvedValue(turn({ assignee: null }));
  show();
  await say(move({ to: null, status: null, give: true }));
  expect(screen.getByText("Rahul → Anyone · Today")).toBeInTheDocument();
  await tap("Approve");
  await screen.findByText("Saved");
  expect(chores.updateTurn).toHaveBeenCalledWith("flat", "t1", { assignee: null });
});

it("changes a favor and shows the server's reason when it can't", async () => {
  const request = { id: "r1", title: "Buy milk", requester: rahul } as requests.FavorRequest;
  vi.mocked(requests.changeRequest).mockRejectedValueOnce(new ApiError(409, "Kabir is already helping with this")).mockResolvedValueOnce(request);
  show();
  await say({ type: "favor", request, action: "accept" });
  await tap("Approve");
  expect(await screen.findByRole("alert")).toHaveTextContent("Kabir is already helping");
  await tap("Approve");
  expect(await screen.findByText("Saved")).toBeInTheDocument();
  expect(requests.changeRequest).toHaveBeenCalledWith("flat", "r1", "accept");
});

it("adds a favor, a chore and an event", async () => {
  vi.mocked(requests.createRequest).mockResolvedValue({} as requests.FavorRequest);
  vi.mocked(chores.createChore).mockResolvedValue({} as chores.Chore);
  vi.mocked(calendar.createEvent).mockResolvedValue({} as calendar.FlatEvent);
  show();
  await say(
    draft({ date: "2026-12-29", time: "18:00:00" }, [rahul]),
    draft({ kind: "chore", title: "Mop", repeat: "weekly", weekdays: [6] }),
    draft({ kind: "event", title: "Plumber", date: "2026-12-29" }),
  );
  expect(screen.getByText("Ask for a favor · Rahul · Tomorrow · 6:00 pm")).toBeInTheDocument();
  expect(screen.getByText("New chore · Anyone · Every week on Sun")).toBeInTheDocument();
  for (const button of screen.getAllByRole("button", { name: "Approve" })) await userEvent.click(button);
  await waitFor(() => expect(screen.getAllByText("Saved")).toHaveLength(3));
  expect(requests.createRequest).toHaveBeenCalledWith("flat", {
    title: "Buy milk", notes: null, needed_by: "2026-12-29", needed_time: "18:00", asked_id: "rahul",
  });
  expect(chores.createChore).toHaveBeenCalledWith("flat", expect.objectContaining({ title: "Mop", start_date: today, weekdays: [6] }));
  expect(calendar.createEvent).toHaveBeenCalledWith("flat", { title: "Plumber", notes: null, date: "2026-12-29", time: null });
});

it("switches a card to another kind, keeping what it knows", async () => {
  vi.mocked(chores.createChore).mockResolvedValue({} as chores.Chore);
  show();
  await say(draft({ title: "Fix the tap", date: "2026-12-29", time: "16:00:00" }, [rahul]));
  await tap("Make it an event");
  expect(screen.getByText("New event · Tomorrow · 4:00 pm")).toBeInTheDocument();
  // The person is still known, though events have none.
  await tap("Make it a chore");
  expect(screen.getByText("New chore · Rahul · Tomorrow")).toBeInTheDocument();
  await tap("Make it a favor");
  expect(screen.getByText("Ask for a favor · Rahul · Tomorrow · 4:00 pm")).toBeInTheDocument();
  await tap("Make it a chore");
  await tap("Approve");
  await screen.findByText("Saved");
  expect(requests.createRequest).not.toHaveBeenCalled();
  expect(chores.createChore).toHaveBeenCalledWith("flat", {
    title: "Fix the tap", notes: "At 4:00 pm", repeat: "once", interval: 1, weekdays: [], people: ["rahul"], start_date: "2026-12-29",
  });
  expect(screen.queryByRole("button", { name: "Make it a favor" })).not.toBeInTheDocument();
});

it("doesn't offer that for changes to existing things or days away", async () => {
  show();
  await say(move(), draft({ kind: "away", date: today }));
  expect(screen.queryByRole("group", { name: /^Not/ })).not.toBeInTheDocument();
});

it("opens the form when something needs a look first", async () => {
  show();
  await say(draft({ kind: "event", title: "Plumber" }), draft({ kind: "away", title: "Goa", date: today, end_date: today }));
  expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
  await userEvent.click(screen.getAllByRole("button", { name: "Finish in the form" })[1]);
  expect(push).toHaveBeenCalledWith("/w/flat/away");
  expect(client.getQueryData<Draft>(draftKey("flat"))?.title).toBe("Goa");
  expect(screen.getByText("Opened in the form")).toBeInTheDocument();
});

it("tells the assistant what became of the cards", async () => {
  show();
  await say(move());
  await tap("No");
  expect(within(screen.getByRole("log")).getByText("Not changed")).toBeInTheDocument();
  await say(move());
  const { messages } = JSON.parse(vi.mocked(apiStream).mock.lastCall![1]!.body as string);
  expect(messages[1]).toEqual({ role: "assistant", text: "[Card: Wash the dishes. To do → Done · Today. turned down]" });
});

it("keeps an approval made while the next answer was on its way", async () => {
  board(turn());
  vi.mocked(chores.updateTurn).mockResolvedValue(done);
  show();
  await say(move());
  let finish!: (value: unknown) => void;
  vi.mocked(apiStream).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await userEvent.type(screen.getByLabelText("Your message"), "who is home?{Enter}");
  await tap("Approve");
  await screen.findByText("Saved");
  finish({ text: "Everyone.", sources: [], proposals: [], today });
  await screen.findByText("Everyone.");
  expect(screen.getByText("Saved")).toBeInTheDocument();
});
