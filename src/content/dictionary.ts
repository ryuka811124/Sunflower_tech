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
  menu: { ja: "メニュー", en: "Menu" } as T,
  close: { ja: "閉じる", en: "Close" } as T,
  home: { ja: "ホーム", en: "Home" } as T,
  backToTop: { ja: "ページの先頭へ", en: "Back to top" } as T,
};

/** Navigation for the subpages, in order. */
export const navItems = [
  { href: "/about", label: ui.nav.about },
  { href: "/works", label: ui.nav.works },
  { href: "/contact", label: ui.nav.contact },
] as const;

/* ───────────── page copy ───────────── */

export const home = {
  stack: {
    kicker: { ja: "技術スタック", en: "Tech stack" } as T,
    title: { ja: "確かな技術で、\n咲かせる。", en: "The right tools,\nwell chosen." } as T,
    lead: {
      ja: "Web・アプリ・AI・システム設計まで。目的に合わせて技術を選び、組み合わせます。",
      en: "From the web to apps, AI and systems architecture: choosing and combining the right technology for each goal.",
    } as T,
    link: { ja: "経歴と技術を詳しく見る", en: "More about me and my stack" } as T,
  },
  works: {
    kicker: { ja: "実績", en: "Works" } as T,
    title: { ja: "種から、\n花へ。", en: "From seed\nto bloom." } as T,
    lead: { ja: "カテゴリー別に、代表的な実績を紹介します。", en: "A selection of representative projects, by category." } as T,
    more: { ja: "すべての実績を見る", en: "View more" } as T,
  },
  contact: {
    kicker: { ja: "お問い合わせ", en: "Contact" } as T,
    title: { ja: "一緒に、\n咲かせましょう。", en: "Let's make it\nbloom together." } as T,
    lead: {
      ja: "まだ形になっていないアイデアでも構いません。まずはお気軽にご相談ください。",
      en: "An idea that hasn't taken shape yet is welcome too. Start with a conversation.",
    } as T,
    button: { ja: "お問い合わせへ", en: "Get in touch" } as T,
  },
};

export const aboutPage = {
  title: { ja: "私について", en: "About" } as T,
  lead: {
    ja: "一粒の種から、ここまで。考え方と技術、そして 2017 年からの歩みです。",
    en: "From a single seed to today: how I work, what I work with, and the journey since 2017.",
  } as T,
  profileKicker: { ja: "プロフィール", en: "Profile" } as T,
  approachKicker: { ja: "考え方", en: "How I work" } as T,
  approachTitle: { ja: "ひまわりのように、\n光のほうへ。", en: "Like a sunflower,\ntoward the light." } as T,
  stackKicker: { ja: "技術スタック", en: "Tech stack" } as T,
  stackTitle: { ja: "使っている技術", en: "What I work with" } as T,
  timelineKicker: { ja: "歩み", en: "Journey" } as T,
  timelineTitle: { ja: "2017 — 現在", en: "2017 — today" } as T,
  timelineLead: {
    ja: "スクロールすると、年ごとの取り組みと実績をたどれます。",
    en: "Scroll to follow the work and milestones, year by year.",
  } as T,
  now: { ja: "現在", en: "Today" } as T,
};

export const worksPage = {
  title: { ja: "実績", en: "Works" } as T,
  lead: {
    ja: "これまでの実績を、カテゴリー別にすべて掲載しています。",
    en: "Every project so far, listed by category.",
  } as T,
  count: { ja: "件", en: "projects" } as T,
  visit: { ja: "サイトを見る", en: "Visit" } as T,
  video: { ja: "動画", en: "Video" } as T,
  jump: { ja: "カテゴリー", en: "Categories" } as T,
};

export const contactPage = {
  title: { ja: "お問い合わせ", en: "Contact" } as T,
  lead: {
    ja: "ご相談、お見積り、ちょっとした質問まで。内容を確認のうえ、ご返信します。",
    en: "Projects, estimates or a quick question: I'll read it and reply.",
  } as T,
  replyLabel: { ja: "返信の目安", en: "Usual reply" } as T,
  emailLabel: { ja: "メール", en: "Email" } as T,
  elsewhere: { ja: "その他のリンク", en: "Elsewhere" } as T,
  form: {
    name: { ja: "お名前", en: "Name" } as T,
    email: { ja: "メールアドレス", en: "Email" } as T,
    company: { ja: "会社名・団体名", en: "Company" } as T,
    type: { ja: "ご相談の種類", en: "Type of project" } as T,
    types: [
      { ja: "Webサイト", en: "Website" },
      { ja: "アプリ", en: "App" },
      { ja: "AI活用", en: "AI" },
      { ja: "システム設計", en: "Systems" },
      { ja: "その他", en: "Other" },
    ] as T[],
    timing: { ja: "ご希望の時期", en: "Timeline" } as T,
    message: { ja: "ご相談内容", en: "Message" } as T,
    optional: { ja: "任意", en: "optional" } as T,
    required: { ja: "必須", en: "required" } as T,
    placeholderMessage: {
      ja: "やりたいこと、現在の課題、参考サイトなど、わかる範囲でご記入ください。",
      en: "What you'd like to make, the problem you're facing, sites you like: whatever you know so far.",
    } as T,
    submit: { ja: "メールで送信する", en: "Send by email" } as T,
    how: {
      ja: "送信すると、入力内容を記入したメールがお使いのメールアプリで開きます。そのまま送信してください。",
      en: "Sending opens your email app with your message filled in. Just press send there.",
    } as T,
    opened: {
      ja: "メールアプリを開きました。開かない場合は、下のアドレスへ直接お送りください。",
      en: "Your email app should now be open. If it isn't, write to the address below directly.",
    } as T,
    notReady: {
      ja: "[送信先メールアドレスが未設定です：src/content/site.ts の contact.email を設定してください]",
      en: "[The destination address is not set yet: set contact.email in src/content/site.ts]",
    } as T,
    errors: {
      name: { ja: "お名前を入力してください。", en: "Please enter your name." } as T,
      email: { ja: "メールアドレスを正しく入力してください。", en: "Please enter a valid email address." } as T,
      message: { ja: "ご相談内容を入力してください。", en: "Please write a message." } as T,
    },
    subject: { ja: "お問い合わせ", en: "Enquiry" } as T,
  },
  processKicker: { ja: "進め方", en: "How it goes" } as T,
  process: [
    { title: { ja: "ご相談", en: "Talk" }, body: { ja: "やりたいことや課題を伺います。", en: "We talk through what you want to make and why." } },
    { title: { ja: "ご提案・お見積り", en: "Proposal" }, body: { ja: "進め方と費用、期間をご提案します。", en: "I propose an approach, a cost and a timeline." } },
    { title: { ja: "設計・制作", en: "Design & build" }, body: { ja: "確認を重ねながら形にします。", en: "We shape it together, step by step." } },
    { title: { ja: "公開", en: "Launch" }, body: { ja: "公開まで一緒に進めます。", en: "We take it all the way to launch." } },
  ] as { title: T; body: T }[],
};
