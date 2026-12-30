import { clamp, mix, S, out, back, rnd, hex, mix3, C, Q0, qAx, qMul, qE, qMix, norm, path, FONT, text } from './engine.js?v=1';

/* The five worlds of the film. Each one: prep (once), frame(kit, p, t) with p = its own clock, set in film.js.
   Everything except a slow idle drift comes from p, so every story also runs backwards. */
const noise = (() => { const r = rnd(7), v = Array.from({ length: 512 }, r); return (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), h = (a, b) => v[(a * 57 + b * 131) & 511]; return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), w); }; })();
/* on a tall screen, step back from the subject: keys are [time, eye xyz, at xyz, fov, stepBack] */
function cam(keys, p, phone) { const v = path(keys, p), m = phone ? v[7] * (+phone) : 1; return { eye: [mix(v[3], v[0], m), mix(v[4], v[1], m), mix(v[5], v[2], m)], at: [v[3], v[4], v[5]], fov: phone ? Math.min(v[6] * 1.45, 72) : v[6] }; }

/* ---------------------------------------------------------------- 1 storm */
const storm = {
  prep(kit, phone) {
    const heads = ['Row', 'Site', 'Date', 'Hours', 'Status'];
    const site = ['Jaipur', 'Kota', 'Ajmer', 'Udaipur', 'Jaipur', 'Alwar', 'Kota', 'Jaipur', 'Ajmer', 'Bikaner', 'Udaipur', 'Alwar'], hrs = [38, 40, 36, 42, 38, 35, 40, 39, 37, 41, 36, 40];
    const good = site.map((s, i) => [String(i + 1), s, (3 + i) + ' Mar 2026', String(hrs[i]), i % 4 === 2 ? 'Pending' : 'Approved']);
    const bad = { '1,1': 'jaipur ', '2,3': '36 hrs', '3,2': '2026/6-3', '4,4': 'aproved', '6,3': '4O', '7,2': '10-03-26', '8,1': 'AJMER?', '9,3': '41,0', '10,4': 'Pendng', '11,2': '14.3.2O26' };
    bad['0,1'] = bad['1,1']; delete bad['1,1'];
    this.sum = hrs.reduce((a, b) => a + b, 0); this.cells = []; const junk = ['#REF!', 'N/A', 'null', '31/02/26', 'jaipur', '4O hrs', '???', '#VALUE!', '12-13-25', 'Kota.', '1,0,4', 'NaN', 'TBC', '=D2+', 'aprvd', '00:00'];
    this.tex = kit.atlas(slot => {
      const cell = (s, o = {}) => slot(480, 128, (g, w, h) => { text(g, s, o.a === 'c' ? w / 2 : 34, h / 2 + 3, 60, { w: o.w || 500, k: o.k, a: o.a === 'c' ? 'center' : 'left', max: w - 60 }); });
      this.junk = junk.map(s => cell(s, { k: '#5b5448' }));
      heads.forEach((h, c) => this.cells.push({ r: 0, c, uv: cell(h, { w: 600, k: '#faf8f3' }), head: 1 }));
      good.forEach((row, r) => row.forEach((s, c) => { const b = bad[r + ',' + c]; this.cells.push({ r: r + 1, c, uv: cell(b || s, b ? { k: '#7a1f10', w: 600 } : {}), fix: b && cell(s, { k: '#1d4a3d', w: 600 }) }); }));
      this.card = slot(1500, 900, (g, w, h) => { text(g, 'Total hours, March', 90, 130, 64, { k: '#5b5448' }); text(g, String(this.sum), 80, 400, 380, { w: 600 }); g.fillStyle = '#d9cfbd'; g.fillRect(90, 620, w - 180, 4); text(g, 'Source: Sheet 1, cells D2 to D13', 90, 705, 56, { w: 600, k: '#245447' }); text(g, '12 of 12 rows checked · sample data', 90, 795, 48, { k: '#5b5448' }); });
    }, phone ? .62 : 1);
    const r = rnd(11), N = phone ? 1000 : 1700; this.all = [];
    for (let i = 0; i < N; i++) { const base = i < 65 ? this.cells[i] : null, tw = base || this.cells[5 + Math.floor(r() * 60)]; const y = (r() - .5) * 34; this.all.push({ base, tw, uv: base ? base.uv : r() < .6 ? this.junk[Math.floor(r() * 16)] : tw.uv, a: r() * 6.283, y, R: 4.6 + (r() ** .8) * 17 + Math.abs(y) * .25, w: .5 + r() * .8, s: base ? 1 : .55 + r() * .55, q: qE(r() * 6, r() * 6, r() * 6), ax: norm([r() - .5, r() - .5, r() - .5]), go: base ? 1.42 + tw.r * .035 + tw.c * .03 + r() * .06 : 1.35 + r() * .62 }); }
  },
  keys: [[0, 3, 5, 37, 0, 0, 0, 36, 1.1], [.55, 1, 3, 26, 0, 0, 0, 40, 1], [1, 0, -1, 7, 1.5, 1.5, -8, 58, 1], [1.5, -9, -5, 14, 0, 0, 0, 46, 1.15], [2.05, -8, -3.5, 14.5, .2, -.1, 0, 40, 1.7], [2.55, 3, 1.5, 16.5, 0, 0, 0, 38, 1.7], [3.1, 6.5, 1.5, 13.5, .6, -.2, 0, 38, 1.75], [3.6, 2, 2, 20, .5, -.2, 0, 38, 1.5], [4.1, -2, 1, 23, .4, -.6, 1, 36, 1.45], [5, 1, .2, 23, .8, -1.1, 4, 34, 1.15], [5.5, 1, .2, 22.6, .8, -1.1, 4, 34, 1.15]],
  frame(kit, p, t, phone, o = {}) {
    const c = cam(this.keys, p, phone), away = S(3.35, 4.1, p), scan = mix(5.6, -5.6, clamp((p - 2.55) / .7)), scanOn = S(2.42, 2.55, p) * (1 - S(3.25, 3.38, p));
    /* the table slides back to make room for the answer */
    const tq = qE(0, away * (phone ? 0 : .42), 0), tp = phone ? [0, away * 5.2, -away * 5] : [-away * 5.4, 0, -away * 4], put = (x, y, z) => { const s = Math.sin(away * (phone ? 0 : .42)), k = Math.cos(away * (phone ? 0 : .42)); return [tp[0] + x * k + z * s, tp[1] + y, tp[2] - x * s + z * k]; };
    const cp = phone ? [0, -3.6, 5] : [4.7, 0, 5], cg = back(3.75, 4.3, p), src = [], drop = o.drop || 0, grow = o.grow ?? 1, oy = o.oy ?? 60;
    for (const m of this.all) {
      const e = S(m.go, m.go + .42, p), T = m.tw; if (!m.base && e >= .995) continue;
      const u1 = grow >= 1 ? 1 : S(m.w - .5, m.w - .1, grow * 1.35); if (u1 <= .01) continue; const y0 = m.y + oy, Rw = mix(Math.min(m.R, 3.2 + m.w * 2.7), m.R, S(6, 62, y0)), a = m.a + t * .22 * m.w + p * 1.5 + (o.spin || 0) * m.w, wob = Math.sin(t * .6 + m.a * 5) * .5;
      const vx = Math.cos(a) * Rw * u1, vz = Math.sin(a) * Rw * u1 - 3 * (1 - u1), vy = m.y * u1 + wob + Math.sin(a * 2 + m.R) * 1.2;
      let x = (T.c - 2) * 2.4, y = (6 - T.r) * .72, z = 0, q, k = m.base ? (T.head ? C.green : C.white) : C.white, uv = m.uv, flip = 0, em = 0;
      if (m.base && T.fix) { const at = 2.55 + (5.6 - y) / 11.2 * .7, hit = S(at, at + .07, p), f = S(at + .13, at + .3, p), pop = hit * (1 - S(at + .32, at + .46, p)); z += pop * 1.5; k = mix3(mix3(C.white, C.red, hit * .42), C.mist, f); flip = f * Math.PI; if (flip > Math.PI / 2) { flip -= Math.PI; uv = T.fix; } }
      if (m.base && T.c === 3 && !T.head) { k = mix3(k, C.mint, S(3.4, 3.6, p) * .75); z += S(3.4, 3.7, p) * .35; }
      if (e >= 1) { const dz = S((T.r + T.c) * .02, .35 + (T.r + T.c) * .02, drop * 1.4); if (dz >= 1) continue; const w = put(x, y, z); w[1] += dz * dz * 9; w[0] -= dz * 3; if (T.c === 3 && !T.head) src.push(w); q = flip ? qMul(tq, qAx(1, 0, 0, flip)) : tq; kit.box(...w, q, 1.16 * (1 - dz), .32 * (1 - dz), .1, .05, k, em, uv, 0, 0); continue; }
      const ar = Math.sin(e * Math.PI) * 2.4; q = qMix(qMul(qAx(...m.ax, t * .35 * m.w + p * 1.2), m.q), Q0, e);
      const s = mix(m.s, m.base ? 1 : .96, e) * u1; kit.box(mix(vx, x, e), mix(vy, y, e) + ar, mix(vz, z, e) + ar * .6, q, 1.16 * s, .32 * s, .1 * s, .05, k, 0, uv, 0, 0);
    }
    if (scanOn > .01) { kit.box(0, scan, .55, Q0, 6.6 * scanOn, .035, .5, .03, C.green, .9); for (let i = -5; i < 6; i++) kit.spark(i * 1.2, scan, .8, 1.3, C.mint, .28 * scanOn); }
    if (cg > .01) {
      const f = S(.08, .5, drop), d = o.fall || 0; if (d < 1) kit.box(cp[0], cp[1] - 21.6 * d, mix(cp[2], 5 - 0, 0), qE(f * 3.1416 * 0 + d * 2, (1 - cg) * 1.2 + f * 6.283, 0), mix(3.5 * cg, .5, f), mix(2.1 * cg, .5, f), mix(.16, .5, f), .1, mix3(C.white, C.mint, f * .5), 0, f < .9 ? this.card : null, 0);
    }
    src.forEach((w, i) => { const g = S(3.5 + i * .02, 3.95 + i * .02, p) * (1 - S(0, .15, drop)); if (g <= 0) return; const e = [cp[0] - (phone ? (i - 5.5) * -.5 : 3.45), cp[1] + (phone ? 2.05 : (5.5 - i) * .3), cp[2]], a = phone ? [w[0], w[1] - .1, w[2] + .15] : [w[0] + 1.1, w[1], w[2] + .1]; let prev = a; const n = 14; for (let j = 1; j <= n * g; j++) { const u = j / n, v = u * u * (3 - 2 * u), q = phone ? [mix(a[0], e[0], v), mix(a[1], e[1], u), mix(a[2], e[2], v)] : [mix(a[0], e[0], u), mix(a[1], e[1], v), mix(a[2], e[2], u)]; kit.thread(prev, q, .034, C.green, .6); prev = q; } const u = (t * .16 + i * .37 + p) % 1; if (g === 1) { const v = u * u * (3 - 2 * u); kit.spark(mix(a[0], e[0], phone ? v : u), mix(a[1], e[1], phone ? u : v), mix(a[2], e[2], phone ? v : u), .24, C.green, .9); } });
    const f0 = mix(15, 30, S(1.3, 2, p));
    return { ...c, fog: C.paper, near0: f0, far0: mix(36, 60, S(1.3, 2, p)), sun: [-.35, .7, .8], sc: [mix(0, .5, away), 0, 0], sr: 15, soft: .004, ambU: [.78, .78, .78], ambD: [.55, .52, .48], shift: phone ? [0, .12] : [mix(.32, 0, S(.3, 1, p)) + .16 * S(2.1, 2.6, p) * (1 - away * .8), .06 + .06 * away] };
  }
};

/* ---------------------------------------------------------------- 2 library */
const library = {
  prep(kit, phone) {
    this.tex = kit.atlas(slot => {
      const q = (s, w) => slot(1500, 420, (g, W, h) => { text(g, s, W / 2, h / 2 + 6, 116, { a: 'center', w: 600, max: W - 150, k: w }); });
      this.hi = this.en = q('How many hours in March?', '#1d4a3d');
      this.spine = [0, 1, 2, 3, 4, 5].map(i => slot(96, 320, (g, w, h) => { g.fillStyle = i % 2 ? '#e9d9a8cc' : '#1d1a1577'; g.fillRect(0, 34, w, 8); g.fillRect(0, h - 48, w, 8); if (i > 1) g.fillRect(24, 84, w - 48, 70 + i * 9); if (i > 3) { g.fillRect(0, 54, w, 4); g.fillRect(0, h - 60, w, 4); } }));
      const r = rnd(5);
      this.page = [0, 1, 2, 3, 4].map(i => slot(560, 720, (g, w, h) => { text(g, 'Page ' + [212, 48, 907, 131, 560][i], 50, 74, 44, { w: 600, k: '#5b5448' }); for (let j = 0; j < 13; j++) { g.fillStyle = j === 4 + i ? '#8fe0bf' : '#d9cfbd'; const ww = (w - 100) * (.72 + r() * .28); g.fillRect(50, 138 + j * 42, ww, j === 4 + i ? 26 : 14); } }));
    }, phone ? .62 : 1);
    const r = rnd(3), per = phone ? 84 : 116, tones = ['#d8ccb2', '#c0ab84', '#2e6b5a', '#1d4a3d', '#8b9c86', '#efe7d6', '#6f5c42', '#4b8371', '#a9553f', '#b8a074'].map(hex); this.L = 1.55; this.books = [];
    for (let l = 0; l < 52; l++) { let a = 0; while (a < 6.283 - .02) { const w = (.62 + r() * .85) * 3.14159 / per, h = .46 + r() * .2; this.books.push({ l, a: a + w, w: w * 8 - .012, h, d: .34 + r() * .1, k: tones[Math.floor(r() * 10)], s: this.spine[Math.floor(r() * 6)], lean: r() < .05 ? .14 : 0 }); a += w * 2; } }
    /* books that match: near the wall we stop at */
    const face = -Math.PI / 2; this.hit = []; const want = [[-.42, 24, 0], [-.2, 26, 1], [.1, 24, 0], [.34, 25, 1], [.02, 27, 0], [.45, 27, 1], [-.5, 26, 1], [.26, 23, 0]];
    want.forEach(([da, l, kind], i) => { let best = null, bd = 9; for (const b of this.books) if (b.l === l) { let d = Math.abs(((b.a - (face + da) + 9.4248) % 6.2832) - 3.1416); if (d < bd) { bd = d; best = b; } } best.hit = i + 1; best.kind = kind; best.w = Math.max(best.w, .2); this.hit[i] = best; });
    this.dust = Array.from({ length: 130 }, () => [(r() - .5) * 13, r() * 34 - 17, (r() - .5) * 13, r()]);
  },
  /* eye xyz, yaw, pitch, fov */
  keys: [[0, 0, 47, 11, 0, -1.34, 36], [.5, 0, 25, 6, .1, -1.38, 40], [1, .4, 3, 1.5, .7, -1.5, 62], [1.5, .6, -14, 1, 1.9, -1.42, 70], [2, -.4, -29, 1, 3.6, -1.15, 68], [2.55, 0, -37, 2.6, 5.7, -.3, 54], [3, 0, -38.4, 3.6, 6.283, -.02, 50], [4, 0, -38.6, 4.6, 6.283, 0, 46], [5, 0, -38.6, 5, 6.283, 0, 42], [5.5, 0, -38.6, 5, 6.283, 0, 42]],
  frame(kit, p, t, phone, o = {}) {
    const [ex, ey0, ez, yaw, pitch, fv] = o.cam || path(this.keys, p), iris = o.iris ?? 1, out1 = o.out || 0, ey = ey0 + 0, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), dir = [sy * cp, sp, -cy * cp], up = [-sy * sp, cp, cy * sp], face = qMul(qAx(0, 1, 0, -yaw), qAx(1, 0, 0, pitch));
    const inside = S(.72, 1.05, p) * (1 - out1), L = this.L, sweep = clamp((p - 2.5) / .75), on = S(2.45, 2.6, p) * (1 - S(3.2, 3.4, p)), g1 = mix(-45, -32, sweep), g2 = mix(-32, -45, sweep), calm = S(3.7, 4.1, p) * (1 - S(4.2, 4.6, p));
    const D = ey > 0 ? 34 : 26, shade = y => { const d = p > 4 ? Math.abs(y - ey) * .8 - S(-22, 0, y) * 14 : Math.max(0, (Math.min(ey, 0) - y)); return clamp(1.05 - d / D * 1.05, 0, 1); };
    for (const b of this.books) {
      const y = -1 - b.l * L; if (y > ey + (p > 4 ? 60 : 13) || y < ey - D && y < -D) continue; const hitN = b.hit; let R = 8, k = b.k, em = 0, f = shade(y), y1 = y + b.h - .62;
      if (hitN) { const o = S(2.72 + hitN * .03, 2.95 + hitN * .03, p); R -= o * .95; const g = b.kind ? C.amber : C.mint; k = mix3(k, g, o); em = o * .85 * (1 - calm * .5); if (o > .02) kit.spark(Math.cos(b.a) * (R - .6), y1, Math.sin(b.a) * (R - .6), 1.7, g, -.42 * o * (1 - calm * .6)); }
      else if (on > .01) { const a = Math.max(0, 1 - Math.abs(y - g1) / 1.6), c = Math.max(0, 1 - Math.abs(y - g2) / 1.6); if (a) { k = mix3(k, C.mint, a * .55 * on); em = a * .4 * on; } if (c) { k = mix3(k, C.amber, c * .55 * on); em = Math.max(em, c * .4 * on); } }
      const n = mix(1, .55, calm); if (!hitN) k = [mix(C.night[0], k[0], f * n), mix(C.night[1], k[1], f * n), mix(C.night[2], k[2], f * n)];
      const q = qAx(0, 1, 0, Math.atan2(-Math.cos(b.a), -Math.sin(b.a))); kit.bar(Math.cos(b.a) * R, y1, Math.sin(b.a) * R, b.lean ? qMul(q, qAx(0, 0, 1, b.lean)) : q, b.w * .97, b.h, b.d, k, em, b.s, 0);
    }
    const seg = 44; for (let l = 0; l < 53; l++) { const y = -1 - l * L - .68; if (y > ey + (p > 4 ? 60 : 13) || y < ey - D && y < -D) continue; const k = mix3(C.night, hex('#5b4a33'), shade(y) * mix(1, .6, calm)); for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * 6.2832; kit.bar(Math.cos(a) * 7.98, y, Math.sin(a) * 7.98, qAx(0, 1, 0, Math.atan2(-Math.cos(a), -Math.sin(a))), .6, .055, .52, k, 0); } }
    for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832; kit.bar(Math.cos(a) * 8.75, -41.2, Math.sin(a) * 8.75, qAx(0, 1, 0, Math.atan2(-Math.cos(a), -Math.sin(a))), .5, 41, .1, C.night, .6); }
    if (ey > -2) { /* the page itself, with the hole in it */
      for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832, w = Math.max(6, .5); kit.bar(Math.cos(a) * (50 + 8.2 * iris), .0, Math.sin(a) * (50 + 8.2 * iris), qAx(0, 1, 0, Math.atan2(-Math.cos(a), -Math.sin(a))), w, .1, 50, C.paper, 2); kit.box(Math.cos(a) * 8.2 * iris, .08, Math.sin(a) * 8.2 * iris, qAx(0, 1, 0, Math.atan2(-Math.cos(a), -Math.sin(a))), .4, .16, .2, .08, C.white, 0); }
      kit.bar(0, -D - 2, 0, Q0, 9, .1, 9, C.night, 1);
    }
    if (o.cam && inside > 0) { const w = inside * S(.3, 1, pitch); kit.spark(0, 3, 0, 15, C.paper, w); kit.spark(0, 1, 0, 9, C.white, w); }
    /* the question falls ahead of us */
    const ahead = mix(mix(phone ? 26 : 22, 5.4, S(.2, 1, p)), 4.4, S(2, 2.6, p)), qv = (1 - S(2.75, 2.95, p)) * (o.q ?? 1), bob = Math.sin(t * .9) * .1, fl = (S(1.0, 1.35, p) + S(1.75, 2.1, p)) * Math.PI + Math.sin(t * .7) * .08, qs = mix(phone ? .95 : 1.25, phone ? .52 : .72, S(.2, 1, p)) * qv, qp = [ex + dir[0] * ahead + up[0] * (bob + mix(0, .5, S(2, 2.6, p))), ey + dir[1] * ahead + up[1] * (bob + mix(0, .5, S(2, 2.6, p))), ez + dir[2] * ahead + up[2] * bob];
    if (qv > .02) { let f = fl % (2 * Math.PI), uv = this.hi; if (f > Math.PI / 2 && f < 1.5 * Math.PI) { f -= Math.PI; uv = this.en; } kit.box(...qp, qMul(face, qAx(1, 0, 0, f)), 3 * qs, .84 * qs, .06, .05, C.white, .55 * inside, uv, 0); if (inside > .1) kit.spark(...qp, 5 * qs, C.mint, -.3 * inside); }
    /* pages leave the glowing books, line up, then become one answer */
    this.hit.forEach((b, i) => { const s = S(3.12 + i * .03, 3.6 + i * .03, p); if (s <= 0) return; const j = i % 5, dup = i > 4, e = S(3.98, 4.4, p), cols = phone ? 3 : 5, tx = phone ? (j < 3 ? j - 1 : j - 3.5) * 1.05 : (j - 2) * 1.45, ty = phone ? (j < 3 ? .95 : -.75) : .45, by = -1 - b.l * L, bx = Math.cos(b.a) * 6.4, bz = Math.sin(b.a) * 6.4; if (dup && s >= 1) return; if (e >= 1) return; const x = mix(mix(bx, tx, s), 0, e), y = mix(mix(by, ey + ty, s) + Math.sin(s * 3.14) * 1.4, ey, e), z = mix(mix(bz, -1.4 + j * .02, s), -1.2, e), sc = mix(.2, phone ? .77 : 1, s) * (1 - e * .4); kit.box(x, y, z, qMix(qE(.6, 2.4 - i, .5), qE(e * (j - 2) * 1.2, e * 3, e * (2 - j)), s), .62 * sc, .8 * sc, .03, .02, C.white, .35, this.page[j], 0); });
    if (p > .8) for (const d of this.dust) kit.spark(d[0], ey + ((d[1] + t * .12 * (d[3] + .3) + 40) % 34) - 17, d[2], .035 + d[3] * .05, hex('#ffe9b8'), -.5 * inside);
    if (on > .01) for (let i = 0; i < 9; i++) { const u = -Math.PI / 2 + (i - 4) * .22; kit.spark(Math.cos(u) * 7, g1, Math.sin(u) * 7, 1.8, C.mint, -.22 * on); kit.spark(Math.cos(u) * 7, g2, Math.sin(u) * 7, 1.8, C.amber, -.2 * on); }
    return { qp, qf: face, eye: [ex, ey, ez], at: [ex + dir[0], ey + dir[1], ez + dir[2]], up, fov: phone ? Math.min(fv * 1.25, 78) : fv, fog: mix3(C.paper, C.night, inside), near0: mix(200, 12, inside), far0: mix(300, 40, inside), day: mix(1, .42, inside), sunK: 1 - inside, sun: [.35, .9, .25], sc: [0, 0, 0], sr: 14, soft: .006, dark: 0,
      lamp: { p: p < 2.7 ? qp : [0, ey, mix(-2, 1, calm)], c: [2.6 * inside, 2.3 * inside, 1.7 * inside], r: 17 }, shift: phone ? [0, .14 * S(.5, 1, p)] : [mix(.7, 0, S(.25, .95, p)) * .35, .1 * S(2.4, 3, p) * (1 - S(4, 4.4, p))] };
  }
};

/* ---------------------------------------------------------------- 3 voice */
const voice = {
  words: ['How', 'many', 'hours', 'in', 'March?'], slip: { 4: 'too fast' },
  prep(kit, phone) {
    this.W = phone ? 128 : 176; this.D = phone ? 60 : 76; this.s = 50 / this.W;
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), W = cv.width = this.W, D = cv.height = this.D; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (phone) { g.font = `600 20px ${FONT}`; g.fillText('Rudra', W / 2, D * .31); g.fillText('Sharma', W / 2, D * .69); } else { g.font = `600 40px ${FONT}`; const m = g.measureText('Rudra Sharma').width; g.font = `600 ${40 * Math.min(1, 160 / m)}px ${FONT}`; g.fillText('Rudra Sharma', W / 2, D * .52); }
    const px = g.getImageData(0, 0, W, D).data; this.name = new Float32Array(W * D); for (let i = 0; i < W * D; i++) this.name[i] = px[i * 4 + 3] / 255;
    const lens = this.words.map(w => w.replace(',', '').length + 1.6), tot = lens.reduce((a, b) => a + b); let x = -23; this.pos = lens.map(l => { const w = l / tot * 46, c = x + w / 2; x += w; return { x: c, w: w * .5 }; });
    this.H = new Float32Array(W * D); this.wi = new Int8Array(W);
    for (let i = 0; i < W; i++) { const X = (i - W / 2 + .5) * this.s; let e = 0; this.wi[i] = -1; this.pos.forEach((o, j) => { const d = (X - o.x) / o.w; if (Math.abs(d) < 1) { e = (1 - d * d) ** .7 * (.62 + .38 * Math.abs(Math.sin(d * 1.6 * Math.max(1, lens[j] / 3) + 1.2))); this.wi[i] = j; } });
      for (let j = 0; j < D; j++) { const Z = (j - D / 2 + .5) * this.s, z = Z / 10.8; let h = 0; for (let f = 0; f < 4; f++) { const c = .72 - f * .46 + (noise(X * .28 + f * 9, f) - .5) * .34; h += Math.exp(-(((z - c) / .13) ** 2)) * (1 - f * .16); } this.H[j * W + i] = e * (h * 3.5 + .5) * (.72 + .56 * noise(X * 1.9, Z * 1.7)) + noise(X * .5, Z * .5) * .28; } }
    this.tex = kit.atlas(slot => { const tag = (s, k, px = 92) => { const c = document.createElement('canvas').getContext('2d'); c.font = `600 ${px}px ${FONT}`; const w = Math.ceil(c.measureText(s).width + px * .9); return { uv: slot(w, px * 1.7, (g, W, h) => text(g, s, W / 2, h / 2 + 4, px, { a: 'center', w: 600, k })), w: w / px / 1.7 }; }; this.tag = this.words.map(w => tag(w, '#1d1a15')); this.red = this.words.map((w, i) => this.slip[i] ? tag(w, '#fffefa') : null); this.why = this.words.map((w, i) => this.slip[i] ? tag(this.slip[i], '#8f2a1a', 64) : null); });
  },
  keys: [[0, 0, 4, 34, 0, 0, 0, 36, 1], [1, -3, 1.2, 15, 0, .6, 0, 42, 1.25], [1.6, -17, 5, 14, -8, .4, -1, 46, 1.2], [2.1, -24, 5.6, 9, -9, .6, -3, 50, 1.1], [3, -5, 6.4, 14.5, 1.5, 2.4, -2, 48, 1.15], [3.55, 11.5, 6, 16.5, 11, 2.6, -1.5, 44, 1.15], [4.05, 14.6, 6, 17.5, 13.6, 2.8, -1.2, 42, 1.25], [4.6, 5, 22, 16, 1, 0, 0, 40, 1.3], [5, 0, 51, 11, 0, 0, 2, 36, 1.12], [5.5, 0, 51, 10, 0, 0, 2, 36, 1.12]],
  frame(kit, p, t, phone, o = {}) {
    const c = cam(this.keys, p, phone), W = this.W, D = this.D, s = this.s, open = S(1.15, 1.95, p), rise = S(.35, .9, p), nm = 0, hole = o.hole || 0, gather = o.gather || 0, bad = S(3.2, 3.5, p) * (1 - gather);
    if (phone) { const m = 1.7 * S(3.4, 3.9, p) * (1 - S(4.2, 4.6, p)); c.eye[0] += m; c.at[0] += m; }
    const fl = C.sand, hw = s * .5 * .94, fall = 1;
    
    for (let j = 0; j < D; j++) { const Z = (j - D / 2 + .5) * s, wide = open >= 1 ? 1 : Math.exp(-((Z / mix(.22, 26, open * open)) ** 2)); if (wide < .02) continue;
      for (let i = 0; i < W; i++) { const X = (i - W / 2 + .25 + (j % 2) * .5) * s, n = j * W + i;
        const line = (.45 + .55 * rise) * (.35 + 2.6 * Math.abs(Math.sin(X * 1.05 + t * 1.1) * .5 + Math.sin(X * 2.3 - t * .8) * .32) * (.25 + noise(X * .5 + 40)) ) * Math.exp(-((X / 21) ** 4));
        let h = mix(line, this.H[n] * (1 + .07 * Math.sin(X * .9 - t * 1.6 + Z * .5)), open) * wide; const hh = h;
        if (nm > 0) h = mix(h, .12 + this.name[n] * 1.5, nm); else h *= 1; h = Math.max(h, .06);
        if (hole > 0) { const d = Math.hypot(X, Z), k = S(hole * 9.2, hole * 9.2 + 3.5, d); if (k < .01) continue; h = Math.max(.06, h * k * (1 - hole * .55)); }
        const g = clamp(hh / 3.4); let k = g < .35 ? mix3(fl, C.mist, g / .35) : g < .7 ? mix3(C.mist, hex('#4f9079'), (g - .35) / .35) : mix3(hex('#4f9079'), C.deep, (g - .7) / .3);
        if (open < 1) k = mix3(mix3(C.mist, C.green, clamp(hh / 1.8)), k, open);
        const w = this.wi[i]; if (bad > .01 && w >= 0) { if (this.slip[w]) k = mix3(k, mix3(hex('#f3c9b8'), C.red, clamp(hh / 2.4)), bad); else k = mix3(k, C.paper, bad * .5); }
        if (nm > 0) k = mix3(k, mix3(C.paper, C.deep, this.name[n]), nm);
        kit.bar(X, h / 2 - .06 * 0, Z, Q0, hw, h / 2, hw, k, 0, null, 0, open < 1 ? 1 - Math.min(1, wide * 3) : 0); } }
    const qp = o.qp, qf = o.qf; this.pos.forEach((o, i) => { const near = back(2.05 + i * .05, 2.3 + i * .05, p) * fall; if (near < .02) return; const isBad = this.slip[i], b = isBad ? S(3.3, 3.55, p) : 0, y = 4.7 + Math.sin(t * .8 + i) * .08 + b * .35, sc = .52 * near * (1 + b * .25), q = qE(0, clamp((c.eye[0] - o.x) * .025, -.45, .45), 0), T = b > .5 ? this.red[i] : this.tag[i];
      if (gather > 0) { const u = S(i * .07, .7 + i * .07, gather), z = 1 - u * .45; if (u < 1) kit.box(mix(o.x, qp[0] + (o.x) * .07, u), mix(y, qp[1], u) + Math.sin(u * 3.14) * 3, mix(3.4, qp[2], u), qMix(q, qf, u), T.w * sc * z, sc * z, .07, .07, C.white, 0, this.tag[i].uv, 0); return; }
      kit.box(o.x, y, 3.4, q, T.w * sc, sc, .07, .07, mix3(C.white, C.red, b), 0, T.uv, 0); kit.bar(o.x, y / 2 - .2, 3.4, Q0, .018, Math.max(.01, y / 2 - .35), .018, b > .5 ? C.red : C.green, .3);
      if (b > .02) { const w = this.why[i]; kit.box(o.x, y + 1.18 * b, 3.4, q, w.w * .36 * b, .36 * b, .05, .06, hex('#f9ddd2'), 0, w.uv, 0); } });
    if (!hole) kit.floor(0, C.paper);
    return { ...c, fog: C.paper, near0: mix(24, 60, S(4.2, 4.8, p)), far0: mix(46, 110, S(4.2, 4.8, p)), up: [0, 1, 0], sun: [-.6, .62, .35], sc: [clamp(c.at[0], -14, 14) * (1 - nm), 0, 0], sr: mix(20, 27, nm), soft: .0035, dark: .16, shift: phone ? [0, mix(-.88, .1, S(.1, .8, p))] : [0, mix(-.9, .04, S(.1, .8, p))] };
  }
};

/* ---------------------------------------------------------------- 4 factory */
const factory = {
  gates: [-5, 2, 9],
  prep(kit, phone) {
    const good = ['nav.html', 'style.css', 'intro.html', 'reveal.js', 'data.js', 'receipts', 'projects', 'archive', 'contact', 'badges'], bad = [['sk-••••', 0], ['fake-lib', 1], ['"it works"', 2]];
    this.tex = kit.atlas(slot => {
      const lab = (s, k) => slot(320, 320, (g, w, h) => { g.strokeStyle = k; g.globalAlpha = .35; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48); g.globalAlpha = 1; text(g, s, w / 2, h / 2, 62, { a: 'center', w: 600, k, max: w - 72 }); });
      this.good = good.map(s => lab(s, '#245447')); this.bad = bad.map(b => lab(b[0], '#7a1f10'));
      this.tick = slot(256, 256, (g, w) => { g.strokeStyle = '#fffefa'; g.lineWidth = 34; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(62, 136); g.lineTo(110, 184); g.lineTo(196, 82); g.stroke(); });
      this.sign = ['Secrets', 'Packages', 'Proof'].map(s => slot(700, 180, (g, w, h) => text(g, s, w / 2, h / 2 + 4, 116, { a: 'center', w: 600, k: '#faf8f3' })));
      this.agent = slot(820, 620, (g, w, h) => { g.fillStyle = '#0f241e'; g.beginPath(); g.roundRect(0, 0, w, h, 40); g.fill(); text(g, 'AI agent', 60, 100, 84, { w: 600, k: '#8fe0bf' }); const r = rnd(9); for (let i = 0; i < 7; i++) { g.fillStyle = i % 3 === 1 ? '#e9a93c' : '#4f9079'; g.fillRect(60 + (i % 3) * 50, 200 + i * 54, 160 + r() * 380, 20); } });
      this.page = slot(2400, 1500, (g, w, h) => this.img.naturalWidth && g.drawImage(this.img, 0, 0, w, h));
    }, phone ? .62 : 1);
    const r = rnd(21); this.items = Array.from({ length: 46 }, (_, i) => { const b = { 2: 0, 8: 0, 13: 0, 4: 1, 9: 1, 6: 2, 11: 2, 15: 2 }[i] ?? (i > 17 && i % 4 === 0 ? i / 4 % 3 : -1); return { b, uv: b < 0 ? this.good[i % 10] : this.bad[b], sp: norm([r() - .3, r() - .5, r() + .2]), z: 3.1 + r() * .9, dx: (r() - .3) * 1.6, r: r() }; });
    const nx = phone ? 10 : 16, ny = phone ? 6 : 10; this.nx = nx; this.ny = ny; this.tiles = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const u = this.page, a = (v, n, i, j) => mix(u[i], u[j], v / n); this.tiles.push({ x, y, uv: [a(x, nx, 0, 2), a(ny - 1 - y, ny, 1, 3), a(x + 1, nx, 0, 2), a(ny - y, ny, 1, 3)], d: (y / ny) * .5 + r() * .22, r: r(), q: qE(r() * 6, r() * 6, r() * 6) }); }
  },
  keys: [[0, 6, 9, 32, -1, 1, 0, 34, 1.15], [1, -7.5, 3, 9.5, -10.6, .8, 0, 42, 1.25], [1.55, -9, 4, 10.5, -5.4, .7, .4, 46, 1.25], [2.05, -2, 3.4, 11.5, -4.4, .7, .6, 44, 1.25], [2.6, 2, 4, 11.5, 2.4, .7, .6, 44, 1.25], [3.1, 6.6, 3.8, 12, 7.4, .7, .6, 44, 1.25], [3.7, 8, 7.5, 15, 14, 2, 0, 44, 1.2], [4.2, 15, 3, 19, 21, 4, 0, 46, 1.2], [4.8, 23, 5, 18.5, 23, 4.6, -1, 36, 1.55], [5.5, 23, 4.8, 17.2, 23, 4.6, -1, 36, 1.55]],
  frame(kit, p, t, phone, o = {}) {
    const open = o.open || 0; const c = cam(this.keys, p, phone), run = 3 + p * 9.5 + t * .22, gap = 1.75, fy = -2.3;
    /* belt */
    kit.box(2, -.22, 0, Q0, 15, .16, 1, .1, C.deep); for (const z of [-1.06, 1.06]) kit.box(2, -.16, z, Q0, 15.1, .24, .07, .06, C.white);
    for (let i = 0; i < 44; i++) { const x = -13 + ((i * .7 + run) % 30.8); if (x < 16.9) kit.bar(x, -.055, 0, Q0, .03, .006, .95, C.green, .2); }
    for (let i = 0; i < 9; i++) for (const z of [-.8, .8]) kit.box(-12.4 + i * 3.6, (fy - .3) / 2, z, Q0, .09, (-fy - .3) / 2, .09, .05, C.tan);
    /* the agent's machine */
    kit.box(-13.4, .5, 0, Q0, 2.3, 2.7, 2.1, .3, C.white); kit.box(-13.4, .9, 2.12, Q0, 1.75, 1.3, .06, .06, C.night, .9, this.agent, 0); kit.box(-11.05, .5, 0, Q0, .12, .8, .85, .08, C.night); for (let i = 0; i < 3; i++) kit.box(-14.7 + i * .5, -1, 2.12, Q0, .13, .13, .08, .1, [C.mint, C.amber, C.green][i], .6);
    kit.box(-13.4, 3.4, 0, Q0, .5, .3, .5, .1, C.tan); kit.box(-13.4, 3.9 , 0, qAx(0, 1, 0, run), .32, .26, .32, .12, C.amber, .5);
    /* guards */
    this.gates.forEach((x, g) => {
      let alarm = 0; this.items.forEach((m, i) => { if (m.b === g) { const d = run - i * gap - 11 - x; if (d > -.3 && d < 1.5) alarm = Math.max(alarm, 1 - Math.abs(d - .4) / 1.1); } });
      const k = mix3(C.green, C.red, clamp(alarm * 1.6)); for (const z of [-1.5, 1.5]) kit.box(x, .55, z, Q0, .24, 1.75, .2, .1, C.white); for (const z of [-1.27, 1.27]) kit.box(x, .7, z, Q0, .07, .8, .035, .03, k, .9);
      kit.box(x, 2.6, 0, Q0, .42, .4, 1.9, .14, k, .1); kit.box(x, 3.5, 1.2, Q0, 1.75, .46, .1, .1, k, .12, this.sign[g], 0); kit.box(x, 3.0, 1.2, Q0, .08, .25, .06, .03, C.tan);
      kit.bar(x, .55, 0, Q0, .012, .6, 1.24, mix3(C.mint, C.red, clamp(alarm * 1.6)), 1, null, 0, .55); kit.spark(x, .6, 1.4, 1.8, k, .16 + alarm * .3);
      /* reject bin */
      const bx = x + .9; for (const [dx, dz, hx, hz] of [[0, 1.15, 1.5, .06], [0, -1.15, 1.5, .06], [1.5, 0, .06, 1.2], [-1.5, 0, .06, 1.2]]) kit.box(bx + dx, fy + .5, 3.7 + dz, Q0, hx, .5, hz, .04, C.tan);
      const ram = alarm; kit.box(x + .4, .5, -2.1 + ram * 1.0, Q0, .4, .4, .3, .08, C.red); kit.box(x + .4, .5, -2.9 + ram * .5, Q0, .14, .14, .8 , .06, C.tan);
    });
    /* blocks */
    this.items.forEach((m, i) => {
      const d = run - i * gap - 11; if (d < -11.8) return; let x = d, y = .56, z = 0, q = Q0, k = C.white, uv = m.uv, s = .54, seen = this.gates.filter(g => d > g + .1).length;
      if (m.b >= 0) { k = mix3(C.white, hex('#f0b9a8'), S(-1.2, -.1, d - this.gates[m.b])); const o = d - this.gates[m.b] - .1; if (o > 0) { const u = clamp(o / 2.2), h = .56 - (.56 - (fy + .6 + m.r * .5)) * u * u * 1.0 + Math.sin(u * Math.PI) * .5; x = this.gates[m.b] + .1 + u * (.8 + m.dx * .5); z = u * m.z * 1.02 + .3 * u; y = h; q = qAx(...m.sp, u * 4.4); k = mix3(k, C.red, .45 * u); if (o > 9) s *= 1 - S(9, 11, o); } }
      else { k = mix3(C.white, C.mist, seen / 3); const e = d - 16.2; if (e > 0) { const u = clamp(e / 3.4); x = 16.2 + u * 5; y = .56 + u * 3.4 + Math.sin(u * 3.14) * 1.6; q = qAx(...m.sp, u * 5); s *= 1 - u * u; s *= 1 - S(4.2, 4.6, p); if (u >= 1 || p > 4.6) return; } }
      if (d < -10.4) s *= S(-11.8, -10.4, d) * .3 + .7;
      kit.box(x, y - .54 + s, z, q, s, s, s, .09, k, 0, uv, 2); if (m.b < 0 && seen === 3 && d < 17) kit.box(x, 1.13, z, Q0, .3, .03, .3, .03, C.green, .1, this.tick, 1);
    });
    /* the page puts itself together */
    const cx = 23, cyy = 4.6, tw = 13.2 / this.nx, th = 8.25 / this.ny; for (const m of this.tiles) { const a = 3.55 + m.d, e = S(a, a + .5, p); if (e <= 0) continue; const tx = cx + (m.x - (this.nx - 1) / 2) * tw, ty = cyy - (m.y - (this.ny - 1) / 2) * th, u = 1 - e; const w = mix(.22, tw / 2, e), h = mix(.22, th / 2, e), gapx = 1 - .025 * (1 - S(4.7, 4.95, p)); if (open > 0) { const dx = tx - cx, dy = ty - cyy + .6, dd = Math.hypot(dx, dy) || .1, u = S(dd * .035, .5 + dd * .035, open), v = u * (5 + m.r * 5); if (u >= 1) continue; const z = 1 - u * .55; kit.box(tx + dx / dd * v, ty + dy / dd * v * .8, -1 + u * (3 - m.r * 16), qMix(Q0, m.q, u), w * mix(1, .5, u), h * mix(1, .5, u), mix(.07, .3, u), .02, mix3(C.paper, C.mist, u), .9 * (1 - u), m.uv, 0, S(.7, 1, u)); continue; }
      kit.box(mix(16.6, tx, e) + Math.sin(e * 3.14) * (m.r - .5) * 6, mix(.6, ty, e) + Math.sin(e * 3.14) * (2 + m.r * 3), -1 + Math.sin(e * 3.14) * (1 + m.r * 5), qMix(m.q, Q0, S(.2, 1, e)), w * gapx, h * gapx, mix(.22, .07, e), .015 * (1 - S(4.7, 4.95, p)), mix3(C.mist, C.paper, e), S(.9, 1, e) * .9, m.uv, 0); }
    if (p > 4.9 && !open) kit.box(cx, cyy, -.92, Q0, 6.6, 4.125, .02, 0, C.paper, .9, this.page, 0);
    const fr = S(4.5, 4.8, p); if (fr > 0 && open < .02) { kit.box(cx, cyy, -1.12, Q0, 6.72 * fr, 4.24 * fr, .06, .06, C.green); kit.box(cx, fy / 2 + .1, -1.4, Q0, .2, 2.4, .14, .06, C.tan); }
    kit.floor(fy, C.paper);
    return { ...c, fog: C.paper, near0: 30, far0: 58, sun: [.35, .8, .6], sc: [clamp(c.at[0], -8, 22), 0, 0], sr: 15, soft: .004, dark: .2, shift: phone ? [0, mix(-.35, .14, S(.2, .9, p))] : [mix(.2, 0, S(.3, .9, p)) + .2 * S(4.3, 4.8, p), mix(-.5, .06, S(.25, .9, p)) + .06 * S(4.3, 4.8, p)] };
  }
};

/* ---------------------------------------------------------------- 5 city */
const city = {
  list: { 2023: ['Java GUI projects'], 2024: ['LeetCode', 'Data analysis', 'Laundry system'], 2025: ['Delivery dates', 'Medical NLP', 'AI Empathy Test', 'Wallet credit score', 'Crash game', 'Birla prototype', 'Bite-sized learning', 'Digital CV', '*Birbal 2.0'], 2026: ['Data-Tool', 'StandupPulse', 'Resume Tailor', '*Hours Reconciliation', 'JobPilot', 'Build your own CC', '*VoxContextEngine', 'Freelance site', 'ClearSpend', '*DataPurge Studio', 'SMS Parser', 'Vaultic', '*Speech Flaw Lab', 'Git Zero to Hero', 'Trader behaviour', 'Lead research', '*AI Design Workflow', '*AI-OS'] },
  prep(kit, phone) {
    const r = rnd(17); this.b = []; const zs = { 2023: -4, 2024: -16, 2025: -33, 2026: -58 };
    this.tex = kit.atlas(slot => {
      this.day = []; this.lit = []; for (let v = 0; v < 5; v++) { const pat = Array.from({ length: 60 }, () => r()), wins = night => slot(400, 640, (g, w, h) => { const cols = [4, 5, 3, 6, 2][v], rows = [8, 10, 7, 9, 12][v], cw = w / cols, rh = h / rows; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = pat[(y * cols + x) % 60]; if (night && on < .34) continue; g.fillStyle = night ? (on > .8 ? '#fff1c9' : '#f6c562') : '#5d7f74'; g.globalAlpha = night ? 1 : .62; const m = v === 4 ? .08 : .24; g.fillRect(x * cw + cw * m, y * rh + rh * .24, cw * (1 - 2 * m), rh * .52); } }); this.day.push(wins(0)); this.lit.push(wins(1)); }
      const sign = (s, main) => { const px = 76, c = document.createElement('canvas').getContext('2d'); c.font = `600 ${px}px ${FONT}`; const w = Math.ceil(c.measureText(s).width + 70); return { w: w / 130, uv: slot(w, 130, (g, W, h) => text(g, s, W / 2, h / 2 + 3, px, { a: 'center', w: 600, k: main ? '#fffefa' : '#1d1a15' })) }; };
      this.years = Object.keys(zs).map(y => ({ z: zs[y] + 5.4, uv: slot(900, 330, (g, w, h) => text(g, y, w / 2, h / 2 + 10, 330, { a: 'center', w: 600, k: '#2e6b5a' })) }));
      for (const y in this.list) { let nL = 0, nR = 0; this.list[y].forEach((n, i) => { const main = n[0] === '*', side = i % 2 ? 1 : -1, row = side < 0 ? nL++ : nR++, h = main ? 6.4 + r() * 2.6 + (n === '*AI-OS' ? 1.5 : 0) : y === '2023' ? .8 : y === '2024' ? 1.3 + r() * .7 : y === '2025' ? 1.8 + r() * 1.7 : 2.4 + r() * 2; const w = main ? 1.45 : 1.15 + r() * .35; this.b.push({ y: +y, main, h, w, d: main ? 1.45 : 1.1 + r() * .3, x: side * (4.4 + (main ? 1.9 : 0) + r() * .4), z: zs[y] - row * 5 - (side > 0 ? 1.4 : 0), v: Math.floor(r() * 5), s: sign(main ? n.slice(1) : n, main), on: 3.3 + r() * .55, t: Math.floor(r() * 3), k: [C.white, hex('#f3ecdf'), hex('#e6dccb')][Math.floor(r() * 3)] }); }); }
    }, phone ? .62 : 1);
    this.trees = Array.from({ length: 120 }, (_, i) => { const s = i % 2 ? 1 : -1, near = r() < .5; return { x: s * (near ? 2.55 : 9.5 + r() * 9), z: 4 - (i / 120) * 108 + r(), h: near ? .62 + r() * .2 : .7 + r() * .9 }; });
    this.cars = Array.from({ length: 12 }, (_, i) => ({ z: -i * 8.5, s: i % 2 ? 1 : -1, k: [C.green, C.white, C.amber, C.tan, C.red][i % 5] }));
  },
  keys: [[0, 15, 15, 22, 0, 0, -14, 34, 1.1], [.6, 6, 6, 14, -1, 1, -6, 40, 1], [1, 1.2, 1.7, 5.4, -2.4, 1.1, -4, 46, 1.1], [1.6, -.6, 1.7, -4, 0, 1.8, -20, 54, 1], [2, .5, 1.6, -9.5, 0, 1.8, -24, 56, 1], [2.6, .5, 1.8, -22, 0, 2.2, -38, 58, 1], [3, -.5, 2, -29, 0, 2.8, -46, 58, 1], [3.6, .4, 2.2, -47, 0, 4, -64, 60, 1], [4.05, 0, 2.6, -54, .6, 5, -74, 60, 1], [4.5, 9, 16, -44, 0, 3, -74, 50, 1.1], [5, 19, 25, -35, 0, 1, -75, 40, 1.35], [6, 0, 19, -26, 0, 20, -80, 40, 1], [7, 0, 19, -24, 0, 20, -80, 40, 1]],
  frame(kit, p, t, phone, o = {}) {
    const c = cam(this.keys, p, phone), dawn = o.dawn || 0, nt = S(3.58, 3.96, p) * (1 - S(.08, .36, dawn)), gold = Math.max(S(2.9, 3.6, p) * (p < 4.2 ? 1 - nt : 0), Math.sin(clamp(dawn) * Math.PI) * .9), sky = mix3(mix3(C.paper, hex('#f7d3a6'), gold), hex('#12302a'), nt), day = mix(1, .3, nt), ez = c.eye[2], top = S(4.2, 4.8, p);
    kit.floor(0, sky); const road = mix3(mix3(hex('#ece4d5'), hex('#e6cf9f'), gold), hex('#0c211b'), nt);
    kit.bar(0, .012, -46, Q0, 1.9, .012, 62, road, 2); for (let i = 0; i < 40; i++) kit.bar(0, .03, 12 - i * 3, Q0, .05, .012, .7, mix3(C.white, C.amber, nt * .6), nt * .7);
    for (const s of [-1, 1]) kit.bar(s * 2.05, .04, -46, Q0, .14, .05, 62, mix3(C.white, hex('#28463d'), nt), .4);
    this.years.forEach(y => { kit.bar(0, .045, y.z, Q0, 1.75, .015, .75, road, nt * .8, y.uv, 1); });
    for (const b of this.b) {
      const dist = ez - b.z, g = Math.max(out(38, 20, dist + 0) * (p > .02 ? 1 : 1), top), gr = back(.3, 1, g); if (g > .02 && g < .98) for (let i = 0; i < 7; i++) { const u = S(i * .09, .4 + i * .09, g), v = 1 - u; if (u >= 1 || u <= 0) continue; const h7 = Math.sin(i * 7.3 + b.z), s7 = .42 * S(0, .2, u); kit.box(b.x + v * (h7 * 5 - Math.sign(b.x) * 3), b.h * i / 7 * u + v * (5 + i) + .4, b.z + v * (6 + h7 * 4), qE(v * 3, v * 4 + i, v * 2), s7, s7, s7, .07, b.main ? C.green : C.mist); } if (gr < .02) continue;
      const lit = S(b.on, b.on + .05, p) * (dawn > .3 + (b.on - 3.3) * .6 ? 0 : 1), H = b.h * gr, uv = lit > .5 ? this.lit[b.v] : this.day[b.v], em = lit > .5 ? -.95 : 0, k = b.main ? C.green : b.k, k2 = b.main ? hex('#3d8270') : mix3(b.k, C.white, .5);
      if (b.y === 2023) { kit.box(b.x, H * .5, b.z, Q0, 1.1, H * .5, .9, .04, C.white, em, uv, 3); for (const s of [-1, 1]) kit.box(b.x + s * .55, H + .32, b.z, qAx(0, 0, 1, -s * .52), .72, .05, 1.05, .03, C.green); }
      else if (b.t === 0 || b.main) { const h1 = H * (b.main ? .62 : .7); kit.box(b.x, h1 / 2, b.z, Q0, b.w, h1 / 2, b.d, .06, k, em, uv, 3); kit.box(b.x, h1 + (H - h1) / 2, b.z, Q0, b.w * .72, (H - h1) / 2, b.d * .72, .06, k2, em, uv, 3); if (b.main) { kit.box(b.x, H + .5, b.z, Q0, .05, .5, .05, .03, C.tan); kit.spark(b.x, H + 1.05, b.z, .7, C.mint, nt > .3 ? -.9 * nt : .01); if (nt > 0) kit.spark(b.x, H * .6, b.z + b.d, 5, C.mint, -.13 * nt); } }
      else if (b.t === 1) { kit.box(b.x, H / 2, b.z, Q0, b.w, H / 2, b.d, .06, k, em, uv, 3); kit.box(b.x, H + .05, b.z, Q0, b.w * 1.05, .07, b.d * 1.05, .04, C.tan); kit.box(b.x + .4, H + .3, b.z - .2, Q0, .28, .22, .28, .03, C.sand); }
      else { kit.box(b.x - .3, H / 2, b.z, Q0, b.w * .7, H / 2, b.d, .06, k, em, uv, 3); kit.box(b.x + .62, H * .36, b.z + .15, Q0, b.w * .5, H * .36, b.d * .9, .06, k2, em, uv, 3); }
      /* name boards */
      const sw = b.s.w * (b.main ? .43 : .29), sh = b.main ? .43 : .29, inn = b.x > 0 ? -1 : 1, up = mix(b.main ? H * .62 + .1 : H + .12, H + (b.main ? 1.2 : .3), b.main ? top : 1) + sh, qx = qE(0, Math.atan2(c.eye[0] - b.x, Math.max(3, c.eye[2] - b.z)) * .55, 0); if (gr > .6) { const zz = b.main ? mix(b.d + .12, b.d * .5, top) : b.y === 2023 ? 1.15 : b.d * .6; kit.box(b.main ? b.x + inn * .2 * (1 - top) : b.x, b.y === 2023 ? H + .95 : up, b.z + zz, qx, sw * Math.min(1, gr), sh, .05, .05, b.main ? C.deep : C.white, Math.max(nt * .75, 0), b.s.uv, 0); if (b.y !== 2023 && !b.main) kit.bar(b.x, up - sh, b.z + zz, Q0, .03, .14, .03, C.tan); }
    }
    for (const m of this.trees) { if (ez - m.z > 60 && p < 4.2) continue; const k = mix3(mix3(hex('#7fae97'), C.green, m.h % .3 * 2), C.deep, nt * .5); kit.bar(m.x, m.h * .35, m.z, Q0, .035, m.h * .35, .035, C.tan); kit.box(m.x, m.h * .95, m.z, qAx(0, 1, 0, m.z), m.h * .42, m.h * .5, m.h * .42, m.h * .4, k); }
    for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const z = 3 - i * 4.4 - (s > 0 ? 2.2 : 0); kit.bar(s * 2.25, .8, z, Q0, .025, .8, .025, mix3(C.tan, C.sand, nt)); kit.box(s * 2.05, 1.6, z, Q0, .2, .035, .05, .03, nt > .3 ? hex('#ffe9b8') : C.tan, nt); if (nt > .05 && z < ez + 4) { kit.spark(s * 1.95, 1.5, z, .75, hex('#ffd98a'), -.55 * nt); kit.spark(s * 1.7, .1, z, 1.2, hex('#ffd98a'), -.16 * nt); } }
    for (const m of this.cars) { const z = ((m.z + (t * .7 + p * 7) * -m.s + 400) % 104) - 96, x = m.s * .92; if (Math.abs(z - ez) < 2.2) continue; kit.box(x, .2, z, Q0, .3, .13, .62, .1, m.k); kit.box(x, .4, z + m.s * -.05, Q0, .25, .12, .34, .1, mix3(m.k, C.night, .6)); if (nt > .1) { kit.spark(x, .22, z - m.s * .7, .5, hex('#fff1c9'), -.8 * nt); kit.spark(x, .22, z + m.s * .66, .32, C.red, -.8 * nt); } }
    if (nt > 0) { const r = rnd(4); for (let i = 0; i < 90; i++) { const a = r() * 6.283, h = 14 + r() * 40; kit.spark(Math.cos(a) * 90, h, -70 + Math.sin(a) * 90, .22 + r() * .25, C.white, -.75 * nt); } }
    return { ...c, fog: sky, near0: mix(26, 70, top), far0: mix(62, 170, top), day, sunK: day * mix(1, .8, gold) * mix(1, .5, nt), sunC: mix3([.62, .59, .53], [.85, .56, .28], gold), sun: norm(mix3([.55, .75, .5], [.75, .32, .35], gold)), sc: [0, 0, c.eye[2] - mix(13, 40, top)], sr: mix(19, 34, top), soft: .003, dark: mix(.17, .3, nt), shift: phone ? [0, .08 - .27 * S(5.2, 5.9, p)] : [0, .04].map((v, i) => i ? v : v + .16 * top * (1 - S(5.2, 5.9, p))) };
  }
};

export { voice, library, storm, factory, city };
