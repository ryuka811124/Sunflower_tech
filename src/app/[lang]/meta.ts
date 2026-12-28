import type { Metadata } from "next";
import { brand, type Locale } from "@/content/dictionary";

type T = Record<Locale, string>;

/** Title, description and language alternates for a subpage such as "/about". */
export function pageMetadata(lang: Locale, path: string, title: T, description: T): Metadata {
  const full = `${title[lang]} — ${brand.name}`;
  return {
    title: full,
    description: description[lang],
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { ja: `/ja${path}`, en: `/en${path}`, "x-default": path },
    },
    openGraph: { title: full, description: description[lang], url: `/${lang}${path}` },
  };
}
