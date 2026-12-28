import { Mail, Phone } from "lucide-react";
import { AUTH_COPY } from "@/lib/auth-copy";
import { CONTACT } from "@/lib/contact";
import type { StaffLang } from "@/lib/staff-copy";

const row =
  "flex min-h-11 items-center gap-2 text-(--accent-text) underline underline-offset-4 wrap-anywhere";

export function ContactLinks({ lang }: { lang: StaffLang }) {
  const t = AUTH_COPY[lang];
  return (
    <ul>
      <li>
        <a href={CONTACT.phoneHref} className={row}>
          <Phone aria-hidden className="h-5 w-5 shrink-0" />
          <span className="sr-only">{t.call}: </span>
          {CONTACT.phone}
        </a>
      </li>
      {CONTACT.emails.map((email) => (
        <li key={email}>
          <a href={`mailto:${email}`} className={row}>
            <Mail aria-hidden className="h-5 w-5 shrink-0" />
            <span className="sr-only">{t.write}: </span>
            {email}
          </a>
        </li>
      ))}
    </ul>
  );
}
