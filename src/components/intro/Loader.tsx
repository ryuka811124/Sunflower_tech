import { brand, ui, type Locale } from "@/content/dictionary";

/** Broad, round-tipped petal, 100 long, pointing along +x from its base at the origin. */
const PETAL = "M0 0C9-13 31-22 58-22C84-22 100-12 100 0C100 12 84 22 58 22C31 22 9 13 0 0Z";

export const LOADER_PETALS = 21;
export const LOADER_TICKS = 72;
export const LOADER_SEEDS = 120;

const hash = (n: number) => {
  const x = Math.sin(n * 91.345 + 12.1) * 43758.5453;
  return x - Math.floor(x);
};
const round = (v: number) => Math.round(v * 100) / 100;

/* seeds in the disc, set out at the golden angle (fixed values, so server and client agree) */
const SEEDS = Array.from({ length: LOADER_SEEDS }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180;
  const d = 2.3 * Math.sqrt(i + 0.5);
  return { x: round(Math.cos(a) * d), y: round(Math.sin(a) * d), r: round(0.75 + (i / LOADER_SEEDS) * 0.55) };
});
const MOTES = Array.from({ length: 22 }, (_, i) => ({
  left: `${round(4 + hash(i) * 92)}%`,
  size: `${round(1.5 + hash(i + 40) * 2.5)}px`,
  delay: `${round(-hash(i + 80) * 9)}s`,
  dur: `${round(7 + hash(i + 120) * 7)}s`,
}));

/**
 * The loading screen over the intro: a sunflower at the centre fills with
 * the page's real loading progress (petals light up round the disc, seeds
 * fill it at the golden angle, a gold ring closes round it), then petals
 * cascade from the top of the screen into the first scene. Driven by
 * loader.ts; this markup is in the server HTML, so it shows from the first paint.
 */
export function Loader({ lang }: { lang: Locale }) {
  return (
    <div data-loader className="loader fixed inset-0 z-[80]">
      <div data-loader-bg className="loader-bg absolute inset-0">
        <div aria-hidden className="loader-motes">
          {MOTES.map((m, i) => (
            <span key={i} style={{ left: m.left, width: m.size, height: m.size, animationDelay: m.delay, animationDuration: m.dur }} />
          ))}
        </div>
      </div>

      <div
        data-loader-center
        role="progressbar"
        aria-label={ui.loading[lang]}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        className="absolute inset-0 flex flex-col items-center justify-center"
      >
        <div className="loader-flower relative">
          <div data-loader-aura aria-hidden className="loader-aura" />
          <div aria-hidden className="loader-sweep" />
          <svg aria-hidden viewBox="-130 -130 260 260" className="relative h-full w-full overflow-visible">
            <defs>
              <linearGradient id="ld-petal" x1="0" x2="100" y1="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#b8400a" />
                <stop offset="0.32" stopColor="#f0920c" />
                <stop offset="0.72" stopColor="#ffc928" />
                <stop offset="1" stopColor="#fff0b8" />
              </linearGradient>
              <linearGradient id="ld-ring" x1="-120" x2="120" y1="-120" y2="120" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#fff3c4" />
                <stop offset="0.5" stopColor="#ffc928" />
                <stop offset="1" stopColor="#ff8a1c" />
              </linearGradient>
              <radialGradient id="ld-disc">
                <stop offset="0" stopColor="#4a2810" />
                <stop offset="0.75" stopColor="#24130a" />
                <stop offset="1" stopColor="#140a05" />
              </radialGradient>
            </defs>

            {/* the instrument: a fine dotted ring turning slowly, and 72 ticks that light as it loads */}
            <circle r="122" fill="none" stroke="#ffd34d" strokeOpacity="0.28" strokeWidth="0.8" strokeDasharray="0.6 5.2" className="loader-turn" />
            {Array.from({ length: LOADER_TICKS }, (_, i) => {
              const long = i % 6 === 0;
              return (
                <line
                  key={i}
                  data-loader-tick={i}
                  x1="0"
                  x2="0"
                  y1={long ? -98 : -101}
                  y2="-105"
                  transform={`rotate(${round((i * 360) / LOADER_TICKS)})`}
                  stroke="#ffd34d"
                  strokeWidth={long ? 1.3 : 0.8}
                  opacity="0.16"
                />
              );
            })}
            <circle r="112" fill="none" stroke="#ffd34d" strokeOpacity="0.12" strokeWidth="1" />
            <circle
              data-loader-ring
              r="112"
              fill="none"
              stroke="url(#ld-ring)"
              strokeWidth="2.2"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100 100"
              strokeDashoffset="100"
              transform="rotate(-90)"
              className="loader-ring"
            />
            <g data-loader-head>
              <circle cy="-112" r="7" fill="#ffd34d" opacity="0.25" />
              <circle cy="-112" r="3" fill="#fffbe8" />
            </g>

            {/* the flower: a dim back row, then the front petals, which fill one by one */}
            {Array.from({ length: LOADER_PETALS }, (_, i) => (
              <g key={`b${i}`} transform={`rotate(${round(((i + 0.5) * 360) / LOADER_PETALS - 90)}) translate(26 0)`}>
                <path data-loader-back d={PETAL} transform="scale(0.62 0.42)" fill="#a8480a" opacity="0.18" />
              </g>
            ))}
            {Array.from({ length: LOADER_PETALS }, (_, i) => (
              <g key={i} transform={`rotate(${round((i * 360) / LOADER_PETALS - 90)}) translate(29 0)`}>
                <path d={PETAL} transform="scale(0.6 0.42)" fill="none" stroke="#ffd34d" strokeOpacity="0.32" strokeWidth="1.6" />
                <path data-loader-petal={i} d={PETAL} transform="scale(0.36 0.25)" fill="url(#ld-petal)" opacity="0" className="loader-petal" />
              </g>
            ))}
            <circle r="29" fill="url(#ld-disc)" />
            {SEEDS.map((s, i) => (
              <circle key={i} data-loader-seed cx={s.x} cy={s.y} r={s.r} fill="#ffcf5a" opacity="0" />
            ))}
            <circle r="29" fill="none" stroke="#ffd34d" strokeOpacity="0.55" strokeWidth="0.9" />
          </svg>
        </div>

        <p className="loader-pct font-display-en mt-6 sm:mt-8">
          <span data-loader-num>0</span>
          <span className="loader-unit">%</span>
        </p>
        <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.3em] text-cream/55">
          {brand.name} <span className="mx-2 text-petal/70">—</span> {ui.loading[lang]}
        </p>
        <p className={`mt-2 text-[12px] text-cream/40 ${lang === "ja" ? "font-display-ja" : "font-display-en italic"}`}>{ui.loadingNote[lang]}</p>
      </div>

      <canvas data-loader-petals aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
