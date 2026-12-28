"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle, MessageCircleQuestion, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useChat } from "@/components/assistant/use-chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceButton } from "@/components/voice/voice-button";
import { errorMessage } from "@/lib/api";
import { FORM_PATHS, quickAdd } from "@/lib/quick-add";

import { draftKey } from "./use-draft";

const CHAT_BUSY = "The assistant is still answering your last question. Try again in a moment.";

/**
 * Turns a sentence into a filled-in form for the person to check and save. Anything else, like
 * "bartan ho gaye" or a question, goes to the assistant.
 */
export function QuickAdd({ flatId }: { flatId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const chat = useChat(flatId);
  const [text, setText] = useState("");
  // Why it stayed on this screen instead of opening another.
  const [stuck, setStuck] = useState<string | null>(null);
  const read = useMutation({
    mutationFn: ({ sentence }: { sentence: string; spoken: boolean }) => quickAdd(flatId, sentence),
    onSuccess: (draft, { sentence, spoken }) => {
      if (!draft.kind) {
        const reason = draft.warnings[0] ?? (chat.isPending ? CHAT_BUSY : null);
        if (reason) return setStuck(reason);
        chat.ask(sentence);
        router.push(`/w/${flatId}/assistant`);
        return;
      }
      queryClient.setQueryData(draftKey(flatId), { ...draft, heard: spoken ? sentence : undefined });
      router.push(`/w/${flatId}/${FORM_PATHS[draft.kind]}`);
    },
  });
  // Stays busy while the next screen opens.
  const busy = read.isPending || (read.isSuccess && !stuck);
  const problem = read.error ? errorMessage(read.error) : stuck;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    send(text);
  }

  function send(words: string, spoken = false) {
    const sentence = words.trim();
    if (!sentence || busy) return;
    setStuck(null);
    read.mutate({ sentence, spoken });
  }

  /** A recording goes straight through. What was heard stays in the box, to correct if needed. */
  function sendSpoken(words: string) {
    setText(words);
    send(words, true);
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border p-4">
      <Label htmlFor="quick-add">
        <Sparkles aria-hidden className="size-4" /> Quick add
      </Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="quick-add"
          placeholder="e.g. Plumber kal 4 baje"
          maxLength={300}
          autoComplete="off"
          enterKeyHint="go"
          readOnly={busy}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (problem) {
              read.reset();
              setStuck(null);
            }
          }}
          aria-invalid={!!problem}
          aria-describedby={problem ? "quick-add-problem quick-add-help" : "quick-add-help"}
          className="h-11 min-w-0 flex-1 md:h-9"
        />
        <VoiceButton flatId={flatId} disabled={busy} onText={sendSpoken} className="md:size-9" />
        <Button type="submit" disabled={busy || !text.trim()} aria-label="Go" className="size-11 md:size-9">
          {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />}
        </Button>
      </div>
      <p role="status" className="sr-only">
        {busy && (read.variables?.spoken ? `You said: ${text}. Working on it` : "Working on it")}
      </p>
      {problem && (
        <p id="quick-add-problem" role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
      <p id="quick-add-help" className="text-xs text-muted-foreground">
        Add something, or say what&apos;s done, like “bartan ho gaye”. You check it before it&apos;s saved. Google&apos;s AI
        gets what you type or say, so leave out anything private.
      </p>
      <Link
        href={`/w/${flatId}/assistant`}
        className="inline-flex min-h-10 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
      >
        <MessageCircleQuestion aria-hidden className="size-4" /> Have a question? Ask about your flat
      </Link>
    </form>
  );
}
