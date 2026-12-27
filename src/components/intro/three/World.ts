import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { clamp, lerp, smooth, track, type SceneState } from "../timeline";
import { createField } from "./field";
import { createFx } from "./fx";
import { createGrass } from "./grass";
import { HeroSunflower } from "./hero";
import { terrainHeight } from "./noise";
import { createPost } from "./post";
import { SkyRig } from "./sky";
import { createTerrain } from "./terrain";
import { glowTexture, leafTexture } from "./textures";
import { windUniforms } from "./wind";

const SUN_LOW = new Color("#ff5e1a");
const SUN_HIGH = new Color("#ffb873");
const HEMI_NIGHT = new Color("#26355e");
const HEMI_DAY = new Color("#9fb3d6");
const GROUND_NIGHT = new Color("#14120c");
const GROUND_DAY = new Color("#3a3020");

/**
 * Where the sun rises (degrees from +z toward +x): behind the first-view
 * camera, so the field and the flower face the visitor in warm, low light
 * while the path leads away toward the pink western sky.
 */
export const SUN_AZIMUTH = 15;

export interface WorldFrame {
  p: number;
  s: SceneState;
  time: number;
  dt: number;
  pointer: { x: number; y: number }; // −1..1, already smoothed
}

type Key = [p: number, az: number, el: number, dist: number, sx: number, sy: number];

/**
 * Camera path, as orbits around the flower head: azimuth/elevation in
 * degrees, distance in metres, and a lens shift (sx, sy in screen units)
 * that places the flower left or right of the text panels without
 * distorting perspective.
 */
const DESKTOP: Key[] = [
  [0.0, 200, 9, 0.32, 0, 0.26], // the seed, low against the starlit sky
  [0.065, 205, 11, 0.38, 0, 0.26],
  [0.12, 214, 6, 0.95, 0.34, 0.04],
  [0.235, 226, 5, 1.5, 0.34, 0.02],
  [0.275, 196, 3, 2.0, -0.34, 0.02], // looking into the dawn glow, the flower in silhouette
  [0.405, 206, 5, 2.2, -0.34, 0.02],
  [0.445, 30, 9, 0.78, 0.32, 0.0], // macro: the seed head, face to face
  [0.575, 20, 7, 0.7, 0.32, 0.0],
  [0.615, 84, 8, 2.3, -0.34, -0.02],
  [0.745, 74, 9, 2.5, -0.34, 0.0],
  [0.8, 6, 6, 2.25, 0.05, 0.02],
  [0.88, -2, 5, 2.45, 0.06, 0.02],
  [0.975, -16, 3.5, 2.65, 0.38, 0.03],
  [1.0, -18, 3.5, 2.7, 0.38, 0.03],
];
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

export class World {
  renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(36, 1, 0.01, 3000);
  private skyRig = new SkyRig();
  private hero: HeroSunflower;
  private sun = new DirectionalLight("#ffb070", 0);
  private moon = new DirectionalLight("#9fb2e6", 0);
  /** Before sunrise the bright eastern sky itself lights whatever faces it. */
  private dawnFill = new DirectionalLight("#ff9f86", 0);
  private hemi = new HemisphereLight("#2a3a66", "#1d1a12", 0.3);
  private pmrem: PMREMGenerator;
  private envScene = new Scene();
  private envSky = new Sky();
  private envTarget: WebGLRenderTarget | null = null;
  private lastEnvElevation = -999;
  private post: ReturnType<typeof createPost>;
  private fx: ReturnType<typeof createFx>;
  private disposers: (() => void)[] = [];
  private target = new Vector3(0, 0.02, 0);
  private w = 1;
  private h = 1;
  private dpr = 1;
  private maxDpr = 1;
  private frameTimes: number[] = [];
  private faceTarget = new Vector3(0, 1, 5);
  private tmp = new Vector3();
  private tmp2 = new Vector3();
  private fogNight = new Color("#060a14");
  private fogDawn = new Color("#4e3f55");
  private fogDay = new Color("#c9a487");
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
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, opts.low ? 1.5 : 1.75);
    this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr);

    const sc = this.scene;
    sc.fog = new FogExp2("#060a14", 0.003);
    sc.add(this.skyRig.group);

    /* lights */
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(opts.low ? 1024 : 2048);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -3.2;
    cam.right = cam.top = 3.2;
    cam.near = 1;
    cam.far = 80;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.sun.target.position.set(0, 0.9, 0);
    sc.add(this.sun, this.sun.target, this.moon, this.hemi, this.dawnFill);
    this.moon.position.set(-12, 22, 14);

    /* environment lighting from the sky itself */
    this.pmrem = new PMREMGenerator(this.renderer);
    this.envSky.scale.setScalar(1000);
    this.envSky.material.uniforms.showSunDisc.value = 0;
    this.envSky.material.uniforms.cloudCoverage.value = 0;
    this.envScene.add(this.envSky);

    /* world */
    const terrain = createTerrain(opts.low);
    sc.add(terrain.group);
    this.disposers.push(terrain.dispose);

    const leafTex = leafTexture();
    const field = createField(leafTex, (SUN_AZIMUTH * Math.PI) / 180, opts.low);
    sc.add(field.group);
    this.disposers.push(field.dispose, () => leafTex.dispose());

    const grass = createGrass(opts.low);
    sc.add(grass.mesh);
    this.disposers.push(grass.dispose);

    this.hero = new HeroSunflower(opts.mono);
    sc.add(this.hero.group);
    this.disposers.push(() => this.hero.dispose());

    const glow = glowTexture();
    this.fx = createFx(glow, opts.low);
    sc.add(this.fx.fireflies, this.fx.dust);
    this.disposers.push(this.fx.dispose, () => glow.dispose());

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
    this.camera.aspect = this.w / this.h;
  }

  private lastEnvTime = -1;
  /** Re-bake image-based lighting from the sky, at most 4×/s and only once the sky carries light. */
  private refreshEnvironment(elevation: number, time: number) {
    if (elevation < -7.5 && this.envTarget) return;
    if (Math.abs(elevation - this.lastEnvElevation) < 0.5 || time - this.lastEnvTime < 0.25) return;
    this.lastEnvElevation = elevation;
    this.lastEnvTime = time;
    this.envSky.material.uniforms.sunPosition.value.copy(this.skyRig.sunDir);
    const old = this.envTarget;
    this.envTarget = this.pmrem.fromScene(this.envScene, 0, 0.1, 2000);
    this.scene.environment = this.envTarget.texture;
    old?.dispose();
  }

  frame(f: WorldFrame) {
    const { p, s, time, dt } = f;
    const mobile = this.w < 1024;
    const day = 1 - s.night;

    /* adaptive resolution: step down if frames are slow */
    this.frameTimes.push(dt);
    if (this.frameTimes.length >= 90) {
      const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.frameTimes.length = 0;
      if (avg > 1 / 38 && this.dpr > 0.7) {
        this.dpr = Math.max(0.7, this.dpr * 0.85);
        this.renderer.setPixelRatio(this.dpr);
        this.post.setSize(this.w, this.h, this.dpr);
      }
    }

    /* sky and light for this moment of the dawn */
    const elev = s.sunElevation;
    this.skyRig.update(elev, SUN_AZIMUTH, s.night, time, this.dpr);
    const sunDir = this.skyRig.sunDir;
    this.refreshEnvironment(elev, time);
    this.scene.environmentIntensity = lerp(0.0, 0.95, smooth(-7, 3, elev));
    const sunUp = smooth(-1.5, 4.5, elev);
    this.sun.intensity = 3.0 * sunUp;
    this.sun.color.copy(SUN_LOW).lerp(SUN_HIGH, smooth(0, 6, elev));
    this.sun.position.copy(this.sun.target.position).addScaledVector(sunDir, 30);
    this.sun.castShadow = sunUp > 0.02;
    this.moon.intensity = 1.7 * s.night;
    const twilight = smooth(-13, -4, elev) * (1 - smooth(0, 4, elev));
    this.dawnFill.intensity = 2.3 * twilight;
    this.dawnFill.position.set(Math.sin((SUN_AZIMUTH * Math.PI) / 180) * 20, 4, Math.cos((SUN_AZIMUTH * Math.PI) / 180) * 20);
    this.hemi.color.copy(HEMI_NIGHT).lerp(HEMI_DAY, day);
    this.hemi.groundColor.copy(GROUND_NIGHT).lerp(GROUND_DAY, day);
    this.hemi.intensity = lerp(0.85, 0.3, day);
    const fog = this.scene.fog as FogExp2;
    fog.color.copy(this.fogNight).lerp(this.fogDawn, smooth(0.25, 0.65, p)).lerp(this.fogDay, smooth(0.7, 0.95, p));
    this.renderer.toneMappingExposure = track(p, [
      [0, 1.45],
      [0.4, 1.3],
      [0.65, 0.95],
      [0.82, 0.68],
      [1, 0.74],
    ]);
    windUniforms.uTime.value = time;
    windUniforms.uWind.value = this.reduced ? 0.25 : 1;

    /* camera on its path, with a little parallax from the pointer */
    const keys = mobile ? MOBILE : DESKTOP;
    const k = (i: number) => track(p, keys.map((key) => [key[0], key[i]] as [number, number]));
    const fvMix = s.fv;
    const az = ((k(1) + f.pointer.x * lerp(2.5, 7, fvMix)) * Math.PI) / 180;
    const el = ((k(2) + f.pointer.y * lerp(1.2, 3, fvMix)) * Math.PI) / 180;
    const dist = k(3);
    const follow = 1 - Math.exp(-dt * 5);
    const head = this.hero.headCenter;
    this.tmp.set(head.x, Math.max(0.015, head.y), head.z);
    this.target.lerp(this.tmp, p < 0.01 || this.snap ? 1 : follow);
    const cam = this.camera;
    cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(this.target);
    cam.position.y = Math.max(cam.position.y, terrainHeight(cam.position.x, cam.position.z) + 0.07);
    cam.lookAt(this.target);
    const aspect = this.w / this.h;
    cam.fov = aspect < 1 ? clamp((2 * Math.atan(Math.tan((24 * Math.PI) / 180) / aspect) * 180) / Math.PI, 40, 64) : 36;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -k(4);
    cam.projectionMatrix.elements[9] = -k(5);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();

    /* where the flower looks: up at the coming sun, then at the visitor */
    const sunFlat = this.tmp2.set(Math.sin((SUN_AZIMUTH * Math.PI) / 180), 0, Math.cos((SUN_AZIMUTH * Math.PI) / 180));
    // the young bud points up and leans a little toward the camera, so its shape reads
    const toCam = new Vector3().subVectors(cam.position, head).setY(0).normalize();
    const budLook = this.tmp.copy(sunFlat).multiplyScalar(0.2).addScaledVector(toCam, 0.55).add(new Vector3(0, 1, 0)).normalize();
    const sunLook = sunFlat.clone().add(new Vector3(0, 0.3, 0)).normalize();
    const look = budLook.lerp(sunLook, smooth(0.18, 0.32, p)).normalize().multiplyScalar(8).add(head);
    const right = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const viewer = cam.position.clone().addScaledVector(right, f.pointer.x * 1.6).addScaledVector(up, f.pointer.y * 1.0);
    this.faceTarget.copy(look).lerp(viewer, s.faceViewer);

    const camFwd = new Vector3().setFromMatrixColumn(cam.matrixWorld, 2).negate();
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
      reduced: this.reduced,
      snap: this.snap,
    });

    this.fx.update(time, s.night, 0.4 * day * smooth(0.7, 0.9, p), this.dpr);
    this.post.update(time);
    this.post.composer.render(dt);
    this.ready = true;
  }

  dispose() {
    this.disposers.forEach((d) => d());
    this.skyRig.dispose();
    this.envSky.dispose();
    this.envTarget?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
