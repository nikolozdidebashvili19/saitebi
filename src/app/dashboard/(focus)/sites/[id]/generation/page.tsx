import { redirect } from "next/navigation";
import { GenerationProgress } from "@/components/generation/generation-progress";
import type { GenerationPlan } from "@/components/generation/plan-preview";
import { sampleItems } from "@/components/wizard/sample-items";
import { WizardShell } from "@/components/wizard/wizard-shell";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import type { Locale, Messages } from "@/i18n/types";
import { formatPrice } from "@/lib/format-price";
import { planContent } from "@/lib/site/assemble";
import { websiteContentSchema } from "@/lib/site/content-schema";
import { resumeStep, stepHref, WIZARD_STEPS } from "@/lib/wizard";
import { siteSourceOf } from "@/server/generation/generate";
import { listMedia } from "@/server/media";
import { loadOwnedWebsiteOr404 } from "@/server/owned-website-page";
import { requireUserPage } from "@/server/session";
import { getTemplateBlueprint, listTemplates } from "@/server/templates";
import { getOwnedWebsite } from "@/server/websites";

export default async function GenerationPage({ params }: PageProps<"/dashboard/sites/[id]/generation">) {
  const { id } = await params;
  const user = await requireUserPage(`/dashboard/sites/${id}/generation`);
  const [site, { locale, t }] = await Promise.all([loadOwnedWebsiteOr404(user.id, id), getMessages()]);

  // Generation has not been started yet: finish the wizard first.
  if (site.wizardStep < WIZARD_STEPS.length && site.status !== "generating") {
    redirect(stepHref(id, resumeStep(site.wizardStep)));
  }

  const stored = await getOwnedWebsite(user.id, id);
  const parsed = websiteContentSchema.safeParse(stored.content);
  const sections = parsed.success ? parsed.data.sections.map((s) => s.type) : [];

  const ready = site.status === "ready" && site.hasContent && !site.generation.errorCode;

  return (
    <WizardShell
      step="review"
      completed={site.wizardStep}
      businessName={site.businessName}
      title={ready ? t.generation.doneTitle : t.generation.title}
      description={site.status === "generating" ? t.generation.subtitle : undefined}
      t={t}
    >
      <GenerationProgress initial={site} sections={sections} plan={ready ? null : await loadPlan(user.id, stored, locale, t)} t={t} />
    </WizardShell>
  );
}

/** The same plan the generation job works from, described for the owner. */
async function loadPlan(
  userId: string,
  site: Awaited<ReturnType<typeof getOwnedWebsite>>,
  locale: Locale,
  t: Messages,
): Promise<GenerationPlan | null> {
  const template = (await listTemplates(site.businessType)).find((tpl) => tpl.id === String(site.templateId));
  if (!template) return null;
  const [blueprint, media] = await Promise.all([getTemplateBlueprint(template.id, site.businessType), listMedia(userId, String(site._id))]);
  const source = siteSourceOf(site);
  const content = planContent(blueprint, source, media);
  const sections = content.sections.map((s) => s.type).filter((type) => type !== "navigation" && type !== "hero" && type !== "footer");
  const sample = sampleItems(source.details, 4);
  const tg = t.generation;

  return {
    name: site.businessName,
    theme: content.theme,
    coverUrl: media.find((m) => m.role === "cover")?.url ?? null,
    sections,
    sample: sample && {
      section: sample.section,
      items: sample.items.map(({ id, name, price }) => ({
        id,
        name,
        price: price === undefined ? "" : formatPrice(Math.round(price * 100), "GEL", locale),
      })),
    },
    details: {
      planning: format(tg.planDetails.planning, {
        business: t.businessTypes[site.businessType].name,
        features: String(source.selectedFeatures.length),
        photos: String(media.length),
      }),
      writing: format(tg.planDetails.writing, { count: String(sections.length), names: sections.map((s) => tg.sectionNames[s]).join(", ") }),
      assembling: format(source.designPreferences.colors?.length ? tg.planDetails.ownColors : tg.planDetails.design, { name: template.name[locale] }),
    },
  };
}
