import { Noto_Serif_Georgian } from "next/font/google";

/** Used only by the sample websites on the landing page. */
export const sampleSerif = Noto_Serif_Georgian({
  variable: "--font-sample-serif",
  subsets: ["georgian", "latin"],
  display: "swap",
  preload: false,
});

export const SERIF = "font-(family-name:--font-sample-serif)";
