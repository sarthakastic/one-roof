import type { Metadata } from "next";

import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { WHATSAPP_LOGIN } from "@/lib/google-auth";

export const metadata: Metadata = { title: "Privacy · One Roof" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="29 December 2026">
      <LegalSection title="In short">
        <p>
          One Roof keeps what your flat needs to run together. There are no ads or tracking, and your details are
          never sold.
        </p>
      </LegalSection>

      <LegalSection title="What we keep">
        <ul>
          <li>
            <strong>Your account:</strong> the name you choose and your Google email address
            {WHATSAPP_LOGIN && ", or your WhatsApp number if you log in with it"}.
          </li>
          <li>
            <strong>Your flat:</strong> its name, type, city and, if someone adds it, its address.
          </li>
          <li>
            <strong>What you add:</strong> chores, favors, events, days away, statuses and notes.
          </li>
          <li>
            <strong>History:</strong> who did what in the flat, and when.
          </li>
          <li>
            <strong>Telegram, if you connect it:</strong> the number of your chat with our bot, the last few messages
            in it, and changes waiting for your approval.
          </li>
          <li>
            <strong>The demo:</strong> what you do in the sample flat, kept without your name or email. Only you can
            open it.
          </li>
          <li>
            <strong>On your device:</strong> cookies that keep you logged in, and small settings such as the last flat
            you opened.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Who can see it">
        <ul>
          <li>Flatmates see your name and what you add to the flat. They can&apos;t see your email or phone number.</li>
          <li>Someone who moves out can still see the flat&apos;s history up to the day they left.</li>
          <li>Anyone with an invite link can see the flat&apos;s name and who invited them.</li>
        </ul>
      </LegalSection>

      <LegalSection title="AI features">
        <p>
          Quick add, Ask AI, voice and messages to the Telegram bot use Google&apos;s Gemini. They only run when you use them. Google then
          receives what you type or say, your flatmates&apos; names, and the titles and dates of chores, favors, events
          and trips. It doesn&apos;t receive notes, email addresses, phone numbers or the flat&apos;s address unless
          you type or say them.
        </p>
        <p>
          Google may use what it receives to improve its products, and people may review it, so don&apos;t share
          anything sensitive. One Roof doesn&apos;t keep your recordings or your chats with AI, except for a short while on Telegram (see
          below).
        </p>
      </LegalSection>

      <LegalSection title="Telegram">
        <p>
          This is off unless you connect it in My account. Your updates then pass through Telegram, including
          flatmates&apos; names and the titles of chores, favors and events. Send /stop to the bot, or disconnect in
          settings, to end it. Messages already sent stay in your Telegram chat until you delete them there.
        </p>
        <p>
          What you write or say to the bot goes to Google&apos;s Gemini, as described above. The bot uses your last few
          messages for 15 minutes to understand follow-ups, then they&apos;re cleared the next time anyone writes to it.
          Voice notes aren&apos;t kept by One Roof.
        </p>
      </LegalSection>

      <LegalSection title="Companies that help run One Roof">
        <p>
          Supabase handles login. Google handles Google login and the AI features. Telegram delivers updates to people
          who connect it.
          {WHATSAPP_LOGIN && " Meta delivers login codes on WhatsApp."} Hosting companies run the website and store its
          data. Some of them may handle data outside India.
        </p>
      </LegalSection>

      <LegalSection title="Deleting your account">
        <p>
          You can do this yourself in My account. Your login, email, phone number, Telegram connection and profile name are erased, and
          you leave all your flats.
        </p>
        <p>
          <strong>The flat&apos;s history stays</strong>, because it belongs to everyone who lived there. It includes
          your name as it was written at the time, and what you added to the flat. Copies in backups go when those
          backups expire.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
