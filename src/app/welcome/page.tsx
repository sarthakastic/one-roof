import { CalendarDays, HandHelping, ListChecks, Sparkles } from "lucide-react";
import Link from "next/link";

import { LegalLinks } from "@/components/legal/legal-links";
import { buttonVariants } from "@/components/ui/button";

const FEATURES = [
  {
    icon: ListChecks,
    title: "Chores that take turns",
    text: "Everyone sees whose turn it is. When someone's away, flatmates can cover.",
  },
  {
    icon: HandHelping,
    title: "Favors without the awkwardness",
    text: "Ask one flatmate or everyone to pick up milk or let the plumber in.",
  },
  {
    icon: CalendarDays,
    title: "One calendar for the flat",
    text: "Events, chores, favors and trips, so you know who's home and what's on.",
  },
  {
    icon: Sparkles,
    title: "Just say it",
    text: "Type or speak in English or Hinglish. You approve before anything is saved.",
  },
];

/** What visitors see at "/". Logged-in people go to their flat instead. */
export default function WelcomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-6">
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span aria-hidden className="flex size-9 items-center justify-center rounded-xl bg-primary text-lg">
            🏠
          </span>
          One Roof
        </span>
        <Link href="/login" className={buttonVariants({ variant: "outline", className: "h-10 px-4" })}>
          Log in
        </Link>
      </header>

      <section className="space-y-5 py-16 text-center sm:py-24">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Live together. Stay in sync.</h1>
        <p className="mx-auto max-w-md text-balance text-muted-foreground">
          One Roof helps flatmates share chores, favors and plans, so nobody has to keep reminding everyone.
        </p>
        <Link href="/login" className={buttonVariants({ size: "lg", className: "h-11 px-6 text-base" })}>
          Get started
        </Link>
      </section>

      <ul className="grid gap-3 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li key={title} className="space-y-2 rounded-xl border p-5">
            <Icon aria-hidden className="size-5" />
            <h2 className="font-medium">{title}</h2>
            <p className="text-sm text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>

      <footer className="mt-auto pt-10">
        <LegalLinks />
      </footer>
    </main>
  );
}
