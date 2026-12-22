import Image from "next/image";
import type { ReactNode } from "react";
import clinic from "@/assets/landing/dental-clinic.jpg";
import mountains from "@/assets/landing/mountains-wide.jpg";
import nailPolish from "@/assets/landing/nail-polish-tall.jpg";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { SERIF } from "./fonts";

type Samples = Messages["home"]["samples"];

/** Pictures of three sample websites; the colours belong to the samples, not to the app. */
export function ExampleSites({ t, samples }: { t: Messages["home"]["examples"]; samples: Samples }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Frame label={t.hotelLabel} className="lg:col-span-2">
        <Hotel t={samples.hotelSite} />
      </Frame>
      <Frame label={t.salonLabel}>
        <Salon t={samples.salonSite} />
      </Frame>
      <Frame label={t.dentalLabel}>
        <Dental t={samples.dentalSite} />
      </Frame>
    </div>
  );
}

function Frame({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className={cn("@container overflow-hidden rounded-xl shadow-floating ring-1 ring-border", className)}>
      {children}
    </div>
  );
}

function SiteNav({ name, links = [], className }: { name: string; links?: string[]; className?: string }) {
  return (
    <div className={cn("flex items-center gap-5.5 text-[15px]", className)}>
      <b className="mr-auto text-[17px] font-bold">{name}</b>
      {links.map((link) => (
        <span key={link} className="@max-[480px]:hidden">
          {link}
        </span>
      ))}
    </div>
  );
}

function Hotel({ t }: { t: Samples["hotelSite"] }) {
  const fields = [
    [t.checkIn, t.checkInDate],
    [t.checkOut, t.checkOutDate],
    [t.guests, t.guestCount],
  ];
  return (
    <div className="relative flex min-h-150 flex-col px-[clamp(20px,3.4cqw,40px)] text-white">
      <Image src={mountains} alt="" fill sizes="(max-width: 1240px) 100vw, 1192px" className="object-cover object-bottom" />
      <SiteNav name={t.name} links={[t.rooms, t.kitchen, t.directions]} className={cn(SERIF, "relative py-6 font-medium text-[#14302d]")} />
      <div className="relative mt-auto pb-[clamp(20px,3.4cqw,40px)]">
        <p className={cn(SERIF, "text-[clamp(38px,7.4cqw,88px)] leading-[1.12] font-medium")}>{t.heading}</p>
        <p className="mt-3 mb-7 text-[clamp(16px,1.6cqw,19px)]">{t.text}</p>
        <div className="flex flex-wrap bg-white text-[#14302d]">
          {fields.map(([label, value]) => (
            <div key={label} className="flex-[1_1_120px] px-4.5 py-3 @max-[480px]:hidden">
              <div className="text-sm text-[#5b6b66]">{label}</div>
              <div className="font-semibold">{value}</div>
            </div>
          ))}
          <div className="grid flex-[1_1_180px] place-items-center bg-[#e3b23c] p-4 font-bold text-[#1d1a10]">{t.button}</div>
        </div>
      </div>
    </div>
  );
}

const POLISH = ["bg-[#e8503a]", "bg-[#c22a3a]", "bg-[#7d1730]", "bg-[#ee9a8b]", "bg-[#fbede6]"];

function Salon({ t }: { t: Samples["salonSite"] }) {
  const prices = [
    [t.manicure, "45 ₾"],
    [t.gel, "60 ₾"],
    [t.pedicure, "70 ₾"],
  ];
  return (
    <div className="flex h-full flex-col bg-[#f6cfc4] text-[#4a0f1c] @min-[520px]:flex-row">
      <div className="flex min-w-0 flex-1 flex-col px-6.5 pt-6 pb-7">
        <SiteNav name={t.name} />
        <p className="mt-11 mb-6 text-[clamp(34px,7cqw,41px)] leading-[1.12] font-extrabold">{t.heading}</p>
        <div className="mb-7 flex items-end gap-1.5">
          {POLISH.map((color, i) => (
            <span key={color} className={cn("flex-1 rounded-t-sm rounded-b-[14px]", i === 1 ? "h-16" : "h-13", color)} />
          ))}
        </div>
        <div className="mt-auto">
          {prices.map(([name, price]) => (
            <div key={name} className="flex justify-between gap-3 border-b border-[#e2a797] py-2.5">
              <span>{name}</span>
              <b className="font-semibold whitespace-nowrap">{price}</b>
            </div>
          ))}
        </div>
        <span className="mt-6 self-start rounded-full bg-[#4a0f1c] px-5.5 py-3 font-semibold text-white">{t.button}</span>
      </div>
      <div className="relative min-h-75 flex-1">
        <Image src={nailPolish} alt="" fill sizes="(max-width: 1024px) 100vw, 300px" className="object-cover" />
      </div>
    </div>
  );
}

function Dental({ t }: { t: Samples["dentalSite"] }) {
  return (
    <div className="flex h-full flex-col bg-white text-[#10283a]">
      <SiteNav name={t.name} links={[t.doctors, t.prices]} className="px-6.5 py-5" />
      <div className="relative h-82">
        <Image src={clinic} alt="" fill sizes="(max-width: 1024px) 100vw, 584px" className="object-cover object-[40%_60%]" />
      </div>
      <div className="flex flex-1 flex-col p-6.5">
        <p className="text-[clamp(28px,6.2cqw,36px)] leading-[1.2] font-semibold">{t.heading}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-7 gap-y-3.5 pt-6.5">
          <span className="rounded-md bg-[#0b6fa4] px-5.5 py-3 font-semibold text-white">{t.button}</span>
          <span className="text-[15px] text-[#4a6272]">{t.hours}</span>
        </div>
      </div>
    </div>
  );
}
