import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { Highlight } from "./highlight";

export function Pricing({
  t,
  cta,
  freePrice,
  price,
  monthlyEdits,
}: {
  t: Messages["home"]["price"];
  cta: string;
  freePrice: string;
  price: string;
  monthlyEdits: number;
}) {
  return (
    <div className="grid gap-x-20 gap-y-12 lg:grid-cols-2">
      <div>
        <h2 className="text-[clamp(28px,3.2vw,42px)] leading-[1.25] font-bold text-balance">{t.title}</h2>
        <dl className="mt-7 flex flex-wrap gap-x-11 gap-y-5">
          <Amount value={freePrice} label={t.firstMonth} className="text-accent-hover" />
          <Amount value={price} label={t.afterwards} />
        </dl>
        <Link href="/register" className={`${buttonClasses("primary", "lg")} mt-7`}>
          {cta}
        </Link>
        <p className="mt-4.5 max-w-[44ch] text-[17px]">
          <Highlight>{t.consent}</Highlight> {t.eligibility}
        </p>
      </div>
      <ul className="flex flex-col justify-center gap-4.5 text-[19px]">
        {[t.site, t.edits, t.manual, t.cancel].map((item) => (
          <li key={item.strong} className="flex items-start gap-2.5">
            <Icon name="check" className="mt-1 size-5.5 text-accent" />
            <span>
              <b className="font-bold">{format(item.strong, { count: String(monthlyEdits) })}</b> {item.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Amount({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={`flex flex-col-reverse ${className ?? ""}`}>
      <dt className="mt-1.5 text-[19px] font-semibold">{label}</dt>
      <dd className="text-[clamp(60px,6.4vw,92px)] leading-[1.05] font-bold whitespace-nowrap">{value}</dd>
    </div>
  );
}
