import gsap from "gsap";
import { AdditiveBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { PAINTING_WIDTH } from "../config/paintingConfig";
import { STARS } from "../config/sceneConfig";
import { TIMING } from "../config/timingConfig";
import { createRandom } from "../painting/noiseTexture";
import type { HomeView } from "./cameraRig";
import { heightAtDepth, landscapeShare, mix, scaleAtDepth } from "./placement";

const SEED = 1853;
const PLACEMENT_ATTEMPTS = 400;

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 starPlace;
  attribute vec3 starNature;
  attribute float starLight;
  uniform float uTime;
  varying vec2 vOffset;
  varying vec3 vNature;
  varying float vLight;

  void main() {
    vOffset = position.xy * 2.0;
    vNature = starNature;
    vLight = starLight;
    float breathing = 1.0 + 0.05 * sin(uTime * 1.3 + starNature.x * 40.0) * min(starLight, 1.0);
    vec3 worldPosition = vec3(starPlace.xy + position.xy * starPlace.z * breathing, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPosition, 1.0);
  }
`;

// starNature: x = random seed, y = 1 for a great star, z = 1 for the moon.
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vOffset;
  varying vec3 vNature;
  varying float vLight;
  uniform float uTime;
  const float FULL_TURN = 6.2831853;

  void main() {
    float radius = length(vOffset);
    if (radius > 1.0) discard;
    float angle = atan(vOffset.y, vOffset.x);
    float seed = vNature.x;
    float light = clamp(vLight, 0.0, 1.0);
    float twinkle = 0.82 + 0.18 * sin(uTime * (1.6 + seed * 2.0) + seed * 50.0);

    // Dashes of paint turning around the star, ring after ring.
    float ringPosition = radius * mix(6.5, 9.0, vNature.z);
    float ring = floor(ringPosition);
    float spin = (mod(ring, 2.0) * 2.0 - 1.0) * uTime * 0.035 + ring * 0.37 + seed * 7.0;
    float dashPosition = fract((angle / FULL_TURN + spin) * (5.0 + ring * 4.0));
    dashPosition = abs(dashPosition * 2.0 - 1.0);
    float across = abs(fract(ringPosition) * 2.0 - 1.0);
    float dash = (1.0 - smoothstep(0.62, 0.9, dashPosition)) * (1.0 - smoothstep(0.5, 0.95, across));
    float reach = mix(0.25, 1.0, light);
    float falloff = 1.0 - smoothstep(0.15, reach, radius);

    vec3 warm = mix(vec3(1.0, 0.86, 0.42), vec3(1.0, 0.95, 0.75), seed);
    vec3 cool = mix(vec3(0.55, 0.78, 0.72), vec3(0.6, 0.76, 0.95), seed);
    vec3 halo = mix(warm, cool, smoothstep(0.2, 0.75, radius));
    float glow = pow(1.0 - radius, 3.0);
    // A sleeping star is a faint dot, not a disc.
    float core = 1.0 - smoothstep(0.07 * light, mix(0.11, 0.17, light), radius);
    vec3 great = halo * (dash * falloff * 0.75 + glow * 0.5) * light + warm * core * mix(0.5, 1.1, light);

    // The moon: a warm crescent in a wide halo.
    float disc = 1.0 - smoothstep(0.235, 0.25, radius);
    float bite = 1.0 - smoothstep(0.185, 0.205, length(vOffset - vec2(0.085, 0.055)));
    float crescent = disc * (1.0 - bite);
    float moonDash = dash * falloff * smoothstep(0.22, 0.3, radius);
    vec3 moon = mix(vec3(0.98, 0.9, 0.5), vec3(0.55, 0.76, 0.72), smoothstep(0.3, 0.85, radius)) * moonDash * 0.62;
    moon += vec3(1.0, 0.68, 0.2) * crescent * 1.05 + vec3(0.95, 0.88, 0.5) * disc * bite * 0.42 + vec3(1.0, 0.85, 0.5) * glow * 0.42;

    vec3 small = vec3(0.86, 0.92, 1.0) * pow(1.0 - radius, 2.5) * light;
    vec3 color = mix(small, great, vNature.y);
    color = mix(color, moon * mix(0.45, 1.0, light), vNature.z);
    gl_FragColor = vec4(color * twinkle, 1.0);
  }
`;

interface Star {
  /** Position in the view, from -1 to 1. */
  x: number;
  y: number;
  size: number;
}

/** Small stars, one great star per palette color, and the moon. Finishing a color lights its star. */
export class Stars {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly lights: Float32Array<ArrayBuffer>;
  private readonly places: InstancedBufferAttribute;
  private readonly lightAttribute: InstancedBufferAttribute;
  private readonly moonIndex: number;

  constructor(private readonly greatCount: number) {
    this.moonIndex = greatCount;
    const total = greatCount + 1 + STARS.smallCount;
    const random = createRandom(SEED);
    const geometry = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    geometry.index = quad.index;
    geometry.setAttribute("position", quad.getAttribute("position"));
    const natures = new Float32Array(total * 3);
    this.lights = new Float32Array(total);
    for (let index = 0; index < total; index++) {
      natures.set([random(), index <= greatCount ? 1 : 0, index === this.moonIndex ? 1 : 0], index * 3);
      this.lights[index] = index <= greatCount ? STARS.sleepingLight : 0.3 + random() * 0.7;
    }
    this.places = new InstancedBufferAttribute(new Float32Array(total * 3), 3);
    this.lightAttribute = new InstancedBufferAttribute(this.lights, 1);
    this.lightAttribute.setUsage(DynamicDrawUsage);
    geometry.setAttribute("starPlace", this.places);
    geometry.setAttribute("starNature", new InstancedBufferAttribute(natures, 3));
    geometry.setAttribute("starLight", this.lightAttribute);
    geometry.instanceCount = total;
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.position.z = -STARS.depth;
  }

  layout(home: HomeView, paintingHeight: number): void {
    const scale = scaleAtDepth(home, STARS.depth);
    this.composeView(home, paintingHeight).forEach((star, index) => {
      const x = star.x * (home.width / 2) * scale;
      const y = heightAtDepth(home, STARS.depth, home.centerY + star.y * (home.height / 2));
      this.places.setXYZ(index, x, y, star.size * scale);
    });
    this.places.needsUpdate = true;
  }

  /** Spreads the stars over the visible sky, never behind the canvas. */
  private composeView(home: HomeView, paintingHeight: number): Star[] {
    const random = createRandom(SEED);
    const wide = landscapeShare(home);
    const moon: Star = { x: mix(0.52, 0.8, wide), y: mix(0.72, 0.62, wide), size: STARS.moonSize * mix(home.height * 0.72, home.height, wide) };
    const horizon = mix(paintingHeight / 2 + 0.6, -0.4, wide);
    const halfCanvas = PAINTING_WIDTH / 2 + 0.3;
    const placed: Star[] = [moon];

    const findPlace = (size: number, spacing: number): Star => {
      let best: Star = { x: 0, y: 0.95, size };
      let bestDistance = -1;
      for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
        const x = random() * 2 - 1;
        const y = random() * 2 - 1;
        const worldX = (x * home.width) / 2;
        const worldY = home.centerY + (y * home.height) / 2;
        const isBehindCanvas = Math.abs(worldX) < halfCanvas && worldY < paintingHeight / 2 + size * 0.25;
        if (worldY < horizon || isBehindCanvas) continue;
        // Best candidate sampling: keeps the great stars apart without a grid.
        const distance = Math.min(
          ...placed.map((other) => Math.hypot(((other.x - x) * home.width) / 2, ((other.y - y) * home.height) / 2) - other.size * 0.4),
        );
        if (distance > bestDistance) {
          best = { x, y, size };
          bestDistance = distance;
        }
        if (distance > spacing) break;
      }
      return best;
    };

    const great: Star[] = [];
    for (let index = 0; index < this.greatCount; index++) {
      const size = mix(...STARS.greatSize, random()) * mix(home.height * 0.8, home.height * 1.05, wide);
      const star = findPlace(size, home.height);
      great.push(star);
      placed.push(star);
    }
    const small = Array.from({ length: STARS.smallCount }, () => findPlace(mix(...STARS.smallSize, random()) * (home.height / 14), 0));
    return [...great, moon, ...small];
  }

  worldPosition(index: number): Vector3 {
    return new Vector3(this.places.getX(index), this.places.getY(index), -STARS.depth);
  }

  /** Shows earned stars at once, without animation. */
  setEarned(earnedColors: readonly number[], isMoonEarned: boolean): void {
    for (let index = 0; index < this.greatCount; index++) this.setLight(index, earnedColors.includes(index) ? 1 : STARS.sleepingLight);
    this.setLight(this.moonIndex, isMoonEarned ? 1 : 0.35);
  }

  ignite(index: number): void {
    const value = { light: this.lights[index]! };
    gsap.to(value, { light: 1, duration: TIMING.starIgniteDuration, ease: "elastic.out(1, 0.45)", onUpdate: () => this.setLight(index, value.light) });
  }

  igniteMoon(): void {
    this.ignite(this.moonIndex);
  }

  update(time: number): void {
    this.mesh.material.uniforms.uTime!.value = time;
  }

  private setLight(index: number, light: number): void {
    this.lights[index] = light;
    this.lightAttribute.needsUpdate = true;
  }
}
