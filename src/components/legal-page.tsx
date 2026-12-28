import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { CONTACT } from "@/lib/contact";

export type LegalText = {
  title: string;
  updated: string;
  intro: string;
  parts: { title: string; points: string[] }[];
  contact: string;
};

function Text({ text, lang }: { text: LegalText; lang: "en" | "bn" }) {
  const Title = lang === "en" ? "h1" : "h2";
  const PartTitle = lang === "en" ? "h2" : "h3";
  return (
    <section id={lang} lang={lang} className="scroll-mt-6">
      <Title className="type-title">{text.title}</Title>
      <p className="type-small mt-1 text-(--text-muted)">{text.updated}</p>
      <p className="mt-4">{text.intro}</p>
      {text.parts.map((part) => (
        <div key={part.title} className="mt-8">
          <PartTitle className="font-semibold">{part.title}</PartTitle>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            {part.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-8">
        {text.contact}{" "}
        <a href={CONTACT.phoneHref} className="underline underline-offset-4">
          {CONTACT.phone}
        </a>
        {CONTACT.emails.map((email) => (
          <span key={email}>
            ,{" "}
            <a
              href={`mailto:${email}`}
              className="underline underline-offset-4 wrap-anywhere"
            >
              {email}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}

export function LegalPage({ en, bn }: { en: LegalText; bn: LegalText }) {
  return (
    <div className="app-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 pt-4">
        <Link
          href="/"
          aria-label="TableOS home"
          className="inline-flex min-h-11 items-center rounded-lg"
        >
          <BrandLogo />
        </Link>
        <a href="#bn" lang="bn" className="ui-button">
          বাংলায় পড়ুন
        </a>
      </header>
      <main className="mx-auto max-w-3xl space-y-16 px-4 py-10">
        <Text lang="en" text={en} />
        <Text lang="bn" text={bn} />
      </main>
    </div>
  );
}
