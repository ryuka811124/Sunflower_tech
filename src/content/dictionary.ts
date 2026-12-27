/**
 * All site copy, in Japanese and English.
 * Each language page shows its own language as the primary text and the
 * other language as a smaller secondary line, so the same design works for
 * the Japanese and the global market.
 */

export const locales = ["ja", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ja";

export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v);

type T = Record<Locale, string>;

export interface Chapter {
  id: string;
  index: string;
  /** Short label shown in the kicker, e.g. 種 / SEED */
  label: T;
  title: T;
  body: T;
  /** Small technical note tying the chapter to the sunflower motif */
  note: T;
}

export const brand = {
  name: "Sunflower_tech",
  disciplines: { ja: "Web ・ アプリ ・ AI ・ システム設計", en: "Web · Apps · AI · Systems architecture" } as T,
};

export const intro = {
  time: { ja: "04:30 — 夜明け前", en: "04:30 — Before dawn" } as T,
  title: { ja: "一粒の種から、\nはじめよう。", en: "It all begins\nwith a single seed." } as T,
  cue: { ja: "スクロールして、夜明けへ", en: "Scroll toward dawn" } as T,
  bloom: { ja: "そして、咲く。", en: "And then, it blooms." } as T,
};

export const chapters: Chapter[] = [
  {
    id: "seed",
    index: "01",
    label: { ja: "種", en: "Seed" },
    title: { ja: "アイデアは、\n一粒の種。", en: "Every idea\nis a seed." },
    body: {
      ja: "まだ小さな思いつきでも、正しく植えれば必ず芽を出す。すべては、最初の対話から始まります。",
      en: "Even the smallest thought can grow when it is planted with care. Everything starts with the first conversation.",
    },
    note: { ja: "seed[0] — 発芽を待つ", en: "seed[0] — waiting to sprout" },
  },
  {
    id: "observe",
    index: "02",
    label: { ja: "観察", en: "Observe" },
    title: { ja: "光のある方へ、\n目を向ける。", en: "Turn toward\nthe light." },
    body: {
      ja: "ひまわりが太陽を探すように、本当の課題がどこにあるのかを丁寧に見つけ出します。",
      en: "Like a sunflower searching for the sun, I look carefully for where the real problem lies.",
    },
    note: { ja: "向日性 — heliotropism", en: "heliotropism — 向日性" },
  },
  {
    id: "design",
    index: "03",
    label: { ja: "設計", en: "Design" },
    title: { ja: "137.5°、\n無駄のない設計。", en: "137.5° —\ndesign without waste." },
    body: {
      ja: "ひまわりの種は黄金角で並び、隙間なく満ちていく。構造が美しいものは、長く、強い。",
      en: "Sunflower seeds follow the golden angle and fill every gap. Structures that are beautiful tend to last.",
    },
    note: { ja: "θ = 360° × (1 − 1/φ) ≈ 137.508°", en: "θ = 360° × (1 − 1/φ) ≈ 137.508°" },
  },
  {
    id: "build",
    index: "04",
    label: { ja: "実装", en: "Build" },
    title: { ja: "一行ずつ、\n確かに育てる。", en: "Grow it,\nline by line." },
    body: {
      ja: "設計から実装、AI、運用まで。小さな積み重ねが、やがて大きな花になる。",
      en: "From architecture to code, AI and operations: small, steady steps become something that blooms.",
    },
    note: { ja: "21 + 34 本の螺旋 — フィボナッチ数列", en: "21 + 34 spirals — Fibonacci numbers" },
  },
];

export const hero = {
  kicker: { ja: "Sunflower_tech — ポートフォリオ", en: "Sunflower_tech — Portfolio" } as T,
  tagline: { ja: "人のほうを向く技術。", en: "Technology that turns toward people." } as T,
  lead: {
    ja: "Web・アプリ・AI・システム設計。アイデアの種を、実際に使われるプロダクトへと咲かせます。",
    en: "Web, apps, AI and systems architecture: growing the seeds of ideas into products people actually use.",
  } as T,
  ctaWorks: { ja: "作品を見る", en: "View works" } as T,
  ctaContact: { ja: "相談する", en: "Start a project" } as T,
  hint: {
    ja: "カーソルを動かしてみてください。ひまわりがあなたの方を向きます。",
    en: "Move your cursor: the sunflower turns toward you.",
  } as T,
  hintTouch: {
    ja: "画面に触れてみてください。ひまわりがあなたの方を向きます。",
    en: "Touch the screen: the sunflower turns toward you.",
  } as T,
};

export const ui = {
  skip: { ja: "イントロをスキップ", en: "Skip intro" } as T,
  skipShort: { ja: "スキップ", en: "Skip" } as T,
  replay: { ja: "イントロをもう一度", en: "Replay intro" } as T,
  untilSunrise: { ja: "日の出まで", en: "until sunrise" } as T,
  sunrise: { ja: "日の出", en: "Sunrise" } as T,
  seeds: { ja: "種", en: "Seeds" } as T,
  scroll: { ja: "スクロール", en: "Scroll" } as T,
  loading: { ja: "読み込み中", en: "Loading" } as T,
  loadingNote: { ja: "夜明けの支度をしています", en: "Preparing the dawn" } as T,
  nav: {
    works: { ja: "作品", en: "Works" } as T,
    about: { ja: "私について", en: "About" } as T,
    contact: { ja: "お問い合わせ", en: "Contact" } as T,
  },
  switchTo: { ja: "English", en: "日本語" } as T,
  inPreparation: { ja: "準備中 — 次のステップで制作します", en: "In preparation — coming in the next step" } as T,
};

export const sections = [
  { id: "works", title: ui.nav.works },
  { id: "about", title: ui.nav.about },
  { id: "contact", title: ui.nav.contact },
];
