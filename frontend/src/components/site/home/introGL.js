// The Home intro's WebGL: Diego's dissolve, the stardust that drifts into
// the North Star, the star's flare, and the painted reveal. The three
// shaders and every constant are ported as is from Trevor's approved
// prototype (prototype/index.html, `diegoFS`, `partVS`/`partFS`,
// `revealFS`). Only the mapping changed: the canvas covers the visible
// screen (not the whole 16:9 stage, which on a portrait phone is ~4x wider
// than the screen), so every shader works in stage uv through
// uv = u0 + screenUv * us. Pixels the canvas never shows are never shaded.
//
// Everything is a pure function of the times passed to `render`, so the
// test hook (?t=) can step it frame by frame. Phones run the same shaders on
// their 9:16 stage, with their own star, aspect and times (TIMING.phone).

// The prototype's Tune panel, at the approved defaults, as one config per
// device. Phones play their own 5.04s 9:16 clip (MOBILE_TRANSITION.md,
// measured): the flare is gone (~1.64s) before the first leaves cross the
// star (~1.62–1.75s), and the reveal starts just after the clearing opens
// (~3.0s). Births spread over dissolve × 0.9; the flare builds from
// travel × 0.6 and peaks at dissolve × 0.9 + travel.
const LOOK = {
  portalGlow: 0, // extra star glow on the portal
  absorbGlow: 1.0, // star flare as he merges
  fadeFrom: 0.3, // reveal starting opacity
  swirl: 0.15,
  twist: 4,
  fract: 0.4, // fractal light
  rough: 0.08, // brush roughness
  rim: 0.3, // edge light
  flare: 0.25, // star flare at the clearing
};
export const TIMING = {
  // 16:9 stage, 7.04s clip
  desktop: {
    ...LOOK,
    star: [0.5006, 0.0829],
    aspect: 16 / 9,
    dissolve: 0.8, // births over the first 0.72s
    travel: 1.5, // flare builds from 0.9s, peaks at 2.22s
    flareFade: 0.4,
    // the rest (flight clock): the forest darkens from 5.4s (to 40% by
    // 7.4s) and softens (a blurred copy of the last frame, 6.7 -> 7.5s); the
    // hero comes in from 5.6s; once it's read, the painting grows in behind
    // it, dimmed and soft (8.8s, 3.4s)
    dimFrom: 5.4,
    dimTo: 7.4,
    softFrom: 6.7,
    softTo: 7.5,
    heroAt: 5.6,
    start: 8.8, // reveal starts
    dur: 3.4, // reveal ends 12.2s; the world is ready under it at 12.4s
  },
  // 9:16 stage, 6.96s dragonfly clip (docs/transition): the push through
  // the jungle, the dragonfly, then through its wing into the painted world.
  // The clip itself ends on the painted landing, so there's no veil and no
  // painted reveal: the last frame softens into the landing's soft copy and
  // a short reveal (no flare, no rim) only settles it into the exact soft
  // landing the world sits under.
  phone: {
    ...LOOK,
    star: [0.5, 0.2435],
    aspect: 9 / 16,
    dissolve: 1.2, // births over the first 1.08s
    travel: 1.62, // the dust reaches the star at 2.7s (the clip's star holds still to 3.3s)
    flareFade: 0.3, // gone by 3.0s
    flare: 0,
    rim: 0,
    dimFrom: 99, // no veil: the clip ends painted
    dimTo: 100,
    softFrom: 99, // no soft frame either
    softTo: 100,
    heroAt: 7.0,
    start: 99, // no painted reveal: the clip ends on the world itself
    dur: 0,
    cut: true, // ...so the world takes over at the clip's end (sharp, same view)
  },
};
// the layered world is ready (under the soft painting) 0.2s after the reveal ends
export const revealEnd = (P) => P.start + P.dur + 0.2;
export const PARTICLES = 109;

const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x));
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

// The timeline, as numbers (no GL): shared by the shader path and the
// no-WebGL fallback. dt: seconds since the dissolve began; ft: the flight
// clock (the video's time, carried on past its end); P: the device's TIMING.
export function timeline(dt, ft, P) {
  const dprog = clamp01(dt / P.dissolve);
  const peak = P.dissolve * 0.9 + P.travel;
  const a0 = P.travel * 0.6;
  const glow = dt > 0 ? 0.35 * P.portalGlow + P.absorbGlow * ease(clamp01((dt - a0) / (peak - a0))) * (1 - ease((dt - peak) / P.flareFade)) : 0.35 * P.portalGlow;
  const R = ease((ft - P.start) / P.dur) * 1.35;
  const fl = P.flare * clamp01((ft - (P.start - 0.6)) / 0.6) * (1 - ease((ft - P.start - 0.4) / 1.4));
  const dustOn = dt > 0 && dt < peak;
  return { dprog, glow, R, fl, dustOn };
}

const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}`;
// screen quad -> stage uv (the prototype's quad, plus the screen window)
const quadVS = `attribute vec2 p;uniform vec2 u0,us;varying vec2 uv;void main(){uv=u0+vec2(p.x*.5+.5,.5-p.y*.5)*us;gl_Position=vec4(p,0.,1.);}`;

/* 1) Diego with dissolve */
const diegoFS = `precision mediump float;varying vec2 uv;uniform sampler2D tex;uniform float prog;
void main(){if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){gl_FragColor=vec4(0.);return;}vec4 c=texture2D(tex,uv);float k=1.-prog*prog*(3.-2.*prog);gl_FragColor=vec4(c.rgb,c.a*k);}`;
/* 2) stardust particles (positions in stage uv, mapped to the screen window) */
const partVS = `attribute vec2 src;attribute float th;attribute vec3 col;attribute float seed;
uniform float t,dis,trav,dpr,time;uniform vec2 star,u0,us;varying vec4 vc;
void main(){float born=th*dis*.9;float u=clamp((t-born)/trav,0.,1.);
 float k=pow(u,1.35);
 float ang=seed*6.2831853;vec2 jit=vec2(cos(ang),sin(ang))*(.015+.03*fract(seed*7.3));
 vec2 pos=mix(src,star,k)+jit*sin(3.14159*u);
 float alive=step(born,t)*(1.-step(1.,u));
 float pop=smoothstep(0.,.06,u);
 float tw=.82+.18*sin(seed*91.+time*(5.+seed*4.));
 float fade=1.-smoothstep(.9,1.,u);
 vc=vec4(mix(vec3(1.,.93,.86),vec3(1.,.97,.95),fract(seed*13.)),alive*pop*fade*tw);
 gl_PointSize=(2.2+fract(seed*5.1)*2.2)*dpr;
 vec2 s=(pos-u0)/us;
 gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.);}`;
const partFS = `precision mediump float;varying vec4 vc;void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;float a=smoothstep(1.,.35,d)+exp(-d*d*2.)*.35;gl_FragColor=vec4(vc.rgb,vc.a*min(a,1.));}`;
/* 3) star glow + painted reveal (the prototype's revealFS, unchanged but
   for highp falling back to mediump where a phone has no highp) */
const revealFS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;uniform sampler2D tex;uniform vec2 star;uniform float asp0,R,rough,rim,time,flare,glow,fadeFrom,swirl,twist,fracAmt;
#define ARMS 6
${NOISE}
void main(){
  vec2 asp=vec2(asp0,1.);vec2 d=(uv-star)*asp;float dist=length(d);float ang=atan(d.y,d.x);
  vec2 q=uv;
  float water=smoothstep(.6,.7,uv.y)*smoothstep(.95,.85,uv.y);q.x+=water*.001*sin(uv.y*140.+time*1.6);
  vec4 c=texture2D(tex,q);
  float rs=rough*clamp(R/.35,0.,1.);
  float grow0=clamp(R/.4,0.,1.);
  float sp=sin(ang*float(ARMS)+log(dist+.02)*twist-time*.8);
  float sp2=sin(ang*float(ARMS)*2.-log(dist+.02)*twist*1.6+time*.5);
  float e=R+(fbm(vec2(ang*3.,dist*6.)+time*.15)-.5)*rs*2.+(fbm(uv*vec2(40.,8.))-.5)*rs*.5+(sp*.7+sp2*.3)*swirl*grow0*(.25+.75*clamp(R,0.,1.));
  float grow=clamp(R/1.35,0.,1.);float op=mix(fadeFrom,1.,sqrt(grow));
  float a=smoothstep(e+.06,e-.28,dist)*step(.0001,R)*op;
  float ring=exp(-pow((dist-e)/.06,2.))*rim*step(.001,R)*smoothstep(1.35,1.15,R);
  float seg=6.2831853/12.;float fa=mod(ang+time*.08,seg);fa=abs(fa-seg*.5);
  vec2 kp=vec2(cos(fa),sin(fa))*dist*9.;
  vec2 w=vec2(fbm(kp+time*.2),fbm(kp+vec2(5.2,1.3)-time*.15));
  float pat=fbm(kp*1.7+w*2.5);
  float band=exp(-pow((dist-e)/(.07+.05*clamp(R,0.,1.)),2.))*step(.001,R)*smoothstep(1.35,1.1,R);
  vec3 pal=.55+.45*cos(6.2831853*(pat*1.3+vec3(.62,.70,.82)+time*.03));
  vec3 fracC=pal*mix(vec3(.55,.45,1.),vec3(1.,.85,.6),smoothstep(.55,.8,pat));
  float fracA=band*fracAmt*smoothstep(.45,.8,pat)*(1.-smoothstep(.5,1.1,R))*.7;
  vec3 col=c.rgb;
  float g=glow*sqrt(clamp(exp(-dist/.009)*.85+exp(-dist/.026)*.3+exp(-dist/.06)*.08,0.,1.));
  float fl=exp(-dist*dist/(.0015+.004*flare))*flare*.6;
  vec3 light=vec3(.95,.95,1.)*ring+vec3(1.,.95,.86)*(g+fl)+fracC*fracA;
  float lightA=clamp(ring*.9+g+fl+fracA,0.,1.);
  float outA=clamp(a+lightA*(1.-a),0.,1.);
  vec3 outC=(col*a+light)/max(outA,.001);
  gl_FragColor=vec4(min(outC,1.),outA);
}`;

// JS copy of the prototype's particle seeding: 109 specks born on random
// opaque pixels of Diego's cutout (sampled at 480x270, or 270x480 on phones), each with a random
// birth moment and seed. Fixed for the visit, so scrubbing back and forth
// replays the same dust.
export function seedParticles(img) {
  // 480 on the long side (the prototype's 480x270 on the 16:9 stage)
  const land = img.width >= img.height;
  const w = land ? 480 : 270;
  const h = land ? 270 : 480;
  const oc = document.createElement("canvas");
  oc.width = w;
  oc.height = h;
  const x = oc.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4;
      if (px[k + 3] > 120) pts.push([i, j, k]);
    }
  const N = Math.min(PARTICLES, pts.length);
  const arr = new Float32Array(N * 7);
  for (let m = 0; m < N; m++) {
    const [i, j, k] = pts[Math.floor(Math.random() * pts.length)];
    const u = (i + Math.random()) / w;
    const v = (j + Math.random()) / h;
    arr.set([u, v, Math.random(), px[k] / 255, px[k + 1] / 255, px[k + 2] / 255, Math.random()], m * 7);
  }
  return { arr, N };
}

// Returns null when WebGL isn't available (the caller crossfades instead).
export function createIntroGL(canvas, { onLost } = {}) {
  let gl = null;
  try {
    gl = canvas.getContext("webgl", { premultipliedAlpha: false, alpha: true, antialias: false, powerPreference: "high-performance" });
  } catch (e) {
    gl = null;
  }
  if (!gl) return null;
  let lost = false;
  const lostHandler = (e) => {
    e.preventDefault();
    lost = true;
    onLost && onLost();
  };
  canvas.addEventListener("webglcontextlost", lostHandler, false);

  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "shader");
    return o;
  };
  const prog = (v, f) => {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    return p;
  };
  let pD;
  let pP;
  let pR;
  try {
    pD = prog(quadVS, diegoFS);
    pP = prog(partVS, partFS);
    pR = prog(quadVS, revealFS);
  } catch (e) {
    canvas.removeEventListener("webglcontextlost", lostHandler);
    return null;
  }
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const mkTex = (img) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return t;
  };
  const U = {};
  const loc = (p, k) => {
    const key = `${p === pD ? "D" : p === pP ? "P" : "R"}${k}`;
    if (!(key in U)) U[key] = gl.getUniformLocation(p, k);
    return U[key];
  };
  const A = { src: gl.getAttribLocation(pP, "src"), th: gl.getAttribLocation(pP, "th"), col: gl.getAttribLocation(pP, "col"), seed: gl.getAttribLocation(pP, "seed") };
  const drawQuad = (p) => {
    gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const l = gl.getAttribLocation(p, "p");
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(l);
  };

  let texDiego = null;
  let texPaint = null;
  let partBuf = null;
  let nPart = 0;
  let blank = true;

  return {
    get ready() {
      return !lost;
    },
    get hasDiego() {
      return Boolean(texDiego);
    },
    get hasPaint() {
      return Boolean(texPaint);
    },
    setDiego(img) {
      if (lost) return;
      texDiego = mkTex(img);
      const { arr, N } = seedParticles(img);
      nPart = N;
      partBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    },
    setPaint(img) {
      if (lost) return;
      texPaint = mkTex(img);
    },
    clear() {
      if (lost || blank) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      blank = true;
    },
    // win: { u0: [x, y], us: [x, y] } the screen's window onto the stage (uv)
    // dt, ft: the timeline clocks; T: wall time (twinkle, swirl motion);
    // P: the device's TIMING (star, stage aspect and every time)
    render({ dt, ft, T, win, dpr, P }) {
      if (lost) return;
      const { dprog, glow, R, fl, dustOn } = timeline(dt, ft, P);
      const STAR = P.star;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      blank = false;
      const [u0x, u0y] = win.u0;
      const [usx, usy] = win.us;
      // Diego (only once the dissolve has begun: at t=0 the portal's own
      // <img> shows him, pixel for pixel)
      if (texDiego && dt > 0 && dprog < 1) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, texDiego);
        gl.useProgram(pD);
        gl.uniform2f(loc(pD, "u0"), u0x, u0y);
        gl.uniform2f(loc(pD, "us"), usx, usy);
        gl.uniform1f(loc(pD, "prog"), dprog);
        drawQuad(pD);
      }
      // stardust
      if (partBuf && dustOn) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.useProgram(pP);
        gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
        const st = 28; // bytes per speck
        [["src", 2, 0], ["th", 1, 8], ["col", 3, 12], ["seed", 1, 24]].forEach(([k, s, o]) => {
          const l = A[k];
          if (l < 0) return;
          gl.enableVertexAttribArray(l);
          gl.vertexAttribPointer(l, s, gl.FLOAT, false, st, o);
        });
        gl.uniform1f(loc(pP, "t"), dt);
        gl.uniform1f(loc(pP, "dis"), P.dissolve);
        gl.uniform1f(loc(pP, "trav"), P.travel);
        gl.uniform1f(loc(pP, "dpr"), dpr);
        gl.uniform2f(loc(pP, "star"), STAR[0], STAR[1]);
        gl.uniform2f(loc(pP, "u0"), u0x, u0y);
        gl.uniform2f(loc(pP, "us"), usx, usy);
        gl.uniform1f(loc(pP, "time"), T);
        gl.drawArrays(gl.POINTS, 0, nPart);
        Object.values(A).forEach((l) => l >= 0 && gl.disableVertexAttribArray(l));
      }
      // star glow + reveal (skipped while there's nothing to draw: the
      // heaviest shader on the page never runs for an empty frame)
      if (texPaint && (R > 0 || glow > 0.001 || fl > 0.001)) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, texPaint);
        gl.useProgram(pR);
        gl.uniform2f(loc(pR, "u0"), u0x, u0y);
        gl.uniform2f(loc(pR, "us"), usx, usy);
        gl.uniform2f(loc(pR, "star"), STAR[0], STAR[1]);
        gl.uniform1f(loc(pR, "asp0"), P.aspect);
        gl.uniform1f(loc(pR, "R"), R);
        gl.uniform1f(loc(pR, "rough"), P.rough);
        gl.uniform1f(loc(pR, "rim"), P.rim);
        gl.uniform1f(loc(pR, "time"), T);
        gl.uniform1f(loc(pR, "flare"), fl);
        gl.uniform1f(loc(pR, "glow"), glow);
        gl.uniform1f(loc(pR, "fadeFrom"), P.fadeFrom);
        gl.uniform1f(loc(pR, "swirl"), P.swirl);
        gl.uniform1f(loc(pR, "twist"), P.twist);
        gl.uniform1f(loc(pR, "fracAmt"), P.fract);
        drawQuad(pR);
      }
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", lostHandler);
      try {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      } catch (e) {}
    },
  };
}
