"use client";

import { useEffect, useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import type { VersionSource } from "@/lib/domain";
import { formatDateTime } from "@/lib/format-date";
import type { WebsiteContent } from "@/lib/site/content-schema";
import type { ApiErrorBody } from "@/server/api";
import { errorDetails } from "./messages";

interface Version {
  versionNumber: number;
  source: VersionSource;
  note: string | null;
  createdAt: string;
}

export function HistoryPanel({
  websiteId,
  revision,
  canRestore,
  locale,
  onRestored,
  onConflict,
  t,
}: {
  websiteId: string;
  revision: number;
  canRestore: boolean;
  locale: string;
  onRestored: (content: WebsiteContent, revision: number) => void;
  onConflict: () => void;
  t: Messages;
}) {
  const th = t.editor.history;
  const [versions, setVersions] = useState<Version[] | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reloaded whenever the saved revision changes, so new restore points appear.
  useEffect(() => {
    let active = true;
    fetch(`/api/websites/${websiteId}/versions`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { data?: Version[] } | null) => active && setVersions(body?.data ?? []))
      .catch(() => active && setVersions([]));
    return () => {
      active = false;
    };
  }, [websiteId, revision]);

  async function restore(versionNumber: number) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/websites/${websiteId}/versions/${versionNumber}/restore`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ baseRevision: revision }),
    }).catch(() => null);
    setBusy(false);
    setConfirming(null);
    if (res?.ok) {
      const { data } = (await res.json()) as { data: { content: WebsiteContent; revision: number } };
      onRestored(data.content, data.revision);
      return;
    }
    const reason = errorDetails((await res?.json().catch(() => null)) as ApiErrorBody | null).reason;
    if (reason === "stale_revision" || reason === "generating") return onConflict();
    setError(reason === "version_unusable" ? th.unusable : th.failed);
  }

  const label = (v: Version) => {
    if (v.source === "restore") return format(th.sources.restore, { n: v.note ?? "" });
    return th.sources[v.source];
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">{th.intro}</p>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      {versions === null ? (
        <div aria-busy className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : versions.length === 0 ? (
        <p className="text-sm text-muted">{th.empty}</p>
      ) : (
        <ol className="divide-y divide-border border-y border-border">
          {versions.map((v, i) => (
            <li key={v.versionNumber} className="space-y-2 py-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {v.versionNumber}. {label(v)}
                  </p>
                  {v.source === "ai_edit" && v.note && <p className="truncate text-muted">{v.note}</p>}
                  <p className="text-xs text-muted">{formatDateTime(v.createdAt, locale)}</p>
                </div>
                {i === 0 && canRestore ? (
                  <span className="shrink-0 text-xs text-muted">{th.current}</span>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!canRestore || busy}
                    onClick={() => setConfirming(confirming === v.versionNumber ? null : v.versionNumber)}
                  >
                    {th.restore}
                  </Button>
                )}
              </div>
              {confirming === v.versionNumber && (
                <div className="space-y-2 rounded-lg bg-subtle p-3">
                  <p>{th.confirm}</p>
                  <div className="flex gap-2">
                    <Button size="sm" loading={busy} onClick={() => restore(v.versionNumber)}>
                      {busy ? th.restoring : th.restore}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setConfirming(null)}>
                      {t.common.cancel}
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {!canRestore && <p className="text-sm text-muted">{t.editor.ai.unsaved}</p>}
    </div>
  );
}
