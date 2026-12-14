import type { HomeView } from "../../scene/cameraRig";
import { mix } from "../../scene/placement";
import { sideShare } from "./roomPlaces";
import type { LightLayout } from "./lightLayout";
import type { Gestures, Paint } from "./lightPieces";

export function oakTable(paint: Paint, cues: Gestures) {
  const oak = paint({
    source: [966, 803, 1320, 907], depth: 2.8, arrival: cues.oak,
    paint: `
      // Mirror a clear area of wood to keep the surface bare until the necklace arrives.
      color = pigment(vec2(abs(fract(at.x * 3.4) * 2. - 1.), at.y));
      color *= 1.55 - .9 * at.x + .14 * at.y;
      // When the front edge falls under the pots, pick out the far edge as well.
      float cut = uCloseView * smoothstep(at.x - .10, at.x + .10, bevel);
      color *= 1. - .44 * cut * smoothstep(.82, 1., at.y);
      color += vec3(.24,.16,.08) * cut * (1.-smoothstep(.0,.018,abs(at.y-.95)));
      alpha = reveal(at.x);
    `,
  });
  const bevel = paint({
    source: [301, 910, 1532, 939], depth: 2.75, arrival: cues.bevel,
    bend: `point.y = 1. - (1. - point.y) * uArrival;`,
    paint: `float below = (1.-at.y) * 6.;
      color = pigment(vec2(at.x, 1.-min(below, .99)));
      color = mix(color, pigment(vec2(at.x, .1+.22*abs(sin(below*2.)))) * .57, smoothstep(.68,1.3,below));
      color *= pow(at.y, 3.);`,
  });
  const sun = paint({
    source: [492, 805, 677, 905], depth: 2.7, arrival: cues.sun,
    paint: `
      alpha = reveal(at.x) * smoothstep(0., .2, at.x) * (1.-smoothstep(.59,1.,at.x));
      alpha *= smoothstep(0.,.16,at.y) * (1.-smoothstep(.8,1.,at.y));
    `,
  });
  const shadow = paint({
    source: [400, 830, 420, 835], depth: 2.6, arrival: cues.jug,
    paint: `
      alpha *= .78 * (1. - smoothstep(.12, .5, length(at-.5)));
      color = vec3(.075,.034,.02);
    `,
  });
  // The leading curl rolls out along the board. The loose fold then drops over its edge.
  const linen = paint({
    source: [1, 772, 460, 939], depth: 1.1, arrival: cues.linen, grid: [52, 18],
    bend: `
      float freeEdge = max(0., position.x - uArrival);
      float angle = freeEdge * 8.;
      point.x -= freeEdge - sin(angle) / 8.;
      point.y += .29 * (1.-cos(angle));
      point.z += .19 * sin(angle);
      vShade = .84 + .13 * cos(angle);
      float overhang = (1.-fold) * (1.-position.y);
      point.y += .48 * overhang;
      point.z -= overhang * .32;
    `,
    paint: `
      at.x = abs(at.x*1.52 - .52);
      color = pigment(at);
      float crest = .83 + .116 * sin(at.x * 5.2 + .32) - .26 * smoothstep(.40,.81,at.x);
      float hem = .27 * smoothstep(.32,.68,at.x) + .047 * sin(11.*at.x);
      float edge = min(crest - at.y, at.y - hem);
      edge = min(edge, (.995 - at.x) * 2.5 - abs(at.y-.44) * .57);
      alpha = smoothstep(.0,.028,edge) * (1.-smoothstep(uArrival, uArrival+.23, vLocal.x));
      color *= (.77 + .23 * fold) * smoothstep(-.16,.22,vLocal.x);
    `,
  });
  return (home: HomeView, { left, back, front, foot, jugLeft, jugWidth, linenWidth, linenHeight }: LightLayout) => {
    const thickness = back - front;
    // Keep the oak grain running along the board when the phone crops its sides.
    const halfWidth = Math.max(home.width, thickness * 6);
    oak.place(home, -halfWidth, front, 2 * halfWidth, thickness);
    bevel.place(home, -home.width, front - home.height * .32, 2 * home.width, home.height * .32);
    sun.place(home, jugLeft, front, 2.4 * jugWidth, thickness);
    shadow.place(home, jugLeft + jugWidth * .12, foot - jugWidth * .073, jugWidth * 1.6, jugWidth * .17);
    linen.place(home, left - linenWidth * .52, front - linenHeight * .12, linenWidth * 1.52, linenHeight);
    cues.linen.aim(home, left + linenWidth * .59, front + linenHeight * .52, 1.1);
    cues.oak.aim(home, 0, back - .22, 2.8);
    cues.bevel.aim(home, left * .72, mix(back, front, sideShare(home)), 2.75);
    cues.fold.aim(home, left + linenWidth * .45, front + linenHeight * .26, 1.1);
  };
}
