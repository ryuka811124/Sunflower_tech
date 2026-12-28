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
  ctaWorks: { ja: "サービスを見る", en: "View services" } as T,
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
    services: { ja: "提供サービス", en: "Services We Offer" } as T,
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
  { href: "/services", label: ui.nav.services },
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
    kicker: { ja: "提供サービス", en: "Services We Offer" } as T,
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
  title: { ja: "提供サービス", en: "Services We Offer" } as T,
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
    ja: "メール・Chatwork・LINE、ご都合のよい方法でお気軽にご連絡ください。",
    en: "Email, Chatwork or LINE: reach us whichever way suits you best.",
  } as T,
  choose: { ja: "連絡方法を選ぶ", en: "Choose how to reach us" } as T,
  channels: {
    email: {
      label: { ja: "メール", en: "Email" } as T,
      hint: { ja: "フォームから送信", en: "Write to us here" } as T,
      title: { ja: "メールでお問い合わせ", en: "Send us a message" } as T,
      intro: {
        ja: "ご入力いただいた内容は、そのまま担当者のメールに届きます。ご返信は入力されたメールアドレスへお送りします。",
        en: "Your message comes straight to our inbox, and we reply to the email address you give.",
      } as T,
    },
    chatwork: {
      label: { ja: "Chatwork", en: "Chatwork" } as T,
      hint: { ja: "コンタクト申請", en: "Add us as a contact" } as T,
      title: { ja: "Chatwork でつながる", en: "Connect on Chatwork" } as T,
      intro: {
        ja: "Chatwork でコンタクト申請をお送りください。承認後、チャットでやり取りできます。",
        en: "Send us a contact request on Chatwork. Once it's accepted, we can talk in chat.",
      } as T,
      idLabel: { ja: "Chatwork ID", en: "Chatwork ID" } as T,
      open: { ja: "Chatwork で開く", en: "Open in Chatwork" } as T,
    },
    line: {
      label: { ja: "LINE", en: "LINE" } as T,
      hint: { ja: "友だち追加", en: "Add us as a friend" } as T,
      title: { ja: "LINE でつながる", en: "Connect on LINE" } as T,
      intro: {
        ja: "友だち追加のうえ、メッセージをお送りください。",
        en: "Add us as a friend on LINE, then send us a message.",
      } as T,
      qr: { ja: "スマートフォンの LINE で読み取ってください", en: "Scan with LINE on your phone" } as T,
      open: { ja: "LINE で友だち追加", en: "Add friend on LINE" } as T,
    },
    notYet: {
      ja: "こちらの連絡方法は現在準備中です。お手数ですが、メールからご連絡ください。",
      en: "This option isn't available yet. Please write to us by email instead.",
    } as T,
    useEmail: { ja: "メールで連絡する", en: "Write by email" } as T,
  },
  form: {
    name: { ja: "お名前", en: "Name" } as T,
    email: { ja: "メールアドレス", en: "Email" } as T,
    company: { ja: "会社名・団体名", en: "Company" } as T,
    message: { ja: "ご相談内容", en: "Message" } as T,
    optional: { ja: "任意", en: "optional" } as T,
    required: { ja: "必須", en: "required" } as T,
    placeholderMessage: {
      ja: "やりたいこと、現在の課題、ご希望の時期など、わかる範囲でご記入ください。",
      en: "What you'd like to make, the problem you're facing, your timeline: whatever you know so far.",
    } as T,
    submit: { ja: "送信する", en: "Send message" } as T,
    sending: { ja: "送信中…", en: "Sending…" } as T,
    sentTitle: { ja: "送信しました", en: "Message sent" } as T,
    sent: {
      ja: "お問い合わせありがとうございます。内容を確認のうえ、ご入力のメールアドレスへご返信します。",
      en: "Thank you for getting in touch. We'll read your message and reply to the address you gave.",
    } as T,
    again: { ja: "別の内容を送る", en: "Send another" } as T,
    errors: {
      name: { ja: "お名前を入力してください。", en: "Please enter your name." } as T,
      email: { ja: "メールアドレスを正しく入力してください。", en: "Please enter a valid email address." } as T,
      message: { ja: "ご相談内容を入力してください。", en: "Please write a message." } as T,
      company: { ja: "会社名が長すぎます。", en: "The company name is too long." } as T,
      tooLong: { ja: "文字数が多すぎます（5,000 文字まで）。", en: "That's too long (5,000 characters at most)." } as T,
      rate: {
        ja: "短い時間に何度も送信されています。しばらく待ってからお試しください。",
        en: "Too many messages in a short time. Please wait a few minutes and try again.",
      } as T,
      unavailable: {
        ja: "ただいまメール送信を準備中です。お手数ですが、時間をおいてお試しください。",
        en: "Email sending isn't set up yet. Please try again later.",
      } as T,
      failed: {
        ja: "送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。",
        en: "Your message couldn't be sent. Please check your connection and try again.",
      } as T,
    },
  },
  close: { ja: "閉じる", en: "Close" } as T,
};
