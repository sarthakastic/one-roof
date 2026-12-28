"use client";

import { useMutation } from "@tanstack/react-query";
import { LoaderCircle, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { transcribe } from "@/lib/assistant";
import { cn } from "@/lib/utils";

import { canRecord, MAX_SECONDS, useRecorder } from "./use-recorder";

const NOTHING_HEARD = "Didn't catch that. Try again a little closer to the phone.";

/**
 * Speak instead of typing. Goes in a wrapping row next to a text box: what it's doing takes a line
 * of its own below. Shows nothing where the browser can't record.
 */
export function VoiceButton({
  flatId,
  onText,
  disabled,
  className,
}: {
  flatId: string;
  onText: (text: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  // Decided after the first render, as the server can't know.
  const [supported, setSupported] = useState(false);
  useEffect(() => setSupported(canRecord()), []);

  // The screen may have moved on while we were listening, so the newest handler gets the text.
  const deliver = useRef(onText);
  useEffect(() => {
    deliver.current = onText;
  });

  const listen = useMutation({
    mutationFn: (clip: Blob) => transcribe(flatId, clip),
  });
  const { state, seconds, error, start, stop, cancel } = useRecorder((clip) =>
    // Given here, so nothing is sent on after leaving the screen.
    listen.mutate(clip, { onSuccess: ({ text }) => text && deliver.current(text) }),
  );
  if (!supported) return null;

  const recording = state === "recording";
  const problem = error ?? (listen.error ? errorMessage(listen.error) : listen.data?.text === "" ? NOTHING_HEARD : null);
  const left = MAX_SECONDS - seconds;

  return (
    <>
      <Button
        type="button"
        variant={recording ? "destructive" : "outline"}
        aria-label={recording ? "Stop and send" : "Speak"}
        disabled={state === "starting" || listen.isPending || (disabled && !recording)}
        onClick={() => {
          if (recording) return stop();
          listen.reset();
          void start();
        }}
        className={cn("size-11", className)}
      >
        {listen.isPending ? (
          <LoaderCircle aria-hidden className="animate-spin" />
        ) : recording ? (
          <Square aria-hidden className="fill-current" />
        ) : (
          <Mic aria-hidden />
        )}
      </Button>
      {(state !== "idle" || listen.isPending || problem) && (
        <div className="order-last flex min-h-9 w-full items-center gap-2 text-sm">
          {recording && (
            <span aria-hidden className="flex h-6 items-center gap-0.5">
              {[0, 0.4, 0.15, 0.55, 0.3].map((delay) => (
                <span key={delay} className="voice-bar h-full w-0.75 rounded-full bg-foreground" style={{ animationDelay: `-${delay}s` }} />
              ))}
            </span>
          )}
          <p role={problem ? "alert" : "status"} className={cn("flex-1", problem && state === "idle" && "text-destructive")}>
            {state === "starting" && "Allow the microphone to start…"}
            {recording && "Listening… tap the square when you're done"}
            {state === "idle" && (listen.isPending ? "Writing it down…" : problem)}
          </p>
          {recording && (
            <>
              {/* Not read out every second. */}
              <span aria-hidden className={cn("tabular-nums", left <= 5 && "font-medium text-destructive")}>
                0:{String(seconds).padStart(2, "0")}
              </span>
              <Button type="button" variant="ghost" onClick={cancel} className="h-11 md:h-9">
                Cancel
              </Button>
            </>
          )}
        </div>
      )}
    </>
  );
}
