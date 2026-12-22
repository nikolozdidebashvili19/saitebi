import { messagesFor } from "@/i18n/dictionaries";
import { SITE_LOCALES } from "@/lib/domain";
import { getServerEnv } from "@/lib/env";

/** Shown for unknown addresses and for sites that are unpublished, suspended or expired. */
export default function SiteUnavailable() {
  // The visitor's language is unknown here, so both are shown.
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-8 px-6 py-16">
      {SITE_LOCALES.map((locale, i) => {
        const t = messagesFor(locale).siteUnavailable;
        const Heading = i === 0 ? "h1" : "h2";
        return (
          <section key={locale} lang={locale} className={i > 0 ? "border-t border-border pt-8" : undefined}>
            <Heading className="text-2xl font-semibold tracking-tight">{t.title}</Heading>
            <p className="mt-2 text-muted">{t.text}</p>
            <a href={`${getServerEnv().BETTER_AUTH_URL}/dashboard`} className="mt-4 inline-block text-sm font-medium text-accent hover:underline">
              {t.owner}
            </a>
          </section>
        );
      })}
    </main>
  );
}
