"use client";

import { useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import type { Messages } from "@/i18n/types";
import { billingRequest } from "./billing-request";

/** Opens the provider's page for a new card or for invoices. */
export function BillingPageButton({ websiteId, page, primary = false, t }: { websiteId: string; page: "card" | "invoices"; primary?: boolean; t: Messages }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setPending(true);
    setError(null);
    const result = await billingRequest<{ url: string }>(`/api/websites/${websiteId}/subscription/manage`, "POST", { page }, t);
    if ("error" in result) {
      setPending(false);
      setError(result.error);
      return;
    }
    window.location.assign(result.data.url);
  }

  return (
    <>
      <Button variant={primary ? "primary" : "secondary"} size={primary ? "md" : "sm"} loading={pending} onClick={open}>
        {page === "card" ? t.billing.updateCard : t.billing.invoices}
      </Button>
      {error && (
        <div className="basis-full">
          <FormAlert tone="error">{error}</FormAlert>
        </div>
      )}
    </>
  );
}
