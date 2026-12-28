import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Fraunces, Geist, Geist_Mono, Shippori_Mincho_B1, Zen_Kaku_Gothic_New } from "next/font/google";
import { RevealObserver } from "@/components/site/RevealObserver";
import { brand, hero, isLocale, locales } from "@/content/dictionary";
import "../globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["SOFT", "WONK", "opsz"], style: ["normal", "italic"] });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
// Japanese faces are large: no preload, the browser fetches only the unicode ranges a page uses.
const shippori = Shippori_Mincho_B1({ weight: ["500", "700", "800"], variable: "--font-shippori", preload: false });
const zen = Zen_Kaku_Gothic_New({ weight: ["400", "500", "700"], variable: "--font-zen", preload: false });

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const title = `${brand.name} — ${hero.tagline[lang]}`;
  return {
    metadataBase: new URL(siteUrl),
    title,
    description: hero.lead[lang],
    alternates: {
      canonical: `/${lang}`,
      languages: { ja: "/ja", en: "/en", "x-default": "/" },
    },
    openGraph: {
      title,
      description: hero.lead[lang],
      siteName: brand.name,
      locale: lang === "ja" ? "ja_JP" : "en_US",
      alternateLocale: lang === "ja" ? ["en_US"] : ["ja_JP"],
      type: "website",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#070912",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      className={`${fraunces.variable} ${geist.variable} ${geistMono.variable} ${shippori.variable} ${zen.variable}`}
    >
      <body className="min-h-dvh">
        {children}
        <RevealObserver />
      </body>
    </html>
  );
}
