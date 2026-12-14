import { InstancedMesh, Matrix4, ShaderMaterial, SphereGeometry } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import type { LightLayout } from "./lightLayout";
import type { Gestures, Paint } from "./lightPieces";

const COUNT = 19;
const DEPTH = 0.82;
const RADIUS = .024;

/** A single draw for the moving pearls and their gold clasp. The shadow beneath
 * them is on the oak. Each bead follows the preceding one along a slack thread. */
export class PearlStrand {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly thread: ReturnType<Paint>;
  private width = 1;
  private lastPearls = -1;
  private lastClasp = -1;

  constructor(paint: Paint, private readonly cues: Gestures) {
    this.thread = paint({
      source: [700, 842, 950, 898], depth: .9, arrival: cues.thread, grid: [80, 1],
      bend: `point.y += .27 * sin(position.x * 7.5 + .55) + .094 * sin(position.x * 14.) - .055;`,
      paint: `
        float shadow = (1.-smoothstep(.0,.39,abs(at.y-.44))) * .66 * pearls;
        float silk = 1.-smoothstep(.012,.065,abs(at.y-.55));
        color = mix(vec3(.11,.06,.02),vec3(.88,.7,.42),silk);
        alpha = max(shadow,silk) * reveal(at.x);
      `,
    });
    this.mesh = new InstancedMesh(new SphereGeometry(1, 16, 10), new ShaderMaterial({
      uniforms: { gleam: cues.gleam, daylight: cues.daylight },
      vertexShader: `
        varying vec3 vNormal;
        varying float vAlong;
        void main() {
          vNormal = normal;
          vAlong = float(gl_InstanceID) / ${COUNT}.0;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying float vAlong;
        uniform float gleam;
        uniform float daylight;
        void main() {
          vec3 surface = normalize(vNormal);
          // Soft skylight wraps around each pearl even before the room opens fully.
          float lamp = max(0., .20 + .80 * dot(surface, normalize(vec3(-.6,.68,.45))));
          float window = max(0.,dot(surface, normalize(vec3(-.36,.51,.78))));
          vec3 nacre = mix(vec3(.44,.42,.41), vec3(.95,.91,.82), lamp);
          nacre += vec3(.20,.13,.06) * pow(max(0.,-surface.y), 4.);
          if (vAlong > .99) nacre *= vec3(1.,.71,.32);
          float catchLight = exp(-85. * pow(abs(vAlong-gleam),2.));
          nacre *= .90 + .10 * daylight;
          nacre += (.21 + .12 * gleam + .55 * catchLight) * pow(window, 25.);
          gl_FragColor = vec4(nacre,1.);
        }
      `,
    }), COUNT + 1);
    this.mesh.frustumCulled = false;
  }

  place(home: HomeView, { strandWidth, strandX, strandY }: LightLayout): void {
    this.thread.place(home, strandX - strandWidth / 2, strandY - strandWidth * .09, strandWidth, strandWidth * .18);
    const scale = scaleAtDepth(home, DEPTH);
    this.width = strandWidth * scale;
    this.lastPearls = -1;
    this.mesh.position.set(strandX * scale, heightAtDepth(home, DEPTH, strandY), -DEPTH);
    this.cues.pearls.aim(home, strandX, strandY, DEPTH);
    this.cues.clasp.aim(home, strandX + strandWidth * .5, strandY, DEPTH);
    this.cues.gleam.aim(home, strandX - strandWidth * .26, strandY, DEPTH);
  }

  update(): void {
    const { pearls, clasp } = this.cues;
    if (this.lastPearls === pearls.value && this.lastClasp === clasp.value) return;
    this.lastPearls = pearls.value;
    this.lastClasp = clasp.value;
    this.mesh.visible = pearls.value > 0;
    if (!this.mesh.visible) return;
    let visible = 0;
    for (let index = 0; index <= COUNT; index++) {
      const along = index / COUNT;
      const progress = index === COUNT ? clasp.value : Math.min(1, pearls.value * 4 - along * 3);
      if (progress <= 0) break;
      const radius = this.width * RADIUS * (.92 + .16 * Math.sin(along * Math.PI)) * Math.min(progress * 4, 1);
      const x = along - .08 * (1 - progress);
      const y = .0486 * Math.sin(x * 7.5 + .55) + .017 * Math.sin(x * 14) + .038 * Math.sin(progress * Math.PI);
      this.matrix.makeScale(radius, radius * (index === COUNT ? .62 : 1), radius);
      this.matrix.setPosition((x - .5) * this.width, y * this.width, 0);
      this.mesh.setMatrixAt(index, this.matrix);
      visible++;
    }
    this.mesh.count = visible;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
