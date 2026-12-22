import { Badge } from "@/components/ui/badge";
import type { Messages } from "@/i18n/types";

export function UserBadges({ user, t }: { user: { suspended: boolean; role: string; emailVerified: boolean }; t: Messages }) {
  const tu = t.admin.users;
  return (
    <span className="inline-flex flex-wrap gap-1.5 max-md:justify-end">
      {user.suspended ? <Badge tone="danger">{tu.suspended}</Badge> : <Badge tone="success">{tu.active}</Badge>}
      {user.role === "admin" && <Badge tone="accent">{tu.admin}</Badge>}
      {!user.emailVerified && <Badge tone="warning">{tu.unverified}</Badge>}
    </span>
  );
}
