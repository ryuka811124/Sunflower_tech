import { notFound } from "next/navigation";
import { ContactChannels } from "@/components/site/ContactChannels";
import { PageHero } from "@/components/site/PageHero";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { contactPage, isLocale, type Locale } from "@/content/dictionary";
import { pageMetadata } from "../meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return pageMetadata(lang, "/contact", contactPage.title, contactPage.lead);
}

export default async function Contact({ params }: PageProps<"/[lang]/contact">) {
  const { lang: raw } = await params;
  if (!isLocale(raw)) notFound();
  const lang: Locale = raw;

  return (
    <>
      <SiteHeader lang={lang} path="/contact" />
      <main className="site-page">
        <PageHero lang={lang} title={contactPage.title} lead={contactPage.lead} />

        {/* Three ways in: Email, Chatwork, LINE. Each opens its own window. */}
        <section aria-label={contactPage.choose[lang]} className="page-section channel-section">
          <ContactChannels lang={lang} />
        </section>
      </main>
      <SiteFooter lang={lang} path="/contact" />
    </>
  );
}
