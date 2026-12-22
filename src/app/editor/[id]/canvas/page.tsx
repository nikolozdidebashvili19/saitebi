import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CanvasApp } from "@/components/editor/canvas-app";
import { ApiError } from "@/server/api";
import { requireUserPage } from "@/server/session";
import { loadRenderContext } from "@/server/site-render";
import { getOwnedWebsite } from "@/server/websites";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The site inside the editor's iframe. Owner only; content updates arrive from the editor. */
export default async function EditorCanvasPage({ params, searchParams }: PageProps<"/editor/[id]/canvas">) {
  const [{ id }, { lang }] = await Promise.all([params, searchParams]);
  const user = await requireUserPage(`/editor/${id}`);
  const site = await getOwnedWebsite(user.id, id).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  });
  const ctx = await loadRenderContext(site, { locale: typeof lang === "string" ? lang : null, mode: "editor" });
  if (!ctx) notFound();
  return <CanvasApp initial={ctx} />;
}
