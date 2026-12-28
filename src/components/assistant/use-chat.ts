"use client";

import { skipToken, useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { askAssistant, type Card, type ChatMessage } from "@/lib/assistant";

type Chat = {
  messages: ChatMessage[];
  /** Changes when a new chat starts, so a late answer to the old one is dropped. */
  id: number;
};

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
    mutationFn: ({ messages }: Chat) => askAssistant(flatId, messages),
    onSuccess: ({ proposals, ...answer }, asked) => {
      const cards = proposals.map((proposal): Card => ({ proposal, state: "waiting" }));
      // Added to the chat as it is now: an older card may have been approved in the meantime.
      update((now) =>
        now.id === asked.id ? { ...now, messages: [...now.messages, { role: "assistant", ...answer, cards }] } : now,
      );
    },
  });

  // Also true after leaving the screen and coming back while it's still working.
  const isPending = useIsMutating({ mutationKey }) > 0;

  return {
    id: chat.id,
    messages: chat.messages,
    isPending,
    error: send.error,
    ask(text: string) {
      // A question that failed is replaced, so the chat always alternates.
      const answered = chat.messages.at(-1)?.role === "user" ? chat.messages.slice(0, -1) : chat.messages;
      const next: Chat = { ...chat, messages: [...answered, { role: "user", text }] };
      update(() => next);
      send.mutate(next);
    },
    retry: () => send.mutate(chat),
    clear() {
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
