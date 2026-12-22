"use client";

import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { billingRequest } from "./billing-request";

export interface BillingOffer {
  /** Monthly price, already formatted. */
  price: string;
  /** 0 once the account has used its free trial. */
  trialDays: number;
  /** There is a subscription, but its last payment failed. */
  unpaid: boolean;
}

/** The step before publishing: what it costs, the owner's agreement, and on to the payment page. */
export function SubscribeForm({ websiteId, offer, t }: { websiteId: string; offer: BillingOffer; t: Messages }) {
  const b = t.billing;
  const [agreed, setAgreed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trial = offer.trialDays > 0;
  const values = { price: offer.price, days: String(offer.trialDays) };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!agreed) {
      setError(b.agreeRequired);
      return;
    }
    setError(null);
    setPending(true);
    const result = await billingRequest<{ url: string }>(`/api/websites/${websiteId}/subscription`, "POST", { agreed }, t);
    if ("error" in result) {
      setPending(false);
      setError(result.error);
      return;
    }
    // The button stays busy until the payment page replaces this one.
    window.location.assign(result.data.url);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <h3 className="font-semibold">{trial ? b.trialTitle : b.paidTitle}</h3>
        <p className="mt-1.5 text-sm text-muted">{format(trial ? b.trialText : b.paidText, values)}</p>
      </div>
      <label className="flex cursor-pointer gap-3 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => {
            setAgreed(e.target.checked);
            setError(null);
          }}
          className="mt-0.5 size-5 shrink-0 accent-accent"
        />
        {format(trial ? b.agreeTrial : b.agreePaid, values)}
      </label>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" loading={pending} className="self-start">
        {trial ? b.start : b.startPaid}
      </Button>
      <p className="text-[13px] leading-normal text-muted">{b.secure}</p>
    </form>
  );
}
