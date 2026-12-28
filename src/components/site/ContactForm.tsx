"use client";

import { useState } from "react";
import { contactPage, type Locale } from "@/content/dictionary";

type Errors = Partial<Record<"name" | "email" | "message", string>>;

/**
 * The contact form. It has no server of its own: on sending, it opens the
 * visitor's email app with the message written out, addressed to `to`.
 * Until an address is configured it says so and does not pretend to send.
 */
export function ContactForm({ lang, to }: { lang: Locale; to: string }) {
  const t = contactPage.form;
  const [errors, setErrors] = useState<Errors>({});
  const [opened, setOpened] = useState(false);
  const ready = to.includes("@");

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (!v("name")) next.name = t.errors.name[lang];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) next.email = t.errors.email[lang];
    if (!v("message")) next.message = t.errors.message[lang];
    setErrors(next);
    if (Object.keys(next).length) {
      const first = e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`);
      first?.focus();
      return;
    }
    if (!ready) return;
    const head = [
      `${t.name[lang]}: ${v("name")}`,
      `${t.email[lang]}: ${v("email")}`,
      v("company") ? `${t.company[lang]}: ${v("company")}` : null,
      `${t.type[lang]}: ${v("type")}`,
      v("timing") ? `${t.timing[lang]}: ${v("timing")}` : null,
    ].filter((l): l is string => l !== null);
    const body = [...head, "", v("message")].join("\n");
    const subject = `${t.subject[lang]} — ${v("name")}`;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  const label = (text: string, required: boolean) => (
    <span className="flex items-center gap-2 text-[13px] text-cream/85">
      {text}
      <span className={`font-mono text-[9.5px] uppercase tracking-[0.16em] ${required ? "text-petal" : "text-cream/40"}`}>
        {required ? t.required[lang] : t.optional[lang]}
      </span>
    </span>
  );
  const err = (k: keyof Errors) =>
    errors[k] ? (
      <span id={`err-${k}`} role="alert" className="text-[12.5px] text-[#ff9b7a]">
        {errors[k]}
      </span>
    ) : null;

  return (
    <form noValidate onSubmit={onSubmit} className="contact-form grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="grid gap-2">
          {label(t.name[lang], true)}
          <input name="name" autoComplete="name" required aria-invalid={!!errors.name} aria-describedby={errors.name ? "err-name" : undefined} />
          {err("name")}
        </label>
        <label className="grid gap-2">
          {label(t.email[lang], true)}
          <input name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby={errors.email ? "err-email" : undefined} />
          {err("email")}
        </label>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="grid gap-2">
          {label(t.company[lang], false)}
          <input name="company" autoComplete="organization" />
        </label>
        <label className="grid gap-2">
          {label(t.timing[lang], false)}
          <input name="timing" />
        </label>
      </div>
      <fieldset className="grid gap-3">
        <legend className="mb-3">{label(t.type[lang], true)}</legend>
        <div className="flex flex-wrap gap-2">
          {t.types.map((o, i) => (
            <label key={o.en} className="choice">
              <input type="radio" name="type" value={o[lang]} defaultChecked={i === 0} className="sr-only" />
              <span>{o[lang]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grid gap-2">
        {label(t.message[lang], true)}
        <textarea
          name="message"
          rows={7}
          required
          placeholder={t.placeholderMessage[lang]}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? "err-message" : undefined}
        />
        {err("message")}
      </label>

      <div className="flex flex-col gap-4 border-t border-petal/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[12.5px] leading-relaxed text-cream/55">{ready ? t.how[lang] : t.notReady[lang]}</p>
        <button type="submit" className="btn-gold shrink-0" disabled={!ready}>
          {t.submit[lang]} <span aria-hidden>→</span>
        </button>
      </div>
      <p role="status" className="text-[13px] text-petal-light">
        {opened ? t.opened[lang] : ""}
      </p>
    </form>
  );
}
