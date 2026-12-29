import { apiFetch, apiStream } from "@/lib/api";
import {
  describeRepeat,
  dueLabel,
  formatClock,
  stageOf,
  STAGES,
  type PersonRef,
  type Turn,
  type TurnChange,
  type TurnStatus,
} from "@/lib/chores";
import type { Draft } from "@/lib/quick-add";
import type { FavorRequest, RequestAction } from "@/lib/requests";

/** Screens where an answer can be checked. */
export const SOURCES = {
  calendar: { label: "Calendar", path: "calendar" },
  chores: { label: "Chores", path: "chores" },
  requests: { label: "Requests", path: "requests" },
  flatmates: { label: "Flatmates", path: "flatmates" },
} as const;
export type Source = keyof typeof SOURCES;

/** A change the assistant prepared. Nothing is saved until it's approved. */
export type TurnProposal = {
  type: "turn";
  title: string;
  /** As it was when this was prepared. */
  turn: Turn;
  /** The column to move to and the status for it, unless the turn is changing hands. */
  to: "upcoming" | "todo" | "doing" | "done" | "skipped" | null;
  status: TurnStatus | null;
  give: boolean;
  /** Who gets it. Null means anyone can take it. */
  assignee: PersonRef | null;
};
export type FavorProposal = { type: "favor"; request: FavorRequest; action: Exclude<RequestAction, "reopen"> };
export type DraftProposal = { type: "draft"; draft: Draft; people: PersonRef[]; /** What was first prepared, once switched to another kind. */ original?: DraftProposal | null };
export type Proposal = TurnProposal | FavorProposal | DraftProposal;

/** "form" means it was opened in its form instead. */
export type CardState = "waiting" | "saved" | "undone" | "dismissed" | "form";
export type Card = { proposal: Proposal; state: CardState; /** The turn as we saved it, to undo it. */ saved?: Turn };

export type AssistantAnswer = { text: string; sources: Source[]; proposals: Proposal[]; today: string };
export type ChatMessage =
  | { role: "user"; text: string }
  | { role: "assistant"; text: string; sources: Source[]; cards: Card[]; today: string };

/** Enough for follow-ups like "and tomorrow?". */
const REMEMBERED = 8;

/** What it's doing: the screens it's looking at, or preparing a card. Empty while it's thinking. */
export type Step = Source | "card";
/** A new step means that any text before it was only leading up to it. */
export type AssistantEvent = { type: "step"; steps: Step[] } | { type: "text"; text: string };

const LOOKING_AT: Record<Source, string> = {
  calendar: "the calendar",
  chores: "chores",
  requests: "favors",
  flatmates: "flatmates",
};

export function describeSteps(steps: Step[]) {
  const places = steps.filter((step) => step !== "card").map((step) => LOOKING_AT[step]);
  if (places.length) return `Checking ${new Intl.ListFormat("en").format(places)}…`;
  return steps.length ? "Preparing a card…" : "AI is working on it…";
}

/**
 * Sends the end of the chat, which has to finish with a question. The server keeps no copy.
 * `onEvent` hears what happens until the whole answer is there.
 */
export function askAssistant(
  flatId: string,
  chat: ChatMessage[],
  onEvent: (event: AssistantEvent) => void | Promise<void>,
  signal: AbortSignal,
) {
  const messages = chat
    .slice(-REMEMBERED - 1)
    .map((message) => ({ role: message.role, text: inWords(message).slice(0, 2000) }));
  return apiStream<AssistantEvent, AssistantAnswer>(
    `/workspaces/${flatId}/assistant/stream`,
    { method: "POST", body: JSON.stringify({ messages }), signal },
    onEvent,
  );
}

const OUTCOMES: Record<CardState, string> = {
  waiting: "not approved yet",
  saved: "approved and saved",
  undone: "saved, then undone",
  dismissed: "turned down",
  form: "opened in a form",
};

/** A message with its cards spelled out, so "no, give it to Priya" makes sense later. */
function inWords(message: ChatMessage) {
  if (message.role === "user") return message.text;
  const cards = message.cards.map(({ proposal, state }) => {
    const { title, detail } = describeProposal(proposal, message.today);
    return `[Card: ${title}. ${detail}. ${OUTCOMES[state]}]`;
  });
  return [message.text, ...cards].filter(Boolean).join("\n");
}

/** Turns a recording into text. The server doesn't keep it. */
export const transcribe = (flatId: string, recording: Blob) =>
  apiFetch<{ text: string }>(`/workspaces/${flatId}/transcribe`, {
    method: "POST",
    headers: { "Content-Type": recording.type },
    body: recording,
  });

// --- Cards ---

const FAVOR_ACTIONS: Record<FavorProposal["action"], string> = {
  accept: "You'll do it",
  decline: "Say you can't",
  release: "You can't do it after all",
  done: "Mark as done",
  cancel: "Not needed any more",
};
const DRAFT_KINDS = { chore: "New chore", favor: "Ask for a favor", event: "New event", away: "Days away" };

/** What a card would change, in a few words. */
export function describeProposal(proposal: Proposal, today: string): { title: string; detail: string } {
  if (proposal.type === "favor") {
    const { request, action } = proposal;
    return { title: request.title, detail: `${FAVOR_ACTIONS[action]} · asked by ${request.requester.name}` };
  }
  if (proposal.type === "turn") {
    const { title, turn, to, give, assignee } = proposal;
    const due = dueLabel(turn.due_date, today);
    if (give) return { title, detail: `${turn.assignee?.name ?? "Anyone"} → ${assignee?.name ?? "Anyone"} · ${due}` };
    const from = turn.status === "skipped" ? "Skipped" : STAGES[stageOf(turn, today)];
    return { title, detail: `${from} → ${!to || to === "skipped" ? "Skipped" : STAGES[to]} · ${due}` };
  }
  const { draft, people } = proposal;
  const names = people.map((p) => p.name).join(" → ");
  const day = draft.date && dueLabel(draft.date, today);
  const parts = [draft.kind && DRAFT_KINDS[draft.kind]];
  if (draft.kind === "chore") {
    parts.push(
      names || "Anyone",
      draft.repeat === "once" ? (day ?? "Today") : describeRepeat({ ...draft, start_date: draft.date ?? today }),
    );
  } else if (draft.kind === "away") {
    parts.push(day, draft.end_date && `to ${dueLabel(draft.end_date, today)}`);
  } else {
    if (draft.kind === "favor") parts.push(names || "Everyone");
    parts.push(day, draft.time && formatClock(draft.time));
  }
  return { title: draft.title || "Untitled", detail: parts.filter(Boolean).join(" · ") };
}

export const changeOf = ({ give, assignee, status }: TurnProposal): TurnChange =>
  give ? { assignee } : { status: status ?? undefined };

/** Nobody has touched it since. */
export const sameTurn = (a: Turn, b: Turn) =>
  a.status === b.status && a.assignee?.user_id === b.assignee?.user_id && a.closed_by?.user_id === b.closed_by?.user_id;

/** Has everything it needs, and nothing the person should look at first. */
export function canSaveDraft({ draft }: DraftProposal) {
  if (!draft.title || draft.warnings.length > 0) return false;
  // Trips have a question of their own: whether to ask for cover.
  if (draft.kind === "away" || draft.kind === null) return false;
  return draft.kind !== "event" || draft.date !== null;
}
