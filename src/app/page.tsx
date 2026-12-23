import type { Metadata } from "next";
import Link from "next/link";
import { EditDemo } from "@/components/landing/edit-demo";
import { ExampleSites } from "@/components/landing/example-sites";
import { sampleSerif } from "@/components/landing/fonts";
import { Highlight } from "@/components/landing/highlight";
import { PhotoCredits } from "@/components/landing/photo-credits";
import { Pricing } from "@/components/landing/pricing";
import { Steps } from "@/components/landing/steps";
import { LanguageSwitcher } from "@/components/language-switcher";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-price";
import { getPublicPricing } from "@/server/public-pricing";
import { addressSuffix } from "@/server/site-url";

const WRAP = "mx-auto w-full max-w-310 px-6";
const HEADING = "text-[clamp(28px,3.2vw,42px)] leading-[1.25] font-bold text-balance";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.home.title} – ${t.common.appName}`, description: t.home.subtitle };
}

export default async function HomePage() {
  // In this order: reading the language makes the page per-request, so the build never queries the database.
  const { locale, t } = await getMessages();
  const pricing = await getPublicPricing();
  const home = t.home;
  const price = formatPrice(pricing.priceMinor, pricing.currency, locale);

  return (
    <div className={sampleSerif.variable}>
      <header className={`${WRAP} flex items-center justify-between gap-x-3 py-4`}>
        <Logo name={t.common.appName} />
        <div className="flex items-center gap-2">
          <LanguageSwitcher current={locale} label={t.common.language} />
          <Link href="/login" className={cn(buttonClasses("ghost", "lg"), "max-sm:px-2.5")}>
            {home.login}
          </Link>
        </div>
      </header>

      <main>
        <section className={`${WRAP} grid items-end gap-x-16 gap-y-6 pt-[clamp(24px,4.4vw,64px)] pb-[clamp(32px,3.4vw,48px)] lg:grid-cols-[minmax(0,1fr)_330px]`}>
          <h1 className="text-[clamp(32px,4.3vw,60px)] leading-[1.2] font-bold text-balance">{home.title}</h1>
          <div>
            <p className="mb-5.5 text-xl leading-normal">{home.lead}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <Link href="/register" className={buttonClasses("primary", "lg")}>
                {home.cta}
              </Link>
              <p className="text-[17px] leading-[1.7]">
                <Highlight>{home.trialNote}</Highlight>
                <br />
                {format(home.priceNote, { price })}
              </p>
            </div>
          </div>
        </section>

        <section className={WRAP}>
          <EditDemo t={home.demo} site={home.samples.restaurantSite} />
        </section>

        <section className={`${WRAP} pt-24 sm:pt-32`}>
          <h2 className={`${HEADING} max-w-[20ch]`}>{home.steps.title}</h2>
          <Steps t={home.steps} samples={home.samples} siteAddress={`mta${addressSuffix()}`} />
        </section>

        <section className={`${WRAP} pt-24 sm:pt-32`}>
          <h2 className={`${HEADING} mb-9`}>{home.examples.title}</h2>
          <ExampleSites locale={locale} t={t} />
        </section>

        <section className="mt-24 bg-subtle sm:mt-32">
          <div className={`${WRAP} py-16 sm:py-22`}>
            <Pricing
              t={home.price}
              cta={home.cta}
              freePrice={formatPrice(0, pricing.currency, locale)}
              price={price}
              monthlyEdits={pricing.monthlyEdits}
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className={`${WRAP} flex flex-wrap items-center gap-x-7 gap-y-3 py-6 text-[15px] text-foreground/80`}>
          <Logo name={t.common.appName} />
          <PhotoCredits t={home.credits} />
          <p className="text-sm">{home.examples.note}</p>
        </div>
      </footer>
    </div>
  );
}
