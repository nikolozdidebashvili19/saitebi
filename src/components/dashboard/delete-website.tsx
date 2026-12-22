"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export function DeleteWebsite({
  websiteId,
  businessName,
  blocked,
  t,
}: {
  websiteId: string;
  businessName: string;
  /** True while a subscription is live; the server enforces the same rule. */
  blocked: boolean;
  t: Messages;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete() {
    setPending(true);
    setError(null);
    const result = await apiRequest(`/api/websites/${websiteId}`, { method: "DELETE" });
    if (!result.ok) {
      setPending(false);
      setError(
        result.code === "conflict"
          ? t.websiteSettings.deleteBlocked
          : apiErrorMessage(result.code, t.apiErrors),
      );
      return;
    }
    setConfirming(false);
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{t.websiteSettings.deleteText}</p>
      {blocked ? (
        <p className="text-sm">{t.websiteSettings.deleteBlocked}</p>
      ) : (
        <Button variant="secondary" className="self-start text-danger" onClick={() => setConfirming(true)}>
          {t.websiteSettings.deleteButton}
        </Button>
      )}

      <ConfirmDialog
        id="delete-title"
        open={confirming}
        onClose={() => setConfirming(false)}
        title={format(t.websiteSettings.deleteConfirmTitle, { name: businessName })}
        text={t.websiteSettings.deleteConfirmText}
        error={error && <FormAlert tone="error">{error}</FormAlert>}
        actions={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setConfirming(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" loading={pending} onClick={confirmDelete}>
              {t.websiteSettings.deleteConfirmButton}
            </Button>
          </>
        }
      />
    </div>
  );
}
