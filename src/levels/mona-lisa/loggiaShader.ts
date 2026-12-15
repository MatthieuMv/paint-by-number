export const VERTEX = `
  varying vec2 at;
  void main() {
    at = vec2(uv.x, 1.-uv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

// Both banks use the same valley at its original scale. Mirror the outer edges
// and feather the join where the road and river meet behind the lift.
export const LANDSCAPE = `
  varying vec2 at;
  uniform sampler2D ink, valley, washes;
  uniform vec2 size;
  uniform vec4 banks;
  uniform vec2 mist;
  uniform float cue[13];
  const float scale = 1280./1672.;

  float wash(vec2 p, float tile, float amount, float along) {
    if (amount <= 0.) return 0.;
    vec2 cell = vec2(mod(tile,4.),floor(tile/4.));
    vec2 uv = (cell + clamp(p/vec2(1672.,944.),.003,.997))/vec2(4.,3.);
    float edge = 1.4*amount - clamp(along,0.,1.);
    return texture2D(washes,vec2(uv.x,1.-uv.y)).a * smoothstep(0.,.4,edge);
  }
  float coverage(vec2 p, bool east) {
    if(cue[12] >= 1.) return 1.;
    float remaining = 1.;
    if (east) {
      remaining *= 1.-wash(p,0.,cue[1],(p.y-345.)/145.);
      remaining *= 1.-wash(p,1.,cue[2],(p.y-415.)/191.);
      remaining *= 1.-wash(p,2.,cue[4],(p.x-674.)/570.);
      remaining *= 1.-wash(p,3.,cue[8],(p.y-118.)/566.);
      remaining *= 1.-wash(p,4.,cue[9],(p.y-447.)/376.);
    } else {
      remaining *= 1.-wash(p,5.,cue[3],p.x/430.);
      remaining *= 1.-wash(p,6.,cue[4],(p.x-250.)/750.);
      remaining *= 1.-wash(p,7.,cue[5],(p.x-81.)/369.);
      remaining *= 1.-wash(p,8.,cue[6],(p.x-303.)/279.);
      remaining *= 1.-wash(p,9.,cue[7],(p.y-385.)/338.);
      remaining *= 1.-wash(p,10.,cue[10],p.x/785.);
    }
    float fog = mix(1.,cue[12],clamp((p.y-130.)/280.,0.,1.));
    return 1.-remaining*(1.-fog*(.42*cue[0]+.58*cue[12]));
  }
  vec3 bank(vec3 under, vec2 p, bool east) {
    float offset = east ? 672. : 0.;
    float x = east ? 611.+(p.x-banks.y)/scale : 308.+(p.x-banks.x)/scale;
    vec2 source = vec2(offset+1000.-abs(mod(x,2000.)-1000.),(p.y-banks.z)/scale);
    vec3 paint = texture2D(valley,vec2(source.x/1672.,1.-source.y/941.)).rgb;
    return mix(under,paint,coverage(source,east));
  }
  void main() {
    vec2 p = (at-.25)*size;
    float mid = size.x*.25;
    vec3 sky = texture2D(ink,vec2(.5+(p.x-mid)/1280.,1.-abs(p.y-mist.x)/(941.*scale))).rgb;
    float dusk = clamp((p.y-mist.y+300.)/300.,0.,1.);
    sky = mix(sky,vec3(34.,33.,15.)/255.,dusk);
    float start = max(0.,banks.z);
    float row = (p.y-start)/(banks.z+940.*scale-start);
    float fade = clamp(min(row/(.1+.12*banks.w),(1.-row)/.29),0.,1.);
    if (fade > 0. && cue[0] > 0.) {
      float join = clamp((p.x-mid+53.)/106.,0.,1.);
      vec3 land = sky;
      if(join < 1.) land = bank(sky,p,false);
      if(join > 0.) land = mix(land,bank(sky,p,true),join);
      sky = mix(sky,land,fade);
    }
    gl_FragColor = vec4(mix(sky,vec3(50.,45.,21.)/255.,.18),1.);
  }
`;

export const SPRITE = `
  varying vec2 at;
  uniform sampler2D ink;
  uniform vec2 size;
  uniform float opacity, progress;
  void main() {
    vec2 st = at;
    float alpha = opacity;
    #if defined(SHADOW)
      gl_FragColor = vec4(vec3(23.,11.,2.)/255.,alpha*max(0.,1.-length(2.*at-1.)));
      return;
    #elif defined(SILL)
      float y = at.y*size.y;
      st = vec2(.5+(at.x-.5)*size.x/1350.,.476+(y-progress)/450.);
      vec3 stone = texture2D(ink,vec2(st.x,1.-st.y)).rgb;
      float t = clamp(y/(progress+138.),0.,1.);
      vec4 tone = (t<.35 ? mix(vec4(34.,22.,5.,163.),vec4(52.,32.,11.,68.),t/.35)
                         : mix(vec4(52.,32.,11.,68.),vec4(23.,14.,8.,187.),(t-.35)/.65))/255.;
      gl_FragColor = vec4(mix(stone,tone.rgb,tone.a),1.);
      return;
    #elif defined(COLUMN)
      float y = (1.-at.y)*size.y;
      if(y > mix(129.,size.y,progress)) discard;
      // Repeat only the straight shaft above the carved base.
      st.y = (y <= 645. ? 941.-y/.75 : 81.+300.-abs(mod((y-645.)/.75,600.)-300.))/941.;
    #elif defined(CRAGS)
      alpha *= clamp((.99-at.y)/.25,0.,1.);
    #elif defined(BRIDGE)
      if(at.y < .67*(1.-progress)) discard;
    #elif defined(REFLECTION)
      float y = floor(at.y*12.)*2.;
      if(at.y*24.-y > 1.3) discard;
      st.x += 2.*sin(y*9.)/148.;
      st.y = 1.-(15.+y*5.-(at.y*24.-y)*6./1.3)/131.;
      alpha *= 1.-y/24.;
    #elif defined(LIFT)
      st.y = progress == 0. ? at.y*230./1536. : (1180.+356.*at.y)/1536.;
    #endif
    vec4 colour = texture2D(ink,vec2(st.x,1.-st.y));
    gl_FragColor = vec4(colour.rgb,colour.a*alpha);
  }
`;
