"use client";

import { FormAlert } from "@/components/auth/form-alert";
import { Button, IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Checkbox, Select } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import {
  BODY_FONTS,
  HEADING_FONTS,
  SECTION_VARIANTS,
  type LocalizedText,
  type Theme,
  type WebsiteContent,
} from "@/lib/site/content-schema";
import { themeContrastIssues } from "@/lib/site/contrast";
import { ITEM_FIELDS, ITEM_TITLE_FIELD, MENU_ITEM_FIELDS, SECTION_FIELDS, type EditorField } from "@/lib/site/editor-fields";
import {
  addItem,
  canMove,
  canRemove,
  ITEM_LISTS,
  locate,
  moveNode,
  nodeAt,
  parentNodeId,
  removeNode,
  updateNode,
  type NodeLocation,
} from "@/lib/site/nodes";
import { FieldInput, type FieldContext } from "./field-input";

/** Validation problems keyed by their path in the content, e.g. "sections.3.props.items.0.name". */
export type ErrorMap = Map<string, string>;

interface PanelProps {
  content: WebsiteContent;
  onChange: (content: WebsiteContent) => void;
  onSelect: (nodeId: string | null) => void;
  errors: ErrorMap;
  ctx: FieldContext;
}

function basePath(loc: NodeLocation): string {
  if (loc.kind === "section") return `sections.${loc.sectionIndex}.props`;
  if (loc.kind === "item") return `sections.${loc.sectionIndex}.props.${loc.list}.${loc.index}`;
  return `sections.${loc.sectionIndex}.props.categories.${loc.categoryIndex}.items.${loc.index}`;
}

export function errorFor(errors: ErrorMap, path: string): string | undefined {
  for (const [key, message] of errors) if (key === path || key.startsWith(`${path}.`)) return message;
  return undefined;
}

function text(value: unknown, ctx: FieldContext): string {
  const t = value as LocalizedText | string | undefined;
  if (!t) return "";
  if (typeof t === "string") return t;
  return ctx.languages.map((l) => t[l]).find(Boolean) ?? "";
}

function Fields({ fields, loc, content, onChange, errors, ctx }: { fields: EditorField[]; loc: NodeLocation } & Omit<PanelProps, "onSelect">) {
  const node = nodeAt(content, loc);
  const values = loc.kind === "section" ? (node.props as Record<string, unknown>) : node;
  const base = basePath(loc);
  function set(key: string, value: unknown) {
    onChange(
      updateNode(content, loc, (n) => {
        const target = loc.kind === "section" ? { ...(n.props as Record<string, unknown>) } : { ...n };
        if (value === undefined) delete target[key];
        else target[key] = value;
        return loc.kind === "section" ? { ...n, props: target } : target;
      }),
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {fields.map((field) => (
        <FieldInput
          key={field.key}
          field={field}
          value={values[field.key]}
          onChange={(v) => set(field.key, v)}
          error={errorFor(errors, `${base}.${field.key}`)}
          ctx={ctx}
        />
      ))}
    </div>
  );
}

function NodeActions({ loc, content, onChange, onSelect, onAsk, t }: { loc: NodeLocation; onAsk: () => void; t: Messages } & Pick<PanelProps, "content" | "onChange" | "onSelect">) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="secondary" onClick={onAsk} className="mr-auto">
        <Icon name="assistant" className="text-accent" />
        {t.editor.ai.ask}
      </Button>
      <IconButton icon="arrow-up" label={t.editor.moveUp} disabled={!canMove(content, loc, -1)} onClick={() => onChange(moveNode(content, loc, -1))} />
      <IconButton icon="arrow-down" label={t.editor.moveDown} disabled={!canMove(content, loc, 1)} onClick={() => onChange(moveNode(content, loc, 1))} />
      {canRemove(content, loc) && (
        <IconButton
          icon="trash"
          label={loc.kind === "section" ? t.editor.removeSection : t.editor.remove}
          className="text-danger"
          onClick={() => {
            onChange(removeNode(content, loc));
            onSelect(parentNodeId(content, loc));
          }}
        />
      )}
    </div>
  );
}

function ItemList({
  items,
  titleKey,
  heading,
  onAdd,
  onSelect,
  errors,
  pathOf,
  ctx,
}: {
  items: { id: string }[];
  titleKey: string;
  heading: string;
  onAdd: () => void;
  onSelect: (id: string) => void;
  errors: ErrorMap;
  pathOf: (index: number) => string;
  ctx: FieldContext;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-5">
      <p className="text-sm font-medium">{heading}</p>
      <ul className="flex flex-col gap-1">
        {items.map((item, i) => {
          const broken = errorFor(errors, pathOf(i));
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-subtle focus-visible:outline-2 focus-visible:outline-accent",
                  broken ? "border-danger" : "border-border",
                )}
              >
                <span className="truncate">{text((item as Record<string, unknown>)[titleKey], ctx) || "—"}</span>
                <Icon name="chevron-right" className="text-muted" />
              </button>
            </li>
          );
        })}
      </ul>
      <Button variant="secondary" size="sm" className="self-start" onClick={onAdd}>
        <Icon name="plus" />
        {ctx.t.editor.add}
      </Button>
    </div>
  );
}

/** Editing panel for the selected section or item. */
export function SelectionPanel({ nodeId, onAsk, ...props }: PanelProps & { nodeId: string | null; onAsk: () => void }) {
  const { content, onChange, onSelect, errors, ctx } = props;
  const t = ctx.t;
  const loc = nodeId ? locate(content, nodeId) : null;
  if (!loc) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-muted">
        <Icon name="pointer" className="size-6" />
        <p>{t.editor.nothingSelected}</p>
      </div>
    );
  }

  const section = content.sections[loc.sectionIndex];
  const sectionName = t.generation.sectionNames[section.type];
  const [primary] = ctx.languages;

  if (loc.kind === "section") {
    const listKey = ITEM_LISTS[section.type];
    const items = listKey ? ((section.props as Record<string, unknown>)[listKey] as { id: string }[]) : [];
    const variants = SECTION_VARIANTS[section.type] as readonly string[];
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <h3 className="font-semibold">{sectionName}</h3>
          <NodeActions loc={loc} content={content} onChange={onChange} onSelect={onSelect} onAsk={onAsk} t={t} />
        </div>
        {variants.length > 1 && (
          <Select
            label={t.editor.layout}
            value={section.variant}
            onChange={(e) => onChange(updateNode(content, loc, (n) => ({ ...n, variant: e.target.value })))}
          >
            {variants.map((v) => (
              <option key={v} value={v}>
                {t.editor.variants[v as keyof typeof t.editor.variants] ?? v}
              </option>
            ))}
          </Select>
        )}
        <Fields fields={SECTION_FIELDS[section.type]} loc={loc} content={content} onChange={onChange} errors={errors} ctx={ctx} />
        {listKey && (
          <ItemList
            items={items}
            titleKey={ITEM_TITLE_FIELD[section.type] ?? "name"}
            heading={t.editor.items}
            onAdd={() => {
              const added = addItem(content, loc.sectionIndex, primary);
              onChange(added.content);
              onSelect(added.id);
            }}
            onSelect={onSelect}
            errors={errors}
            pathOf={(i) => `sections.${loc.sectionIndex}.props.${listKey}.${i}`}
            ctx={ctx}
          />
        )}
      </div>
    );
  }

  const fields = loc.kind === "menu_item" ? MENU_ITEM_FIELDS : (ITEM_FIELDS[section.type] ?? []);
  const isCategory = section.type === "menu" && loc.kind === "item";
  const dishes = isCategory ? (nodeAt(content, loc).items as { id: string }[]) : [];
  const titleKey = loc.kind === "menu_item" ? "name" : (ITEM_TITLE_FIELD[section.type] ?? "name");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => onSelect(parentNodeId(content, loc))}
          title={t.editor.backToSection}
          className="flex cursor-pointer items-center gap-1.5 self-start rounded-md text-sm text-muted transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Icon name="arrow-left" />
          {sectionName}
        </button>
        <h3 className="font-semibold break-words">{text(nodeAt(content, loc)[titleKey], ctx) || t.editor.item}</h3>
        <NodeActions loc={loc} content={content} onChange={onChange} onSelect={onSelect} onAsk={onAsk} t={t} />
      </div>
      <Fields fields={fields} loc={loc} content={content} onChange={onChange} errors={errors} ctx={ctx} />
      {isCategory && (
        <ItemList
          items={dishes}
          titleKey="name"
          heading={t.editor.dishes}
          onAdd={() => {
            const added = addItem(content, loc.sectionIndex, primary, { categoryIndex: loc.index });
            onChange(added.content);
            onSelect(added.id);
          }}
          onSelect={onSelect}
          errors={errors}
          pathOf={(i) => `sections.${loc.sectionIndex}.props.categories.${loc.index}.items.${i}`}
          ctx={ctx}
        />
      )}
    </div>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly [T, string][]; onChange: (v: T) => void }) {
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </Select>
  );
}

/** Theme: colors with a live readability check, fonts, corners, spacing, floating buttons. */
export function DesignPanel({ content, onChange, ctx }: Pick<PanelProps, "content" | "onChange" | "ctx">) {
  const td = ctx.t.editor.design;
  const theme = content.theme;
  const setTheme = (patch: Partial<Theme>) => onChange({ ...content, theme: { ...theme, ...patch } });
  const unreadable = themeContrastIssues(theme.colors).length > 0;

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{td.colors}</legend>
        {(Object.keys(theme.colors) as (keyof Theme["colors"])[]).map((key) => (
          <label key={key} className="flex items-center justify-between gap-3 text-sm">
            {td.colorNames[key]}
            <span className="flex items-center gap-2">
              <span className="text-xs text-muted tabular-nums">{theme.colors[key]}</span>
              <input
                type="color"
                value={theme.colors[key]}
                onChange={(e) => setTheme({ colors: { ...theme.colors, [key]: e.target.value.toUpperCase() } })}
                className="size-8 cursor-pointer appearance-none overflow-hidden rounded-lg border border-border-strong bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
              />
            </span>
          </label>
        ))}
        {unreadable && (
          <FormAlert tone="error">{ctx.t.editor.lowContrast}</FormAlert>
        )}
      </fieldset>
      <Choice
        label={td.headingFont}
        value={theme.fonts.heading}
        options={HEADING_FONTS.map((f) => [f, td.headingFonts[f]] as const)}
        onChange={(heading) => setTheme({ fonts: { ...theme.fonts, heading } })}
      />
      <Choice
        label={td.bodyFont}
        value={theme.fonts.body}
        options={BODY_FONTS.map((f) => [f, td.bodyFonts[f]] as const)}
        onChange={(body) => setTheme({ fonts: { ...theme.fonts, body } })}
      />
      <Choice label={td.radius} value={theme.radius} options={(["none", "sm", "md", "lg"] as const).map((r) => [r, td.radii[r]] as const)} onChange={(radius) => setTheme({ radius })} />
      <Choice
        label={td.spacing}
        value={theme.spacing}
        options={(["compact", "comfortable", "spacious"] as const).map((s) => [s, td.spacings[s]] as const)}
        onChange={(spacing) => setTheme({ spacing })}
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{td.floating}</legend>
        {(["call", "whatsapp"] as const).map((key) => (
          <Checkbox
            key={key}
            label={key === "call" ? td.floatingCall : td.floatingWhatsapp}
            checked={theme.floatingActions[key]}
            onChange={(e) => setTheme({ floatingActions: { ...theme.floatingActions, [key]: e.target.checked } })}
          />
        ))}
      </fieldset>
    </div>
  );
}

/** Search-result text. */
export function PagePanel({ content, onChange, errors, ctx }: Omit<PanelProps, "onSelect">) {
  const tp = ctx.t.editor.page;
  const seoField = (key: "title" | "description", label: string): EditorField => ({ key, kind: key === "title" ? "text" : "textarea", label });
  const setSeo = (key: "title" | "description", value: unknown) =>
    onChange({ ...content, seo: { ...content.seo, [key]: (value as LocalizedText) ?? { [ctx.languages[0]]: "" } } });

  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-semibold">{tp.seo}</h3>
      <FieldInput field={seoField("title", tp.seoTitle)} value={content.seo.title} onChange={(v) => setSeo("title", v)} error={errorFor(errors, "seo.title")} ctx={ctx} />
      <FieldInput field={seoField("description", tp.seoDescription)} value={content.seo.description} onChange={(v) => setSeo("description", v)} error={errorFor(errors, "seo.description")} ctx={ctx} />
    </div>
  );
}
