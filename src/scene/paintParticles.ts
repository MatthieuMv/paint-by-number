import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, NormalBlending, Points, ShaderMaterial } from "three";

const NEVER = -100;

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 particleVelocity;
  attribute vec4 particleLife;
  attribute vec3 particleColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPixelsPerUnit;
  uniform float uGravity;
  varying vec3 vColor;
  varying float vFade;
  varying float vSpin;

  void main() {
    // particleLife: birth time, duration, size in pixels, random seed.
    float age = (uTime - particleLife.x) / particleLife.y;
    float seconds = max(uTime - particleLife.x, 0.0);
    float drag = (1.0 - exp(-3.2 * seconds)) / 3.2;
    // Speeds are in pixels, so a burst looks the same at every zoom.
    vec2 travel = (particleVelocity * drag - vec2(0.0, uGravity * seconds * seconds)) / uPixelsPerUnit;
    vColor = particleColor;
    vFade = 1.0 - smoothstep(0.55, 1.0, age);
    vSpin = particleLife.w * 6.28 + seconds * (particleLife.w - 0.5) * 5.0;
    float size = particleLife.z * uPixelRatio * (1.0 - age * age * 0.75);
    gl_PointSize = age >= 0.0 && age <= 1.0 ? max(size, 0.0) : 0.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(travel, 0.0), 1.0);
    if (age < 0.0 || age > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const DROPLET_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vFade;
  varying float vSpin;
  void main() {
    vec2 offset = gl_PointCoord * 2.0 - 1.0;
    float radius = length(offset) * (1.0 + 0.07 * sin(atan(offset.y, offset.x) * 2.0 + vSpin));
    float body = 1.0 - smoothstep(0.78, 0.9, radius);
    float shine = 1.0 - smoothstep(0.1, 0.35, length(offset - vec2(-0.3, -0.35)));
    gl_FragColor = vec4(vColor + shine * 0.35, body * vFade);
  }
`;

/** A flat drop with a cut outline, as in a print. */
const FOAM_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float radius = length(gl_PointCoord * 2.0 - 1.0) * 2.2;
    float edge = fwidth(radius);
    vec3 color = mix(vColor, vec3(0.11, 0.18, 0.33), smoothstep(0.72 - edge, 0.72, radius));
    gl_FragColor = vec4(color, (1.0 - smoothstep(1.0 - edge, 1.0, radius)) * step(0.02, vFade));
  }
`;

const LIGHT_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vFade;
  varying float vSpin;
  void main() {
    vec2 offset = gl_PointCoord * 2.0 - 1.0;
    float angle = vSpin * 0.4;
    offset = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * offset;
    float radius = length(offset);
    float rays = max(1.0 - abs(offset.x) * 9.0, 0.0) * (1.0 - abs(offset.y)) + max(1.0 - abs(offset.y) * 9.0, 0.0) * (1.0 - abs(offset.x));
    float glow = pow(max(1.0 - radius, 0.0), 3.0);
    gl_FragColor = vec4(vColor * (rays * (1.0 - radius) + glow) * vFade, 1.0);
  }
`;

interface ParticleLook {
  fragmentShader: string;
  gravity: number;
  isGlowing: boolean;
}

const LOOKS: Record<"droplet" | "light" | "foam", ParticleLook> = {
  droplet: { fragmentShader: DROPLET_FRAGMENT, gravity: 190, isGlowing: false },
  light: { fragmentShader: LIGHT_FRAGMENT, gravity: 22, isGlowing: true },
  foam: { fragmentShader: FOAM_FRAGMENT, gravity: 120, isGlowing: false },
};

export interface Burst {
  x: number;
  y: number;
  z?: number;
  count: number;
  color: string;
  /** Pixels per second. */
  speed: number;
  sizePixels: number;
  duration: number;
  /** Seconds before the burst starts. */
  delay?: number;
  /** Extra upward speed, in pixels per second. */
  lift?: number;
}

/** A pool of short-lived points, moved entirely by the graphics card. */
export class ParticlePool {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly attributes: { position: BufferAttribute; velocity: BufferAttribute; life: BufferAttribute; color: BufferAttribute };
  private next = 0;
  private time = 0;
  private readonly color = new Color();

  constructor(
    private readonly capacity: number,
    kind: keyof typeof LOOKS,
  ) {
    const create = (size: number, fill = 0): BufferAttribute => new BufferAttribute(new Float32Array(capacity * size).fill(fill), size).setUsage(DynamicDrawUsage) as BufferAttribute;
    this.attributes = { position: create(3), velocity: create(2), life: create(4, NEVER), color: create(3) };
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.attributes.position);
    geometry.setAttribute("particleVelocity", this.attributes.velocity);
    geometry.setAttribute("particleLife", this.attributes.life);
    geometry.setAttribute("particleColor", this.attributes.color);
    const { fragmentShader, gravity, isGlowing } = LOOKS[kind];
    const material = new ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uPixelsPerUnit: { value: 1 },
        uGravity: { value: gravity },
      },
      blending: isGlowing ? AdditiveBlending : NormalBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
  }

  /** Draws nothing new while true. */
  isQuiet = false;

  burst({ x, y, z = 0.05, count, color, speed, sizePixels, duration, delay = 0, lift = 0 }: Burst): void {
    if (this.isQuiet) return;
    this.color.setStyle(color, "srgb-linear");
    for (let particle = 0; particle < count; particle++) {
      const index = this.next;
      this.next = (this.next + 1) % this.capacity;
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.9);
      this.attributes.position.setXYZ(index, x, y, z);
      this.attributes.velocity.setXY(index, Math.cos(angle) * velocity, Math.sin(angle) * velocity + lift);
      this.attributes.life.setXYZW(index, this.time + delay, duration * (0.6 + Math.random() * 0.6), sizePixels * (0.5 + Math.random() * 0.8), Math.random());
      this.attributes.color.setXYZ(index, this.color.r, this.color.g, this.color.b);
    }
    for (const attribute of Object.values(this.attributes)) attribute.needsUpdate = true;
  }

  update(time: number, pixelRatio: number, pixelsPerUnit: number): void {
    this.time = time;
    const { uTime, uPixelRatio, uPixelsPerUnit } = this.points.material.uniforms;
    uTime!.value = time;
    uPixelRatio!.value = pixelRatio;
    uPixelsPerUnit!.value = pixelsPerUnit;
  }
}
