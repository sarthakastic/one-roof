"use client";

import { ArrowUp, Sparkles, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceButton } from "@/components/voice/voice-button";
import { errorMessage } from "@/lib/api";
import { describeSteps, SOURCES, type ChatMessage } from "@/lib/assistant";
import type { PersonRef } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { ProposalCard } from "./proposal-card";
import { useChat } from "./use-chat";

const SUGGESTIONS = [
  "Who's home this weekend?",
  "What do I have to do today?",
  "Who did the most chores this month?",
  "Ask everyone to buy milk",
];

/** Answers questions about the flat, and prepares changes that are saved once they're approved. */
export function AssistantScreen({ flatId, me }: { flatId: string; me: PersonRef }) {
  const { id, messages, isPending, live, error, stopped, ask, stop, retry, clear } = useChat(flatId);
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const started = messages.length > 0;
  const unanswered = !isPending && messages.at(-1)?.role === "user";

  useEffect(() => {
    if (started) end.current?.scrollIntoView({ block: "end" });
  }, [started, messages.length, isPending, unanswered]);

  useEffect(() => {
    // Follows the answer as it grows, unless the person has scrolled up to read something.
    const bottom = end.current;
    if (live.text && bottom && bottom.getBoundingClientRect().top < window.innerHeight + 100)
      bottom.scrollIntoView({ block: "end" });
  }, [live.text]);

  function send(question: string) {
    if (!question.trim() || isPending) return;
    ask(question.trim());
    setText("");
    // The suggestion that was tapped is gone now.
    input.current?.focus();
  }

  return (
    <div className="flex min-h-[calc(100dvh-11.5rem)] flex-col gap-6 md:min-h-[calc(100dvh-5rem)]">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Ask AI about your flat</h1>
          <p className="text-sm text-muted-foreground">
            Or tell it what to do, like “bartan ho gaye”. Nothing changes until you approve it.
          </p>
        </div>
        {started && (
          <Button
            variant="outline"
            onClick={() => {
              clear();
              input.current?.focus();
            }}
            className="h-11 shrink-0 md:h-9"
          >
            New chat
          </Button>
        )}
      </header>

      <div role="log" aria-label="Chat" aria-busy={isPending} className="flex-1 space-y-4">
        {messages.map((message, i) => (
          // Messages are only ever added at the end.
          <Message key={i} message={message} flatId={flatId}>
            {message.role === "assistant" &&
              message.cards.map((card, index) => (
                <ProposalCard key={index} card={card} at={{ flatId, chatId: id, message: i, index }} me={me} today={message.today} />
              ))}
          </Message>
        ))}
        {isPending &&
          (live.text.trim() ? (
            // Screen readers get the whole answer once it's finished, not every word.
            <div aria-hidden className="max-w-[85%]">
              <Bubble>{live.text.trimStart()}</Bubble>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Sparkles aria-hidden className="size-4 motion-safe:animate-pulse" /> {describeSteps(live.steps)}
            </p>
          ))}
        {unanswered && (
          <div role="alert" className="space-y-3 rounded-xl border p-4 text-sm">
            <p>{stopped ? "You stopped this answer." : error ? errorMessage(error) : "This question wasn't answered."}</p>
            <Button variant="outline" onClick={retry} className="h-11 md:h-9">
              Try again
            </Button>
          </div>
        )}
        {!started && (
          <ul aria-label="Things to ask" className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((question) => (
              <li key={question}>
                <Button variant="outline" onClick={() => send(question)} className="h-11 rounded-full px-4 font-normal md:h-9">
                  {question}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {/* Leaves room for the question box, which stays on top of the page. */}
        <div ref={end} className="scroll-mb-48" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -mx-4 space-y-2 bg-background px-4 py-3 md:bottom-0"
      >
        <div className="flex flex-wrap gap-2">
          <Input
            ref={input}
            aria-label="Your message"
            aria-describedby="assistant-help"
            placeholder="Ask AI, or say what to do"
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="h-11 min-w-0 flex-1"
          />
          <VoiceButton flatId={flatId} disabled={isPending} onText={(words) => (isPending ? setText(words) : send(words))} />
          {isPending ? (
            <Button
              key="stop"
              type="button"
              aria-label="Stop"
              onClick={() => {
                stop();
                // This button goes away.
                input.current?.focus();
              }}
              className="size-11"
            >
              <Square aria-hidden className="fill-current" />
            </Button>
          ) : (
            <Button key="send" type="submit" aria-label="Send" disabled={!text.trim()} className="size-11">
              <ArrowUp aria-hidden />
            </Button>
          )}
        </div>
        <p id="assistant-help" className="text-xs text-muted-foreground">
          English or Hinglish. Google&apos;s AI gets what you type or say, and the names, chores, favors, events and dates
          it looks up. It can be wrong.
        </p>
      </form>
    </div>
  );
}

function Bubble({ children }: { children: React.ReactNode }) {
  return <p className="w-fit rounded-2xl rounded-bl-sm bg-muted px-4 py-2 break-words whitespace-pre-line">{children}</p>;
}

function Message({ message, flatId, children }: { message: ChatMessage; flatId: string; children: React.ReactNode }) {
  if (message.role === "user") {
    return (
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2 break-words text-primary-foreground">
        <span className="sr-only">You: </span>
        {message.text}
      </p>
    );
  }
  return (
    <div className="max-w-[85%] space-y-2">
      {message.text && (
        <Bubble>
          <span className="sr-only">AI: </span>
          {message.text}
        </Bubble>
      )}
      {children}
      {message.sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <span>Check in</span>
          {message.sources.map((source) => (
            <Link
              key={source}
              href={`/w/${flatId}/${SOURCES[source].path}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 rounded-full md:h-7")}
            >
              {SOURCES[source].label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
