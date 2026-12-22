import Image from "next/image";
import khachapuri from "@/assets/landing/khachapuri.jpg";
import khinkali from "@/assets/landing/khinkali-tall.jpg";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { SERIF } from "./fonts";
import { Lasso } from "./lasso";

export interface RestaurantLook {
  green?: boolean;
  otherPhoto?: boolean;
  smallHeading?: boolean;
}
export type RestaurantArea = "text" | "photo" | "heading";

const FADE = "transition-colors duration-500 motion-reduce:transition-none";
const PHOTO = "object-cover transition-opacity duration-500 motion-reduce:transition-none";

/**
 * First screen of a sample restaurant website. Sizes are relative to its own
 * width, so it scales like a picture; `adaptive` gives it a phone layout in
 * narrow boxes instead.
 */
export function SampleRestaurant({
  t,
  look = {},
  selected,
  adaptive = false,
  sizes,
}: {
  t: Messages["home"]["samples"]["restaurantSite"];
  look?: RestaurantLook;
  selected?: RestaurantArea;
  adaptive?: boolean;
  sizes: string;
}) {
  const { green, otherPhoto, smallHeading } = look;
  return (
    <div className="@container w-full leading-[1.45]">
      <div
        className={cn(
          "relative overflow-hidden",
          FADE,
          green ? "bg-[#12382b] text-[#f3f6ef]" : "bg-[#dde6e7] text-[#17282d]",
          adaptive && "@min-[560px]:pb-9 @max-[560px]:flex @max-[560px]:flex-col",
        )}
      >
        <div
          className={cn(
            "absolute top-0 right-0 h-full w-[47cqw]",
            adaptive && "@max-[560px]:relative @max-[560px]:order-last @max-[560px]:h-[64cqw] @max-[560px]:w-full",
          )}
        >
          <Image src={khinkali} alt="" fill sizes={sizes} loading="eager" className={cn(PHOTO, "object-[60%_40%]")} />
          {adaptive && (
            <Image src={khachapuri} alt="" fill sizes={sizes} className={cn(PHOTO, otherPhoto ? "opacity-100" : "opacity-0")} />
          )}
          {selected === "photo" && (
            <div className="absolute inset-[3cqw]">
              <Lasso />
            </div>
          )}
        </div>
        <div
          className={cn(
            "relative flex items-center gap-[3cqw] px-[4cqw] py-[2.2cqw] text-[1.35cqw]",
            adaptive && "@max-[560px]:px-[6cqw] @max-[560px]:pt-[4.5cqw] @max-[560px]:pb-0",
          )}
        >
          <span className={cn(SERIF, "text-[1.9cqw] font-extrabold", adaptive && "@max-[560px]:text-[5.4cqw]")}>{t.name}</span>
          {[t.menu, t.about, t.contact].map((link) => (
            <span key={link} className={cn(adaptive && "@max-[560px]:hidden")}>
              {link}
            </span>
          ))}
        </div>
        <div
          className={cn(
            "relative w-[47cqw] px-[4cqw] pt-[5.5cqw] pb-[5cqw]",
            adaptive && "@max-[560px]:w-full @max-[560px]:px-[6cqw] @max-[560px]:pt-[6cqw] @max-[560px]:pb-[7cqw]",
          )}
        >
          {selected === "text" && (
            <div className="absolute inset-[1.6cqw]">
              <Lasso />
            </div>
          )}
          {/* Three lines are reserved, so a smaller heading does not move the rest. */}
          <div className={cn("relative min-h-[22.2cqw]", adaptive && "@max-[560px]:min-h-[43.7cqw]")}>
            {selected === "heading" && (
              <div className="absolute -inset-x-[2.4cqw] -inset-y-[1.8cqw]">
                <Lasso />
              </div>
            )}
            <p
              className={cn(
                SERIF,
                "relative leading-[1.12] font-extrabold transition-[font-size] duration-500 motion-reduce:transition-none",
                smallHeading ? "text-[4.6cqw]" : "text-[6.6cqw]",
                adaptive && (smallHeading ? "@max-[560px]:text-[8cqw]" : "@max-[560px]:text-[13cqw]"),
              )}
            >
              {t.heading}
            </p>
          </div>
          <p
            className={cn(
              "relative mt-[2.4cqw] mb-[2.6cqw] max-w-[36cqw] text-[1.6cqw]",
              FADE,
              green ? "text-[#bcd0c4]" : "text-[#43575d]",
              adaptive && "@max-[560px]:hidden",
            )}
          >
            {t.text}
          </p>
          <span
            className={cn(
              "relative inline-block px-[2.2cqw] py-[1.3cqw] text-[1.5cqw] font-semibold",
              FADE,
              green ? "bg-[#f3f6ef] text-[#12382b]" : "bg-[#a3271b] text-white",
              adaptive && "@max-[560px]:mt-[5.5cqw] @max-[560px]:px-[5.5cqw] @max-[560px]:py-[3.2cqw] @max-[560px]:text-[4.6cqw]",
            )}
          >
            {t.button}
          </span>
        </div>
        <div
          className={cn(
            "relative mx-[4cqw] flex w-[42cqw] gap-[2.8cqw] border-t py-[2cqw] text-[1.4cqw]",
            green ? "border-[#34594b]" : "border-[#b5c4c6]",
            adaptive && "@max-[560px]:hidden",
          )}
        >
          <span>
            <b className="font-bold">{t.daily}</b> 11:00–23:00
          </span>
          <span>+995 555 12 34 56</span>
          <span>{t.city}</span>
        </div>
      </div>
    </div>
  );
}
