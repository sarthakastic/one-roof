"use client";

import { Columns3, List, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { LoadError, LoadingRows } from "@/components/layout/states";
import { buttonVariants } from "@/components/ui/button";
import { useMembers } from "@/components/workspaces/queries";
import { countUnassigned, type ChoreBoard, type PersonRef, type Turn, type TurnChange } from "@/lib/chores";
import { getChoresView, setChoresView, type ChoresView } from "@/lib/chores-view";
import { cn } from "@/lib/utils";

import { BoardView } from "./board-view";
import { ListView } from "./list-view";
import { PillOption } from "./pill-option";
import { useChangeTurn, useChoreBoard } from "./queries";

export type Whose = "everyone" | "mine" | "unassigned";

export type ViewProps = {
  flatId: string;
  board: ChoreBoard;
  me: PersonRef;
  whose: Whose;
  /** The same choice as groupTurns takes it. */
  onlyFor: string | null | undefined;
  flatmates: PersonRef[];
  onChange: (turn: Turn, change: TurnChange) => void;
};

export function ChoresScreen({ flatId, me }: { flatId: string; me: PersonRef }) {
  const { data: board, error, refetch } = useChoreBoard(flatId);
  const { data: members } = useMembers(flatId);
  const changeTurn = useChangeTurn(flatId, me);
  const [whose, setWhose] = useState<Whose>("everyone");
  const [view, setView] = useState<ChoresView>(getChoresView);

  if (error && !board) return <LoadError error={error} onRetry={() => refetch()} />;
  if (!board) return <LoadingRows />;

  const addLink = (
    <Link href={`/w/${flatId}/chores/new`} className={cn(buttonVariants({ size: "lg" }))}>
      <Plus aria-hidden /> Add a chore
    </Link>
  );

  if (board.chores.length === 0) {
    return (
      <div className="space-y-4 rounded-xl border border-dashed p-6 text-center">
        <div className="space-y-1">
          <p className="font-medium">No chores yet</p>
          <p className="text-sm text-muted-foreground">
            Add dishes, bins or cleaning, and One Roof will keep track of whose turn it is.
          </p>
        </div>
        {addLink}
      </div>
    );
  }

  function switchTo(next: ChoresView) {
    setView(next);
    setChoresView(next);
  }

  const onlyFor = { everyone: undefined, mine: me.user_id, unassigned: null }[whose];
  const unassigned = countUnassigned(board);
  const View = view === "board" ? BoardView : ListView;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <fieldset className="flex gap-2">
          <legend className="sr-only">Layout</legend>
          <PillOption type="radio" name="view" checked={view === "list"} onChange={() => switchTo("list")}>
            <List aria-hidden className="size-4" /> List
          </PillOption>
          <PillOption type="radio" name="view" checked={view === "board"} onChange={() => switchTo("board")}>
            <Columns3 aria-hidden className="size-4" /> Board
          </PillOption>
        </fieldset>
        <div className="ml-auto">{addLink}</div>
        <fieldset className="flex w-full flex-wrap gap-2">
          <legend className="sr-only">Whose chores to show</legend>
          <PillOption type="radio" name="whose" checked={whose === "everyone"} onChange={() => setWhose("everyone")}>
            Everyone
          </PillOption>
          <PillOption type="radio" name="whose" checked={whose === "mine"} onChange={() => setWhose("mine")}>
            Mine
          </PillOption>
          <PillOption
            type="radio"
            name="whose"
            checked={whose === "unassigned"}
            onChange={() => setWhose("unassigned")}
          >
            Unassigned {unassigned > 0 && <span className="tabular-nums">{unassigned}</span>}
          </PillOption>
        </fieldset>
      </div>
      <View
        flatId={flatId}
        board={board}
        me={me}
        whose={whose}
        onlyFor={onlyFor}
        flatmates={(members ?? []).map(({ user_id, name }) => ({ user_id, name }))}
        onChange={(turn, change) => changeTurn.mutate({ turn, change })}
      />
    </div>
  );
}
