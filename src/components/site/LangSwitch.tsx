"use client";

import Link from "next/link";
import { ui, type Locale } from "@/content/dictionary";

/** Links to the same page in the other language and remembers the choice. */
export function LangSwitch({ lang, path, className = "" }: { lang: Locale; path: string; className?: string }) {
  const other: Locale = lang === "ja" ? "en" : "ja";
  return (
    <Link
      href={`/${other}${path}`}
      hrefLang={other}
      lang={other}
      onClick={() => {
        document.cookie = `NEXT_LOCALE=${other}; path=/; max-age=31536000; samesite=lax`;
      }}
      className={className}
    >
      {ui.switchTo[lang]}
    </Link>
  );
}
