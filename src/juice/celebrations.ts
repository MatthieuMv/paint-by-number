import gsap from "gsap";
import type { SoundEffects } from "../audio/soundEffects";
import { POSES, type CameraPose } from "../config/cameraConfig";
import { PARTICLES } from "../config/sceneConfig";
import { TIMING } from "../config/timingConfig";
import type { LevelLook } from "../levels/level";
import type { SceneElement } from "../scene/sceneModule";
import type { Stage } from "../scene/stage";
import { haptics } from "./haptics";

const TRAIL_INTERVAL = 0.018;

/** Everything that rewards the player: particles, flying sparks, camera moves and sounds together. */
export class Celebrations {
  private readonly flights = new Set<gsap.core.Tween>();

  constructor(
    private readonly stage: Stage,
    private readonly sounds: SoundEffects,
    private readonly look: LevelLook,
  ) {}

  regionPainted(worldX: number, worldY: number, color: string, areaShare: number): void {
    const size = 1 + Math.min(Math.sqrt(areaShare) * 4, 1.2);
    this.stage.droplets.burst({ x: worldX, y: worldY, count: PARTICLES.dropletsPerFill, color, speed: 190 * size, sizePixels: 9 * size, duration: 0.62, lift: 70 });
    this.stage.sparkles.burst({ x: worldX, y: worldY, count: PARTICLES.sparklesPerFill, color: this.look.sparkles.pale, speed: 130 * size, sizePixels: 26, duration: 0.7, lift: 20 });
    haptics.fill();
  }

  /** A tap on dry paint: nothing to do, but the canvas answers. */
  paintTouched(worldX: number, worldY: number): void {
    this.stage.sparkles.burst({ x: worldX, y: worldY, count: 3, color: this.look.sparkles.pale, speed: 60, sizePixels: 22, duration: 0.6 });
  }

  /** Points at a region the player may have missed. */
  attract(worldX: number, worldY: number): void {
    this.stage.sparkles.burst({ x: worldX, y: worldY, count: 9, color: this.look.sparkles.main, speed: 70, sizePixels: 34, duration: 1.1, lift: 14 });
  }

  /** The nth finished color brings its share of the scene. */
  colorFinished(color: number, finishedColorCount: number, potX: number, potY: number): void {
    this.sounds.colorFinished();
    haptics.colorFinished();
    this.stage.surface.glint(color);
    const { regions } = this.stage.data.regionMap.layout;
    const own = regions.filter((region) => region.color === color);
    const perRegion = Math.max(1, Math.min(PARTICLES.sparklesPerRegion, Math.floor(PARTICLES.maximumCelebrationSparkles / own.length)));
    for (const region of own) {
      const { x, y } = this.stage.surface.toWorldPoint(...region.label);
      const delay = (region.label[0] / this.stage.data.regionMap.layout.width) * 0.7;
      this.stage.sparkles.burst({ x, y, count: perRegion, color: this.look.sparkles.main, speed: 75, sizePixels: 34, duration: 1, delay, lift: 12 });
    }
    const pot = this.stage.rig.screenToCanvas(potX, potY);
    this.stage.droplets.burst({ ...pot, count: 22, color: this.stage.data.palette[color]!, speed: 330, sizePixels: 11, duration: 0.75, lift: 190 });
    this.stage.sparkles.burst({ ...pot, count: 12, color: this.look.sparkles.main, speed: 260, sizePixels: 34, duration: 0.9, lift: 120 });
    this.stage.unfolding.broughtBy(finishedColorCount).forEach((element, index) => this.sendReward(element, index, potX, potY));
  }

  /** The finished color flies to the place of what it brings, and brings it in. Several sparks leave one after the other. */
  private sendReward(element: SceneElement, index: number, startX: number, startY: number): void {
    const { rig, sparkles } = this.stage;
    const progress = { value: 0 };
    let lastTrail = 0;
    const flight = gsap.to(progress, {
      value: 1,
      delay: 0.35 + index * TIMING.rewardInterval,
      duration: TIMING.rewardFlightDuration,
      ease: "power2.in",
      onUpdate: () => {
        if (flight.time() - lastTrail < TRAIL_INTERVAL) return;
        lastTrail = flight.time();
        const target = this.onScreen(element);
        const share = progress.value;
        const bend = Math.sin(share * Math.PI) * 70 * (index % 2 === 0 ? 1 : -1);
        const point = rig.screenToCanvas(startX + (target.x - startX) * share + bend, startY + (target.y - startY) * share);
        sparkles.burst({ ...point, count: 2, color: this.look.sparkles.main, speed: 26, sizePixels: 36, duration: 0.55 });
      },
      onComplete: () => {
        this.flights.delete(flight);
        element.entrance.play();
        // A scene can reserve its chime for a specific arrival in either cut.
        if (element.chime ?? (index === 0)) this.sounds.awakening();
        const target = this.onScreen(element);
        sparkles.burst({ ...rig.screenToCanvas(target.x, target.y), count: 16, color: this.look.sparkles.pale, speed: 150, sizePixels: 34, duration: 0.9 });
      },
    });
    this.flights.add(flight);
  }

  /** Stops the sparks in the air: the scene is about to show another state. */
  cancelRewards(): void {
    this.flights.forEach((flight) => flight.kill());
    this.flights.clear();
  }

  /** The stage is going away: nothing may keep moving it. */
  dispose(): void {
    this.cancelRewards();
    const { uniforms } = this.stage.surface;
    gsap.killTweensOf([this.stage, this.stage.rig.pose, uniforms.uLight, uniforms.uAlive]);
  }

  private onScreen(element: SceneElement): { x: number; y: number } {
    const { x, y, z } = element.destination().project(this.stage.rig.camera);
    const isInFront = z < 1;
    return { x: ((isInFront ? x : 0) + 1) * 0.5 * window.innerWidth, y: (1 - (isInFront ? y : 1)) * 0.5 * window.innerHeight };
  }

  movePose(pose: CameraPose, duration: number, ease = "power2.inOut"): void {
    gsap.to(this.stage.rig.pose, { ...pose, duration, ease, overwrite: true });
  }

  setLight(light: number, duration: number): void {
    gsap.to(this.stage.surface.uniforms.uLight!, { value: light, duration, ease: "power1.inOut", overwrite: true });
  }

  wakeScene(awake: number, duration = 1.6): void {
    gsap.to(this.stage, { awake, duration, ease: "power1.out", overwrite: true });
  }

  setAlive(alive: number, duration: number): void {
    gsap.to(this.stage.surface.uniforms.uAlive!, { value: alive, duration, ease: "power1.inOut", overwrite: true });
  }

  /** The camera pushes in, the strokes start to move and the scene is fully awake. */
  paintingFinished(): void {
    const { rig, unfolding, surface, sparkles } = this.stage;
    this.sounds.paintingFinished();
    haptics.paintingFinished();
    rig.showWhole();
    this.movePose(POSES.finished, TIMING.finishPushDuration, "power2.inOut");
    this.setAlive(1, TIMING.awakenDuration);
    this.wakeScene(1);
    unfolding.paintingFinished();
    const { layout } = this.stage.data.regionMap;
    const step = Math.max(2, Math.ceil(layout.regions.length / PARTICLES.finaleRegions));
    for (let index = 0; index < layout.regions.length; index += step) {
      const region = layout.regions[index]!;
      const { x, y } = surface.toWorldPoint(...region.label);
      const delay = (region.label[0] / layout.width) * 2.2 + Math.random() * 0.3;
      sparkles.burst({ x, y, count: 2, color: index % (step * 2) === 0 ? this.look.sparkles.main : this.look.sparkles.pale, speed: 60, sizePixels: 36, duration: 1.4, delay, lift: 26 });
    }
  }
}
