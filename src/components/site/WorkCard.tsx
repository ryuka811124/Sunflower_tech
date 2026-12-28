import { categories, type Work } from "@/content/site";
import { worksPage, type Locale } from "@/content/dictionary";
import { WorkCover } from "./WorkCover";

export function WorkCard({ work, lang, index = 0 }: { work: Work; lang: Locale; index?: number }) {
  const cat = categories.find((c) => c.id === work.category)!;
  const n = Number(work.id.split("-").pop()) || index + 1;
  return (
    <article className="work-card group" data-linked={work.url ? "" : undefined} data-reveal style={{ ["--d" as string]: index % 4 }}>
      <div className={work.video ? "work-cover work-cover--video" : "work-cover"}>
        {work.video ? (
          <video
            controls
            playsInline
            preload="none"
            poster={work.video.poster}
            aria-label={`${work.title[lang]} — ${worksPage.video[lang]}`}
            className="h-full w-full object-contain"
          >
            <source src={work.video.src} type="video/mp4" />
          </video>
        ) : work.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={work.image} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <WorkCover category={work.category} n={n} />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 font-mono text-[10.5px] uppercase tracking-[0.18em]">
          <span className="text-petal-light">{cat.label[lang]}</span>
          <span className="text-cream/45">{work.year}</span>
        </div>
        <h3 className="font-display mt-3 text-[20px] font-bold leading-snug text-cream sm:text-[22px]">{work.title[lang]}</h3>
        <p className="mt-3 text-[13.5px] leading-[1.85] text-cream/65">{work.summary[lang]}</p>
        {work.tech.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {work.tech.map((t) => (
              <li key={t} className="rounded-full border border-petal/25 px-2.5 py-1 font-mono text-[10px] tracking-wide text-cream/70">
                {t}
              </li>
            ))}
          </ul>
        )}
        {work.url && (
          <a
            href={work.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto inline-flex items-center gap-2 self-start pt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-petal-light after:absolute after:inset-0 after:content-['']"
          >
            {worksPage.visit[lang]} <span aria-hidden>↗</span>
          </a>
        )}
      </div>
    </article>
  );
}
