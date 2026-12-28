import { cn } from "@/lib/utils";

function Drawing({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 96 72"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("mx-auto h-18 w-24", className)}
    >
      {children}
    </svg>
  );
}

type Props = { className?: string };

/** Nothing left to do. */
export function CupDrawing(props: Props) {
  return (
    <Drawing {...props}>
      <path className="house-smoke" d="M37 22c-4-4 4-6 0-11" />
      <path className="house-smoke [animation-delay:1s]" d="M50 22c-4-4 4-6 0-11" />
      <path d="M24 29h39v17a13 13 0 0 1-13 13H37a13 13 0 0 1-13-13Z" />
      <path d="M63 33h5a8 8 0 0 1 0 16h-5" />
      <path d="M18 65h52" />
    </Drawing>
  );
}

/** Nothing new. */
export function CatDrawing(props: Props) {
  return (
    <Drawing {...props}>
      <path className="drawing-breath" d="M22 58c0-17 13-26 28-26s26 10 26 26" />
      <path d="M76 58c4-1 7-5 5-10" />
      <path className="fill-background" d="M12 58c-3-8 0-15 5-17l-1-8 7 5h7l7-5-1 8c5 4 6 12 2 17" />
      <path d="M18 48q2.5 2.5 5 0M29 48q2.5 2.5 5 0M25 53h3" />
      <path d="M8 58h76" />
      <path className="house-smoke" strokeWidth="2" d="M44 22h6l-6 7h6" />
      <path className="house-smoke [animation-delay:1.2s]" strokeWidth="2" d="M56 10h8l-8 9h8" />
    </Drawing>
  );
}

/** Nothing planned. */
export function CalendarDrawing(props: Props) {
  return (
    <Drawing {...props}>
      <path d="M36 13 48 5l12 8" />
      <rect x="22" y="13" width="52" height="50" rx="5" />
      <path d="M22 27h52M36 13v0" />
      <path d="M34 38h.01M48 38h.01M62 38h.01M34 51h.01M48 51h.01" strokeWidth="4" />
      <path d="M74 51 62 63v-7a5 5 0 0 1 5-5Z" />
    </Drawing>
  );
}

/** No chores yet. */
export function BroomDrawing(props: Props) {
  return (
    <Drawing {...props}>
      <g className="drawing-sweep">
        <path d="M62 6 46 38" />
        <path d="m37 35 17 8-3 7-19-9Z" />
        <path d="M32 41 22 60l25 6 4-16M31 62l5-11M39 64l4-9" />
      </g>
      <path d="M62 65h.01M70 61h.01M77 65h.01" strokeWidth="4" />
    </Drawing>
  );
}

/** Someone at the door. */
export function DoorDrawing(props: Props) {
  return (
    <Drawing {...props}>
      <path d="M32 65V9h32v56M20 65h56" />
      <path className="drawing-door" d="M32 9h32v56H32ZM57 37v4" />
      <path d="M38 9V5h20v4" />
    </Drawing>
  );
}
