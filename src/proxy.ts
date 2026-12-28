import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, locales, type Locale } from "@/content/dictionary";

const COOKIE = "NEXT_LOCALE";

/** Pick ja or en from the cookie first, then the browser's Accept-Language. */
function preferredLocale(request: NextRequest): Locale {
  const fromCookie = request.cookies.get(COOKIE)?.value;
  if (fromCookie && isLocale(fromCookie)) return fromCookie;

  const header = request.headers.get("accept-language") ?? "";
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .filter((x) => x.lang)
    .sort((a, b) => b.q - a.q);

  for (const { lang } of ranked) if (isLocale(lang)) return lang;
  // Visitors whose browser asks for neither language get the global (English) site.
  return header ? "en" : defaultLocale;
}

/** The Works page is now "Services We Offer" at /services; old links still arrive. */
const MOVED = /^(\/(?:ja|en))?\/works(?=\/|$)/;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (MOVED.test(pathname)) {
    const url = request.nextUrl.clone();
    const lang = pathname.match(MOVED)![1] ?? `/${preferredLocale(request)}`;
    url.pathname = pathname.replace(MOVED, `${lang}/services`);
    return NextResponse.redirect(url, 308);
  }

  const current = locales.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));

  // The language switch stores an explicit choice in the cookie (client side);
  // the proxy only reads it, so prefetches of the other language change nothing.
  if (current) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, API routes and files with an extension (icons, images, robots.txt…).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
