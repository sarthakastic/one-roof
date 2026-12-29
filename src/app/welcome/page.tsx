import {
  CalendarDays,
  CalendarPlus,
  Check,
  House as HouseIcon,
  ListChecks,
  MessageCircleQuestion,
  Mic,
  Send,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

import { DemoButton } from "@/components/demo/demo-button";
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
import { TelegramChat } from "./telegram-chat";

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

// Only what the bot really does.
const TELEGRAM_FEATURES = [
  "Hear about favors, chores and events right away",
  "Accept a favor or finish a chore with one tap",
  "Send a text or voice note, in English or Hinglish",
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
          Share chores, favors and plans with your flatmates, with AI that understands English and Hinglish, in the app and on
          Telegram.
        </p>
        <GetStarted />
      </section>

      <div className="space-y-20 md:space-y-28">
        <section aria-labelledby="telegram" className="rise-in grid items-center gap-10 md:grid-cols-2 md:gap-12">
          <div className="space-y-4 text-center md:text-left">
            <Send aria-hidden strokeWidth={1.75} className="mx-auto size-7 md:mx-0" />
            <h2 id="telegram" className="text-3xl font-semibold tracking-tight text-balance">
              Run your flat from Telegram
            </h2>
            <p className="mx-auto max-w-md text-balance text-muted-foreground md:mx-0">
              Get updates and make changes without opening the app. Say “bartan ho gaye”, and AI gets the right chore
              ready for you to approve.
            </p>
            <ul className="mx-auto w-fit space-y-2 text-left text-sm md:mx-0">
              {TELEGRAM_FEATURES.map((text) => (
                <li key={text} className="flex gap-2">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0" /> {text}
                </li>
              ))}
            </ul>
          </div>
          <TelegramChat />
        </section>

        {/* The AI is in the middle, where people who only skim still see it. */}
        <Feature {...FEATURES[0]} />

        <section aria-labelledby="ai" className="space-y-10 md:space-y-14">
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

        <Feature {...FEATURES[1]} flipped />
        <Feature {...FEATURES[2]} />
      </div>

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

function Feature({ icon: Icon, title, text, flipped, ...shots }: (typeof FEATURES)[number] & { flipped?: boolean }) {
  return (
    <section
      className={cn(
        "rise-in grid items-center gap-8 md:gap-12",
        flipped ? "md:grid-cols-[2fr_1fr]" : "md:grid-cols-[1fr_2fr]",
      )}
    >
      <div className={cn("space-y-3 text-center md:text-left", flipped && "md:order-last")}>
        <Icon aria-hidden strokeWidth={1.75} className="mx-auto size-7 md:mx-0" />
        <h2 className="text-2xl font-semibold tracking-tight text-balance">{title}</h2>
        <p className="mx-auto max-w-sm text-balance text-muted-foreground md:mx-0">{text}</p>
      </div>
      <div className="min-w-0">
        <Screenshot {...shots} />
      </div>
    </section>
  );
}

function GetStarted() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Link href="/login" className={buttonVariants({ size: "lg", className: "h-11 px-6 text-base" })}>
        Get started
      </Link>
      <DemoButton className="h-11 px-5 text-base" />
    </div>
  );
}
