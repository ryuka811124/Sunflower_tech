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
| 0 – 0.08 | 04:30, night. One glowing seed on a black mirror lake, under stars and an aurora. |
| 0.08 – 0.76 | Four paper panels unfold and fold away (種 Seed, 観察 Observe, 設計 Design, 実装 Build). The stem grows, leaves open, and 610 seeds appear one by one at the golden angle (137.508°); thousands of lights switch on across the lake in the same spiral. During "Design" the 21/34 spirals and the 137.5° angle are drawn. |
| 0.76 – 0.88 | Dawn. The petals open (そして、咲く。) and a meadow of glowing flowers grows out across the lake. |
| 0.88 – 1 | First view: gold wordmark, tagline, buttons. The sun rises behind the flower with halo rings; the flower and the whole meadow turn toward the visitor, and the flower follows the cursor. |

The scene is a real-time 3D world made with [three.js](https://threejs.org/) (`three` 0.188). It is deliberately fantastical rather than photographic.

- `src/components/intro/timeline.ts`: the timeline. Every value (sun height, stem, petals, chapter…) is a function of scroll progress.
- `src/components/intro/three/`: the 3D world, loaded only in the browser (dynamic import).
  - `World.ts`: renderer, camera path, lights, exposure and the frame loop.
  - `atmosphere.ts`: the shared sky GLSL (gradient, aurora, stars, horizon clouds, haloed sun) and its uniforms. The dome, the lake and the lighting all use it.
  - `sky.ts`: the sky dome; a copy of it is baked into the image-based lighting.
  - `lake.ts`: the mirror lake (a real mirror camera on capable devices), with ripples, rings from the stem and glitter under the sun.
  - `spiral.ts`: the golden-angle lights on the lake, with a sweeping spiral arm and a ring of light that runs to the horizon.
  - `meadow.ts`: the glowing flowers on the spiral arms (one draw call; shape, opening, sway and facing are computed on the GPU).
  - `hero.ts`: the main sunflower (stem, 7 leaves, 34 bracts, 55 iridescent petals, 610 florets whose light runs along their spirals, the 21/34 spirals and the 137.508° guide).
  - `halo.ts`: the gold astrolabe behind the flower head.
  - `fx.ts`: floating light: drifting sparks and bokeh that part around the cursor, and a golden vortex round the flower.
  - `post.ts`: anamorphic streaks, bloom and the final grade.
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
| `?debug` | Exposes `window.__sfWorld.debugState()` (the flower's facing direction) for automated checks. |

## Languages

- `/ja` and `/en` are static pages. `/` redirects using the `NEXT_LOCALE` cookie (set when the visitor uses the language switch), otherwise the browser language. Neither ja nor en → English.
- Each page shows its own language first and the other language as a smaller second line.
- `hreflang` alternates and `og:locale` are set. Set `NEXT_PUBLIC_SITE_URL` in production.

## Accessibility

- "Skip intro" (top right) jumps to the first view. "Replay intro" goes back.
- `prefers-reduced-motion`: no smooth-scroll, panels fade instead of folding, and the ambient motion (aurora, water, particles) slows right down.
- Without JavaScript, only the first view is shown.
- Panel text is real HTML. The 3D canvas is decorative (`aria-hidden`).

## Next steps

The Works / About / Contact sections are placeholders marked "準備中 / In preparation".

## Git (you run these yourself)

```bash
git add -A
git commit -m "Sunflower_tech: fantastical 3D first view (mirror lake, aurora, light particles)"
git push
```
