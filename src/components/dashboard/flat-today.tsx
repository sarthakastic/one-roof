import { MemberAvatar } from "@/components/workspaces/member-avatar";
import type { PersonRef, Turn } from "@/lib/chores";
import type { dashboardOf } from "@/lib/dashboard";

type Props = Pick<ReturnType<typeof dashboardOf>, "progress" | "doneBy" | "flatmatesTurns"> & {
  myId: string;
  titleOf: (turn: Turn) => string;
};

/** How the whole flat is doing: progress, who did what, and what flatmates still have to do. */
export function FlatToday({ progress: { done, total }, doneBy, flatmatesTurns, myId, titleOf }: Props) {
  if (total === 0 && doneBy.length === 0 && flatmatesTurns.length === 0) return null;
  const name = (person: PersonRef) => (person.user_id === myId ? "You" : person.name);
  const summary = done === total ? `All ${total} done 🎉` : `${done} of ${total} done`;

  return (
    <section aria-labelledby="flat-today" className="space-y-2">
      <h2 id="flat-today" className="text-sm font-medium text-muted-foreground">
        Flat today
      </h2>
      <div className="space-y-4 rounded-xl border p-4">
        {total > 0 && (
          <div className="space-y-2">
            <p className="font-medium">{summary}</p>
            <div
              role="progressbar"
              aria-label="Chores due today"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={done}
              aria-valuetext={`${done} of ${total} done`}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
            </div>
          </div>
        )}
        {doneBy.length > 0 && (
          <ul aria-label="Done today" className="space-y-3">
            {doneBy.map(({ person, turns }) => (
              <PersonLine key={person.user_id} name={person.name}>
                <span className="font-medium">{name(person)}</span> did {turns.map(titleOf).join(", ")}
              </PersonLine>
            ))}
          </ul>
        )}
        {flatmatesTurns.length > 0 && (
          <ul aria-label="Flatmates' turns" className="space-y-3">
            {flatmatesTurns.map((turn) => (
              <PersonLine key={turn.id} name={turn.assignee!.name}>
                <span className="text-muted-foreground">
                  {turn.assignee!.name} {turn.status === "doing" ? "is doing" : "has"} {titleOf(turn)}
                </span>
              </PersonLine>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function PersonLine({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-sm">
      <MemberAvatar name={name} className="size-6 text-[0.625rem]" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}
