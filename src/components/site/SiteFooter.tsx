import Link from "next/link";
import { Mark } from "@/components/Mark";
import { brand, navItems, ui, type Locale } from "@/content/dictionary";
import { LangSwitch } from "./LangSwitch";

export function SiteFooter({ lang, path, afterIntro = false }: { lang: Locale; path: string; afterIntro?: boolean }) {
  return (
    <footer data-after-intro={afterIntro || undefined} className="site-footer relative overflow-hidden px-5 pb-10 pt-20 md:px-[6vw]">
      <div className="grid gap-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <Link href={`/${lang}`} className="inline-flex items-center gap-3" aria-label={`${brand.name} — ${ui.home[lang]}`}>
            <Mark className="h-8 w-8 text-petal" />
            <span className="font-display-en text-[26px] font-semibold tracking-[-0.02em] text-cream">
              Sunflower<span className="text-petal">_</span>tech
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-cream/55">{brand.disciplines[lang]}</p>
        </div>
        <nav aria-label={ui.menu[lang]} className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 md:grid-cols-2">
          {[{ href: "", label: ui.home }, ...navItems].map((n) => (
            <Link key={n.href} href={`/${lang}${n.href}`} className="group flex flex-col">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/70">{n.label.en}</span>
              <span className="text-[15px] text-cream/85 transition-colors group-hover:text-petal-light">{n.label[lang]}</span>
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-16 flex flex-col gap-4 border-t border-petal/15 pt-6 font-mono text-[11px] tracking-[0.12em] text-cream/50 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {brand.name}
        </p>
        <div className="flex items-center gap-5">
          <LangSwitch lang={lang} path={path} className="transition-colors hover:text-petal-light" />
          <a href="#" className="transition-colors hover:text-petal-light">
            {ui.backToTop[lang]} ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
