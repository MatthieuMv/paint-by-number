import { Shape } from "three";
import type { HomeView } from "../../scene/cameraRig";
import type { LightLayout } from "./lightLayout";
import type { Gestures, Paint } from "./lightPieces";

/** The handle has a real opening. The wall and cast shadow remain visible through it. */
export function jugAndCurtain(paint: Paint, cues: Gestures) {
  const body = new Shape();
  body.moveTo(214, 580);
  body.lineTo(333, 580);
  body.bezierCurveTo(320, 639, 327, 634, 352, 667);
  body.bezierCurveTo(396, 726, 372, 785, 352, 826);
  body.quadraticCurveTo(280, 841, 198, 824);
  body.bezierCurveTo(161, 748, 170, 699, 205, 658);
  body.quadraticCurveTo(224, 639, 214, 580);
  const handle = new Shape();
  handle.moveTo(228, 595);
  handle.bezierCurveTo(144, 578, 135, 655, 181, 739);
  handle.lineTo(188, 703);
  handle.bezierCurveTo(164, 658, 172, 600, 229, 617);
  const lid = new Shape();
  lid.moveTo(193, 590);
  lid.quadraticCurveTo(191, 573, 207, 570);
  lid.lineTo(213, 545);
  lid.bezierCurveTo(195, 531, 215, 511, 226, 527);
  lid.quadraticCurveTo(233, 537, 219, 545);
  lid.lineTo(226, 568);
  lid.bezierCurveTo(242, 546, 305, 540, 323, 570);
  lid.lineTo(336, 571);
  lid.lineTo(336, 580);
  lid.lineTo(219, 583);
  lid.lineTo(219, 595);

  const jug = paint({
    source: [151, 522, 380, 834], depth: 1.65, arrival: cues.jug, outline: body,
    paint: `
      // The linen hides part of the foot in the study. Continue the curved glaze
      // there, and reserve the little white window for its own entrance.
      float base = 1. - smoothstep(.14, .26, at.y);
      color = mix(color, pigment(vec2(clamp(at.x,.19,.88),.30 - at.y * .5)), base);
      color *= .52 + .48 * smoothstep(.0,.24, at.y);
      float glint = smoothstep(.61,.87,color.g) * (1.-smoothstep(.45,.57,at.x));
      color *= 1. - glint * (1.-reflection) * mix(.73, .32, uCloseView);
      color += vec3(.24,.23,.17) * glint * sin(reflection * 3.14159);
      alpha = reveal(at.y + .05 * sin(at.x * 13.));
    `,
  });
  const loop = paint({
    source: [151, 522, 380, 834], depth: 1.62, arrival: cues.handle, outline: handle,
    paint: `alpha = reveal(1. - at.y);`,
  });
  const pewter = paint({
    source: [151, 522, 380, 834], depth: 1.59, arrival: cues.lid, outline: lid,
    bend: `
      float lift = (1. - uArrival) * .47;
      point.y += lift * (.26 + position.x);
      point.z += lift * position.x;
    `,
    paint: `color *= 1.25;`,
  });
  const velvet = paint({
    source: [1331, 0, 1669, 899], depth: 1.34, arrival: cues.velvet, grid: [50, 60],
    bend: `
      float loose = 1.-position.y;
      float fall = 1.-uArrival;
      float pleat = sin(17. * position.x + 2.4 * loose);
      point.y += loose * fall * (.93 + .04 * pleat);
      point.x += loose * (.19 * fall + .24 * (1.-gather));
      point.z += loose * (.16 + .26 * fall) * pleat;
      point.y -= .38 * smoothstep(.44,.62,position.x) * pow(loose,6.);
      point.y += .035 * loose * loose * (1.-gather) * (1. + pleat);
      vShade = .94 + .06 * pleat;
    `,
    paint: `
      at.x *= 1.73;
      color = pigment(vec2(1. - abs(1. - at.x),at.y));
      color *= 1. - .68 * smoothstep(.96,1.52,at.x);
      float edge = .5 * sqrt(at.y) + .028 * sin(10. * at.y);
      float hem = .028 - .011 * at.x + .012 * sin(8. * at.x) - .22 * smoothstep(.75,1.,at.x);
      alpha = smoothstep(edge, edge+.018,at.x) * smoothstep(hem,hem+.006,at.y);
      alpha *= smoothstep(.0,.15,uArrival);
      color *= .97 + .24 * cobalt;
    `,
  });
  return (home: HomeView, layout: LightLayout) => {
    const { jugLeft, jugWidth, jugHeight, foot, front, left, curtainWidth, top } = layout;
    for (const piece of [jug, loop, pewter]) piece.place(home, jugLeft, foot, jugWidth, jugHeight);
    cues.handle.aim(home, jugLeft + jugWidth * .1, foot + jugHeight * .58, 1.62);
    cues.lid.aim(home, jugLeft + jugWidth * .47, foot + jugHeight * .88, 1.59);
    cues.reflection.aim(home, jugLeft + jugWidth * .36, foot + jugHeight * .48, 1.65);
    const hem = front + (layout.back - front) * .09;
    velvet.place(home, -left - curtainWidth, hem, curtainWidth + home.width * .21, top - hem + home.height * .24);
    cues.velvet.aim(home, -left - curtainWidth * .25, top * .72, 1.34);
    cues.gather.aim(home, -left - curtainWidth * .65, hem + .34, 1.34);
  };
}
