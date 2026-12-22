import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Action, ImageRef, SectionOf, SectionType } from "@/lib/site/content-schema";
import { actionHref, text, type RenderContext } from "./render-context";

/** Props of every section component. */
export type SectionProps<T extends SectionType> = { section: SectionOf<T>; ctx: RenderContext };

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>;
}

/** Outer frame of every section: anchor id, editor node id, spacing and background. */
export function SectionShell({
  id,
  tone = "bg",
  className,
  children,
}: {
  id: string;
  tone?: "bg" | "surface";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} data-node-id={id} className={cn("s-section", tone === "surface" && "s-surface", className)}>
      {children}
    </section>
  );
}

export function SectionHeading({
  ctx,
  heading,
  intro,
  align = "start",
}: {
  ctx: RenderContext;
  heading: Parameters<typeof text>[1];
  intro?: Parameters<typeof text>[1];
  align?: "start" | "center";
}) {
  const h = text(ctx, heading);
  const i = text(ctx, intro);
  if (!h && !i) return null;
  return (
    <div className={cn("mb-10 max-w-2xl sm:mb-14", align === "center" && "mx-auto text-center")}>
      {h && <h2 className="s-heading text-3xl sm:text-4xl">{h}</h2>}
      {i && <p className="s-muted mt-4 text-lg">{i}</p>}
    </div>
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
      decoding="async"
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
