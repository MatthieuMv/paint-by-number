import { Material, Texture, type Camera, type Mesh, type Object3D, type Scene, type WebGLRenderer } from "three";

/**
 * Three.js sends a picture to the graphics card, and compiles a shader, when they are first drawn.
 * For an element that a color brings in, that is the middle of its reward, and the game freezes for several frames.
 * This does all of it while the painting is loading.
 */
export class GraphicsWarmUp {
  private readonly ready = new WeakSet<Texture>();

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly scene: Scene,
    private readonly camera: Camera,
  ) {}

  /** Does nothing for what is ready already, so it can be called each time something may be new. */
  async prepare(objects: readonly Object3D[]): Promise<void> {
    const textures = new Set(objects.flatMap((object) => texturesOf(object)).filter((texture) => !this.ready.has(texture)));
    if (textures.size === 0) return;
    // Give the driver the shaders while we upload the pictures.
    const compiling = objects.map((object) => this.renderer.compileAsync(object, this.camera, this.scene));
    for (const texture of textures) {
      this.renderer.initTexture(texture);
      this.ready.add(texture);
    }
    await Promise.all(compiling);
    this.drawHidden();
  }

  /** Graphics drivers finish their work on the first real draw. The normal picture replaces this one before it is shown. */
  private drawHidden(): void {
    const changed: { object: Object3D; visible: boolean; frustumCulled: boolean }[] = [];
    this.scene.traverse((object) => {
      changed.push({ object, visible: object.visible, frustumCulled: object.frustumCulled });
      object.visible = true;
      object.frustumCulled = false;
    });
    this.renderer.render(this.scene, this.camera);
    for (const { object, visible, frustumCulled } of changed) Object.assign(object, { visible, frustumCulled });
    this.renderer.render(this.scene, this.camera);
  }
}

function texturesOf(root: Object3D): Texture[] {
  const textures: Texture[] = [];
  root.traverse((object) => {
    const { material } = object as Partial<Mesh>;
    if (!(material instanceof Material)) return;
    const { uniforms = {}, map } = material as { uniforms?: Record<string, { value: unknown }>; map?: unknown };
    for (const value of [map, ...Object.values(uniforms).map((uniform) => uniform.value)]) if (value instanceof Texture) textures.push(value);
  });
  return textures;
}
