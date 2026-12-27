import { BackSide, Mesh, ShaderMaterial, SphereGeometry, type Vector3 } from "three";
import { SKY_GLSL, atmosphere } from "./atmosphere";

/**
 * The sky dome: gradient, aurora, stars, horizon clouds and a haloed sun,
 * all in one shader. A second copy of the dome lives in a separate scene and
 * is baked into the image-based lighting.
 */
export class SkyDome {
  mesh: Mesh;
  envMesh: Mesh;
  private geometry = new SphereGeometry(1, 64, 32);
  private material: ShaderMaterial;

  constructor(low: boolean) {
    this.material = new ShaderMaterial({
      name: "SkyDome",
      uniforms: { ...atmosphere },
      defines: low ? { LOW: 1 } : {},
      side: BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        ${SKY_GLSL}
        varying vec3 vDir;
        void main() {
          gl_FragColor = vec4(skyFull(normalize(vDir)), 1.0);
        }`,
    });
    this.mesh = new Mesh(this.geometry, this.material);
    this.mesh.scale.setScalar(1400);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.envMesh = new Mesh(this.geometry, this.material);
    this.envMesh.scale.setScalar(100);
  }

  /** The dome is infinitely far away: it travels with the camera. */
  follow(cameraPosition: Vector3) {
    this.mesh.position.copy(cameraPosition);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
