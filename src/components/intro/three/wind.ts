import type { Material } from "three";

/** One uniform object shared by every swaying material, updated once a frame. */
export const windUniforms = {
  uTime: { value: 0 },
  uWind: { value: 1 },
};

const WIND_GLSL = /* glsl */ `
uniform float uTime;
uniform float uWind;
vec2 windAt(vec2 p) {
  float t = uTime;
  float gust = 0.55 + 0.45 * sin(t * 0.31 + p.x * 0.021 - p.y * 0.017);
  float w = sin(t * 1.05 + p.x * 0.19 + p.y * 0.07) * 0.6 + sin(t * 2.31 + p.x * 0.53 - p.y * 0.37) * 0.22;
  return vec2(w, w * 0.45 + 0.15) * gust * uWind;
}
`;

/**
 * Bends a material's vertices with the wind in world space.
 * `height`: how tall the object is (the sway grows towards the top).
 * `amount`: metres of sway at the top. `rigid`: move every vertex the same
 * (for flower heads riding on a stem).
 */
export function applyWind(material: Material, opts: { height: number; amount: number; rigid?: boolean }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWind = windUniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${WIND_GLSL}`)
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        vec3 origin = vec3(0.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          origin = instanceMatrix[3].xyz;
        #endif
        vec4 worldPos = modelMatrix * mvPosition;
        vec3 worldOrigin = (modelMatrix * vec4(origin, 1.0)).xyz;
        float h = ${opts.rigid ? "1.0" : `clamp((worldPos.y - worldOrigin.y) / ${opts.height.toFixed(3)}, 0.0, 1.0)`};
        vec2 sway = windAt(worldOrigin.xz) * ${opts.amount.toFixed(3)} * h * h;
        worldPos.xz += sway;
        worldPos.y -= dot(sway, sway) * 0.35;
        mvPosition = viewMatrix * worldPos;
        gl_Position = projectionMatrix * mvPosition;
        `,
      );
  };
  // Distinct program per wind setting.
  material.customProgramCacheKey = () => `wind-${opts.height}-${opts.amount}-${opts.rigid ? 1 : 0}`;
}
