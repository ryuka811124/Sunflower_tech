import { notFound } from "next/navigation";
import { ContactForm } from "@/components/site/ContactForm";
import { PageHero } from "@/components/site/PageHero";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { contactPage, isLocale, type Locale } from "@/content/dictionary";
import { contact } from "@/content/site";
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
  const links = contact.links.filter((l) => l.href);

  return (
    <>
      <SiteHeader lang={lang} path="/contact" />
      <main className="site-page">
        <PageHero lang={lang} title={contactPage.title} lead={contactPage.lead} />

        <section aria-label={contactPage.title[lang]} className="page-section">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
            <div className="glass-panel p-6 sm:p-10" data-reveal>
              <ContactForm lang={lang} to={contact.email} />
            </div>

            <aside className="flex flex-col gap-12">
              <div data-reveal style={{ ["--d" as string]: 1 }}>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-petal/85">{contactPage.processKicker.en}</p>
                <ol className="mt-6 flex flex-col">
                  {contactPage.process.map((s, i) => (
                    <li key={i} className="process-step">
                      <span className="font-display-en text-[28px] font-bold italic leading-none text-petal">{i + 1}</span>
                      <div>
                        <p className="font-display text-[18px] font-bold text-cream">{s.title[lang]}</p>
                        <p className="mt-1 text-[13.5px] leading-relaxed text-cream/60">{s.body[lang]}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <dl className="grid gap-6 border-t border-petal/15 pt-8" data-reveal style={{ ["--d" as string]: 2 }}>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/75">{contactPage.replyLabel[lang]}</dt>
                  <dd className="mt-2 text-[15px] text-cream">{contact.response[lang]}</dd>
                </div>
                {contact.email && (
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/75">{contactPage.emailLabel[lang]}</dt>
                    <dd className="mt-2 text-[15px]">
                      <a href={`mailto:${contact.email}`} className="text-petal-light underline decoration-petal/40 underline-offset-4 hover:decoration-petal">
                        {contact.email}
                      </a>
                    </dd>
                  </div>
                )}
                {links.length > 0 && (
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/75">{contactPage.elsewhere[lang]}</dt>
                    <dd className="mt-3 flex flex-wrap gap-2">
                      {links.map((l) => (
                        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="chip">
                          {l.label} <span aria-hidden>↗</span>
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter lang={lang} path="/contact" />
    </>
  );
}
