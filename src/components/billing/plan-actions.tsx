"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { BillingPageButton } from "./billing-page-button";
import { billingRequest } from "./billing-request";

/** Card, invoices, and cancelling or keeping a running subscription. */
export function PlanActions({
  websiteId,
  unpaid,
  canceling,
  endsOn,
  t,
}: {
  websiteId: string;
  unpaid: boolean;
  /** Already cancelled; it runs until the end of the period. */
  canceling: boolean;
  /** The last day after cancelling, formatted to follow "until". */
  endsOn: string;
  t: Messages;
}) {
  const b = t.billing;
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function setCancel(cancelAtPeriodEnd: boolean) {
    setPending(true);
    setError(null);
    const result = await billingRequest(`/api/websites/${websiteId}/subscription`, "PATCH", { cancelAtPeriodEnd }, t);
    setPending(false);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <BillingPageButton websiteId={websiteId} page="card" primary={unpaid} t={t} />
      <BillingPageButton websiteId={websiteId} page="invoices" t={t} />
      {canceling ? (
        <Button size="sm" loading={pending} onClick={() => setCancel(false)}>
          {b.resume}
        </Button>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
          {b.cancel}
        </Button>
      )}
      {canceling && error && (
        <div className="basis-full">
          <FormAlert tone="error">{error}</FormAlert>
        </div>
      )}

      <ConfirmDialog
        id="cancel-plan-title"
        open={confirming}
        onClose={() => setConfirming(false)}
        title={b.cancelTitle}
        text={unpaid ? b.cancelNowText : format(b.cancelText, { date: endsOn })}
        error={error && <FormAlert tone="error">{error}</FormAlert>}
        actions={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setConfirming(false)}>
              {b.keep}
            </Button>
            <Button variant="danger" loading={pending} onClick={() => setCancel(true)}>
              {b.cancel}
            </Button>
          </>
        }
      />
    </div>
  );
}
