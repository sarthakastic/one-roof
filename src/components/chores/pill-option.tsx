/** A radio button or checkbox that looks like a pill. */
export function PillOption({ children, ...input }: Omit<React.ComponentProps<"input">, "className">) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
      <input {...input} className="sr-only" />
      {children}
    </label>
  );
}
