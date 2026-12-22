import type { Messages } from "@/i18n/types";

const COMMONS = "https://commons.wikimedia.org/wiki/File:";

/** Attribution the photo licences require. The other landing photos are public domain (CC0). */
const LICENSES = [
  {
    name: "CC BY 4.0",
    url: "https://creativecommons.org/licenses/by/4.0/",
    photos: [
      { by: "Vyacheslav Argenberg", url: `${COMMONS}Tbilisi,_Khachapuri_and_khinkali,_Georgian_traditional_food,_Georgia.jpg` },
    ],
  },
  {
    name: "CC BY 2.0",
    url: "https://creativecommons.org/licenses/by/2.0/",
    photos: [
      { by: "Gigi Griffis", url: `${COMMONS}Georgian_cuisine_(40219721743).jpg` },
      { by: "Gigi Griffis", url: `${COMMONS}Georgian_cuisine_(32242676327).jpg` },
      { by: "Nenad Stojkovic", url: `${COMMONS}Barber_cutting_hair_with_comb._Back_view_of_man_in_barber_shop.jpg` },
      { by: "Joe Shlabotnik", url: `${COMMONS}Nail_Polish_bottles.jpg` },
    ],
  },
];

export function PhotoCredits({ t }: { t: Messages["home"]["credits"] }) {
  return (
    <details className="min-w-0 flex-1 basis-72">
      <summary className="cursor-pointer py-2.5">{t.title}</summary>
      <p className="text-sm leading-[1.7]">
        {t.note}{" "}
        {LICENSES.map((license, i) => (
          <span key={license.name}>
            {i > 0 && "; "}
            {license.photos.map((photo, j) => (
              <span key={photo.url}>
                {j > 0 && ", "}
                <a href={photo.url} className="underline">
                  {photo.by}
                </a>
              </span>
            ))}{" "}
            (
            <a href={license.url} className="underline">
              {license.name}
            </a>
            )
          </span>
        ))}
        .
      </p>
    </details>
  );
}
