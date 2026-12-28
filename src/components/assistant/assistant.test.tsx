import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiError, apiFetch } from "@/lib/api";
import type { AssistantAnswer } from "@/lib/assistant";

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
  vi.mocked(apiFetch).mockReset();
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
const sent = () => JSON.parse(vi.mocked(apiFetch).mock.lastCall![1]!.body as string).messages;

it("answers a suggested question and links to where to check", async () => {
  vi.mocked(apiFetch).mockResolvedValue(answer("Priya is home.", ["calendar", "flatmates"]));
  show();
  await userEvent.click(screen.getByRole("button", { name: "Who's home this weekend?" }));
  expect(await log().findByText("Priya is home.")).toBeInTheDocument();
  expect(log().getByText("Who's home this weekend?")).toBeInTheDocument();
  expect(vi.mocked(apiFetch).mock.lastCall![0]).toBe("/workspaces/flat/assistant");
  expect(screen.getByRole("link", { name: "Calendar" })).toHaveAttribute("href", "/w/flat/calendar");
  expect(screen.getByRole("link", { name: "Flatmates" })).toHaveAttribute("href", "/w/flat/flatmates");
  expect(screen.queryByRole("list", { name: "Things to ask" })).not.toBeInTheDocument();
  expect(box()).toHaveFocus();
});

it("sends the chat along with a follow-up", async () => {
  vi.mocked(apiFetch).mockResolvedValueOnce(answer("Priya.", ["calendar"])).mockResolvedValueOnce(answer("Kabir."));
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
  vi.mocked(apiFetch).mockResolvedValue(answer("Yes."));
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
  vi.mocked(apiFetch).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  show();
  await userEvent.type(box(), "first{Enter}");
  expect(log().getByText("AI is working on it…")).toBeInTheDocument();
  await userEvent.type(box(), "second{Enter}");
  expect(apiFetch).toHaveBeenCalledTimes(1);
  expect(box()).toHaveValue("second");
  finish(answer("Done."));
  await log().findByText("Done.");
  expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
});

it("explains a failure and tries the same question again", async () => {
  vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(503, "The assistant is busy right now.")).mockResolvedValueOnce(answer("Hi."));
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  expect(await screen.findByRole("alert")).toHaveTextContent("busy right now");
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  await log().findByText("Hi.");
  expect(sent()).toEqual([{ role: "user", text: "who is home?" }]);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("replaces a failed question when another is asked", async () => {
  vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(502, "Didn't work.")).mockResolvedValueOnce(answer("Hi."));
  show();
  await userEvent.type(box(), "first{Enter}");
  await screen.findByRole("alert");
  await userEvent.type(box(), "second{Enter}");
  await log().findByText("Hi.");
  expect(sent()).toEqual([{ role: "user", text: "second" }]);
});

it("keeps the chat when the screen is reopened, separately for each flat", async () => {
  vi.mocked(apiFetch).mockResolvedValue(answer("Priya."));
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
  vi.mocked(apiFetch).mockReturnValue(new Promise((resolve) => (finish = resolve)));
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
  vi.mocked(apiFetch).mockReturnValue(new Promise((resolve) => (finish = resolve)));
  show();
  await userEvent.type(box(), "who is home?{Enter}");
  await userEvent.click(screen.getByRole("button", { name: "New chat" }));
  finish(answer("Too late."));
  expect(await screen.findByRole("list", { name: "Things to ask" })).toBeInTheDocument();
  expect(screen.queryByText("Too late.")).not.toBeInTheDocument();
  expect(screen.queryByText("AI is working on it…")).not.toBeInTheDocument();
});

it("shows answers as plain text", async () => {
  vi.mocked(apiFetch).mockResolvedValue(answer('<img src="x"> [link](https://evil.test)'));
  show();
  await userEvent.type(box(), "hi{Enter}");
  expect(await log().findByText('<img src="x"> [link](https://evil.test)')).toBeInTheDocument();
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});
