"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Mark";
import { brand, navItems, ui, type Locale } from "@/content/dictionary";
import { LangSwitch } from "./LangSwitch";

/**
 * The site header. On the subpages it stays at the top. On the top page it
 * keeps out of the way during the intro and slides in once the visitor has
 * scrolled past it.
 */
export function SiteHeader({ lang, path, home = false }: { lang: Locale; path: string; home?: boolean }) {
  const [shown, setShown] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!home) return;
    const intro = document.getElementById("top");
    if (!intro) return;
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting), { rootMargin: "-72px 0px 0px 0px" });
    io.observe(intro);
    return () => io.disconnect();
  }, [home]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      data-state={shown ? "shown" : "hidden"}
      className={`site-header ${home ? "fixed" : "sticky"} inset-x-0 top-0 z-50`}
      inert={!shown}
    >
      <div className="flex h-16 items-center justify-between px-5 md:px-[4vw]">
        <Link href={`/${lang}`} className="flex items-center gap-2.5" aria-label={`${brand.name} — ${ui.home[lang]}`}>
          <Mark className="h-6 w-6 text-petal" />
          <span className="font-display-en text-[16px] font-semibold tracking-[-0.02em] text-cream">
            Sunflower<span className="text-petal">_</span>tech
          </span>
        </Link>

        <nav aria-label={ui.menu[lang]} className="hidden items-center gap-8 md:flex">
          {navItems.map((n) => {
            const active = path === n.href;
            return (
              <Link key={n.href} href={`/${lang}${n.href}`} aria-current={active ? "page" : undefined} className="nav-link" data-active={active || undefined}>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/80">{n.label.en}</span>
                <span className="text-[13.5px] text-cream">{n.label[lang]}</span>
              </Link>
            );
          })}
          <LangSwitch lang={lang} path={path} className="pill" />
        </nav>

        <button
          type="button"
          className="pill md:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? ui.close[lang] : ui.menu[lang]}
        </button>
      </div>

      {open && (
        <div id="site-menu" className="site-menu md:hidden">
          <nav aria-label={ui.menu[lang]} className="flex flex-col gap-1 px-5 pt-6">
            {[{ href: "", label: ui.home }, ...navItems].map((n, i) => (
              <Link
                key={n.href}
                href={`/${lang}${n.href}`}
                aria-current={path === n.href ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="flex items-baseline justify-between border-b border-petal/15 py-5"
              >
                <span className="font-display text-[30px] font-bold text-cream">{n.label[lang]}</span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-petal/80">
                  {String(i).padStart(2, "0")} — {n.label.en}
                </span>
              </Link>
            ))}
            <LangSwitch lang={lang} path={path} className="pill mt-8 self-start" />
          </nav>
        </div>
      )}
    </header>
  );
}
