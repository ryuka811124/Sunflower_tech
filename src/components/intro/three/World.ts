import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { SEED_COUNT, clamp, lerp, smooth, track, type SceneState } from "../timeline";
import { atmosphere } from "./atmosphere";
import { createFx } from "./fx";
import { createHalo } from "./halo";
import { HeroSunflower } from "./hero";
import { createLake } from "./lake";
import { createMeadow } from "./meadow";
import { createPost } from "./post";
import { SkyDome } from "./sky";
import { createSpiral } from "./spiral";

/**
 * Where the sun rises (degrees from +z toward +x). In the first view it
 * stands on the horizon just behind the flower, crowning it, while a warm
 * key light from the visitor's side lights the flower's face.
 */
export const SUN_AZIMUTH = 160;
const DEG = Math.PI / 180;

export interface WorldFrame {
  p: number;
  s: SceneState;
  time: number;
  dt: number;
  pointer: { x: number; y: number }; // −1..1, eased, returns to 0 when idle
  cursor?: { x: number; y: number } | null; // raw position, null when idle or on touch
}

type Key = [p: number, az: number, el: number, dist: number, sx: number, sy: number];

/**
 * Camera path, as orbits around the flower head. Azimuths are relative to
 * the sun (180 = looking straight into it); elevation in degrees, distance
 * in metres, and a lens shift (sx, sy in screen units) that places the
 * flower left or right of the text panels without distorting perspective.
 */
const DESKTOP_REL: Key[] = [
  [0.0, 185, 9, 0.32, 0, 0.26], // the seed on the black water, under the aurora
  [0.065, 190, 11, 0.38, 0, 0.26],
  [0.12, 199, 6, 0.95, 0.34, 0.04],
  [0.235, 211, 5, 1.5, 0.34, 0.02],
  [0.275, 181, 3, 2.0, -0.34, 0.02], // into the dawn glow
  [0.405, 191, 5, 2.2, -0.34, 0.02],
  [0.445, 15, 9, 0.78, 0.32, 0.0], // macro: the seed head, face to face
  [0.575, 5, 7, 0.7, 0.32, 0.0],
  [0.615, 69, 8, 2.3, -0.34, -0.02],
  [0.745, 59, 9, 2.5, -0.34, 0.0],
  [0.8, 150, 6, 2.4, 0.05, 0.02], // the bloom: a long orbit round to face the sunrise
  [0.88, 172, 5, 2.55, 0.06, 0.02],
  [0.975, 182.5, 4, 2.75, 0.36, 0.03],
  [1.0, 183.5, 4, 2.8, 0.36, 0.03],
];
const DESKTOP: Key[] = DESKTOP_REL.map(([p, az, ...rest]) => [p, az + SUN_AZIMUTH, ...rest]);
const MOBILE: Key[] = DESKTOP.map(([p, az, el, d, , sy]) => {
  const fv = p >= 0.97;
  const opening = p < 0.1;
  return [p, az, el, d * (opening ? 1.15 : 1.35), 0, opening ? 0.3 : fv ? 0.46 : p >= 0.78 ? 0.22 : 0.42 + sy * 0];
});

export interface WorldOptions {
  low: boolean;
  /** Follow the camera path with no easing (used for automated screenshots). */
  snap?: boolean;
  mono: string;
  reduced: boolean;
}

const KEY_NIGHT = new Color("#7d6bff");
const KEY_DAWN = new Color("#ffb59a");
const RIM_NIGHT = new Color("#6a86ff");
const RIM_DAWN = new Color("#ffb060");
const HEMI_SKY_NIGHT = new Color("#2a2470");
const HEMI_SKY_DAWN = new Color("#ff6f9e");
const HEMI_GROUND_NIGHT = new Color("#0a0614");
const HEMI_GROUND_DAWN = new Color("#5a2a0c");

export class World {
  renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(36, 1, 0.01, 3000);
  private sky: SkyDome;
  private hero: HeroSunflower;
  private lake: ReturnType<typeof createLake>;
  private spiral: ReturnType<typeof createSpiral>;
  private meadow: ReturnType<typeof createMeadow>;
  private halo = createHalo();
  private fx: ReturnType<typeof createFx>;
  private post: ReturnType<typeof createPost>;
  /** the sun behind the flower: a rim of light on petals and leaves */
  private rim = new DirectionalLight("#ffb060", 0);
  /** a warm key from the visitor's side, so the flower's face reads */
  private key = new DirectionalLight("#ffb59a", 0);
  private hemi = new HemisphereLight("#2a2470", "#0a0614", 0.5);
  private pmrem: PMREMGenerator;
  private envScene = new Scene();
  private envTarget: WebGLRenderTarget | null = null;
  private lastEnv = { elev: -999, time: -999 };
  private disposers: (() => void)[] = [];
  private target = new Vector3(0, 0.02, 0);
  private w = 1;
  private h = 1;
  private dpr = 1;
  private frameTimes: number[] = [];
  private faceTarget = new Vector3(0, 1, 5);
  private cursorNdc = new Vector2(9, 9);
  private v1 = new Vector3();
  private v2 = new Vector3();
  private v3 = new Vector3();
  private low: boolean;
  private reduced: boolean;
  private snap: boolean;
  ready = false;

  /** read-only state for automated checks (?debug) */
  debugState() {
    const f = this.hero.facing;
    return { facing: [f.x, f.y, f.z] };
  }

  constructor(canvas: HTMLCanvasElement, opts: WorldOptions) {
    this.low = opts.low;
    this.reduced = opts.reduced;
    this.snap = !!opts.snap;
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.dpr = Math.min(window.devicePixelRatio || 1, opts.low ? 1.5 : 1.75);
    this.renderer.setPixelRatio(this.dpr);

    const sc = this.scene;
    this.sky = new SkyDome(opts.low);
    sc.add(this.sky.mesh);
    this.envScene.add(this.sky.envMesh);
    this.disposers.push(() => this.sky.dispose());

    sc.add(this.rim, this.rim.target, this.key, this.key.target, this.hemi);

    this.pmrem = new PMREMGenerator(this.renderer);

    this.lake = createLake(opts.low);
    sc.add(this.lake.mesh);
    this.disposers.push(this.lake.dispose);

    this.spiral = createSpiral(opts.low);
    sc.add(this.spiral.points);
    this.disposers.push(this.spiral.dispose);

    this.meadow = createMeadow(opts.low, this.spiral.count);
    sc.add(this.meadow.mesh);
    this.disposers.push(this.meadow.dispose);

    this.hero = new HeroSunflower(opts.mono);
    sc.add(this.hero.group);
    this.hero.head.add(this.halo.group);
    this.disposers.push(() => this.hero.dispose(), this.halo.dispose);

    this.fx = createFx(opts.low);
    sc.add(this.fx.motes, this.fx.vortex);
    this.disposers.push(this.fx.dispose);

    this.post = createPost(this.renderer, sc, this.camera, opts.low);
    this.disposers.push(this.post.dispose);

    this.camera.position.set(0.3, 0.2, 0.6);
    this.camera.lookAt(0, 0, 0);
  }

  resize(w: number, h: number) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.renderer.setSize(this.w, this.h, false);
    this.post.setSize(this.w, this.h, this.dpr);
    this.lake.setSize(this.w * this.dpr, this.h * this.dpr);
    this.camera.aspect = this.w / this.h;
  }

  /** Re-bake image-based lighting from the sky when it has changed enough. */
  private refreshEnvironment(elevation: number, time: number) {
    const moved = Math.abs(elevation - this.lastEnv.elev);
    const age = time - this.lastEnv.time;
    if (this.envTarget && !(moved > 0.6 && age > 0.3) && age < 4) return;
    this.lastEnv = { elev: elevation, time };
    const old = this.envTarget;
    this.envTarget = this.pmrem.fromScene(this.envScene, 0, 0.1, 1000);
    this.scene.environment = this.envTarget.texture;
    old?.dispose();
  }

  frame(f: WorldFrame) {
    const { p, s, time, dt } = f;
    const mobile = this.w < 1024;
    // ambient motion (aurora, water, lights, particles) slows right down for reduced motion
    const ambient = this.reduced ? time * 0.2 : time;

    /* adaptive resolution: step down if frames are slow */
    this.frameTimes.push(dt);
    if (this.frameTimes.length >= 90) {
      const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.frameTimes.length = 0;
      if (avg > 1 / 38 && this.dpr > 0.7) {
        this.dpr = Math.max(0.7, this.dpr * 0.85);
        this.renderer.setPixelRatio(this.dpr);
        this.post.setSize(this.w, this.h, this.dpr);
        this.lake.setSize(this.w * this.dpr, this.h * this.dpr);
      }
    }

    /* the sky for this moment */
    const elev = s.sunElevation;
    const dawn = smooth(0.22, 0.86, p);
    const sunUp = smooth(-2.5, 2.5, elev);
    const a = atmosphere;
    a.uSunDir.value.set(Math.sin(SUN_AZIMUTH * DEG) * Math.cos(elev * DEG), Math.sin(elev * DEG), Math.cos(SUN_AZIMUTH * DEG) * Math.cos(elev * DEG));
    a.uNight.value = s.night;
    a.uDawn.value = dawn;
    a.uSunUp.value = sunUp;
    a.uAurora.value = lerp(1, 0.5, smooth(0.55, 0.9, p));
    a.uTime.value = ambient;
    this.refreshEnvironment(elev, time);
    this.scene.environmentIntensity = lerp(0.55, 1.0, dawn);
    this.renderer.toneMappingExposure = track(p, [
      [0, 1.25],
      [0.4, 1.15],
      [0.7, 0.95],
      [0.85, 0.85],
      [1, 0.9],
    ]);

    /* camera on its path, with a little parallax from the pointer */
    const keys = mobile ? MOBILE : DESKTOP;
    const k = (i: number) => track(p, keys.map((key) => [key[0], key[i]] as [number, number]));
    const fvMix = s.fv;
    const az = (k(1) + f.pointer.x * lerp(2.5, 7, fvMix)) * DEG;
    const el = (k(2) + f.pointer.y * lerp(1.2, 3, fvMix)) * DEG;
    const dist = k(3);
    const follow = 1 - Math.exp(-dt * 5);
    const head = this.hero.headCenter;
    this.v1.set(head.x, Math.max(0.015, head.y), head.z);
    this.target.lerp(this.v1, p < 0.01 || this.snap ? 1 : follow);
    const cam = this.camera;
    cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(this.target);
    cam.position.y = Math.max(cam.position.y, 0.04);
    cam.lookAt(this.target);
    const aspect = this.w / this.h;
    cam.fov = aspect < 1 ? clamp((2 * Math.atan(Math.tan(24 * DEG) / aspect)) / DEG, 40, 64) : 36;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -k(4);
    cam.projectionMatrix.elements[9] = -k(5);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    this.sky.follow(cam.position);

    const right = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const back = new Vector3().setFromMatrixColumn(cam.matrixWorld, 2);

    /* lights: rim from the sun, key from the visitor's side, sky and lake fill */
    const sunDir = a.uSunDir.value;
    this.rim.position.copy(head).addScaledVector(sunDir, 30);
    this.rim.target.position.copy(head);
    this.rim.color.copy(RIM_NIGHT).lerp(RIM_DAWN, dawn);
    this.rim.intensity = lerp(0.7, 3.2, sunUp);
    this.key.position.copy(head).addScaledVector(right, -4).addScaledVector(up, 4.5).addScaledVector(back, 6);
    this.key.target.position.copy(head);
    this.key.color.copy(KEY_NIGHT).lerp(KEY_DAWN, dawn);
    this.key.intensity = lerp(1.1, 2.3, dawn);
    this.hemi.color.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAWN, dawn);
    this.hemi.groundColor.copy(HEMI_GROUND_NIGHT).lerp(HEMI_GROUND_DAWN, dawn);
    this.hemi.intensity = lerp(0.6, 0.45, dawn);

    /* where the flower looks: up at the coming sun, then at the visitor */
    const sunFlat = this.v2.set(Math.sin(SUN_AZIMUTH * DEG), 0, Math.cos(SUN_AZIMUTH * DEG));
    // the young bud points up and leans a little toward the camera, so its shape reads
    const toCam = new Vector3().subVectors(cam.position, head).setY(0).normalize();
    const budLook = this.v1.copy(sunFlat).multiplyScalar(0.2).addScaledVector(toCam, 0.55).add(new Vector3(0, 1, 0)).normalize();
    const sunLook = sunFlat.clone().add(new Vector3(0, 0.3, 0)).normalize();
    const look = budLook.lerp(sunLook, smooth(0.18, 0.32, p)).normalize().multiplyScalar(8).add(head);
    const viewer = cam.position.clone().addScaledVector(right, f.pointer.x * 1.6).addScaledVector(up, f.pointer.y * 1.0);
    this.faceTarget.copy(look).lerp(viewer, s.faceViewer);

    const camFwd = this.v3.copy(back).negate();
    this.hero.update({
      time,
      dt,
      stem: s.stem,
      head: s.head,
      bracts: s.bracts,
      leaves: s.leaves,
      seeds: s.seeds,
      lattice: s.lattice,
      angleGuide: s.angleGuide,
      bloom: s.bloom,
      opening: s.openingAlpha,
      night: s.night,
      faceTarget: this.faceTarget,
      backlight: sunUp * Math.max(0, camFwd.dot(sunDir)),
      glow: lerp(0.35, 1, smooth(0.4, 0.9, p)),
      reduced: this.reduced,
      snap: this.snap,
    });
    this.halo.update(ambient, smooth(0.86, 0.97, p));

    /* the lake, its lights and the meadow */
    const wave = smooth(0.8, 0.95, p);
    this.lake.uniforms.uRings.value = 1;
    this.lake.uniforms.uPool.value = Math.max(s.openingAlpha * 0.12, smooth(0.7, 0.95, p) * 0.6);
    const seedFrac = clamp(s.seeds / SEED_COUNT);
    const spiralOn = Math.max(Math.pow(seedFrac, 0.6), smooth(0.76, 0.9, p));
    this.spiral.update(ambient, spiralOn * this.spiral.count, dawn, wave, this.dpr);
    this.meadow.update(smooth(0.6, 0.9, p), smooth(0.74, 0.92, p), s.faceViewer, lerp(0.4, 1, smooth(0.7, 0.9, p)), wave, sunFlat);

    /* floating light; the motes part around the cursor */
    if (f.cursor && !this.reduced) {
      const kk = this.snap ? 1 : 1 - Math.exp(-dt * 8);
      if (this.cursorNdc.x > 5) this.cursorNdc.set(f.cursor.x, f.cursor.y);
      else this.cursorNdc.lerp(new Vector2(f.cursor.x, f.cursor.y), kk);
    } else this.cursorNdc.set(9, 9);
    this.fx.update({
      time: ambient,
      dawn,
      motes: 1,
      vortex: smooth(0.8, 0.95, p),
      pixelRatio: this.dpr,
      pointer: this.cursorNdc,
      aspect,
    });
    this.post.update(time);
    this.post.composer.render(dt);
    this.ready = true;
  }

  dispose() {
    this.disposers.forEach((d) => d());
    this.envTarget?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
