"use client";

import Lenis from "lenis";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { brand, chapters, hero, intro, ui, type Locale } from "@/content/dictionary";
import { Mark } from "@/components/Mark";
import { Loader } from "./Loader";
import { LoadingScreen } from "./loader";
import { CROWN_PETALS, PetalNote, RING_PETALS } from "./PetalNote";
import { PetalWriter } from "./petalWriter";
import { CHAPTERS, SEED_COUNT, SUNRISE_MIN, WORDMARK_P, clamp, fmtClock, panelState, scene, smooth } from "./timeline";
import type { World } from "./three/World";

/** The wordmark, split either side of the flower. (Its accessible name stays brand.name.) */
const WORDS = ["Sunflower", "Tech"];
/** Once every letter is in and clearly visible, the page waits this long before the next section can be reached. */
const HOLD_MS = 3000;
const RAIL = [
  { ja: "種", en: "Seed", at: 0.08 },
  { ja: "観察", en: "Observe", at: 0.25 },
  { ja: "設計", en: "Design", at: 0.42 },
  { ja: "実装", en: "Build", at: 0.59 },
  { ja: "開花", en: "Bloom", at: 0.76 },
];

export function SunriseIntro({ lang }: { lang: Locale }) {
  const rootRef = useRef<HTMLElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const reducedRef = useRef(false);
  const other: Locale = lang === "ja" ? "en" : "ja";

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
    const $$ = (sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel));

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedRef.current = reduced;
    const lenis = reduced ? null : new Lenis({ autoRaf: false, anchors: true, lerp: 0.085, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;

    const stage = $("[data-stage]");
    const canvas = $<HTMLCanvasElement>("[data-canvas]");
    const sky = $("[data-sky]");
    const opening = $("[data-opening]");
    const bloomCap = $("[data-bloom]");
    const fvLayer = $("[data-fv-layer]");
    const fvParts = $$("[data-fv]");
    const chars = $$("[data-char]");
    const glyphs = $$("[data-glyph]");
    const mark = $("[data-mark]");
    const petalCanvas = $<HTMLCanvasElement>("[data-petals]");
    const gateCue = $("[data-gate-cue]");
    const gateFill = $("[data-gate-fill]");
    const clock = $("[data-clock]");
    const countdown = $("[data-countdown]");
    const seedCount = $("[data-seedcount]");
    const chapterEl = $("[data-chapter]");
    const railDot = $("[data-rail-dot]");
    const railItems = $$("[data-rail-item]");
    const rail = $("[data-rail]");
    const skipBtn = $("[data-skip]");
    const hint = $("[data-hint]");
    const panels = $$("[data-panel]").map((el) => ({
      el,
      left: el.dataset.side === "l",
      card: el.querySelector<HTMLElement>("[data-note-card]")!,
      halo: el.querySelector<HTMLElement>("[data-note-halo]")!,
      rim: el.querySelector<HTMLElement>("[data-note-rim]")!,
      crown: el.querySelector<SVGGElement>("[data-note-crown]")!,
      rp: [...el.querySelectorAll<SVGGElement>("[data-note-rp]")],
      cp: [...el.querySelectorAll<SVGGElement>("[data-note-cp]")],
      lines: [...el.querySelectorAll<HTMLElement>("[data-note-line]")],
      parts: [...el.querySelectorAll<HTMLElement>("[data-note-part]")],
      reach: 0, // the card's diagonal: how far the ring of petals has to travel
    }));
    type Note = (typeof panels)[number];
    const hash = (n: number) => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    const ease = (x: number) => 1 - Math.pow(1 - x, 3);
    /**
     * Lay a note out for opening o (0..1): the corner flower unfurls, the ring
     * of petals sweeps the card open behind a rim of light, then the words rise.
     */
    const drawNote = (P: Note, o: number, still: boolean) => {
      const small = W < 768;
      const crown = smooth(0, 0.3, o);
      const reveal = still ? 1 : smooth(0.12, 0.68, o);
      const r = P.reach * ease(reveal);
      P.el.style.setProperty("--r", `${r.toFixed(1)}px`);
      P.el.toggleAttribute("data-open", reveal >= 1);
      P.rim.style.opacity = String(Math.pow(Math.sin(Math.PI * reveal), 0.6));
      P.halo.style.opacity = String(crown * (0.95 - 0.4 * smooth(0.7, 1, o)));
      P.halo.style.transform = `scale(${(0.35 + 0.65 * crown).toFixed(3)})`;

      /* the corner flower: a bud pointing into the card opens into a full ring */
      const inward = P.left ? 45 : 135;
      const cs = (small ? 0.2 : 0.3) * (0.35 + 0.65 * crown);
      const turn = o * 28;
      P.crown.setAttribute("opacity", String(smooth(0, 0.06, o)));
      P.cp.forEach((g, k) => {
        const back = k < CROWN_PETALS; // the back row sits a half step round, a little longer
        const kk = k % CROWN_PETALS;
        const bud = inward + (kk / (CROWN_PETALS - 1) - 0.5) * (back ? 44 : 30);
        let open = ((kk + (back ? 0.5 : 0)) * 360) / CROWN_PETALS + turn * (back ? 0.8 : 1);
        open += Math.round((bud - open) / 360) * 360; // unfurl the short way round
        const a = bud + (open - bud) * smooth(back ? 0 : 0.12, 1, crown);
        const sc = cs * (back ? 1.12 : 1);
        g.setAttribute(
          "transform",
          `rotate(${a.toFixed(2)}) translate(${(6 * crown).toFixed(2)} 0) scale(${sc.toFixed(3)} ${(sc * (0.55 + 0.45 * crown)).toFixed(3)})`,
        );
      });

      /* the ring: broad petals riding the edge of the opening, out across the card */
      const q0 = P.left ? 0 : 90;
      const life = Math.sin(Math.PI * Math.min(1, reveal * 1.06));
      const fade = smooth(0, 0.06, reveal) * (1 - smooth(0.72, 1, reveal));
      P.rp.forEach((g, j) => {
        const h = hash(j + 1);
        const th = q0 + 7 + (j / (RING_PETALS - 1)) * 76 + (h - 0.5) * 8;
        const rr = r * (0.9 + 0.1 * h);
        const rad = (th * Math.PI) / 180;
        const tilt = (h - 0.5) * 26 * (1 - reveal) + Math.sin(j * 1.7) * 8;
        const len = (small ? 0.62 : 0.9) * (0.5 + 0.8 * life) * (0.85 + 0.3 * h);
        g.setAttribute("opacity", (fade * (0.75 + 0.25 * h)).toFixed(3));
        g.setAttribute(
          "transform",
          `translate(${(Math.cos(rad) * rr).toFixed(1)} ${(Math.sin(rad) * rr).toFixed(1)}) rotate(${(th + tilt).toFixed(2)}) scale(${len.toFixed(3)} ${(len * (0.7 + 0.3 * life)).toFixed(3)})`,
        );
      });

      /* the words: each title line rises out of its mask, then a glint crosses it */
      const show = (el: HTMLElement, a: number, dy: number) => {
        el.style.opacity = String(a);
        el.style.transform = a >= 1 ? "" : `translate3d(0, ${((1 - a) * dy).toFixed(1)}px, 0)`;
      };
      const parts = [smooth(0.36, 0.56, o), smooth(0.6, 0.8, o), smooth(0.66, 0.88, o), smooth(0.74, 0.94, o)];
      P.parts.forEach((el, i) => show(el, parts[i], 14));
      P.lines.forEach((el, i) => {
        const a = smooth(0.4 + i * 0.08, 0.66 + i * 0.08, o);
        el.style.transform = a >= 1 ? "" : `translate3d(0, ${((1 - ease(a)) * 112).toFixed(1)}%, 0)`;
      });
      P.el.style.setProperty("--sheen", smooth(0.66, 1, o).toFixed(3));
    };

    const mono =
      getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "ui-monospace, monospace";

    /* the 3D world loads in the background; until then the CSS sky stands in */
    let world: World | null = null;
    let disposed = false;
    const params = new URLSearchParams(location.search);
    const low =
      params.get("quality") === "low" ||
      (params.get("quality") !== "high" &&
        ((matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900) ||
          (navigator.hardwareConcurrency || 8) <= 4));

    /* The loading screen counts the real work the first scene needs. Until it
       has faded, the page does not scroll (wheel, touch and keys are held back). */
    let seen = false;
    try {
      seen = sessionStorage.getItem("sf-loaded") === "1";
    } catch {}
    let scrollLocked = true;
    const stopScroll = (e: Event) => {
      if (!scrollLocked) return;
      e.preventDefault();
      e.stopPropagation(); // keeps Lenis from seeing it too
    };
    const SCROLL_KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
    const stopKeys = (e: KeyboardEvent) => {
      if (scrollLocked && SCROLL_KEYS.has(e.key)) stopScroll(e);
    };
    window.addEventListener("wheel", stopScroll, { capture: true, passive: false });
    window.addEventListener("touchmove", stopScroll, { capture: true, passive: false });
    window.addEventListener("keydown", stopKeys, { capture: true });
    const loading = new LoadingScreen(document.querySelector<HTMLElement>("[data-loader]")!, {
      reduced,
      low,
      minDuration: seen ? 1.2 : 2.4,
      maxDuration: 14,
      onUnlock: () => {
        scrollLocked = false;
      },
      onDone: () => {
        try {
          sessionStorage.setItem("sf-loaded", "1");
        } catch {}
      },
    });
    if (params.has("debug")) (window as unknown as { __sfLoader?: LoadingScreen }).__sfLoader = loading;
    // a visitor arriving by a link to a later section goes straight there
    if ((location.hash && location.hash !== "#top") || params.has("noloader")) loading.dismiss();
    loading.task(0.1)(); // the page itself is here
    const fontsIn = loading.task(0.15);
    (document.fonts?.ready ?? Promise.resolve()).then(fontsIn, fontsIn);
    const codeIn = loading.task(0.35);
    const worldIn = loading.task(0.15);
    const firstFrame = loading.task(0.25);
    const no3D = () => {
      codeIn();
      worldIn();
      firstFrame();
    };

    import("./three/World")
      .then(({ World }) => {
        if (disposed) return;
        codeIn();
        try {
          const fx = params.get("fx");
          world = new World(canvas, { low, mono, reduced, snap: params.has("snap"), fxTime: fx === null ? undefined : Number(fx) });
          world.resize(W, H);
          if (params.has("debug")) (window as unknown as { __sfWorld?: World }).__sfWorld = world;
          worldIn();
        } catch (err) {
          console.warn("3D view unavailable, showing the 2D sky instead.", err);
          world = null;
          no3D();
        }
      })
      .catch((err) => {
        console.warn("3D view failed to load.", err);
        no3D();
      });
    const onContextLost = (e: Event) => {
      e.preventDefault();
      world = null;
      canvas.style.opacity = "0";
      firstFrame();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    /* The sections after the intro stay out of reach (not rendered) until the
       wordmark has been written and has stood, clearly, for HOLD_MS. A visitor
       arriving by a link to a later section, or already past the intro, is never held. */
    const html = document.documentElement;
    const introEnd = () => root.offsetTop + root.offsetHeight - window.innerHeight;
    const holding = () => html.hasAttribute("data-intro-hold"); // a click on "View works" may lift it too
    let releaseAt = -1;
    const hold = (on: boolean) => {
      if (holding() === on) return;
      html.toggleAttribute("data-intro-hold", on);
      lenis?.resize();
    };
    hold(!(location.hash && location.hash !== "#top") && window.scrollY < introEnd() - 2);
    const showCue = (state: "off" | "wait" | "open") => {
      gateCue.dataset.state = state;
      if (state !== "wait") gateFill.style.transform = state === "open" ? "" : "scaleY(0)";
    };

    /* The wordmark is written in petals, one letter at a time (see petalWriter). */
    let markOn = false;
    const glyphK = new Float32Array(chars.length);
    const writer = new PetalWriter(petalCanvas, {
      low,
      // each letter emerges from under its petals: out of a warm blur, into focus
      onGlyph: (i, k) => {
        const c = chars[i];
        if (!c) return;
        if (k >= 1 || reduced) {
          c.style.opacity = "1";
          c.style.filter = "";
          c.style.transform = "";
          return;
        }
        const e = 1 - Math.pow(1 - k, 3);
        c.style.opacity = String(Math.min(1, k * 1.7));
        c.style.filter = `blur(${((1 - e) * 9).toFixed(2)}px) brightness(${(1 + (1 - e) * 1.3).toFixed(3)})`;
        c.style.transform = `scale(${(0.95 + 0.05 * e).toFixed(4)})`;
        if (glyphK[i] === 0 && k > 0) world?.kick(0.05);
        glyphK[i] = k;
      },
      onDone: () => {
        mark.classList.add("fv-lit");
        if (holding()) {
          releaseAt = performance.now() + HOLD_MS;
          showCue("wait");
        } else showCue("open");
      },
    });
    if (params.has("debug")) (window as unknown as { __sfPetals?: PetalWriter }).__sfPetals = writer;
    const resetMark = () => {
      writer.reset();
      glyphK.fill(0);
      mark.classList.remove("fv-lit");
      chars.forEach((c) => {
        c.style.opacity = "0";
        c.style.filter = "";
        c.style.transform = "";
      });
      releaseAt = -1;
      showCue("off");
    };
    const playMark = () => {
      layoutGlyphs();
      if (reduced) {
        writer.showAll(chars.length);
        return;
      }
      const hs = world?.headScreen;
      const from =
        hs && hs.vis > 0.2
          ? { x: hs.x * W, y: (1 - hs.y) * H, r: Math.max(24, hs.r * W) }
          : { x: W / 2, y: H * 0.45, r: Math.min(W, H) * 0.08 };
      writer.play(glyphs, chars.map((c) => Number(c.dataset.w)), stage, from);
    };
    /* sizes */
    let W = 0;
    let H = 0;
    /* Each letter is painted with sunlight centred on the sun's place on screen:
       give every glyph its offset within the stage, so the light is continuous across them. */
    const layoutGlyphs = () => {
      for (const g of glyphs) {
        let x = 0;
        let y = 0;
        let e: HTMLElement | null = g;
        while (e && e !== stage) {
          x += e.offsetLeft;
          y += e.offsetTop;
          e = e.offsetParent as HTMLElement | null;
        }
        g.style.setProperty("--gx", `${x}px`);
        g.style.setProperty("--gy", `${y}px`);
      }
    };
    const resize = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      world?.resize(W, H);
      writer.resize(W, H);
      loading.resize(W, H);
      stage.style.setProperty("--stage-w", `${W}px`);
      stage.style.setProperty("--stage-h", `${H}px`);
      stage.style.setProperty("--rays-on", "1");
      layoutGlyphs();
      for (const P of panels) P.reach = Math.hypot(P.card.offsetWidth, P.card.offsetHeight) + 6;
      dirty = true;
    };
    let dirty = true;
    resize();
    document.fonts?.ready.then(() => !disposed && layoutGlyphs());

    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    panels.forEach((P) => ro.observe(P.card));

    /* pointer → heliotropism and parallax, normalised to −1..1 */
    let px = 0;
    let py = 0;
    let sx = 0;
    let sy = 0;
    let lastMove = -1e9;
    const onPointer = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      px = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      py = clamp(-(((e.clientY - r.top) / r.height) * 2 - 1), -1, 1);
      lastMove = performance.now();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });

    let prevT = performance.now();
    let lastP = -1;
    let lastClock = "";
    let lastSeeds = -1;
    let lastChapter = -1;
    let raf = 0;
    let sunX = -1;
    let sunY = -1;

    const loop = (t: number) => {
      lenis?.raf(t);
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - prevT) / 1000);
      const rdt = Math.min(0.25, (t - prevT) / 1000); // real time, for the petals' own clock
      prevT = t;

      /* the hold: count down once the wordmark is complete, then let the page go on */
      if (releaseAt > 0 && !holding()) {
        releaseAt = -1;
        showCue("open");
      } else if (releaseAt > 0) {
        const left = releaseAt - t;
        gateFill.style.transform = `scaleY(${clamp(1 - left / HOLD_MS)})`;
        if (left <= 0) {
          releaseAt = -1;
          hold(false);
          showCue("open");
        }
      }

      const rect = root.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight || !W || !H) return; // off screen: do nothing
      const p = clamp(-rect.top / Math.max(1, rect.height - H));
      const s = scene(p);

      /* the pointer eases back to centre when idle (and on touch screens) */
      const idle = t - lastMove > 4000;
      const k = 1 - Math.exp(-dt * (reduced ? 20 : 2.4));
      sx += ((idle ? 0 : px) - sx) * k;
      sy += ((idle ? 0 : py) - sy) * k;

      if (world) {
        world.frame({
          p,
          s,
          time: t / 1000,
          dt,
          pointer: { x: reduced ? 0 : sx, y: reduced ? 0 : sy },
          cursor: idle || reduced ? null : { x: px, y: py },
        });
        if (world.ready && canvas.style.opacity !== "1") {
          canvas.style.opacity = "1";
          firstFrame();
        }
        // the wordmark's sunlight follows the sun on screen
        if (s.fv > 0.01) {
          const sun = world.sunScreen;
          const sxp = Math.round(sun.x * W);
          const syp = Math.round((1 - sun.y) * H);
          if (sun.vis > 0.2 && (sxp !== sunX || syp !== sunY)) {
            sunX = sxp;
            sunY = syp;
            stage.style.setProperty("--sun-x", `${sxp}px`);
            stage.style.setProperty("--sun-y", `${syp}px`);
          }
        }
      }

      writer.frame(rdt);
      loading.frame(rdt);

      // DOM writes only when the scroll position (or size) changed.
      if (p === lastP && !dirty) return;
      lastP = p;
      dirty = false;

      sky.style.background = `linear-gradient(180deg, ${s.skyTop} 0%, ${s.skyBottom} 100%)`;

      opening.style.opacity = String(s.openingAlpha);
      opening.style.transform = `translate3d(0, ${(1 - s.openingAlpha) * -36}px, 0)`;

      bloomCap.style.opacity = String(s.bloomCaption);
      bloomCap.style.transform = `translate3d(0, ${(1 - smooth(0.765, 0.8, p)) * 26}px, 0)`;

      /* chapter notes */
      for (let i = 0; i < panels.length; i++) {
        const P = panels[i];
        const st = panelState(p, i);
        P.el.style.opacity = String(st.opacity);
        if (!st.visible) continue;
        if (reduced) {
          // No petals or movement: the open note simply fades in and out.
          P.el.style.opacity = String(st.opacity * Math.min(1, st.open * 3));
          drawNote(P, 1, true);
          continue;
        }
        P.el.style.transform = `translate3d(0, ${st.y.toFixed(1)}px, 0)`;
        drawNote(P, st.open, false);
      }

      /* first view */
      fvLayer.style.pointerEvents = s.fv > 0.6 ? "auto" : "none";
      if (!markOn && p >= WORDMARK_P) {
        markOn = true;
        playMark();
      } else if (markOn && p < WORDMARK_P - 0.04) {
        markOn = false;
        resetMark();
        if (window.scrollY < introEnd() - 2) hold(true); // coming back down, the wordmark is written again
      }
      fvParts.forEach((el) => {
        const d = Number(el.dataset.fv) * 0.011;
        const a = smooth(0.915 + d, 0.955 + d, p);
        el.style.opacity = String(a);
        el.style.transform = `translate3d(0, ${(1 - a) * 22}px, 0)`;
      });
      hint.style.opacity = String(smooth(0.97, 1, p));
      gateCue.style.opacity = String(smooth(0.97, 1, p));

      /* HUD */
      const clk = fmtClock(s.minutes);
      if (clk !== lastClock) {
        lastClock = clk;
        clock.textContent = clk;
        const left = Math.max(0, Math.ceil(SUNRISE_MIN - s.minutes));
        countdown.textContent =
          left === 0 ? ui.sunrise[lang] : `${ui.untilSunrise[lang]} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
      }
      const seedsShown = Math.min(SEED_COUNT, Math.floor(s.seeds));
      if (seedsShown !== lastSeeds) {
        lastSeeds = seedsShown;
        seedCount.textContent = String(seedsShown).padStart(3, "0");
      }
      if (s.chapter !== lastChapter) {
        lastChapter = s.chapter;
        chapterEl.textContent = `${String(Math.min(Math.max(s.chapter, 0), CHAPTERS + 1)).padStart(2, "0")} / 05`;
        railItems.forEach((el, j) => {
          const active = s.chapter - 1 === j;
          el.style.opacity = active ? "1" : "0.42";
          el.dataset.active = String(active);
        });
      }
      rail.style.opacity = String(1 - smooth(0.88, 0.94, p));
      railDot.style.transform = `translate3d(0, ${p * 100}cqh, 0)`;
      skipBtn.style.opacity = String(1 - smooth(0.9, 0.95, p));
      skipBtn.style.pointerEvents = p > 0.93 ? "none" : "auto";
      skipBtn.tabIndex = p > 0.93 ? -1 : 0;
    };
    raf = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resetMark();
      hold(false);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("wheel", stopScroll, { capture: true });
      window.removeEventListener("touchmove", stopScroll, { capture: true });
      window.removeEventListener("keydown", stopKeys, { capture: true });
      world?.dispose();
      world = null;
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [lang]);

  const scrollTo = (where: "end" | "start") => {
    const root = rootRef.current;
    if (!root) return;
    const target = where === "end" ? root.offsetTop + root.offsetHeight - window.innerHeight : 0;
    const lenis = lenisRef.current;
    if (lenis) lenis.scrollTo(target, { duration: where === "end" ? 2.8 : 2.2, easing: (x) => 1 - Math.pow(1 - x, 3) });
    else window.scrollTo({ top: target, behavior: "instant" });
  };

  /* "View works" and "Contact" are deliberate: they open the way at once. */
  const releaseHold = () => {
    if (!document.documentElement.hasAttribute("data-intro-hold")) return;
    document.documentElement.removeAttribute("data-intro-hold");
    lenisRef.current?.resize();
  };

  /* A keyboard user who tabs into the first view before it has appeared gets taken there. */
  const onFvFocus = () => {
    const root = rootRef.current;
    if (!root) return;
    const r = root.getBoundingClientRect();
    if (-r.top < r.height - window.innerHeight - 4) {
      window.scrollTo({ top: root.offsetTop + root.offsetHeight - window.innerHeight, behavior: "instant" });
    }
  };

  return (
    <>
    <Loader lang={lang} />
    <section
      ref={rootRef}
      id="top"
      aria-label={brand.name}
      className="relative h-[680svh] lg:h-[820vh]"
    >
      <div data-stage className="stage sticky top-0 h-svh overflow-hidden bg-night" style={{ containerType: "size" }}>
        {/* sky, sun, grain */}
        <div data-sky aria-hidden className="absolute inset-0" />

        {/* ── HUD ── */}
        <header className="hud pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 pt-4 lg:px-[2.6vw] lg:pt-6">
          <Link href={`/${lang}`} className="pointer-events-auto flex items-center gap-2.5" aria-label={brand.name}>
            <Mark className="h-6 w-6 text-petal" />
            <span className="font-display-en text-[15px] font-semibold tracking-[-0.02em] lg:text-[17px]">
              Sunflower<span className="text-petal">_</span>tech
            </span>
          </Link>
          <nav className="pointer-events-auto flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] lg:gap-2 lg:text-[11px] lg:tracking-[0.16em]">
            <Link
              href={`/${other}`}
              hrefLang={other}
              onClick={() => {
                document.cookie = `NEXT_LOCALE=${other}; path=/; max-age=31536000; samesite=lax`;
              }}
              lang={other}
              className="whitespace-nowrap rounded-full border border-[var(--hud-line)] px-3 py-2 transition-colors hover:border-[var(--hud)] lg:px-3.5"
            >
              {ui.switchTo[lang]}
            </Link>
            <button
              data-skip
              type="button"
              onClick={() => scrollTo("end")}
              className="whitespace-nowrap rounded-full bg-[var(--hud)] px-3 py-2 text-[var(--hud-inv)] lg:px-3.5"
            >
              <span className="sm:hidden">{ui.skipShort[lang]}</span>
              <span className="hidden sm:inline">{ui.skip[lang]}</span>
            </button>
          </nav>
        </header>

<canvas
          data-canvas
          aria-hidden
          className="absolute inset-0 h-full w-full transition-opacity duration-[1400ms] ease-out"
          style={{ opacity: 0 }}
        />
        {/* soft shading so text stays legible over the photograph-like scene */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(5_6_12/0.35)_100%)]" />

        {/* opening */}
        <div
          data-opening
          className="js-anim pointer-events-none absolute inset-x-0 top-[53svh] px-6 text-center lg:top-[58vh]"
        >
          <p className="hud-dim font-mono text-[11px] uppercase tracking-[0.28em]">{intro.time[lang]}</p>
          <p className="font-display hud mt-5 whitespace-pre-line text-[30px] font-bold leading-[1.3] tracking-[-0.01em] lg:text-[44px]">
            {intro.title[lang]}
          </p>
          <p lang={other} className={`hud-dim mt-3 text-[14px] ${other === "en" ? "font-display-en italic" : "font-display-ja"}`}>
            {intro.title[other].replace("\n", " ")}
          </p>
          <p className="hud-dim mt-10 flex flex-col items-center gap-3 font-mono text-[10.5px] uppercase tracking-[0.24em]">
            {intro.cue[lang]}
            <span className="relative block h-12 w-px overflow-hidden bg-[var(--hud-line)]">
              <span className="absolute inset-x-0 top-0 h-1/2 animate-[cue_2.2s_ease-in-out_infinite] bg-[var(--hud)] motion-reduce:animate-none" />
            </span>
          </p>
        </div>

        {/* chapters */}
        {chapters.map((ch, i) => (
          <PetalNote key={ch.id} ch={ch} lang={lang} index={i} />
        ))}

        {/* bloom caption */}
        <p
          data-bloom
          className={`js-anim font-display hud pointer-events-none absolute text-[34px] font-bold lg:text-[56px] ${
            lang === "ja"
              ? "inset-x-0 bottom-[19svh] text-center tracking-[0.12em] lg:inset-x-auto lg:bottom-auto lg:left-[9vw] lg:top-[18vh] lg:[writing-mode:vertical-rl]"
              : "inset-x-0 bottom-[19svh] text-center italic lg:inset-x-auto lg:bottom-[16vh] lg:left-[7vw] lg:text-left"
          }`}
          style={{ opacity: 0 }}
        >
          {intro.bloom[lang]}
        </p>

        {/* ── first view ── */}
        <div data-fv-layer onFocusCapture={onFvFocus} className="pointer-events-none absolute inset-0">
          {/* shade under the text, kept off the flower in the middle */}
          <div
            data-fv="0"
            aria-hidden
            className="js-anim pointer-events-none absolute inset-x-0 bottom-0 h-[58svh] bg-[linear-gradient(to_bottom,rgb(9_4_22/0)_0%,rgb(9_4_22/0.6)_40%,rgb(9_4_22/0.86)_100%)] lg:h-[46vh] lg:bg-[linear-gradient(to_bottom,rgb(9_4_22/0)_0%,rgb(9_4_22/0.5)_45%,rgb(9_4_22/0.78)_100%)]"
          />
          <div
            data-fv="0"
            aria-hidden
            className="js-anim pointer-events-none absolute inset-0 hidden lg:block lg:bg-[radial-gradient(ellipse_32vw_22vh_at_20%_44%,rgb(9_4_22/0.55),transparent),radial-gradient(ellipse_20vw_22vh_at_80%_44%,rgb(9_4_22/0.55),transparent)]"
          />

          {/* the wordmark: "Sunflower" to the left of the flower, "Tech" to the right */}
          <div className="absolute inset-x-5 top-[11svh] lg:inset-x-0 lg:top-[44vh] lg:-translate-y-1/2">
            <p
              data-fv="0"
              className="js-anim flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/70 lg:absolute lg:bottom-full lg:right-[calc(50%+12vw)] lg:mb-5 lg:justify-end"
            >
              <span className="text-cream">{hero.kicker[lang]}</span>
              <span aria-hidden className="hidden h-px w-10 bg-[linear-gradient(90deg,#ffd27a,transparent)] sm:block" />
              <span>{brand.disciplines[lang]}</span>
            </p>
            <h1 data-mark className="fv-mark font-display-en mt-3 text-[17.5vw] leading-[0.92] text-cream lg:mt-0 lg:grid lg:grid-cols-[1fr_24vw_1fr] lg:items-baseline lg:text-[min(6.3vw,12vh)]">
              <span className="sr-only">{brand.name}</span>
              {WORDS.map((word, w) => (
                <span
                  key={word}
                  aria-hidden
                  data-word={w}
                  className={`fv-word block whitespace-nowrap ${w === 0 ? "text-left lg:col-start-1 lg:text-right" : "text-right lg:col-start-3 lg:text-left"}`}
                >
                  {word.split("").map((c, i) => (
                    <span key={i} data-char data-w={w} className="fv-char js-anim" style={{ opacity: 0 }}>
                      <span data-glyph className="fv-glyph">
                        {c}
                      </span>
                    </span>
                  ))}
                </span>
              ))}
            </h1>
          </div>

          {/* the petals that write the wordmark, and its scent */}
          <canvas data-petals aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />

          <div className="absolute inset-x-0 bottom-0 px-5 pb-[84px] lg:flex lg:items-end lg:justify-between lg:gap-[26vw] lg:px-[6vw] lg:pb-[13vh]">
            <div className="lg:max-w-[33vw]">
              <p data-fv="1" className="js-anim">
                <span className="font-display block text-[24px] font-bold leading-[1.3] text-cream [text-shadow:0_1px_18px_rgb(0_0_0/0.45)] lg:text-[clamp(26px,2.4vw,40px)]">
                  {hero.tagline[lang]}
                </span>
                <span
                  lang={other}
                  className={`mt-1 block text-[14px] text-cream/75 lg:text-[16px] ${other === "en" ? "font-display-en italic" : "font-display-ja"}`}
                >
                  {hero.tagline[other]}
                </span>
              </p>
              <p data-fv="2" className="js-anim mt-3 max-w-[34em] text-[13.5px] leading-[1.8] text-cream/85 lg:mt-5 lg:text-[14.5px]">
                {hero.lead[lang]}
              </p>
            </div>
            <div data-fv="3" className="js-anim mt-5 flex flex-wrap items-center gap-3 lg:mt-0 lg:max-w-[30vw] lg:justify-end">
              <a
                href="#works"
                onClick={releaseHold}
                className="group inline-flex items-center gap-3 rounded-full bg-[linear-gradient(135deg,#fff6d8_0%,#ffc95a_45%,#ff8a3c_100%)] px-6 py-3.5 text-[14px] font-semibold text-ink shadow-[0_10px_40px_-8px_rgb(255_150_50/0.85),inset_0_1px_0_rgb(255_255_255/0.7)] transition-[filter,box-shadow] hover:brightness-110 hover:shadow-[0_12px_48px_-6px_rgb(255_170_70/1),inset_0_1px_0_rgb(255_255_255/0.7)]"
              >
                {hero.ctaWorks[lang]}
                <span aria-hidden className="transition-transform group-hover:translate-y-0.5">↓</span>
              </a>
              <a
                href="#contact"
                onClick={releaseHold}
                className="group inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/[0.06] px-6 py-3.5 text-[14px] font-medium text-cream backdrop-blur-md transition-colors hover:border-[#ffd27a]/70 hover:bg-white/10"
              >
                {hero.ctaContact[lang]}
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
              </a>
              <button
                type="button"
                onClick={() => scrollTo("start")}
                className="ml-1 font-mono text-[11px] uppercase tracking-[0.18em] text-cream/70 underline decoration-cream/30 underline-offset-4 hover:text-cream"
              >
                {ui.replay[lang]}
              </button>
            </div>
          </div>
        </div>

        <div
          aria-hidden
          className="hud pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-5 pb-4 font-mono text-[10.5px] uppercase tracking-[0.18em] lg:px-[2.6vw] lg:pb-6"
        >
          <div className="flex items-baseline gap-3">
            <span data-clock className="text-[20px] tracking-[0.04em] lg:text-[26px]">
              04:30
            </span>
            <span data-countdown className="hud-dim hidden sm:inline">
              {ui.untilSunrise[lang]} 1:42
            </span>
          </div>
          <div className="flex items-baseline gap-4 lg:gap-6">
            <span className="hidden lg:inline">
              <span className="hud-dim">θ </span>137.508°
            </span>
            <span className="whitespace-nowrap">
              <span className="hud-dim">{ui.seeds[lang]} </span>
              <span data-seedcount>001</span>
              <span className="hud-dim">/{SEED_COUNT}</span>
            </span>
            <span data-chapter className="whitespace-nowrap">
              00 / 05
            </span>
          </div>
        </div>

        {/* chapter rail (desktop) */}
        <div
          data-rail
          aria-hidden
          className="hud pointer-events-none absolute right-[2.6vw] top-1/2 hidden h-[38vh] -translate-y-1/2 xl:block"
        >
          <div className="relative h-full w-px bg-[var(--hud-line)]" style={{ containerType: "size" }}>
            <span data-rail-dot className="absolute -left-[3px] top-0 block h-[7px] w-[7px] -translate-y-1/2 rounded-full bg-petal" />
          </div>
          {RAIL.map((r) => (
            <div
              key={r.en}
              data-rail-item
              className="absolute right-4 -translate-y-1/2 text-right font-mono text-[10px] uppercase tracking-[0.18em] transition-opacity duration-500"
              style={{ top: `${r.at * 100}%`, opacity: 0.42 }}
            >
              <span className="mr-2">{lang === "ja" ? r.ja : r.en}</span>
              <span className="hud-dim">{lang === "ja" ? r.en : r.ja}</span>
            </div>
          ))}
        </div>

        {/* while the wordmark stands, a line fills; then the way on opens */}
        <div
          data-gate-cue
          data-state="off"
          aria-hidden
          className="pointer-events-none absolute bottom-[3vh] left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-cream/75 lg:flex"
          style={{ opacity: 0 }}
        >
          <span className="gate-label">{ui.scroll[lang]}</span>
          <span className="relative block h-10 w-px overflow-hidden bg-cream/20">
            <span data-gate-fill className="gate-fill absolute inset-0 origin-top bg-cream" style={{ transform: "scaleY(0)" }} />
          </span>
        </div>

        <p
          data-hint
          aria-hidden
          className="pointer-events-none absolute right-5 top-[76px] hidden max-w-[20em] text-right font-mono text-[10.5px] leading-relaxed tracking-[0.08em] text-cream/70 lg:right-[2.6vw] lg:top-[88px] lg:block"
          style={{ opacity: 0 }}
        >
          <span className="pointer-coarse:hidden">{hero.hint[lang]}</span>
          <span className="hidden pointer-coarse:inline">{hero.hintTouch[lang]}</span>
        </p>
      </div>
    </section>
    </>
  );
}
