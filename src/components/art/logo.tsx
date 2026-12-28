import { cn } from "@/lib/utils";

/** One roof over one door. The browser tab uses the same drawing (src/app/icon.svg). */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground", className)}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[62%]">
        <path d="M2.5 12 12 4l9.5 8" />
        <path d="M5.5 10v10h13V10" />
        <path d="M10 20v-5h4v5" />
      </svg>
    </span>
  );
}
