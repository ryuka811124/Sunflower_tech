/**
 * The portfolio's own content: profile, tech stack, works, the yearly
 * timeline and contact details. Everything in [square brackets] is a
 * placeholder to replace with real information. Nothing here should be
 * invented: list only real projects, years and technologies.
 */
import type { Locale } from "./dictionary";

type T = Record<Locale, string>;

/** A placeholder, shown as-is (in brackets) until it is replaced. */
const ph = (ja: string, en: string): T => ({ ja: `[${ja}]`, en: `[${en}]` });

/* ───────────── profile ───────────── */

export const profile = {
  name: ph("お名前", "Your name"),
  role: { ja: "Web・アプリ・AI・システム設計", en: "Web · Apps · AI · Systems architecture" } as T,
  /** A few short paragraphs for the About page. */
  intro: [
    ph("自己紹介：どんな人で、何を大切にしているか（2〜3文）", "Introduction: who you are and what you care about (2–3 sentences)"),
    ph("得意なこと・提供できる価値（2〜3文）", "What you do best and the value you bring (2–3 sentences)"),
  ],
  /** Short facts shown beside the introduction, e.g. base location, languages. Remove any you don't need. */
  facts: [
    { label: { ja: "拠点", en: "Based in" } as T, value: ph("拠点", "City, country") },
    { label: { ja: "対応言語", en: "Languages" } as T, value: ph("対応言語", "Languages") },
    { label: { ja: "活動開始", en: "Since" } as T, value: { ja: "2017", en: "2017" } as T },
  ],
};

/* ───────────── tech stack ─────────────
   The first group lists what this site itself is built with. Fill the other
   groups with technologies you have really used in your work. */

export interface StackGroup {
  id: string;
  label: T;
  note: T;
  items: string[];
}

export const stack: StackGroup[] = [
  {
    id: "frontend",
    label: { ja: "フロントエンド", en: "Frontend" },
    note: { ja: "このサイトもこの構成で作っています。", en: "This site is built with these." },
    items: ["Next.js", "React", "TypeScript", "Tailwind CSS", "three.js / WebGL"],
  },
  {
    id: "backend",
    label: { ja: "バックエンド・CMS", en: "Backend & CMS" },
    note: ph("ひとこと説明", "A short note"),
    items: ["[Technology]", "[Technology]", "[Technology]"],
  },
  {
    id: "apps",
    label: { ja: "アプリ・ツール", en: "Apps & tools" },
    note: ph("ひとこと説明", "A short note"),
    items: ["[Technology]", "[Technology]", "[Technology]"],
  },
  {
    id: "ai",
    label: { ja: "AI", en: "AI" },
    note: ph("ひとこと説明", "A short note"),
    items: ["[Technology]", "[Technology]"],
  },
  {
    id: "infra",
    label: { ja: "インフラ・運用", en: "Infrastructure & ops" },
    note: ph("ひとこと説明", "A short note"),
    items: ["[Technology]", "[Technology]"],
  },
];

/* ───────────── works ───────────── */

export type CategoryId = "web" | "app" | "ai" | "system";

export interface Category {
  id: CategoryId;
  label: T;
  description: T;
}

export const categories: Category[] = [
  {
    id: "web",
    label: { ja: "Web制作", en: "Web" },
    description: { ja: "コーポレートサイト、LP、CMS の構築と改修。", en: "Corporate sites, landing pages, CMS builds and renewals." },
  },
  {
    id: "app",
    label: { ja: "アプリ開発", en: "Apps" },
    description: { ja: "Web アプリ、デスクトップアプリ、ブラウザ拡張。", en: "Web apps, desktop apps and browser extensions." },
  },
  {
    id: "ai",
    label: { ja: "AI活用", en: "AI" },
    description: { ja: "LLM を使った業務支援、分析、自動化。", en: "LLM-powered tools, analysis and automation." },
  },
  {
    id: "system",
    label: { ja: "システム設計", en: "Systems" },
    description: { ja: "業務システム、API、インフラの設計と構築。", en: "Business systems, APIs and infrastructure, designed and built." },
  },
];

export interface Work {
  id: string;
  category: CategoryId;
  title: T;
  summary: T;
  /** e.g. "2024" */
  year: string;
  /** Technologies used, e.g. ["Next.js", "WordPress"] */
  tech: string[];
  /** Shown on the top page (the first eight featured works). */
  featured?: boolean;
  /** Optional link to the live project; a "Visit" link appears only when set. */
  url?: string;
  /** Optional image in /public, e.g. "/works/project.jpg" (16:10). Without it, a drawn cover is shown. */
  image?: string;
  /** Optional video in /public, shown in place of the image (16:9). */
  video?: {
    src: string;
    /** Still frame shown before playback. */
    poster: string;
  };
}

const placeholderWork = (category: CategoryId, n: number, featured: boolean): Work => ({
  id: `${category}-${n}`,
  category,
  title: ph("プロジェクト名", "Project name"),
  summary: ph("何を、誰のために作り、どんな成果があったか（1〜2文）", "What it is, who it is for and what it achieved (1–2 sentences)"),
  year: "[Year]",
  tech: [],
  featured,
});

/** Project 01: the integrated management system. */
const hinata: Work = {
  id: "hinata",
  category: "system",
  title: { ja: "ひなた — 顧客・予約・会計 統合管理システム", en: "Hinata — Customer, Reservation & Finance Management" },
  summary: {
    ja: "予約制のお店（サロン・スタジオ・教室など）のための、顧客・予約・会計の統合管理システムです。顧客・予約・請求・入金をひとつのデータでつなぎ、予約カレンダーは同じスタッフや同じ顧客の二重予約を防いで空き時間を提案します。完了した予約からは請求書を自動で作成し、入金・未収金・経費を管理して、月別の売上・利益・サービス別売上をレポートで確認できます。日本語と英語に対応しています。",
    en: "An integrated customer, reservation and finance system for appointment-based businesses such as salons, studios and lessons. Customers, bookings, invoices and payments share one connected record: the booking calendar refuses double bookings for the same staff member or customer and suggests free times, completed bookings draft their invoices automatically, and payments, receivables, expenses and monthly reports of revenue, profit and sales by service are managed in one place. Available in Japanese and English.",
  },
  year: "2026",
  tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Zod", "Vitest", "Playwright", "GitHub Actions"],
  featured: true,
  video: {
    src: "/works/hinata-video.mp4",
    poster: "/works/hinata-poster.jpg",
  },
};

/** Project 02: sales analytics with automated forecasting. */
const sakiyomi: Work = {
  id: "sakiyomi",
  category: "system",
  title: { ja: "先読み — 売上実績・経営分析システム", en: "Sakiyomi — Sales Performance & Business Analytics" },
  summary: {
    ja: "売上データを REST API から取り込み、PostgreSQL と dbt で集計して経営ダッシュボードに表示する売上分析システムです。目標管理、商品・担当者・地域別の分析、前月・前年比較、KPI 監視を備え、過去の売上・季節性・商品ごとの実績から将来の売上を自動で予測します（予測モデルは商品ごとにバックテストで選択）。データの取り込みから予測までは、毎晩スケジュールで自動実行されます。",
    en: "A sales analytics system that pulls sales data from a REST API, models it in PostgreSQL with dbt and presents it on management dashboards: target management, product, employee and regional performance, month and year comparisons and KPI monitoring, plus automated forecasts built from historical sales, seasonality and product performance, with the model for each product chosen by backtest. The whole chain, from extraction to forecast, runs on a nightly schedule.",
  },
  year: "2026",
  tech: ["Python", "PostgreSQL", "dbt", "FastAPI", "pandas", "statsmodels", "APScheduler", "Next.js", "TypeScript", "pytest", "Playwright"],
  featured: true,
  video: {
    src: "/works/sakiyomi-video.mp4",
    poster: "/works/sakiyomi-poster.jpg",
  },
};

/** Project 03: inventory and stock management on kintone, with Excel VBA. */
const kura: Work = {
  id: "kura",
  category: "system",
  title: { ja: "蔵 — 在庫・入出庫管理システム（kintone + Excel VBA）", en: "Kura — Inventory & Stock Management (kintone + Excel VBA)" },
  summary: {
    ja: "原材料・製品・事務用品の在庫を管理するシステムです。kintone の 4 アプリ（品目マスタ・仕入先マスタ・入出庫・補充依頼ワークフロー）で入出庫を記録し、日本語の在庫ポータルで現在庫、在庫アラート、入出庫履歴、棚卸と在庫調整を管理します。出庫実績・リードタイム・安全在庫から発注数を計算する補充提案と、kintone のデータから在庫残高・棚卸表・差異分析・月次レポートを作る Excel VBA を備えています。",
    en: "A stock management system for raw materials, products and office supplies. Four kintone apps (items, suppliers, stock movements and a replenishment-request workflow) record every movement, and a Japanese stock portal tracks current stock, low-stock alerts, movement history, stock counts and adjustments. Replenishment suggestions calculate order quantities from usage, lead times and safety stock, and Excel VBA turns the kintone data into stock balances, count sheets, discrepancy checks and monthly reports.",
  },
  year: "2026",
  tech: ["kintone REST API", "kintone JavaScript", "Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "Excel VBA", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/kura-video.mp4",
    poster: "/works/kura-poster.jpg",
  },
};

/** Real projects first, then placeholders to replace. Keep about two featured per category for the top page. */
export const works: Work[] = [
  hinata,
  sakiyomi,
  kura,
  ...categories.flatMap((c) => [1, 2, 3, 4].filter((n) => !(c.id === "system" && n >= 2)).map((n) => placeholderWork(c.id, n, n <= 2))),
];

export const featuredWorks = (limit = 8) => works.filter((w) => w.featured).slice(0, limit);

/* ───────────── timeline (About) ─────────────
   One entry per year, from 2017 to the present. */

export interface Year {
  year: number;
  title: T;
  summary: T;
  points: T[];
}

const placeholderYear = (year: number): Year => ({
  year,
  title: ph(`${year}年の見出し`, `Headline for ${year}`),
  summary: ph("この年の概要：取り組んだこと、学んだこと（1〜2文）", "Overview: what you worked on and learned this year (1–2 sentences)"),
  points: [ph("主な実績・経験", "Key achievement or experience"), ph("主な実績・経験", "Key achievement or experience")],
});

export const START_YEAR = 2017;
export const timeline: Year[] = Array.from({ length: 2026 - START_YEAR + 1 }, (_, i) => placeholderYear(START_YEAR + i));

/* ───────────── contact ─────────────
   The Contact page offers three ways in: Email, Chatwork and LINE.
   The email address is NOT kept here (this file reaches the browser): the
   server reads it from the CONTACT_TO_EMAIL environment variable and sends
   form messages there through Resend. See README › Contact. */

export const contact = {
  /** Your Chatwork ID (Chatwork › Settings › Chatwork ID). The button opens https://www.chatwork.com/<id>. Empty = not offered yet. */
  chatworkId: "ryuka811124",
  /** Your LINE link: an official account's https://lin.ee/… link, or a https://line.me/ti/p/… friend link. Empty = not offered yet. */
  lineUrl: "https://line.me/ti/p/mHPCm64QeF",
  /** Optional LINE QR code image in /public, e.g. "/contact/line-qr.png" (from LINE › Add friends › QR code). Shown for computer visitors. */
  lineQr: "",
};
