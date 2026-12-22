import { cn } from "@/lib/cn";
import { text } from "../render-context";
import { ActionLink, Container, SiteImg, type SectionProps as Props } from "../ui";

function Brand({ section, ctx }: Props<"navigation">) {
  const logo = section.props.logo;
  return (
    <a href="#hero" className="flex shrink-0 items-center gap-3" aria-label={ctx.businessName}>
      {logo && ctx.media[logo.mediaId] ? (
        <SiteImg ctx={ctx} image={logo} sizes="160px" eager className="h-10 w-auto max-w-[160px] object-contain" />
      ) : (
        <span className="s-heading text-xl">{ctx.businessName}</span>
      )}
    </a>
  );
}

/** Links to the site's other languages; only published bilingual sites have them. */
function LanguageLinks({ ctx, className }: { ctx: Props<"navigation">["ctx"]; className?: string }) {
  if (!ctx.languages || ctx.languages.length < 2) return null;
  return (
    <ul aria-label={ctx.t.site.language} className={cn("flex shrink-0 gap-3 text-sm", className)}>
      {ctx.languages.map((l) => (
        <li key={l.locale}>
          <a
            href={l.href}
            hrefLang={l.locale}
            lang={l.locale}
            aria-current={l.locale === ctx.locale ? "true" : undefined}
            className={l.locale === ctx.locale ? "font-semibold" : "s-muted"}
          >
            {ctx.t.site.languageNames[l.locale]}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Navigation({ section, ctx }: Props<"navigation">) {
  const { links, cta } = section.props;
  const variant = section.variant;
  const linkList = (className: string) => (
    <ul className={className}>
      {links.map((link) => (
        <li key={link.target}>
          <a href={`#${link.target}`} className="s-underline decoration-transparent hover:decoration-current">
            {text(ctx, link.label)}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <header
      id={section.id}
      data-node-id={section.id}
      className="s-border sticky top-0 z-30 border-b bg-[color-mix(in_srgb,var(--site-bg)_92%,transparent)] backdrop-blur"
    >
      <Container
        className={cn(
          "flex items-center gap-6 py-3",
          variant === "centered" ? "md:flex-col md:gap-3 md:py-4" : "justify-between",
        )}
      >
        <div className={cn("flex flex-1 items-center justify-between gap-4", variant === "centered" && "md:flex-none")}>
          <Brand section={section} ctx={ctx} />
          <LanguageLinks ctx={ctx} className="ml-auto md:hidden" />
          {/* Narrow screens: a native disclosure menu, no JavaScript needed. */}
          {(links.length > 0 || cta) && (
            <details className="s-details relative md:hidden">
              <summary className="s-btn s-btn-secondary min-h-0 px-3 py-1.5 text-sm">{ctx.t.site.menu}</summary>
              <div className="s-surface s-border s-radius absolute right-0 z-40 mt-2 w-60 border p-4 shadow-lg">
                {linkList("flex flex-col gap-3")}
                <ActionLink ctx={ctx} action={cta} className="mt-4 w-full" />
              </div>
            </details>
          )}
        </div>
        <nav
          aria-label={ctx.t.site.menu}
          className={cn("hidden items-center gap-7 md:flex", variant === "split" && "flex-1 justify-center")}
        >
          {linkList("flex items-center gap-7 text-[0.95rem]")}
        </nav>
        {variant !== "centered" && (
          <div className={cn("hidden md:flex", variant === "split" && "flex-1 justify-end")}>
            <ActionLink ctx={ctx} action={cta} className="min-h-0 py-2" />
          </div>
        )}
        <LanguageLinks ctx={ctx} className="hidden md:flex" />
      </Container>
    </header>
  );
}

export function Hero({ section, ctx }: Props<"hero">) {
  const p = section.props;
  const eyebrow = text(ctx, p.eyebrow);
  const subheading = text(ctx, p.subheading);
  const hasImage = Boolean(p.image && ctx.media[p.image.mediaId]);
  const variant = section.variant === "full_image" && !hasImage ? "centered" : section.variant;

  const copy = (light: boolean, align: "start" | "center") => (
    <div className={cn("flex flex-col gap-5", align === "center" && "items-center text-center")}>
      {eyebrow && <p className={cn("s-eyebrow", !light && "s-muted")}>{eyebrow}</p>}
      <h1 className="s-heading text-4xl sm:text-5xl lg:text-6xl">{text(ctx, p.heading)}</h1>
      {subheading && <p className={cn("max-w-xl text-lg sm:text-xl", !light && "s-muted")}>{subheading}</p>}
      {(p.primaryAction || p.secondaryAction) && (
        <div className={cn("mt-3 flex flex-wrap gap-3", align === "center" && "justify-center")}>
          <ActionLink ctx={ctx} action={p.primaryAction} />
          <ActionLink ctx={ctx} action={p.secondaryAction} variant="secondary" />
        </div>
      )}
    </div>
  );

  if (variant === "full_image") {
    return (
      <section id={section.id} data-node-id={section.id} className="relative isolate flex min-h-[78vh] items-end">
        <SiteImg ctx={ctx} image={p.image} sizes="100vw" eager className="absolute inset-0 -z-10 size-full object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/35 to-black/10" />
        <Container className="pt-32 pb-16 text-white sm:pb-24">{copy(true, "start")}</Container>
      </section>
    );
  }

  if (variant === "split") {
    return (
      <section id={section.id} data-node-id={section.id} className={cn(hasImage && "grid md:min-h-[78vh] md:grid-cols-2")}>
        {/* The copy lines up with the page; the photo runs to the window's edge. */}
        <div className={cn("s-section flex items-center px-5 sm:px-8", hasImage ? "md:pr-14 md:pl-[max(2rem,calc((100vw-72rem)/2+2rem))]" : "mx-auto max-w-6xl")}>
          {copy(false, "start")}
        </div>
        {hasImage && (
          <div className="relative max-md:aspect-[4/3]">
            <SiteImg ctx={ctx} image={p.image} sizes="(min-width: 768px) 50vw, 100vw" eager className="absolute inset-0 size-full object-cover" />
          </div>
        )}
      </section>
    );
  }

  if (variant === "minimal") {
    return (
      <section id={section.id} data-node-id={section.id} className="s-section">
        <Container className="max-w-4xl py-[calc(var(--site-space)/2)]">{copy(false, "start")}</Container>
      </section>
    );
  }

  // centered
  return (
    <section id={section.id} data-node-id={section.id} className="s-section">
      <Container className="flex max-w-4xl flex-col gap-12">
        {copy(false, "center")}
        {hasImage && (
          <SiteImg ctx={ctx} image={p.image} sizes="(min-width: 1024px) 896px, 100vw" eager className="s-radius aspect-[16/9] w-full object-cover" />
        )}
      </Container>
    </section>
  );
}
