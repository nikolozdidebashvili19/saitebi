"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state";
import { messagesFor } from "@/i18n/dictionaries";
import { LOCALE_COOKIE } from "@/i18n/types";

function currentLocale(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const t = messagesFor(currentLocale());
  return (
    <ErrorState
      title={t.dashboard.loadErrorTitle}
      description={t.dashboard.loadErrorText}
      action={
        <Button variant="secondary" onClick={reset}>
          {t.common.retry}
        </Button>
      }
    />
  );
}
