import type { Metadata } from "next";

import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Terms · One Roof" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="28 December 2026">
      <LegalSection title="What One Roof is">
        <p>
          One Roof helps people who live together share chores, favors and plans. It&apos;s a free personal project, made
          for people living in India. By using it, you agree to these terms.
        </p>
      </LegalSection>

      <LegalSection title="Using it">
        <ul>
          <li>You need to be 18 or older.</li>
          <li>Use your own account, and only share invite links with people you want in your flat.</li>
          <li>Only add things about other people that they&apos;d be fine with.</li>
          <li>Don&apos;t use One Roof to harass anyone, break the law, or try to break into it or overload it.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What you add">
        <p>
          It stays yours. You let One Roof store it and show it to your flatmates. A flat&apos;s history is permanent, as
          the privacy page explains.
        </p>
      </LegalSection>

      <LegalSection title="AI can be wrong">
        <p>Check what the assistant suggests before you approve it.</p>
      </LegalSection>

      <LegalSection title="No guarantees">
        <p>
          One Roof is provided as it is. It may change, have faults or stop, so don&apos;t rely on it for anything urgent
          or safety related. As far as the law allows, we aren&apos;t responsible for losses from using it. Agreements
          between flatmates are between you.
        </p>
      </LegalSection>

      <LegalSection title="Ending it">
        <p>
          You can delete your account at any time in Account settings. Accounts that break these terms may be closed.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
