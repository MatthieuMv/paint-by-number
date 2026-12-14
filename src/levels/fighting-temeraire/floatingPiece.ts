import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, type IUniform, type Texture } from "three";
import type { HomeView } from "../../scene/cameraRig";
import { aspectOf, drawInDepthOrder } from "../../scene/cutout";
import { heightAtDepth, scaleAtDepth } from "../../scene/placement";
import { AIR, PLACED_VERTEX, type Evening } from "./evening";
import { depthOf, type Spot } from "./riverPlaces";

/** The water repeats a thing over this share of its height. */
const REFLECTION = 0.75;

/** In painting units: how far the ripple moves the waterline, and how high the wet dark line is. */
const LAPPING = 0.16;
const CONTACT = 0.09;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vPicture;
  varying vec2 vPlace;
  uniform sampler2D uPicture;
  uniform vec4 uPlace;
  uniform float uPresence;
  uniform float uVeil;
  uniform float uRoll;
  uniform float uMirror;
  uniform float uBrightness;
  uniform float uRetreat;
  ${AIR}

  void main() {
    vec2 place = vPicture;
    #ifdef REFLECTS
      // The water never touches a thing in a straight line.
      float lapping = texture2D(uMist, vec2(vPlace.x * 1.1 + uTime * 0.011, uPlace.y * 0.31 - uTime * 0.014)).g - 0.5;
      float contact = exp(-abs(place.y) * uPlace.w / ${CONTACT.toFixed(2)});
      // Only at its foot: higher up, a ship keeps its shape.
      place.y -= lapping * contact * ${LAPPING.toFixed(2)} / uPlace.w;
    #else
      float contact = 0.0;
    #endif
    float down = max(-place.y, 0.0);
    float water = 0.0;
    if (place.y < 0.0) {
      // The reflection is broken by the same slow water, more and more toward the viewer.
      float ripple = texture2D(uMist, vec2(vPlace.x * 0.16 + uTime * 0.006, vPlace.y * 1.15 - uTime * 0.012)).g - 0.5;
      float small = texture2D(uMist, vec2(vPlace.x * 0.5 - uTime * 0.01, vPlace.y * 4.1 + uTime * 0.02)).g - 0.5;
      place.x += (ripple * 0.12 + small * 0.07) * (0.18 + down * 2.2) * min(uPlace.w / uPlace.z, 1.6);
      place.y = down * 1.12 + small * 0.03;
      water = 1.0;
    }
    place.x += uRoll * place.y;
    place.x = mix(place.x, 1.0 - place.x, uMirror);

    // Things were there all along: the mist lets them go. First a wide stain, then a shape, then its ropes.
    float soft = (1.0 - uPresence) * (1.0 - uPresence);
    vec4 picture = texture2D(uPicture, place, soft * 6.0 + water * (0.6 + down * 2.5));
    vec2 border = min(place, 1.0 - place);
    float room = smoothstep(0.0, 0.015 + 0.16 * soft, min(border.x, 1.0 - place.y));
    float patches = texture2D(uMist, vPlace * vec2(0.09, 0.16) + 0.37).g;
    float opening = smoothstep(patches * 0.55, patches * 0.55 + 0.45, uPresence);
    float alpha = picture.a * room * opening * (1.0 - uRetreat * 0.9);
    #ifdef REFLECTS
      alpha *= mix(1.0, 0.62 * (1.0 - smoothstep(0.1, ${REFLECTION.toFixed(2)}, down)), water);
    #else
      alpha *= 1.0 - water;
    #endif
    if (alpha < 0.004) discard;

    vec3 air = airAt(vPlace);
    vec3 color = picture.rgb * uLight * uBrightness * (1.0 - 0.38 * contact);
    // Seen against the sun, the light eats into the shape.
    float glow = glowAt(vPlace);
    float veil = mix(1.0, uVeil, uPresence * uPresence * (3.0 - 2.0 * uPresence));
    veil = clamp(veil + mistAt(vPlace) * (uVeil * 0.9 + 0.04) + glow * uVeil * 0.35, 0.0, 1.0);
    vec3 behind = mix(air, air * 0.9, water);
    gl_FragColor = vec4(mix(color, behind, veil), alpha);
  }
`;

export interface PieceLook {
  /** How much mist lies between the viewer and the thing, from 0 to 1. */
  veil: number;
  /** Its own piece of painted water is in the picture, so the game adds no reflection. */
  hasOwnWater?: boolean;
  isMirrored?: boolean;
  brightness?: number;
  /** Near the viewer, or made of light: the mist of the finale does not take it back. */
  isNear?: boolean;
}

/** A thing on the river, cut out of a painting by Turner. Its origin is the middle of its waterline. */
export class FloatingPiece {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  readonly aspect: number;
  depth = 1;
  private readonly presence: IUniform<number> = { value: 0 };
  private readonly roll: IUniform<number> = { value: 0 };
  private restingX = 0;
  private scale = 1;

  constructor(picture: Texture, evening: Evening, { veil, hasOwnWater = false, isMirrored = false, brightness = 1, isNear = false }: PieceLook) {
    this.aspect = aspectOf(picture);
    const foot = hasOwnWater ? 0 : -REFLECTION;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-0.5, foot, 0, 0.5, foot, 0, 0.5, 1, 0, -0.5, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const material = new ShaderMaterial({
      vertexShader: PLACED_VERTEX,
      fragmentShader: FRAGMENT_SHADER,
      defines: hasOwnWater ? {} : { REFLECTS: true },
      uniforms: {
        ...evening.uniforms,
        uRetreat: isNear ? { value: 0 } : evening.uniforms.uRetreat,
        uPicture: { value: picture },
        uPresence: this.presence,
        uRoll: this.roll,
        uVeil: { value: veil },
        uMirror: { value: isMirrored ? 1 : 0 },
        uBrightness: { value: brightness },
        uPlace: { value: [0, 0, 1, 1] },
      },
      transparent: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  show(presence: number): void {
    this.presence.value = presence;
    this.mesh.visible = presence > 0;
  }

  /** The depth follows from the waterline, unless the thing only pretends to stand on the water. */
  place(home: HomeView, { x, y, height }: Spot, depth = depthOf(home, y)): void {
    this.depth = depth;
    this.scale = scaleAtDepth(home, depth);
    const width = height * this.aspect;
    this.restingX = x * this.scale;
    this.mesh.position.set(this.restingX, heightAtDepth(home, depth, y), -depth);
    this.mesh.scale.set(width * this.scale, height * this.scale, 1);
    this.mesh.material.uniforms.uPlace!.value = [x, y, width, height];
    drawInDepthOrder(this.mesh);
  }

  /** Sideways, in painting units, and the slow lean of its masts. */
  drift(sideways: number, lean: number): void {
    this.mesh.position.x = this.restingX + sideways * this.scale;
    this.roll.value = lean / this.aspect;
  }
}
