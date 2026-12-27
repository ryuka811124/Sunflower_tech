import type { Chapter, Locale } from "@/content/dictionary";

/** Broad, round-tipped petal, 100 long, pointing along +x from its base at the origin. */
const PETAL = "M0 0C9-13 31-22 58-22C84-22 100-12 100 0C100 12 84 22 58 22C31 22 9 13 0 0Z";
/** The faint midrib and two veins drawn over each petal. */
const VEINS = "M4 0C30 0 62 0 92 0M10 -2C36 -8 62 -11 84 -10M10 2C36 8 62 11 84 10";

/** Ring petals sweep across the card; crown petals (two rows of this many) make the small flower on its corner. */
export const RING_PETALS = 8;
export const CROWN_PETALS = 11;
/** Seeds in the corner flower's disc, set out at the golden angle. */
const DISC = Array.from({ length: 34 }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180;
  const d = 1.55 * Math.sqrt(i + 0.6);
  return [+(Math.cos(a) * d).toFixed(2), +(Math.sin(a) * d).toFixed(2)];
});

/**
 * A chapter note. A small golden flower opens on the card's top corner (the
 * one nearer the sunflower), then a ring of broad petals sweeps out from it
 * across the card, uncovering a dark glass note behind a rim of light. The
 * bold title rises line by line and catches a glint of light. SunriseIntro
 * drives everything from scroll; the text is the real, accessible content.
 */
export function PetalNote({ ch, lang, index }: { ch: Chapter; lang: Locale; index: number }) {
  const other: Locale = lang === "ja" ? "en" : "ja";
  // Left-hand notes open from their right-hand corner, right-hand notes from their left.
  const side = index % 2 === 0 ? "r" : "l";
  const place = index % 2 === 0 ? "lg:left-[6.5vw]" : "lg:right-[9vw]";
  const lines = ch.title[lang].split("\n");
  const g = `note-${ch.id}`;
  return (
    <article
      data-panel={index}
      data-side={side}
      aria-labelledby={`chapter-${ch.id}`}
      className={`js-anim note pointer-events-none absolute inset-x-4 bottom-[76px] sm:inset-x-[8vw] lg:inset-x-auto lg:bottom-auto lg:top-1/2 lg:w-[min(480px,37vw)] lg:-translate-y-1/2 ${place}`}
      style={{ opacity: 0 }}
    >
      <div data-note-wrap className="relative">
        {/* light pooling round the corner flower */}
        <div data-note-halo aria-hidden className="note-halo" />

        <div data-note-card className="note-card">
          <div aria-hidden className="note-glow" />
          <span aria-hidden className="note-numeral font-display-en">
            {ch.index}
          </span>
          <div className="relative px-6 pb-5 pt-7 sm:px-9 sm:pb-7 sm:pt-9">
            <div data-note-part="0" className="flex items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.24em]">
              <span className="text-petal-light">{ch.index}</span>
              <span className="note-kicker-line h-px flex-1" />
              <span className="text-cream/70">
                {ch.label.ja}
                <span className="mx-1.5 text-cream/30">/</span>
                {ch.label.en}
              </span>
            </div>
            <h2 id={`chapter-${ch.id}`} className="note-title font-display mt-5 text-[31px] sm:mt-6 sm:text-[clamp(36px,3.3vw,50px)]">
              {lines.map((l, i) => (
                <span key={i} className="note-line">
                  <span data-note-line={i} className="note-ink">
                    {l}
                  </span>
                </span>
              ))}
            </h2>
            <p
              data-note-part="1"
              lang={other}
              className={`mt-3 text-[14px] leading-snug text-petal-light/80 sm:text-[15.5px] ${
                other === "en" ? "font-display-en italic" : "font-display-ja"
              }`}
            >
              {ch.title[other].replace("\n", " ")}
            </p>
            <p data-note-part="2" className="mt-4 text-[13.5px] leading-[1.85] text-cream/85 sm:mt-5 sm:text-[15px] sm:leading-[1.9]">
              {ch.body[lang]}
            </p>
            <div
              data-note-part="3"
              className="note-foot mt-4 flex items-center justify-between gap-4 pt-3 font-mono text-[10.5px] tracking-wide text-cream/60 sm:mt-6"
            >
              <span>{ch.note[lang]}</span>
              <svg aria-hidden viewBox="-4 -12 108 24" className="h-[9px] w-[22px] shrink-0 text-petal">
                <path d={PETAL} fill="currentColor" />
              </svg>
            </div>
          </div>
        </div>

        {/* the rim of light at the edge of the opening */}
        <div data-note-rim aria-hidden className="note-rim" />

        {/* petals: the sweeping ring and the corner flower */}
        <svg data-note-petals aria-hidden className="note-petals" width="1" height="1">
          <defs>
            <linearGradient id={`${g}-p`} x1="0" x2="100" y1="0" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#b8400a" />
              <stop offset="0.3" stopColor="#f0920c" />
              <stop offset="0.7" stopColor="#ffc928" />
              <stop offset="1" stopColor="#ffeaa0" />
            </linearGradient>
            <linearGradient id={`${g}-b`} x1="0" x2="100" y1="0" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#7a2606" />
              <stop offset="0.45" stopColor="#d46a08" />
              <stop offset="1" stopColor="#f6a81a" />
            </linearGradient>
            <radialGradient id={`${g}-c`}>
              <stop offset="0" stopColor="#5a3214" />
              <stop offset="0.7" stopColor="#2c170b" />
              <stop offset="1" stopColor="#d9860f" />
            </radialGradient>
          </defs>
          {Array.from({ length: RING_PETALS }, (_, i) => (
            <g key={i} data-note-rp={i} opacity="0">
              <path d={PETAL} fill={`url(#${g}-p)`} />
              <path d={VEINS} fill="none" stroke="#8a3206" strokeOpacity="0.35" strokeWidth="1.2" />
            </g>
          ))}
          <g data-note-crown opacity="0">
            {/* back row first, a half step round and darker; then the front row */}
            {Array.from({ length: CROWN_PETALS * 2 }, (_, i) => (
              <g key={i} data-note-cp={i}>
                <path d={PETAL} fill={`url(#${g}-${i < CROWN_PETALS ? "b" : "p"})`} />
                <path d={VEINS} fill="none" stroke="#8a3206" strokeOpacity="0.3" strokeWidth="1.6" />
              </g>
            ))}
            <circle r="10.5" fill={`url(#${g}-c)`} />
            {DISC.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="0.75" fill="#ffcf5a" fillOpacity={0.35 + (i % 3) * 0.15} />
            ))}
            <circle r="10.5" fill="none" stroke="#ffd34d" strokeOpacity="0.6" strokeWidth="0.9" />
          </g>
        </svg>
      </div>
    </article>
  );
}
