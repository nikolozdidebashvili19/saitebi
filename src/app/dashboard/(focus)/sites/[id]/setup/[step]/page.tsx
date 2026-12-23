import { notFound, redirect } from "next/navigation";
import { BusinessStep } from "@/components/wizard/steps/business-step";
import { DesignStep } from "@/components/wizard/steps/design-step";
import { FeaturesStep } from "@/components/wizard/steps/features-step";
import { InfoStep } from "@/components/wizard/steps/info-step";
import { PhotosStep } from "@/components/wizard/steps/photos-step";
import { ReviewStep } from "@/components/wizard/steps/review-step";
import { TemplateStep } from "@/components/wizard/steps/template-step";
import type { Sketch } from "@/components/wizard/site-sketch";
import { sketchPhotos } from "@/components/wizard/sketch-photos";
import { WizardShell } from "@/components/wizard/wizard-shell";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { buildTheme } from "@/lib/site/build-theme";
import { availableFeatures, CATEGORY_FEATURES, sectionsFor } from "@/lib/site/catalog";
import { builtInTemplates } from "@/lib/site/templates";
import type { Feature } from "@/lib/domain";
import { canOpenStep, isWizardStep, pageOf, resumeStep, stepHref } from "@/lib/wizard";
import { loadOwnedWebsiteOr404 } from "@/server/owned-website-page";
import { requireUserPage } from "@/server/session";
import { getPlatformSettings } from "@/server/settings";
import { listTemplates } from "@/server/templates";
import { listMedia } from "@/server/media";

export default async function WizardStepPage({ params }: PageProps<"/dashboard/sites/[id]/setup/[step]">) {
  const { id, step: requested } = await params;
  if (!isWizardStep(requested)) notFound();
  const step = pageOf(requested);
  if (step !== requested) redirect(stepHref(id, step));

  const user = await requireUserPage(stepHref(id, step));
  const [website, { locale, t }] = await Promise.all([loadOwnedWebsiteOr404(user.id, id), getMessages()]);

  // Steps open in order; jumping ahead lands on the first unfinished step.
  if (!canOpenStep(step, website.wizardStep)) redirect(stepHref(id, resumeStep(website.wizardStep)));

  const [templates, media, { disabledFeatures, maxUploadBytes }] = await Promise.all([
    listTemplates(website.businessType),
    listMedia(user.id, id),
    getPlatformSettings(),
  ]);
  const template = templates.find((tpl) => tpl.id === website.templateId) ?? null;
  // Until the owner chooses a design, the sketch wears the first one offered.
  const fallback = builtInTemplates().find((design) => design.category === website.businessType)!.blueprint;
  const { theme: baseTheme, variants } = template ?? templates[0] ?? fallback;
  const available = availableFeatures(website.businessType, disabledFeatures);
  const firstVisit = website.selectedFeatures.length === 0;
  const features = firstVisit
    ? CATEGORY_FEATURES[website.businessType].recommended.filter((f) => available.includes(f))
    : (website.selectedFeatures as Feature[]);
  const sketch: Sketch = {
    name: website.businessName,
    businessType: website.businessType,
    variants,
    theme: buildTheme(baseTheme, website.designPreferences ?? {}),
    description: website.businessInfo?.shortDescription ?? "",
    phone: website.businessInfo?.phone ?? "",
    address: website.businessInfo?.address ?? "",
    ...sketchPhotos(media),
    sections: sectionsFor(features),
    items: website.details,
    locale,
  };

  const strong = step === "photos" ? t.wizard.photos.strong : step === "template" ? t.wizard.template.strong : null;
  let description: React.ReactNode = (
    <>
      {strong && <strong className="font-semibold text-foreground">{strong}</strong>} {t.wizard.steps[step].description}
    </>
  );
  let content: React.ReactNode;
  switch (step) {
    case "business":
      content = <BusinessStep website={website} t={t} />;
      break;
    case "template":
      content = (
        <TemplateStep
          website={website}
          templates={templates}
          coverUrl={media.find((m) => m.role === "cover")?.url ?? null}
          locale={locale}
          t={t}
        />
      );
      break;
    case "info":
      content = <InfoStep website={website} sketch={sketch} t={t} />;
      break;
    case "photos":
      content = <PhotosStep website={website} initialMedia={media} maxUploadBytes={maxUploadBytes} sketch={sketch} t={t} />;
      break;
    case "features":
      if (firstVisit) description = format(t.wizard.features.recommended, { businesses: t.businessTypes[website.businessType].plural });
      content = (
        <FeaturesStep
          website={website}
          available={available}
          initial={features}
          photos={media.filter((m) => m.role === "team" || m.role === "product")}
          maxUploadBytes={maxUploadBytes}
          sketch={sketch}
          t={t}
        />
      );
      break;
    case "design":
      content = <DesignStep website={website} baseTheme={baseTheme} sketch={sketch} t={t} />;
      break;
    case "review":
      content = (
        <ReviewStep
          website={website}
          template={template}
          photos={media}
          sketch={sketch}
          locale={locale}
          t={t}
        />
      );
      break;
  }

  return (
    <WizardShell
      websiteId={website.id}
      businessName={website.businessName}
      step={step}
      completed={website.wizardStep}
      title={t.wizard.steps[step].title}
      description={description}
      t={t}
    >
      {content}
    </WizardShell>
  );
}
