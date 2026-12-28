type Props = { art: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode };

/** What a list shows when there's nothing in it. */
export function EmptyState({ art, title, children, action }: Props) {
  return (
    <div className="space-y-4 rounded-xl border border-dashed p-6 text-center">
      {art}
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        {children && <p className="text-sm text-balance text-muted-foreground">{children}</p>}
      </div>
      {action}
    </div>
  );
}
