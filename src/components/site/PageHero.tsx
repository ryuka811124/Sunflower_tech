import Link from "next/link";
import { ui, type Locale } from "@/content/dictionary";
import { SeedSpiral } from "./SeedSpiral";

type T = Record<Locale, string>;

/** The top of a subpage: breadcrumb, a large gold title, its other-language line and a lead. */
export function PageHero({ lang, title, lead, children }: { lang: Locale; title: T; lead: T; children?: React.ReactNode }) {
  const other: Locale = lang === "ja" ? "en" : "ja";
  return (
    <section className="page-hero relative overflow-hidden px-5 pb-16 pt-14 md:px-[6vw] md:pb-24 md:pt-24">
      <SeedSpiral className="page-hero-seeds pointer-events-none absolute -right-[12vw] -top-[10vw] w-[64vw] max-w-[760px] text-petal" />
      <nav aria-label="Breadcrumb" className="relative font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/50" data-reveal>
        <Link href={`/${lang}`} className="transition-colors hover:text-petal-light">
          {ui.home[lang]}
        </Link>
        <span className="mx-3 text-petal/60">/</span>
        <span aria-current="page" className="text-petal-light">
          {title.en}
        </span>
      </nav>
      <h1 className="gold-title font-display relative mt-8 text-[clamp(52px,11vw,150px)] leading-[0.95]" data-reveal style={{ ["--d" as string]: 1 }}>
        <span className="gold-ink">{title[lang]}</span>
      </h1>
      <p
        lang={other}
        className={`relative mt-4 text-[17px] text-petal-light/75 md:text-[20px] ${other === "en" ? "font-display-en italic" : "font-display-ja"}`}
        data-reveal
        style={{ ["--d" as string]: 2 }}
      >
        {title[other]}
      </p>
      <p className="relative mt-8 max-w-xl text-[15px] leading-[1.95] text-cream/75 md:text-[16.5px]" data-reveal style={{ ["--d" as string]: 3 }}>
        {lead[lang]}
      </p>
      {children}
    </section>
  );
}
