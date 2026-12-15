import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type Texture,
  Vector2,
} from "three";
import { HEIGHT, TILES, WIDTH, type Piece } from "./art";
import { UNIT, type Meadow } from "./meadowLayout";

export function skyLayer(sky: Texture) {
  const size = new Vector2();
  const mesh = new Mesh(
    new PlaneGeometry(1, 1),
    new ShaderMaterial({
      uniforms: { sky: { value: sky }, size: { value: size } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 at;
      void main(){
        at=vec2(uv.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec2 at;
      uniform sampler2D sky;
      uniform vec2 size;
      void main(){
        vec2 p=(at*2.-.5)*size;
        vec2 uv=vec2(.5+(p.x-size.x*.5)/1550.,1.-p.y/(1550.*257./1033.));
        vec3 ground=texture2D(sky,uv).rgb;
        vec4 shade=mix(vec4(0.,11.,10.,173.),vec4(0.,27.,26.,36.),clamp(p.y/size.y/.47,0.,1.));
        shade=mix(shade,vec4(0.,4.,7.,188.),clamp((p.y/size.y-.47)/.53,0.,1.))/255.;
        gl_FragColor=vec4(mix(ground,shade.rgb,shade.a),1.);
      }
    `,
    }),
  );
  mesh.name = "teal ground";
  mesh.renderOrder = -2;
  return {
    mesh,
    layout({ home, w, h }: Meadow) {
      mesh.position.set(0, home.centerY, -home.distance * 0.16);
      mesh.scale.set(home.width * 2.32, home.height * 2.32, 1);
      size.set(w, h);
    },
  };
}

// One ordered draw for the whole garden. Only the positions, opacity and soft
// growing edge change during a reward. The atlas never needs another upload.
export function gardenLayer(atlas: Texture) {
  const capacity = 1024,
    stride = 7;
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
  mesh.name = "hanging meadow";
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  let cursor = 0;
  function begin(view: Meadow) {
    cursor = 0;
    const { mid, h, home } = view;
    // Map a local origin and mirrored axes into the home camera. The slope
    // belongs to the whole bank, including its hanging stems and gold threads.
    return function group(originX: number, originY: number, depth: number, mirror = false, slope = 0) {
      const sign = mirror ? -1 : 1,
        unit = UNIT * (1 + depth);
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
      ) {
        if (opacity <= 0) return;
        const [left, top, pixels, rows] = TILES[name];
        const rise = height ?? (width * rows) / pixels;
        const baseX = originX + sign * (x * along - y * down),
          baseY = originY + x * down + y * along;
        const facing = flip ? -1 : 1;
        const cosine = Math.cos(slope + facing * angle),
          sine = Math.sin(slope + facing * angle);
        for (let corner = 0; corner < 4; corner++) {
          const u = corner % 2,
            v = corner < 2 ? cropTop : 1;
          const dx = (u - anchorX) * width * facing,
            dy = (v - anchorY) * rise;
          vertices[cursor++] = (baseX + sign * (dx * cosine - dy * sine) - mid) * unit;
          vertices[cursor++] = home.centerY + (h / 2 - baseY - dx * sine - dy * cosine) * unit;
          vertices[cursor++] = -home.distance * depth;
          vertices[cursor++] = (left + u * pixels) / WIDTH;
          vertices[cursor++] = 1 - (top + v * rows) / HEIGHT;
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
      if (cursor > vertices.length) throw new Error("Too many pieces in the hanging meadow");
      geometry.setDrawRange(0, (6 * cursor) / (4 * stride));
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0, cursor);
      buffer.needsUpdate = true;
    },
  };
}
export type Group = ReturnType<ReturnType<typeof gardenLayer>["begin"]>;
export type Place = ReturnType<Group>;
