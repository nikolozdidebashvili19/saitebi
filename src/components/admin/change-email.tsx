"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { ConfirmAction } from "./confirm-action";

/** Moves an owner's account to another email address, after a confirmation that repeats the address. */
export function ChangeEmail({ userId, name, t }: { userId: string; name: string; t: Messages }) {
  const [value, setValue] = useState("");
  const email = value.trim();
  const tu = t.admin.users;

  return (
    <div className="flex max-w-md flex-col items-start gap-4">
      <div className="w-full">
        <Input label={tu.newEmail} type="email" autoComplete="off" maxLength={254} value={value} onChange={(e) => setValue(e.target.value)} />
      </div>
      <ConfirmAction
        label={tu.changeEmail}
        title={format(tu.changeEmailTitle, { name })}
        text={format(tu.changeEmailText, { email })}
        url={`/api/admin/users/${userId}`}
        body={{ email }}
        // The server checks the address properly; this only stops an empty or half-typed one.
        disabled={!/^\S+@\S+\.\S+$/.test(email)}
        danger
        t={t}
      />
    </div>
  );
}
