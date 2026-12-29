// Draft battle textures for the KUIPS comparison, excluded from the game.
// The renderer supplies the integer lattice, noise and fbm of web/paint.js.
// [TESTED: 2026-12-29 · KUIPS and browser comparison, testcases/reports/2026-12-29_fields.md]
const common = `
  float sq(float x){return x*x;}
  float veil(float x,float width){return exp(-sq(x/width));}
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec2 flow(vec2 p){return vec2(fbm(p),fbm(p+vec2(4.72,7.1)))-.5;}
  // Local vortices carry the fine detail around the broad clouds.
  vec2 twist(vec2 p,vec2 at,float r,float a){
    vec2 d=p-at;
    return at+rot(a*exp(-dot(d,d)/(r*r)))*d;
  }
`

// A. Turquoise and violet clouds. The high ridges are thin veils of light.
const clouds = `
  vec2 q=twist(p,vec2(-.42,.16),.32,1.3);
  q=twist(q,vec2(.52,-.22),.27,-1.7);
  vec2 w=flow(q*2.7+6.32);
  vec2 s=q*3.1+w*1.16;
  float n=fbm(s+flow(s*1.45+17.83)*.51);
  float detail=fbm(s*4.8+3.*w);
  float t=smoothstep(-.64,.65,p.x+.32*p.y+.6*w.y);
  vec3 tone=mix(vec3(.01,.53,.58),vec3(.39,.14,.56),t);
  col=vec3(.014,.04,.112)+tone*(.055+.42*smoothstep(.22,.85,n));
  col+=vec3(.035,.07,.18)*smoothstep(.2,.8,w.y+.48);
  float mist=veil(n-.625,.104)*(.32+.68*detail);
  col+=mix(vec3(.05,.20,.21),vec3(.20,.08,.23),t)*mist;
  col+=vec3(.11,.15,.21)*veil(n-.65,.022)*detail*.6;
`

// B. Translucent membranes. A warped Voronoi field with soft double rims.
const cells = `
  vec2 w=flow(2.4*p+9.);
  vec2 q=(p+.29*w+.051*flow(8.*p))*4.3;
  float d=8.,next=8.,cell=0.;
  vec2 at=vec2(0.);
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
    vec2 k=floor(q)+vec2(i,j);
    vec2 v=k+.15+.7*vec2(hash(k),hash(k+37.))-q;
    float f=length(v);
    if(f<d){next=d;d=f;cell=hash(k-25.);at=v;}
    else next=min(next,f);
  }
  float dist=next-d;
  float pool=fbm(p*3.+w+34.);
  float light=.25+.75*smoothstep(.25,.84,pool);
  float t=smoothstep(-.45,.52,p.x-p.y*.57+w.x);
  vec3 glow=mix(vec3(.01,.46,.39),vec3(.085,.20,.53),t);
  float rim=veil(dist-.118,.06);
  float inner=smoothstep(.018,.2,dist);
  col=vec3(.013,.043,.095)+glow*(.04+.56*pool*pool+.18*cell*inner);
  float edge=.07*veil(dist,.085)+.13*veil(dist,.23)+.15*rim+.12*veil(dist-.135,.015);
  float halo=veil(d-.39,.18)*smoothstep(-.2,.46,at.y-at.x);
  col+=mix(vec3(.24,.86,.77),vec3(.31,.65,.99),t)*light*(edge+.16*halo*inner);
  col+=vec3(.06,.19,.16)*veil(d,.18)*cell;
`

// C. Folded streams of pigment. Fine and broad filaments follow one current.
const silk = `
  vec2 q=twist(p,vec2(-.41,-.09),.33,2.1);
  q=twist(q,vec2(.39,.15),.41,-2.36);
  vec2 w=flow(q*2.+3.45);
  float f=q.y+.3*q.x+.46*w.y+.10*sin(q.x*6.+w.x);
  float lane=fbm(vec2(q.x*2.4,f*8.)+10.);
  float ridge=fbm(vec2(f*58.,q.x*2.6)+w*.7);
  float t=smoothstep(-.42,.6,q.x-q.y*.55+w.x);
  float stripe=veil(f-.035,.13)+.67*veil(f+.365,.11)+.54*veil(f-.48,.16);
  vec3 dye=mix(vec3(.15,.16,.59),vec3(.53,.08,.29),t);
  col=vec3(.017,.027,.093)+vec3(.045,.054,.15)*(.18+lane);
  col+=dye*(.05+lane*.25+stripe*(.14+ridge*.37));
  float threads=veil(ridge-.62,.055)*.46+sq(ridge)*1.13;
  float folds=veil(sin(53.*f+.62*lane),.17)*.14+veil(f-.095,.023)*.35;
  col+=mix(vec3(.29,.42,.49),vec3(.59,.29,.26),t)*stripe*(threads+folds)*(.13+.64*lane);
`

// D. A star nursery with cold diffuse light and narrow copper dust lanes.
const dust = `
  vec2 q=rot(-.39)*p;
  vec2 w=flow(q*2.35+38.5);
  vec2 s=q*vec2(2.6,4.2)+w*1.12;
  float n=fbm(s+8.);
  float d=fbm(s*2.1+flow(s*1.4)*.68);
  float v=q.y+.43*w.y+.06*sin(q.x*6.);
  float band=veil(v,.225);
  float t=smoothstep(-.49,.53,q.x+.6*w.x);
  col=vec3(.017,.036,.083)+mix(vec3(.02,.245,.37),vec3(.14,.08,.29),t)*(.08+.74*n);
  col+=vec3(.12,.22,.48)*band*(.82*d+.32)*(1.-.88*t);
  float dust=band*smoothstep(.24,.72,n)*(.47+.8*d);
  col+=mix(vec3(.12,.27,.25),vec3(.87,.27,.083),smoothstep(-.56,.14,q.x))*dust;
  col*=1.-.62*smoothstep(.46,.69,d)*veil(v+.02,.18);
  col+=vec3(.48,.25,.094)*veil(d-.51,.045)*dust;
  float stars=hash(floor(gl_FragCoord.xy));
  col+=vec3(.24,.26,.31)*smoothstep(.983,1.,stars)*dust;
`

// A second plate of dust lanes. Like D, these use luminous gas interrupted
// by darker ridges. Each composition has a different large-scale geometry.
// [TESTED: 2026-12-29 · KUIPS and browser comparison, testcases/reports/2026-12-29_210.md]
export const soft=process.argv.includes('--soft')
const gas = `
  vec2 w=flow(q*2.9+offset);
  vec2 s=q*vec2(3.2,4.6)+w*1.35;
  float n=fbm(s+offset);
  float d=fbm(s*2.25+flow(s*1.7)*.91);
  float wisps=fbm(3.5*s+2.7*w);
  const float softness=${soft?'1.':'0.'};
  n=mix(n,.5,.18*softness);
  d=mix(d,.5,.28*softness);
  wisps=mix(wisps,.5,.53*softness);
`
const grains = `
  float grain=hash(gl_FragCoord.xy);
  col+=smoothstep(.984,1.,grain)*vec3(.31,.36,.45)*(.24+.76*n);
  col+=vec3(.008,.015,.025)*(wisps-.5);
`
const morePatterns={
  // Two arcs of gas with a dark channel between them.
  E:`
    vec2 q=rot(.36)*p;
    float offset=23.7;
    ${gas}
    float y=q.y+.37*w.y+.092*sin(q.x*5.);
    float ice=veil(y+.14,.14)*smoothstep(.17,.72,n);
    float fire=veil(y-.125,.106)*smoothstep(.23,.72,d);
    col=vec3(.018,.04,.109)+mix(vec3(.02,.31,.41),vec3(.31,.09,.38),smoothstep(-.52,.68,q.x))*(.1+.65*n);
    col+=vec3(.12,.59,.79)*ice*(.52+d*.62)+vec3(.77,.24,.13)*fire*(.5+.62*n);
    col+=vec3(.42,.27,.15)*veil(y-.07,.014+.049*softness)*wisps*(1.-.73*softness);
    col*=1.-.52*veil(y,.055+.039*softness)*smoothstep(.23,.62,wisps);
  `,
  // A cool crescent with a hot rim and a quiet centre.
  F:`
    vec2 q=twist(p,vec2(.24,-.14),.44,1.3);
    float offset=7.21;
    ${gas}
    float r=length((p-vec2(.14,-.11))*vec2(.79,1.))+.18*w.y+.065*(n-.5);
    float ring=veil(r-.43,.105)*(.42+.68*d);
    float tint=smoothstep(-.55,.37,q.x+.45*q.y+w.x);
    col=vec3(.018,.032,.09)+vec3(.076,.15,.37)*(.1+n*.7);
    col+=mix(vec3(.04,.44,.49),vec3(.55,.14,.23),tint)*ring;
    col+=mix(vec3(.19,.32,.56),vec3(.67,.34,.15),tint)*veil(r-.396,.026+.054*softness)*wisps*(1.-.68*softness);
    col*=1.-.48*veil(r-.36,.065+.031*softness)*smoothstep(.4,.68,d);
  `,
  // A violet galactic arm, folded around a calm centre.
  G:`
    vec2 q=twist(p,vec2(-.18,.06),.43,3.8);
    float offset=12.4;
    ${gas}
    float y=q.y-.19*q.x+.33*w.y+.077*sin(q.x*5.);
    float arm=veil(y,.18);
    float veins=smoothstep(.32,.68,n+.24*(wisps-.5))*arm;
    col=vec3(.023,.037,.106)+vec3(.15,.085,.29)*(.1+.68*d);
    col+=mix(vec3(.075,.29,.69),vec3(.61,.12,.43),smoothstep(-.59,.42,q.x+w.x))*arm*(.18+n);
    col+=vec3(.62,.42,.26)*veins*(.37+.65*d);
    col*=1.-.67*veil(y+.025,.07)*smoothstep(.35,.76,d);
  `,
  // Northern lights behind a band of cobalt dust.
  H:`
    vec2 q=rot(.16)*p;
    float offset=39.;
    ${gas}
    float y=q.y+.18*sin(4.6*q.x+.8)+.39*w.y;
    float ray=fbm(vec2(24.*q.x+5.*y+3.*w.x,1.4*y));
    float glow=veil(y-.11,.19)*(.26+.82*ray);
    col=vec3(.012,.036,.091)+vec3(.064,.12,.31)*(.19+.7*n);
    col+=mix(vec3(.034,.49,.39),vec3(.13,.21,.65),smoothstep(-.66,.47,q.x))*glow*(.35+.91*d);
    col+=vec3(.11,.29,.28)*veil(y,.035)*n+vec3(.27,.071,.32)*veil(y+.23,.125)*wisps;
    col*=1.-.65*veil(y+.085,.066)*smoothstep(.33,.79,wisps);
  `,
  // A copper plume crossing from the lower right into a blue dust cloud.
  I:`
    vec2 q=rot(.54)*p;
    float offset=68.2;
    ${gas}
    float y=q.y+.47*w.y-.081*sin(5.*q.x);
    float t=smoothstep(-.52,.52,q.x+.52*w.x);
    float ribbon=veil(y,.21)*(.2+.95*pow(n,1.5));
    col=vec3(.016,.043,.095)+mix(vec3(.021,.22,.44),vec3(.25,.041,.14),t)*(.16+.65*d);
    col+=mix(vec3(.18,.47,.77),vec3(.86,.28,.086),t)*ribbon;
    col+=vec3(.47,.32,.11)*veil(d-.56,.046+.086*softness)*ribbon*(1.-.76*softness);
    col*=1.-.7*veil(y-.025,.094+.036*softness)*smoothstep(.23,.7,d+.31*(wisps-.5));
  `,
  // Diffuse gas and a ragged, backlit edge around a dark central pocket.
  J:`
    vec2 q=twist(p,vec2(.34,.0),.44,-1.7);
    float offset=19.17;
    ${gas}
    float r=length((p+vec2(.07,.1))*vec2(.72,1.))+.46*w.y+.19*(d-.5);
    float rim=veil(r-.414,.13)*(.25+.81*wisps);
    float t=smoothstep(-.48,.46,p.y-.72*p.x+w.y);
    col=vec3(.017,.046,.09)+mix(vec3(.043,.13,.29),vec3(.071,.23,.27),t)*n;
    col+=mix(vec3(.41,.14,.48),vec3(.039,.44,.57),t)*rim;
    col+=vec3(.41,.24,.116)*veil(r-.355,.03)*(.23+.82*n);
    col*=1.-.59*veil(r-.27,.093)*smoothstep(.29,.69,d);
  `
}
export const more=process.argv.includes('--more')
export const patterns = soft?{E:morePatterns.E,F:morePatterns.F,I:morePatterns.I,D:dust}:more ? {...morePatterns,D:dust} : {A:clouds,B:cells,C:silk,D:dust}
export const studyDir=soft?'dist/fields-soft':more?'dist/fields-next':'dist/fields'
export const ids=[...Object.keys(patterns),'1.6.1','2.0.0']
export const defaultLevel=soft?54:more?60:100
export function fragment(id,width,height){
  return common+`
    void main(){
      vec2 uv=gl_FragCoord.xy/vec2(${width}.,${height}.);
      vec2 p=(uv-.5)*vec2(${width/height},1.);
      vec3 col;
      ${patterns[id]}
      ${morePatterns[id]&&!soft?grains:''}
      // Leave space for the actual game signals, especially the small dots.
      float l=dot(col,vec3(.2126,.7152,.0722));
      float target=l>.24?.24+.115*(1.-exp(-8.7*(l-.24))):l;
      col*=target/max(l,.001);
      float shade=1.-.24*smoothstep(.38,1.04,length(p));
      pixel=vec4(col*shade+.012*(hash(gl_FragCoord.xy)-.5),1.);
    }`
}
