import Link from "next/link";
import { notFound } from "next/navigation";
import { SunriseIntro } from "@/components/intro/SunriseIntro";
import { SectionHead } from "@/components/site/SectionHead";
import { SeedSpiral } from "@/components/site/SeedSpiral";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { StackGrid } from "@/components/site/StackGrid";
import { WorkCard } from "@/components/site/WorkCard";
import { home, isLocale, type Locale } from "@/content/dictionary";
import { categories, featuredWorks, works } from "@/content/site";

/* Without JavaScript the scroll story cannot play: show the first view on its own. */
const NO_JS_CSS = `
#top{height:auto!important}
#top [data-stage]{position:relative!important;height:100svh!important;background:linear-gradient(180deg,#140838 0%,#5a1250 55%,#e2533a 100%)!important}
#top [data-panel],#top [data-opening],#top [data-bloom],#top [data-skip],#top canvas{display:none!important}
[data-loader]{display:none!important}
#top [data-fv-layer]{pointer-events:auto!important}
#top .js-anim{opacity:1!important;transform:none!important}
`;

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;
  const featured = featuredWorks(8);

  return (
    <>
      <noscript>
        <style>{NO_JS_CSS}</style>
      </noscript>
      <SiteHeader lang={lang} path="" home />
      <main>
        <SunriseIntro lang={lang} />

        {/* 01 — the tech stack, leading on to the About page */}
        <section id="stack" data-after-intro aria-labelledby="h-stack" className="home-section">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <SectionHead lang={lang} no="01" kicker={home.stack.kicker} title={home.stack.title} id="h-stack" />
            <div className="lg:pb-3" data-reveal style={{ ["--d" as string]: 3 }}>
              <p className="max-w-md text-[15px] leading-[1.95] text-cream/70">{home.stack.lead[lang]}</p>
              <Link href={`/${lang}/about#stack`} className="btn-line mt-8">
                {home.stack.link[lang]} <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
          <div className="mt-14 md:mt-20">
            <StackGrid lang={lang} />
          </div>
        </section>

        {/* 02 — representative works, with the way to all of them */}
        <section id="works" data-after-intro aria-labelledby="h-works" className="home-section">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <SectionHead lang={lang} no="02" kicker={home.works.kicker} title={home.works.title} id="h-works" />
            <div className="lg:pb-3" data-reveal style={{ ["--d" as string]: 3 }}>
              <p className="max-w-md text-[15px] leading-[1.95] text-cream/70">{home.works.lead[lang]}</p>
              <ul className="mt-7 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link href={`/${lang}/services#cat-${c.id}`} className="chip">
                      {c.label[lang]}
                      <span className="font-mono text-[10px] text-petal/80">{works.filter((w) => w.category === c.id).length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="mt-14 grid gap-5 sm:grid-cols-2 md:mt-20 lg:grid-cols-4">
            {featured.map((w, i) => (
              <li key={w.id} className="flex">
                <WorkCard work={w} lang={lang} index={i} />
              </li>
            ))}
          </ul>
          <div className="mt-14 flex justify-center" data-reveal>
            <Link href={`/${lang}/services`} className="btn-gold btn-lg">
              {home.works.more[lang]} <span aria-hidden>→</span>
            </Link>
          </div>
        </section>

        {/* 03 — contact */}
        <section id="contact" data-after-intro aria-labelledby="h-contact" className="home-section home-cta relative overflow-hidden">
          <SeedSpiral className="cta-seeds pointer-events-none absolute left-1/2 top-1/2 w-[min(1100px,140vw)] -translate-x-1/2 -translate-y-1/2 text-petal" />
          <div className="relative flex flex-col items-center text-center">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85" data-reveal>
              03 — {home.contact.kicker.en}
            </p>
            <h2 id="h-contact" className="gold-title font-display mt-6 whitespace-pre-line text-[clamp(44px,7.4vw,104px)] leading-[1.04]" data-reveal style={{ ["--d" as string]: 1 }}>
              <span className="gold-ink">{home.contact.title[lang]}</span>
            </h2>
            <p className="mt-8 max-w-lg text-[15px] leading-[1.95] text-cream/75" data-reveal style={{ ["--d" as string]: 2 }}>
              {home.contact.lead[lang]}
            </p>
            <Link href={`/${lang}/contact`} className="btn-gold btn-lg mt-10" data-reveal style={{ ["--d" as string]: 3 }}>
              {home.contact.button[lang]} <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} path="" afterIntro />
    </>
  );
}
