import type { Chapter, Locale } from "@/content/dictionary";

function PanelContent({ ch, lang, heading }: { ch: Chapter; lang: Locale; heading?: boolean }) {
  const other: Locale = lang === "ja" ? "en" : "ja";
  const Title = heading ? "h2" : "div";
  return (
    <div className="px-6 pb-5 pt-6 sm:px-9 sm:pb-7 sm:pt-8">
      <div className="flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-ink-soft">
        <span className="text-ink">{ch.index}</span>
        <span className="h-px flex-1 bg-ink/15" />
        <span>
          {ch.label.ja}
          <span className="mx-1.5 text-ink/30">/</span>
          {ch.label.en}
        </span>
      </div>
      <Title
        id={heading ? `chapter-${ch.id}` : undefined}
        className="font-display mt-4 whitespace-pre-line text-[25px] font-bold leading-[1.28] tracking-[-0.01em] text-ink sm:mt-6 sm:text-[33px]"
      >
        {ch.title[lang]}
      </Title>
      <p
        lang={other}
        className={
          other === "en"
            ? "font-display-en mt-2 text-[14px] italic leading-snug text-ink-soft sm:text-[15px]"
            : "font-display-ja mt-2 text-[13px] leading-snug text-ink-soft sm:text-[14px]"
        }
      >
        {ch.title[other].replace("\n", " ")}
      </p>
      <p className="mt-4 text-[13.5px] leading-[1.85] text-ink/85 sm:mt-5 sm:text-[15px] sm:leading-[1.9]">{ch.body[lang]}</p>
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-ink/12 pt-3 font-mono text-[10.5px] tracking-wide text-ink-soft sm:mt-6">
        <span>{ch.note[lang]}</span>
        <span aria-hidden className="text-petal">●</span>
      </div>
    </div>
  );
}

/** The front of the folded packet: what you see before the paper opens. */
function Cover({ ch }: { ch: Chapter }) {
  return (
    <div className="flex h-full items-center justify-between px-6 sm:px-9">
      <span className="font-mono text-[11px] tracking-[0.2em] text-ink-soft">{ch.index}</span>
      <span className="font-display-ja text-[clamp(34px,4.4vw,52px)] font-extrabold leading-none text-ink">{ch.label.ja}</span>
      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">{ch.label.en}</span>
    </div>
  );
}

/**
 * A paper card folded in three, like a letter. The middle band stays put;
 * the top band folds down over it and the bottom band folds up behind.
 * SunriseIntro drives the angles from scroll. The invisible "ghost" copy is
 * the real, accessible content; the three visible slices are decorative.
 */
export function FoldPanel({ ch, lang, index }: { ch: Chapter; lang: Locale; index: number }) {
  const side = index % 2 === 0 ? "lg:left-[6.5vw]" : "lg:right-[10vw]";
  return (
    <article
      data-panel={index}
      aria-labelledby={`chapter-${ch.id}`}
      className={`js-anim fold pointer-events-none absolute inset-x-4 bottom-[76px] sm:inset-x-[8vw] lg:inset-x-auto lg:bottom-auto lg:top-1/2 lg:w-[min(440px,36vw)] lg:-translate-y-1/2 ${side}`}
      style={{ opacity: 0 }}
    >
      <div data-panel-inner className="relative" style={{ transformStyle: "preserve-3d" }}>
        <div
          data-shadow
          aria-hidden
          className="absolute inset-x-0 top-0 rounded-[2px] shadow-[0_30px_60px_-20px_rgba(10,8,20,0.55),0_8px_18px_-8px_rgba(10,8,20,0.35)]"
        />
        <div className="fold-ghost">
          <PanelContent ch={ch} lang={lang} heading />
        </div>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            data-band={i}
            aria-hidden
            className="fold-band"
            style={{ top: `calc(var(--bh) * ${i})`, transformOrigin: i === 0 ? "50% 100%" : "50% 0%" }}
          >
            <div className={`fold-face grain ${i > 0 ? "shadow-[inset_0_1px_0_rgba(23,19,14,0.045)]" : ""}`}>
              <div className="fold-slice" style={{ top: `calc(var(--bh) * ${-i})` }}>
                <PanelContent ch={ch} lang={lang} />
              </div>
              <div
                data-shade={i}
                className="fold-shade"
                style={{
                  background:
                    i === 0
                      ? "linear-gradient(to top, rgba(40,25,10,0.05), rgba(40,25,10,0.45))"
                      : "linear-gradient(to bottom, rgba(40,25,10,0.05), rgba(40,25,10,0.45))",
                }}
              />
            </div>
            {i === 0 && (
              <div className="fold-face fold-back grain">
                <Cover ch={ch} />
              </div>
            )}
            {i === 2 && <div className="fold-face fold-back grain" />}
          </div>
        ))}
      </div>
    </article>
  );
}
