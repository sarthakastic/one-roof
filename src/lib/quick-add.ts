import { apiFetch } from "@/lib/api";
import type { Repeat } from "@/lib/chores";

export type DraftKind = "chore" | "favor" | "event" | "away";

/** What to fill a form with. Nothing is saved until that form is submitted. */
export type Draft = {
  /** Null when the sentence isn't something we can add. */
  kind: DraftKind | null;
  title: string;
  notes: string | null;
  /** YYYY-MM-DD: when it's due, needed or happening, or the first day away. */
  date: string | null;
  /** The last day away. */
  end_date: string | null;
  time: string | null;
  repeat: Repeat;
  interval: number;
  weekdays: number[];
  /** User ids in rotation order. */
  people: string[];
  /** What to look at before saving. */
  warnings: string[];
  /** What was said, when it was spoken. */
  heard?: string;
};

export const FORM_PATHS: Record<DraftKind, string> = {
  chore: "chores/new",
  favor: "requests/new",
  event: "calendar/new",
  away: "away",
};

export const quickAdd = (flatId: string, text: string) =>
  apiFetch<Draft>(`/workspaces/${flatId}/quick-add`, { method: "POST", body: JSON.stringify({ text }) });
