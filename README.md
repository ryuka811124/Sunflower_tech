# Sunflower_tech

Bilingual (日本語 / English) portfolio. Step 1: the scroll-driven opening and the first view (FV).

## Run

```bash
npm install
npm run dev        # http://localhost:3000  → redirects to /ja or /en
npm run build && npm start
```

## How the opening works

The intro is one tall section (`#top`) with a sticky full-screen stage. Scroll progress (0 → 1)
drives everything; there is no autoplay.

| Progress | What happens |
|---|---|
| 0 – 0.05 | 04:30, night. One seed on a black mirror lake, lit from beneath by a cool column of light rising out of the water. |
| 0.05 | As that light fades, the seed erupts into a sun-star (flash, spikes, light shafts). |
| 0.08 – 0.62 | Four paper panels unfold and fold away (種 Seed, 観察 Observe, 設計 Design, 実装 Build). The light rides up the growing stem into a closed bud; 610 seeds form inside it and lights switch on across the lake in a golden-angle spiral. During "Design" a holographic blueprint of the golden angle (13/21 spirals, 137.508°) floats round the bud. |
| 0.62 – 0.765 | The bud gathers light: seams of light open between its furled petals, its heartbeat quickens, sparks spiral in and gold rings close round it. |
| 0.765 | The burst: a breath in, a white flash, a shockwave across the screen and the lake, an explosion of sparks, and the petals spring open. The sun blazes; a meadow of glowing flowers grows out behind the shockwave (そして、咲く。). |
| 0.88 – 1 | First view: the sun stands behind the flower, its light pouring between the petals. "Sunflower" (left) and "Tech" (right) strike in one letter at a time, lit by the sun's rays. The flower and the meadow turn toward the visitor, and the flower follows the cursor. |

The seed's eruption, the burst and the wordmark play on their own clocks once scrolling reaches them, so they always run at full speed; scrolling back rewinds them.

The scene is a real-time 3D world made with [three.js](https://threejs.org/) (`three` 0.188). It is deliberately fantastical rather than photographic.

- `src/components/intro/timeline.ts`: the timeline. Every value (sun height, stem, petals, chapter…) is a function of scroll progress.
- `src/components/intro/three/`: the 3D world, loaded only in the browser (dynamic import).
  - `World.ts`: renderer, camera path, lights, exposure, the two timed moments (eruption, burst) and the frame loop.
  - `atmosphere.ts`: the shared sky GLSL (gradient, aurora, stars, horizon clouds, haloed sun that blazes after the burst) and its uniforms. The dome, the lake and the lighting all use it.
  - `sky.ts`: the sky dome; a copy of it is baked into the image-based lighting.
  - `lake.ts`: the mirror lake (a real mirror camera on capable devices), with ripples, the light from beneath the seed, the burst's shockwave and glitter under the sun.
  - `spiral.ts`: the golden-angle lights on the lake, with a sweeping spiral arm and a ring of light that runs to the horizon.
  - `meadow.ts`: the glowing flowers on the spiral arms (one draw call; shape, opening, sway and facing are computed on the GPU).
  - `hero.ts`: the main sunflower: stem, 7 leaves, 34 bracts, three rings of pointed petals (34 + 21 + 13) that furl into a bud and spring open with lit edges, and 610 florets that ignite from the centre.
  - `burst.ts`: the light of the story: the beam from below, the sun-star, sparks gathering into the bud, the explosion of sparks and the shockwave ring.
  - `blueprint.ts`: the golden-angle blueprint shown round the bud in the "Design" chapter.
  - `halo.ts`: the gold astrolabe round the flower head (it closes in on the charging bud and flies out at the burst).
  - `fx.ts`: floating light: drifting sparks and bokeh that part around the cursor, and a golden vortex round the flower.
  - `post.ts`: light shafts (from the seed, the bud or the sun), anamorphic streaks, bloom, and the final grade with the flash and the shockwave distortion.
  - `textures.ts`: petal, leaf and seed textures, drawn in code (no image files).
- `src/components/intro/SunriseIntro.tsx`: the stage, HUD and first view, plus the animation loop. It writes styles straight to the DOM; React does not re-render while scrolling.
- `src/components/intro/FoldPanel.tsx`: the paper panel, folded in three like a letter.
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
| `?debug` | Exposes `window.__sfWorld.debugState()` (the flower's facing direction, the moments' clocks) for automated checks. |
| `?fx=0.4` | Freeze the seed's eruption and the burst at that many seconds (for screenshots of a single moment). |

## Languages

- `/ja` and `/en` are static pages. `/` redirects using the `NEXT_LOCALE` cookie (set when the visitor uses the language switch), otherwise the browser language. Neither ja nor en → English.
- Each page shows its own language first and the other language as a smaller second line.
- `hreflang` alternates and `og:locale` are set. Set `NEXT_PUBLIC_SITE_URL` in production.

## Accessibility

- "Skip intro" (top right) jumps to the first view. "Replay intro" goes back.
- `prefers-reduced-motion`: no smooth-scroll, panels fade instead of folding, the ambient motion (aurora, water, particles) slows right down, there are no flashes or shakes (the bud is simply open), and the wordmark appears without the strikes.
- Without JavaScript, only the first view is shown.
- Panel text is real HTML. The 3D canvas is decorative (`aria-hidden`).

## Next steps

The Works / About / Contact sections are placeholders marked "準備中 / In preparation".

## Git (you run these yourself)

```bash
git add -A
git commit -m "Sunflower_tech: new sunflower, seed eruption and bud burst, split wordmark"
git push
```
