import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Action, ImageRef, LocalizedText, SectionOf, SectionType, Theme } from "@/lib/site/content-schema";
import { actionHref, headingText, text, type RenderContext } from "./render-context";

/** Props of every section component. */
export type SectionProps<T extends SectionType> = { section: SectionOf<T>; ctx: RenderContext };

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 sm:px-8", className)}>{children}</div>;
}

/** A large heading, set small enough that its longest word stays whole. */
export function Heading({ as: Tag = "h2", size = "s-title", className, children }: { as?: "h1" | "h2" | "p"; size?: string; className?: string; children: string }) {
  const longest = Math.max(1, ...children.split(/[\s-]+/).map((word) => word.length));
  return (
    <div className={cn("s-fit", className)}>
      <Tag className={cn("s-heading", size)} style={{ "--longest-word": longest } as CSSProperties}>
        {children}
      </Tag>
    </div>
  );
}

/**
 * Outer frame of a content section: anchor and editor id, spacing, and the heading where the
 * theme puts it — above the content, beside it, in the middle, or on a painted band across the page.
 */
export function SectionShell({
  id,
  ctx,
  heading,
  intro,
  tone = "bg",
  layout = ctx.content.theme.headings,
  children,
}: {
  id: string;
  ctx: RenderContext;
  heading?: LocalizedText;
  intro?: LocalizedText;
  tone?: "bg" | "surface" | "primary" | "accent";
  /** For content that needs the page's whole width or a heading of its own beside it. */
  layout?: Theme["headings"];
  children: ReactNode;
}) {
  const h = headingText(ctx, heading);
  const i = text(ctx, intro);
  const title = h && <Heading>{h}</Heading>;
  const lead = i && <p className="s-muted max-w-[60ch] text-lg">{i}</p>;
  const wall = tone === "surface" ? "s-surface" : tone === "primary" ? "s-primary" : tone === "accent" ? "s-accent" : undefined;
  const painted = tone === "primary" || tone === "accent";
  const frame = { id, "data-node-id": id };

  if (!h && !i) {
    return (
      <section {...frame} className={cn("s-section", wall)}>
        <Container>{children}</Container>
      </section>
    );
  }
  if (layout === "band" && !painted) {
    return (
      <section {...frame}>
        <div className="s-surface py-8 sm:py-11">
          <Container className="grid gap-x-16 gap-y-3 lg:grid-cols-[7fr_5fr] lg:items-end">
            {title}
            {lead}
          </Container>
        </div>
        <Container className="pt-9 pb-[var(--site-space)] sm:pt-14">{children}</Container>
      </section>
    );
  }
  if (layout === "center") {
    return (
      <section {...frame} className={cn("s-section", wall)}>
        <Container>
          <div className="mx-auto mb-9 flex max-w-4xl flex-col items-center gap-4 text-center sm:mb-14">
            {title}
            {lead}
          </div>
          {children}
        </Container>
      </section>
    );
  }
  if (layout === "side") {
    return (
      <section {...frame} className={cn("s-section", wall)}>
        <Container className="grid gap-x-16 gap-y-9 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
          <div className="flex flex-col gap-4 lg:sticky lg:top-28 lg:self-start">
            {title}
            {lead}
          </div>
          <div className="min-w-0">{children}</div>
        </Container>
      </section>
    );
  }
  return (
    <section {...frame} className={cn("s-section", wall)}>
      <Container>
        <div className="mb-9 grid gap-x-16 gap-y-4 sm:mb-14 lg:grid-cols-[7fr_5fr] lg:items-end">
          {title}
          {lead}
        </div>
        {children}
      </Container>
    </section>
  );
}

/**
 * An uploaded image with every stored size in srcset. Missing images render
 * nothing, so a deleted photo never shows a broken image.
 */
export function SiteImg({
  ctx,
  image,
  sizes,
  className,
  eager = false,
}: {
  ctx: RenderContext;
  image: ImageRef | null | undefined;
  sizes: string;
  className?: string;
  eager?: boolean;
}) {
  const media = image ? ctx.media[image.mediaId] : undefined;
  if (!media || media.sources.length === 0) return null;
  const largest = media.sources[media.sources.length - 1];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pre-sized WebP variants from our storage
    <img
      src={largest.url}
      srcSet={media.sources.map((s) => `${s.url} ${s.width}w`).join(", ")}
      sizes={sizes}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      alt={text(ctx, image?.alt) || media.alt || ""}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding={eager ? "sync" : "async"}
      className={className}
    />
  );
}

export function ActionLink({
  ctx,
  action,
  variant = "primary",
  className,
}: {
  ctx: RenderContext;
  action: Action | null | undefined;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  if (!action) return null;
  const href = actionHref(ctx, action);
  if (!href) return null;
  const external = action.kind === "url" || action.kind === "whatsapp";
  return (
    <a
      href={href}
      className={cn("s-btn", variant === "primary" ? "s-btn-primary" : "s-btn-secondary", className)}
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
    >
      {text(ctx, action.label)}
    </a>
  );
}

/** Paragraphs from owner/AI prose, split on blank lines. */
export function Prose({ value, className }: { value: string; className?: string }) {
  const paragraphs = value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {paragraphs.map((p, i) => (
        <p key={i} className="s-prose">
          {p}
        </p>
      ))}
    </div>
  );
}

/** A name … price line with details under it, used by services, menus and plans. */
export function PriceLine({
  id,
  name,
  price,
  description,
  meta,
  photo,
}: {
  id: string;
  name: string;
  price: string;
  description?: string;
  meta?: string;
  photo?: ReactNode;
}) {
  return (
    <li data-node-id={id} className="flex gap-4 py-3.5">
      {photo}
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2.5 text-lg">
          <span className="min-w-0 font-medium break-words">{name}</span>
          {price && (
            <>
              <span aria-hidden className="s-leader" />
              <span className="font-semibold whitespace-nowrap tabular-nums">{price}</span>
            </>
          )}
        </p>
        {(description || meta) && (
          <p className="s-muted mt-0.5 max-w-[60ch]">
            {description}
            {description && meta && " · "}
            {meta && <span className="whitespace-nowrap tabular-nums">{meta}</span>}
          </p>
        )}
      </div>
    </li>
  );
}
