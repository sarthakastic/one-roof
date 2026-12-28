/** Marks the heading above chores that still have to be done today. */
export function TodayLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-full bg-amber-200 px-2.5 py-0.5 font-medium text-amber-950">{children}</span>
  );
}
