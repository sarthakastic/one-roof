import Link from "next/link";

type Props = { title: string; description?: React.ReactNode; children: React.ReactNode };

/** For pages outside a flat: account settings, all flats and past flats. */
export function PageShell({ title, description, children }: Props) {
  return (
    <main className="mx-auto max-w-lg space-y-6 px-4 py-8">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:underline">
        ← Home
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight break-words">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </header>
      {children}
    </main>
  );
}
