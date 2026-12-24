import { Fragment } from "react";
import type { Section } from "@/lib/site/content-schema";
import { cn } from "@/lib/cn";
import { SITE_FONT_VARIABLES } from "./fonts";
import { phoneDigits, type RenderContext } from "./render-context";
import { Trim } from "./patterns";
import { Booking, Contact, Footer, MapSection } from "./sections/contact";
import { Navigation } from "./sections/header";
import { Hero } from "./sections/hero";
import { About, Memberships, Menu, Offers, Products, Schedule, Services } from "./sections/offerings";
import { Faq, Gallery, Reviews, Team } from "./sections/people";
import { jsonLdScript, localBusinessJsonLd } from "./seo";
import { themeStyle } from "./theme";
import "./site.css";

function SectionView({ section, ctx }: { section: Section; ctx: RenderContext }) {
  switch (section.type) {
    case "navigation":
      return <Navigation section={section} ctx={ctx} />;
    case "hero":
      return <Hero section={section} ctx={ctx} />;
    case "about":
      return <About section={section} ctx={ctx} />;
    case "services":
      return <Services section={section} ctx={ctx} />;
    case "products":
      return <Products section={section} ctx={ctx} />;
    case "offers":
      return <Offers section={section} ctx={ctx} />;
    case "gallery":
      return <Gallery section={section} ctx={ctx} />;
    case "team":
      return <Team section={section} ctx={ctx} />;
    case "reviews":
      return <Reviews section={section} ctx={ctx} />;
    case "faq":
      return <Faq section={section} ctx={ctx} />;
    case "menu":
      return <Menu section={section} ctx={ctx} />;
    case "memberships":
      return <Memberships section={section} ctx={ctx} />;
    case "schedule":
      return <Schedule section={section} ctx={ctx} />;
    case "booking":
      return <Booking section={section} ctx={ctx} />;
    case "contact":
      return <Contact section={section} ctx={ctx} />;
    case "map":
      return <MapSection section={section} ctx={ctx} />;
    case "footer":
      return <Footer section={section} ctx={ctx} />;
  }
}

function FloatingActions({ ctx }: { ctx: RenderContext }) {
  const { call, whatsapp } = ctx.content.theme.floatingActions;
  const phone = ctx.info.phone;
  if (!phone || (!call && !whatsapp)) return null;
  const digits = phoneDigits(phone);
  // The ring keeps the buttons visible over sections painted in the main color.
  const className = "s-btn s-btn-primary min-h-11 px-4.5 py-2 text-[0.95rem] max-sm:flex-1 sm:ring-2 sm:ring-[var(--site-primary-text)]";
  return (
    // On phones a bar that takes its own space at the end of the page, so it never hides the last lines.
    <div className="z-40 flex gap-2 s-border max-sm:sticky max-sm:bottom-0 max-sm:border-t max-sm:bg-[var(--site-bg)] max-sm:px-4 max-sm:pt-2.5 max-sm:pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:fixed sm:right-6 sm:bottom-6">
      {whatsapp && (
        <a
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noopener noreferrer"
          className={className}
        >
          {ctx.t.site.whatsapp}
        </a>
      )}
      {call && (
        <a href={`tel:+${digits}`} className={className}>
          {ctx.t.site.call}
        </a>
      )}
    </div>
  );
}

/**
 * Renders a generated website. The single renderer for the owner's preview,
 * the editor canvas and the published site; `ctx.mode` only toggles forms.
 */
export function Site({ ctx, url, className }: { ctx: RenderContext; url?: string; className?: string }) {
  const trim = ctx.content.theme.trim;
  const firstContent = ctx.content.sections.find((s) => s.type !== "navigation");
  return (
    <div lang={ctx.locale} style={themeStyle(ctx.content.theme)} className={cn("s-root", SITE_FONT_VARIABLES, className)}>
      {firstContent && (
        <a href={`#${firstContent.id}`} className="s-btn s-btn-primary sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">
          {ctx.t.site.skipToContent}
        </a>
      )}
      {ctx.content.sections.map((section) => (
        <Fragment key={section.id}>
          {(section.type === "footer" || section.type === "offers") && trim && <Trim name={trim} />}
          <SectionView section={section} ctx={ctx} />
        </Fragment>
      ))}
      <FloatingActions ctx={ctx} />
      <script
        type="application/ld+json"
        // Built from owner data and escaped by jsonLdScript; not user HTML.
        dangerouslySetInnerHTML={{ __html: jsonLdScript(localBusinessJsonLd(ctx, url)) }}
      />
    </div>
  );
}
