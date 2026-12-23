"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon, type IconName } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";

interface NavProps {
  /** The owner's own area, or the platform's administration. */
  area: "dashboard" | "admin";
  /** Shows the way to the administration; the server checks the right on every page. */
  isAdmin?: boolean;
  /** Customers' messages the owner has not read yet. */
  newMessages?: number;
  locale: Locale;
  t: Messages;
}

/** Sidebar on wide screens; a top bar with a slide-over menu on phones and tablets. */
export function DashboardNav(props: NavProps) {
  const { t } = props;
  const nav = t.dashboard.nav;
  const [open, setOpen] = useState(false);
  const home = (
    <Link href={props.area === "admin" ? "/admin" : "/dashboard"} onClick={() => setOpen(false)} className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
      <Logo name={t.common.appName} />
    </Link>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-55 shrink-0 flex-col gap-7 border-r border-border bg-subtle px-3.5 py-5 lg:flex">
        <div className="px-2">
          {home}
          {props.area === "admin" && <p className="mt-1 text-sm text-muted">{t.admin.title}</p>}
        </div>
        <NavContent {...props} />
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-4 py-2.5 lg:hidden">
        {home}
        <IconButton icon="menu" label={nav.openMenu} aria-expanded={open} onClick={() => setOpen(true)} />
      </header>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="dashboard-menu"
        className="m-0 mr-auto h-dvh max-h-none w-72 max-w-[85vw] border-y-0 border-l-0"
      >
        <div className="flex h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between pl-2">
            <span id="dashboard-menu">{home}</span>
            <IconButton icon="close" label={nav.closeMenu} onClick={() => setOpen(false)} />
          </div>
          <NavContent {...props} onNavigate={() => setOpen(false)} />
        </div>
      </Dialog>
    </>
  );
}

interface NavLink {
  href: string;
  label: string;
  icon: IconName;
  active?: boolean;
  count?: number;
}

function dashboardLinks(pathname: string, t: Messages, isAdmin?: boolean, newMessages?: number): NavLink[] {
  const nav = t.dashboard.nav;
  const onBookings = /^\/dashboard\/(sites\/[^/]+\/)?bookings$/.test(pathname);
  return [
    {
      href: "/dashboard",
      label: nav.websites,
      icon: "website",
      active: pathname === "/dashboard" || (pathname.startsWith("/dashboard/sites") && !onBookings),
    },
    { href: "/dashboard/bookings", label: t.bookings.title, icon: "calendar", active: onBookings },
    { href: "/dashboard/messages", label: t.inbox.title, icon: "mail", active: pathname === "/dashboard/messages", count: newMessages },
    { href: "/dashboard/subscriptions", label: nav.subscriptions, icon: "card", active: pathname === "/dashboard/subscriptions" },
    { href: "/dashboard/account", label: nav.account, icon: "user", active: pathname === "/dashboard/account" },
    ...(isAdmin ? [{ href: "/admin", label: t.admin.title, icon: "shield" } as const] : []),
  ];
}

function adminLinks(pathname: string, t: Messages): NavLink[] {
  const nav = t.admin.nav;
  const link = (path: string, label: string, icon: IconName): NavLink => ({ href: path, label, icon, active: pathname.startsWith(path) });
  return [
    link("/admin/users", nav.users, "user"),
    link("/admin/websites", nav.websites, "website"),
    link("/admin/subscriptions", nav.subscriptions, "card"),
    link("/admin/ai", nav.ai, "assistant"),
    link("/admin/settings", nav.settings, "settings"),
    link("/admin/log", nav.log, "history"),
    { href: "/dashboard", label: nav.back, icon: "arrow-left" },
  ];
}

function NavContent({ area, isAdmin, newMessages, locale, t, onNavigate }: NavProps & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const links = area === "admin" ? adminLinks(pathname, t) : dashboardLinks(pathname, t, isAdmin, newMessages);

  return (
    <>
      <nav className="flex flex-col gap-1">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={link.active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-lg px-3 transition-colors duration-150",
              "focus-visible:outline-2 focus-visible:outline-accent",
              link.active ? "bg-[#e4e4e9] text-foreground" : "text-muted hover:bg-subtle-strong/60 hover:text-foreground",
            )}
          >
            {/* The count sits on the icon: beside it, longer Georgian labels leave no room. */}
            <span className="relative">
              <Icon name={link.icon} className="size-5" />
              {link.count ? (
                <span className="absolute -top-2 -right-2 min-w-4.5 rounded-full bg-accent px-1 text-center text-[11px] leading-4.5 font-semibold text-accent-foreground tabular-nums">
                  {link.count > 9 ? "9+" : link.count}
                  <span className="sr-only"> {t.inbox.new}</span>
                </span>
              ) : null}
            </span>
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto px-2">
        <LanguageSwitcher current={locale} label={t.common.language} />
      </div>
    </>
  );
}
