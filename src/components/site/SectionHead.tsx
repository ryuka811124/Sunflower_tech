import type { Locale } from "@/content/dictionary";

type T = Record<Locale, string>;

/** A section's numbered kicker, large gold title and lead. */
export function SectionHead({ lang, no, kicker, title, lead, id }: { lang: Locale; no: string; kicker: T; title: T; lead?: T; id?: string }) {
  const other: Locale = lang === "ja" ? "en" : "ja";
  return (
    <div>
      <p className="flex items-center gap-4 font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85" data-reveal>
        <span>{no}</span>
        <span aria-hidden className="h-px w-10 bg-petal/50" />
        <span>{kicker.en}</span>
      </p>
      <h2 id={id} className="gold-title font-display mt-6 whitespace-pre-line text-[clamp(40px,6.4vw,84px)] leading-[1.04]" data-reveal style={{ ["--d" as string]: 1 }}>
        <span className="gold-ink">{title[lang]}</span>
      </h2>
      <p lang={other} className={`mt-3 text-[15px] text-petal-light/70 ${other === "en" ? "font-display-en italic" : "font-display-ja"}`} data-reveal style={{ ["--d" as string]: 2 }}>
        {title[other].replace("\n", " ")}
      </p>
      {lead && (
        <p className="mt-6 max-w-lg text-[15px] leading-[1.95] text-cream/70" data-reveal style={{ ["--d" as string]: 3 }}>
          {lead[lang]}
        </p>
      )}
    </div>
  );
}
