import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import barber from "@/assets/landing/barber.jpg";
import khachapuri from "@/assets/landing/khachapuri.jpg";
import khinkaliTop from "@/assets/landing/khinkali-top.jpg";
import khinkaliWide from "@/assets/landing/khinkali-wide.jpg";
import mountains from "@/assets/landing/mountains.jpg";
import nailPolish from "@/assets/landing/nail-polish.jpg";
import { Icon } from "@/components/ui/icon";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { SampleRestaurant } from "./sample-restaurant";

type Home = Messages["home"];

/** How it works. The pictures repeat what the text says, so screen readers skip them. */
export function Steps({ t, samples, siteAddress }: { t: Home["steps"]; samples: Home["samples"]; siteAddress: string }) {
  return (
    <ol className="mt-11 grid grid-cols-1 gap-x-8 gap-y-14 lg:grid-cols-3">
      <Step number={1} t={t.business}>
        <p className="rounded-lg bg-white px-3.5 py-2.5 font-semibold">{samples.restaurantSite.name}</p>
        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3">
          <BusinessTile image={khinkaliWide} label={samples.restaurant} selected />
          <BusinessTile image={mountains} label={samples.hotel} />
          <BusinessTile image={barber} label={samples.barbershop} />
          <BusinessTile image={nailPolish} label={samples.salon} />
        </div>
      </Step>
      <Step number={2} t={t.photos}>
        <div className="grid min-h-0 flex-1 grid-cols-[3fr_2fr] grid-rows-2 gap-2.5">
          <Photo image={khinkaliTop} className="row-span-2" />
          <Photo image={khachapuri} />
          <div className="grid place-items-center rounded-lg border-2 border-dashed border-accent/60 text-accent">
            <Icon name="plus" className="size-7" />
          </div>
        </div>
        <PriceRow name={samples.khinkali} price="1.90 ₾" />
        <PriceRow name={samples.khachapuri} price="16.00 ₾" />
      </Step>
      <Step number={3} t={t.publish}>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg bg-white ring-1 ring-border">
          <p className="flex items-center gap-2 border-b border-border px-3.5 py-2 font-semibold">
            <Icon name="check" className="size-4.5 text-success" />
            <span className="truncate">{siteAddress}</span>
          </p>
          <div className="min-h-0 flex-1 overflow-hidden">
            <SampleRestaurant t={samples.restaurantSite} sizes="240px" />
          </div>
        </div>
        <p className="rounded-lg bg-accent p-3 text-center text-[17px] font-semibold text-white">{t.publish.button}</p>
      </Step>
    </ol>
  );
}

function Step({ number, t, children }: { number: number; t: { title: string; text: string; strong: string }; children: ReactNode }) {
  return (
    <li className="flex flex-col">
      <div className="flex items-center gap-3.5">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-[22px] font-bold text-white">
          {number}
        </span>
        <h3 className="text-[22px] leading-[1.3] font-bold">{t.title}</h3>
      </div>
      <p className="mt-3.5 mb-5.5 text-lg leading-[1.55]">
        {t.text} <strong className="font-bold">{t.strong}</strong>
      </p>
      <div aria-hidden className="mt-auto flex h-84 flex-col gap-2.5 overflow-hidden rounded-xl bg-accent-soft p-5">
        {children}
      </div>
    </li>
  );
}

function BusinessTile({ image, label, selected = false }: { image: StaticImageData; label: string; selected?: boolean }) {
  return (
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-lg bg-white", selected ? "ring-3 ring-accent" : "ring-1 ring-border")}>
      <Photo image={image} className="flex-1 rounded-none" />
      <span className="px-2.5 py-1.5 text-[15px] font-semibold">{label}</span>
      {selected && (
        <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-accent text-white">
          <Icon name="check" />
        </span>
      )}
    </div>
  );
}

function Photo({ image, className }: { image: StaticImageData; className?: string }) {
  return (
    <div className={cn("relative min-h-0 overflow-hidden rounded-lg", className)}>
      <Image src={image} alt="" fill sizes="240px" className="object-cover" />
    </div>
  );
}

function PriceRow({ name, price }: { name: string; price: string }) {
  return (
    <p className="flex justify-between gap-3 rounded-lg bg-white px-3.5 py-2.5">
      <span className="truncate">{name}</span>
      <b className="font-bold whitespace-nowrap">{price}</b>
    </p>
  );
}
