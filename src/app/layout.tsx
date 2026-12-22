import type { Metadata } from "next";
import { Inter, Noto_Sans_Georgian } from "next/font/google";
import { headers } from "next/headers";
import { getMessages } from "@/i18n/server";
import { SITE_HEADER } from "@/lib/site-host";
import { loadPublishedPage } from "@/server/published-site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const georgian = Noto_Sans_Georgian({
  variable: "--font-georgian",
  subsets: ["georgian"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.common.appName, description: t.home.subtitle };
}

/** The page language: a published site's own on its address, otherwise the user's interface language. */
async function htmlLang(): Promise<string> {
  const [subdomain, segment] = (await headers()).get(SITE_HEADER)?.split("/") ?? [];
  const page = subdomain && segment ? await loadPublishedPage(subdomain, segment) : null;
  return page?.ctx.locale ?? (await getMessages()).locale;
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={await htmlLang()}
      className={`${inter.variable} ${georgian.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
