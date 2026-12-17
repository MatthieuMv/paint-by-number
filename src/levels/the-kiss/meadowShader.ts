import { Mesh, PlaneGeometry, ShaderMaterial, type Texture, Vector2 } from "three";
import { spriteLayer } from "../../scene/spriteLayer";
import { HEIGHT, TILES, WIDTH } from "./art";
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

export function gardenLayer(atlas: Texture) {
  return spriteLayer(atlas, TILES, WIDTH, HEIGHT, UNIT, "hanging meadow");
}
export type Group = ReturnType<ReturnType<typeof gardenLayer>["begin"]>;
export type Place = ReturnType<Group>;
