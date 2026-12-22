import { CreateWebsiteForm } from "@/components/dashboard/create-website-form";
import { WizardShell } from "@/components/wizard/wizard-shell";
import { getMessages } from "@/i18n/server";
import { requireUserPage } from "@/server/session";

/** First step of website creation; the draft is saved from here on. */
export default async function NewWebsitePage() {
  await requireUserPage("/dashboard/new");
  const { locale, t } = await getMessages();
  return (
    <WizardShell step="business" title={t.createWebsite.title} description={t.createWebsite.subtitle} t={t}>
      <CreateWebsiteForm locale={locale} t={t} />
    </WizardShell>
  );
}
