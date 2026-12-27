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
| 0 – 0.08 | 04:30, night. One seed in the soil, among the grass. |
| 0.08 – 0.76 | Four paper panels unfold and fold away (種 Seed, 観察 Observe, 設計 Design, 実装 Build). The stem grows, leaves open, and 610 seeds appear one by one at the golden angle (137.508°). During "Design" the 21/34 spirals and the 137.5° angle are drawn. |
| 0.76 – 0.88 | Dawn. The petals open (そして、咲く。). |
| 0.88 – 1 | First view: wordmark, tagline, buttons, and a sunflower field at sunrise. The flower now turns toward the visitor's cursor. |

The scene is a real-time 3D world made with [three.js](https://threejs.org/) (`three` 0.188).

- `src/components/intro/timeline.ts`: the timeline. Every value (sun height, stem, petals, chapter…) is a function of scroll progress.
- `src/components/intro/three/`: the 3D world, loaded only in the browser (dynamic import).
  - `World.ts`: renderer, camera path, lights, fog and exposure, and the frame loop.
  - `hero.ts`: the main sunflower (stem, 7 leaves, 34 bracts, 55 petals, 610 florets in phyllotaxis, the 21/34 spirals and the 137.508° guide).
  - `field.ts`: the field of sunflowers (instanced, in chunks, facing the sun).
  - `terrain.ts`, `grass.ts`, `noise.ts`: ground, hills, path, distant trees and grass.
  - `sky.ts`: physical sky with clouds, twilight glow and stars. Image-based lighting is baked from it.
  - `wind.ts`: wind sway for plants and grass (shader patch).
  - `fx.ts`, `post.ts`: fireflies and dust, bloom, vignette, grain.
  - `textures.ts`: petal, leaf and ground textures, drawn in code (no image files).
- `src/components/intro/SunriseIntro.tsx`: the stage, HUD and first view, plus the animation loop. It writes styles straight to the DOM; React does not re-render while scrolling.
- `src/components/intro/FoldPanel.tsx`: the paper panel, folded in three like a letter.
- `src/content/dictionary.ts`: **all copy, both languages**. Edit the text here.

## 3D quality

- Phones, small touch screens and machines with 4 or fewer CPU threads get a lighter scene (fewer plants and grass blades, lower resolution).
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
- `prefers-reduced-motion`: no smooth-scroll, and panels fade instead of folding.
- Without JavaScript, only the first view is shown.
- Panel text is real HTML. The 3D canvas is decorative (`aria-hidden`).

## Next steps

The Works / About / Contact sections are placeholders marked "準備中 / In preparation".

## Git (you run these yourself)

```bash
git init
git add .
git commit -m "Sunflower_tech: 3D sunrise intro and first view (three.js)"
git branch -M main
git remote add origin https://github.com/<your-account>/<your-repo>.git
git push -u origin main
```
