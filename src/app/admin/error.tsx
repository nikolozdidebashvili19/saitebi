"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state";
import { messagesFor } from "@/i18n/dictionaries";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  // The root layout sets the page's language.
  const t = messagesFor(typeof document === "undefined" ? null : document.documentElement.lang);
  return (
    <ErrorState
      title={t.admin.loadErrorTitle}
      description={t.dashboard.loadErrorText}
      action={
        <Button variant="secondary" onClick={reset}>
          {t.common.retry}
        </Button>
      }
    />
  );
}
