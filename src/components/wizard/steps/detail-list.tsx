"use client";

import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { MediaRole } from "@/lib/domain";
import { MEMBERSHIP_PERIODS, type BusinessDetails, type DetailListKey } from "@/lib/validation/details";
import type { DetailForm } from "@/lib/wizard";
import type { MediaItem } from "@/server/media";
import { LIST_FIELDS, displayValue, newItemId, type FieldDef, type FieldKind } from "./detail-fields";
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
      saved={details[form]}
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
  const photo = LIST_FIELDS[list].find((f) => f.kind === "photo");

  return (
    <>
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
                      defaultValue={displayValue(item, field)}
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
      <Button variant="secondary" onClick={() => setIds((prev) => [...prev, newItemId()])}>
        <Icon name="plus" />
        {td.add[list]}
      </Button>
    </>
  );
}

function DetailField({
  field,
  name,
  defaultValue,
  error,
  t,
}: {
  field: FieldDef & { kind: InputKind };
  name: string;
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
    case "day":
      return (
        <div className={wide}>
          <Select {...common} defaultValue={defaultValue}>
            {t.calendar.weekdays.map((day, i) => (
              <option key={day} value={i}>
                {day}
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
      const type = { price: "text", number: "number", time: "time", date: "date", text: "text" }[field.kind];
      return (
        <div className={wide}>
          <Input
            {...common}
            type={type}
            inputMode={field.kind === "price" ? "decimal" : undefined}
            min={field.kind === "number" ? 1 : undefined}
            maxLength={field.max}
            defaultValue={defaultValue}
          />
        </div>
      );
    }
  }
}
