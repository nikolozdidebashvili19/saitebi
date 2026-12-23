import { cn } from "@/lib/cn";
import { MenuDisclosure } from "../menu-disclosure";
import { headline, text, type RenderContext } from "../render-context";
import { ActionLink, Container, SiteImg, type SectionProps as Props } from "../ui";

function Brand({ section, ctx, className }: Props<"navigation"> & { className: string }) {
  const logo = section.props.logo;
  return (
    <a href="#hero" className="flex min-w-0 shrink-0 items-center gap-3 max-lg:shrink" aria-label={ctx.businessName}>
      {logo && ctx.media[logo.mediaId] ? (
        <SiteImg ctx={ctx} image={logo} sizes="160px" eager className="h-10 w-auto max-w-[160px] object-contain" />
      ) : (
        <span className={cn("s-heading truncate leading-snug", className)}>{headline(ctx.content.theme, ctx.businessName)}</span>
      )}
    </a>
  );
}

/** Links to the site's other languages; only published bilingual sites have them. */
function LanguageLinks({ ctx, className }: { ctx: RenderContext; className?: string }) {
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
          <a href={`#${link.target}`} className="s-underline inline-block py-1 decoration-transparent hover:decoration-current">
            {text(ctx, link.label)}
          </a>
        </li>
      ))}
    </ul>
  );
  const narrow = (
    <div className="flex shrink-0 items-center gap-4 lg:hidden">
      <LanguageLinks ctx={ctx} />
      {/* A native disclosure menu; works without JavaScript. */}
      {(links.length > 0 || cta) && (
        <MenuDisclosure label={ctx.t.site.menu}>
          {linkList("s-heading flex flex-col gap-1 text-2xl")}
          <ActionLink ctx={ctx} action={cta} className="mt-5 w-full" />
        </MenuDisclosure>
      )}
    </div>
  );
  const button = <ActionLink ctx={ctx} action={cta} className="min-h-11 shrink-0 px-5 py-2 text-[0.95rem]" />;
  const frame = { id: section.id, "data-node-id": section.id };

  // The name in the middle like a title page, the links in a row of their own.
  if (variant === "centered") {
    return (
      <header {...frame} className="s-border relative z-30 border-b bg-[var(--site-bg)] max-lg:sticky max-lg:top-0">
        <Container className="flex items-center justify-between gap-6 py-3 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:pt-6 lg:pb-3">
          <LanguageLinks ctx={ctx} className="max-lg:hidden" />
          <div className="min-w-0 lg:col-start-2">
            <Brand section={section} ctx={ctx} className="text-2xl lg:text-4xl" />
          </div>
          <div className="hidden justify-end lg:flex">{button}</div>
          {narrow}
        </Container>
        <nav aria-label={ctx.t.site.menu} className="hidden pb-4 lg:block">
          {linkList("flex flex-wrap justify-center gap-x-8 gap-y-1 px-8 text-[0.95rem]")}
        </nav>
      </header>
    );
  }
  return (
    <header {...frame} className={cn("sticky top-0 z-30", variant === "split" ? "s-primary" : "bg-[var(--site-bg)]")}>
      <Container className="flex items-center justify-between gap-8 py-3">
        <Brand section={section} ctx={ctx} className="text-2xl" />
        <nav aria-label={ctx.t.site.menu} className={cn("hidden min-w-0 flex-1 lg:block", variant === "simple" && "ml-4")}>
          {linkList(cn("flex flex-wrap items-center gap-x-6 text-[0.95rem]", variant === "split" ? "justify-center" : "justify-start"))}
        </nav>
        <div className="hidden shrink-0 items-center gap-6 lg:flex">
          <LanguageLinks ctx={ctx} />
          {button}
        </div>
        {narrow}
      </Container>
    </header>
  );
}
