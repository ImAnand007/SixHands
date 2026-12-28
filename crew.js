// Six cursors draw PARTS (page.js) as the visitor scrolls. Everything on screen follows from one number:
// how far the page is scrolled. Nothing is stored between frames, so scrolling back undoes the work.
"use strict";
(() => {
const $ = id => document.getElementById(id), canvas = $("sheet"), c = canvas.getContext("2d"), stage = $("stage");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const part = (v, a, b) => clamp((v - a) / (b - a));
const ease = t => t * t * (3 - 2 * t);
const NAMES = ["Ira", "Dev", "Noor", "Kabir", "Meera", "Zoya"];
const VERB = { box: "Box", oval: "Circle", poly: "Shape", text: "Text", pen: "Pen", copy: "Copy" };
const SETS = { Bright: ["#ff6a4d", "#ffc23d", "#2fd0b8", "#7ea6ff", "#ff8fc4", "#b8e04a"], Pastel: ["#ffb3a3", "#ffe0a0", "#a6e6da", "#b9ccff", "#f7c2de", "#d8eca0"], Mono: Array(6).fill("#ffffff") };
const TIPS = { // the point of each cursor is at 0, 0
  Arrow: new Path2D("M0 0V21L5.4 16 9 24.4 12.8 22.8 9.3 14.6H16.4Z"),
  Dart: new Path2D("M0 0 7 21 11 12.4 20 9Z"),
  Round: new Path2D("M0 0C6 .6 16 4 19 7.4 21 10 12.6 10.6 11 12.4 9.4 14.4 9.4 22 6.4 20.4 3 18 .4 6 0 0Z"),
};
const look = { tip: "Arrow", colours: "Bright", names: "On" };
try { const old = JSON.parse(localStorage.getItem("six-hands")); for (const [k, set] of [["tip", TIPS], ["colours", SETS], ["names", { On: 1, Off: 1 }]]) if (old && Object.hasOwn(set, old[k])) look[k] = old[k]; } catch {}

/* ---- the plan: who does what, and when ---- */
const jobs = PARTS.flat(), named = Object.fromEntries(jobs.filter(j => j.name).map(j => [j.name, j]));
const font = j => `${j.narrow ? "condensed " : ""}${j.weight} ${j.size}px Archivo, Arial, sans-serif`;
let total = 1;
function plan() {
  for (const j of jobs) {
    if (j.kind === "copy") { j.of = named[j.of] || j.of; Object.assign(j, { w: j.of.w, h: j.of.h, fill: j.of.fill, r: j.of.r }); }
    if (j.kind === "text") { // where the caret stands after every letter
      c.font = font(j);
      j.rows = j.words.split("\n"); j.step = j.size * (j.lead || 1.2); j.stops = [];
      j.rows.forEach((row, n) => { for (let i = 0; i <= row.length; i++) j.stops.push([c.measureText(row.slice(0, i)).width, n, i]); });
      j.w = Math.max(...j.stops.map(s => s[0])); j.h = j.rows.length * j.step;
    }
    if (j.kind === "pen") {
      j.far0 = [0]; j.points.forEach((p, i) => { if (i) j.far0.push(j.far0[i - 1] + Math.hypot(p[0] - j.points[i - 1][0], p[1] - j.points[i - 1][1])); });
      j.len = j.far0.at(-1); const xs = j.points.map(p => p[0]), ys = j.points.map(p => p[1]);
      j.x = Math.min(...xs) - j.width; j.y = Math.min(...ys) - j.width; j.w = Math.max(...xs) - j.x + j.width; j.h = Math.max(...ys) - j.y + j.width;
    }
    j.time = j.far ? .7 : j.kind === "text" ? .3 + Math.min(2.4, j.stops.length * .04) : j.kind === "pen" ? .25 + Math.min(1.4, j.len / 620) : j.kind === "copy" ? 1 : .45 + Math.min(1.2, (j.w + j.h) / 1300);
  }
  const free = NAMES.map(() => null), areas = [];
  let open = 0;
  for (const list of PARTS) {
    let shut = 0;
    for (const j of list) {
      let start = open; const last = free[j.who], p = spot(j, 0);
      if (last) { const q = spot(last, 1); start = Math.max(start, last.end + .2 + Math.min(1.4, Math.hypot(p[0] - q[0], p[1] - q[1]) / 800)); }
      for (const a of areas) if (a === j.of || (p[0] >= a.x && p[1] >= a.y && p[0] < a.x + a.w && p[1] < a.y + a.h)) start = Math.max(start, a.end);
      j.start = start; j.end = start + j.time; free[j.who] = j; shut = Math.max(shut, j.end);
      if (j.kind === "box" || j.kind === "copy") areas.push(j);
    }
    open = shut - .6; total = shut;
  }
  // The camera follows the middle of the work. Smoothing it forwards and then backwards keeps it from lagging.
  for (let i = 0, x = 600, y = 300; i <= SHOTS; i++) {
    const t = total * i / SHOTS; let sx = 0, sy = 0, n = 0;
    for (const j of jobs) if (!j.far && t >= j.start && t <= j.end) { const p = spot(j, (t - j.start) / j.time); sx += p[0]; sy += p[1]; n++; }
    if (n) { x = sx / n; y = sy / n; }
    camX[i] = x; camY[i] = y;
  }
  for (const a of [camX, camY]) for (let k = 0; k < 2; k++) { for (let i = 1; i <= SHOTS; i++) a[i] = lerp(a[i - 1], a[i], .11); for (let i = SHOTS; i--;) a[i] = lerp(a[i + 1], a[i], .11); }
}
const SHOTS = 400, camX = new Float32Array(SHOTS + 1), camY = new Float32Array(SHOTS + 1);
const crew = NAMES.map((name, i) => ({ name, i, list: jobs.filter(j => j.who === i), wide: {} }));

// Where the cursor is when a job is u done (0 to 1).
function spot(j, u) {
  if (j.kind === "text") { const f = u * (j.stops.length - 1), s = j.stops[Math.floor(f)], n = j.stops[Math.ceil(f)], t = f % 1; return [j.x + lerp(s[0], n[0], t) + 4, j.y + lerp(s[1], n[1], t) * j.step + j.size * .9]; }
  if (j.kind === "pen") { const p = along(j, ease(u) * j.len); return [p[0], p[1]]; }
  const e = ease(u);
  return j.kind === "copy" ? [lerp(j.of.x, j.x, e) + j.w * .5, lerp(j.of.y, j.y, e) + j.h * .5] : [j.x + j.w * e, j.y + j.h * e];
}
function along(j, d) {
  let i = 1; while (i < j.far0.length - 1 && j.far0[i] < d) i++;
  const a = j.points[i - 1], b = j.points[i], t = clamp((d - j.far0[i - 1]) / (j.far0[i] - j.far0[i - 1] || 1));
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), i];
}

/* ---- the view ---- */
const V = {}, BAR = 60;
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  const small = w < 700, room = h - BAR;
  Object.assign(V, { w, h, d, small, mx: w / 2, my: BAR + room / 2, near: small ? Math.max(.5, w / 780) : clamp(w / 1290, .6, 1.3), whole: Math.min((w - 30) / PAGE.w, (room - 40) / PAGE.h), first: Math.min((w - (small ? 0 : 60)) / PAGE.w, (room - 130) / 740), travel: stage.offsetHeight - h });
  for (const k of crew) k.wide = {};
  const tile = document.createElement("canvas"), q = tile.getContext("2d"); tile.width = tile.height = Math.round(48 * d);
  q.fillStyle = "#1b2150"; q.fillRect(0, 0, tile.width, tile.width); q.fillStyle = "#ffffff12"; q.fillRect(0, 0, tile.width, d); q.fillRect(0, d, d, tile.width);
  V.table = c.createPattern(tile, "repeat");
}
const glide = (a, b, t) => { // between two camera views, without the picture sliding sideways
  if (t <= 0) return a; if (t >= 1) return b;
  const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)), k = Math.abs(a.s - b.s) < 1e-4 ? t : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s);
  return { s, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
};
const FROM = .1, TILL = .84; // the part of the scroll in which the page is built
function camera(p) {
  const f = part(p, FROM, TILL) * SHOTS, i = Math.min(SHOTS - 1, Math.floor(f)), s = V.near, hw = V.mx / s, hh = (V.h - BAR) / 2 / s;
  const hold = (v, half, all) => half * 2 >= all + 80 ? all / 2 : clamp(v, half - 40, all - half + 40);
  const work = { s, x: hold(lerp(camX[i], camX[i + 1], f - i), hw, PAGE.w), y: hold(lerp(camY[i], camY[i + 1], f - i), hh, PAGE.h) };
  const back = glide(work, { s: V.whole, x: 600, y: PAGE.h / 2 }, ease(part(p, TILL, .885)));
  return glide(back, { s: V.first, x: 600, y: Math.max(370, ((V.h - BAR) / 2 - 24) / V.first) }, ease(part(p, .905, .95)));
}

/* ---- drawing ---- */
const mixed = new Map(); // colours between dark and lit, kept so they are only worked out once
function shade(a, b, t) {
  if (!b || t <= 0) return a; if (t >= 1) return b;
  const n = Math.round(t * 24), key = a + b + n; let out = mixed.get(key);
  if (!out) { const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = v(a), y = v(b); out = `rgb(${x.map((q, i) => Math.round(lerp(q, y[i], n / 24)))})`; mixed.set(key, out); }
  return out;
}
function paint(j, u, lit, press) {
  if (j.kind === "text") {
    const s = j.stops[Math.round(u * (j.stops.length - 1))];
    c.font = font(j); c.fillStyle = j.fill;
    for (let n = 0; n <= s[1]; n++) c.fillText(n < s[1] ? j.rows[n] : j.rows[n].slice(0, s[2]), j.x, j.y + n * j.step + j.size * .82);
    return;
  }
  if (j.kind === "pen") {
    const p = u < 1 ? along(j, ease(u) * j.len) : null, n = p ? p[2] : j.points.length;
    c.strokeStyle = j.line; c.lineWidth = j.width; c.beginPath(); c.moveTo(...j.points[0]);
    for (let i = 1; i < n; i++) c.lineTo(...j.points[i]);
    if (p) c.lineTo(p[0], p[1]);
    c.stroke(); return;
  }
  const e = ease(u); let { x, y, w, h } = j;
  c.fillStyle = shade(j.fill, j.lit, lit); c.beginPath();
  if (j.kind === "copy") { x = lerp(j.of.x, x, e); y = lerp(j.of.y, y, e); } else if (j.kind !== "poly") { w *= e; h *= e; }
  if (j.press && press) { x += press * 4; y += press * 3; w -= press * 8; h -= press * 6; }
  if (j.kind === "oval") c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
  else if (j.kind === "poly") { j.points.forEach((q, i) => c[i ? "lineTo" : "moveTo"](j.x + (q[0] - j.x) * e, j.y + (q[1] - j.y) * e)); c.closePath(); }
  else if (j.base) c.roundRect(x, y, w, h, [0, 0, j.base * e, j.base * e]);
  else if (j.r) c.roundRect(x, y, w, h, Math.min(j.r, w / 2, h / 2)); else c.rect(x, y, w, h);
  c.fill();
}
function light(lit) {
  c.save(); c.beginPath(); c.roundRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h, 26); c.clip();
  c.globalAlpha = lit * .85; const g = c.createRadialGradient(LAMP.x, LAMP.y, 0, LAMP.x, LAMP.y + 40, 330);
  g.addColorStop(0, "#fff6c9"); g.addColorStop(.3, "#ffe08a99"); g.addColorStop(1, "#ffd05000"); c.fillStyle = g;
  c.beginPath(); c.moveTo(798, LAMP.y); c.lineTo(962, LAMP.y); c.lineTo(1160, 700); c.lineTo(600, 700); c.fill(); c.restore();
}
function cursor(x, y, scale, colour, name, side) {
  c.setTransform(V.d * scale, 0, 0, V.d * scale, x * V.d, y * V.d);
  c.translate(2, 3); c.fillStyle = "#0b0d2a55"; c.fill(TIPS[look.tip]); c.translate(-2, -3);
  c.strokeStyle = "#0f1235"; c.lineWidth = 3; c.stroke(TIPS[look.tip]); c.fillStyle = colour; c.fill(TIPS[look.tip]);
  if (!name) return;
  const k = crew[side.i] || side, size = 14;
  c.font = `680 ${size}px Archivo, Arial, sans-serif`;
  const w = (k.wide[name] ??= c.measureText(name).width) + 18, over = Math.max(0, x + (17 + w) * scale + 6 - V.w) / scale;
  c.beginPath(); c.roundRect(17 - over, 22, w, 25, 8); c.strokeStyle = "#0f1235"; c.lineWidth = 2; c.stroke(); c.fill(); c.fillStyle = "#12143a"; c.fillText(name, 26 - over, 39.5);
}
const rest = i => {
  if (V.small) return [V.w * (.2 + .29 * (i % 3)) - 22, V.h * (i < 3 ? .6 : .76) + (i % 3 === 1 ? 14 : 0)]; // two rows on a phone
  const gap = Math.min(170, (V.w - 40) / 6), k = i - 2.5; return [V.mx + k * gap - gap * .22, V.h * (V.small ? .74 : .76) - k * k * (V.small ? 5 : 9) + 30]; };
const shelf = i => [V.mx + (i - 2.5) * Math.min(96, (V.w - 24) / 6) - 16, V.h - 58];
function hop(a, b, t, bend) { const e = ease(t), l = Math.sin(e * Math.PI) * bend; return [lerp(a[0], b[0], e) - (b[1] - a[1]) * l, lerp(a[1], b[1], e) + (b[0] - a[0]) * l]; }

let shownDrawn = -1;
const drawnNow = { jobs: 0 };
function draw(p) {
  const T = (p - FROM) / (TILL - FROM) * total, cam = camera(p), d = V.d, s = cam.s;
  const X = x => V.mx + (x - cam.x) * s, Y = y => V.my + (y - cam.y) * s;
  const lit = ease(part(p, .972, .99)), press = Math.sin(part(p, .962, .974) * Math.PI);
  const g = 48, ox = (V.mx - cam.x * V.near) % g, oy = (V.my - cam.y * V.near) % g; // the drawing table
  c.setTransform(1, 0, 0, 1, ox * d, oy * d); c.fillStyle = V.table; c.fillRect(-g * d, -g * d, (V.w + 2 * g) * d, (V.h + 2 * g) * d);

  // The page. Jobs that have not started, or are outside the screen, cost nothing.
  c.setTransform(d * s, 0, 0, d * s, X(0) * d, Y(0) * d); c.lineCap = c.lineJoin = "round";
  const l = cam.x - V.mx / s, r = cam.x + V.mx / s, t = cam.y - V.my / s, b = cam.y + (V.h - V.my) / s;
  let done = 0; drawnNow.jobs = 0;
  for (const j of jobs) {
    if (T <= j.start) continue;
    const u = T >= j.end ? 1 : (T - j.start) / j.time; done += u;
    if (u === 1 && (j.x > r || j.x + j.w < l || j.y > b || j.y + j.h < t)) continue;
    paint(j, u, lit, press); drawnNow.jobs++;
    if (lit && j.kind === "pen" && j.who === 5 && j.y > 260 && j.y < 300) light(lit); // after the room, before the headline text
  }
  const now = Math.floor(done / jobs.length * 100 + 1e-6);
  if (now !== shownDrawn) $("built").textContent = (shownDrawn = now) + "% built";

  const colours = SETS[look.colours], names = look.names === "On";
  c.lineCap = c.lineJoin = "round";
  for (const k of crew) {
    const first = k.list[0], lift = .03 + k.i * .008, land = FROM + first.start / total * (TILL - FROM), leave = .86 + k.i * .005;
    let i = 0; while (i < k.list.length - 1 && T >= k.list[i + 1].start) i++;
    const j = k.list[i], busy = T >= j.start && T < j.end ? j : null; let at, scale = 1;
    if (T <= j.end) at = spot(j, part(T, j.start, j.end));
    else { const n = k.list[i + 1]; at = spot(j, 1); if (n) { const q = spot(n, 0), go = Math.min(n.start - j.end, .4 + Math.hypot(q[0] - at[0], q[1] - at[1]) / 700); at = hop(at, q, part(T, n.start - go, n.start), i % 2 ? .12 : -.12); } }
    at = [X(at[0]), Y(at[1])];
    const large = V.small ? 1.35 : 2.3;
    if (p < Math.max(land, lift + .06)) { const e = part(p, lift, Math.max(land, lift + .06)); at = hop(rest(k.i), at, e, k.i % 2 ? .2 : -.2); scale = lerp(large, 1, ease(e)); }
    if (p > leave) at = hop(at, shelf(k.i), part(p, leave, leave + .035), k.i % 2 ? .2 : -.2);
    c.setTransform(d, 0, 0, d, 0, 0);
    if (busy) {
      const u = part(T, j.start, j.end), e = ease(u); c.strokeStyle = c.fillStyle = colours[k.i];
      if (busy.kind === "text") { const q = j.stops[Math.round(u * (j.stops.length - 1))]; c.fillStyle = j.fill; c.fillRect(X(j.x + q[0]) + 1, Y(j.y + q[1] * j.step), Math.max(1.5, 3 * s), j.size * s); }
      else if (busy.kind !== "pen") {
        const move = j.kind === "copy", x = X(move ? lerp(j.of.x, j.x, e) : j.x), y = Y(move ? lerp(j.of.y, j.y, e) : j.y), w = j.w * s * (move ? 1 : e), h = j.h * s * (move ? 1 : e);
        c.lineWidth = 2; c.strokeRect(x, y, w, h); for (const [a, q] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) c.fillRect(a - 4, q - 4, 8, 8);
      }
    }
    cursor(at[0], at[1], scale, colours[k.i], names && !(V.small && p > leave) ? busy ? `${k.name}: ${VERB[busy.kind]}` : k.name : "", k);
  }
  if (p > .925) { // the visitor's own cursor presses the button
    const to = [X(SWITCH.x + SWITCH.w * .72), Y(SWITCH.y + SWITCH.h * .6)], at = hop([V.w + 40, V.h * .8], to, part(p, .925, .96), .12);
    cursor(at[0], at[1], (V.small ? 1.2 : 1.7) * (1 - press * .14), "#ffffff", "You", you);
  }
}
const you = { i: 9, wide: {} };

/* ---- running: frames are only asked for while something is moving ---- */
let pos = 0, before = 0, frame = 0, playing = 0, remainder = 0;
const intro = $("intro");
const goal = () => clamp(scrollY / V.travel);
function tick(now) {
  frame = 0; const dt = clamp((now - before) / 1000, 0, .05); before = now;
  if (playing) {
    // Browsers can round scroll positions. Carry the fraction so even subpixel steps add up.
    const target = Math.min(V.travel, scrollY + remainder + V.travel * dt / 45);
    scrollTo(0, target);
    remainder = target - scrollY;
    if (target >= V.travel || scrollY >= V.travel) stop();
  }
  const to = goal(); pos = calm.matches ? to : lerp(pos, to, 1 - Math.exp(-dt * 9));
  if (Math.abs(to - pos) < 1e-5) pos = to;
  const gone = ease(part(pos, .015, .055)); intro.style.opacity = 1 - gone; intro.style.transform = `translateY(${-50 * gone}px)`; intro.style.visibility = gone < 1 ? "" : "hidden";
  draw(pos); api.frames++;
  if (pos !== to || playing) wake();
}
function wake() { if (!frame) { if (performance.now() - before > 100) before = performance.now() - 16; frame = requestAnimationFrame(tick); } }
function stop() { playing = 0; $("play").textContent = "Play"; }
$("play").onclick = () => {
  if (playing) return stop();
  if (scrollY >= V.travel - 4) { scrollTo(0, 0); pos = 0; }
  before = performance.now(); remainder = 0;
  playing = 1; $("play").textContent = "Pause"; wake();
};
for (const type of ["wheel", "touchstart", "keydown"]) addEventListener(type, e => { if (playing && !e.target.closest?.("#play")) stop(); }, { passive: true });
$("again").onclick = () => scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
addEventListener("scroll", wake, { passive: true });
const api = window.sixHands = { frames: 0, drawn: drawnNow, jobs: jobs.length };

/* ---- the Look box ---- */
const box = $("looks"), open = $("look");
for (const [key, title, set] of [["tip", "Cursor", TIPS], ["colours", "Colours", SETS], ["names", "Names", { On: 1, Off: 1 }]]) {
  const f = document.createElement("fieldset"), l = document.createElement("legend"), row = document.createElement("div"); l.textContent = title; f.append(l, row);
  for (const name of Object.keys(set)) { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.setAttribute("aria-pressed", look[key] === name); b.onclick = () => { look[key] = name; for (const o of row.children) o.setAttribute("aria-pressed", o === b); try { localStorage.setItem("six-hands", JSON.stringify(look)); } catch {} wake(); }; row.append(b); }
  box.append(f);
}
const toggle = on => { box.hidden = !on; open.setAttribute("aria-expanded", on); };
open.onclick = () => toggle(box.hidden);
addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) { toggle(false); open.focus(); } });
addEventListener("pointerdown", e => { if (!box.hidden && !e.target.closest("#looks,#look")) toggle(false); });

$("jobs").textContent = jobs.length;
const start = () => { size(); plan(); pos = goal(); wake(); };
start();
new ResizeObserver(() => { size(); wake(); }).observe(canvas);
Promise.all(["450 20px Archivo", "condensed 820 90px Archivo"].map(f => document.fonts.load(f))).then(start);
})();
