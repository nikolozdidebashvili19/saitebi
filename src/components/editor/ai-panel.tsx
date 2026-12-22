"use client";

import { useEffect, useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Highlight } from "@/components/landing/highlight";
import { Button, IconButton, Spinner } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { FIELD } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { SiteLocale } from "@/lib/domain";
import type { LocalizedText, WebsiteContent } from "@/lib/site/content-schema";
import { ITEM_TITLE_FIELD } from "@/lib/site/editor-fields";
import { locate, nodeAt } from "@/lib/site/nodes";
import type { ApiErrorBody } from "@/server/api";
import { errorDetails } from "./messages";

export const INSTRUCTION_ID = "ai-instruction";

type Outcome = "applied" | "discarded";
type Allowance = Record<"edit" | "major_edit", { used: number; limit: number }>;

export interface AiProposal {
  summary: LocalizedText;
  content: WebsiteContent;
  changed: string[];
  baseRevision: number;
  instruction: string;
}

/** A short human name for a part of the site: its section's name, or the item's own title. */
export function nodeLabel(content: WebsiteContent, nodeId: string, t: Messages, languages: SiteLocale[]): string {
  const loc = locate(content, nodeId);
  if (!loc) return nodeId;
  const section = content.sections[loc.sectionIndex];
  const sectionName = t.generation.sectionNames[section.type];
  if (loc.kind === "section") return sectionName;
  const node = nodeAt(content, loc);
  const key = loc.kind === "menu_item" ? "name" : (ITEM_TITLE_FIELD[section.type] ?? "name");
  const title = node[key] as LocalizedText | string | undefined;
  const text = typeof title === "string" ? title : title ? languages.map((l) => title[l]).find(Boolean) : undefined;
  return text ? `${sectionName} · ${text}` : sectionName;
}

export function AiPanel({
  websiteId,
  content,
  scope,
  drawn,
  languages,
  revision,
  canRequest,
  drawing,
  proposal,
  working,
  onWorking,
  onDraw,
  onClearScope,
  onProposal,
  onApply,
  onDiscard,
  onConflict,
  t,
}: {
  websiteId: string;
  content: WebsiteContent;
  scope: string[];
  /** The parts were chosen by drawing around them. */
  drawn: boolean;
  languages: SiteLocale[];
  revision: number;
  /** False while there are unsaved edits: the AI works from the saved website. */
  canRequest: boolean;
  drawing: boolean;
  proposal: AiProposal | null;
  /** A request is running; hand edits wait for it. */
  working: boolean;
  onWorking: (working: boolean) => void;
  /** Small screens: hide the panel and draw on the website. */
  onDraw: () => void;
  onClearScope: () => void;
  onProposal: (proposal: AiProposal) => void;
  onApply: () => void;
  onDiscard: () => void;
  onConflict: () => void;
  t: Messages;
}) {
  const ta = t.editor.ai;
  const [instruction, setInstruction] = useState("");
  /** What was asked in this visit, and what became of it. */
  const [log, setLog] = useState<{ instruction: string; outcome: Outcome }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [allowance, setAllowance] = useState<Allowance | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/websites/${websiteId}/ai-edit`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { data?: Allowance } | null) => active && body?.data && setAllowance(body.data))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [websiteId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const text = instruction.trim();
    if (text.length < 3 || working) return;
    onWorking(true);
    setError(null);
    const res = await fetch(`/api/websites/${websiteId}/ai-edit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ instruction: text, selection: scope, baseRevision: revision }),
    }).catch(() => null);
    onWorking(false);
    if (res?.ok) {
      const { data } = (await res.json()) as { data: Omit<AiProposal, "instruction"> & { allowance: Allowance } };
      setAllowance(data.allowance);
      setInstruction("");
      onProposal({ summary: data.summary, content: data.content, changed: data.changed, baseRevision: data.baseRevision, instruction: text });
      return;
    }
    const details = errorDetails((await res?.json().catch(() => null)) as ApiErrorBody | null);
    if (details.reason === "stale_revision" || details.reason === "generating") return onConflict();
    if (details.instruction) return setError(ta.tooLong);
    const known = details.reason && details.reason in ta.errors ? (details.reason as keyof typeof ta.errors) : "generic";
    setError(ta.errors[known]);
  }

  function settle(outcome: Outcome) {
    if (proposal) setLog((entries) => [...entries, { instruction: proposal.instruction, outcome }]);
    if (outcome === "applied") onApply();
    else onDiscard();
  }

  const left = ({ used, limit }: { used: number; limit: number }) => String(Math.max(0, limit - used));
  const parts = scope.map((id) => nodeLabel(content, id, t, languages)).join(", ");
  const summary = proposal && languages.map((l) => proposal.summary[l]).find(Boolean);
  const asked = proposal?.instruction ?? (working ? instruction.trim() : null);

  return (
    <div className="flex min-h-full flex-col">
      <div className={cn("flex flex-1 flex-col gap-5 p-5 max-lg:p-4", !asked && !log.length && "max-lg:hidden")}>
        {log.map((entry, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <Request>{entry.instruction}</Request>
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Icon name={entry.outcome === "applied" ? "check" : "close"} className={entry.outcome === "applied" ? "text-success" : undefined} />
              {ta[entry.outcome]}
            </p>
          </div>
        ))}

        {asked && <Request>{asked}</Request>}
        {working && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <Spinner />
            {ta.working}
          </p>
        )}
        {proposal && (
          <section aria-label={ta.previewTitle} className="flex flex-col gap-3">
            {summary && <p>{summary}</p>}
            <p className="text-sm text-muted">{proposal.changed.length ? ta.previewHint : ta.noChange}</p>
            <div className="flex gap-2">
              {proposal.changed.length > 0 && (
                <Button onClick={() => settle("applied")} className="px-6">
                  <Icon name="check" />
                  {ta.apply}
                </Button>
              )}
              <Button variant="secondary" onClick={() => settle("discarded")} className="px-6">
                {ta.discard}
              </Button>
            </div>
          </section>
        )}

        {!asked && log.length === 0 && (
          <div>
            <h3 className="font-semibold">{ta.introTitle}</h3>
            <p className="mt-1 text-sm text-muted">{ta.introText}</p>
            <ul className="mt-4 flex flex-col gap-1.5">
              {ta.suggestions.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => {
                      setInstruction(s);
                      document.getElementById(INSTRUCTION_ID)?.focus();
                    }}
                    className="w-full cursor-pointer rounded-lg bg-subtle px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-subtle-strong focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {!proposal && (
        <form onSubmit={submit} className="sticky bottom-0 flex flex-col gap-3 bg-surface p-5 pt-3 max-lg:p-4 max-lg:pt-0">
          <p className="flex min-h-9 items-center gap-2 text-[15px] font-medium">
            <Icon name={drawn ? "lasso" : scope.length ? "pointer" : "website"} className={cn("size-5", scope.length ? "text-accent" : "text-muted")} />
            <span className={cn("line-clamp-2 min-w-0", !scope.length && "text-muted")}>
              {scope.length ? format(drawn ? ta.scopeDrawn : ta.scopeSelected, { parts }) : ta.scopeWhole}
            </span>
            {scope.length > 0 ? (
              <IconButton icon="close" label={ta.clearSelection} disabled={working} onClick={onClearScope} className="-my-1 ml-auto" />
            ) : (
              <Button variant="secondary" size="sm" disabled={working} onClick={onDraw} className="ml-auto lg:hidden">
                <Icon name="lasso" />
                {t.editor.mode.draw}
              </Button>
            )}
          </p>
          {/* Inside the sticky form, so it is never hidden behind it. */}
          {error && <FormAlert tone="error">{error}</FormAlert>}
          <div>
            <label htmlFor={INSTRUCTION_ID} className="mb-1.5 block text-[15px] font-medium max-lg:sr-only">
              {ta.describe}
            </label>
            <textarea
              id={INSTRUCTION_ID}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder={ta.placeholder}
              rows={3}
              maxLength={2000}
              disabled={working}
              className={cn(FIELD, "block resize-none py-2.5 max-lg:h-20")}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] lg:hidden">
            {ta.suggestions.map((s) => (
              <Button key={s} variant="secondary" size="sm" disabled={working} onClick={() => setInstruction(s)} className="shrink-0">
                {s}
              </Button>
            ))}
          </div>
          <Button type="submit" size="lg" disabled={!canRequest || instruction.trim().length < 3} loading={working}>
            {ta.submit}
          </Button>
          {(drawing && !scope.length) || !canRequest ? (
            <p className="text-sm text-muted">{canRequest ? ta.drawing : ta.unsaved}</p>
          ) : (
            allowance && (
              <p className="text-sm leading-relaxed">
                <Highlight>{format(ta.allowance, { left: left(allowance.edit), limit: String(allowance.edit.limit) })}</Highlight>{" "}
                {format(ta.allowanceMore, { left: left(allowance.major_edit) })}
              </p>
            )
          )}
        </form>
      )}
    </div>
  );
}

/** What the owner asked for, set apart from the answer. */
function Request({ children }: { children: string }) {
  return <p className="ml-6 self-end rounded-xl bg-subtle px-4 py-3 break-words whitespace-pre-wrap">{children}</p>;
}
