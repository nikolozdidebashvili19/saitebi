"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/icon";
import { Checkbox, FIELD } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { SiteLocale } from "@/lib/domain";
import type { Action, ImageRef, LocalizedText } from "@/lib/site/content-schema";
import type { EditorField } from "@/lib/site/editor-fields";
import { MEMBERSHIP_PERIODS } from "@/lib/validation/details";
import type { MediaItem } from "@/server/media";

export interface FieldContext {
  websiteId: string;
  languages: SiteLocale[];
  media: MediaItem[];
  t: Messages;
}

const INPUT = `${FIELD} py-2`;

function Label({ htmlFor, children, error }: { htmlFor?: string; children: string; error?: string }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {children}
      </label>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}

/** Localized text: one input per site language. Optional text emptied everywhere is removed. */
function LocalizedInput({
  value,
  onChange,
  multiline,
  optional,
  ctx,
  id,
  invalid,
}: {
  value: LocalizedText | undefined;
  onChange: (v: LocalizedText | undefined) => void;
  multiline: boolean;
  optional: boolean;
  ctx: FieldContext;
  id: string;
  invalid: boolean;
}) {
  const [primary] = ctx.languages;
  function set(lang: SiteLocale, text: string) {
    const next: Record<string, string> = { ...(value ?? {}), [lang]: text };
    // Drop empty translations; keep an empty main language so required fields show as missing.
    for (const l of ctx.languages) if (l !== primary && !next[l]) delete next[l];
    const empty = ctx.languages.every((l) => !next[l]?.trim());
    onChange(empty && optional ? undefined : (next as LocalizedText));
  }
  return (
    <div className="flex flex-col gap-2">
      {ctx.languages.map((lang) => {
        const props = {
          id: lang === primary ? id : `${id}-${lang}`,
          value: value?.[lang] ?? "",
          onChange: (e: { target: { value: string } }) => set(lang, e.target.value),
          "aria-invalid": invalid && lang === primary ? true : undefined,
          "aria-label": ctx.languages.length > 1 ? lang.toUpperCase() : undefined,
          className: INPUT,
        };
        return (
          <div key={lang} className="flex items-start gap-2">
            {ctx.languages.length > 1 && <span className="mt-2 w-6 shrink-0 text-xs font-medium text-muted uppercase">{lang}</span>}
            {multiline ? <textarea rows={4} {...props} /> : <input {...props} />}
          </div>
        );
      })}
    </div>
  );
}

function ImagePicker({
  value,
  onChange,
  nullable,
  ctx,
}: {
  value: ImageRef | null | undefined;
  onChange: (v: ImageRef | null | undefined) => void;
  nullable: "null" | "undefined";
  ctx: FieldContext;
}) {
  const option = (selected: boolean) =>
    cn(
      "flex size-16 items-center justify-center overflow-hidden rounded-lg border text-center text-xs text-muted",
      selected ? "border-accent ring-2 ring-accent/30" : "border-border hover:border-border-strong",
    );
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={option(!value)} onClick={() => onChange(nullable === "null" ? null : undefined)}>
        {ctx.t.editor.none}
      </button>
      {ctx.media.map((m, i) => (
        <button
          key={m.id}
          type="button"
          aria-label={`${ctx.t.editor.fields.photo} ${i + 1}`}
          aria-pressed={value?.mediaId === m.id}
          className={option(value?.mediaId === m.id)}
          onClick={() => onChange({ ...(value ?? {}), mediaId: m.id })}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- stored thumbnail */}
          <img src={m.sources[0]?.url ?? m.url} alt="" className="size-full object-cover" />
        </button>
      ))}
      {ctx.media.length === 0 && <p className="text-sm text-muted">{ctx.t.editor.noImages}</p>}
    </div>
  );
}

function GalleryPicker({ value, onChange, ctx }: { value: ImageRef[]; onChange: (v: ImageRef[]) => void; ctx: FieldContext }) {
  const chosen = new Set(value.map((v) => v.mediaId));
  return (
    <div className="flex flex-wrap gap-2">
      {ctx.media.map((m, i) => {
        const on = chosen.has(m.id);
        return (
          <button
            key={m.id}
            type="button"
            aria-label={`${ctx.t.editor.fields.photo} ${i + 1}`}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v.mediaId !== m.id) : [...value, { mediaId: m.id }])}
            className={cn("relative size-16 overflow-hidden rounded-lg border", on ? "border-accent ring-2 ring-accent/30" : "border-border opacity-50")}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- stored thumbnail */}
            <img src={m.sources[0]?.url ?? m.url} alt="" className="size-full object-cover" />
            {on && (
              <span className="absolute top-1 right-1 rounded bg-accent p-0.5 text-accent-foreground">
                <Icon name="check" className="size-3" />
              </span>
            )}
          </button>
        );
      })}
      {ctx.media.length === 0 && <p className="text-sm text-muted">{ctx.t.editor.noImages}</p>}
    </div>
  );
}

/** Opens the photos step in a new tab, so the editor keeps its state. */
function ManagePhotosLink({ ctx }: { ctx: FieldContext }) {
  return (
    <a href={`/dashboard/sites/${ctx.websiteId}/setup/photos`} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-sm text-accent hover:underline">
      {ctx.t.editor.managePhotos}
      <Icon name="external" className="size-3.5" />
    </a>
  );
}

function actionTarget(action: Action, t: Messages): string {
  if (action.kind === "section") return t.generation.sectionNames[action.target as keyof typeof t.generation.sectionNames] ?? action.target;
  if (action.kind === "url") return action.href;
  return t.site[action.kind === "phone" ? "call" : action.kind];
}

/** One field in the side panel; `value` is the field's current value in the content. */
export function FieldInput({
  field,
  value,
  onChange,
  error,
  ctx,
}: {
  field: EditorField;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  ctx: FieldContext;
}) {
  const id = useId();
  const te = ctx.t.editor;
  const label = te.fields[field.label as keyof typeof te.fields] ?? field.label;
  const invalid = Boolean(error);

  switch (field.kind) {
    case "text":
    case "textarea":
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          <LocalizedInput
            id={id}
            value={value as LocalizedText | undefined}
            onChange={onChange}
            multiline={field.kind === "textarea"}
            optional={Boolean(field.optional)}
            ctx={ctx}
            invalid={invalid}
          />
        </div>
      );
    case "plain":
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          <input
            id={id}
            className={INPUT}
            aria-invalid={invalid || undefined}
            value={(value as string | undefined) ?? ""}
            onChange={(e) => onChange(field.optional && !e.target.value.trim() ? undefined : e.target.value)}
          />
        </div>
      );
    case "price":
    case "required_price": {
      const price = value as { amount: number; currency: "GEL"; from?: boolean } | undefined;
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          <div className="flex items-center gap-3">
            <input
              id={id}
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              aria-invalid={invalid || undefined}
              className={cn(INPUT, "w-32")}
              value={price ? price.amount : ""}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") return onChange(field.kind === "price" ? undefined : { ...price, amount: Number.NaN, currency: "GEL" });
                onChange({ currency: "GEL", from: price?.from ?? false, amount: Number(raw) });
              }}
            />
            {field.kind === "price" && (
              <Checkbox
                label={te.fields.priceFrom}
                checked={Boolean(price?.from)}
                disabled={!price}
                onChange={(e) => price && onChange({ ...price, from: e.target.checked })}
              />
            )}
          </div>
        </div>
      );
    }
    case "minutes":
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          <input
            id={id}
            type="number"
            min={1}
            className={cn(INPUT, "w-32")}
            value={(value as number | undefined) ?? ""}
            onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
          />
        </div>
      );
    case "image":
      return (
        <div>
          <Label error={error}>{label}</Label>
          <ImagePicker value={value as ImageRef | null | undefined} onChange={onChange} nullable={field.optional ? "undefined" : "null"} ctx={ctx} />
          <ManagePhotosLink ctx={ctx} />
        </div>
      );
    case "images":
      return (
        <div>
          <Label error={error}>{label}</Label>
          <GalleryPicker value={(value as ImageRef[] | undefined) ?? []} onChange={onChange} ctx={ctx} />
          <ManagePhotosLink ctx={ctx} />
        </div>
      );
    case "action": {
      const action = value as Action | null;
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          {action ? (
            <>
              <LocalizedInput
                id={id}
                value={action.label}
                onChange={(l) => onChange({ ...action, label: l ?? { [ctx.languages[0]]: "" } })}
                multiline={false}
                optional={false}
                ctx={ctx}
                invalid={invalid}
              />
              <p className="mt-1 text-xs text-muted">{format(te.buttonTarget, { target: actionTarget(action, ctx.t) })}</p>
            </>
          ) : (
            <p className="text-sm text-muted">{te.none}</p>
          )}
        </div>
      );
    }
    case "nav_links": {
      const links = (value as { label: LocalizedText; target: string }[]) ?? [];
      return (
        <div className="flex flex-col gap-3">
          <Label error={error}>{label}</Label>
          {links.map((link, i) => (
            <div key={link.target}>
              <p className="mb-1 text-xs text-muted">
                {format(te.buttonTarget, { target: actionTarget({ kind: "section", target: link.target, label: link.label }, ctx.t) })}
              </p>
              <LocalizedInput
                id={`${id}-${i}`}
                value={link.label}
                onChange={(l) => onChange(links.map((x, j) => (j === i ? { ...x, label: l ?? { [ctx.languages[0]]: "" } } : x)))}
                multiline={false}
                optional={false}
                ctx={ctx}
                invalid={false}
              />
            </div>
          ))}
        </div>
      );
    }
    case "period":
      return (
        <div>
          <Label htmlFor={id}>{label}</Label>
          <select id={id} className={INPUT} value={value as string} onChange={(e) => onChange(e.target.value)}>
            {MEMBERSHIP_PERIODS.map((p) => (
              <option key={p} value={p}>
                {ctx.t.wizard.details.fields.periods[p]}
              </option>
            ))}
          </select>
        </div>
      );
    case "day":
      return (
        <div>
          <Label htmlFor={id}>{label}</Label>
          <select id={id} className={INPUT} value={value as number} onChange={(e) => onChange(Number(e.target.value))}>
            {ctx.t.calendar.weekdays.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </div>
      );
    case "time":
    case "date":
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          <input
            id={id}
            type={field.kind}
            className={cn(INPUT, "w-44")}
            aria-invalid={invalid || undefined}
            value={(value as string | undefined) ?? ""}
            onChange={(e) => onChange(e.target.value === "" && field.optional ? undefined : e.target.value)}
          />
        </div>
      );
    case "rating":
      return (
        <div>
          <Label htmlFor={id}>{label}</Label>
          <select
            id={id}
            className={cn(INPUT, "w-32")}
            value={(value as number | undefined) ?? ""}
            onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
          >
            <option value="">—</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {"★".repeat(r)}
              </option>
            ))}
          </select>
        </div>
      );
    case "lines": {
      const [primary] = ctx.languages;
      const items = (value as LocalizedText[]) ?? [];
      return (
        <div>
          <Label htmlFor={id} error={error}>{label}</Label>
          <textarea
            id={id}
            rows={4}
            className={INPUT}
            value={items.map((i) => i[primary] ?? "").join("\n")}
            onChange={(e) =>
              onChange(
                e.target.value
                  .split("\n")
                  .filter((line) => line.trim())
                  // Keep other languages' text for lines that still exist at the same position.
                  .map((line, i) => ({ ...(items[i] ?? {}), [primary]: line })),
              )
            }
          />
        </div>
      );
    }
    case "contact_show": {
      const show = value as Record<string, boolean>;
      return (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{label}</legend>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(te.contactShow).map((key) => (
              <Checkbox
                key={key}
                label={te.contactShow[key as keyof typeof te.contactShow]}
                checked={Boolean(show?.[key])}
                onChange={(e) => onChange({ ...show, [key]: e.target.checked })}
              />
            ))}
          </div>
        </fieldset>
      );
    }
    case "checkbox":
      return (
        <Checkbox label={label} className="font-medium" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
      );
  }
}
