import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { SectionHead } from "@/components/site/SectionHead";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { StackGrid } from "@/components/site/StackGrid";
import { YearScroll } from "@/components/site/YearScroll";
import { aboutPage, chapters, home, isLocale, type Locale } from "@/content/dictionary";
import { profile, timeline } from "@/content/site";
import { pageMetadata } from "../meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMetadata(lang, "/about", aboutPage.title, aboutPage.lead);
}

export default async function About({ params }: PageProps<"/[lang]/about">) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;
  const other: Locale = lang === "ja" ? "en" : "ja";

  return (
    <>
      <SiteHeader lang={lang} path="/about" />
      <main className="site-page">
        <PageHero lang={lang} title={aboutPage.title} lead={aboutPage.lead} />

        {/* profile */}
        <section aria-labelledby="h-profile" className="page-section">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
            <div data-reveal>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85">01 — {aboutPage.profileKicker.en}</p>
              <h2 id="h-profile" className="font-display mt-6 text-[clamp(34px,4.4vw,56px)] font-bold leading-tight text-cream">
                {profile.name[lang]}
              </h2>
              <p className="mt-3 font-mono text-[11.5px] tracking-[0.14em] text-petal-light/80">{profile.role[lang]}</p>
            </div>
            <div>
              {profile.intro.map((p, i) => (
                <p key={i} className="mb-5 text-[15.5px] leading-[2] text-cream/80 md:text-[16.5px]" data-reveal style={{ ["--d" as string]: i + 1 }}>
                  {p[lang]}
                </p>
              ))}
              <dl className="mt-10 grid border-l border-t border-petal/15 sm:grid-cols-3" data-reveal style={{ ["--d" as string]: 3 }}>
                {profile.facts.map((f) => (
                  <div key={f.label.en} className="border-b border-r border-petal/15 bg-[#0b0919] p-5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/75">{f.label[lang]}</dt>
                    <dd className="mt-2 text-[15px] text-cream">{f.value[lang]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* how I work: the four steps of the intro */}
        <section aria-labelledby="h-approach" className="page-section">
          <SectionHead lang={lang} no="02" kicker={aboutPage.approachKicker} title={aboutPage.approachTitle} id="h-approach" />
          <ol className="mt-14 grid border-l border-t border-petal/15 md:grid-cols-2 lg:grid-cols-4">
            {chapters.map((c, i) => (
              <li key={c.id} className="flex flex-col border-b border-r border-petal/15 bg-[#0b0919] p-6 md:p-7" data-reveal style={{ ["--d" as string]: i }}>
                <p className="flex items-baseline justify-between font-mono text-[10.5px] uppercase tracking-[0.2em]">
                  <span className="text-petal-light">{c.index}</span>
                  <span className="text-cream/55">
                    {c.label.ja} / {c.label.en}
                  </span>
                </p>
                <h3 className="font-display mt-6 whitespace-pre-line text-[22px] font-bold leading-snug text-cream">{c.title[lang]}</h3>
                <p lang={other} className={`mt-2 text-[13px] text-petal-light/65 ${other === "en" ? "font-display-en italic" : "font-display-ja"}`}>
                  {c.title[other].replace("\n", " ")}
                </p>
                <p className="mt-5 text-[14px] leading-[1.9] text-cream/70">{c.body[lang]}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* tech stack (the top page links here) */}
        <section id="stack" aria-labelledby="h-stack" className="page-section">
          <SectionHead lang={lang} no="03" kicker={aboutPage.stackKicker} title={aboutPage.stackTitle} lead={home.stack.lead} id="h-stack" />
          <div className="mt-14">
            <StackGrid lang={lang} detailed />
          </div>
        </section>

        {/* the journey, year by year */}
        <section id="journey" aria-labelledby="h-journey" className="page-section">
          <SectionHead lang={lang} no="04" kicker={aboutPage.timelineKicker} title={aboutPage.timelineTitle} lead={aboutPage.timelineLead} id="h-journey" />
          <div className="mt-16 md:mt-24">
            <YearScroll
              nowLabel={aboutPage.now[lang]}
              items={timeline.map((y) => ({ year: y.year, title: y.title[lang], summary: y.summary[lang], points: y.points.map((p) => p[lang]) }))}
            />
          </div>
        </section>

        <section className="page-section page-next" data-reveal>
          <Link href={`/${lang}/services`} className="next-link">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85">Next — Services We Offer</span>
            <span className="gold-ink font-display text-[clamp(40px,7vw,96px)] font-extrabold leading-none">{home.works.kicker[lang]} →</span>
          </Link>
        </section>
      </main>
      <SiteFooter lang={lang} path="/about" />
    </>
  );
}
