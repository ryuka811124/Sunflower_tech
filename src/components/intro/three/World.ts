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
import { BURST_P, IGNITE_P, SEED_COUNT, clamp, lerp, smooth, track, type SceneState } from "../timeline";
import { atmosphere } from "./atmosphere";
import { createBlueprint } from "./blueprint";
import { createBurst } from "./burst";
import { createFx } from "./fx";
import { createHalo } from "./halo";
import { HEAD_R, HeroSunflower, INHALE, spring } from "./hero";
import { createLake } from "./lake";
import { createMeadow } from "./meadow";
import { createPost } from "./post";
import { SkyDome } from "./sky";
import { createSpiral } from "./spiral";

/**
 * Where the sun rises (degrees from +z toward +x). In the first view it
 * stands just behind the flower's upper petals, so its light pours between
 * them, while a warm key light from the visitor's side lights the face.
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
 * in metres, and a lens shift (sx, sy in screen units; positive moves the
 * scene right / up) that places the flower beside the text panels without
 * distorting perspective.
 */
const DESKTOP_REL: Key[] = [
  [0.0, 186, 6, 0.36, 0, 0.24], // the seed on black water, lit from beneath
  [0.05, 190, 8, 0.4, 0, 0.24],
  [0.08, 193, 9, 0.5, 0, 0.2], // it erupts with light
  [0.12, 199, 6, 0.95, 0.34, 0.04],
  [0.235, 211, 5, 1.5, 0.34, 0.02],
  [0.275, 181, 3, 2.0, -0.34, 0.02], // into the dawn glow
  [0.405, 191, 5, 2.2, -0.34, 0.02],
  [0.445, 30, 30, 2.3, 0.32, 0.02], // from above: the golden-angle blueprint round the bud
  [0.575, 10, 24, 2.1, 0.32, 0.0],
  [0.615, 70, 7, 1.7, -0.32, 0.0], // close on the bud as it gathers light
  [0.745, 30, 4, 1.2, -0.08, 0.0],
  [0.772, 22, 3, 1.25, 0, 0.0], // the burst, face on
  [0.8, 70, 4, 1.9, 0, 0.02],
  [0.88, 160, 3, 2.7, 0, 0.08], // round to face the sunrise
  [0.975, 180, 1.5, 3.1, 0, 0.12],
  [1.0, 180.5, 1.5, 3.12, 0, 0.12],
];
const DESKTOP: Key[] = DESKTOP_REL.map(([p, az, ...rest]) => [p, az + SUN_AZIMUTH, ...rest]);
const MOBILE: Key[] = DESKTOP.map(([p, az, el, d, , sy]) => {
  if (p < 0.1) return [p, az, el, d * 1.15, 0, sy + 0.06];
  if (p >= 0.97) return [p, az, el, d * 0.75, 0, 0.06];
  if (p >= 0.76) return [p, az, el, d * 1.3, 0, 0.12];
  return [p, az, el, d * 1.35, 0, 0.42];
});

export interface WorldOptions {
  low: boolean;
  /** Follow the camera path with no easing (used for automated screenshots). */
  snap?: boolean;
  /** Freeze the seed's eruption and the burst at this many seconds (screenshots). */
  fxTime?: number;
  mono: string;
  reduced: boolean;
}

/**
 * A moment that plays on its own clock once scrolling passes it, so it
 * always runs at full speed, and rewinds when scrolling goes back.
 */
class Moment {
  t = 0;
  armed = false;
  constructor(
    private on: number,
    private off: number,
  ) {}
  update(p: number, dt: number, first: boolean, reduced: boolean, freeze?: number) {
    if (!this.armed && p >= this.on) {
      this.armed = true;
      // arriving from elsewhere (a reload, a jump): it has already happened
      if (reduced || (first && p > this.on + 0.02)) this.t = 10;
    } else if (this.armed && p < this.off) {
      this.armed = false;
      this.t = Math.min(this.t, 1.2);
    }
    if (this.armed) this.t = reduced ? 10 : Math.min(10, this.t + dt);
    else this.t = reduced ? 0 : Math.max(0, this.t - dt * 1.5);
    if (freeze !== undefined && this.armed) this.t = freeze;
  }
}

/** A flash: rises in `rise` seconds, fades over `fall`. */
const flashEnv = (t: number, rise: number, fall: number) => (t < 0 ? 0 : (1 - Math.exp(-t / rise)) * Math.exp(-t / fall));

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
  /** where the sun is on screen (0..1, y up) and how visible it is, for the DOM wordmark */
  sunScreen = { x: 0.5, y: 0.6, vis: 0 };
  /** where the flower head is on screen (0..1, y up) and its radius (fraction of the width), for the petals of the wordmark */
  headScreen = { x: 0.5, y: 0.5, vis: 0, r: 0.08 };
  private hv = new Vector3();
  private scene = new Scene();
  private camera = new PerspectiveCamera(36, 1, 0.05, 3000);
  private sky: SkyDome;
  private hero: HeroSunflower;
  private lake: ReturnType<typeof createLake>;
  private spiral: ReturnType<typeof createSpiral>;
  private meadow: ReturnType<typeof createMeadow>;
  private halo = createHalo();
  private burst: ReturnType<typeof createBurst>;
  private blueprint: ReturnType<typeof createBlueprint>;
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
  private lastEnv = { elev: -999, time: -999, blaze: 0 };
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
  private fxTime?: number;
  private ignite = new Moment(IGNITE_P, IGNITE_P - 0.015);
  private bloom = new Moment(BURST_P, BURST_P - 0.02);
  private lastTime = -1;
  private beat = 0;
  private gather = 0;
  private spin = 0;
  private kickAmt = 0;
  ready = false;

  /** read-only state for automated checks (?debug) */
  debugState() {
    const f = this.hero.facing;
    return { facing: [f.x, f.y, f.z], burst: this.bloom.t, ignite: this.ignite.t };
  }

  /** a breath of light (and the faintest shake), as each letter of the wordmark forms */
  kick(amount: number) {
    if (this.reduced) return;
    this.kickAmt = Math.min(1.6, this.kickAmt + amount);
  }

  constructor(canvas: HTMLCanvasElement, opts: WorldOptions) {
    this.low = opts.low;
    this.reduced = opts.reduced;
    this.snap = !!opts.snap;
    this.fxTime = opts.fxTime;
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

    this.hero = new HeroSunflower();
    sc.add(this.hero.group);
    this.hero.head.add(this.halo.group);
    this.disposers.push(() => this.hero.dispose(), this.halo.dispose);

    this.blueprint = createBlueprint(opts.mono);
    sc.add(this.blueprint.group);
    this.disposers.push(this.blueprint.dispose);

    this.burst = createBurst(opts.low);
    sc.add(this.burst.group);
    this.disposers.push(this.burst.dispose);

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
  private refreshEnvironment(elevation: number, blaze: number, time: number) {
    const moved = Math.abs(elevation - this.lastEnv.elev) + Math.abs(blaze - this.lastEnv.blaze) * 3;
    const age = time - this.lastEnv.time;
    if (this.envTarget && !(moved > 0.6 && age > 0.3) && age < 4) return;
    this.lastEnv = { elev: elevation, time, blaze };
    const old = this.envTarget;
    this.envTarget = this.pmrem.fromScene(this.envScene, 0, 0.1, 1000);
    this.scene.environment = this.envTarget.texture;
    old?.dispose();
  }

  /** screen position (0..1, y up) of a world point, and how far it is in view */
  private screenOf(v: Vector3, out: { x: number; y: number; vis: number }) {
    const cam = this.camera;
    const fwd = this.v3.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const facing = this.v2.copy(v).sub(cam.position).normalize().dot(fwd);
    this.v1.copy(v).project(cam);
    out.x = this.v1.x * 0.5 + 0.5;
    out.y = this.v1.y * 0.5 + 0.5;
    out.vis = smooth(0.2, 0.5, facing) * (1 - smooth(1.1, 1.6, Math.max(Math.abs(this.v1.x), Math.abs(this.v1.y))));
    return out;
  }

  frame(f: WorldFrame) {
    const { p, s, time, dt } = f;
    const mobile = this.w < 1024;
    const first = this.lastTime < 0;
    // real time between frames: the moments keep their pace even when frames are slow
    const rdt = first ? 0 : clamp(time - this.lastTime, 0, 0.25);
    this.lastTime = time;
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

    /* the two moments: the seed erupting, and the bud bursting */
    this.ignite.update(p, rdt, first, this.reduced, this.fxTime);
    this.bloom.update(p, rdt, first, this.reduced, this.fxTime);
    const ig = this.ignite.t;
    const ignFlash = this.ignite.armed ? flashEnv(ig, 0.04, 0.3) * 0.55 : 0;
    const seedFire = smooth(0, 0.35, ig);
    const bt = this.bloom.t;
    const openT = bt > 0 ? bt - INHALE : -1;
    const ft = openT; // seconds since the flash
    const budded = openT < 0;
    const inhale = bt > 0 && bt < INHALE ? smooth(0, INHALE, bt) : 0;
    const flash = this.bloom.armed ? Math.min(1, flashEnv(ft, 0.02, 0.13) * 1.5) : 0;
    const blaze = smooth(0, 1.4, ft);
    const after = clamp(ft / 2.6); // the world wakes behind the shockwave

    // the bud's heartbeat quickens as it charges
    const charge = s.charge;
    this.beat += rdt * lerp(0.7, 2.6, charge);
    const pulse = this.reduced ? 0.5 : Math.pow(0.5 + 0.5 * Math.sin(this.beat * Math.PI * 2), 4);
    this.gather += rdt * lerp(0.12, 0.55, charge);
    this.spin += rdt * (budded ? lerp(1, 16, charge) + inhale * 20 : lerp(16, 1, clamp(ft / 1.6)));
    this.kickAmt *= Math.exp(-rdt * 7);
    const kick = this.kickAmt;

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
    a.uBlaze.value = blaze;
    this.refreshEnvironment(elev, blaze, time);
    this.scene.environmentIntensity = lerp(0.55, 1.0, dawn) * (1 + 0.3 * blaze);
    this.renderer.toneMappingExposure =
      track(p, [
        [0, 1.25],
        [0.4, 1.15],
        [0.7, 0.95],
        [0.85, 0.85],
        [1, 0.9],
      ]) *
      (1 - 0.45 * inhale) *
      (1 + 0.2 * kick);

    /* camera on its path, with a little parallax from the pointer */
    const keys = mobile ? MOBILE : DESKTOP;
    const k = (i: number) => track(p, keys.map((key) => [key[0], key[i]] as [number, number]));
    const fvMix = s.fv;
    const az = (k(1) + f.pointer.x * lerp(2.5, 6, fvMix)) * DEG;
    const el = (k(2) + f.pointer.y * lerp(1.2, 2.5, fvMix)) * DEG;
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
    const right = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const back = new Vector3().setFromMatrixColumn(cam.matrixWorld, 2);
    // the burst, the seed's eruption and each letter of the wordmark shake the camera
    const shake = this.reduced
      ? 0
      : ((ft >= 0 && this.bloom.armed ? 0.016 * Math.exp(-ft * 4.5) : 0) + 0.004 * kick + 0.006 * ignFlash) * dist;
    if (shake > 1e-5) {
      cam.position
        .addScaledVector(right, (Math.sin(time * 53.1) + 0.6 * Math.sin(time * 31.7)) * shake)
        .addScaledVector(up, (Math.sin(time * 47.3 + 1.3) + 0.6 * Math.sin(time * 27.1)) * shake);
      cam.updateMatrixWorld();
    }
    this.sky.follow(cam.position);

    /* lights: rim from the sun, key from the visitor's side, sky and lake fill */
    const sunDir = a.uSunDir.value;
    this.rim.position.copy(head).addScaledVector(sunDir, 30);
    this.rim.target.position.copy(head);
    this.rim.color.copy(RIM_NIGHT).lerp(RIM_DAWN, dawn);
    this.rim.intensity = lerp(0.7, 3.2, sunUp) * (1 + 0.7 * blaze);
    this.key.position.copy(head).addScaledVector(right, -4).addScaledVector(up, 4.5).addScaledVector(back, 6);
    this.key.target.position.copy(head);
    this.key.color.copy(KEY_NIGHT).lerp(KEY_DAWN, dawn);
    this.key.intensity = lerp(1.1, 2.3, dawn) * (1 + 0.25 * blaze);
    this.hemi.color.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAWN, dawn);
    this.hemi.groundColor.copy(HEMI_GROUND_NIGHT).lerp(HEMI_GROUND_DAWN, dawn);
    this.hemi.intensity = lerp(0.6, 0.45, dawn);

    /* where the flower looks: up at the coming sun, at the camera as it charges, then at the visitor */
    const sunFlat = new Vector3(Math.sin(SUN_AZIMUTH * DEG), 0, Math.cos(SUN_AZIMUTH * DEG));
    // the young bud points up and leans a little toward the camera, so its shape reads
    const toCam = new Vector3().subVectors(cam.position, head).setY(0).normalize();
    const budLook = sunFlat.clone().multiplyScalar(0.2).addScaledVector(toCam, 0.55).add(new Vector3(0, 1, 0)).normalize();
    const sunLook = sunFlat.clone().add(new Vector3(0, 0.3, 0)).normalize();
    const burstLook = toCam.clone().add(new Vector3(0, 0.25, 0)).normalize();
    const look = budLook
      .lerp(sunLook, smooth(0.18, 0.32, p))
      .lerp(burstLook, smooth(0.6, 0.72, p))
      .normalize()
      .multiplyScalar(8)
      .add(head);
    const viewer = cam.position.clone().addScaledVector(right, f.pointer.x * 1.6).addScaledVector(up, f.pointer.y * 1.0);
    this.faceTarget.copy(look).lerp(viewer, s.faceViewer);

    const camFwd = back.clone().negate();
    this.hero.update({
      time,
      dt,
      stem: s.stem,
      head: s.head,
      leaves: s.leaves,
      seeds: s.seeds,
      openT,
      inhale,
      charge,
      pulse,
      uplight: s.uplight,
      ignite: seedFire,
      glow: lerp(0.35, 1, clamp(ft / 1.2)),
      backlight: sunUp * Math.max(0, camFwd.dot(sunDir)),
      life: smooth(0.85, 1, p) * clamp(ft - 1),
      faceTarget: this.faceTarget,
      reduced: this.reduced,
      snap: this.snap,
    });

    // the gold rings close in round the charging bud, then fly out at the burst
    const haloScale = budded ? lerp(1.5, 0.6, charge) * (1 - 0.12 * inhale) : 0.6 + 0.42 * spring(ft / 0.9);
    const haloAmt = budded ? charge * 0.9 : lerp(1, 0.45, smooth(0.88, 0.98, p));
    this.halo.update(this.spin, haloAmt, haloScale);

    /* the light: beam, star, gathering sparks, explosion */
    const seedVisible = 1 - smooth(0, 0.05, s.stem);
    let star = Math.max(seedFire * seedVisible, (1 - seedVisible) * lerp(0.24, 0.12, smooth(0.15, 0.4, p)));
    let starSize = seedVisible > 0.5 ? 0.05 + ignFlash * 0.12 : 0.12;
    let spike = seedVisible > 0.5 ? 1 : 0.5;
    if (budded) {
      star += charge * (0.25 + 0.65 * pulse) + inhale * 1.6;
      starSize += charge * 0.1 + inhale * 0.08;
      spike = Math.max(spike, 0.5 + 0.5 * charge);
    } else {
      star = flash * 2 + Math.exp(-ft * 3) * 0.8;
      starSize = 0.25 + 0.5 * (1 - Math.exp(-ft * 6));
      spike = 1;
    }
    star += ignFlash * 2.5;
    this.burst.update({
      time: ambient,
      pixelRatio: this.dpr,
      seed: this.hero.seedPosition,
      uplight: s.uplight,
      core: this.hero.core,
      star,
      starSize,
      starSpike: spike,
      head,
      forward: this.hero.facing,
      charge: budded ? charge : 0,
      chargePhase: this.gather,
      burstT: budded ? -1 : ft,
    });

    this.blueprint.update({
      time: ambient,
      amount: s.lattice,
      angle: s.angleGuide,
      pixelRatio: this.dpr,
      x: head.x,
      y: head.y - 0.16,
      z: head.z,
    });

    /* the lake, its lights and the meadow */
    const wave = smooth(0.8, 0.95, p);
    this.lake.uniforms.uRings.value = 1;
    this.lake.uniforms.uPool.value = Math.max(seedFire * seedVisible * 0.12, blaze * 0.6);
    this.lake.uniforms.uUplight.value = s.uplight;
    (this.lake.uniforms.uShock.value as Vector2).set(Math.max(0, ft) * 9, this.bloom.armed && ft >= 0 ? Math.exp(-ft * 0.6) : 0);
    const seedFrac = clamp(s.seeds / SEED_COUNT);
    const spiralOn = Math.max(Math.pow(seedFrac, 0.6), after);
    this.spiral.update(ambient, spiralOn * this.spiral.count, dawn, wave, this.dpr);
    this.meadow.update(after, clamp((ft - 0.4) / 2.2), s.faceViewer, lerp(0.4, 1, after), wave, sunFlat);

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
      vortex: clamp((ft - 0.4) / 1.6),
      pixelRatio: this.dpr,
      pointer: this.cursorNdc,
      aspect,
    });

    /* light shafts from the seed, the bud, then the sun */
    const coreS = this.screenOf(this.hero.core, { x: 0, y: 0, vis: 0 });
    const sunS = this.screenOf(this.v3.copy(cam.position).addScaledVector(sunDir, 500).clone(), this.sunScreen);
    this.screenOf(this.hero.headCenter, this.headScreen);
    const hx = this.headScreen.x;
    this.hv.set(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(HEAD_R * 1.9 * this.hero.head.scale.x).add(this.hero.headCenter).project(cam);
    this.headScreen.r = Math.abs(this.hv.x * 0.5 + 0.5 - hx);
    const toSun = smooth(0.82, 0.95, p) * (budded ? 0 : 1);
    const rays = this.post.rays;
    rays.center.set(lerp(coreS.x, sunS.x, toSun), lerp(coreS.y, sunS.y, toSun));
    const fromCore =
      seedFire * seedVisible * 0.9 +
      ignFlash * 1 +
      (1 - seedVisible) * 0.12 +
      (budded ? charge * (0.25 + 0.4 * pulse) + inhale * 1.2 : flash * 1.5 + Math.exp(-ft * 2.5) * 0.5);
    rays.strength = (fromCore * 0.6 * coreS.vis * (1 - toSun) + blaze * sunUp * sunS.vis * 0.35 * toSun) * (1 + 0.6 * kick);
    rays.enabled = rays.strength > 0.01;

    /* flash, shockwave, bloom and streaks */
    const fin = this.post.finish;
    fin.uFlash.value = Math.min(1, flash + ignFlash * 0.5);
    fin.uFlashCenter.value.set(coreS.x, coreS.y);
    fin.uShock.value.set(coreS.x, coreS.y, Math.max(0, ft) * 1.25, this.bloom.armed && ft >= 0 ? Math.exp(-ft * 2.2) : 0);
    // the first view is lit by the sun and its shafts; the bloom steps back so the petals keep their colour
    this.post.bloom.strength = (this.low ? 0.28 : 0.3) * (1 - 0.45 * toSun * blaze) + flash * 0.6 + ignFlash * 0.4 + 0.12 * kick;
    this.post.streak.strength = 0.4 + flash * 1.6 + ignFlash * 1.0 + 0.2 * blaze * toSun;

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
