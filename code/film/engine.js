/* A small WebGL 2 drawing kit for the film: thousands of soft-edged boxes
   with text on them, one sun with soft shadows, one lamp, fog, and glows. No library. */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const S = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const out = (a, b, x) => { x = clamp((x - a) / (b - a)); return 1 - (1 - x) ** 3; };
const back = (a, b, x) => { x = clamp((x - a) / (b - a)); return x === 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
const rnd = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const C = {
  paper: hex('#faf8f3'), white: hex('#fffefa'), sand: hex('#eee6d6'), line: hex('#d9cfbd'), tan: hex('#c9b591'),
  mist: hex('#cfe3d9'), green: hex('#2e6b5a'), deep: hex('#1d4a3d'), night: hex('#0f241e'), ink: hex('#1d1a15'),
  red: hex('#d2503c'), amber: hex('#e9a93c'), mint: hex('#8fe0bf'),
};

/* rotations */
const Q0 = [0, 0, 0, 1];
const qAx = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qMul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qE = (x, y, z) => qMul(qAx(0, 1, 0, y), qMul(qAx(1, 0, 0, x), qAx(0, 0, 1, z)));
const qMix = (a, b, t) => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const q = [0, 1, 2, 3].map(i => a[i] * (1 - t) + b[i] * d * t), l = Math.hypot(...q); return q.map(v => v / l);
};
/* a box stretched from point a to point b */
const qTo = (dx, dy, dz) => { const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; if (dx < -.9999) return [0, 1, 0, 0]; const q = [0, -dz, dy, 1 + dx], m = Math.hypot(...q); return q.map(v => v / m); };

/* matrices */
const mMul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const look = (e, t, up) => {
  const z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross(up, z)), y = cross(z, x), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, e), -d(y, e), -d(z, e), 1]), x, y, z };
};

/* smooth camera path through keys [time, ...values] */
function path(keys, p) {
  const n = keys.length; if (p <= keys[0][0]) return keys[0].slice(1); if (p >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (keys[i + 1][0] < p) i++;
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0], t = (p - a[0]) / h, o = [];
  const sl = (j, k) => { if (j <= 0 || j >= n - 1) return 0; const l = (keys[j][k] - keys[j - 1][k]) / (keys[j][0] - keys[j - 1][0]), r = (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0]); return l * r <= 0 ? 0 : 2 * l * r / (l + r); };
  for (let k = 1; k < a.length; k++) { const t2 = t * t, t3 = t2 * t; o.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * sl(i, k) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * sl(i + 1, k)); }
  return o;
}

const COMMON = `#version 300 es
precision highp float; precision highp sampler2DShadow;
`;
const ROT = `vec3 rot(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }`;
const VS = COMMON + `
layout(location=0) in vec3 aC; layout(location=1) in vec3 aN;
layout(location=2) in vec3 iP; layout(location=3) in vec4 iQ; layout(location=4) in vec4 iH;
layout(location=5) in vec4 iK; layout(location=6) in vec4 iU; layout(location=7) in vec2 iF;
uniform mat4 uVP, uSVP;
out vec3 vW, vN, vL, vLN; out vec4 vK, vU, vS; out vec2 vF; out vec3 vH;
${ROT}
void main(){
  float r = min(iH.w, min(iH.x, min(iH.y, iH.z)));
  vec3 l = aC*(iH.xyz - r) + aN*r;
  vW = iP + rot(iQ, l); vN = rot(iQ, aN); vL = l; vLN = aN; vH = iH.xyz; vK = iK; vU = iU; vF = iF;
  vS = uSVP*vec4(vW + vN*.05, 1.);
  gl_Position = uVP*vec4(vW, 1.);
}`;
const FS = COMMON + `
in vec3 vW, vN, vL, vLN; in vec4 vK, vU, vS; in vec2 vF; in vec3 vH; out vec4 o;
uniform sampler2D uT; uniform sampler2DShadow uSM; uniform vec3 uEye, uFog, uSun, uAmbU, uAmbD, uSunC, uLP, uLC; uniform vec4 uFD; uniform float uLR, uSh;
float shadow(){
  vec3 s = vS.xyz/vS.w*.5 + .5; if (s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.) return 1.;
  s.z -= .0012; float a = 0., w = uSh; 
  for (int i=0;i<12;i++){ float f = float(i)*2.39996, r = sqrt((float(i)+.5)/12.)*w; a += texture(uSM, vec3(s.xy + r*vec2(cos(f),sin(f)), s.z)); }
  vec2 e = smoothstep(vec2(.5), vec2(.42), abs(s.xy-.5)); return mix(1., a/12., e.x*e.y);
}
void main(){
  vec3 n = normalize(vN), base = vK.rgb; vec3 ln = abs(vLN); float ta = 0.;
  if (vU.z > 0.) {
    vec2 q = vec2(-9.); float f = vF.x;
    if (f < .5) { if (vLN.z > .6) q = vL.xy/vH.xy; }
    else if (f < 1.5) { if (vLN.y > .6) q = vec2(vL.x, -vL.z)/vH.xz; }
    else if (f < 2.5) { if (ln.z > .6) q = vec2(vL.x*sign(vLN.z), vL.y)/vH.xy; }
    else { if (ln.z > .6) q = vec2(vL.x*sign(vLN.z), vL.y)/vH.xy; else if (ln.x > .6) q = vec2(-vL.z*sign(vLN.x), vL.y)/vH.zy; }
    vec2 uv = mix(vU.xy, vU.zw, clamp(q*.5+.5, 0., 1.));
    vec4 t = texture(uT, uv, -.6);
    if (q.x > -5.) { base = base*(1.-t.a) + t.rgb; ta = t.a; }
  }
  float d = distance(vW, uEye), fog = max(smoothstep(uFD.x, uFD.y, d), vF.y);
  float sh = shadow();
  if (vK.a > 1.5) { o = vec4(mix(base*(1. - uFD.z*(1.-sh)), uFog, fog), 1.); return; }
  vec3 b = pow(base, vec3(2.2)), v = normalize(uEye - vW), h = normalize(v + uSun);
  vec3 lit = b*(mix(uAmbD, uAmbU, n.y*.5+.5) + uSunC*max(dot(n, uSun), 0.)*sh);
  lit += uSunC*pow(max(dot(n,h),0.), 60.)*.12*sh;
  vec3 L = uLP - vW; float ld = length(L), at = max(0., 1. - ld/uLR); 
  lit += b*uLC*at*at*(.35 + .65*max(dot(n, L/ld), 0.));
  lit = mix(lit, b, vK.a < 0. ? -vK.a*ta : clamp(vK.a, 0., 1.));
  o = vec4(mix(pow(max(lit, 0.), vec3(1./2.2)), uFog, fog), 1.);
}`;
const DVS = COMMON + `
layout(location=0) in vec3 aC; layout(location=1) in vec3 aN;
layout(location=2) in vec3 iP; layout(location=3) in vec4 iQ; layout(location=4) in vec4 iH; layout(location=5) in vec4 iK;
uniform mat4 uSVP; ${ROT}
void main(){ float r = min(iH.w, min(iH.x, min(iH.y, iH.z))); gl_Position = iK.a > 1.5 ? vec4(2.,2.,2.,1.) : uSVP*vec4(iP + rot(iQ, aC*(iH.xyz-r)+aN*r), 1.); }`;
const DFS = COMMON + `void main(){}`;
const GVS = COMMON + `
layout(location=0) in vec2 aC; layout(location=1) in vec4 iP; layout(location=2) in vec4 iK;
uniform mat4 uVP; uniform vec3 uX, uY; out vec2 vC; out vec4 vK;
void main(){ vC = aC; vK = iK; gl_Position = uVP*vec4(iP.xyz + (uX*aC.x + uY*aC.y)*iP.w, 1.); }`;
const GFS = COMMON + `in vec2 vC; in vec4 vK; out vec4 o; void main(){ float d = dot(vC,vC); float g = max(0., exp(-d*4.) - .0183)*1.02; float a = abs(vK.a)*g; o = vec4(vK.rgb*a, vK.a < 0. ? 0. : a); }`;

const STRIDE = 21;
class Kit {
  constructor(canvas) {
    this.c = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.main = prog(VS, FS); this.depth = prog(DVS, DFS); this.glow = prog(GVS, GFS);
    this.round = this.batch(9000, this.geo(true)); this.plain = this.batch(23000, this.geo(false));
    this.gMax = 700; this.gData = new Float32Array(this.gMax * 8); this.gN = 0;
    this.gVao = gl.createVertexArray(); gl.bindVertexArray(this.gVao);
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.gBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.gBuf); gl.bufferData(gl.ARRAY_BUFFER, this.gData.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); }
    this.SM = 2048; this.sm = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sm); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
    for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sm, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.an = gl.getExtension('EXT_texture_filter_anisotropic');
    this.view = {};
  }
  geo(round) {
    const v = [], ix = [], st = round ? [[-1, -1], [-1, 0], [1, 0], [1, 1]] : [[-1, 0], [1, 0]], k = st.length;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const b = (a + 1) % 3, c = (a + 2) % 3, o = v.length / 6;
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const C = [0, 0, 0], N = [0, 0, 0]; C[a] = s; C[b] = st[i][0]; C[c] = st[j][0]; N[a] = s; N[b] = st[i][1]; N[c] = st[j][1]; const l = Math.hypot(...N); v.push(...C, ...N.map(x => x / l)); }
      for (let i = 0; i < k - 1; i++) for (let j = 0; j < k - 1; j++) { const p = o + i * k + j, q = p + k; s > 0 ? ix.push(p, q, q + 1, p, q + 1, p + 1) : ix.push(p, q + 1, q, p, p + 1, q + 1); }
    }
    return { v: new Float32Array(v), ix: new Uint16Array(ix) };
  }
  batch(max, g) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.v, gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.ix, gl.STATIC_DRAW);
    const buf = gl.createBuffer(), data = new Float32Array(max * STRIDE); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    let off = 0; [[2, 3], [3, 4], [4, 4], [5, 4], [6, 4], [7, 2]].forEach(([l, n]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE * 4, off * 4); gl.vertexAttribDivisor(l, 1); off += n; });
    gl.bindVertexArray(null); return { vao, buf, data, n: 0, max, count: g.ix.length };
  }
  begin() { this.round.n = this.plain.n = this.gN = 0; this.segs = []; this.off = [0, 0, 0]; this.fd = 0; }
  /* from here on, draw with this world's texture, position and fade */
  world(tex, off = [0, 0, 0], fade = 0) { this.segs.push({ tex, r: this.round.n, p: this.plain.n }); this.off = off; this.fd = fade; }
  put(b, x, y, z, q, hx, hy, hz, r, k, em, uv, face, fade) {
    if (b.n >= b.max || hx <= 0.0005 || hy <= 0.0005) return; const d = b.data; let o = b.n++ * STRIDE;
    d[o] = x + this.off[0]; d[o + 1] = y + this.off[1]; d[o + 2] = z + this.off[2]; d[o + 3] = q[0]; d[o + 4] = q[1]; d[o + 5] = q[2]; d[o + 6] = q[3];
    d[o + 7] = hx; d[o + 8] = hy; d[o + 9] = hz; d[o + 10] = r; d[o + 11] = k[0]; d[o + 12] = k[1]; d[o + 13] = k[2]; d[o + 14] = em || 0;
    if (uv) { d[o + 15] = uv[0]; d[o + 16] = uv[1]; d[o + 17] = uv[2]; d[o + 18] = uv[3]; } else d[o + 15] = d[o + 16] = d[o + 17] = d[o + 18] = 0;
    d[o + 19] = face || 0; d[o + 20] = Math.max(fade || 0, this.fd);
  }
  /* soft-edged box (half sizes), and a cheap sharp one */
  box(x, y, z, q, hx, hy, hz, r, k, em, uv, face, fade) { this.put(this.round, x, y, z, q, hx, hy, hz, r, k, em, uv, face, fade); }
  bar(x, y, z, q, hx, hy, hz, k, em, uv, face, fade) { this.put(this.plain, x, y, z, q, hx, hy, hz, 0.02, k, em, uv, face, fade); }
  thread(a, b, w, k, em, fade) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; this.bar((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, qTo(...d), Math.hypot(...d) / 2, w, w, k, em, null, 0, fade); }
  /* ground that is exactly the page colour and only shows shadows */
  floor(y, k, s = 400) { this.bar(0, y - .5, 0, Q0, s, .5, s, k, 2); }
  /* a > 0 paints over, a < 0 adds light */
  spark(x, y, z, r, k, a) { if (this.gN >= this.gMax) return; this.gData.set([x + this.off[0], y + this.off[1], z + this.off[2], r, k[0], k[1], k[2], a * (1 - this.fd)], this.gN++ * 8); }

  /* text and pictures for one world; only as tall as it needs to be. Returns its texture. */
  atlas(draw, scale = 1) {
    const gl = this.gl, sc = Math.min(4096 * scale, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / 4096, tex = gl.createTexture(); let g = null, H = 4096, x, y, rh, cv;
    /* first find a place for everything, then paint once the height is known */
    const jobs = [], slot = (w, h, fn) => { if (x + w + 8 > 4096) { x = 8; y += rh + 16; rh = 0; } const u = [x / 4096, y + h, (x + w) / 4096, y]; jobs.push({ x, y, w, h, fn, u }); x += w + 16; rh = Math.max(rh, h); return u; };
    x = y = 8; rh = 0; draw(slot); H = Math.min(4096, y + rh + 8);
    cv = document.createElement('canvas'); cv.width = Math.round(4096 * sc); cv.height = Math.round(H * sc); g = cv.getContext('2d'); g.scale(sc, cv.height / H);
    for (const j of jobs) { g.save(); g.translate(j.x, j.y); g.beginPath(); g.rect(-6, -6, j.w + 12, j.h + 12); g.clip(); j.fn(g, j.w, j.h); g.restore(); j.u[1] = 1 - j.u[1] / H; j.u[3] = 1 - j.u[3] / H; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.an) gl.texParameterf(gl.TEXTURE_2D, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 8); cv.width = cv.height = 1; return tex;
  }
  size(dpr) { const w = Math.round(this.c.clientWidth * dpr), h = Math.round(this.c.clientHeight * dpr); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } }
  /* s: eye, at, up, fov, fog colour, fogNear, fogFar, sun, light levels, lamp, shadow centre + reach, lens shift */
  draw(s) {
    const gl = this.gl, asp = this.c.width / this.c.height, near = s.near || .15, far = 500, f = 1 / Math.tan(s.fov * Math.PI / 360);
    const V = look(s.eye, s.at, s.up || [0, 1, 0]), sh = s.shift || [0, 0];
    const P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -sh[0], -sh[1], (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]), VP = mMul(P, V.m);
    const sun = norm(s.sun || [.45, .8, .55]), c = s.sc || s.at, R = s.sr || 16, D = 80;
    const LV = look([c[0] + sun[0] * D, c[1] + sun[1] * D, c[2] + sun[2] * D], c, Math.abs(sun[1]) > .98 ? [0, 0, 1] : [0, 1, 0]);
    const SVP = mMul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / D, 0, 0, 0, -1, 1]), LV.m);
    for (const b of [this.round, this.plain]) if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, b.data.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.n * STRIDE); }
    const from = (b, n) => { gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); let off = n * STRIDE; [[2, 3], [3, 4], [4, 4], [5, 4], [6, 4], [7, 2]].forEach(([l, k]) => { gl.vertexAttribPointer(l, k, gl.FLOAT, false, STRIDE * 4, off * 4); off += k; }); };
    const each = () => this.segs.forEach((g, i) => { const nx = this.segs[i + 1]; gl.bindTexture(gl.TEXTURE_2D, g.tex); for (const [b, a, z] of [[this.round, g.r, nx ? nx.r : this.round.n], [this.plain, g.p, nx ? nx.p : this.plain.n]]) if (z > a) { from(b, a); gl.drawElementsInstanced(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0, z - a); } });
    for (const b of [this.round, this.plain]) from(b, 0);
    const all = () => { for (const b of [this.round, this.plain]) if (b.n) { gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0, b.n); } };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SM, this.SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.useProgram(this.depth.p); gl.uniformMatrix4fv(this.depth.u.uSVP, false, SVP); all(); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); const F = s.fog; gl.clearColor(F[0], F[1], F[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = this.main.u; gl.useProgram(this.main.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSVP, false, SVP);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sm); gl.uniform1i(u.uSM, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uT, 0);
    gl.uniform3fv(u.uEye, s.eye); gl.uniform3fv(u.uFog, F); gl.uniform3fv(u.uSun, sun); gl.uniform4f(u.uFD, s.near0 || 20, s.far0 || 60, s.dark ?? .2, 0); gl.uniform1f(u.uSh, s.soft || .003);
    const day = s.day ?? 1; gl.uniform3f(u.uAmbU, ...(s.ambU || [.66, .67, .68]).map(v => v * day)); gl.uniform3f(u.uAmbD, ...(s.ambD || [.42, .39, .35]).map(v => v * day)); gl.uniform3f(u.uSunC, ...(s.sunC || [.62, .59, .53]).map(v => v * (s.sunK ?? day)));
    const L = s.lamp || { p: [0, 0, 0], c: [0, 0, 0], r: 1 }; gl.uniform3fv(u.uLP, L.p); gl.uniform3fv(u.uLC, L.c); gl.uniform1f(u.uLR, L.r);
    each();
    if (this.gN) { gl.useProgram(this.glow.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(this.glow.u.uVP, false, VP); gl.uniform3fv(this.glow.u.uX, V.x); gl.uniform3fv(this.glow.u.uY, V.y); gl.bindBuffer(gl.ARRAY_BUFFER, this.gBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.gData, 0, this.gN * 8); gl.bindVertexArray(this.gVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.gN); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
}
/* writes text into an atlas slot, shrinking it to fit */
const FONT = 'Inter, "SF Pro Text", system-ui, sans-serif';
function text(g, s, x, y, px, o = {}) { g.fillStyle = o.k || '#1d1a15'; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; const f = p => g.font = `${o.w || 500} ${p}px ${FONT}`; f(px); if (o.max) { const m = g.measureText(s).width; if (m > o.max) f(px * o.max / m); } g.fillText(s, x, y); }
export { clamp, mix, S, out, back, rnd, hex, mix3, C, Q0, qAx, qMul, qE, qMix, norm, path, Kit, FONT, text };
