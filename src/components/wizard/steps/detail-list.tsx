"use client";

import { useState, type MouseEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/input";
import { TimeSelect } from "@/components/ui/time-select";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { toMinutes, toTime } from "@/lib/booking";
import { cn } from "@/lib/cn";
import type { MediaRole } from "@/lib/domain";
import { MEMBERSHIP_PERIODS, type BusinessDetails, type DetailListKey } from "@/lib/validation/details";
import type { DetailForm } from "@/lib/wizard";
import type { MediaItem } from "@/server/media";
import { DayChips } from "./day-chips";
import { DURATIONS, LIST_FIELDS, displayValue, newItemId, weeklyClasses, type FieldDef, type FieldKind } from "./detail-fields";
import { PhotoSlot, type AddPhoto } from "./photo-slot";

/** Every field but the photo, which has its own place in the item. */
type InputKind = Exclude<FieldKind, "photo">;
const isInput = (field: FieldDef): field is FieldDef & { kind: InputKind } => field.kind !== "photo";

/**
 * The fields of one choice: a list of dishes, services, people and so on.
 * Values stay in the form's own fields; `readDetails` collects them on submit.
 */
export function DetailFields({
  form,
  details,
  photos,
  onAddPhoto,
  onRemove,
  errorFor,
  t,
}: {
  form: DetailForm;
  details: BusinessDetails;
  /** Every uploaded photo of the website. */
  photos: MediaItem[];
  onAddPhoto: (role: MediaRole, file: File) => ReturnType<AddPhoto>;
  onRemove: (itemId: string) => void;
  errorFor: (path: string) => string | undefined;
  t: Messages;
}) {
  if (form === "booking") {
    return (
      <Textarea
        label={t.wizard.details.fields.instructions}
        name="booking.instructions"
        defaultValue={details.booking.instructions ?? ""}
        maxLength={400}
        error={errorFor("details.booking.instructions")}
      />
    );
  }
  const role = form === "team" ? "team" : "product";
  return (
    <DetailList
      list={form}
      saved={form === "schedule" ? weeklyClasses(details.schedule) : details[form]}
      photos={photos.filter((p) => p.role === role)}
      onAddPhoto={(file) => onAddPhoto(role, file)}
      onRemove={onRemove}
      errorFor={errorFor}
      t={t}
    />
  );
}

function DetailList({
  list,
  saved,
  photos,
  onAddPhoto,
  onRemove,
  errorFor,
  t,
}: {
  list: DetailListKey;
  saved: { id: string }[];
  photos: MediaItem[];
  onAddPhoto: AddPhoto;
  onRemove: (itemId: string) => void;
  errorFor: (path: string) => string | undefined;
  t: Messages;
}) {
  const td = t.wizard.details;
  const [ids, setIds] = useState(() => saved.map((item) => item.id));
  // Dishes usually come in the same category one after another.
  const [categories, setCategories] = useState<string[]>([]);
  const photo = LIST_FIELDS[list].find((f) => f.kind === "photo");

  function onAdd(event: MouseEvent<HTMLButtonElement>) {
    const form = new FormData(event.currentTarget.form!);
    if (list === "menu") setCategories(ids.map((id) => String(form.get(`menu.${id}.category`) ?? "").trim()).filter(Boolean));
    setIds((prev) => [...prev, newItemId()]);
  }

  return (
    <>
      {list === "menu" && (
        <datalist id="menu-categories">
          {[...new Set(categories)].map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      )}
      {ids.length > 0 && (
        <ul className="mb-3 flex flex-col gap-3">
          {ids.map((id, index) => {
            const item = saved.find((i) => i.id === id);
            const nameOf = (field: FieldDef) => `${list}.${id}.${field.name}`;
            return (
              <li key={id} className="relative flex flex-col gap-4 rounded-xl bg-subtle p-4 sm:flex-row sm:pr-14">
                <input type="hidden" name={list} value={id} />
                {photo && <PhotoSlot name={nameOf(photo)} defaultValue={displayValue(item, photo)} photos={photos} onAdd={onAddPhoto} t={t} />}
                <div className="grid min-w-0 flex-1 gap-x-3 gap-y-3.5 sm:grid-cols-3 [&_textarea]:min-h-17">
                  {LIST_FIELDS[list].filter(isInput).map((field) => (
                    <DetailField
                      key={field.name}
                      field={field}
                      name={nameOf(field)}
                      item={item}
                      defaultValue={displayValue(item, field) || (field.name === "category" ? (categories.at(-1) ?? "") : "")}
                      error={errorFor(`details.${list}.${index}.${field.name}`)}
                      t={t}
                    />
                  ))}
                </div>
                <IconButton
                  icon="trash"
                  label={td.remove}
                  className="absolute top-2 right-2 text-muted hover:text-danger"
                  onClick={() => {
                    setIds((prev) => prev.filter((x) => x !== id));
                    onRemove(id);
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
      <Button variant="secondary" onClick={onAdd}>
        <Icon name="plus" />
        {td.add[list]}
      </Button>
    </>
  );
}

function DetailField({
  field,
  name,
  item,
  defaultValue,
  error,
  t,
}: {
  field: FieldDef & { kind: InputKind };
  name: string;
  item: Record<string, unknown> | undefined;
  defaultValue: string;
  error: string | undefined;
  t: Messages;
}) {
  const fields = t.wizard.details.fields;
  const label = fields[field.label];
  const common = { name, label, error, required: field.required };
  const wide = field.span && (field.span === 3 ? "sm:col-span-3" : "sm:col-span-2");

  switch (field.kind) {
    case "textarea":
    case "lines":
      return (
        <div className={wide}>
          <Textarea {...common} defaultValue={defaultValue} maxLength={field.kind === "lines" ? 2000 : field.max} />
        </div>
      );
    case "checkbox":
      return (
        <div className={cn("flex items-end pb-2.5", wide)}>
          <Checkbox name={name} label={label} defaultChecked={defaultValue === "true"} />
        </div>
      );
    case "period":
      return (
        <div className={wide}>
          <Select {...common} defaultValue={defaultValue || "month"}>
            {MEMBERSHIP_PERIODS.map((p) => (
              <option key={p} value={p}>
                {fields.periods[p]}
              </option>
            ))}
          </Select>
        </div>
      );
    case "days":
      return (
        <div className={wide}>
          <ClassDays name={name} label={label} saved={(item?.days as number[] | undefined) ?? []} t={t} />
        </div>
      );
    case "times":
      return (
        <div className={wide}>
          <ClassTimes name={name} item={item} t={t} />
        </div>
      );
    case "duration":
      return (
        <div className={wide}>
          <Select {...common} defaultValue={defaultValue}>
            <option value="">—</option>
            {/* A length saved earlier may not be on the list. */}
            {[...new Set([...DURATIONS, ...(defaultValue ? [Number(defaultValue)] : [])])]
              .sort((a, b) => a - b)
              .map((minutes) => (
                <option key={minutes} value={minutes}>
                  {[Math.floor(minutes / 60) && format(fields.hours, { n: String(Math.floor(minutes / 60)) }), minutes % 60 && format(fields.minutes, { n: String(minutes % 60) })].filter(Boolean).join(" ")}
                </option>
              ))}
          </Select>
        </div>
      );
    case "rating":
      return (
        <div className={wide}>
          <Select {...common} defaultValue={defaultValue}>
            <option value="">—</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {"★".repeat(r)}
              </option>
            ))}
          </Select>
        </div>
      );
    default: {
      return (
        <div className={wide}>
          <Input
            {...common}
            type={field.kind === "date" ? "date" : "text"}
            inputMode={field.kind === "price" ? "decimal" : undefined}
            list={field.name === "category" ? "menu-categories" : undefined}
            maxLength={field.max}
            defaultValue={defaultValue}
          />
        </div>
      );
    }
  }
}

function ClassDays({ name, label, saved, t }: { name: string; label: string; saved: number[]; t: Messages }) {
  const [days, setDays] = useState(saved);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-medium">{label}</span>
      <DayChips name={name} label={label} value={days} onChange={setDays} t={t} />
    </div>
  );
}

const LAST_TIME = "23:45";

/** Start and end of a class. Moving the start keeps the length, and the end is always later. */
function ClassTimes({ name, item, t }: { name: string; item: Record<string, unknown> | undefined; t: Messages }) {
  const fields = t.wizard.details.fields;
  const [start, setStart] = useState(String(item?.start ?? "18:00"));
  const [end, setEnd] = useState(String(item?.end ?? "19:00"));

  function onStart(next: string) {
    // The day's last quarter leaves no room for an end.
    const from = next >= LAST_TIME ? "23:30" : next;
    const until = toMinutes(from) + toMinutes(end) - toMinutes(start);
    setStart(from);
    setEnd(toTime(Math.min(until, toMinutes(LAST_TIME))));
  }

  // Named after the item's own fields: "schedule.<id>.start" and "schedule.<id>.end".
  const nameOf = (field: string) => name.replace(/times$/, field);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-medium">
        {fields.start} – {fields.end}
      </span>
      <div className="flex items-center gap-2.5">
        <TimeSelect name={nameOf("start")} label={fields.start} value={start} onChange={onStart} />
        <span aria-hidden className="text-muted">
          –
        </span>
        <TimeSelect name={nameOf("end")} label={fields.end} value={end} after={start} onChange={setEnd} />
      </div>
    </div>
  );
}
