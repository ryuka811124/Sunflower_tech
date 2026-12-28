/**
 * POST /api/contact — the Contact page's email form.
 *
 * The message is sent with Resend (https://resend.com) to CONTACT_TO_EMAIL.
 * Both the destination address and the API key live only in server
 * environment variables, so neither ever reaches the browser.
 *
 *   RESEND_API_KEY      required — a Resend API key
 *   CONTACT_TO_EMAIL    required — where messages go
 *   CONTACT_FROM_EMAIL  optional — sender; defaults to Resend's test sender,
 *                       which can only deliver to the Resend account's own address
 */

const LIMITS = { name: 100, email: 254, company: 200, message: 5000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = keyof typeof LIMITS;
type Fail = "invalid" | "rate" | "unavailable" | "failed";

/* A light, best-effort limit per address: 5 messages in 10 minutes. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (times.length >= MAX_PER_WINDOW) {
    recent.set(ip, times);
    return true;
  }
  times.push(now);
  recent.set(ip, times);
  if (recent.size > 5000) for (const [k, v] of recent) if (!v.some((t) => now - t < WINDOW_MS)) recent.delete(k);
  return false;
}

const fail = (error: Fail, status: number, fields?: Field[]) => Response.json({ ok: false, error, fields }, { status });

/** Only accept posts from this site's own pages. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("invalid", 403);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("invalid", 400);
  }
  const v = (k: string) => (typeof body[k] === "string" ? (body[k] as string).trim() : "");

  // The hidden "website" field is left empty by people; bots fill it in. Pretend success.
  if (v("website")) return Response.json({ ok: true });

  const data = { name: v("name"), email: v("email"), company: v("company"), message: v("message") };
  const bad: Field[] = [];
  if (!data.name) bad.push("name");
  if (!EMAIL_RE.test(data.email)) bad.push("email");
  if (!data.message) bad.push("message");
  for (const k of Object.keys(LIMITS) as Field[]) if (data[k].length > LIMITS[k] && !bad.includes(k)) bad.push(k);
  if (bad.length) return fail("invalid", 422, bad);

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) return fail("unavailable", 503);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
  if (limited(ip)) return fail("rate", 429);

  const lang = v("lang") === "en" ? "en" : "ja";
  const text = [
    `Name / お名前: ${data.name}`,
    `Email / メール: ${data.email}`,
    data.company ? `Company / 会社名: ${data.company}` : null,
    `Page language / ページの言語: ${lang}`,
    "",
    data.message,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  try {
    const res = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Sunflower_tech <onboarding@resend.dev>",
        to: [to],
        reply_to: data.email,
        subject: `[Sunflower_tech] ${lang === "ja" ? "お問い合わせ" : "Enquiry"} — ${data.name.replace(/[\r\n]+/g, " ")}`,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("contact: Resend answered", res.status, (await res.text()).slice(0, 300));
      return fail("failed", 502);
    }
  } catch (e) {
    console.error("contact: sending failed", e);
    return fail("failed", 502);
  }

  return Response.json({ ok: true });
}
