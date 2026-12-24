"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { BillingPageButton } from "@/components/billing/billing-page-button";
import { SubscribeForm, type BillingOffer } from "@/components/billing/subscribe-form";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest, type ApiResult } from "@/lib/api-client";
import type { SectionType } from "@/lib/site/content-schema";
import { subdomainSchema } from "@/lib/site-host";
import type { PublishingInfo } from "@/server/publishing";

type Copy = Messages["publishing"];

/** Text for a known code, or null when the code is not one of `messages`. */
function lookup(messages: Record<string, string>, code: string | null | undefined): string | null {
  return code && Object.hasOwn(messages, code) ? messages[code] : null;
}

function errorText(result: Extract<ApiResult<unknown>, { ok: false }>, t: Messages): string {
  const { reason, sections } = (result.details ?? {}) as { reason?: string; sections?: SectionType[] };
  if (reason === "empty_sections" && sections) {
    return format(t.publishing.errors.empty_sections, { sections: sections.map((s) => t.generation.sectionNames[s]).join(", ") });
  }
  return lookup(t.publishing.errors, reason) ?? apiErrorMessage(result.code, t.apiErrors);
}

/** What stops the owner from publishing right now; the server enforces the same rules. */
function blockedBy(publishing: PublishingInfo, ready: boolean, emailVerified: boolean, t: Copy): string | null {
  if (publishing.suspended) return t.errors.site_suspended;
  if (!ready) return t.errors.no_content;
  if (!emailVerified) return t.errors.email_not_verified;
  return null;
}

export function PublishPanel({
  websiteId,
  publishing,
  url,
  addressSuffix,
  ready,
  emailVerified,
  offer,
  publishedOn,
  waiting = null,
  onPublished,
  t,
}: {
  websiteId: string;
  publishing: PublishingInfo;
  url: string | null;
  /** `.` plus the platform's root domain. */
  addressSuffix: string;
  /** Content exists and nothing is being generated. */
  ready: boolean;
  emailVerified: boolean;
  /** What a subscription costs, for a website that has none. */
  offer: BillingOffer;
  /** Formatted on the server: browsers may lack Georgian date data and would show other text. */
  publishedOn: string | null;
  /** Set while the editor still has something to save: only saved content is published. */
  waiting?: string | null;
  /** Called when the website goes online, not for later updates. */
  onPublished?: () => void;
  t: Messages;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [subdomain, setSubdomain] = useState(publishing.subdomain);
  const [pending, setPending] = useState<"publish" | "unpublish" | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const p = t.publishing;
  const address = subdomain.trim().toLowerCase();
  const addressChanged = address !== publishing.subdomain;
  const blocked = waiting ?? blockedBy(publishing, ready, emailVerified, p);
  const needsPlan = !blocked && !publishing.subscriptionActive;
  const lastError = publishing.lastError ? (lookup(p.errors, publishing.lastError) ?? p.lastFailed) : null;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = subdomainSchema.safeParse(subdomain);
    if (!parsed.success) {
      setAddressError(lookup(p.addressErrors, parsed.error.issues[0]?.message) ?? p.addressErrors.invalid_characters);
      return;
    }
    setAddressError(null);
    setMessage(null);
    setPending("publish");
    const result = await apiRequest(`/api/websites/${websiteId}/publish`, {
      method: "POST",
      body: JSON.stringify({ subdomain: parsed.data }),
    });
    setPending(null);
    if (result.ok) {
      setSubdomain(parsed.data);
      setMessage({ tone: "success", text: publishing.live ? p.updated : p.published });
      if (!publishing.live) onPublished?.();
    } else {
      const code = result.code === "validation_failed" && (result.details as { subdomain?: string[] })?.subdomain?.[0];
      const text = code ? lookup(p.addressErrors, code) : null;
      if (text) setAddressError(text);
      else setMessage({ tone: "error", text: errorText(result, t) });
    }
    router.refresh();
  }

  async function unpublish() {
    setPending("unpublish");
    setMessage(null);
    const result = await apiRequest(`/api/websites/${websiteId}/publish`, { method: "DELETE" });
    setPending(null);
    setConfirming(false);
    setMessage(result.ok ? { tone: "success", text: p.unpublished } : { tone: "error", text: errorText(result, t) });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      {url ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium break-all text-accent hover:underline"
            >
              {url.replace(/^https?:\/\//, "")}
            </a>
            <p className="mt-1 text-sm text-muted">
              {publishing.hasUnpublishedChanges
                ? p.hasChanges
                : publishedOn && format(p.upToDate, { date: publishedOn })}
            </p>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
            <Icon name="external" />
            {t.dashboard.openSite}
          </a>
        </div>
      ) : (
        !publishing.live && <p className="text-sm text-muted">{p.intro}</p>
      )}

      {blocked && (
        <p className="flex gap-2.5 rounded-lg bg-warning/10 px-3 py-2.5 text-sm">
          <Icon name="alert" className="mt-0.5 text-warning" />
          {blocked}
        </p>
      )}

      {needsPlan && publishing.live && !offer.unpaid && <p className="text-sm">{p.offlineNoSubscription}</p>}
      {needsPlan &&
        (offer.unpaid ? (
          <div className="flex flex-wrap gap-4">
            <p className="basis-full text-sm">{t.billing.unpaidNote}</p>
            <BillingPageButton websiteId={websiteId} page="card" primary t={t} />
          </div>
        ) : (
          <SubscribeForm websiteId={websiteId} offer={offer} t={t} />
        ))}

      {!needsPlan && (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label={p.addressLabel}
            hint={
              publishing.live && addressChanged ? p.addressChangeWarning : `${address || "…"}${addressSuffix}`
            }
            error={addressError ?? undefined}
            value={subdomain}
            onChange={(e) => {
              setSubdomain(e.target.value);
              setAddressError(null);
            }}
            disabled={blocked !== null || pending !== null}
            maxLength={60}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
          {!message && lastError && <FormAlert tone="error">{lastError}</FormAlert>}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              loading={pending === "publish"}
              disabled={
                blocked !== null ||
                pending !== null ||
                (publishing.live && !publishing.hasUnpublishedChanges && !addressChanged)
              }
            >
              {publishing.live ? p.update : p.publish}
            </Button>
            {publishing.live && !publishing.suspended && (
              <Button variant="ghost" disabled={pending !== null} onClick={() => setConfirming(true)}>
                {p.unpublish}
              </Button>
            )}
          </div>
        </form>
      )}

      <ConfirmDialog
        id="unpublish-title"
        open={confirming}
        onClose={() => setConfirming(false)}
        title={p.unpublishTitle}
        text={p.unpublishText}
        actions={
          <>
            <Button variant="secondary" disabled={pending !== null} onClick={() => setConfirming(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" loading={pending === "unpublish"} onClick={unpublish}>
              {p.unpublish}
            </Button>
          </>
        }
      />
    </div>
  );
}
