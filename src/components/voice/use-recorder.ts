"use client";

import { useEffect, useRef, useState } from "react";

export const MAX_SECONDS = 30;

/** What the server takes, best first. Safari records MP4 and the rest WebM or Ogg. */
const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

/** Browsers only offer the microphone on https and localhost. */
export const canRecord = () =>
  typeof MediaRecorder !== "undefined" &&
  !!navigator.mediaDevices?.getUserMedia &&
  TYPES.some((type) => MediaRecorder.isTypeSupported(type));

function explain(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError") return "The microphone is blocked. Allow it in your browser's settings for this site.";
  if (name === "NotFoundError") return "No microphone found.";
  return "Couldn't start the microphone. Another app may be using it.";
}

/** Records one short clip and hands it over when it's stopped or time runs out. */
export function useRecorder(onRecorded: (clip: Blob) => void) {
  const [state, setState] = useState<"idle" | "starting" | "recording">("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  /** Goes up when a recording is thrown away, also while we're waiting for permission. */
  const attempt = useRef(0);
  const deliver = useRef(onRecorded);
  useEffect(() => {
    deliver.current = onRecorded;
  });

  function discard() {
    attempt.current += 1;
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
  }
  // Leaving the screen turns the microphone off.
  useEffect(() => discard, []);

  useEffect(() => {
    if (state !== "recording") return;
    const started = Date.now();
    const timer = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000);
      setSeconds(passed);
      if (passed >= MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [state]);

  async function start() {
    const mine = ++attempt.current;
    setError(null);
    setSeconds(0);
    setState("starting");
    let stream: MediaStream | undefined;
    const release = () => stream?.getTracks().forEach((track) => track.stop());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (mine !== attempt.current) return release();
      const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type));
      const current = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
      const parts: Blob[] = [];
      current.ondataavailable = (e) => parts.push(e.data);
      current.onstop = () => {
        release();
        if (mine !== attempt.current) return;
        setState("idle");
        deliver.current(new Blob(parts, { type: current.mimeType }));
      };
      current.start();
      recorder.current = current;
      setState("recording");
    } catch (problem) {
      release();
      if (mine !== attempt.current) return;
      setState("idle");
      setError(explain(problem));
    }
  }

  return {
    state,
    seconds,
    error,
    start,
    stop: () => recorder.current?.state === "recording" && recorder.current.stop(),
    cancel() {
      discard();
      setState("idle");
    },
  };
}
