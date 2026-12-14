import type { IUniform } from "three";
import { Entrance } from "../../scene/entrance";
import type { SceneElement, SceneMoment } from "../../scene/sceneModule";
import { Vector3 } from "three";
import type { HomeView } from "../../scene/cameraRig";

/** The shutters take their time, and the day crosses the room behind them. */
const OPENING_SECONDS = 9;

/** The light of the room, shared by everything in it: dark, with the glow of the projected town, then daylight from the left. */
export class RoomLight {
  readonly uniforms: Record<"uTime" | "uDay" | "uGlow" | "uHalfWidth" | "uCorner", IUniform<number>> = {
    uTime: { value: 0 },
    /** 0 behind closed shutters, 1 in full daylight. */
    uDay: { value: 0 },
    /** Light that the projected picture sends back into the room. */
    uGlow: { value: 0 },
    uHalfWidth: { value: 1 },
    /** Where the side wall with the window meets the wall behind the canvas. The shutters know it. */
    uCorner: { value: 0 },
  };
  readonly daylight: SceneElement = {
    entrance: new Entrance(OPENING_SECONDS, "sine.inOut"),
    destination: () => new Vector3(),
  };

  layout(home: HomeView): void {
    this.uniforms.uHalfWidth.value = home.width / 2;
  }

  update({ time, awake }: SceneMoment, skyPresence: number): void {
    this.uniforms.uTime.value = time;
    this.uniforms.uDay.value = this.daylight.entrance.presence;
    this.uniforms.uGlow.value = skyPresence * (0.75 + 0.25 * awake);
  }
}

/** Needs vPlace, the place in the framed view, in painting units. */
export const ROOM_LIGHT = /* glsl */ `
  uniform float uTime;
  uniform float uDay;
  uniform float uGlow;
  uniform float uHalfWidth;
  uniform float uCorner;

  /** The day enters by the window on the left, and reaches the right side last. */
  float daylightAt(float x) {
    float across = clamp(x / uHalfWidth * 0.5 + 0.5, 0.0, 1.0);
    return smoothstep(0.0, 1.0, uDay * 2.0 - across);
  }

  /** 1 on the wall of the window, which the picture of the town does not reach. */
  float sideWallAt(float x) {
    return smoothstep(0.03, -0.03, x - uCorner);
  }

  /** The color of something in the room. Cool and quiet in the dark, with its own colors by day. */
  vec3 inTheRoom(vec3 color, float x) {
    float across = clamp(x / uHalfWidth * 0.5 + 0.5, 0.0, 1.0);
    vec3 dark = color * mix(vec3(0.30, 0.27, 0.25), vec3(0.60, 0.63, 0.68), uGlow);
    // Points of light stay bright in the dark: this is where a lens shows them.
    dark += color * color * color * 0.34 * uGlow;
    vec3 day = color * mix(vec3(1.0, 1.0, 0.99), vec3(0.80, 0.77, 0.74), across);
    return mix(dark, day, daylightAt(x));
  }
`;
