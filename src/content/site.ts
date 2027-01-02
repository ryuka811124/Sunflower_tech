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
    ja: "予約制のお店（サロン・スタジオ・教室など）のための、顧客・予約・会計の統合管理システムです。顧客・予約・請求・入金をひとつのデータでつなぎ、予約カレンダーは同じスタッフや同じ顧客の二重予約を防いで空き時間を提案します。完了した予約からは請求書を自動で作成し、入金・未収金・経費を管理して、月別の売上・利益・サービス別売上をレポートで確認できます。日本語（標準）と英語に対応しています。",
    en: "An integrated customer, reservation and finance system for appointment-based businesses such as salons, studios and lessons. Customers, bookings, invoices and payments share one connected record: the booking calendar refuses double bookings for the same staff member or customer and suggests free times, completed bookings draft their invoices automatically, and payments, receivables, expenses and monthly reports of revenue, profit and sales by service are managed in one place. Japanese by default, with English available.",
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
    ja: "売上データを REST API から取り込み、PostgreSQL と dbt で集計して日本語の経営ダッシュボードに表示する売上分析システムです。目標管理、商品・担当者・地域別の分析、前月・前年比較、KPI 監視を備え、過去の売上・季節性・商品ごとの実績から将来の売上を自動で予測します（予測モデルは商品ごとにバックテストで選択）。データの取り込みから予測までは、毎晩スケジュールで自動実行されます。",
    en: "A sales analytics system that pulls sales data from a REST API, models it in PostgreSQL with dbt and presents it on Japanese-language management dashboards: target management, product, employee and regional performance, month and year comparisons and KPI monitoring, plus automated forecasts built from historical sales, seasonality and product performance, with the model for each product chosen by backtest. The whole chain, from extraction to forecast, runs on a nightly schedule.",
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

/** Project 04: attendance and working-hours management under Japanese labour law. */
const kizami: Work = {
  id: "kizami",
  category: "system",
  title: { ja: "刻 — 勤怠・労働時間管理システム", en: "Kizami — Attendance & Working-Hours Management" },
  summary: {
    ja: "従業員の勤怠と労働時間を管理するシステムです。PC とスマートフォンのブラウザから出退勤を打刻し、残業・有給休暇・打刻修正を申請すると、上長と人事による承認ワークフローで処理されます。労働基準法（32・34・36・37・39 条）に沿って法定内・法定外残業、深夜・休日労働、36協定の上限、有給休暇の付与と年 5 日の取得義務を計算し、打刻漏れ・休憩不足・未承認の残業・普段と異なる勤務などの例外を毎晩自動で検知します。月次集計と月次締めのあとは給与ソフト取込用の CSV（Shift_JIS / UTF-8）を出力し、すべての変更はハッシュチェーンつきの追記専用監査ログに残ります。",
    en: "An attendance and working-hours system for employees. Staff clock in and out from a PC or a phone browser and request overtime, paid leave and punch corrections, which go through an approval workflow with their manager and HR. Following Japan's Labour Standards Act (Articles 32, 34, 36, 37 and 39), it calculates statutory and non-statutory overtime, night and holiday work, Article 36 agreement limits, paid-leave grants and the 5-day leave obligation, and a nightly job flags exceptions such as missing punches, short breaks, unapproved overtime and unusual hours. Months are summarised and closed, then exported as a payroll CSV (Shift_JIS or UTF-8), and every change is kept in an append-only audit log with a hash chain.",
  },
  year: "2026",
  tech: ["C#", ".NET 10", "ASP.NET Core", "PostgreSQL", "Npgsql", "Dapper", "Next.js", "React", "TypeScript", "Tailwind CSS", "xUnit", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/kizami-video.mp4",
    poster: "/works/kizami-poster.jpg",
  },
};

/** Project 05: purchasing and procurement with rule-based approval routes. */
const toriyose: Work = {
  id: "toriyose",
  category: "system",
  title: { ja: "取寄 — 購買・調達管理システム", en: "Toriyose — Purchasing & Procurement Management" },
  summary: {
    ja: "購買申請から発注・納品・支払いまでを管理する購買・調達システムです。承認ルートは金額・部署・購買区分、予算超過や新規取引先の有無によって自動で変わり（部門長 → 情報システム部 → 購買部 → 経理部 → 役員）、ルールは kintone アプリで業務担当者が管理します。同じ承認エンジンがポータルと kintone のカスタマイズ JS の両方で動き、不在時の代理承認や本人申請の扱いにも対応します。承認済みの申請は仕入先ごとに 1 枚の注文書（PDF・Excel）にまとめ、分納を含む納品と検収、注文・検収・請求の 3 点照合、部署 × 区分の予算管理、購買履歴の分析と仕入先評価を備えています。通知・請求照合・納期遅れチェックなどの自動化は、kintone の Webhook とスケジュール実行の Node.js フローで行います。",
    en: "A purchasing and procurement system that takes a purchase from request to order, delivery and payment. The approval route changes automatically with the amount, department and category, and when a request goes over budget or uses a new supplier (department head → IT → purchasing → accounting → executive). Business users keep the rules in a kintone app, and the same approval engine runs in the portal and in kintone's customize JavaScript, with deputies for absent approvers and safeguards against self-approval. Approved requests are grouped into one purchase order per supplier (PDF and Excel), with delivery tracking including partial deliveries, inspection, a three-way match of order, receipt and invoice, department × category budget monitoring, purchase history analysis and supplier scorecards. Notifications, invoice matching and overdue checks run as Node.js flows started by kintone webhooks and a scheduler.",
  },
  year: "2026",
  tech: ["kintone REST API", "kintone JavaScript", "kintone process management", "Node.js", "Next.js", "React", "TypeScript", "Tailwind CSS", "ExcelJS", "PDFKit", "SQLite", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/toriyose-video.mp4",
    poster: "/works/toriyose-poster.jpg",
  },
};

/** Project 06: project and task management with real-time collaboration. */
const dandori: Work = {
  id: "dandori",
  category: "system",
  title: { ja: "段取り — プロジェクト・タスク管理システム", en: "Dandori — Project & Task Management" },
  summary: {
    ja: "複数のプロジェクトとタスクを、チーム全員がリアルタイムで共同編集できるプロジェクト管理システムです。プロジェクトはテンプレートから登録でき、選んだメンバーの職種に合わせてタスクを割り当て、営業日で日程を組みます。カンバンボードとガントチャートで進捗を管理し、タスクの依存関係（循環は拒否）とクリティカルパスを表示します。ガントのバーを動かすと、後続タスクが土日・祝日・年末年始を除いた営業日でずれます。週ごとの稼働率から人員の過不足を見つけて担当を振り替え、出来高管理（EVM: PV・EV・AC・CPI・SPI・完了時見込み）でコストを分析します。期限が近いタスクは BullMQ のジョブで担当者に通知します。変更は WebSocket（Socket.IO と Redis アダプター）で 2 台の API サーバーをまたいで全員の画面に即座に反映し、同時編集はバージョン番号による楽観ロックで、別の項目なら統合、同じ項目なら競合として扱います。",
    en: "A project and task management system that the whole team edits together in real time. Projects are registered from templates: tasks are assigned by the chosen members' roles and scheduled in working days. Progress is managed on a Kanban board and a Gantt chart with task dependencies (loops are refused) and the critical path; dragging a Gantt bar pushes the successors later in working days, skipping weekends, Japanese holidays and the year-end closure. Weekly load per person shows who is over- or under-booked so work can be reassigned, and earned value management (PV, EV, AC, CPI, SPI and the forecast at completion) analyses cost. Tasks close to their due date send the assignee a reminder through BullMQ jobs. Changes reach every screen at once over WebSockets (Socket.IO with the Redis adapter), across two API servers, and simultaneous edits use optimistic locking with a version number: edits to different fields are merged, edits to the same field are reported as a conflict.",
  },
  year: "2026",
  tech: ["Next.js", "React", "TypeScript", "NestJS", "PostgreSQL", "Socket.IO", "Redis", "BullMQ", "Auth.js", "Apache ECharts", "Tailwind CSS", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/dandori-video.mp4",
    poster: "/works/dandori-poster.jpg",
  },
};

const sonae: Work = {
  id: "sonae",
  category: "system",
  title: { ja: "備え — 備品・資産管理システム", en: "Sonae — Equipment & Asset Management" },
  summary: {
    ja: "会社の備品と固定資産を、登録から廃棄まで一か所で管理するシステムです。資産ごとに QR コード付きのラベルを発行し、社員がスマートフォンのカメラで読み取ると、その資産の詳細を開いて修理・不具合をその場で報告できます。依頼は保守担当の画面と通知に届き、受付・対応中・完了の進み具合が報告した人のスマートフォンにも反映されます。社員への貸出と返却、設置場所の移動、保守履歴、点検予定と点検結果（不合格の項目からは修理依頼を自動作成）を記録します。減価償却は定額法・200% 定率法（保証率による改定償却率への切り替え）・一括償却・少額資産に対応し、月割り・円未満切り捨て・備忘価額 1 円で計算して、固定資産台帳を Excel に出力します。廃棄は承認とデータ消去証明を経て、売却損益まで記録します。権限は資産管理担当・保守担当・一般社員の 3 つで、REST API も備えています。",
    en: "A system that manages a company's equipment and fixed assets in one place, from registration to disposal. Every asset gets a label with a QR code: staff scan it with a phone camera to open the asset's details and report a fault on the spot. The request reaches the maintenance team's screen and notifications, and its progress (accepted, in progress, done) shows up on the reporter's phone. The system records loans to employees and returns, moves between locations, maintenance history, and inspection schedules and results (a failed check item opens a repair request automatically). Depreciation follows Japanese rules: straight-line, 200% declining balance with the switch to the revised rate at the guarantee amount, three-year lump-sum and small assets, calculated by month, rounded down to the yen and leaving a memorandum value of 1 yen; the fixed asset register exports to Excel. Disposal goes through approval and a data-erasure certificate and records the gain or loss on sale. There are three roles (asset manager, maintenance, staff) and a REST API.",
  },
  year: "2026",
  tech: ["Python", "Django", "HTMX", "PostgreSQL", "Django REST Framework", "qrcode", "jsQR", "OpenPyXL", "Playwright"],
  featured: true,
  video: {
    src: "/works/sonae-video.mp4",
    poster: "/works/sonae-poster.jpg",
  },
};

/** Project 08: customer inquiry and complaint management on Salesforce Service Cloud. */
const madoguchi: Work = {
  id: "madoguchi",
  category: "system",
  title: { ja: "窓口 — 問い合わせ・苦情管理システム", en: "Madoguchi — Customer Inquiry & Complaint Management" },
  summary: {
    ja: "家電メーカーのサポートセンター向けに、問い合わせと苦情を受付から解決まで管理するシステムです。Salesforce Service Cloud のメタデータ（Apex・Lightning Web Components・フロー・レポートとダッシュボード）として作り、同じメタデータを読み込んで動くローカルの検証環境で動作を確認しています。お客様はサポートサイトから問い合わせ、入力中に関係するナレッジ記事が表示されます。外部システムからは OAuth 認証の REST API で登録できます。Apex の分類器（文字の 2-gram とナイーブベイズ、キーワードのルール）が分類・感情・緊急度を判定し、フローが Omni-Channel で対応可能な担当者のうち、スキルを持ち担当件数がいちばん少ない人に割り当てます。確信度が低いものは振り分け待ちに回り、担当者が確定した分類で再学習します。対応履歴、優先度ごとの SLA（初回応答・解決）のカウントダウン、期限超過時の上長・お客様相談室への自動エスカレーション、完了時の満足度アンケート、担当者と責任者のダッシュボードを備えます。Claude API による分類も任意で使えます。",
    en: "A system for an appliance maker's support centre that manages inquiries and complaints from the first message to resolution. It is built as Salesforce Service Cloud metadata (Apex, Lightning Web Components, flows, reports and dashboards) and checked on a local test environment that loads the same metadata. Customers write in from a support site that suggests matching knowledge articles as they type; partner systems use a REST API with OAuth. An Apex classifier (character bigrams with naive Bayes, plus keyword rules) sets the category, sentiment and urgency, and a flow assigns the case through Omni-Channel to the available agent who has the skill and the lightest workload. Low-confidence cases wait in a triage queue, and the categories agents confirm retrain the model. It keeps the full response history, counts down the first-response and resolution targets for each priority, escalates overdue cases to the owner's manager and then the customer relations desk, sends a satisfaction survey when a case is closed, and has dashboards for agents and supervisors. Classification with the Claude API is optional.",
  },
  year: "2026",
  tech: ["Salesforce (SFDX)", "Apex", "Lightning Web Components", "Flow", "SLDS", "Reports & Dashboards", "Node.js", "TypeScript", "SQLite", "Jest", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/madoguchi-video.mp4",
    poster: "/works/madoguchi-poster.jpg",
  },
};

/** Project 09: quality control and defect management (SPC, CAPA, machine learning). */
const mikiwame: Work = {
  id: "mikiwame",
  category: "system",
  title: { ja: "見極め — 品質管理・不良管理システム", en: "Mikiwame — Quality Control & Defect Management" },
  summary: {
    ja: "ボルト・ナットの工場向けに、検査の記録から是正処置までを管理する品質管理システムです。検査登録では、ロットごとの製造条件・管理特性ごとの測定値・見つかった不良をまとめて記録し、規格外の値はその場で赤く表示します。不良のメモは文章の分類モデル（文字 n-gram とロジスティック回帰）が不良区分の候補を出します。SPC では Phase I の手順で管理限界を自動で求め（限界外の群を除いて収束するまで計算し直し）、X̄-R 管理図の新しい群ごとに Nelson ルールで判定します。直近の平均値の回帰から上昇・下降の傾向を検出し、管理限界に達するまでの群数を予測するので、限界を超える前に異常をとらえられます。工程能力（Cp・Cpk と信頼区間・Pp・Ppk・規格外の推定）、Laney p′ 管理図による週ごとの不良率、パレート分析、アラームから起票できる是正処置（なぜなぜ分析と、Fisher の正確検定などによる効果確認）、週次不良率の予測、勾配ブースティング（Poisson 損失）で不良率を高める製造条件を示す要因分析と条件を変えた予測を備えます。測定器は API キーで測定値を送信でき、アラームは開いているすべての画面にリアルタイムで通知されます。",
    en: "A quality control system for a bolt and nut factory that covers everything from the inspection record to the corrective action. Inspection registration records a lot's production conditions, the measurements for each characteristic and the defects found, and out-of-spec values turn red as they are typed. A text classifier (character n-grams with logistic regression) suggests the defect type from the inspector's memo. For SPC, control limits are computed automatically with a Phase I procedure (out-of-control subgroups are removed and the limits recomputed until stable), and every new subgroup on the X-bar/R charts is checked against the Nelson rules. A regression on the latest subgroup means detects a rising or falling trend and predicts how many subgroups remain before a control limit is reached, so a problem is caught before the limit is crossed. It also has process capability (Cp and Cpk with confidence intervals, Pp, Ppk, expected out-of-spec rate), weekly defect rates on a Laney p′ chart, Pareto analysis, corrective actions opened straight from an alarm (with five whys and effect verification by Fisher's exact test and other tests), a weekly defect-rate forecast, and a factor analysis with gradient boosting (Poisson loss) that shows which production conditions go with more defects, with what-if predictions. Measuring devices send results with an API key, and alarms reach every open screen in real time.",
  },
  year: "2026",
  tech: ["Python", "FastAPI", "SQLAlchemy", "PostgreSQL", "pandas", "NumPy", "SciPy", "scikit-learn", "React", "TypeScript", "Vite", "Plotly.js", "pytest", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/mikiwame-video.mp4",
    poster: "/works/mikiwame-poster.jpg",
  },
};

const hagukumi: Work = {
  id: "hagukumi",
  category: "system",
  title: { ja: "育み — 研修・資格管理システム", en: "Hagukumi — Employee Training & Qualification Management" },
  summary: {
    ja: "化学メーカー向けに、研修の申請から受講・修了、資格の有効期限までを管理するシステムです。職種ごとに必要な資格（必須・優先度）とスキルの目標レベルを決めると、スキルマトリクスが全員の不足を自動で洗い出します。不足は必須かどうか・優先度・期限の近さで重み付けし、重み付きの貪欲な集合被覆で、期限までに終わる日程・費用・研修時間を考えた推奨研修の組み合わせを計算します。異動シミュレーションでは、別の職種に移った場合の要件と研修計画をその場で確認できます。研修の申請は、上長の承認に加えて、費用が基準額以上・部署予算の超過・前提資格の不足のときは人事の承認へ自動で回り、承認されるとカレンダーの招待（.ics）付きのメールが届きます。毎日の期限アラートは本人と上長にまとめて通知し、同じしきい値の通知は一度だけ送ります。受講結果を確定すると、資格と新しい有効期限・スキルレベル・修了証・通知まで一度に反映されます。過去の更新記録から、通知を何日前に出せば失効を減らせるか、同じ日に期限が集中する部署、まとめて開講すべき講座を提案します（統計とルールによる計算で、機械学習は使っていません）。費用分析（部署別の予算と実績・月別の推移・CSV）、修了状況のレポート、版を残す文書ライブラリ、自動フローの実行記録を備えます。",
    en: "A system for a chemical manufacturer that manages training from the application through attendance and completion, along with qualification expiry dates. Each job role lists its required qualifications (mandatory, priority) and target skill levels, and the skill matrix finds everyone's gaps automatically. Gaps are weighted by whether they are mandatory, their priority and how close the expiry date is, and a weighted greedy set cover picks the recommended courses, taking into account sessions that finish before the deadline, cost and training time. A transfer simulation shows the requirements and training plan for a different job role straight away. Applications always go to the manager, and also to HR when the cost is at or above a set amount, the department budget would be exceeded or a prerequisite is missing; approval sends a mail with a calendar invitation (.ics). A daily expiry check sends each person and each manager one digest, and each threshold is notified only once. Confirming the results of a session updates qualifications and their new expiry dates, skill levels, certificates and notices in one step. From past renewals it suggests how early the first reminder should go out to reduce lapses, flags departments where many expiry dates fall on the same day, and proposes courses to run as a bundle (statistics and rules, no machine learning). It also has cost analysis (budget against actual by department, monthly trend, CSV), completion reports, a document library that keeps every version, and a run log for each automated flow.",
  },
  year: "2026",
  tech: ["TypeScript", "SvelteKit", "Svelte 5", "Node.js", "PostgreSQL", "Drizzle ORM", "Apache ECharts", "Nodemailer", "Mailpit", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/hagukumi-video.mp4",
    poster: "/works/hagukumi-poster.jpg",
  },
};

const fumibako: Work = {
  id: "fumibako",
  category: "system",
  title: { ja: "文箱 — 文書・契約管理システム", en: "Fumibako — Document & Contract Management" },
  summary: {
    ja: "商社向けに、契約書と社内文書をまとめて管理するシステムです。契約書の Word または PDF を取り込むと、本文から相手方・契約期間・金額・自動更新・更新拒絶の通知期限を読み取り、根拠の文と一緒に表示します。文書種別はキーワードから提案し、相手先は取引先マスタと照合します。文書は 0.1・0.2 と下書きの版を重ね、承認されると 1.0 として発行されます。チェックアウト中はほかの人が上書きできず、各版にはその時点のプロパティのスナップショットが残り、2 つの版を文単位で比較できます。承認ルートは文書から自動で決まり、上長に加えて、契約書や機密文書は法務、1,000 万円以上は役員の決裁へ回ります。アクセス権はライブラリから継承するか文書ごとに設定し、機密文書は自動で個別の権限になります。全文検索（Meilisearch）は、タイトル・部署・取引先・文書種別・本文をひとつの検索窓で探し、「相手:」「部署:」「満了<日付」などの指定、絞り込みの件数、一致箇所の強調表示に対応します。権限による絞り込みは検索エンジンの中で行うため、読めない文書は件数にも出ません。毎朝の期限アラートは満了前と更新拒絶の期限前に担当者へまとめて通知し、同じしきい値の通知は一度だけ送ります。監査ログは追記のみでハッシュの連鎖を持ち、改ざんを検証できます。監査レポート（アクセス拒否・機密文書の閲覧・CSV 出力）、保存期間とリーガルホールド、自動フローの実行記録も備えます。",
    en: "A system for a trading company that keeps contracts and internal documents in one place. Importing a contract as a Word or PDF file reads the partner, contract period, amount, automatic renewal and notice period out of its text, and shows each value with the sentence it came from. The document type is suggested from keywords and the partner is matched against the partner list. Documents build up draft versions 0.1, 0.2 and so on, and approval publishes them as 1.0. While a document is checked out nobody else can save over it, every version keeps a snapshot of the document's properties at that moment, and any two versions can be compared sentence by sentence. The approval route is worked out from the document: the manager, legal for contracts and confidential documents, and an executive from ¥10 million. Permissions are inherited from the library or set per document, and confidential documents get their own automatically. Full-text search (Meilisearch) covers title, department, partner, document type and content in one box, with prefixes such as 相手:, 部署: and 満了<date, facet counts and highlighted matches. Permission trimming happens inside the search engine, so documents a person cannot open never appear, not even in the counts. A daily expiry check sends each owner one digest before contracts end and before the last day to refuse renewal, and each threshold is sent only once. The audit log is append-only and hash-chained, so tampering can be detected. It also has an audit report (refused access, confidential views, CSV export), retention periods with legal hold, and a run log for each automated flow.",
  },
  year: "2026",
  tech: ["TypeScript", "React", "Fastify", "Node.js", "PostgreSQL", "Kysely", "Meilisearch", "pdf.js", "Recharts", "Nodemailer", "Mailpit", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/fumibako-video.mp4",
    poster: "/works/fumibako-poster.jpg",
  },
};

const nagomi: Work = {
  id: "nagomi",
  category: "system",
  title: { ja: "和み — ビルの省エネ最適化システム", en: "Nagomi — Smart Building Energy Optimization" },
  summary: {
    ja: "商業ビルの電力を設備ごとに見守り、快適な室温を守りながら空調の電力を減らすシステムです。45 台の計器と 24 区画の空調の値を Apache Flink がストリーム処理で 1 分値と 30 分値に集計し、InfluxDB に保存します。監視センターでは、ビルを階ごとの立体図で表示し、部屋を室温・空調の電力・在室率で色分けします。使用量は、階と時間のヒートマップ、用途別・階別のグラフ、設備ごとの順位で分析できます。電気の基本料金を決める 30 分デマンドは、いまの 30 分の着地の見込みを目標値や契約電力と並べて表示します。異常検知は設備ごとの「いつもの範囲」と毎分比べ、15 分続けて外れると、過剰消費・時間外稼働・計測の停止として知らせます。需要予測は天気予報と過去の計測値から 48 時間先までを示し、単純な予想との誤差の比較も表示します。中心となる運転計画では、部屋の熱の動きを数式にし、Google OR-Tools で、快適な室温の範囲とピーク電力の上限を守りながら料金が低くなる空調の運転を、区画ごとに 30 分単位で決めます。結果はビルのシミュレーターで確かめ、従来のタイマー運転と比べたうえで承認すると、翌日の空調がその計画で動きます。省エネ試算では、LED 化や設定温度の変更などを 1 年分シミュレーションし、料金・CO2 の変化と、快適さが損なわれないかを並べて示します。",
    en: "A system that watches a commercial building's electricity down to each piece of equipment, and cuts what the air conditioning uses while rooms stay comfortable. Apache Flink turns the readings of 45 meters and 24 air-conditioned rooms into 1-minute and 30-minute values as a stream and stores them in InfluxDB. The control center draws the building floor by floor, with rooms coloured by temperature, air-conditioning power or occupancy. Usage can be studied as a heatmap of floors over the day, by use and floor, and as a ranking of all equipment. The half-hour demand that sets the basic electricity charge is shown with where the current period is heading, next to the target and the contract. Anomaly detection compares every meter with its own usual range each minute, and after 15 minutes outside it reports excess use, running out of hours or a silent meter. The demand forecast covers the next 48 hours from the weather forecast and past readings, with its error shown beside that of a simple guess. At the centre is the schedule: the way heat moves in each room is written as equations, and Google OR-Tools decides the air conditioning per room and half-hour, keeping the comfort range and a peak limit at a low cost. The result is checked in a building simulator and compared with the conventional timer; once approved, the next day runs on it. The savings simulation runs measures such as LED lighting or other setpoints over a whole year, and shows the change in cost and CO2 together with what it does to comfort.",
  },
  year: "2026",
  tech: ["Java", "Spring Boot", "Apache Flink", "InfluxDB", "Google OR-Tools", "Angular", "TypeScript", "Apache ECharts", "H2", "Maven", "JUnit", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/nagomi-video.mp4",
    poster: "/works/nagomi-poster.jpg",
  },
};

const kazami: Work = {
  id: "kazami",
  category: "system",
  title: { ja: "風見 — IoT 環境センサーの監視システム", en: "Kazami — IoT Environmental Sensor Network" },
  summary: {
    ja: "離れた拠点の温度・湿度・CO₂・気圧を集め、通信が切れても測定値を失わない監視システムです。機器とサーバーは Rust で書き、20 台の機器が 10 秒ごとに測った値を、MQTT ブローカーの EMQX を通して TimescaleDB に保存します。画面では、日本地図と拠点の配置図で状態を確かめ、範囲の名前がついたゲージ、1 時間から 1 か月までのグラフ、ヒートマップ、最大 6 台の比較で値を読み取れます。中心となるのは、機器の手元に測定値を残す仕組みです。測定値はまずフラッシュメモリー用の記録領域に書き、サーバーがデータベースに保存したと答えるまで消しません。回線が戻ると最新の値から届き、たまっていた分が古い順に続きます。書き込みの途中で電源が落ちても壊れないことは、約 7 万通りの瞬間で電源を切るテストで確かめています。後から届いた値も同じルールで測定順に判定するので、途絶中に起きた異常も、実際に始まった時刻で分かります。アラートは上限・下限のほか、急な変化、いつもとの違い、値の固着、応答なし、通信の途絶に対応し、メールで知らせます。電波、電池の減り方と交換までの日数、手元に保存できる残りも一覧で確認できます。センサーは実物ではなく、レジスターの動きまで再現したシミュレーションを使っています。",
    en: "A monitoring system that collects temperature, humidity, CO₂ and air pressure from distant sites and keeps every reading when the network fails. Nodes and server are written in Rust: 20 nodes measure every 10 seconds, and the values travel through the MQTT broker EMQX into TimescaleDB. The web app shows each site on a map of Japan and on a plan of its own, with gauges that name their ranges, charts from an hour to a month, a heatmap, and up to six nodes side by side. At the centre is the buffer on each node. A reading is first written to a log made for flash memory, and is let go only when the server says it is in the database. When the line returns, the newest value arrives first and the backlog follows in order. A test that cuts the power at about 70,000 different moments checks that no failure in the middle of a write breaks the log. Late readings go through the same rules in the order they were measured, so a fault during an outage is still found, with the time it really began. Alerts cover limits, sudden changes, values unusual for the hour, stuck values, sensors that do not answer and lost connections, and go out by mail. Signal, battery trend with the days left, and the space left in each buffer are listed per node. The sensors are not physical ones: they are simulated down to their registers.",
  },
  year: "2026",
  tech: ["Rust", "MQTT", "EMQX", "TimescaleDB", "PostgreSQL", "Grafana", "Tokio", "axum", "embedded-hal", "Vue", "TypeScript", "D3", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/kazami-video.mp4",
    poster: "/works/kazami-poster.jpg",
  },
};

const shirube: Work = {
  id: "shirube",
  category: "system",
  title: { ja: "標 — 災害対応・避難調整システム", en: "Shirube — Disaster Response & Evacuation Coordination" },
  summary: {
    ja: "災害対策本部と、消防・警察・避難所・道路・消防団が同じ地図を見ながら動くためのシステムです。立体の地図に、洪水と地震のハザードマップ、避難所の収容状況、通行止め、被害、出動中の隊を重ねて表示し、誰かの操作はすべての画面にすぐ届きます。中心となるのは避難経路の計算です。約 3,200 区間の道路網を、浸水の深さ・揺れ・急傾斜・通行止めをもとに評価し、最短の道がふさがったときは、重なりの少ない代わりの経路を最大 3 つ示します。通行止めは記録に残さずに試すこともでき、経路がどう変わるか、車で行けなくなる人が何人いるかをその場で確かめられます。避難する人を空きのある避難所へ割り当て、場所が足りなければその人数も示します。出動は、いま通れる道路での到着時間から選びます。避難情報は、地図で囲んだ区域の住民・65 歳以上・建物の数を確かめてから発令します。現場用の Android アプリでは、圏外でも被害を報告でき、報告は端末に残って、つながると自動で送られます。地図は GDAL で作り、PostGIS と GeoServer から配信しています。地形・街・災害の想定は、計算で作ったデータです。Android アプリはコンピューター上のテストで確認しており、実機では動かしていません。",
    en: "A system that lets a disaster headquarters, the fire and police departments, shelters, the road office and volunteers work from one map. Flood and earthquake hazards, shelters with their occupancy, closed roads, damage and crews on the way are layered on a tilted 3D map, and every change reaches all screens at once. At the centre is the search for evacuation routes. A network of about 3,200 road sections is weighed by flood depth, shaking, steep slopes and closures, and when the usual way is blocked, up to three alternatives with little overlap are offered. Roads can also be closed on trial, without any record, to see how routes change and how many people could no longer be reached by car. People who must leave are assigned to shelters with free places, and if the places are not enough, the missing number is shown. Crews are chosen by travel time on the roads that are open now. Before an evacuation order is issued, the residents, people over 65 and buildings inside the drawn area are counted. The Android app for the field takes damage reports without a network: they stay on the phone and are sent when the connection returns. The maps are prepared with GDAL and served from PostGIS through GeoServer. Terrain, city and hazards are computed data. The Android app has been tested on a computer, not on a physical phone.",
  },
  year: "2026",
  tech: ["Kotlin", "Ktor", "PostgreSQL", "PostGIS", "GeoServer", "GDAL", "MapLibre GL JS", "React", "TypeScript", "Android", "Jetpack Compose", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/shirube-video.mp4",
    poster: "/works/shirube-poster.jpg",
  },
};

const mihari: Work = {
  id: "mihari",
  category: "system",
  title: { ja: "見張り — 脅威検知・インシデント分析システム", en: "Mihari — Threat Detection & Incident Analysis" },
  summary: {
    ja: "会社のサーバー・PC・ネットワーク・アプリの記録を集め、攻撃の疑いがある動きを見つけて、調査が終わるまでを支えるシステムです。1 つの記録だけでは分からない攻撃も、複数の記録をつなぐと見えてきます。たとえば、ログインの失敗が続いたあと、同じ利用者がふだんと違う国や端末からログインに成功すると、すぐにインシデントとして知らせます。続いて管理者権限の取得、設定ファイルの変更、大量の送信があれば、6 種類の記録を 1 本の時系列にまとめ、分類と重要度を更新します。検知ルールは Sigma 形式で 22 件。ログインは、本人の過去の国・端末・時間帯・移動の速さと比べて判断します。パスワード忘れや出張だけでは、インシデントにしません。画面では、流れてくる記録、アクセス元の地図、ログインの分析、攻撃の流れを確認でき、担当者・状況・対応の記録を残して、PDF の調査報告書を作成できます。記録の収集は Fluent Bit、ファイルの変更などの監視は Wazuh、保存と検索は OpenSearch が受け持ち、すべて Docker で動きます。会社・利用者・記録は架空のもので、攻撃は記録の上だけで再現しています。",
    en: "A system that collects the logs of a company's servers, PCs, network and applications, finds signs of an attack and supports the team until the investigation is finished. An attack that looks harmless in every single log becomes visible when the logs are connected. When failed logins are followed by a successful one from a country or device this person has never used, an incident is raised at once. If administrator rights, a changed configuration file and a large upload follow, six kinds of logs are joined on one timeline, and the classification and severity are updated. There are 22 detection rules in the Sigma format. Each login is compared with the person's own past: country, device, hour and speed of travel. A forgotten password or a business trip alone does not raise an incident. The screen shows events as they arrive, a map of where access comes from, an analysis of logins and the course of each attack. The team records who is in charge, the status and what was done, and can create an investigation report as a PDF. Fluent Bit collects the logs, Wazuh watches for changed files and other signs, OpenSearch stores and searches, and everything runs in Docker. The company, its people and the logs are invented, and attacks are replayed only as log entries.",
  },
  year: "2026",
  tech: ["Fluent Bit", "Wazuh", "OpenSearch", "OpenSearch Dashboards", "Python", "Sigma", "FastAPI", "SolidJS", "TypeScript", "D3", "Docker", "pytest", "Playwright"],
  featured: true,
  video: {
    src: "/works/mihari-video.mp4",
    poster: "/works/mihari-poster.jpg",
  },
};

const irodori: Work = {
  id: "irodori",
  category: "system",
  title: { ja: "彩り — デジタルサイネージ配信システム", en: "Irodori — Digital Signage & Content Distribution" },
  summary: {
    ja: "社内・工場・商業施設・広場などに置かれた多くの画面に、いつ、どこで、何を映すかを 1 か所で決めて届ける配信システムです。画像と動画を登録し、タイムラインに並べてプレイリストを作り、画面をいくつかの領域に分けたレイアウトに配置して、週間カレンダーへドラッグするだけで予定が決まります。グループへ配信すると、各画面は足りないファイルだけを受け取り、内容を確かめてから一度に切り替わります。全画面の接続状況と、いま映っている内容は、モニター画面でいつでも確認できます。地震などの緊急放送は、どの番組よりも優先して表示します。いちばんの特長は、通信が切れても、サーバーが止まっても、画面が保存済みの番組を予定どおりに流し続けることです。つながり直すと、足りない分だけを自動で取りに行きます。途中で電源が落ちても、古い番組か新しい番組のどちらかが必ず完全に残る仕組みで、300 台分の画面を模擬して動作を確かめました。管理画面は Svelte で作り、ブラウザー・スマートフォンと Tauri のデスクトップアプリで使えます。サーバーと表示側は Rust、変換は FFmpeg、保存は SQLite と MinIO です。会社と映像は、このために用意した架空のものです。",
    en: "A distribution system for many screens in offices, factories, shopping centres and public places: one studio decides what each of them shows, where and when. Images and videos are added, arranged on a timeline as a playlist, placed in a layout that divides the screen into areas, and dragged onto a weekly calendar. When a change is published to a group, each display fetches only the files it is missing, checks them, and switches in one step. The monitor page shows the connection of every display and what is on it at that moment. Emergency announcements appear in front of everything else. Its main strength: when the network is cut or the server stops, the screens go on playing their stored programme on schedule. Once reconnected, they fetch what they missed by themselves. Even if the power fails in the middle of an update, either the old or the new programme is always complete. This was tested with 300 simulated displays. The studio is written in Svelte and runs in a browser, on a phone and as a Tauri desktop app; server and displays are written in Rust, FFmpeg converts the media, and SQLite and MinIO store the data. The company and its media are invented and were made for this project.",
  },
  year: "2027",
  tech: ["Svelte", "TypeScript", "Tauri", "Rust", "axum", "SQLite", "WebSocket", "MinIO", "FFmpeg", "Docker", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/irodori-video.mp4",
    poster: "/works/irodori-poster.jpg",
  },
};

const musubi: Work = {
  id: "musubi",
  category: "system",
  title: { ja: "結び — API 連携・自動化プラットフォーム", en: "Musubi — API Integration & Automation Platform" },
  summary: {
    ja: "通販サイト・顧客管理・在庫・通知など、別々に動いている社内システムを 1 か所でつなぎ、データの受け渡しを自動にするシステムです。OpenAPI の文書から API を登録し、画面の上で手順をつなげてフローを組み立てます。届いた値を項目へ引っぱるだけで変換を決められ、実際に送られる形をその場で確かめられます。条件での分岐、リストのくり返し、決まった間隔での同期にも対応し、試し実行では読み取りだけを本当に行います。中心となるのは、受け取ったデータをだまって失わない仕組みです。データと「送る予定」を 1 つのトランザクションで保存してから受付を返し、RabbitMQ と Temporal で最後まで運びます。同じ注文が何度届いても処理は 1 回だけ。相手が止まっていれば間隔をのばしながら再試行し、それでも届かないものは一覧に残して、人が確かめてから失敗した手順だけを送り直せます。200 件の注文の途中で本体を 3 回強制終了し、RabbitMQ と Temporal も再起動する試験では、消失も二重登録も 0 件でした。接続図では、どのシステムとの通信が止まっているかがひと目で分かります。認証情報は暗号化して保存し、画面には二度と表示しません。",
    en: "A platform that connects a company's separate systems, such as its shop, customer database, warehouse and notices, and moves data between them automatically. APIs are registered from their OpenAPI documents, and flows are built by connecting steps on a canvas. A value is converted by pulling it into a field, and what will really be sent is visible at once. Flows can branch, repeat a step for each item of a list and run on a schedule; a trial run really reads, but writes nothing. At the centre is the promise that accepted data is never lost quietly. An event and the plan to send it are stored in one transaction before the sender hears that it was accepted, and RabbitMQ and Temporal carry it to the end. The same order is processed once, however often it arrives. When a system is down, calls are repeated with growing pauses; whatever still fails stays in a list, where a person can send it again, and only the step that failed is repeated. In a test with 200 orders, the platform was killed three times and RabbitMQ and Temporal were restarted: no order was lost and none was delivered twice. A live map shows which connection is in trouble. Credentials are stored encrypted and never shown again.",
  },
  year: "2027",
  tech: ["Elixir", "Phoenix", "Phoenix LiveView", "RabbitMQ", "Temporal", "CockroachDB", "OpenAPI", "gRPC", "Docker", "ExUnit", "Playwright"],
  featured: true,
  video: {
    src: "/works/musubi-video.mp4",
    poster: "/works/musubi-poster.jpg",
  },
};

const hirameki: Work = {
  id: "hirameki",
  category: "system",
  title: { ja: "閃き — 共同編集ホワイトボード", en: "Hirameki — Collaborative Whiteboard" },
  summary: {
    ja: "離れた場所にいるチームが、1 枚の広いボードに同時に書きながら考えをまとめるためのシステムです。ふせん・図形・つなぎ線・手書き・マインドマップ・カード・表・画像を、広さの決まっていないボードの好きな場所に置けます。図形のふちから線を引けば次の図形がそのままでき、図形を動かすと線の道すじも自動で決まり直します。マインドマップは Tab と Enter だけで広げられます。中心となるのは、だれの変更も消さない同時編集です。CRDT（Yjs）を使い、同じふせんに 3 人が同時に書いても、どの文字も残ります。接続が切れても書き続けることができ、つながると自動で 1 つに合わさります。同時の変更で枝が輪になるような場合も、どの画面でも同じ形に直ります。10 人で 400 回変更しながら接続を切る試験や、書いている途中でサーバーを強制終了する試験でも、全員のボードが最後に一致しました。「保存ずみ」と表示するのは、データベースへの保存を確かめたあとだけです。コメントと返信、リアクション、タイマー、フレームごとの発表、PNG・PDF への書き出しにも対応し、編集・コメント・閲覧の権限を 1 人ずつ決められます。",
    en: "A shared space where a team in different places thinks together on one large board. Sticky notes, shapes, connectors, drawings, mind maps, cards, tables and pictures go anywhere on a board without edges. Pulling a line out of a shape creates the next one, and lines find a new way when shapes are moved. A mind map grows with the Tab and Enter keys alone. At the centre is editing at the same time without overwriting anybody. The board is a CRDT (Yjs): when three people write in one note at once, every letter stays. Work goes on without a connection and is merged by itself afterwards. If changes made at the same moment would turn branches into a circle, every screen repairs them in the same way. In tests with ten people, 400 changes and broken connections, and with a server killed while people were writing, all boards were equal at the end. The board says “saved” only after the database has confirmed it. Comments with replies, reactions, a timer, presenting frame by frame, and export to PNG and PDF are included, and each person can be allowed to edit, to comment or only to view.",
  },
  year: "2027",
  tech: ["SvelteKit", "TypeScript", "Yjs", "Hocuspocus", "Konva.js", "PostgreSQL", "Cloudflare R2 (Miniflare)", "Auth.js", "Docker", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/hirameki-video.mp4",
    poster: "/works/hirameki-poster.jpg",
  },
};

const nagare: Work = {
  id: "nagare",
  category: "system",
  title: { ja: "流れ — 動画配信プラットフォーム", en: "Nagare — Video Streaming & Broadcasting Platform" },
  summary: {
    ja: "研修や説明会、イベントの記録、広報の動画を、自分たちの組織の中で配信するためのシステムです。アップロードした動画は FFmpeg が 5 つの画質に変換し、小さい画質から順に公開するので、変換の途中でも見始められます。中心となるのは、回線に合わせて画質が自動で変わる再生です。次の 4 秒をどの画質で読むかを、測った速さと先読みの残りから自分で作ったルールで決めています。1.5 Mbps まで本当に遅くした回線でも、映像を止めずに画質を下げ、回線が戻れば 1080p に上げ直します。再生バーは読み込んだ画質ほど高くなり、いまの判断がそのまま見えます。字幕を付ければ、話した言葉で検索して、その秒から再生できます。ライブ配信は 3 つの画質で届き、終わるとそのまま録画としてライブラリに入ります。見られる人は全員・グループ・自分だけから選べ、動画のファイルには短い期限の署名が必要です。視聴の記録と、サーバーの状態を 1 秒ごとに映すダッシュボードもあります。保存先は S3 互換の versitygw、配信は CloudFront と同じ形式の署名を確かめる nginx で、手元のコンピューター上で動かしています（AWS 上では動かしていません）。",
    en: "An organisation's own place to publish training films, talks, records of events and trailers. FFmpeg converts each upload into five qualities and publishes the smallest first, so a film can be watched while the larger ones are still being made. At the centre is playback that follows the connection. Rules written for this project decide the quality of every four seconds from the measured speed and the seconds in reserve. On a line that is really slowed down to 1.5 Mbit/s, the quality goes down without stopping the picture, and returns to 1080p when the line recovers. The time bar is as high as the quality of each loaded part, so every decision can be seen. With captions, spoken words can be searched, and a hit opens the film at that second. Live broadcasts arrive in three qualities and become recordings by themselves. Films are open to everybody, to groups or only to their owner, and the files need signatures that expire soon. Viewing statistics and a dashboard that measures the server every second are included. The storage is the S3-compatible versitygw and the delivery is nginx checking signatures in CloudFront's format, all on a local computer; it has not been run on AWS.",
  },
  year: "2027",
  tech: ["Java", "Spring Boot", "FFmpeg", "HLS", "Vue.js", "TypeScript", "MongoDB", "S3 API (versitygw)", "CloudFront signed cookies (nginx)", "MediaMTX", "Docker", "JUnit", "Vitest", "Playwright"],
  featured: true,
  video: {
    src: "/works/nagare-video.mp4",
    poster: "/works/nagare-poster.jpg",
  },
};

/** Real projects first, then placeholders to replace. Keep about two featured per category for the top page. */
export const works: Work[] = [
  hinata,
  sakiyomi,
  kura,
  kizami,
  toriyose,
  dandori,
  sonae,
  madoguchi,
  mikiwame,
  hagukumi,
  fumibako,
  nagomi,
  kazami,
  shirube,
  mihari,
  irodori,
  musubi,
  hirameki,
  nagare,
  ...categories.flatMap((c) => [1, 2, 3, 4].filter((n) => c.id !== "system").map((n) => placeholderWork(c.id, n, n <= 2))),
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
