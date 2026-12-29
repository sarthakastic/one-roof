import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { getTelegram } from "@/lib/telegram";

import { TelegramPrompt } from "./telegram-prompt";

vi.mock("@/lib/telegram");

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

function show(status: { available: boolean; connected: boolean }) {
  vi.mocked(getTelegram).mockResolvedValue(status);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <TelegramPrompt flatId="flat" />
    </QueryClientProvider>,
  );
}

it("leads to My account, and stays closed once closed", async () => {
  const first = show({ available: true, connected: false });
  expect(await screen.findByRole("link", { name: /Connect Telegram/ })).toHaveAttribute("href", "/w/flat/account");
  await userEvent.click(screen.getByRole("button", { name: "Hide this" }));
  expect(first.container).toBeEmptyDOMElement();
  first.unmount();
  expect(show({ available: true, connected: false }).container).toBeEmptyDOMElement();
  expect(getTelegram).toHaveBeenCalledTimes(1);
});

it.each([
  { available: true, connected: true },
  { available: false, connected: false },
])("isn't shown when there's nothing to connect: %o", async (status) => {
  const { container } = show(status);
  await waitFor(() => expect(getTelegram).toHaveBeenCalled());
  await new Promise((done) => setTimeout(done, 20));
  expect(container).toBeEmptyDOMElement();
});
