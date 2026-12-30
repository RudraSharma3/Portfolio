import { clamp, mix, S, out, back, rnd, hex, mix3, C, Q0, qE, norm, path, FONT } from './engine.js?v=1';
import { voice, library, storm, factory, city } from './worlds.js?v=2';

/* The film: five worlds in one space, one camera, no cuts.
   Each world keeps its own clock; the tables below say what time it is there for every moment G of the scroll. */
const at = (tab, g) => { if (g <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (g < tab[i][0]) { const [a, x] = tab[i - 1], [b, y] = tab[i]; return mix(x, y, (g - a) / (b - a)); } return tab[tab.length - 1][1]; };
const smooth = tab => g => path(tab, g)[0];
const film = {
  LEN: 15.5,
  chapters: [['Ask', 1], ['Find', 3], ['Check', 5], ['Build', 9], ['Grow', 12]],
  scenes: [
    ['It starts with a question.', 'Someone asks out loud, and the sound opens into a landscape.'],
    ['Every word is heard.', 'Even the one that slipped, with the exact place and the reason.'],
    ['Then it goes looking.', 'No guessing. The question falls into everything that was ever written down.'],
    ['Two searches, side by side.', 'Green finds the meaning. Amber finds the exact words.'],
    ['What comes back is messy.', 'Wrong dates. Typos. Broken formulas. The same row, five times.'],
    ['So it gets put in order.', 'Every piece finds its place. Duplicates become one.'],
    ['Every cell is checked.', 'Bad ones are pulled out, fixed and put back. Nothing is changed silently.'],
    ['One answer, fully traced.', 'DataPurge Studio: complex workbooks clean in under 2 minutes, at 99.9% accuracy.'],
    ['The code gets checked too.', 'An AI agent writes it fast. Guards decide what stays.'],
    ['No proof, no pass.', 'Leaked keys, unknown packages and "trust me, it works" go in the bin.'],
    ['What passes builds this page.', 'Piece by piece, only from checked work.'],
    ['And it keeps growing.', '2023: one small house. 2024: a street. 2025: a town.'],
    ['2026. The skyline.', 'BytePX, AI agents, and the big projects.'],
    ['Every light is a project.', '25 repositories and seven main projects.'],
    ['AI systems that hold up on real, messy data.', 'That is what I build.'],
  ],
  voiceT: smooth([[0, 0], [.9, 1.1], [1.3, 1.95], [2, 3.75], [2.4, 4.1], [3, 4.3]]),
  libT: smooth([[2.35, .3], [2.85, .75], [3.1, 1.2], [3.5, 2], [3.9, 2.85], [4.25, 3.2], [4.6, 3.9], [4.9, 4.4], [5.6, 5]]),
  stormT: smooth([[4.6, .97], [5.5, 1.12], [6, 1.78], [6.45, 2.4], [7, 3], [7.4, 3.35], [7.9, 4.5], [8.3, 5]]),
  facT: smooth([[8.3, .85], [9, 1.08], [9.5, 1.95], [10, 3.02], [10.5, 3.75], [10.95, 4.96], [11.4, 5.2]]),
  cityT: smooth([[11, .75], [11.6, 1.2], [12, 2], [12.5, 3.05], [13, 4.02], [13.5, 4.55], [14, 5], [14.8, 6], [15.5, 6.4]]),
  rise: smooth([[4.6, -38.6], [4.85, -37], [5.15, -22], [5.5, 14], [5.85, 50], [6.1, 60], [7, 60]]),

  async prep(kit, phone, tick) {
    this.phone = phone; this.short = phone && innerHeight / innerWidth < 1.85; /* short phones: stand further back from the table */
    for (const w of [voice, library, storm, factory, city]) { if (w.tex) kit.gl.deleteTexture(w.tex); w.prep(kit, phone); tick && await tick(); }
    /* the name, as small tiles; each one starts as a lit window */
    const W = phone ? 132 : 250, H = phone ? 84 : 60, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); cv.width = W; cv.height = H; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (s, y, px, max) => { g.font = `600 ${px}px ${FONT}`; const m = g.measureText(s).width; g.font = `600 ${px * Math.min(1, max / m)}px ${FONT}`; g.fillText(s, W / 2, y); };
    if (phone) { fit('Rudra', 20, 38, 126); fit('Sharma', 62, 38, 126); } else fit('Rudra Sharma', 31, 50, 246);
    const px = g.getImageData(0, 0, W, H).data, r = rnd(31), w = phone ? 22 : 44, s = w / W; this.dots = []; this.ds = s;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = px[(j * W + i) * 4 + 3] / 255; if (a < .28) continue; const b = city.b[Math.floor(r() * city.b.length)]; this.dots.push({ x: (i - W / 2 + .5) * s, y: (H / 2 - j - .5) * s, a: Math.min(1, a * 1.25), fx: b.x + (r() - .5) * 2 * b.w, fy: r() * b.h, fz: b.z + b.d, d: (i / W) * .35 + r() * .3, r: r() }); }
  },
  full(v) { return { near0: 20, far0: 60, dark: .2, soft: .003, up: [0, 1, 0], sun: [.45, .8, .55], day: 1, ambU: [.66, .67, .68], ambD: [.42, .39, .35], sunC: [.62, .59, .53], sc: v.at, sr: 16, shift: [0, 0], lamp: { p: v.at, c: [0, 0, 0], r: 17 }, sunK: v.day ?? 1, ...v }; },
  move(v, o) { const m = a => a && [a[0] + o[0], a[1] + o[1], a[2] + o[2]]; const f = this.full(v); return { ...f, eye: m(f.eye), at: m(f.at), sc: m(f.sc), lamp: { ...f.lamp, p: m(f.lamp.p) } }; },
  blend(a, b, t) {
    if (t <= 0) return a; if (t >= 1) return b; const o = {}, m = (x, y) => Array.isArray(x) ? x.map((v, i) => mix(v, y[i], t)) : typeof x === 'number' ? mix(x, y, t) : y;
    for (const k of ['eye', 'at', 'up', 'fov', 'fog', 'near0', 'far0', 'dark', 'soft', 'day', 'sunK', 'ambU', 'ambD', 'sunC', 'sc', 'sr', 'shift']) o[k] = m(a[k], b[k]);
    const da = norm(a.at.map((v, i) => v - a.eye[i])), db = norm(b.at.map((v, i) => v - b.eye[i])), dir = norm(m(da, db)); o.at = o.eye.map((v, i) => v + dir[i] * 10);
    o.sun = norm(m(norm(a.sun), norm(b.sun))); o.lamp = { p: m(a.lamp.p, b.lamp.p), c: m(a.lamp.c, b.lamp.c), r: m(a.lamp.r, b.lamp.r) }; return o;
  },
  frame(kit, G, t) {
    const phone = this.phone, cx = phone ? 0 : 4.7, cy = phone ? -3.6 : 0, F = [cx + 13.4, 60 + cy - 25.8, 5], K = [F[0] + 23, F[1] - 2.3, F[2] - 17]; let v = null;
    const oy = this.rise(G);
    /* find */
    let L = null;
    if (G > 2.36 && G < 5.8) {
      const lp = this.libT(G); let cam = null, out1 = 0; if (G > 4.6) { const p0 = path(library.keys, Math.min(lp, 4)), u = S(4.72, 5.12, G); out1 = S(-9, 6, oy); cam = [mix(p0[0], 0, u), oy, mix(p0[2], .6, u), 6.283 + u * .5 + S(4.8, 5.8, G) * 1.1, u * 1.36, mix(p0[5], 66, u)]; }
      kit.world(library.tex); L = this.full(library.frame(kit, lp, t, phone, { cam, out: out1, iris: S(2.42, 2.85, G), q: S(2.72, 2.84, G) })); v = L;
    }
    /* ask */
    if (G < 3.05) { kit.world(voice.tex); const V = this.full(voice.frame(kit, this.voiceT(G), t, phone, { hole: S(2.4, 2.85, G), gather: clamp((G - 2.4) / .42), qp: L && L.qp, qf: L && L.qf })); v = L ? this.blend(V, L, S(2.36, 2.8, G)) : V; }
    /* check */
    if (G > 4.62 && G < 9.1) { kit.world(storm.tex, [0, oy, 0]); const s = this.move(storm.frame(kit, this.stormT(G), t, this.short ? 1.22 : phone, { oy, grow: clamp((G - 4.62) / .5), spin: (G - 5) * 1.6, drop: clamp((G - 8.3) / .5), fall: S(8.5, 9, G) }), [0, oy, 0]); v = L ? this.blend(L, s, S(5.35, 5.8, G)) : s; }
    /* build */
    if (G > 8.32 && G < 11.75) { const o = clamp((G - 11.02) / .6); kit.world(factory.tex, F, 1 - S(8.34, 8.6, G)); const f = this.move(factory.frame(kit, this.facT(G), t, phone, { open: o }), F); v = G < 9.1 ? this.blend(v, f, S(8.5, 9, G)) : f; }
    /* grow */
    if (G > 11.02) {
      const p = this.cityT(G), dawn = clamp((G - 14.55) / .7), top = S(14, 14.8, G); kit.world(city.tex, K, 1 - S(11.05, 11.45, G)); const c = this.move(city.frame(kit, p, t, phone, { dawn }), K); v = G < 11.8 ? this.blend(v, c, S(11.08, 11.75, G)) : c;
      if (G > 13.9) { const ny = phone ? 39 : 27.5, q0 = this.ds * .5; for (const d of this.dots) { const e = S(13.95 + d.d * .8, 14.35 + d.d * .8, G); if (e <= 0) continue; const m = Math.sin(e * 3.1416), k = mix3(mix3(hex('#f6c562'), hex('#fff4d6'), e), C.deep, S(.15, .5, dawn)), h = q0 * mix(.9, 1.06 * d.a, e); kit.bar(mix(d.fx, d.x, e) + m * (d.r - .5) * 16, mix(d.fy, ny + d.y, e) + m * 3, mix(d.fz, -80, e) + m * (4 + d.r * 14), m > .01 ? qE(m * 4 * d.r, m * 5, 0) : Q0, h, h, h * 1.6, k, mix(1, .92, S(.5, .9, dawn))); } if (dawn < .9) kit.spark(0, ny, -81, phone ? 16 : 26, C.amber, -.13 * S(14.5, 14.9, G) * (1 - dawn)); }
    }
    return v;
  }
};

export { film, factory };
