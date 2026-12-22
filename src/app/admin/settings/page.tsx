import type { Metadata } from "next";
import { PageTitle, Section } from "@/components/admin/parts";
import { SettingsForm } from "@/components/admin/settings-form";
import { TemplateToggles } from "@/components/admin/template-toggles";
import { Card } from "@/components/ui/card";
import { getMessages } from "@/i18n/server";
import { getAdminSettings, listAllTemplates } from "@/server/admin/settings";
import { requireAdminPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.settings.title} – ${t.common.appName}` };
}

export default async function SettingsPage() {
  await requireAdminPage("/admin/settings");
  const [{ locale, t }, values, templates] = await Promise.all([getMessages(), getAdminSettings(), listAllTemplates()]);
  const ts = t.admin.settings;

  return (
    <>
      <PageTitle text={ts.text}>{ts.title}</PageTitle>
      <SettingsForm values={values} t={t} />
      <Section title={ts.templatesTitle} text={ts.templatesText}>
        <Card className="p-6 md:p-8">
          <TemplateToggles templates={templates} locale={locale} t={t} />
        </Card>
      </Section>
    </>
  );
}
