"use client";

import { useEffect, useRef, useState } from "react";
import { contactPage, type Locale } from "@/content/dictionary";
import { contact } from "@/content/site";

type Channel = "email" | "chatwork" | "line";

const CHANNELS: { id: Channel; tint: string }[] = [
  { id: "email", tint: "#ffc535" },
  { id: "chatwork", tint: "#f03748" },
  { id: "line", tint: "#06c755" },
];

/* ───────────── icons ─────────────
   Full colour. LINE: the official LINE icon (green tile, white bubble; path from
   Simple Icons, CC0, after line.me/en/logo). Chatwork: Chatwork's own app icon,
   served unaltered from /public/contact/chatwork.png (from go.chatwork.com).
   Email has no brand of its own: a gold tile in the site's colours. */

const LINE_PATH =
  "M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314";

function BrandIcon({ id, className = "" }: { id: Channel; className?: string }) {
  if (id === "line")
    return (
      <span className={`brand-tile brand-tile--line ${className}`} aria-hidden>
        <svg viewBox="0 0 24 24">
          <path d={LINE_PATH} fill="#fff" />
        </svg>
      </span>
    );
  if (id === "chatwork")
    return (
      <span className={`brand-tile brand-tile--chatwork ${className}`} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/contact/chatwork.png" alt="" width={180} height={180} />
      </span>
    );
  return (
    <span className={`brand-tile brand-tile--email ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24">
        <rect x="3" y="5.5" width="18" height="13" rx="2.4" fill="#fff" />
        <path d="M3.6 7.2 12 13.2l8.4-6" fill="none" stroke="#e08a0c" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** A ring of small petals round each medallion: the sunflower, quietly. */
function PetalRing() {
  const petals = Array.from({ length: 21 }, (_, i) => (i * 360) / 21);
  return (
    <svg viewBox="-60 -60 120 120" className="channel-petals" aria-hidden>
      {petals.map((a) => (
        <ellipse key={a} cx="0" cy="-55" rx="1.6" ry="4.2" transform={`rotate(${a})`} />
      ))}
    </svg>
  );
}

/* ───────────── the email form ───────────── */

type FieldErr = Partial<Record<"name" | "email" | "company" | "message", string>>;

function EmailForm({ lang }: { lang: Locale }) {
  const t = contactPage.form;
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [errors, setErrors] = useState<FieldErr>({});
  const [problem, setProblem] = useState("");

  const messageFor = (field: keyof FieldErr) =>
    field === "message" ? t.errors.message[lang] : field === "company" ? t.errors.company[lang] : t.errors[field][lang];

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: FieldErr = {};
    if (!v("name")) next.name = t.errors.name[lang];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) next.email = t.errors.email[lang];
    if (!v("message")) next.message = t.errors.message[lang];
    else if (v("message").length > 5000) next.message = t.errors.tooLong[lang];
    setErrors(next);
    setProblem("");
    if (Object.keys(next).length) {
      form.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }

    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: v("name"), email: v("email"), company: v("company"), message: v("message"), website: v("website"), lang }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: (keyof FieldErr)[] };
      if (res.ok && out.ok) {
        setState("sent");
        form.reset();
        return;
      }
      setState("idle");
      if (out.error === "invalid" && out.fields?.length) {
        setErrors(Object.fromEntries(out.fields.map((k) => [k, k === "message" ? t.errors.tooLong[lang] : messageFor(k)])));
      } else if (out.error === "rate") setProblem(t.errors.rate[lang]);
      else if (out.error === "unavailable") setProblem(t.errors.unavailable[lang]);
      else setProblem(t.errors.failed[lang]);
    } catch {
      setState("idle");
      setProblem(t.errors.failed[lang]);
    }
  };

  if (state === "sent")
    return (
      <div className="flex flex-col items-center py-6 text-center" role="status">
        <span className="sent-mark" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 12.5 4 4 8-9" />
          </svg>
        </span>
        <p className="font-display mt-6 text-[24px] font-bold text-cream">{t.sentTitle[lang]}</p>
        <p className="mt-3 max-w-sm text-[14px] leading-[1.9] text-cream/70">{t.sent[lang]}</p>
        <button type="button" className="btn-line mt-8" onClick={() => setState("idle")}>
          {t.again[lang]}
        </button>
      </div>
    );

  const label = (text: string, required: boolean) => (
    <span className="flex items-center gap-2 text-[13px] text-cream/85">
      {text}
      <span className={`font-mono text-[9.5px] uppercase tracking-[0.16em] ${required ? "text-petal" : "text-cream/40"}`}>
        {required ? t.required[lang] : t.optional[lang]}
      </span>
    </span>
  );
  const err = (k: keyof FieldErr) =>
    errors[k] ? (
      <span id={`err-${k}`} role="alert" className="text-[12.5px] text-[#ff9b7a]">
        {errors[k]}
      </span>
    ) : null;
  const aria = (k: keyof FieldErr) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `err-${k}` : undefined });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      onInput={(e) => {
        const name = (e.target as HTMLInputElement).name as keyof FieldErr;
        if (errors[name]) setErrors(({ [name]: _gone, ...rest }) => rest);
      }}
      className="contact-form grid gap-5"
      aria-busy={state === "sending"}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2">
          {label(t.name[lang], true)}
          <input name="name" autoComplete="name" maxLength={100} required {...aria("name")} />
          {err("name")}
        </label>
        <label className="grid gap-2">
          {label(t.email[lang], true)}
          <input name="email" type="email" autoComplete="email" maxLength={254} required {...aria("email")} />
          {err("email")}
        </label>
      </div>
      <label className="grid gap-2">
        {label(t.company[lang], false)}
        <input name="company" autoComplete="organization" maxLength={200} {...aria("company")} />
        {err("company")}
      </label>
      <label className="grid gap-2">
        {label(t.message[lang], true)}
        <textarea name="message" rows={6} required maxLength={5000} placeholder={t.placeholderMessage[lang]} {...aria("message")} />
        {err("message")}
      </label>
      {/* Left empty by people; filled in by bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-col-reverse gap-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p role="alert" className="text-[13px] leading-relaxed text-[#ff9b7a]">
          {problem}
        </p>
        <button type="submit" className="btn-gold shrink-0 self-end" disabled={state === "sending"}>
          {state === "sending" ? t.sending[lang] : t.submit[lang]} <span aria-hidden>→</span>
        </button>
      </div>
    </form>
  );
}

/* ───────────── the three channels ───────────── */

export function ContactChannels({ lang }: { lang: Locale }) {
  const c = contactPage.channels;
  const [open, setOpen] = useState<Channel | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const tintOf = (id: Channel) => CHANNELS.find((ch) => ch.id === id)!.tint;
  const chatworkUrl = contact.chatworkId ? `https://www.chatwork.com/${encodeURIComponent(contact.chatworkId)}` : "";

  const ready = (id: Channel) => id === "email" || (id === "chatwork" ? !!chatworkUrl : !!contact.lineUrl);

  const notYet = (
    <div className="mt-6 flex flex-col items-start gap-6">
      <p className="text-[14px] leading-[1.9] text-cream/70">{c.notYet[lang]}</p>
      <button type="button" className="btn-gold" onClick={() => setOpen("email")}>
        {c.useEmail[lang]} <span aria-hidden>→</span>
      </button>
    </div>
  );

  return (
    <>
      <ul className="channel-row" aria-label={contactPage.choose[lang]}>
        {CHANNELS.map(({ id, tint }, i) => (
          <li key={id} data-reveal style={{ ["--d" as string]: i + 1 }}>
            <button
              type="button"
              className="channel"
              style={{ ["--tint" as string]: tint }}
              aria-haspopup="dialog"
              onClick={() => setOpen(id)}
            >
              <span className="channel-orb">
                <PetalRing />
                <span className="channel-ring" aria-hidden />
                <BrandIcon id={id} className="channel-icon" />
              </span>
              <span className="channel-name">{c[id].label[lang]}</span>
              <span className="channel-hint">{c[id].hint[lang]}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="channel-dialog"
        aria-labelledby="channel-dialog-title"
        style={open ? { ["--tint" as string]: tintOf(open) } : undefined}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && setOpen(null)}
      >
        {open && (
          <div className="channel-panel">
            <div className="flex items-start justify-between gap-6">
              <div className="flex items-center gap-4">
                <BrandIcon id={open} className="brand-tile--badge" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-petal/80">{c[open].label.en}</p>
                  <h2 id="channel-dialog-title" className="font-display mt-1 text-[22px] font-bold leading-tight text-cream sm:text-[26px]">
                    {c[open].title[lang]}
                  </h2>
                </div>
              </div>
              <button type="button" className="dialog-close" onClick={() => setOpen(null)} aria-label={contactPage.close[lang]}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            {ready(open) && <p className="mt-5 text-[14px] leading-[1.9] text-cream/70">{c[open].intro[lang]}</p>}

            {open === "email" && (
              <div className="mt-7">
                <EmailForm lang={lang} />
              </div>
            )}

            {open === "chatwork" &&
              (chatworkUrl ? (
                <div className="mt-7 flex flex-col gap-6">
                  <div className="rounded-sm border border-petal/20 bg-white/[0.03] px-5 py-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-petal/75">{c.chatwork.idLabel[lang]}</p>
                    <p className="mt-1 font-mono text-[17px] tracking-wide text-cream">{contact.chatworkId}</p>
                  </div>
                  <a href={chatworkUrl} target="_blank" rel="noopener noreferrer" className="btn-gold self-start">
                    {c.chatwork.open[lang]} <span aria-hidden>↗</span>
                  </a>
                </div>
              ) : (
                notYet
              ))}

            {open === "line" &&
              (contact.lineUrl ? (
                <div className="mt-7 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                  {contact.lineQr && (
                    <figure className="hidden shrink-0 md:block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={contact.lineQr} alt="" width={132} height={132} className="rounded-sm bg-white p-2" />
                      <figcaption className="mt-2 max-w-[132px] text-[11.5px] leading-snug text-cream/55">{c.line.qr[lang]}</figcaption>
                    </figure>
                  )}
                  <a href={contact.lineUrl} target="_blank" rel="noopener noreferrer" className="btn-gold">
                    {c.line.open[lang]} <span aria-hidden>↗</span>
                  </a>
                </div>
              ) : (
                notYet
              ))}
          </div>
        )}
      </dialog>
    </>
  );
}
