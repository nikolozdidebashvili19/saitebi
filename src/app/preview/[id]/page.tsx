import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/ui/back-link";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SEGMENT, SEGMENT_OFF, SEGMENT_ON, SEGMENTED } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/state";
import { getMessages } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { getOwnedWebsite } from "@/server/websites";
import { ApiError } from "@/server/api";
import { requireUserPage } from "@/server/session";
import { loadRenderContext, siteLanguages } from "@/server/site-render";
import { siteMetadata } from "@/site/seo";
import { Site } from "@/site/site";

type Props = PageProps<"/preview/[id]">;

async function load({ params, searchParams }: Props) {
  const [{ id }, { lang }] = await Promise.all([params, searchParams]);
  return loadPreview(id, typeof lang === "string" ? lang : null);
}

/** Cached per request so metadata and page share one database read. */
const loadPreview = cache(async (id: string, lang: string | null) => {
  const user = await requireUserPage(`/preview/${id}`);
  const site = await getOwnedWebsite(user.id, id).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  });
  const ctx = await loadRenderContext(site, { locale: lang, mode: "preview" });
  return { id, site, ctx };
});

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { ctx } = await load(props);
  // Private preview: never indexed.
  return ctx ? siteMetadata(ctx, { noIndex: true }) : { robots: { index: false, follow: false } };
}

export default async function PreviewPage(props: Props) {
  const { id, site, ctx } = await load(props);
  const { t } = await getMessages();
  // The dashboard shows this page scaled down, without the bar.
  if (ctx && (await props.searchParams).view === "thumbnail") return <Site ctx={ctx} />;

  const bar = (
    <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-2 text-sm text-foreground">
      <BackLink href={`/dashboard/sites/${id}`}>{t.preview.back}</BackLink>
      <span className="mr-auto hidden truncate text-muted md:inline">{t.preview.noIndex}</span>
      {ctx && siteLanguages(site).length > 1 && (
        <div className={cn(SEGMENTED, "max-md:ml-auto")}>
          {siteLanguages(site).map((l) => (
            <Link
              key={l}
              href={`/preview/${id}?lang=${l}`}
              aria-current={l === ctx.locale ? "true" : undefined}
              className={cn(SEGMENT, l === ctx.locale ? SEGMENT_ON : SEGMENT_OFF)}
            >
              {l.toUpperCase()}
            </Link>
          ))}
        </div>
      )}
      {ctx && (
        <Link href={`/editor/${id}`} className={cn(buttonClasses("primary", "md"), siteLanguages(site).length < 2 && "max-md:ml-auto")}>
          <Icon name="edit" />
          {t.editor.edit}
        </Link>
      )}
    </div>
  );

  if (!ctx) {
    return (
      <>
        {bar}
        <main className="mx-auto w-full max-w-2xl px-6 py-16">
          <EmptyState icon="website" title={t.preview.notGenerated} />
        </main>
      </>
    );
  }
  return (
    <>
      {bar}
      <Site ctx={ctx} />
    </>
  );
}
