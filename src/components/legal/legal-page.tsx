import { LegalLinks } from "@/components/legal/legal-links";
import { PageShell } from "@/components/layout/page-shell";

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

type Props = { title: string; updated: string; children: React.ReactNode };

export function LegalPage({ title, updated, children }: Props) {
  return (
    <PageShell title={title} description={`Last updated ${updated}`}>
      {children}
      {CONTACT && (
        <LegalSection title="Contact">
          <p>
            Questions, or something you want corrected or removed? Write to{" "}
            <a href={`mailto:${CONTACT}`} className="break-all underline underline-offset-4">
              {CONTACT}
            </a>
            .
          </p>
        </LegalSection>
      )}
      <LegalLinks />
    </PageShell>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 text-sm leading-relaxed [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}
