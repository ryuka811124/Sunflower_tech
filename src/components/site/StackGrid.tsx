import { stack } from "@/content/site";
import type { Locale } from "@/content/dictionary";

/** The tech stack, one card per group. */
export function StackGrid({ lang, detailed = false }: { lang: Locale; detailed?: boolean }) {
  return (
    <ul className={`grid border-l border-t border-petal/15 sm:grid-cols-2 ${detailed ? "lg:grid-cols-3" : "lg:grid-cols-5"}`}>
      {stack.map((g, i) => (
        <li key={g.id} className="stack-cell relative flex flex-col border-b border-r border-petal/15 bg-[#0b0919] p-6" data-reveal style={{ ["--d" as string]: i }}>
          <p className="font-mono text-[10.5px] tracking-[0.2em] text-petal/80">{String(i + 1).padStart(2, "0")}</p>
          <h3 className="font-display mt-3 text-[19px] font-bold text-cream">{g.label[lang]}</h3>
          {detailed && <p className="mt-2 text-[13px] leading-relaxed text-cream/55">{g.note[lang]}</p>}
          <ul className="mt-5 flex flex-col gap-2">
            {g.items.map((t, k) => (
              <li key={k} className="flex items-center gap-2.5 text-[14px] text-cream/85">
                <span aria-hidden className="h-1 w-1 rotate-45 bg-petal" />
                {t}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
