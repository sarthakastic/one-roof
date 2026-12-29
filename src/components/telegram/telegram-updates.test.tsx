import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";

import { createTelegramLink, disconnectTelegram, getTelegram } from "@/lib/telegram";

import { TelegramUpdates } from "./telegram-updates";

vi.mock("@/lib/telegram");

beforeEach(() => vi.resetAllMocks());

function show(status: { available: boolean; connected: boolean }) {
  vi.mocked(getTelegram).mockResolvedValue(status);
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <TelegramUpdates />
    </QueryClientProvider>,
  );
}

it("connects, and notices when Start was pressed", async () => {
  vi.mocked(createTelegramLink).mockResolvedValue({ url: "https://t.me/FlatBot?start=abc" });
  show({ available: true, connected: false });
  await userEvent.click(await screen.findByRole("button", { name: "Connect Telegram" }));
  expect(await screen.findByRole("link", { name: "Open Telegram" })).toHaveAttribute(
    "href",
    "https://t.me/FlatBot?start=abc",
  );
  vi.mocked(getTelegram).mockResolvedValue({ available: true, connected: true });
  expect(await screen.findByText("Connected", {}, { timeout: 4500 })).toBeInTheDocument();
});

it("disconnects", async () => {
  vi.mocked(disconnectTelegram).mockResolvedValue(undefined);
  show({ available: true, connected: true });
  await userEvent.click(await screen.findByRole("button", { name: "Disconnect" }));
  expect(await screen.findByRole("button", { name: "Connect Telegram" })).toBeInTheDocument();
});

it("stays hidden when the server has no bot", async () => {
  const { container } = show({ available: false, connected: false });
  await waitFor(() => expect(getTelegram).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});
