import { Badge } from "@/components/ui/badge";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";

export function UserBadges({ user, t, className }: { user: { suspended: boolean; role: string; emailVerified: boolean }; t: Messages; className?: string }) {
  const tu = t.admin.users;
  return (
    <span className={cn("inline-flex flex-wrap gap-1.5", className)}>
      {user.suspended ? <Badge tone="danger">{tu.suspended}</Badge> : <Badge tone="success">{tu.active}</Badge>}
      {user.role === "admin" && <Badge tone="accent">{tu.admin}</Badge>}
      {!user.emailVerified && <Badge tone="warning">{tu.unverified}</Badge>}
    </span>
  );
}
