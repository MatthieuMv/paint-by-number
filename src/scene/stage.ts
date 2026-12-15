import { Scene, Texture, WebGLRenderer } from "three";
import { NUMBER_SCALE } from "../config/paintingConfig";
import { PARTICLES } from "../config/sceneConfig";
import { AdaptiveResolution } from "../core/adaptiveResolution";
import type { Comfort } from "../core/comfort";
import type { Cut, Level } from "../levels/level";
import { Board } from "../painting/board";
import { fetchChecked, loadPainting, type PaintingData } from "../painting/loadPainting";
import { createNoiseTexture } from "../painting/noiseTexture";
import { NumberLabels } from "../painting/numberLabels";
import { PaintingSurface } from "../painting/paintingSurface";
import { CameraRig } from "./cameraRig";
import { GraphicsWarmUp } from "./graphicsWarmUp";
import { ParticlePool } from "./paintParticles";
import { loadImage } from "./loadImage";
import type { SceneBuilder, SceneModule, SceneMoment } from "./sceneModule";
import { Unfolding } from "./unfolding";

const PARTICLE_ORDER = 10;

interface StageAssets {
  painting: HTMLImageElement;
  flow: HTMLImageElement;
  noise: ReturnType<typeof createNoiseTexture>;
  buildScene: SceneBuilder;
}

function textureOf(image: HTMLImageElement): Texture {
  const texture = new Texture(image);
  texture.needsUpdate = true;
  return texture;
}

/** Owns the renderer and everything that is drawn. Knows nothing about the rules, nor about what the scene shows. */
export class Stage {
  readonly droplets = new ParticlePool(PARTICLES.dropletCapacity, "droplet");
  private readonly resolution: AdaptiveResolution;
  private readonly warmUp: GraphicsWarmUp;
  private readonly boards = new Map<Cut, Promise<Board>>();
  /** From 0 (asleep) to 1 (fully awake): follows the progress of the painting. */
  awake = 0;
  private comfort: Pick<Comfort, "colorblind" | "numberSize" | "reducedMotion"> = { colorblind: false, numberSize: "normal", reducedMotion: false };
  /** Time for everything that moves by itself. It does not jump after a pause. */
  private sceneTime = 0;

  private constructor(
    private readonly renderer: WebGLRenderer,
    private readonly scene: Scene,
    private readonly modules: SceneModule[],
    readonly unfolding: Unfolding,
    private readonly createBoard: (cut: Cut) => Promise<Board>,
    private board: Board,
    readonly rig: CameraRig,
    readonly sparkles: ParticlePool,
  ) {
    this.resolution = new AdaptiveResolution(window.devicePixelRatio);
    renderer.setPixelRatio(this.resolution.pixelRatio);
    this.warmUp = new GraphicsWarmUp(renderer, scene, rig.camera);
    this.droplets.points.renderOrder = this.sparkles.points.renderOrder = PARTICLE_ORDER;
    scene.add(...modules.flatMap((module) => module.objects), ...board.objects, this.droplets.points, this.sparkles.points);
  }

  get pixelRatio(): number {
    return this.resolution.pixelRatio;
  }

  get data(): PaintingData {
    return this.board.data;
  }

  get surface(): PaintingSurface {
    return this.board.surface;
  }

  static async prepare(level: Level, signal: AbortSignal) {
    signal.throwIfAborted();
    const folder = `${level.folder}/scene`;
    const noise = createNoiseTexture();
    const loading = new Map<string, Promise<Texture>>();
    const [buildScene] = await Promise.all([
      level.loadScene({
        noise,
        loadTexture: (path) => {
          const url = typeof path === "string" ? `${folder}/${path}` : path.href;
          const texture = loading.get(url) ?? loadImage(url, signal).then(textureOf);
          loading.set(url, texture);
          return texture;
        },
        loadData: async (path) => (await fetchChecked(`${folder}/${path}`, signal)).json(),
      }),
      NumberLabels.loadFont(),
    ]);
    return { noise, buildScene };
  }

  static create(canvas: HTMLCanvasElement, level: Level, cut: Cut, firstData: PaintingData, assets: StageAssets, signal: AbortSignal): Stage {
    const { noise, buildScene } = assets;
    const painting = textureOf(assets.painting);
    const flow = textureOf(assets.flow);
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor(level.background);
    // Asking for the errors of a shader waits until it is compiled.
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
    painting.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const textures = { painting, flow, noise };
    const firstSurface = new PaintingSurface(firstData, textures, level.look);
    const { modules, elements, finale } = buildScene(firstSurface.height);
    const firstBoard = new Board(firstData, firstSurface);
    const createBoard = async (wanted: Cut): Promise<Board> => {
      const data = await loadPainting(`${level.folder}/${wanted}`, signal);
      return new Board(data, new PaintingSurface(data, textures, level.look));
    };
    const sparkles = new ParticlePool(PARTICLES.sparkleCapacity, level.look.sparkles.kind);
    const stage = new Stage(renderer, new Scene(), modules, new Unfolding(elements, finale), createBoard, firstBoard, new CameraRig(firstSurface.height, level.maxSheetWidth), sparkles);
    stage.boards.set(cut, Promise.resolve(firstBoard));
    return stage;
  }

  /** Boards stay in memory, so going back and forth between two cuts is instant. */
  loadBoard(cut: Cut): Promise<Board> {
    let board = this.boards.get(cut);
    if (!board) {
      board = this.createBoard(cut).then(async (created) => {
        await this.warmUp.prepare(created.objects);
        return created;
      });
      // Forgets a failed download, so the next attempt starts again.
      board.catch(() => this.boards.delete(cut));
      this.boards.set(cut, board);
    }
    return board;
  }

  showBoard(board: Board): void {
    this.scene.remove(...this.board.objects);
    this.board = board;
    this.scene.add(...board.objects);
  }

  /** Sizes in CSS pixels. The insets are the areas covered by the interface. */
  async resize(width: number, height: number, top: number, bottom: number): Promise<void> {
    this.renderer.setSize(width, height, false);
    this.rig.resize(width, height, top, bottom);
    const { home } = this.rig;
    await Promise.all(this.modules.map((module) => module.layout(home)));
    const start = performance.now();
    await this.warmUp.prepare(this.scene.children);
    performance.measure("graphics-warm-up", { start });
  }

  setComfort(comfort: Comfort): void {
    this.comfort = comfort;
  }

  /** Gives the whole graphics context back, with every picture and shader in it. The canvas cannot be used again. */
  dispose(): void {
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  render(time: number, elapsedMilliseconds: number): void {
    const isResolutionChanged = this.resolution.addFrame(elapsedMilliseconds);
    const { pixelRatio } = this.resolution;
    if (isResolutionChanged) this.renderer.setPixelRatio(pixelRatio);
    const elapsed = Math.min(elapsedMilliseconds / 1000, 0.1);
    this.sceneTime += elapsed;
    this.rig.update(this.sceneTime, elapsed);
    const { zoom, pixelsPerUnit } = this.rig;
    this.surface.update(time, this.sceneTime, pixelRatio, this.comfort.colorblind);
    this.board.labels.update(pixelsPerUnit, NUMBER_SCALE[this.comfort.numberSize]);
    const moment: SceneMoment = { time: this.sceneTime, awake: this.awake, reducedMotion: this.comfort.reducedMotion, zoom, pixelRatio, pixelsPerUnit };
    for (const module of this.modules) module.update(moment);
    this.droplets.update(time, pixelRatio, pixelsPerUnit);
    this.sparkles.update(time, pixelRatio, pixelsPerUnit);
    this.renderer.render(this.scene, this.rig.camera);
  }
}
