import {
  CalendarDays,
  CalendarPlus,
  House as HouseIcon,
  ListChecks,
  MessageCircleQuestion,
  Mic,
  Sparkles,
} from "lucide-react";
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
];

// Only what the AI really does. Keep in step with the assistant.
const AI_FEATURES = [
  {
    icon: MessageCircleQuestion,
    title: "Ask about your flat",
    example: "Who's home this weekend?",
    text: "AI looks through your chores, calendar and favors, then answers.",
  },
  {
    icon: CalendarPlus,
    title: "Add things in one line",
    example: "Plumber kal 4 baje",
    text: "AI fills in the event, chore, favor or trip for you to check.",
  },
  {
    icon: ListChecks,
    title: "Update chores and favors",
    example: "Bartan ho gaye",
    text: "AI finds the right card and gets it ready to mark as done.",
  },
  {
    icon: Mic,
    title: "Speak instead of typing",
    example: "Ask everyone to buy milk",
    text: "Tap the mic and talk. AI turns it into text and gets to work.",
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
          Share chores, favors and plans with your flatmates, with AI that understands English and Hinglish.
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

      <section aria-labelledby="ai" className="space-y-10 pt-24 md:space-y-14 md:pt-32">
        <div className="rise-in space-y-3 text-center">
          <Sparkles aria-hidden strokeWidth={1.75} className="mx-auto size-7" />
          <h2 id="ai" className="text-3xl font-semibold tracking-tight text-balance">
            AI that helps run the flat
          </h2>
          <p className="mx-auto max-w-md text-balance text-muted-foreground">
            Ask or tell it anything about your flat, in English or Hinglish. Nothing is saved until you approve it.
          </p>
        </div>
        <div className="rise-in mx-auto max-w-3xl">
          <Screenshot
            desktop={askDesktop}
            mobile={askMobile}
            alt="The Ask AI screen: “Bartan ho gaye” becomes a card that marks the dishes as done once approved."
          />
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AI_FEATURES.map(({ icon: Icon, title, example, text }) => (
            <li key={title} className="rise-in space-y-3 rounded-xl border p-5">
              <Icon aria-hidden strokeWidth={1.75} className="size-6" />
              <h3 className="font-semibold tracking-tight">{title}</h3>
              <p className="w-fit rounded-2xl rounded-bl-sm bg-primary px-3 py-1.5 text-sm text-primary-foreground">
                “{example}”
              </p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
        <p className="text-center text-xs text-balance text-muted-foreground">
          Uses Google&apos;s Gemini, and only when you ask it to. AI can be wrong, so check before you approve.
        </p>
      </section>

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
