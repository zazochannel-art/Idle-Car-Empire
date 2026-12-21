// The space look for scripts/story-video.mjs (STORY=space): one unbroken pull back from the Earth to
// the Milky Way, at true scale, then a dive back home that ends on the first frame, so it loops.
// Everything is drawn by one shader, in units of the view, so sizes 14 powers of ten apart stay sharp.
// The picture depends only on the clock, so the frames can be drawn ahead of the recording.

// radii in Earth radii; `fit` is the radius on screen, 1 = half the width of the picture
const BODIES = [
  { r: 1, fit: 0.7 },
  { r: 10.97, fit: 0.74 },
  { r: 109.2, fit: 0.74 },
  { r: 109.2 * 700, fit: 0.74 },
  { r: 7.8e13, fit: 1.02 },
];
const DIRS = [[0.5, 0.866], [-0.5, 0.866], [0.42, 0.907]];
const CENTER_Y = 0.12;
const KM = 6371;
const LIGHT_YEAR = 9.461e12;
const TILT = 0.5; // how far the galaxy leans back
const HOME = [0.36, -0.33]; // where we live on its disc, seen from above

const LAND = [
  [-168, 66, -156, 71, -130, 70, -110, 68, -95, 72, -82, 68, -95, 60, -92, 57, -82, 55, -79, 51, -77, 60, -65, 59, -56, 53, -60, 47, -66, 44, -70, 42, -75, 37, -81, 31, -80, 25, -83, 29, -90, 30, -97, 27, -97, 21, -91, 18, -87, 21, -88, 16, -83, 14, -83, 9, -78, 9, -80, 7, -86, 11, -94, 16, -105, 20, -110, 24, -114, 31, -117, 33, -124, 40, -124, 48, -132, 55, -145, 60, -158, 57, -165, 61],
  [-55, 82, -30, 83, -18, 77, -22, 70, -40, 65, -44, 60, -52, 65, -54, 70, -68, 76],
  [-78, 9, -72, 12, -62, 10, -51, 4, -50, 0, -44, -2, -35, -6, -39, -15, -41, -22, -48, -26, -54, -34, -58, -38, -65, -42, -68, -50, -69, -55, -74, -50, -73, -38, -70, -20, -76, -14, -81, -5, -80, 1],
  [-6, 35, 10, 37, 11, 33, 20, 31, 32, 31, 35, 27, 38, 18, 43, 12, 51, 12, 47, 4, 40, -4, 40, -15, 35, -20, 33, -27, 27, -34, 18, -34, 14, -22, 12, -15, 13, -6, 9, 0, 9, 4, 4, 6, -8, 4, -13, 9, -17, 15, -16, 22, -10, 30],
  [49, -12, 50, -16, 47, -25, 44, -23, 44, -17],
  [-9, 37, -9, 43, -1, 44, -2, 48, 3, 51, 8, 54, 9, 57, 12, 55, 20, 55, 24, 59, 30, 60, 24, 66, 18, 61, 16, 56, 12, 60, 5, 60, 12, 66, 20, 70, 30, 70, 41, 66, 45, 68, 60, 69, 70, 73, 90, 76, 105, 77, 120, 73, 140, 73, 160, 70, 180, 68, 178, 64, 163, 59, 162, 55, 156, 52, 156, 58, 140, 58, 135, 54, 140, 50, 131, 43, 127, 39, 129, 35, 126, 35, 124, 40, 118, 39, 122, 37, 120, 33, 122, 29, 117, 23, 108, 21, 109, 13, 105, 9, 100, 13, 103, 2, 100, 4, 98, 9, 97, 17, 91, 22, 87, 21, 80, 15, 80, 10, 77, 8, 73, 17, 72, 21, 67, 25, 57, 26, 50, 30, 48, 29, 52, 24, 56, 26, 59, 22, 52, 16, 44, 12, 42, 17, 35, 28, 35, 36, 27, 37, 26, 40, 23, 38, 20, 41, 13, 45, 18, 40, 16, 38, 12, 42, 9, 44, 3, 43, 0, 39, -5, 36],
  [-5, 50, 1, 51, 0, 53, -2, 56, -4, 58, -5, 54], [-10, 52, -6, 52, -6, 55, -9, 54], [-24, 65, -14, 65, -19, 63.5],
  [130, 32, 136, 34, 141, 36, 142, 43, 145, 44, 140, 43, 138, 37, 132, 35],
  [95, 5, 106, -5, 104, -6, 97, 1], [105, -6, 115, -8, 114, -9, 106, -7.5], [109, 1, 117, 7, 119, 1, 116, -4, 110, -3], [120, 1, 125, 1, 121, -5],
  [131, -1, 141, -3, 150, -10, 143, -9, 138, -8], [120, 18, 122, 14, 126, 7, 122, 10],
  [114, -22, 122, -18, 130, -12, 136, -12, 140, -17, 142, -11, 146, -19, 153, -26, 150, -37, 144, -38, 138, -34, 131, -31, 116, -35],
  [173, -35, 178, -38, 172, -44, 167, -46, 172, -41],
];
const SEAS = [[28, 43, 33, 46, 41, 42, 35, 41], [48, 46, 53, 46, 53, 38, 50, 37]];
// [lon, lat, width, height] of the dry places
const DRY = [[8, 23, 30, 9], [30, 23, 14, 8], [46, 24, 11, 9], [60, 32, 12, 7], [85, 41, 22, 6], [105, 43, 12, 5], [133, -25, 15, 8], [21, -25, 7, 6], [-110, 33, 10, 7], [-69, -25, 4, 10]];

function earthMap() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d");
  const at = (lon, lat) => [((lon + 180) / 360) * 2048, ((90 - lat) / 180) * 1024];
  const path = (p) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(...at(p[i], p[i + 1]));
    g.closePath();
  };
  g.fillStyle = "#000";
  g.fillRect(0, 0, 2048, 1024);
  // red: land, green: dry land
  g.filter = "blur(5px)";
  g.fillStyle = "#f00";
  for (const p of LAND) {
    path(p);
    g.fill();
  }
  g.fillRect(0, at(0, -71)[1], 2048, 200);
  g.fillStyle = "#000";
  for (const p of SEAS) {
    path(p);
    g.fill();
  }
  g.globalCompositeOperation = "lighter";
  g.filter = "blur(16px)";
  g.fillStyle = "#0f0";
  for (const [lon, lat, w, h] of DRY) {
    const [x, y] = at(lon, lat);
    g.beginPath();
    g.ellipse(x, y, (w / 360) * 2048, (h / 180) * 1024, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

const VERTEX = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision highp float;
out vec4 o;
uniform vec3 uB[5];      // x, y, radius of each body in the view
uniform float uT, uL, uSpin, uFar;
uniform sampler2D uMap;
const float PX = 1. / 540.;

float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 hash3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// detail finer than about three pixels is left out, so nothing shimmers
float fbm(vec3 p, float f, float pxR) {
  float s = 0., w = .5, n = 0.;
  for (int i = 0; i < 9; i++) {
    float keep = smoothstep(3., 7., pxR / f);
    if (keep <= 0.) break;
    s += w * keep * (noise(p * f + float(i) * 7.3) - .5); w *= .55; f *= 2.07;
  }
  return s + .5;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
const vec3 SUN = vec3(-.56, .42, .71);

vec3 earth(vec3 n, float pxR) {
  vec3 m = n; m.xy = rot(.32) * m.xy;
  float lat = asin(clamp(m.y, -1., 1.)), lon = atan(m.x, m.z) + uSpin;
  vec3 q = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
  vec2 bend = vec2(fbm(q, 9., pxR), fbm(q + 4., 9., pxR)) - .5;
  vec2 uv = vec2(lon / 6.2831853 + .5, .5 - lat / 3.1415927) + bend * vec2(.022, .04);
  vec3 map = textureLod(uMap, uv, 0.).rgb;
  float rough = fbm(q + 9., 14., pxR);
  float land = smoothstep(.44, .56, map.r + (rough - .5) * .35);
  float cold = smoothstep(1.02, 1.22, abs(lat) + (rough - .5) * .3 + (lat > 1. && lon < -.3 && lon > -1.3 ? .12 : 0.));
  vec3 sea = mix(vec3(.006, .035, .12), vec3(.012, .12, .25), smoothstep(.02, .5, map.r) + .25 * rough);
  vec3 green = mix(vec3(.035, .11, .03), vec3(.16, .2, .07), smoothstep(.3, .75, rough) * .8 + .3 * smoothstep(.5, .9, abs(lat)));
  vec3 dry = mix(vec3(.5, .34, .17), vec3(.66, .5, .28), rough);
  vec3 ground = mix(green, dry, smoothstep(.15, .75, map.g + (rough - .5) * .7));
  vec3 c = mix(sea, ground, land);
  c = mix(c, vec3(.82, .88, .93), cold);
  float day = max(dot(n, SUN), 0.);
  float shine = pow(max(dot(reflect(-SUN, n), vec3(0, 0, 1)), 0.), 26.) * (1. - land) * .45;
  vec3 d = q; d.xz = rot(uT * .012) * d.xz;
  float swirl = fbm(d * vec3(1., 1.7, 1.), 2.6, pxR);
  float cloud = smoothstep(.5, .74, fbm(d * vec3(1., 2., 1.) + swirl * 1.1, 3.4, pxR) + .06 * sin(lat * 9.));
  c = mix(c + shine, vec3(.95), cloud * .88);
  c *= .015 + 1.75 * pow(day, .8);
  float rim = pow(1. - n.z, 2.6);
  return c + vec3(.16, .42, 1.) * rim * (.08 + 1.5 * day);
}
vec3 jupiter(vec3 n, float pxR) {
  n.xy = rot(-.1) * n.xy;
  float lat = asin(clamp(n.y, -1., 1.)), lon = atan(n.x, n.z) + uT * .09 + 1.9;
  vec3 q = vec3(cos(lat) * sin(lon), sin(lat) * 2.4, cos(lat) * cos(lon));
  float w = fbm(q, 3.2, pxR) - .5, w2 = fbm(q * vec3(1., 2.2, 1.) + w * 1.6, 7., pxR) - .5;
  vec2 spot = vec2(mod(lon - 5.6 + 3.14159, 6.28318) - 3.14159, lat + .38);
  float sd = length(spot / vec2(.27, .145));
  float y = lat + w * .085 + w2 * .085 + .07 * exp(-sd * sd * .7) * sign(spot.y);
  float band = .5 + .5 * sin(y * 17. + 1.1) * cos(y * 6.3 + .4);
  vec3 c = mix(vec3(.42, .2, .1), vec3(.86, .74, .58), smoothstep(.15, .75, band + w2 * .5));
  c = mix(c, vec3(.93, .87, .78), smoothstep(.72, 1., band + w2 * .6) * .8);
  c = mix(c, vec3(.36, .35, .38), smoothstep(.85, 1.35, abs(lat)) * .75);
  float ring = sin(atan(spot.y * 1.9, spot.x) * 2. + sd * 9.) * .5 + .5;
  c = mix(c, mix(vec3(.62, .17, .07), vec3(.82, .36, .18), ring * .6), smoothstep(1.05, .8, sd));
  c = mix(c, vec3(.95, .88, .78), smoothstep(.2, 0., abs(sd - 1.13)) * .55);
  float day = max(dot(n, SUN), 0.);
  return c * (.012 + 1.45 * pow(day, .85)) + vec3(.6, .4, .25) * pow(1. - n.z, 3.) * day * .35;
}
vec3 star(vec3 n, float pxR, float big) {
  float a = uT * mix(.05, .03, big); n.xz = rot(a) * n.xz;
  float f = mix(7., 1.9, big);
  float flow = fbm(n + vec3(0, uT * .03, 0), f, pxR);
  float cell = fbm(n * 1.3 + flow * mix(.5, 1.3, big) + uT * .02, f * 1.7, pxR);
  float h = smoothstep(.22, .8, mix(cell, flow, .35));
  float fine = fbm(n + 3., 60., pxR) - .5;
  h += fine * .5;
  vec3 sun = mix(vec3(1., .2, .015), vec3(1., .62, .13), h) * (.75 + 1.15 * h * h);
  sun = mix(sun, vec3(.32, .05, .0), smoothstep(.34, .22, flow) * .85);
  vec3 red = mix(vec3(.3, .008, .003), vec3(1., .17, .025), h) * (.6 + 1.9 * h * h * h);
  return mix(sun, red, big);
}
vec3 galaxy(vec2 d) {
  d = rot(.35) * d; d.y /= ${TILT.toFixed(2)};
  d = rot(uT * .02) * d;
  float r = length(d), th = atan(d.y, d.x);
  float cloud = fbm(vec3(d * 3., 1.), 1.6, 500.), fine = fbm(vec3(d * 3., 6.), 7., 500.);
  float wind = th - log(r + .04) * 3.1 + (cloud - .5) * 1.5;
  float arm = pow(.5 + .5 * cos(2. * wind), 2.2) + .35 * pow(.5 + .5 * cos(4. * wind + 1.), 4.);
  float lane = pow(.5 + .5 * cos(2. * wind - 1.), 7.) * smoothstep(.1, .25, r);
  float disc = exp(-r * 2.7) * smoothstep(1.1, .75, r);
  vec3 c = mix(vec3(.3, .5, 1.), vec3(1., .68, .4), exp(-r * 4.)) * disc * (.22 + 2.2 * arm * (.35 + fine)) * 1.35;
  c += vec3(1., .22, .42) * disc * arm * smoothstep(.62, .78, fine) * 1.8;
  c *= 1. - .72 * lane * (.4 + cloud);
  c += vec3(1., .83, .58) * (1.5 * exp(-r * r * 90.) + .75 * exp(-r * 9.));
  for (int i = 0; i < 3; i++) {
    vec2 g = d * (70. + 60. * float(i)), id = floor(g);
    vec3 h = hash3(id + float(i) * 91.);
    float s = smoothstep(.34, 0., length(fract(g) - .2 - h.xy * .6));
    c += mix(vec3(1., .85, .7), vec3(.7, .85, 1.), h.z) * s * step(.45, h.z) * (disc * (.6 + 3. * arm) + .04 * smoothstep(1.2, .8, r));
  }
  return c;
}
/** Far stars: layers that stream inwards as the view widens. */
vec3 sky(vec2 p) {
  vec3 c = vec3(.004, .006, .016);
  vec2 k = p + vec2(0, -${CENTER_Y.toFixed(2)});
  float dust = fbm(vec3(p * .8, 3.), 1.5, 540.);
  c += vec3(.05, .03, .11) * smoothstep(.45, .85, dust) + vec3(.0, .035, .06) * smoothstep(.5, .9, fbm(vec3(p * .7 + 5., 8.), 1.5, 540.));
  for (int i = 0; i < 6; i++) {
    float z = fract(float(i) / 6. + uL * .055), size = exp2(z * 3.2) * 3.2;
    vec2 g = k * size + float(i) * 17.3, id = floor(g);
    vec3 h = hash3(id + float(i) * 37.);
    float px = length(fract(g) - .15 - h.xy * .7) / size / PX;
    float lum = h.z * h.z * h.z, rad = .8 + 1.7 * lum;
    float fade = sin(z * 3.14159);
    c += mix(vec3(1., .78, .6), vec3(.68, .83, 1.), h.x) * (exp(-px * px / rad / rad) + lum * .2 * exp(-px * .22)) * lum * 1.7 * fade * fade;
  }
  return c;
}
void main() {
  vec2 p = (gl_FragCoord.xy - vec2(540., 960.)) * PX;
  vec3 c = sky(p) * (1. - .55 * uFar);
  if (uFar > 0.) c += galaxy((p - uB[4].xy) / uB[4].z) * uFar;
  for (int i = 3; i >= 0; i--) {
    vec2 d = p - uB[i].xy; float R = uB[i].z, dist = length(d);
    bool hot = i >= 2;
    float pxR = R / PX;
    if (hot) {
      // the light around a star; a star too small to see stays as a point
      vec3 tint = i == 2 ? vec3(1., .55, .18) : vec3(1., .16, .03);
      float out1 = max(dist - R, 0.), see = min(R, .74);
      float ang = atan(d.y, d.x);
      float ray = .75 + .5 * noise(vec3(cos(ang) * 5., sin(ang) * 5., uT * .25 + float(i)));
      if (see > .001) c += tint * (.85 * exp(-out1 / see * 7. / ray) + .28 * exp(-out1 / see * 2.1)) * smoothstep(.001, .02, see);
      float far = smoothstep(6., 1., pxR) * (1. - uFar);
      c += far * (vec3(1.) * exp(-dist * dist / PX / PX / 5.) * 1.6 + tint * exp(-dist / PX / 9.) * .9);
    }
    if (pxR < .3) continue;
    if (i == 0) c += vec3(.15, .45, 1.) * exp(-max(dist - R, 0.) / R * 16.) * .5 * smoothstep(-.5, .7, dot(normalize(d + 1e-6), SUN.xy)) * step(R, dist) * smoothstep(2., 30., pxR);
    if (dist > R + PX) continue;
    vec2 e = d / R; float z = sqrt(max(1. - dot(e, e), 0.));
    vec3 n = vec3(e, z);
    if (z == 0.) n = vec3(normalize(e), 0.);
    vec3 b = i == 0 ? earth(n, pxR) : i == 1 ? jupiter(n, pxR) : star(n, pxR, i == 3 ? 1. : 0.) * (hot ? mix(.5, 1., pow(z, .45)) : 1.);
    c = mix(c, b, smoothstep(PX, -PX, dist - R) * min(1., pxR));
  }
  c *= 1. - .22 * dot(p * vec2(.75, .42), p * vec2(.75, .42));
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  o = vec4(c + (hash3(gl_FragCoord.xy + fract(uT) * 100.).x - .5) / 160., 1.);
}`;

const smoother = (x) => x * x * x * (x * (6 * x - 15) + 10);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** How long the pull back at the start of each scene takes. */
const ride = (s) => Math.min([0, 1.7, 1.8, 2.7, 2.6, 2.5][s.world.step], s.seconds * 0.75);

export function make(W, H, timeline) {
  const gl = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "a"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, earthMap());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const U = { b: uniform("uB"), t: uniform("uT"), l: uniform("uL"), spin: uniform("uSpin"), far: uniform("uFar") };

  const out = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = out.getContext("2d");

  // where each body is: every one stands next to the one before it
  const places = [[0, 0]];
  DIRS.forEach(([x, y], i) => {
    const far = BODIES[i + 1].r * 1.25 + BODIES[i].r;
    places.push([places[i][0] + x * far, places[i][1] + y * far]);
  });
  const c = Math.cos(0.35), s = Math.sin(0.35);
  const home = [HOME[0] * c + HOME[1] * TILT * s, -HOME[0] * s + HOME[1] * TILT * c];
  places.push([places[3][0] - home[0] * BODIES[4].r, places[3][1] - home[1] * BODIES[4].r]);

  const total = timeline.reduce((n, x) => n + x.seconds, 0);
  const zooms = BODIES.map((b) => Math.log(b.r / b.fit));
  const DRIFT = 0.022;
  /** log of the view's scale at a moment: a ride to the next body, then a slow drift outwards. */
  const zoomAt = (t) => {
    const i = Math.max(0, timeline.findLastIndex((x) => t >= x.start));
    const scene = timeline[i];
    const local = t - scene.start;
    const step = scene.world.step;
    if (step === 0) return zooms[0] + DRIFT * local;
    const before = timeline[i - 1];
    const from = zooms[before.world.step] + DRIFT * (before.seconds - (before.world.step ? ride(before) : 0));
    const k = smoother(clamp(local / ride(scene)));
    if (step === 5) return from + (zooms[0] - DRIFT * (total - t) - from) * k;
    return from + (zooms[step] + DRIFT * Math.max(0, local - ride(scene)) - from) * k;
  };
  /** The point in the middle of the view: on the straight way from one body to the next. */
  const focusAt = (scale) => {
    const sizes = zooms.map(Math.exp);
    let i = 0;
    while (i < 3 && scale > sizes[i + 1]) i++;
    const k = clamp((scale - sizes[i]) / (sizes[i + 1] - sizes[i]));
    return [places[i][0] + (places[i + 1][0] - places[i][0]) * k, places[i][1] + (places[i + 1][1] - places[i][1]) * k];
  };
  const view = (t) => {
    const l = zoomAt(t);
    const scale = Math.exp(l);
    const focus = focusAt(scale);
    return { l, scale, bodies: BODIES.map((b, i) => [(places[i][0] - focus[0]) / scale, (places[i][1] - focus[1]) / scale + CENTER_Y, b.r / scale]) };
  };
  const paint = (t, v) => {
    const last = timeline[timeline.length - 1];
    const clock = t >= last.start ? t - total : t; // so the last frame meets the first
    gl.uniform3fv(U.b, v.bodies.flat());
    gl.uniform1f(U.t, clock + 40);
    gl.uniform1f(U.l, v.l);
    gl.uniform1f(U.spin, 0.22 - clock * 0.07);
    gl.uniform1f(U.far, clamp((v.l - zooms[4] + 7) / 5));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const FACE = '"Segoe UI", sans-serif';
  const write = (text, x, y, px, { weight = 600, fill = "#fff", gap = 0, align = "center" } = {}) => {
    g.font = `${weight} ${px}px ${FACE}`;
    g.letterSpacing = gap + "px";
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = fill;
    g.fillText(text, x + (align === "center" ? gap / 2 : 0), y);
    const wide = g.measureText(text).width;
    g.letterSpacing = "0px";
    return wide;
  };
  const toScreen = ([x, y]) => [540 + x * 540, 960 - y * 540];
  /** A thin pointer with a name at a body that has become small. */
  const pointer = (body, text, side, alpha) => {
    if (alpha <= 0) return;
    const [x, y] = toScreen(body);
    const r = Math.max(body[2] * 540, 4);
    const a = [x + side * (r + 12) * 0.97, y + (r + 12) * 0.25];
    const b = [x + side * (r + 52) * 0.97, y + (r + 52) * 0.25];
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = "#8fd8ff";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.lineTo(b[0] + side * 34, b[1]);
    g.stroke();
    write(text, b[0] + side * 46, b[1], 40, { align: side > 0 ? "left" : "right", fill: "#d9f2ff" });
    g.restore();
  };
  /** The words as they are said: quiet white, the current one lit. */
  const subtitles = (scene, t) => {
    const said = scene.say.split(" ");
    const weight = (w) => w.length + 1 + (/[,:]$/.test(w) ? 3 : /[.!?…]$/.test(w) ? 6 : 0);
    const sum = said.reduce((n, w) => n + weight(w), 0);
    g.font = `700 62px ${FACE}`;
    const space = 18;
    const layout = (limit) => {
      const lines = [{ items: [], width: 0 }];
      let before = 0;
      for (const word of said) {
        const width = g.measureText(word).width;
        let row = lines[lines.length - 1];
        if (row.items.length && row.width + space + width > limit) lines.push((row = { items: [], width: 0 }));
        const x = row.items.length ? row.width + space : 0;
        row.items.push({ word, x, start: (scene.voiceSeconds * 0.96 * before) / sum });
        row.width = x + width;
        before += weight(word);
      }
      return lines;
    };
    // the narrowest rows that need no extra line, so no word is left alone
    let rows = layout(880);
    for (let limit = 860; limit > 300; limit -= 20) {
      const tighter = layout(limit);
      if (tighter.length > rows.length) break;
      rows = tighter;
    }
    // two rows at a time
    const now = rows.findLastIndex((r) => t >= r.items[0].start);
    const first = Math.max(0, now - (now % 2));
    const all = rows.flatMap((r) => r.items);
    const current = all.findLast((i) => t >= i.start);
    g.save();
    g.shadowColor = "rgba(0,0,0,.95)";
    g.shadowBlur = 22;
    rows.slice(first, first + 2).forEach((row, r) => {
      for (const it of row.items) write(it.word, 540 - row.width / 2 + it.x, 1480 + r * 82, 62, { weight: 700, align: "left", fill: it === current ? "#7fd4ff" : t >= it.start ? "#fff" : "rgba(255,255,255,.34)" });
    });
    g.restore();
  };
  const tidy = (n, lang) => {
    const two = Number(n.toPrecision(3));
    return two.toLocaleString(lang, { maximumFractionDigits: two < 10 ? 1 : 0 });
  };
  /** The width of the picture, running up as the view widens. */
  const odometer = (scale, u) => {
    const km = scale * 2 * KM;
    const [n, unit] = km > LIGHT_YEAR * 0.5 ? [km / LIGHT_YEAR, u.ly] : km >= 1e9 ? [km / 1e9, u.bn] : km >= 1e6 ? [km / 1e6, u.mn] : [km, u.km];
    const [m, word] = n >= 1e6 ? [n / 1e6, u.mnly] : [n, unit];
    write("↔  " + tidy(m, u.locale) + " " + word, 540, 190, 44, { fill: "rgba(170,222,255,.95)", gap: 2 });
  };

  const render = ({ clock }) => {
    const t = clamp(clock, 0, total);
    const scene = timeline[Math.max(0, timeline.findLastIndex((x) => t >= x.start))];
    const local = t - scene.start;
    const { step, words: w } = scene.world;
    const v = view(t);
    // real motion blur: several moments of one frame, averaged
    const speed = Math.abs(zoomAt(Math.min(total, t + 1 / 60)) - v.l);
    const shots = 1 + Math.min(7, Math.round(speed * 60));
    for (let i = 0; i < shots; i++) {
      const at = Math.min(total, t + (i / shots) * (1 / 45));
      paint(at, view(at));
      g.globalAlpha = 1 / (i + 1);
      g.drawImage(gl.canvas, 0, 0);
    }
    g.globalAlpha = 1;

    const there = step === 0 ? 1 : clamp((local - ride(scene) * 0.72) / 0.35);
    g.save();
    g.shadowColor = "rgba(0,0,0,.9)";
    g.shadowBlur = 26;
    odometer(v.scale, w.units);
    if (there > 0) {
      g.globalAlpha = there;
      const px = step === 0 || step === 5 ? 104 : 128;
      g.font = `900 ${px}px ${FACE}`;
      g.letterSpacing = "4px";
      const wide = g.measureText(w.name).width;
      const lift = (1 - there) * 30;
      write(w.name, 540, 310 + lift, Math.min(px, (px * 960) / wide), { weight: 900, gap: 4 });
      if (w.fact) write(w.fact, 540, 420 + lift, Math.min(58, (58 * 1500) / Math.max(1500, w.fact.length * 34)), { weight: 700, fill: "#ffc861" });
    }
    if (step === 1) pointer(v.bodies[0], w.earth, -1, there);
    if (step === 2) pointer(v.bodies[1], w.jupiter, -1, there);
    if (step === 3) pointer(v.bodies[2], w.sun, 1, there);
    if (step === 4) pointer(v.bodies[3], w.you, 1, there);
    g.restore();
    subtitles(scene, local);
    return out;
  };
  return { render };
}

/** The music: slow wide chords, a sparkle on top, air rushing on each ride and a deep hit on arrival. */
export function score(a, dest, timeline, total) {
  const bus = a.createGain();
  bus.gain.value = 0.36;
  bus.connect(dest);
  const echo = a.createDelay(1);
  echo.delayTime.value = 0.42;
  const again = a.createGain();
  again.gain.value = 0.45;
  echo.connect(again).connect(echo);
  echo.connect(bus);
  const env = (at, up, hold, down, level) => {
    const v = a.createGain();
    v.gain.setValueAtTime(0.0001, at);
    v.gain.linearRampToValueAtTime(level, at + up);
    v.gain.setValueAtTime(level, at + up + hold);
    v.gain.exponentialRampToValueAtTime(0.0001, at + up + hold + down);
    return v;
  };
  const tone = (f, at, v, type, end) => {
    const o = a.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.connect(v);
    o.start(at);
    o.stop(end);
    return o;
  };
  const CHORDS = [[110, 164.8, 220, 261.6], [87.3, 130.8, 220, 261.6], [130.8, 196, 246.9, 329.6], [98, 146.8, 246.9, 293.7]];
  const BAR = 3.6;
  for (let i = 0; i * BAR < total; i++) {
    const at = i * BAR;
    const chord = CHORDS[i % 4];
    const soft = a.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.setValueAtTime(380, at);
    soft.frequency.linearRampToValueAtTime(1100 + 250 * Math.min(i, 5), at + BAR * 0.7);
    const v = env(at, 0.5, BAR - 0.7, 0.9, 0.075);
    soft.connect(v).connect(bus);
    for (const f of chord) for (const d of [-5, 5]) tone(f, at, soft, "sawtooth", at + BAR + 0.8).detune.value = d;
    const low = env(at, 0.05, BAR - 0.6, 0.5, 0.3);
    low.connect(bus);
    tone(chord[0] / 2, at, low, "sine", at + BAR);
    for (let n = 0; n < 8; n++) {
      const ping = env(at + (n * BAR) / 8, 0.01, 0, 0.5, 0.075);
      ping.connect(bus);
      ping.connect(echo);
      tone(chord[[1, 3, 2, 3, 1, 2, 3, 2][n]] * (n % 3 === 2 ? 4 : 2), at + (n * BAR) / 8, ping, "triangle", at + (n * BAR) / 8 + 0.55);
    }
  }
  const noise = a.createBuffer(1, a.sampleRate * 3, a.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const hit = (at, level) => {
    const v = env(at, 0.01, 0.05, 1.3, level);
    v.connect(bus);
    const o = tone(95, at, v, "sine", at + 1.5);
    o.frequency.setValueAtTime(95, at);
    o.frequency.exponentialRampToValueAtTime(30, at + 0.7);
  };
  hit(0.02, 0.7);
  for (const s of timeline.filter((x) => x.world.step)) {
    const long = ride(s);
    const src = a.createBufferSource();
    src.buffer = noise;
    const band = a.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.9;
    const [from, to] = s.world.step === 5 ? [200, 5200] : [2600, 170];
    band.frequency.setValueAtTime(from, s.start);
    band.frequency.exponentialRampToValueAtTime(to, s.start + long);
    const v = env(s.start, long * 0.5, 0, long * 0.5, 0.6);
    src.connect(band).connect(v).connect(bus);
    src.start(s.start);
    src.stop(s.start + long + 0.1);
    hit(s.start + long * 0.82, s.world.step >= 3 ? 1.1 : 0.8);
  }
}
