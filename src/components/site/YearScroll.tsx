"use client";

import { useEffect, useRef, useState } from "react";

export interface YearItem {
  year: number;
  title: string;
  summary: string;
  points: string[];
}

/** One digit of the year: a strip of 0–9 that rolls to the right figure. */
function Digit({ d, i }: { d: string; i: number }) {
  const n = Number(d);
  return (
    <span className="odo-col">
      <span className="odo-ghost">{d}</span>
      <span className="odo-strip" style={{ transform: `translate3d(0, ${-n * 10}%, 0)`, transitionDelay: `${i * 70}ms` }}>
        {Array.from({ length: 10 }, (_, k) => (
          <span key={k} className="odo-digit gold-ink">
            {k}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * The About page's journey: as the visitor scrolls, the large year beside the
 * entries rolls to the year in the middle of the screen, and its headline and
 * the progress along the years follow. Each entry is ordinary content, so the
 * page reads the same without JavaScript.
 */
export function YearScroll({ items, nowLabel }: { items: YearItem[]; nowLabel: string }) {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const entries = Array.from(list.querySelectorAll<HTMLElement>("[data-year-entry]"));
    // the entry crossing the middle band of the screen is the current year
    const io = new IntersectionObserver(
      (obs) => {
        for (const o of obs) if (o.isIntersecting) setActive(Number((o.target as HTMLElement).dataset.yearEntry));
      },
      { rootMargin: "-46% 0px -46% 0px" },
    );
    entries.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  const cur = items[active];
  const last = items.length - 1;
  const progress = last > 0 ? active / last : 1;

  return (
    <div className="relative grid gap-x-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* the year, held in view */}
      <div className="year-aside">
        <div className="year-sticky">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/80" aria-hidden>
            {active === last ? nowLabel : `${String(active + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`}
          </p>
          <p className="year-odo font-display-en" aria-hidden>
            {String(cur.year)
              .split("")
              .map((d, i) => (
                <Digit key={i} d={d} i={i} />
              ))}
          </p>
          <p key={cur.year} className="year-caption font-display" aria-hidden>
            {cur.title}
          </p>
          <div className="year-progress" aria-hidden>
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>
          <nav aria-label="Years" className="year-rail">
            {items.map((y, i) => (
              <a key={y.year} href={`#y-${y.year}`} aria-current={i === active ? "step" : undefined} data-on={i <= active || undefined}>
                {y.year}
              </a>
            ))}
          </nav>
        </div>
      </div>

      {/* the years */}
      <ol ref={listRef} className="relative">
        {items.map((y, i) => (
          <li
            key={y.year}
            id={`y-${y.year}`}
            data-year-entry={i}
            data-active={i === active || undefined}
            className="year-entry"
          >
            <p className="year-label font-display-en">
              {y.year}
              {i === last && <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.2em] text-petal/80">— {nowLabel}</span>}
            </p>
            <h3 className="font-display mt-2 text-[24px] font-bold leading-snug text-cream md:text-[30px]">{y.title}</h3>
            <p className="mt-4 max-w-xl text-[14.5px] leading-[1.95] text-cream/75 md:text-[15.5px]">{y.summary}</p>
            {y.points.length > 0 && (
              <ul className="mt-6 flex flex-col gap-3">
                {y.points.map((p, k) => (
                  <li key={k} className="flex gap-3 text-[14px] leading-relaxed text-cream/80">
                    <span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0 rotate-45 bg-petal" />
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
