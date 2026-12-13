import { Scene, TextureLoader, WebGLRenderer, type Texture } from "three";
import { PARTICLES } from "../config/sceneConfig";
import type { Comfort } from "../core/comfort";
import { NUMBER_SCALE } from "../config/paintingConfig";
import { AdaptiveResolution } from "../core/adaptiveResolution";
import type { Cut, Level } from "../levels/level";
import { Board } from "../painting/board";
import type { PaintingData } from "../painting/loadPainting";
import { createNoiseTexture } from "../painting/noiseTexture";
import type { PaintingSurface } from "../painting/paintingSurface";
import { CameraRig } from "./cameraRig";
import { Easel } from "./easel";
import { Fireflies } from "./fireflies";
import { Landscape } from "./landscape";
import { Mist } from "./mist";
import { ParticlePool } from "./paintParticles";
import { landscapeShare } from "./placement";
import { Sky } from "./sky";
import type { Stars } from "./stars";

type SkyShape = "portrait" | "landscape";

const PARTICLE_ORDER = 10;

/** Owns the renderer and everything that is drawn. Knows nothing about the rules. */
export class Stage {
  readonly droplets = new ParticlePool(PARTICLES.dropletCapacity, "droplet");
  readonly sparkles = new ParticlePool(PARTICLES.sparkleCapacity, "sparkle");
  private readonly resolution: AdaptiveResolution;
  private readonly skyTextures = new Map<SkyShape, Promise<[Texture, Texture]>>();
  private readonly boards = new Map<Cut, Promise<Board>>();
  private shownSky: SkyShape | null = null;
  /** From 0 (asleep) to 1 (fully awake): follows the progress of the painting. */
  awake = 0;
  private comfort: Comfort = { colorblind: false, numberSize: "normal", reducedMotion: false };
  /** Time for everything that moves by itself. Stands still when the player wants less movement. */
  private sceneTime = 0;

  private constructor(
    private readonly level: Level,
    private readonly renderer: WebGLRenderer,
    private readonly textureLoader: TextureLoader,
    private readonly scene: Scene,
    private readonly createBoard: (cut: Cut) => Promise<Board>,
    private board: Board,
    readonly rig: CameraRig,
    private readonly sky: Sky,
    private readonly landscape: Landscape,
    private readonly easel: Easel,
    private readonly fireflies: Fireflies,
    private readonly mist: Mist,
  ) {
    this.resolution = new AdaptiveResolution(renderer);
    this.droplets.points.renderOrder = this.sparkles.points.renderOrder = PARTICLE_ORDER;
    scene.add(sky.mesh, ...landscape.meshes, mist.group, easel.group, ...board.meshes, fireflies.points, this.droplets.points, this.sparkles.points);
  }

  get data(): PaintingData {
    return this.board.data;
  }

  get surface(): PaintingSurface {
    return this.board.surface;
  }

  get stars(): Stars {
    return this.board.stars;
  }

  static async load(canvas: HTMLCanvasElement, level: Level, cut: Cut): Promise<Stage> {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setClearColor("#0b1230");
    const textureLoader = new TextureLoader();
    const loadTexture = (path: string): Promise<Texture> => textureLoader.loadAsync(`${level.folder}/${path}`);
    const [painting, flow, wood, windows, layers] = await Promise.all([
      loadTexture("painting.webp"),
      loadTexture("flow.png"),
      loadTexture("scene/wood.webp"),
      fetch(`${level.folder}/scene/village.json`).then((response) => response.json() as Promise<{ windows: [number, number][] }>),
      Promise.all(level.layers.map((layer) => loadTexture(`scene/${layer.texture}`))),
    ]);
    painting.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const noise = createNoiseTexture();
    const createBoard = (wanted: Cut): Promise<Board> => Board.load(level, wanted, { painting, flow, noise });
    const board = await createBoard(cut);
    const { height } = board.surface;
    const stage = new Stage(
      level,
      renderer,
      textureLoader,
      new Scene(),
      createBoard,
      board,
      new CameraRig(height),
      new Sky(noise),
      new Landscape(level.layers, layers, windows.windows, level.villageLayer),
      new Easel(height, wood),
      new Fireflies(),
      new Mist(noise),
    );
    stage.boards.set(cut, Promise.resolve(board));
    return stage;
  }

  /** Boards stay in memory, so going back and forth between two cuts is instant. */
  loadBoard(cut: Cut): Promise<Board> {
    let board = this.boards.get(cut);
    if (!board) {
      board = this.createBoard(cut);
      // Forgets a failed download, so the next attempt starts again.
      board.catch(() => this.boards.delete(cut));
      this.boards.set(cut, board);
    }
    return board;
  }

  showBoard(board: Board): void {
    this.scene.remove(...this.board.meshes);
    this.board = board;
    this.scene.add(...board.meshes);
    board.stars.layout(this.rig.home, board.surface.height);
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

  setComfort(comfort: Comfort): void {
    this.comfort = comfort;
    this.rig.motionAmount = comfort.reducedMotion ? 0 : 1;
    this.droplets.isQuiet = this.sparkles.isQuiet = comfort.reducedMotion;
  }

  render(time: number, elapsedMilliseconds: number): void {
    this.resolution.addFrame(elapsedMilliseconds);
    const pixelRatio = this.resolution.pixelRatio;
    const elapsed = Math.min(elapsedMilliseconds / 1000, 0.1);
    if (!this.comfort.reducedMotion) this.sceneTime += elapsed;
    const { sceneTime } = this;
    this.rig.update(sceneTime, elapsed);
    const { zoom, pixelsPerUnit } = this.rig;
    this.surface.update(time, sceneTime, pixelRatio, this.comfort.colorblind);
    this.board.labels.update(pixelsPerUnit, NUMBER_SCALE[this.comfort.numberSize]);
    this.sky.update(sceneTime);
    this.sky.uniforms.uAwake!.value = this.awake;
    this.stars.update(sceneTime);
    this.mist.update(sceneTime);
    const flicker = this.easel.update(sceneTime);
    this.landscape.update(sceneTime, this.awake, zoom, flicker, pixelsPerUnit * pixelRatio);
    this.fireflies.update(sceneTime, this.awake, zoom, pixelRatio);
    this.droplets.update(time, pixelRatio, pixelsPerUnit);
    this.sparkles.update(time, pixelRatio, pixelsPerUnit);
    this.renderer.render(this.scene, this.rig.camera);
  }
}
