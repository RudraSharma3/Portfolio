/* Plays the film: turns the scroll position into a moment (0 to 15.5), draws it, and shows its words.
   The page keeps its own native scrolling. Starts only after the page has loaded. */
import { Kit, S, clamp } from './engine.js?v=1';
import { film, factory } from './film.js?v=1';

const root = document.documentElement, $ = (id) => document.getElementById(id);
const pin = $('film-pin'), words = $('film-words'), bar = $('film-bar'), canvas = $('film-canvas'), box = $('film'), opening = $('top');
const LEN = film.LEN, STEP = 0.85; // STEP: screens of scrolling per moment (matches .film-space in style.css)
let kit, p = 0, t = 0, last = 0, idle = 0, sharp = false, ready = false, slow = 0, sh = 1, extra = 0, width = 0, job = 0;

const phone = () => innerWidth < 700;
const yOf = (g) => extra + g * sh * STEP;
const target = () => clamp((scrollY - extra) / (sh * STEP), 0, LEN);
const jump = (y) => scrollTo({ top: y, behavior: 'instant' });

function measure() {
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;height:100vh;height:100svh';
  document.body.append(d); sh = d.offsetHeight || innerHeight; d.remove();
  extra = Math.max(0, opening.offsetHeight - sh); // a tall opening on a small phone scrolls past first
}

/* words and chapter bar */
const caps = film.scenes.map(([h, d], i) => {
  const e = document.createElement('div'), a = document.createElement('h2'), b = document.createElement('p');
  a.textContent = h; b.textContent = d; e.append(a, b); if (i === film.scenes.length - 1) e.className = 'is-last'; words.append(e); return e;
});
const button = (label, go) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = go; bar.append(b); return b; };
const tabs = film.chapters.map(([name, g]) => button(name, () => { jump(yOf(g)); p = g - 0.35; wake(); }));
button('Skip', () => { jump(box.offsetTop + box.offsetHeight); }).className = 'skip-film';

function label(g, dark) {
  const n = g < 0.75 ? -1 : Math.min(caps.length - 1, Math.round(g) - 1);
  caps.forEach((c, i) => c.classList.toggle('is-on', i === n));
  pin.classList.toggle('is-dark', dark); bar.classList.toggle('is-on', g > 0.6);
  tabs.forEach((b, i) => {
    const a = i ? film.chapters[i][1] - 0.5 : 0.3, z = i < tabs.length - 1 ? film.chapters[i + 1][1] - 0.5 : LEN + 1;
    b.style.setProperty('--p', clamp((g - a) / (Math.min(z, LEN) - a))); b.setAttribute('aria-current', g >= a && g < z);
  });
}

function draw() {
  kit.begin(); const v = film.frame(kit, p, t); kit.draw(v);
  label(p, v.fog[0] * 0.3 + v.fog[1] * 0.6 + v.fog[2] * 0.1 < 0.55);
  pin.style.setProperty('--fog', v.fog.map((x) => Math.round(x * 255)).join(' '));
  pin.style.setProperty('--shade', S(0.5, 0.9, p) * (1 - S(14.2, 14.7, p) * (phone() ? 0.9 : 0.5)));
}

const wake = () => { idle = 0; sharp = false; };
function frame(now) {
  requestAnimationFrame(frame); if (!ready) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  let g = target(); if (g > LEN - 0.3) g = LEN;
  if (Math.abs(g - p) > 2.5) p = g - Math.sign(g - p) * 0.6; // big jumps don't race through every world
  if (Math.abs(g - p) > 0.0004) wake(); else { idle += dt; p = g; }
  p += (g - p) * (1 - Math.exp(-dt * 7));
  /* the idle drift eases to a stop, then one extra-sharp picture is drawn and the graphics chip rests */
  const go = 1 - S(3, 5, idle); if ((go <= 0 && sharp) || pin.getBoundingClientRect().bottom < 0) return;
  t += dt * go; const rest = go <= 0, d = devicePixelRatio || 1;
  slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 0.5); // 30 frames a second is fine: iPhone Low Power Mode caps there
  kit.size(rest ? Math.min(phone() ? 3 : 2, Math.max(d, 2)) : Math.min(Math.max(d, 1.5), slow > 40 ? 1.4 : 2)); sharp = rest; draw();
}

async function load() {
  const me = ++job; ready = false; width = innerWidth; measure();
  await film.prep(kit, phone(), () => new Promise((r) => setTimeout(r)));
  if (me === job) { p = target(); wake(); ready = true; draw(); pin.classList.add('is-ready'); }
}

/* anything wrong: show the still pictures, and keep the reader where they were */
function giveUp(e) {
  console.warn('Film off:', e && e.message); ready = false; const before = box.offsetHeight, below = scrollY > before - innerHeight;
  root.classList.remove('film-on'); if (below) jump(scrollY - before + box.offsetHeight);
}

/* links that would cross the film jump straight there instead of scrolling through all of it */
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'), to = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1));
  if (!to || !root.classList.contains('film-on')) return;
  const end = box.offsetTop + box.offsetHeight, y = to.getBoundingClientRect().top + scrollY;
  if (Math.min(y, scrollY) < end - innerHeight && Math.abs(y - scrollY) > innerHeight * 2) { root.style.scrollBehavior = 'auto'; setTimeout(() => { root.style.scrollBehavior = ''; }, 120); }
});

async function start() {
  try {
    kit = new Kit(canvas);
    const img = factory.img = new Image(); img.src = 'assets/film/page.jpg';
    await Promise.all([img.decode().catch(() => {}), Promise.race([Promise.all(['500', '600'].map((w) => document.fonts.load(w + ' 40px Inter'))).catch(() => {}), new Promise((r) => setTimeout(r, 2500))])]);
    await load();
  } catch (e) { giveUp(e); return; }
  requestAnimationFrame(frame);
  addEventListener('resize', () => { if (innerWidth !== width) load().catch(giveUp); else wake(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; });
  canvas.addEventListener('webglcontextrestored', () => { try { kit = new Kit(canvas); load().catch(giveUp); } catch (e) { giveUp(e); } });
  if (/[?&]film\b/.test(location.search)) window.filmAt = (g, time = 2) => { ready = false; jump(yOf(g)); p = g; t = time; kit.size(devicePixelRatio); draw(); }; // for tests
}

if (root.classList.contains('film-on')) {
  measure(); label(0, false);
  const soon = () => (window.requestIdleCallback || setTimeout)(start, { timeout: 1500 });
  document.readyState === 'complete' ? soon() : addEventListener('load', soon, { once: true });
}
