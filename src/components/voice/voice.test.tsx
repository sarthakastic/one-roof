import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ApiError, apiFetch } from "@/lib/api";

import { VoiceButton } from "./voice-button";

vi.mock("@/lib/api", { spy: true });

const stopTrack = vi.fn();
const getUserMedia = vi.fn();
let supported = "audio/webm";

class FakeRecorder {
  static isTypeSupported = (type: string) => type.startsWith(supported);
  state = "inactive";
  mimeType: string;
  ondataavailable?: (e: { data: Blob }) => void;
  onstop?: () => void;
  constructor(_: unknown, options: { mimeType: string }) {
    this.mimeType = options.mimeType;
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["sound"]) });
    this.onstop?.();
  }
}

beforeEach(() => {
  supported = "audio/webm";
  stopTrack.mockReset();
  getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] });
  vi.mocked(apiFetch).mockReset();
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const show = (onText = vi.fn()) => ({
  onText,
  ...render(
    <QueryClientProvider client={new QueryClient()}>
      <VoiceButton flatId="flat" onText={onText} />
    </QueryClientProvider>,
  ),
});
const speak = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Speak" }));
  await screen.findByText(/Listening/);
};
const finish = () => fireEvent.click(screen.getByRole("button", { name: "Stop and send" }));

it("turns speech into text and switches the microphone off", async () => {
  vi.mocked(apiFetch).mockResolvedValue({ text: "bartan ho gaye" });
  const { onText } = show();
  await speak();
  expect(apiFetch).not.toHaveBeenCalled();
  finish();
  await vi.waitFor(() => expect(onText).toHaveBeenCalledWith("bartan ho gaye"));
  const [path, init] = vi.mocked(apiFetch).mock.lastCall!;
  expect(path).toBe("/workspaces/flat/transcribe");
  expect((init!.body as Blob).size).toBe(5);
  expect((init!.headers as Record<string, string>)["Content-Type"]).toBe("audio/webm;codecs=opus");
  expect(stopTrack).toHaveBeenCalled();
  expect(await screen.findByRole("button", { name: "Speak" })).toBeEnabled();
});

it("records MP4 where that's all there is", async () => {
  supported = "audio/mp4";
  vi.mocked(apiFetch).mockResolvedValue({ text: "hi" });
  const { onText } = show();
  await speak();
  finish();
  await vi.waitFor(() => expect(onText).toHaveBeenCalled());
  expect((vi.mocked(apiFetch).mock.lastCall![1]!.body as Blob).type).toBe("audio/mp4");
});

it("throws the recording away on cancel and on leaving", async () => {
  const { onText, unmount } = show();
  await speak();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByText(/Listening/)).not.toBeInTheDocument();
  expect(stopTrack).toHaveBeenCalledTimes(1);
  await speak();
  unmount();
  expect(stopTrack).toHaveBeenCalledTimes(2);
  expect(apiFetch).not.toHaveBeenCalled();
  expect(onText).not.toHaveBeenCalled();
});

it("switches off a microphone that was allowed after leaving", async () => {
  let allow!: (stream: unknown) => void;
  getUserMedia.mockReturnValue(new Promise((resolve) => (allow = resolve)));
  const { unmount } = show();
  fireEvent.click(screen.getByRole("button", { name: "Speak" }));
  expect(screen.getByText(/Allow the microphone/)).toBeInTheDocument();
  unmount();
  allow({ getTracks: () => [{ stop: stopTrack }] });
  await vi.waitFor(() => expect(stopTrack).toHaveBeenCalled());
});

it("stops by itself after 30 seconds", async () => {
  vi.mocked(apiFetch).mockResolvedValue({ text: "hi" });
  vi.useFakeTimers();
  const { onText } = show();
  fireEvent.click(screen.getByRole("button", { name: "Speak" }));
  await act(() => vi.advanceTimersByTimeAsync(0));
  await act(() => vi.advanceTimersByTimeAsync(29_000));
  expect(screen.getByText(/Listening/)).toBeInTheDocument();
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  await act(() => vi.advanceTimersByTimeAsync(100));
  expect(onText).toHaveBeenCalledWith("hi");
});

it("explains a blocked microphone, silence and a failure", async () => {
  getUserMedia.mockRejectedValueOnce(new DOMException("no", "NotAllowedError"));
  const { onText } = show();
  fireEvent.click(screen.getByRole("button", { name: "Speak" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("microphone is blocked");

  vi.mocked(apiFetch).mockResolvedValueOnce({ text: "" });
  await speak();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  finish();
  expect(await screen.findByRole("alert")).toHaveTextContent("Didn't catch that");

  vi.mocked(apiFetch).mockRejectedValueOnce(new ApiError(503, "Voice is busy right now."));
  await speak();
  finish();
  await vi.waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Voice is busy"));
  expect(onText).not.toHaveBeenCalled();
});

it("isn't offered where the browser can't record", () => {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
  show();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
