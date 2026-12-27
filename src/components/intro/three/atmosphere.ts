import { Vector3 } from "three";

/**
 * One sky for everything. The dome, the mirror lake, the glowing meadow and
 * the image-based lighting all evaluate the same GLSL, from the same
 * uniforms, so colours meet exactly at the horizon.
 *
 * All colours are linear HDR: values above 1 bloom.
 */
export const atmosphere = {
  uSunDir: { value: new Vector3(0, -0.2, -1).normalize() },
  uNight: { value: 1 }, // 1 = deep night
  uDawn: { value: 0 }, // 0 = night palette, 1 = full sunrise palette
  uSunUp: { value: 0 }, // sun disc, rays and halo
  uAurora: { value: 1 },
  uTime: { value: 0 },
  uBlaze: { value: 0 }, // 0..1 the sun at full strength, after the flower bursts open
};

export const NOISE_GLSL = /* glsl */ `
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
               mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return s;
  }
`;

export const SKY_GLSL = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uNight;
  uniform float uDawn;
  uniform float uSunUp;
  uniform float uAurora;
  uniform float uTime;
  uniform float uBlaze;
  ${NOISE_GLSL}

  float towardSun(vec3 d) {
    return dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz + 1e-5));
  }

  /* gradient: indigo night → royal blue, magenta and molten coral at sunrise */
  vec3 skyBase(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 zen = mix(vec3(0.002, 0.002, 0.02), vec3(0.008, 0.01, 0.085), uDawn);
    vec3 mid = mix(vec3(0.014, 0.008, 0.07), vec3(0.16, 0.012, 0.19), uDawn);
    vec3 hor = mix(vec3(0.06, 0.022, 0.15), vec3(0.85, 0.12, 0.09), uDawn);
    vec3 c = mix(hor, mid, smoothstep(0.0, 0.16, h));
    c = mix(c, zen, smoothstep(0.12, 0.6, h));
    float t = towardSun(d);
    float band = exp(-h * 9.0);
    c += vec3(1.2, 0.42, 0.06) * pow(max(t, 0.0), 6.0) * band * uDawn;
    c += vec3(0.7, 0.28, 0.05) * pow(max(t, 0.0), 14.0) * exp(-h * 7.0) * uBlaze;
    c += vec3(0.16, 0.02, 0.3) * pow(max(-t, 0.0), 2.0) * band * uDawn;
    c += vec3(0.12, 0.03, 0.16) * pow(max(t, 0.0), 3.0) * band * (1.0 - uDawn) * (1.0 - 0.6 * uNight);
    return c;
  }

  /* the sun: disc, glow, three thin halo rings and slowly turning rays; it blazes once the flower has burst */
  vec3 sunTerm(vec3 d) {
    float cs = dot(d, uSunDir);
    float ang = acos(clamp(cs, -1.0, 1.0));
    float bl = uBlaze * uSunUp;
    vec3 col = vec3(1.0, 0.36, 0.08) * exp(-ang * 4.5) * 0.55 * uDawn;
    col += vec3(1.0, 0.46, 0.1) * exp(-ang * 3.5) * 0.1 * bl;
    col += vec3(1.7, 0.8, 0.28) * exp(-ang * 16.0) * (0.62 + 0.3 * bl) * uSunUp;
    col += vec3(2.6, 1.7, 0.75) * exp(-ang * 70.0) * 0.8 * bl;
    col += vec3(6.0, 3.9, 1.8) * (1.0 + 0.4 * bl) * smoothstep(0.024 + 0.004 * bl, 0.0205 + 0.003 * bl, ang) * uSunUp;
    float rings = exp(-pow((ang - 0.108) / 0.0032, 2.0)) * 0.5
                + exp(-pow((ang - 0.168) / 0.0019, 2.0)) * 0.32
                + exp(-pow((ang - 0.384) / 0.0055, 2.0)) * 0.22;
    col += vec3(1.6, 1.0, 0.55) * rings * 0.8 * uSunUp * smoothstep(-0.02, 0.04, d.y);
    vec3 t1 = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0)));
    vec3 t2 = cross(t1, uSunDir);
    float a = atan(dot(d, t2), dot(d, t1));
    vec2 cs2 = vec2(cos(a), sin(a));
    float r = vnoise(cs2 * 7.0 + uTime * 0.06) * vnoise(cs2 * 19.0 - uTime * 0.09 + 4.0);
    col += vec3(1.4, 0.6, 0.2) * pow(r, 2.2) * exp(-ang * 5.0) * (1.0 + 0.8 * bl) * uSunUp * step(0.0, cs);
    return col;
  }

  /* aurora: three slow curtains, teal → violet → rose */
  vec3 aurora(vec3 d) {
    if (d.y < 0.03) return vec3(0.0);
    vec2 p = d.xz / (d.y + 0.3);
    float t = uTime * 0.035;
    vec3 acc = vec3(0.0);
    #ifdef LOW
    const int LAYERS = 2;
    #else
    const int LAYERS = 3;
    #endif
    for (int i = 0; i < LAYERS; i++) {
      float fi = float(i);
      vec2 q = p * (0.5 + fi * 0.12) + vec2(fi * 2.7, t * (1.0 + fi * 0.4));
      float bend = fbm(q * 0.6 + vec2(t, -t));
      float curtain = vnoise(vec2(q.x * 1.3 + bend * 2.2, q.y * 0.35 + fi));
      float ribbon = exp(-pow((curtain - 0.55) * 8.0, 2.0));
      float streak = 0.55 + 0.45 * vnoise(vec2(q.x * 26.0 + bend * 9.0, t * 3.0 + fi));
      vec3 col = fi < 0.5 ? vec3(0.05, 1.0, 0.72) : fi < 1.5 ? vec3(0.42, 0.22, 1.0) : vec3(1.0, 0.2, 0.62);
      acc += col * ribbon * streak * (0.32 - fi * 0.06);
    }
    return acc * smoothstep(0.03, 0.22, d.y) * (1.0 - smoothstep(0.5, 0.92, d.y));
  }

  float stars(vec3 d) {
    vec2 uv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0))) * (170.0 / 3.14159);
    vec2 cell = floor(uv);
    float h = hash12(cell);
    if (h < 0.962) return 0.0;
    vec2 o = vec2(hash12(cell + 7.1), hash12(cell + 3.3)) - 0.5;
    float dd = length(fract(uv) - 0.5 - o * 0.6);
    float tw = 0.55 + 0.45 * sin(uTime * (1.0 + h * 5.0) + h * 91.0);
    return smoothstep(0.09, 0.0, dd) * tw * (0.6 + (h - 0.962) * 60.0);
  }

  /* thin streaks of cloud along the horizon, lit coral and gold from below */
  vec4 clouds(vec3 d) {
    if (d.y <= 0.0) return vec4(0.0);
    vec2 p = d.xz / (d.y + 0.06);
    float n = fbm(p * vec2(0.16, 0.5) + vec2(uTime * 0.006, 0.0));
    float m = smoothstep(0.58, 0.78, n) * smoothstep(0.004, 0.05, d.y) * (1.0 - smoothstep(0.1, 0.26, d.y));
    float t = max(towardSun(d), 0.0);
    vec3 under = mix(vec3(0.01, 0.006, 0.03), vec3(0.14, 0.012, 0.11), uDawn);
    float edge = smoothstep(0.58, 0.66, n) * (1.0 - smoothstep(0.66, 0.8, n));
    vec3 lit = vec3(1.9, 0.7, 0.18) * pow(t, 6.0) * uDawn;
    return vec4(under + lit * (0.25 + edge * 1.6), m * 0.8);
  }

  vec3 skyFull(vec3 d) {
    vec3 c = skyBase(d);
    c += aurora(d) * uAurora;
    c += vec3(0.9, 0.93, 1.0) * stars(d) * (1.0 - 0.85 * uDawn) * smoothstep(0.0, 0.12, d.y);
    vec4 cl = clouds(d);
    c = mix(c, cl.rgb, cl.a);
    c += sunTerm(d) * (1.0 - cl.a * 0.6);
    return c;
  }

  /* cheaper version for reflections without a mirror camera, and for haze */
  vec3 skyHaze(vec3 d) {
    float ang = acos(clamp(dot(d, uSunDir), -1.0, 1.0));
    return skyBase(d) + vec3(1.0, 0.36, 0.08) * exp(-ang * 4.5) * 0.55 * uDawn + vec3(1.0, 0.46, 0.1) * exp(-ang * 3.5) * 0.1 * uBlaze * uSunUp;
  }
`;
