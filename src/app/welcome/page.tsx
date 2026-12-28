import { CalendarDays, House as HouseIcon, ListChecks, Sparkles } from "lucide-react";
import Link from "next/link";

import { House } from "@/components/art/house";
import { Logo } from "@/components/art/logo";
import { LegalLinks } from "@/components/legal/legal-links";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Screenshot } from "./screenshot";
import askDesktop from "./shots/ask-desktop.webp";
import askMobile from "./shots/ask-mobile.webp";
import calendarDesktop from "./shots/calendar-desktop.webp";
import calendarMobile from "./shots/calendar-mobile.webp";
import choresDesktop from "./shots/chores-desktop.webp";
import choresMobile from "./shots/chores-mobile.webp";
import homeDesktop from "./shots/home-desktop.webp";
import homeMobile from "./shots/home-mobile.webp";

const WINDOWS = Array.from({ length: 6 }, (_, i) => ({ key: String(i), lit: true }));

// The pictures show a made-up flat.
const FEATURES = [
  {
    icon: HouseIcon,
    title: "See who's home",
    text: "Everyone gets a window. It goes dark when they're away, and smoke rises once the day's chores are done.",
    desktop: homeDesktop,
    mobile: homeMobile,
    alt: "The Home screen: a house with a lit window for each flatmate at home, and favors that need a hand.",
  },
  {
    icon: ListChecks,
    title: "Chores that take turns",
    text: "Everyone sees whose turn it is. When someone's away, flatmates can cover.",
    desktop: choresDesktop,
    mobile: choresMobile,
    alt: "The Chores screen: today's dishes, bins and sweeping, each with the flatmate whose turn it is.",
  },
  {
    icon: CalendarDays,
    title: "One calendar for the flat",
    text: "Events, chores, favors and trips, so you know who's home and what's on.",
    desktop: calendarDesktop,
    mobile: calendarMobile,
    alt: "The Calendar screen: a month with trips, events, favors and chores marked on each day.",
  },
  {
    icon: Sparkles,
    title: "Just say it",
    text: "Type or speak in English or Hinglish. You approve before anything is saved.",
    desktop: askDesktop,
    mobile: askMobile,
    alt: "The Ask screen: “Bartan ho gaye” becomes a card that marks the dishes as done once approved.",
  },
];

/** What visitors see at "/". Logged-in people go to their flat instead. */
export default function WelcomePage() {
  return (
    <main className="mx-auto max-w-6xl overflow-x-clip px-4 py-6 md:px-8">
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Logo /> One Roof
        </span>
        <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "h-10 px-4")}>
          Log in
        </Link>
      </header>

      <section className="space-y-5 pt-12 pb-16 text-center md:pt-16 md:pb-24">
        <House windows={WINDOWS} smoke entrance className="mx-auto w-52 md:w-64" />
        <h1 className="pt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Live together. Stay in sync.
        </h1>
        <p className="mx-auto max-w-md text-balance text-muted-foreground">
          One Roof helps flatmates share chores, favors and plans, so nobody has to keep reminding everyone.
        </p>
        <GetStarted />
      </section>

      <ul className="space-y-20 md:space-y-28">
        {FEATURES.map(({ icon: Icon, title, text, ...shots }, i) => (
          <li
            key={title}
            className={cn(
              "rise-in grid items-center gap-8 md:gap-12",
              i % 2 === 0 ? "md:grid-cols-[1fr_2fr]" : "md:grid-cols-[2fr_1fr]",
            )}
          >
            <div className={cn("space-y-3 text-center md:text-left", i % 2 === 1 && "md:order-last")}>
              <Icon aria-hidden strokeWidth={1.75} className="mx-auto size-7 md:mx-0" />
              <h2 className="text-2xl font-semibold tracking-tight text-balance">{title}</h2>
              <p className="mx-auto max-w-sm text-balance text-muted-foreground md:mx-0">{text}</p>
            </div>
            <div className="min-w-0">
              <Screenshot {...shots} />
            </div>
          </li>
        ))}
      </ul>

      <section className="space-y-5 pt-24 pb-10 text-center md:pt-32">
        <h2 className="text-3xl font-semibold tracking-tight text-balance">Bring your flat under one roof</h2>
        <p className="text-balance text-muted-foreground">Create your flat, then share one link with your flatmates.</p>
        <GetStarted />
      </section>

      <footer className="border-t pt-4">
        <LegalLinks />
      </footer>
    </main>
  );
}

function GetStarted() {
  return (
    <Link href="/login" className={buttonVariants({ size: "lg", className: "h-11 px-6 text-base" })}>
      Get started
    </Link>
  );
}
