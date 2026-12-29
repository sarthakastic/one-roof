import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiError, apiStream } from "@/lib/api";
import type { AssistantAnswer, AssistantEvent } from "@/lib/assistant";

import { AssistantScreen } from "./assistant-screen";

vi.mock("@/lib/api", { spy: true });
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

let client: QueryClient;
const answer = (text: string, sources: AssistantAnswer["sources"] = []): AssistantAnswer => ({
  text,
  sources,
  proposals: [],
  today: "2026-12-28",
});

beforeEach(() => {
  client = new QueryClient();
  vi.mocked(apiStream).mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});

const show = (flatId = "flat") =>
  render(
    <QueryClientProvider client={client}>
      <AssistantScreen flatId={flatId} me={{ user_id: "asha", name: "Asha" }} />
    </QueryClientProvider>,
  );
const box = () => screen.getByLabelText("Your message");
const log = () => within(screen.getByRole("log"));
/** What the last request sent. */
const sent = () => JSON.parse(vi.mocked(apiStream).mock.lastCall![1]!.body as string).messages;

it("answers a suggested question and links to where to check", async () => {
  vi.mocked(apiStream).mockResolvedValue(answer("Priya is home.", ["calendar", "flatmates"]));
  show();
  await userEvent.click(screen.getByRole("button", { name: "Who's home this weekend?" }));
  expect(await log().findByText("Priya is home.")).toBeInTheDocument();
  expect(log().getByText("Who's home this weekend?")).toBeInTheDocument();
  expect(vi.mocked(apiStream).mock.lastCall![0]).toBe("/workspaces/flat/assistant/stream");
  expect(screen.getByRole("link", { name: "Calendar" })).toHaveAttribute("href", "/w/flat/calendar");
  expect(screen.getByRole("link", { name: "Flatmates" })).toHaveAttribute("href", "/w/flat/flatmates");
  expect(screen.queryByRole("list", { name: "Things to ask" })).not.toBeInTheDocument();
  expect(box()).toHaveFocus();
});

it("sends the chat along with a follow-up", async () => {
  vi.mocked(apiStream).mockResolvedValueOnce(answer("Priya.", ["calendar"])).mockResolvedValueOnce(answer("Kabir."));
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  await log().findByText("Priya.");
  expect(box()).toHaveValue("");
  await userEvent.type(box(), "  and tomorrow? {Enter}");
  await log().findByText("Kabir.");
  expect(sent()).toEqual([
    { role: "user", text: "who is home?" },
    { role: "assistant", text: "Priya." },
    { role: "user", text: "and tomorrow?" },
  ]);
});

it("only sends the end of a long chat, starting with a question", async () => {
  vi.mocked(apiStream).mockResolvedValue(answer("Yes."));
  show();
  for (let i = 1; i <= 7; i++) {
    await userEvent.type(box(), `q${i}{Enter}`);
    await waitFor(() => expect(log().getAllByText("Yes.")).toHaveLength(i));
  }
  expect(sent()).toHaveLength(9);
  expect(sent()[0]).toEqual({ role: "user", text: "q3" });
});

it("waits for one answer at a time", async () => {
  let finish!: (value: AssistantAnswer) => void;
  vi.mocked(apiStream).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  show();
  await userEvent.type(box(), "first{Enter}");
  expect(log().getByText("AI is working on it…")).toBeInTheDocument();
  await userEvent.type(box(), "second{Enter}");
  expect(apiStream).toHaveBeenCalledTimes(1);
  expect(box()).toHaveValue("second");
  finish(answer("Done."));
  await log().findByText("Done.");
  expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
});

it("explains a failure and tries the same question again", async () => {
  vi.mocked(apiStream).mockRejectedValueOnce(new ApiError(503, "The assistant is busy right now.")).mockResolvedValueOnce(answer("Hi."));
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  expect(await screen.findByRole("alert")).toHaveTextContent("busy right now");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  await log().findByText("Hi.");
  expect(sent()).toEqual([{ role: "user", text: "who is home?" }]);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("replaces a failed question when another is asked", async () => {
  vi.mocked(apiStream).mockRejectedValueOnce(new ApiError(502, "Didn't work.")).mockResolvedValueOnce(answer("Hi."));
  show();
  await userEvent.type(box(), "first{Enter}");
  await screen.findByRole("alert");
  await userEvent.type(box(), "second{Enter}");
  await log().findByText("Hi.");
  expect(sent()).toEqual([{ role: "user", text: "second" }]);
});

it("keeps the chat when the screen is reopened, separately for each flat", async () => {
  vi.mocked(apiStream).mockResolvedValue(answer("Priya."));
  const { unmount } = show();
  await userEvent.type(box(), "who is home?{Enter}");
  await log().findByText("Priya.");
  unmount();
  const other = show("other");
  expect(screen.queryByText("Priya.")).not.toBeInTheDocument();
  other.unmount();
  show();
  expect(log().getByText("Priya.")).toBeInTheDocument();
});

it("is still working after leaving and coming back", async () => {
  let finish!: (value: AssistantAnswer) => void;
  vi.mocked(apiStream).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  const { unmount } = show();
  await userEvent.type(box(), "who is home?{Enter}");
  unmount();
  show();
  expect(log().getByText("AI is working on it…")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  finish(answer("Priya."));
  expect(await log().findByText("Priya.")).toBeInTheDocument();
});

it("starts a new chat, and ignores a late answer to the old one", async () => {
  let finish!: (value: AssistantAnswer) => void;
  vi.mocked(apiStream).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  await userEvent.click(screen.getByRole("button", { name: "New chat" }));
  finish(answer("Too late."));
  expect(await screen.findByRole("list", { name: "Things to ask" })).toBeInTheDocument();
  expect(screen.queryByText("Too late.")).not.toBeInTheDocument();
  expect(screen.queryByText("AI is working on it…")).not.toBeInTheDocument();
});

it("shows answers as plain text", async () => {
  vi.mocked(apiStream).mockResolvedValue(answer('<img src="x"> [link](https://evil.test)'));
  show();
  await userEvent.type(box(), "hi{Enter}");
  expect(await log().findByText('<img src="x"> [link](https://evil.test)')).toBeInTheDocument();
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});

/** An answer that comes in pieces, and ends when the test says so. */
function writes() {
  const answerer = {} as {
    tell: (event: AssistantEvent) => void | Promise<void>;
    finish: (value: AssistantAnswer) => void;
    signal: AbortSignal;
  };
  vi.mocked(apiStream).mockImplementationOnce((_path, init, onEvent) => {
    answerer.tell = onEvent as (event: AssistantEvent) => void;
    answerer.signal = init.signal!;
    return new Promise<never>((resolve, reject) => {
      answerer.finish = resolve as unknown as typeof answerer.finish;
      answerer.signal.addEventListener("abort", () => reject(answerer.signal.reason));
    });
  });
  return answerer;
}

it("shows what it's doing, then the answer as it's written", async () => {
  const ai = writes();
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  await act(async () => ai.tell({ type: "step", steps: [] }));
  expect(await log().findByText("AI is working on it…")).toBeInTheDocument();
  await act(async () => ai.tell({ type: "text", text: "Let me see." }));
  expect(await log().findByText("Let me see.")).toBeInTheDocument();
  await act(async () => ai.tell({ type: "step", steps: ["flatmates", "calendar"] }));
  expect(await log().findByText("Checking flatmates and the calendar…")).toBeInTheDocument();
  expect(screen.queryByText("Let me see.")).not.toBeInTheDocument();
  await act(async () => ai.tell({ type: "text", text: "Priya is " }));
  await act(async () => ai.tell({ type: "text", text: "home." }));
  // Read out once, when it's finished.
  expect((await log().findByText("Priya is home.")).closest("[aria-hidden]")).toBeInTheDocument();
  await act(async () => ai.finish(answer("Priya is home.")));
  expect(await screen.findByRole("button", { name: "Send" })).toBeInTheDocument();
  expect((await log().findByText("Priya is home.")).closest("[aria-hidden]")).not.toBeInTheDocument();
});

it("stops an answer, drops its half, and can ask again", async () => {
  const ai = writes();
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  await act(async () => ai.tell({ type: "text", text: "Priya is" }));
  await userEvent.click(screen.getByRole("button", { name: "Stop" }));
  expect(ai.signal.aborted).toBe(true);
  expect(await screen.findByRole("alert")).toHaveTextContent("You stopped this answer.");
  expect(screen.queryByText("Priya is")).not.toBeInTheDocument();
  expect(box()).toHaveFocus();
  vi.mocked(apiStream).mockResolvedValueOnce(answer("Priya is home."));
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await log().findByText("Priya is home.")).toBeInTheDocument();
});

it("can still be stopped after leaving and coming back, and New chat stops it too", async () => {
  const first = writes();
  const { unmount } = show();
  await userEvent.type(box(), "one{Enter}");
  unmount();
  show();
  await userEvent.click(screen.getByRole("button", { name: "Stop" }));
  expect(first.signal.aborted).toBe(true);
  const second = writes();
  await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
  await userEvent.click(screen.getByRole("button", { name: "New chat" }));
  expect(second.signal.aborted).toBe(true);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
