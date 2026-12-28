# Sunflower_tech

Bilingual (日本語 / English) portfolio: a landing page that opens with a scroll-driven sunrise intro, plus About, Services We Offer and Contact pages.

## Run

```bash
npm install
npm run dev        # http://localhost:3000  → redirects to /ja or /en
npm run build && npm start
```

## Site structure

| Page | What it has |
|---|---|
| `/ja`, `/en` (top) | The intro and first view, then a landing page: **01 Tech stack** (links to About › Tech stack), **02 Services We Offer** (the first 8 featured works, category links and "View more" → Services We Offer), **03 Contact** (→ Contact). A header slides in once the visitor is past the intro. |
| `/[lang]/about` | Profile, how I work (the intro's four steps), the tech stack (`#stack`), and the journey 2017 → today: as you scroll, a large year rolls to the year in the middle of the screen, with its headline and a progress line (on phones, a band under the header). |
| `/[lang]/services` | **Services We Offer**: every work, grouped by category (Web / Apps / AI / Systems), with a sticky bar to jump between categories. The old `/works` addresses redirect here. |
| `/[lang]/contact` | Three icons only: **Email**, **Chatwork** and **LINE**. Each opens its own window. Email holds a form that is sent to your inbox by the server (see *Contact* below); Chatwork and LINE open your account there. |

`/about`, `/services` and `/contact` without a language redirect like `/`.

### Your content: `src/content/site.ts`

Everything personal lives in one file, and every placeholder is in `[square brackets]`:

- `profile`: name, introduction, short facts.
- `stack`: the tech stack groups. The Frontend group lists what this site itself is built with; fill the others with technologies you have really used.
- `works`: one entry per project: `category`, `title`, `summary` (ja/en), `year`, `tech`, and optionally `url` (adds a "Visit" link) and `image` (a 16:10 image in `/public`; without it a drawn cover is used). `featured: true` puts it on the top page (the first 8).
- `timeline`: one entry per year from 2017 to today: headline, overview and key points.
- `contact`: `chatworkId`, `lineUrl` and optionally `lineQr` (an image in `/public`). While one is empty, its window suggests email instead. The icons are full colour: LINE's official icon, Chatwork's own app icon (`public/contact/chatwork.png`, unaltered, from go.chatwork.com) and a gold email tile. Your email address is **not** kept here: see *Contact*.

Page copy (headings, leads, form labels) is in `src/content/dictionary.ts`.

## Contact: how the email form sends

The Email window posts to `/api/contact` (`src/app/api/contact/route.ts`), which sends the message with
[Resend](https://resend.com). The destination address lives only in a server environment variable, so it
never appears on the page or in the browser's code. The visitor's address is set as *Reply-To*, so you
can answer with your mail app's Reply button.

1. Create a free Resend account **with the address that should receive the messages**.
2. Resend › API Keys › *Create API Key* (sending access).
3. Set the variables from `.env.example` in your host's settings (Vercel › Project › Settings ›
   Environment Variables) and redeploy. For local testing, copy `.env.example` to `.env.local`.

| Variable | |
|---|---|
| `RESEND_API_KEY` | required |
| `CONTACT_TO_EMAIL` | required: where messages go |
| `CONTACT_FROM_EMAIL` | optional. Empty = Resend's test sender `onboarding@resend.dev`, which only delivers to the Resend account's own address. Verify a domain in Resend to send from your own address. |

Without the two required variables the form says that email sending isn't set up yet, and sends
nothing. The route accepts posts only from the site's own pages, checks every field, ignores bots that
fill a hidden field, and allows 5 messages per visitor in 10 minutes. The site needs a Node server for
this (Vercel or `npm start`); a static export would not run it.

## How the opening works

The intro is one tall section (`#top`) with a sticky full-screen stage. Scroll progress (0 → 1)
drives everything; there is no autoplay.

Before it starts, a loading screen covers the page: a sunflower at the centre fills as the page
really loads (its petals light up one by one round the disc, seeds fill the disc at the golden angle,
a gold ring closes round it) while the figure climbs from 0 to 100 %. The figure follows real work,
weighted: the page itself, the fonts, the 3D code, building the 3D world and its first rendered frame.
While a piece is still loading, the figure creeps a little toward it so it never stalls dead, but it
only reaches 100 % when everything is in (or after 14 s at most; the scene then keeps loading behind
the 2D sky). It takes at least 2.4 s (1.2 s on later visits in the same browser session). At 100 % the
flower flares and lifts away, delicate petals cascade from the top of the screen, and the screen fades
into the first scene as they fall. Scrolling is held until then. A link straight to a later section
(e.g. `/ja#works`) skips the loading screen.

| Progress | What happens |
|---|---|
| 0 – 0.05 | 04:30, night. One seed on a black mirror lake, lit from beneath by a cool column of light rising out of the water. |
| 0.05 | As that light fades, the seed erupts into a sun-star (flash, spikes, light shafts). |
| 0.08 – 0.62 | Four chapter notes bloom open and close again (種 Seed, 観察 Observe, 設計 Design, 実装 Build): a small golden flower opens on the note's top corner, a ring of broad petals sweeps out from it across the card and uncovers a dark glass note behind a rim of light, then the bold gold title rises line by line and a glint crosses it. Scrolling on, the words sink and the petals fold back into the corner. The light rides up the growing stem into a closed bud; 610 seeds form inside it and lights switch on across the lake in a golden-angle spiral. During "Design" a holographic blueprint of the golden angle (13/21 spirals, 137.508°) floats round the bud. |
| 0.62 – 0.765 | The bud gathers light: seams of light open between its furled petals, its heartbeat quickens, sparks spiral in and gold rings close round it. |
| 0.765 | The burst: a breath in, a white flash, a shockwave across the screen and the lake, an explosion of sparks, and the petals spring open. The sun blazes; a meadow of glowing flowers grows out behind the shockwave (そして、咲く。). |
| 0.88 – 1 | First view: the sun stands behind the flower, its light pouring between the petals. "Sunflower" (left) and "Tech" (right) are written one letter at a time in petals: petals leave the flower, gather into the shape of each letter, and the letter emerges as they melt into it, breathing out wisps of scent and pollen. When every letter is in, the page holds for about 3 seconds before the next section can be reached. The flower and the meadow turn toward the visitor, and the flower follows the cursor. |

The seed's eruption, the burst and the wordmark play on their own clocks once scrolling reaches them, so they always run at full speed; scrolling back rewinds them.

**The hold after the wordmark.** Until the wordmark has been written and has stood for 3 seconds (`HOLD_MS` in `SunriseIntro.tsx`), the sections after the intro are not rendered (`html[data-intro-hold]`), so no wheel, touch, key or scrollbar can reach them. A line at the bottom centre fills during those 3 seconds. Clicking "View services" or "Contact" lifts the hold at once (a deliberate choice), and a visitor arriving by a link to a later section (`/ja#works`) is never held. Scrolling back up past the first view and down again writes the wordmark again, and holds again.

The scene is a real-time 3D world made with [three.js](https://threejs.org/) (`three` 0.188). It is deliberately fantastical rather than photographic.

- `src/components/intro/timeline.ts`: the timeline. Every value (sun height, stem, petals, chapter…) is a function of scroll progress.
- `src/components/intro/three/`: the 3D world, loaded only in the browser (dynamic import).
  - `World.ts`: renderer, camera path, lights, exposure, the two timed moments (eruption, burst) and the frame loop.
  - `atmosphere.ts`: the shared sky GLSL (gradient, aurora, stars, horizon clouds, haloed sun that blazes after the burst) and its uniforms. The dome, the lake and the lighting all use it.
  - `sky.ts`: the sky dome; a copy of it is baked into the image-based lighting.
  - `lake.ts`: the mirror lake (a real mirror camera on capable devices), with ripples, the light from beneath the seed, the burst's shockwave and glitter under the sun.
  - `spiral.ts`: the golden-angle lights on the lake, with a sweeping spiral arm and a ring of light that runs to the horizon.
  - `meadow.ts`: the glowing flowers on the spiral arms (one draw call; shape, opening, sway and facing are computed on the GPU).
  - `hero.ts`: the main sunflower: stem, 7 leaves, 34 bracts, two rows of broad, round-tipped petals (34 + 34, cupped, gently arched, with rippling margins) that furl into a bud and spring open with lit edges, and 610 florets that ignite from the centre.
  - `burst.ts`: the light of the story: the beam from below, the sun-star, sparks gathering into the bud, the explosion of sparks and the shockwave ring.
  - `blueprint.ts`: the golden-angle blueprint shown round the bud in the "Design" chapter.
  - `halo.ts`: the gold astrolabe round the flower head (it closes in on the charging bud and flies out at the burst).
  - `fx.ts`: floating light: drifting sparks and bokeh that part around the cursor, and a golden vortex round the flower.
  - `post.ts`: light shafts (from the seed, the bud or the sun), anamorphic streaks, bloom, and the final grade with the flash and the shockwave distortion.
  - `textures.ts`: petal, leaf and seed textures, drawn in code (no image files).
- `src/components/site/`: the header, footer, page hero, work cards and drawn covers, tech stack grid, the About year scroll (`YearScroll.tsx`) and the contact form.
- `src/components/intro/Loader.tsx` + `loader.ts`: the loading screen (markup in the server HTML, so it shows from the first paint; the progress, the flower and the petal cascade).
- `src/components/intro/petalWriter.ts`: the wordmark written in petals (a 2D canvas over the first view): it samples each letter's shape from the real font at its place on screen, flies petals from the flower into it, and draws the scent (glow, wisps, pollen).
- `src/components/intro/SunriseIntro.tsx`: the stage, HUD and first view, plus the animation loop. It writes styles straight to the DOM; React does not re-render while scrolling.
- `src/components/intro/PetalNote.tsx`: the chapter note (glass card, corner flower, sweeping petals); SunriseIntro's `drawNote` lays it out for each scroll position.
- `src/content/dictionary.ts`: **all copy, both languages**. Edit the text here.

## 3D quality

- Phones, small touch screens and machines with 4 or fewer CPU threads get a lighter scene (no mirror camera, fewer lights, flowers and particles, lower resolution).
- The resolution also drops by itself if frames get slow.
- If WebGL is not available, or the GPU context is lost, a plain CSS sky gradient stays behind the text.

URL options for testing:

| Option | Effect |
|---|---|
| `?quality=low` / `?quality=high` | Force the light or the full scene. |
| `?snap` | The camera and the flower follow instantly, with no easing (for screenshots). |
| `?debug` | Exposes `window.__sfWorld.debugState()` (the flower's facing direction, the moments' clocks), `window.__sfPetals` (the petal writer) and `window.__sfLoader` (the loading screen); for both, set `paused = true`, then `step(seconds)`. For automated checks and stills. |
| `?noloader` | Skip the loading screen. |
| `?fx=0.4` | Freeze the seed's eruption and the burst at that many seconds (for screenshots of a single moment). |

## Languages

- `/ja` and `/en` are static pages. `/` redirects using the `NEXT_LOCALE` cookie (set when the visitor uses the language switch), otherwise the browser language. Neither ja nor en → English.
- Each page shows its own language first and the other language as a smaller second line.
- `hreflang` alternates and `og:locale` are set. Set `NEXT_PUBLIC_SITE_URL` in production.

## Accessibility

- "Skip intro" (top right) jumps to the first view. "Replay intro" goes back.
- `prefers-reduced-motion`: the loading screen has no turning light or rising motes and simply fades at 100 % (no cascade); no smooth-scroll, the notes simply fade in, already open, without petals, the ambient motion (aurora, water, particles) slows right down, there are no flashes or shakes (the bud is simply open), and the wordmark appears at once, without petals or scent (the 3-second hold still applies).
- Without JavaScript, only the first view is shown.
- Panel text is real HTML. The 3D canvas is decorative (`aria-hidden`).

## Next steps

Replace the placeholders in `src/content/site.ts` with real content, and set `contact.email`.

## Git (you run these yourself)

```bash
git add -A
git commit -m "Sunflower_tech: landing page (tech stack, works, contact) and the About, Works and Contact pages"
git push
```
