"use client";

import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import { draftKey } from "@/components/quick-add/use-draft";
import { KindButtons } from "@/components/quick-add/kind-buttons";
import { Button } from "@/components/ui/button";
import { workspaceKeys } from "@/components/workspaces/queries";
import { errorMessage } from "@/lib/api";
import {
  canSaveDraft,
  changeOf,
  describeProposal,
  sameTurn,
  type Card,
  type DraftProposal,
  type TurnProposal,
} from "@/lib/assistant";
import { createEvent } from "@/lib/calendar";
import { createChore, getChoreBoard, undoOf, updateTurn, type PersonRef, type Turn, type TurnChange } from "@/lib/chores";
import { FORM_PATHS } from "@/lib/quick-add";
import { changeRequest, createRequest } from "@/lib/requests";
import { switchProposal } from "@/lib/switch-kind";

import { useUpdateCard, type CardRef } from "./use-chat";

const CHANGED = "This has changed since. Ask again to get a fresh card.";

/** Changes a turn only if it's still as this card shows it, so nobody's update is lost. */
async function changeTurn(flatId: string, expected: Turn, change: TurnChange) {
  const { turns } = await getChoreBoard(flatId);
  const now = turns.find((t) => t.id === expected.id);
  if (!now || !sameTurn(now, expected)) throw new Error(CHANGED);
  return updateTurn(flatId, expected.id, change);
}

async function saveDraft(flatId: string, { draft }: DraftProposal, today: string) {
  const { title, notes, date, repeat, interval, weekdays, people } = draft;
  const time = draft.time?.slice(0, 5) ?? null;
  if (draft.kind === "chore") {
    await createChore(flatId, { title, notes, repeat, interval, weekdays, people, start_date: date ?? today });
  } else if (draft.kind === "favor") {
    await createRequest(flatId, { title, notes, needed_by: date, needed_time: time, asked_id: people[0] ?? null });
  } else if (draft.kind === "event" && date) {
    await createEvent(flatId, { title, notes, date, time });
  }
}

/** One change waiting for a yes or no. */
export function ProposalCard({ card, at, me, today }: { card: Card; at: CardRef; me: PersonRef; today: string }) {
  const { proposal, state } = card;
  const { flatId } = at;
  const router = useRouter();
  const queryClient = useQueryClient();
  const update = useUpdateCard(at);
  const status = useRef<HTMLParagraphElement>(null);

  const mutationKey = ["assistant-card", flatId, at.chatId, at.message, at.index];
  const options = {
    mutationKey,
    // One at a time, in the order they were tapped.
    scope: { id: `assistant-${flatId}` },
    onSettled: () => queryClient.invalidateQueries({ queryKey: workspaceKeys.all(flatId) }),
  };
  const approve = useMutation({
    ...options,
    mutationFn: async (): Promise<Turn | undefined> => {
      if (proposal.type === "turn") return changeTurn(flatId, proposal.turn, changeOf(proposal));
      if (proposal.type === "favor") await changeRequest(flatId, proposal.request.id, proposal.action);
      else await saveDraft(flatId, proposal, today);
    },
    onSuccess: (saved) => update({ state: "saved", saved }),
  });
  const back = undoOfCard(card, me);
  const undo = useMutation({
    ...options,
    mutationFn: async () => {
      if (proposal.type === "favor") await changeRequest(flatId, proposal.request.id, "reopen");
      else if (proposal.type === "turn" && card.saved && back) await changeTurn(flatId, card.saved, back);
    },
    onSuccess: () => update({ state: "undone" }),
  });
  // Also true after leaving the screen and coming back while it's saving.
  const busy = useIsMutating({ mutationKey }) > 0;
  const error = approve.error ?? undo.error;

  /** The buttons go away, so focus moves to what happened. */
  const showResult = { onSuccess: () => setTimeout(() => status.current?.focus()) };

  function openForm() {
    if (proposal.type !== "draft" || !proposal.draft.kind) return;
    queryClient.setQueryData(draftKey(flatId), proposal.draft);
    update({ state: "form" });
    router.push(`/w/${flatId}/${FORM_PATHS[proposal.draft.kind]}`);
  }

  const { title, detail } = describeProposal(proposal, today);
  const warnings = proposal.type === "draft" ? proposal.draft.warnings : [];
  const ready = proposal.type !== "draft" || canSaveDraft(proposal);
  const button = "h-11 md:h-9";
  const kind = proposal.type === "draft" ? proposal.draft.kind : null;

  return (
    <section aria-label={`${title}: ${detail}`} aria-busy={busy} className="w-80 max-w-full space-y-3 rounded-xl border p-4">
      {/* A new key plays the fade again, so a switch to another kind is noticed. */}
      <div key={kind} className="space-y-1 break-words duration-500 animate-in fade-in motion-reduce:animate-none">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
        {warnings.map((warning) => (
          <p key={warning} className="text-sm">
            {warning}
          </p>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(error)}
        </p>
      )}
      {state === "waiting" ? (
        <div className="flex flex-wrap gap-2">
          {ready && (
            <Button disabled={busy} onClick={() => approve.mutate(undefined, showResult)} className={button}>
              {busy ? <LoaderCircle aria-hidden className="animate-spin" /> : <Check aria-hidden />} Approve
            </Button>
          )}
          {proposal.type === "draft" && (
            <Button variant={ready ? "outline" : "default"} disabled={busy} onClick={openForm} className={button}>
              {ready ? "Edit" : "Finish in the form"}
            </Button>
          )}
          <Button variant="ghost" disabled={busy} onClick={() => update({ state: "dismissed" })} className={button}>
            No
          </Button>
          {proposal.type === "draft" && kind && kind !== "away" && (
            <div className="w-full border-t pt-3">
              <KindButtons
                kind={kind}
                disabled={busy}
                onSwitch={(to) => {
                  // An error about the old kind says nothing about the new one.
                  approve.reset();
                  update({ proposal: switchProposal(proposal, to, me.user_id, today) });
                }}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-9 items-center justify-between gap-2 text-sm">
          <p ref={status} tabIndex={-1} className="flex items-center gap-2 outline-none">
            {state === "saved" && <Check aria-hidden className="size-4" />}
            {resultOf(card, me)}
          </p>
          {state === "saved" && back && (
            <Button variant="outline" disabled={busy} onClick={() => undo.mutate(undefined, showResult)} className={button}>
              Undo
            </Button>
          )}
          {state === "form" && (
            <Button variant="outline" onClick={openForm} className={button}>
              Open again
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function resultOf({ state, saved }: Card, me: PersonRef) {
  switch (state) {
    case "saved":
      // Two people can finish it in the same moment. The first one keeps the credit.
      return saved?.closed_by && saved.closed_by.user_id !== me.user_id ? `${saved.closed_by.name} got there first` : "Saved";
    case "undone":
      return "Undone";
    case "dismissed":
      return "Not changed";
    default:
      return "Opened in the form";
  }
}

/** How to put it back, or null when that has to be done on its own screen. */
function undoOfCard({ proposal, saved }: Card, me: PersonRef): TurnChange | null {
  if (proposal.type === "turn") return saved ? undoTurn(proposal, saved, me) : null;
  if (proposal.type === "favor") return proposal.action === "done" || proposal.action === "cancel" ? {} : null;
  return null;
}

const undoTurn = ({ turn }: TurnProposal, saved: Turn, me: PersonRef) =>
  saved.closed_by && saved.closed_by.user_id !== me.user_id ? null : undoOf(turn, me.user_id);
