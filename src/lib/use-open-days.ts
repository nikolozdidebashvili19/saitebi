"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { openDays, type OpenTimes } from "@/lib/booking";

/**
 * Loads the free times behind `url` (none while it is null). With
 * `previewHours` they are worked out from the opening hours instead, for
 * websites that are not online yet.
 */
export function useOpenDays(url: string | null, durationMinutes?: number, previewHours?: Parameters<typeof openDays>[0]["hours"]) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ key: string; times: OpenTimes | null } | null>(null);
  const key = `${url} ${version}`;

  useEffect(() => {
    if (!url) return;
    let stale = false;
    const load = previewHours
      ? Promise.resolve({ days: openDays({ hours: previewHours, durationMinutes }), staff: [] })
      : apiRequest<OpenTimes>(url).then((r) => (r.ok ? r.data : null));
    void load.then((times) => {
      if (!stale) setResult({ key, times });
    });
    return () => {
      stale = true;
    };
  }, [url, key, durationMinutes, previewHours]);

  const current = result?.key === key ? result : null;
  return {
    times: current?.times ?? null,
    loading: url !== null && !current,
    failed: current !== null && current.times === null,
    reload: () => setVersion((v) => v + 1),
  };
}
