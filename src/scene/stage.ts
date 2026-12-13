import { Scene, TextureLoader, WebGLRenderer, type Texture } from "three";
import { PARTICLES } from "../config/sceneConfig";
import { AdaptiveResolution } from "../core/adaptiveResolution";
import type { Level } from "../levels/level";
import { loadPainting, type PaintingData } from "../painting/loadPainting";
import { createNoiseTexture } from "../painting/noiseTexture";
import { NumberLabels } from "../painting/numberLabels";
import { PaintingSurface } from "../painting/paintingSurface";
import { CameraRig } from "./cameraRig";
import { Easel } from "./easel";
import { Fireflies } from "./fireflies";
import { Landscape } from "./landscape";
import { Mist } from "./mist";
import { ParticlePool } from "./paintParticles";
import { landscapeShare } from "./placement";
import { Sky } from "./sky";
import { Stars } from "./stars";

type SkyShape = "portrait" | "landscape";

const LABEL_ORDER = 5;
const PARTICLE_ORDER = 10;


/** Owns the renderer and everything that is drawn. Knows nothing about the rules. */
export class Stage {
  readonly droplets = new ParticlePool(PARTICLES.dropletCapacity, "droplet");
  readonly sparkles = new ParticlePool(PARTICLES.sparkleCapacity, "sparkle");
  readonly stars: Stars;
  private readonly resolution: AdaptiveResolution;
  private readonly skyTextures = new Map<SkyShape, Promise<[Texture, Texture]>>();
  private shownSky: SkyShape | null = null;
  /** From 0 (asleep) to 1 (fully awake): follows the progress of the painting. */
  awake = 0;

  private constructor(
    private readonly level: Level,
    private readonly renderer: WebGLRenderer,
    private readonly textureLoader: TextureLoader,
    private readonly scene: Scene,
    readonly data: PaintingData,
    readonly surface: PaintingSurface,
    private readonly labels: NumberLabels,
    readonly rig: CameraRig,
    private readonly sky: Sky,
    private readonly landscape: Landscape,
    private readonly easel: Easel,
    private readonly fireflies: Fireflies,
    private readonly mist: Mist,
  ) {
    this.stars = new Stars(data.palette.length);
    this.resolution = new AdaptiveResolution(renderer);
    labels.mesh.renderOrder = LABEL_ORDER;
    this.droplets.points.renderOrder = this.sparkles.points.renderOrder = PARTICLE_ORDER;
    scene.add(sky.mesh, this.stars.mesh, ...landscape.meshes, mist.group, easel.group, surface.mesh, labels.mesh, fireflies.points, this.droplets.points, this.sparkles.points);
  }

  static async load(canvas: HTMLCanvasElement, level: Level): Promise<Stage> {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor("#0b1230");
    const textureLoader = new TextureLoader();
    const loadTexture = (path: string): Promise<Texture> => textureLoader.loadAsync(`${level.folder}/${path}`);
    const [data, painting, flow, wood, windows, layers] = await Promise.all([
      loadPainting(level.folder),
      loadTexture("painting.webp"),
      loadTexture("flow.png"),
      loadTexture("scene/wood.webp"),
      fetch(`${level.folder}/scene/village.json`).then((response) => response.json() as Promise<{ windows: [number, number][] }>),
      Promise.all(level.layers.map((layer) => loadTexture(`scene/${layer.texture}`))),
      NumberLabels.loadFont(),
    ]);
    painting.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const noise = createNoiseTexture();
    const surface = new PaintingSurface(data, { painting, flow, noise });
    const labels = new NumberLabels(data.regionMap.layout.regions, data.palette.length, surface);
    return new Stage(
      level,
      renderer,
      textureLoader,
      new Scene(),
      data,
      surface,
      labels,
      new CameraRig(surface.height),
      new Sky(noise),
      new Landscape(level.layers, layers, windows.windows, level.villageLayer),
      new Easel(surface.height, wood),
      new Fireflies(),
      new Mist(noise),
    );
  }

  /** Sizes in CSS pixels. The insets are the areas covered by the interface. */
  async resize(width: number, height: number, top: number, bottom: number): Promise<void> {
    this.renderer.setSize(width, height, false);
    this.rig.resize(width, height, top, bottom);
    const { home } = this.rig;
    this.landscape.layout(home, this.easel.lanternX, this.easel.lanternY);
    this.mist.layout(home);
    this.fireflies.layout(home);
    this.stars.layout(home, this.surface.height);
    this.sky.layout(home);
    await this.showSky(landscapeShare(home) > 0.4 ? "landscape" : "portrait");
  }

  private async showSky(shape: SkyShape): Promise<void> {
    if (this.shownSky === shape) return;
    this.shownSky = shape;
    const folder = `${this.level.folder}/scene`;
    if (!this.skyTextures.has(shape)) {
      this.skyTextures.set(shape, Promise.all([this.textureLoader.loadAsync(`${folder}/sky-${shape}.webp`), this.textureLoader.loadAsync(`${folder}/sky-${shape}-flow.png`)]));
    }
    const [strokes, flow] = await this.skyTextures.get(shape)!;
    // The screen may have been turned again while the files were loading.
    if (this.shownSky !== shape) return;
    this.sky.setTextures(strokes, flow);
    this.sky.layout(this.rig.home);
  }

  render(time: number, elapsedMilliseconds: number): void {
    this.resolution.addFrame(elapsedMilliseconds);
    const pixelRatio = this.resolution.pixelRatio;
    this.rig.update(time, Math.min(elapsedMilliseconds / 1000, 0.1));
    const { zoom, pixelsPerUnit } = this.rig;
    this.surface.update(time, pixelRatio);
    this.labels.update(pixelsPerUnit);
    this.sky.update(time);
    this.sky.uniforms.uAwake!.value = this.awake;
    this.stars.update(time);
    this.mist.update(time);
    const flicker = this.easel.update(time);
    this.landscape.update(time, this.awake, zoom, flicker, pixelsPerUnit * pixelRatio);
    this.fireflies.update(time, this.awake, zoom, pixelRatio);
    this.droplets.update(time, pixelRatio, pixelsPerUnit);
    this.sparkles.update(time, pixelRatio, pixelsPerUnit);
    this.renderer.render(this.scene, this.rig.camera);
  }
}
