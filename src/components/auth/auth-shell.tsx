import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/ui/logo";
import type { Locale } from "@/i18n/types";

interface AuthShellProps {
  locale: Locale;
  appName: string;
  languageLabel: string;
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthShell({
  locale,
  appName,
  languageLabel,
  title,
  subtitle,
  footer,
  children,
}: AuthShellProps) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/">
          <Logo name={appName} />
        </Link>
        <LanguageSwitcher current={locale} label={languageLabel} />
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-10 pb-24 sm:pt-20">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
