import { beforeEach, expect, it, vi } from "vitest";

import { apiStream } from "./api";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: "token" } } }) } }),
}));

const fetched = vi.fn();
beforeEach(() => vi.stubGlobal("fetch", fetched.mockReset()));

/** Sends the pieces one at a time, cut wherever the test cuts them. */
const sends = (...pieces: Uint8Array[]) =>
  fetched.mockResolvedValue(
    new Response(
      new ReadableStream({
        start(controller) {
          pieces.forEach((piece) => controller.enqueue(piece));
          controller.close();
        },
      }),
    ),
  );
const bytes = (text: string) => new TextEncoder().encode(text);
const seen = vi.fn();
const read = () => apiStream("/ask", { method: "POST" }, seen.mockReset());

it("puts events back together, however they were cut", async () => {
  const all = bytes('data: {"type":"text","text":"नमस्ते"}\n\ndata: {"type":"text","text":"b"}\n\ndata: {"type":"done","result":{"text":"ok"}}\n\n');
  // One byte at a time also cuts through the middle of letters.
  sends(...Array.from(all, (byte) => Uint8Array.of(byte)));
  expect(await read()).toEqual({ text: "ok" });
  expect(seen.mock.calls.map(([event]) => event.text)).toEqual(["नमस्ते", "b"]);
  expect(fetched.mock.lastCall![1].headers.get("Authorization")).toBe("Bearer token");
});

it("fails when it ends without a result", async () => {
  sends(bytes('data: {"type":"text","text":"half"}\n\n'));
  await expect(read()).rejects.toThrow("The connection dropped before the answer was finished.");
});

it("passes on problems from before and after it started", async () => {
  sends(bytes('data: {"type":"error","message":"It is busy."}\n\n'));
  await expect(read()).rejects.toThrow("It is busy.");
  fetched.mockResolvedValue(Response.json({ detail: "Daily limit" }, { status: 429 }));
  await expect(read()).rejects.toMatchObject({ status: 429, message: "Daily limit" });
});
