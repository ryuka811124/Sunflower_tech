import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { rng } from "../timeline";
import { fbm, terrainHeight } from "./noise";
import { fieldGroundTexture, nearGroundTexture, softDiscTexture } from "./textures";

/** Planted area (rows of sunflowers) and the grass path through it, in metres. */
export const FIELD = { xHalf: 28, zNear: 22, zFar: -56, path: 1.9 };
export const inClearing = (x: number, z: number) => Math.abs(x) < 3.8 && z > -3.2 && z < 8;
export const onPath = (x: number) => Math.abs(x) < FIELD.path;

/**
 * A ground mesh whose vertices are dense near the flower and sparse at the
 * horizon, so detail goes where the camera looks.
 */
function groundGeometry(size: number, segs: number) {
  const pos = new Float32Array((segs + 1) * (segs + 1) * 3);
  const idx: number[] = [];
  const warp = (u: number) => Math.sign(u) * Math.pow(Math.abs(u), 2.2) * size;
  for (let i = 0; i <= segs; i++) {
    for (let j = 0; j <= segs; j++) {
      const x = warp((j / segs) * 2 - 1);
      const z = warp((i / segs) * 2 - 1);
      const k = (i * (segs + 1) + j) * 3;
      pos[k] = x;
      pos[k + 1] = terrainHeight(x, z);
      pos[k + 2] = z;
      if (i < segs && j < segs) {
        const a = i * (segs + 1) + j;
        const b = a + segs + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array((segs + 1) * (segs + 1) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function createTerrain(low: boolean) {
  const group = new Group();
  const farTex = fieldGroundTexture();
  const nearTex = nearGroundTexture();

  const mat = new MeshStandardMaterial({ map: farTex, roughness: 0.96, metalness: 0 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.nearMap = { value: nearTex };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWorldXZ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWorldXZ = (modelMatrix * vec4(transformed, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vWorldXZ;\nuniform sampler2D nearMap;")
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        vec2 wp = vWorldXZ;
        vec3 farC = texture2D(map, wp * 0.88).rgb;
        vec3 nearC = texture2D(nearMap, wp * 0.42).rgb;
        float inRows = (1.0 - smoothstep(${FIELD.xHalf - 2}.0, ${FIELD.xHalf + 2}.0, abs(wp.x)))
                     * smoothstep(${FIELD.zFar - 4}.0, ${FIELD.zFar + 3}.0, wp.y)
                     * (1.0 - smoothstep(${FIELD.zNear - 2}.0, ${FIELD.zNear + 2}.0, wp.y));
        float path = 1.0 - smoothstep(${FIELD.path - 0.3}, ${FIELD.path + 0.7}, abs(wp.x));
        float clearing = (1.0 - smoothstep(3.6, 4.6, abs(wp.x))) * smoothstep(-4.0, -3.0, wp.y) * (1.0 - smoothstep(7.5, 8.5, wp.y));
        vec3 canopy = nearC * vec3(0.5, 0.55, 0.45);
        vec3 c = mix(farC, canopy, inRows);
        c = mix(c, nearC, max(path * step(-140.0, wp.y), clearing));
        // distant hills: meadows and woodland rather than sunflowers
        float hill = smoothstep(150.0, 210.0, length(wp));
        c = mix(c, nearC * vec3(0.62, 0.7, 0.55), hill);
        diffuseColor.rgb *= c;
        `,
      );
  };
  const ground = new Mesh(groundGeometry(1100, low ? 150 : 230), mat);
  ground.receiveShadow = true;
  group.add(ground);

  // A small patch of bare, dark soil where the seed lies.
  const soilTex = softDiscTexture();
  const soil = new Mesh(
    new CircleGeometry(0.34, 40),
    new MeshStandardMaterial({ color: "#2a1d12", roughness: 1, transparent: true, alphaMap: soilTex, depthWrite: false }),
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = terrainHeight(0, 0) + 0.004;
  soil.receiveShadow = true;
  group.add(soil);

  /* Woodland on the far hills and hedgerows along the field edges. */
  const treeGeo = new IcosahedronGeometry(1, 2);
  const treeMat = new MeshStandardMaterial({ color: "#1f3318", roughness: 0.95, flatShading: true });
  const r = rng(77);
  const trees: Matrix4[] = [];
  const m = new Matrix4();
  const q = new Quaternion();
  const addTree = (x: number, z: number, size: number) => {
    const y = terrainHeight(x, z);
    q.setFromAxisAngle(new Vector3(0, 1, 0), r() * 6.28);
    m.compose(new Vector3(x, y + size * 1.1, z), q, new Vector3(size * (0.7 + r() * 0.4), size * (1.5 + r() * 0.9), size * (0.7 + r() * 0.4)));
    trees.push(m.clone());
  };
  // woodland in clumps along the distant hills, seen through the haze
  for (let i = 0; i < (low ? 900 : 2200); i++) {
    const a = r() * Math.PI * 2;
    const rad = 230 + r() * 140;
    const x = Math.sin(a) * rad;
    const z = Math.cos(a) * rad;
    if (fbm(a * 5, rad * 0.01) > 0.05) addTree(x, z, 1.2 + r() * 1.6);
  }

  const treeMesh = new InstancedMesh(treeGeo, treeMat, trees.length);
  const tint = new Color();
  trees.forEach((t, i) => {
    treeMesh.setMatrixAt(i, t);
    treeMesh.setColorAt(i, tint.setHSL(0.27 + r() * 0.06, 0.35 + r() * 0.15, 0.13 + r() * 0.07));
  });
  group.add(treeMesh);

  return {
    group,
    dispose() {
      group.traverse((o) => {
        const mm = o as Mesh;
        mm.geometry?.dispose();
        (mm.material as MeshStandardMaterial | undefined)?.dispose?.();
      });
      farTex.dispose();
      nearTex.dispose();
      soilTex.dispose();
    },
  };
}
