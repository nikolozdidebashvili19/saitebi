import Link from "next/link";
import { Icon } from "./icon";

export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 self-start rounded-md text-sm text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <Icon name="arrow-left" />
      {children}
    </Link>
  );
}
