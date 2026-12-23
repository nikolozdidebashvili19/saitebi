"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { Messages } from "@/i18n/types";
import { sendAdminChange } from "./admin-request";

/** A button for a change with consequences: explains them, asks, then sends it. */
export function ConfirmAction({ label, title, text, url, body, danger, disabled, t }: {
  label: string;
  title: string;
  text: string;
  url: string;
  body: object;
  danger?: boolean;
  disabled?: boolean;
  t: Messages;
}) {
  const router = useRouter();
  const id = useId();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(await sendAdminChange(url, body, t).then((message) => {
      if (!message) {
        setAsking(false);
        router.refresh();
      }
      return message;
    }));
    setPending(false);
  }

  return (
    <>
      <Button
        variant="secondary"
        disabled={disabled}
        className={danger ? "text-danger" : undefined}
        onClick={() => {
          setError(null);
          setAsking(true);
        }}
      >
        {label}
      </Button>
      <ConfirmDialog
        id={id}
        open={asking}
        onClose={() => setAsking(false)}
        title={title}
        text={text}
        error={error && <FormAlert tone="error">{error}</FormAlert>}
        actions={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setAsking(false)}>
              {t.common.cancel}
            </Button>
            <Button variant={danger ? "danger" : "primary"} loading={pending} onClick={confirm}>
              {label}
            </Button>
          </>
        }
      />
    </>
  );
}
