import Image from "next/image";
import type { Messages } from "@/i18n/types";
import { BlockArt } from "@/components/ui/block-art";
import { BUSINESS_TYPES, type BusinessType } from "@/lib/domain";
import { BUSINESS_PHOTO } from "./business-photo";

/** Photo cards for choosing a business category. Works inside a regular form. */
export function BusinessTypePicker({
  name,
  defaultValue,
  legend,
  t,
}: {
  name: string;
  defaultValue?: BusinessType;
  legend: string;
  t: Messages["businessTypes"];
}) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(200px,44%),1fr))] gap-3 sm:gap-4.5">
        {BUSINESS_TYPES.map((type) => {
          const photo = BUSINESS_PHOTO[type];
          return (
            <label
              key={type}
              className="relative flex cursor-pointer flex-col overflow-hidden rounded-xl bg-surface ring-1 ring-border transition-shadow duration-150 hover:shadow-floating has-checked:ring-3 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent"
            >
              <input type="radio" name={name} value={type} defaultChecked={type === defaultValue} required className="sr-only" />
              {photo ? (
                <Image src={photo} alt="" sizes="(max-width: 640px) 50vw, 220px" className="aspect-[3/2] w-full object-cover" />
              ) : (
                <span className="flex aspect-[3/2] items-center justify-center bg-subtle-strong">
                  <BlockArt className="text-muted" />
                </span>
              )}
              <span className="px-3 pt-3 pb-4 sm:px-3.5">
                <span className="block font-semibold break-words max-sm:text-[15px]">{t[type].name}</span>
                <span className="block text-[15px] leading-normal text-muted">{t[type].description}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
