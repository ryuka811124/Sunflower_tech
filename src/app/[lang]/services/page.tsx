import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { WorkCard } from "@/components/site/WorkCard";
import { home, isLocale, worksPage, type Locale } from "@/content/dictionary";
import { categories, works } from "@/content/site";
import { pageMetadata } from "../meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMetadata(lang, "/services", worksPage.title, worksPage.lead);
}

export default async function Services({ params }: PageProps<"/[lang]/services">) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;
  const other: Locale = lang === "ja" ? "en" : "ja";
  const groups = categories.map((c) => ({ ...c, items: works.filter((w) => w.category === c.id) })).filter((g) => g.items.length);

  return (
    <>
      <SiteHeader lang={lang} path="/services" />
      <main className="site-page">
        <PageHero lang={lang} title={worksPage.title} lead={worksPage.lead}>
          <p className="relative mt-10 font-mono text-[11px] uppercase tracking-[0.2em] text-cream/55" data-reveal style={{ ["--d" as string]: 4 }}>
            <span className="gold-ink font-display-en text-[40px] font-bold not-italic tracking-normal">{works.length}</span>
            <span className="ml-2">{worksPage.count[lang]}</span>
          </p>
        </PageHero>

        {/* jump to a category */}
        <nav aria-label={worksPage.jump[lang]} className="cat-nav">
          <ul className="flex gap-2 overflow-x-auto px-5 py-3 md:px-[6vw]">
            {groups.map((g) => (
              <li key={g.id} className="shrink-0">
                <a href={`#cat-${g.id}`} className="chip">
                  {g.label[lang]}
                  <span className="font-mono text-[10px] text-petal/80">{g.items.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {groups.map((g, gi) => (
          <section key={g.id} id={`cat-${g.id}`} aria-labelledby={`h-cat-${g.id}`} className="page-section cat-section">
            <div className="flex flex-col gap-4 border-b border-petal/15 pb-8 md:flex-row md:items-end md:justify-between">
              <div data-reveal>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85">
                  {String(gi + 1).padStart(2, "0")} — {g.label.en}
                </p>
                <h2 id={`h-cat-${g.id}`} className="gold-title font-display mt-4 text-[clamp(36px,5vw,64px)] leading-tight">
                  <span className="gold-ink">{g.label[lang]}</span>
                </h2>
                <p lang={other} className={`mt-1 text-[14px] text-petal-light/65 ${other === "en" ? "font-display-en italic" : "font-display-ja"}`}>
                  {g.label[other]}
                </p>
              </div>
              <p className="max-w-sm text-[14px] leading-[1.9] text-cream/65 md:text-right" data-reveal style={{ ["--d" as string]: 1 }}>
                {g.description[lang]}
                <span className="mt-1 block font-mono text-[11px] tracking-[0.14em] text-petal/80">
                  {g.items.length} {worksPage.count[lang]}
                </span>
              </p>
            </div>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {g.items.map((w, i) => (
                <li key={w.id} className="flex">
                  <WorkCard work={w} lang={lang} index={i} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="page-section page-next" data-reveal>
          <Link href={`/${lang}/contact`} className="next-link">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85">Next — Contact</span>
            <span className="gold-ink font-display text-[clamp(40px,7vw,96px)] font-extrabold leading-none">{home.contact.kicker[lang]} →</span>
          </Link>
        </section>
      </main>
      <SiteFooter lang={lang} path="/services" />
    </>
  );
}
