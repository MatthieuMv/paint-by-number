import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  ShaderMaterial,
  type Texture,
} from "three";
import type { HomeView } from "./cameraRig";

export type Tile = readonly [left: number, top: number, width: number, height: number];

/** One ordered draw for the cutouts. Entrances move the vertices without uploading the atlas again. */
export function spriteLayer<Piece extends string>(
  atlas: Texture,
  tiles: Record<Piece, Tile>,
  atlasWidth: number,
  atlasHeight: number,
  referenceUnit: number,
  label: string,
  capacity = 1024,
) {
  const stride = 7;
  const vertices = new Float32Array(capacity * 4 * stride);
  const buffer = new InterleavedBuffer(vertices, stride).setUsage(DynamicDrawUsage);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new InterleavedBufferAttribute(buffer, 3, 0));
  geometry.setAttribute("uv", new InterleavedBufferAttribute(buffer, 2, 3));
  geometry.setAttribute("paint", new InterleavedBufferAttribute(buffer, 2, 5));
  const indices: number[] = [];
  for (let start = 0; start < capacity * 4; start += 4)
    indices.push(start, start + 2, start + 1, start + 2, start + 3, start + 1);
  geometry.setIndex(indices);
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      forceSinglePass: true,
      uniforms: { atlas: { value: atlas } },
      vertexShader: `
      attribute vec2 paint;
      varying vec4 pigment;
      void main(){
        pigment=vec4(uv,paint);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      uniform sampler2D atlas;
      varying vec4 pigment;
      void main(){
        vec4 colour=texture2D(atlas,pigment.xy);
        gl_FragColor=vec4(colour.rgb,colour.a*pigment.z*clamp(pigment.w,0.,1.));
      }
    `,
    }),
  );
  mesh.name = label;
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  let cursor = 0;
  function begin(view: { mid: number; h: number; home: HomeView }) {
    cursor = 0;
    const { mid, h, home } = view;
    // A group shares its slope, depth and mirrored axes in the home camera.
    return function group(originX: number, originY: number, depth: number, mirror = false, slope = 0) {
      const sign = mirror ? -1 : 1,
        unit = referenceUnit * (1 + depth);
      const along = Math.cos(slope),
        down = Math.sin(slope);
      return function place(
        name: Piece,
        x: number,
        y: number,
        width: number,
        opacity = 1,
        angle = 0,
        anchorX = 0,
        anchorY = 0,
        flip = false,
        edge = 1,
        falloff = 0,
        height?: number,
        cropTop = 0,
        cropRight = 1,
      ) {
        if (opacity <= 0) return;
        const [left, top, pixels, rows] = tiles[name];
        const rise = height ?? (width * rows) / pixels;
        const baseX = originX + sign * (x * along - y * down),
          baseY = originY + x * down + y * along;
        const facing = flip ? -1 : 1;
        const cosine = Math.cos(slope + facing * angle),
          sine = Math.sin(slope + facing * angle);
        for (let corner = 0; corner < 4; corner++) {
          const u = (corner % 2) * cropRight,
            v = corner < 2 ? cropTop : 1;
          const dx = (u - anchorX) * width * facing,
            dy = (v - anchorY) * rise;
          vertices[cursor++] = (baseX + sign * (dx * cosine - dy * sine) - mid) * unit;
          vertices[cursor++] = home.centerY + (h / 2 - baseY - dx * sine - dy * cosine) * unit;
          vertices[cursor++] = -home.distance * depth;
          vertices[cursor++] = (left + u * pixels) / atlasWidth;
          vertices[cursor++] = 1 - (top + v * rows) / atlasHeight;
          vertices[cursor++] = opacity;
          vertices[cursor++] = edge - u * falloff;
        }
      };
    };
  }
  return {
    mesh,
    begin,
    finish() {
      if (cursor > vertices.length) throw new Error("Too many pieces in " + label);
      geometry.setDrawRange(0, (6 * cursor) / (4 * stride));
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, cursor);
      buffer.needsUpdate = true;
    },
  };
}
