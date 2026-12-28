"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import { getEventCoordinates } from "@dnd-kit/utilities";
import { useState } from "react";

import { groupByDate, groupTurns, moveTo, needsDoingToday, STAGES, type Stage, type Turn } from "@/lib/chores";
import { cn } from "@/lib/utils";

import { BoardCard } from "./board-card";
import type { ViewProps } from "./chores-screen";
import { toastWithUndo } from "./toast-with-undo";
import { TodayLabel } from "./today-label";

const STAGE_IDS = Object.keys(STAGES) as Stage[];
const EMPTY: Record<Stage, string> = {
  upcoming: "Nothing coming up",
  todo: "All caught up",
  doing: "Nobody has started anything",
  done: "Nothing finished yet today",
};

/** Keeps the dragged label under the finger, so it never hides the heading it's over. */
const belowPointer: Modifier = ({ activatorEvent, draggingNodeRect, overlayNodeRect, transform, windowRect }) => {
  const start = activatorEvent && getEventCoordinates(activatorEvent);
  if (!start || !draggingNodeRect) return transform;
  const width = overlayNodeRect?.width ?? draggingNodeRect.width;
  const left = transform.x + start.x - width / 2;
  const maxLeft = (windowRect?.width ?? Infinity) - width - 8;
  return {
    ...transform,
    // Stays on screen near the edges.
    x: Math.max(8, Math.min(left, maxLeft)) - draggingNodeRect.left,
    y: transform.y + start.y - draggingNodeRect.top + 20,
  };
};

/**
 * Phones show one column at a time, and cards can be dropped on the headings above it.
 * Wider screens show every column. Each card's buttons do the same moves without dragging.
 */
export function BoardView({ flatId, board, me, onlyFor, flatmates, onChange }: ViewProps) {
  const [active, setActive] = useState<Stage>("todo");
  const [dragging, setDragging] = useState<Turn | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Hold briefly to drag, so a normal swipe still scrolls the page.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const { today } = board;
  const titles = new Map(board.chores.map((c) => [c.id, c.title]));
  const oneTime = new Set(board.chores.filter((c) => c.repeat === "once").map((c) => c.id));
  const titleOf = (turn: Turn) => titles.get(turn.chore_id) ?? "Chore";
  const groups = groupTurns(board, onlyFor);
  const missed = new Map(groups.overdue.map((g) => [g.latest.id, g.older.length + 1]));
  const columns: Record<Stage, Turn[]> = {
    upcoming: groups.upcoming,
    todo: [...groups.overdue.map((g) => g.latest), ...groups.dueToday],
    doing: groups.doing,
    done: groups.finished.filter((t) => t.status === "done"),
  };

  function move(turn: Turn, stage: Stage) {
    const change = moveTo(stage, turn, today);
    if (!change) return;
    onChange(turn, change);
    toastWithUndo(`${titleOf(turn)} moved to ${STAGES[stage]}`, { turn, change, me, onChange });
  }

  const turnOf = (id: string | number) => board.turns.find((t) => t.id === id);
  function drop({ active: card, over }: DragEndEvent) {
    setDragging(null);
    const turn = turnOf(card.id);
    const stage = over?.data.current?.stage as Stage | undefined;
    if (turn && stage) move(turn, stage);
  }

  const say = (id: string | number, rest: string) => {
    const turn = turnOf(id);
    return turn && `${titleOf(turn)} ${rest}`;
  };
  const stageName = (over: DragEndEvent["over"]) => over && STAGES[over.data.current?.stage as Stage];

  return (
    <DndContext
      id="chore-board"
      sensors={sensors}
      collisionDetection={pointerWithin}
      autoScroll={false}
      accessibility={{
        announcements: {
          onDragStart: ({ active: a }) => say(a.id, "picked up"),
          onDragOver: ({ active: a, over }) => (over ? say(a.id, `is over ${stageName(over)}`) : undefined),
          onDragEnd: ({ active: a, over }) => say(a.id, over ? `dropped on ${stageName(over)}` : "put back"),
          onDragCancel: ({ active: a }) => say(a.id, "put back"),
        },
      }}
      onDragStart={({ active: card }) => setDragging(turnOf(card.id) ?? null)}
      onDragCancel={() => setDragging(null)}
      onDragEnd={drop}
    >
      <div data-wide className="space-y-3">
        <div
          role="tablist"
          aria-label="Stages"
          className="sticky top-[53px] z-10 -mx-4 flex gap-1 border-b bg-background px-4 py-2 md:hidden"
        >
          {STAGE_IDS.map((stage) => (
            <StageTab
              key={stage}
              stage={stage}
              count={columns[stage].length}
              selected={active === stage}
              canDrop={dragging && !!moveTo(stage, dragging, today)}
              onSelect={() => setActive(stage)}
            />
          ))}
        </div>
        <div className="md:grid md:grid-cols-4 md:gap-3">
          {STAGE_IDS.map((stage) => (
            <Column
              key={stage}
              stage={stage}
              count={columns[stage].length}
              selected={active === stage}
              canDrop={dragging && !!moveTo(stage, dragging, today)}
            >
              {columns[stage].length > 0 ? (
                <div className="space-y-4">
                  {groupByDate(columns[stage], today).map(({ label, overdue, turns }) => (
                    <div key={label} className="space-y-2">
                      <h3 className={cn("px-1 text-xs font-medium text-muted-foreground", overdue && "text-destructive")}>
                        {turns.some((t) => needsDoingToday(t, today)) ? <TodayLabel>{label}</TodayLabel> : label}
                      </h3>
                      <ul aria-label={label} className="space-y-2">
                        {turns.map((turn) => (
                          <BoardCard
                            key={turn.id}
                            turn={turn}
                            stage={stage}
                            title={titleOf(turn)}
                            oneTime={oneTime.has(turn.chore_id)}
                            href={`/w/${flatId}/chores/${turn.chore_id}`}
                            today={today}
                            missed={missed.get(turn.id) ?? 0}
                            myId={me.user_id}
                            flatmates={flatmates}
                            onMove={(to) => move(turn, to)}
                            onChange={(change) => onChange(turn, change)}
                          />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="px-2 py-8 text-center text-sm text-muted-foreground">{EMPTY[stage]}</p>
              )}
            </Column>
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={null} modifiers={[belowPointer]} style={{ width: "max-content", height: "auto", maxWidth: "16rem" }}>
        {dragging && (
          <div className="truncate rounded-xl border bg-background px-4 py-2 text-sm font-medium shadow-lg motion-safe:rotate-2">
            {titleOf(dragging)}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

type DropProps = {
  stage: Stage;
  count: number;
  selected: boolean;
  /** Null when nothing is being dragged. */
  canDrop: boolean | null;
};

function StageTab({ stage, count, selected, canDrop, onSelect }: DropProps & { onSelect: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `tab-${stage}`, data: { stage }, disabled: !canDrop });
  return (
    <button
      ref={setNodeRef}
      type="button"
      role="tab"
      id={`tab-${stage}`}
      aria-selected={selected}
      aria-controls={`stage-${stage}`}
      onClick={onSelect}
      className={cn(
        "min-h-12 flex-1 rounded-lg border border-transparent px-1 text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected && "bg-muted font-medium text-foreground",
        canDrop && "border-dashed border-primary text-foreground",
        canDrop === false && !selected && "opacity-40",
        isOver && "border-solid bg-primary text-primary-foreground",
      )}
    >
      {STAGES[stage]} <span className="tabular-nums">{count}</span>
    </button>
  );
}

function Column({ stage, count, selected, canDrop, children }: DropProps & { children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `column-${stage}`, data: { stage }, disabled: !canDrop });
  return (
    <section
      ref={setNodeRef}
      id={`stage-${stage}`}
      aria-label={STAGES[stage]}
      className={cn(
        "rounded-xl transition-colors md:border-2 md:border-transparent md:bg-muted/60 md:p-2",
        !selected && "max-md:hidden",
        canDrop && "md:border-dashed md:border-border",
        isOver && "md:border-solid md:border-primary",
      )}
    >
      <h2 className="px-1 pt-1 pb-3 text-sm font-medium max-md:sr-only">
        {STAGES[stage]} <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
      </h2>
      {children}
    </section>
  );
}
