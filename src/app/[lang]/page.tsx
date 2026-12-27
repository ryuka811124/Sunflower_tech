import { SunriseIntro } from "@/components/intro/SunriseIntro";
import { Mark } from "@/components/Mark";
import { brand, isLocale, sections, ui, type Locale } from "@/content/dictionary";
import { notFound } from "next/navigation";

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
  const other: Locale = lang === "ja" ? "en" : "ja";

  return (
    <>
      <noscript>
        <style>{NO_JS_CSS}</style>
      </noscript>
      <main>
        <SunriseIntro lang={lang} />

        {sections.map((s, i) => (
          <section key={s.id} id={s.id} data-after-intro className="border-t border-ink/10 bg-cream px-5 py-24 md:px-[6vw] md:py-32">
            <div className="grid gap-6 md:grid-cols-[1fr_2fr] md:gap-12">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ink-soft">
                {String(i + 1).padStart(2, "0")} — {s.title.en}
              </p>
              <div>
                <h2 className="font-display text-[40px] font-bold leading-tight tracking-[-0.02em] md:text-[64px]">
                  {s.title[lang]}
                </h2>
                <p lang={other} className={`mt-1 text-[16px] text-ink-soft ${other === "en" ? "font-display-en italic" : "font-display-ja"}`}>
                  {s.title[other]}
                </p>
                <p className="mt-8 inline-flex items-center gap-3 rounded-full border border-dashed border-ink/25 px-4 py-2 font-mono text-[11px] tracking-[0.12em] text-ink-soft">
                  <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-petal" />
                  {ui.inPreparation[lang]}
                </p>
              </div>
            </div>
          </section>
        ))}
      </main>

      <footer data-after-intro className="flex flex-col gap-4 bg-ink px-5 py-10 text-cream/70 md:flex-row md:items-center md:justify-between md:px-[6vw]">
        <p className="flex items-center gap-2.5 text-cream">
          <Mark className="h-5 w-5 text-petal" />
          <span className="font-display-en text-[16px] font-semibold tracking-[-0.02em]">
            Sunflower<span className="text-petal">_</span>tech
          </span>
        </p>
        <p className="font-mono text-[11px] tracking-[0.12em]">
          © {new Date().getFullYear()} {brand.name}
        </p>
      </footer>
    </>
  );
}
