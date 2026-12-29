"use client";

import { skipToken, useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";

import { askAssistant, type AssistantEvent, type Card, type ChatMessage, type Step } from "@/lib/assistant";

import { inWords } from "./in-words";

/** The answer being written: what it's doing, and the text so far. */
export type Live = { steps: Step[]; text: string };

type Chat = {
  messages: ChatMessage[];
  /** Changes when a new chat starts, so a late answer to the old one is dropped. */
  id: number;
  live?: Live;
};

type Question = { chat: Chat; stop: AbortController };

const NOTHING_YET: Live = { steps: [], text: "" };
const EMPTY: Chat = { messages: [], id: 0 };
const chatKey = (flatId: string) => ["assistant", flatId] as const;

/**
 * The chat with the assistant. It lives in memory only: it survives opening another screen,
 * and is gone after a reload or logging out.
 */
export function useChat(flatId: string) {
  const queryClient = useQueryClient();
  const queryKey = chatKey(flatId);
  const { data: chat = EMPTY } = useQuery<Chat>({ queryKey, queryFn: skipToken, staleTime: Infinity, gcTime: Infinity });
  const update = (change: (chat: Chat) => Chat) =>
    queryClient.setQueryData<Chat>(queryKey, (current) => change(current ?? EMPTY));

  const mutationKey = [...queryKey, chat.id];
  const send = useMutation({
    mutationKey,
    mutationFn: ({ chat: { id, messages }, stop }: Question) => {
      const show = (change: (live: Live) => Live) =>
        void update((now) => (now.id === id ? { ...now, live: change(now.live ?? NOTHING_YET) } : now));

      async function onEvent(event: AssistantEvent) {
        if (event.type === "step") return show(() => ({ steps: event.steps, text: "" }));
        for await (const words of inWords(event.text)) {
          stop.signal.throwIfAborted();
          show((live) => ({ ...live, text: live.text + words }));
        }
      }
      return askAssistant(flatId, messages, onEvent, stop.signal);
    },
    onSuccess: ({ proposals, ...answer }, { chat: asked }) => {
      const cards = proposals.map((proposal): Card => ({ proposal, state: "waiting" }));
      // Added to the chat as it is now: an older card may have been approved in the meantime.
      update((now) =>
        now.id === asked.id
          ? { ...now, live: undefined, messages: [...now.messages, { role: "assistant", ...answer, cards }] }
          : now,
      );
    },
    // Half an answer could say the opposite of the whole one, so it isn't kept.
    onError: (_, { chat: asked }) => update((now) => (now.id === asked.id ? { ...now, live: undefined } : now)),
  });

  // Also true after leaving the screen and coming back while it's still working.
  const pending = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (mutation) => (mutation.state.variables as Question).stop,
  });
  const stop = () => pending.forEach((question) => question.abort());
  const start = (chat: Chat) => send.mutate({ chat, stop: new AbortController() });

  return {
    id: chat.id,
    messages: chat.messages,
    isPending: pending.length > 0,
    live: chat.live ?? NOTHING_YET,
    error: send.error,
    /** The person stopped it, so nothing went wrong. */
    stopped: send.variables?.stop.signal.aborted ?? false,
    stop,
    ask(text: string) {
      // A question that failed is replaced, so the chat always alternates.
      const answered = chat.messages.at(-1)?.role === "user" ? chat.messages.slice(0, -1) : chat.messages;
      const next: Chat = { id: chat.id, messages: [...answered, { role: "user", text }] };
      update(() => next);
      start(next);
    },
    retry: () => start(chat),
    clear() {
      stop();
      send.reset();
      update((now) => ({ messages: [], id: now.id + 1 }));
    },
  };
}

/** Which card: the chat it's in, its message, and its place there. */
export type CardRef = { flatId: string; chatId: number; message: number; index: number };

export function useUpdateCard({ flatId, chatId, message, index }: CardRef) {
  const queryClient = useQueryClient();
  return (change: Partial<Card>) =>
    queryClient.setQueryData<Chat>(
      chatKey(flatId),
      (chat) =>
        chat &&
        (chat.id !== chatId
          ? chat
          : {
              ...chat,
              messages: chat.messages.map((m, i) =>
                i === message && m.role === "assistant"
                  ? { ...m, cards: m.cards.map((card, j) => (j === index ? { ...card, ...change } : card)) }
                  : m,
              ),
            }),
    );
}
