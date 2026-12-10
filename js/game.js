// Heelarious — oyun çekirdeği (v2: kayan çekiç, ince topuk dilimleri)
(() => {
'use strict';
const $ = (id) => document.getElementById(id);
const cvs = $('game');
const g = cvs.getContext('2d');

// ---------- yardımcılar ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const FONT = '"Baloo 2", ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
function seeded(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

function rr(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function paint(fill, lw) {
  g.fillStyle = fill; g.fill();
  const w = lw === undefined ? T.sw : lw;
  if (w > 0) { g.lineWidth = w; g.strokeStyle = T.line; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function text(t, x, y, size, fill, align = 'center', stroke = null, sw = 0) {
  g.font = `800 ${size}px ${FONT}`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (stroke && sw > 0) { g.lineWidth = sw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(t, x, y); }
  g.fillStyle = fill; g.fillText(t, x, y);
}

// ---------- kayıt ve stil ----------
const save = Object.assign({ best: 0, style: 0 }, JSON.parse(store.get('heel_save2') || '{}'));
const persist = () => store.set('heel_save2', JSON.stringify(save));
const qStyle = parseInt(new URLSearchParams(location.search).get('stil'), 10);
if (qStyle >= 1 && qStyle <= THEMES.length) save.style = qStyle - 1;
let T = THEMES[save.style] || THEMES[0];
function applyTheme() {
  T = THEMES[save.style] || THEMES[0];
  const r = document.documentElement.style;
  for (const [k, v] of Object.entries(T.ui)) r.setProperty('--' + k, v);
  document.body.dataset.theme = T.id;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = T.ui.bg;
  $('styleBtn').textContent = 'Stil: ' + T.name;
}

// ---------- ekran ölçeği ----------
const W = 360;
let LH = 640, scale = 1, dpr = 1, offX = 0, G = 470;
let SH = null, HX = 250, TOPW = 60, BOTW = 40, TIP = 9, HH = 165; // aktif ayakkabı ve ölçüleri
const K = 0.8; // dünya ölçeği (ayakkabı ekrana sığsın)

function resize() {
  const w = innerWidth, h = innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  scale = w / W; LH = h / scale;
  if (LH < 600) { LH = 600; scale = h / LH; }
  offX = (w - W * scale) / 2;
  cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
  G = Math.round(Math.min(LH * 0.72, LH - 140));
  $('rotate').classList.toggle('hidden', !(w > h && h < 500));
}
addEventListener('resize', resize);

// ---------- ayakkabı geometrisi ----------
// Burun yerde sabit kalır, ayakkabının eni hiç değişmez. Topuk kısaldıkça ön tabandan (pivot) topuğa doğru
// ayakkabı dikey olarak aşağı esner; topuk ve bilek yığınla birlikte iner, baldır dik kalır.
function setShoe(def) {
  SH = def; HH = def.HH; TIP = def.TIP; TOPW = def.wTop; BOTW = def.wBot;
  // topuğun sol kenarı sabit bir yerde; çekiç solunda durur
  HX = def.kind === 'flat' ? 116 + def.w / 2 : 128 + Math.max(TOPW, BOTW) / 2;
}
// tasarım koordinatından ekrana (yazılar ve balon için)
function toScreen(x, y) { return { x, y }; }
function tracePath(cmds, F) {
  g.beginPath();
  for (const [c, ...v] of cmds) {
    const pts = []; for (let i = 0; i < v.length; i += 2) pts.push(F(v[i], v[i + 1]));
    if (c === 'M') g.moveTo(pts[0].x, pts[0].y);
    else if (c === 'L') g.lineTo(pts[0].x, pts[0].y);
    else if (c === 'C') g.bezierCurveTo(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);
    else if (c === 'Z') g.closePath();
  }
}

// ---------- oyun durumu ----------
let S = null, paused = false, lastNow = performance.now();
const parts = [], pops = [];

function startRun() {
  parts.length = 0; pops.length = 0;
  S = {
    seed: seeded(Date.now() % 100000), cust: 0, served: 0, falls: 0, perfect: 0,
    timeLeft: RUN_TIME, score: 0, combo: 0, maxCombo: 0, clean: 0, lastTick: 99, cry: 0,
    gameTime: 0, hitstop: 0, shake: 0, over: false, shown: false,
  };
  newCustomer();
  paused = false;
  hideAll(); $('pauseBtn').classList.remove('hidden');
}
function newCustomer() {
  const n = S.cust++;
  const L = customerCfg(n, S.seed);
  const r = seeded(n * 7 + 3 + Math.floor(S.seed() * 1000));
  const ws = Array.from({ length: L.slices }, () => 1 + (r() * 2 - 1) * L.vary);
  const sum = ws.reduce((a, b) => a + b, 0);
  setShoe(SHOES[L.shoe]);
  const avail = HH - TIP;
  const pal = SH.colors === 'theme' ? T.shoes[L.color % T.shoes.length] : SH.colors.length === 2 && typeof SH.colors[0] === 'string' ? SH.colors : SH.colors[L.color % SH.colors.length];
  const [c1, c2] = pal;
  let y = TIP;
  const slices = ws.map((w) => {
    const h = (w / sum) * avail;
    const t0 = (y + h - TIP) / avail, t1 = (y - TIP) / avail;
    const wd = lerp(BOTW, TOPW, (t0 + t1) / 2);
    const s = { h, y, rest: y, vy: 0, xo: 0, xoT: 0, r: 0, rT: 0, alive: true, wTop: wd, wBot: wd, col: c1, shade: c2, grain: r() };
    y += h; return s;
  });
  const names = SH.leg === 'trousers' ? MEN_NAMES : CUSTOMER_NAMES;
  Object.assign(S, {
    L, slices, shoe: c1, sole: c2, name: names[n % names.length],
    phase: 'enter', phaseT: 0, tremble: 0, edges: 0, footHits: 0,
    phi: 0, range: HH + 48 - 3, swayY: 0, swayV: 0, strike: null, bubble: null,
  });
}

function alive() { return S.slices.filter((s) => s.alive); }
function stackTopRest() { let t = TIP; for (const s of S.slices) if (s.alive) t = Math.max(t, s.rest + s.h); return t; }
function stackTopNow() { let t = TIP; for (const s of S.slices) if (s.alive) t = Math.max(t, s.y + s.h); return t; }
function relayout() { let y = TIP; for (const s of S.slices) if (s.alive) { s.rest = y; y += s.h; } }

// çekiç konumu: zemine göre yükseklik
const HB = 3, COOLDOWN = 0.42, WIND = 0.07, IMPACT = 0.11; // vuruştan sonra çekiç geri çekilirken dokunuş kabul edilmez
function hammerAt(phi) {
  const f = ((phi % 1) + 1) % 1;
  const k = S.L.ease === 'sine' ? 0.5 - 0.5 * Math.cos(f * Math.PI * 2) : (f < 0.5 ? f * 2 : 2 - f * 2);
  return HB + k * S.range;
}
const phiRate = () => S.L.speed / (2 * S.range);

// ---------- vuruş ----------
function strike(tEv) {
  const phi = S.phi + (tEv - S.gameTime) * phiRate();
  const hY = hammerAt(phi);
  const yAt = hY - S.swayY;
  let res, hitSlice = null;
  if (yAt < TIP) res = 'tip';
  else {
    for (const s of S.slices) if (s.alive && yAt >= s.y && yAt < s.y + s.h) { hitSlice = s; break; }
    if (hitSlice) {
      const rel = (yAt - hitSlice.y) / hitSlice.h;
      res = Math.min(rel, 1 - rel) >= 0.22 ? 'clean' : 'edge';
    } else res = yAt >= stackTopNow() ? 'foot' : 'tip';
  }
  S.phase = 'strike'; S.phaseT = 0;
  S.strike = { res, hY };
  // vuruşun etkisi çekiç topuğa çarptığı anda (IMPACT) uygulanır
  S.strike.fire = () => {
    const hx = HX - Math.max(TOPW, BOTW) / 2, hy = G - hY;

    // kural: aynı anda en fazla bir yamuk dilim olabilir.
    // yamuk varken başka bir dilime vurmak ya da yamuğa yine kenardan vurmak düşürür;
    // yamuk dilimin ortasına vurmak onu çıkarır ve topuk düzelir.
    const crooked = S.slices.find((sl) => sl.alive && sl.crooked);
    if (crooked && hitSlice && (hitSlice !== crooked || res === 'edge')) {
      S.combo = 0; S.shake = 0.3; haptic([60, 40, 160]); Sfx.fx('half');
      sparks(hx, hy, 6); knock(hitSlice);
      fall(hx, hy); return;
    }
    if (res === 'clean') {
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); S.clean++;
      const m = Math.min(4, S.combo);
      S.score += 100 * m;
      S.hitstop = 0.06; haptic(15); Sfx.fx('perfect', S.combo);
      burst(hx, hy, m > 1 ? `TAK! x${m}` : 'TAK!');
      knock(hitSlice);
      if (crooked) { // yamuk dilim çıktı: topuk düzelir
        for (const sl of S.slices) { sl.xoT = 0; sl.rT = 0; }
        S.bubble = { t: 0, line: 'Oh be!' };
      }
    } else if (res === 'edge') {
      S.combo = 0; S.edges++; S.score += 20; S.swayV += 90;
      haptic(30); Sfx.fx('half');
      sparks(hx, hy, 6);
      // kenardan vuruş: dilim çıkmaz, yamulur (üstündekiler düz kalır), bacak titrer
      hitSlice.crooked = true;
      const slide = rnd(7, 10) * (Math.random() < 0.75 ? 1 : -1);
      hitSlice.xoT = slide; hitSlice.rT = slide * 0.014; // sadece vurulan dilim yamulur
      S.tremble = 1.2;
      S.bubble = { t: 0, line: 'Dikkat!' };
    } else if (res === 'foot') {
      S.combo = 0; S.footHits++; S.shake = 0.3;
      haptic([60, 40, 160]); Sfx.fx('bonk');
      stars(hx, hy);
      fall(hx, hy);
    } else {
      S.combo = 0;
      Sfx.fx('miss'); haptic(20); dust(hx, G - 2);
      pop('boşa', T.hudMute, 20, G - 40);
    }
  };
}

function knock(s) {
  s.alive = false;
  parts.push({ kind: 'slice', x: HX, y: G - (s.y + s.h / 2 + S.swayY), w: s.wTop, h: s.h, rot: 0, shade: s.shade, grain: s.grain,
    vr: rnd(7, 12), vx: rnd(340, 480), vy: rnd(-420, -260), life: 1.4, col: s.col });
  relayout();
}

// ---------- efektler ----------
function sparks(x, y, n) {
  for (let i = 0; i < n; i++) { const a = rnd(Math.PI * 0.6, Math.PI * 1.4), v = rnd(160, 420); parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.2, 0.4) }); }
}
function stars(x, y) { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; parts.push({ kind: 'star', x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140 - 60, life: 0.7, rot: 0, vr: 8 }); } }
function dust(x, y) { for (let i = 0; i < 8; i++) parts.push({ kind: 'dust', x: x + rnd(-10, 10), y, vx: rnd(-100, 100), vy: rnd(-100, -20), life: 0.5, r: rnd(4, 8) }); }
function hearts(n) { for (let i = 0; i < n; i++) parts.push({ kind: 'heart', x: rnd(120, 260), y: G - rnd(180, 240), vx: rnd(-30, 30), vy: rnd(-140, -80), life: rnd(1, 1.4), s: rnd(0.8, 1.2) }); }
function burst(x, y, label) {
  if (T.hit === 'puff') for (let i = 0; i < 7; i++) parts.push({ kind: 'puff', x: x - 10, y, vx: rnd(-60, 60), vy: rnd(-90, 20), life: 0.45, r: rnd(6, 13) });
  else sparks(x, y, 10);
  pop(label, T.accent, T.hit === 'burst' ? 16 : 24, y - 34, T.hit === 'burst', x + 50);
}
function pop(t, color, size, y, star = false, x = null) { pops.push({ t, color, size, x: x === null ? W / 2 : x, world: x !== null, y, age: 0, life: 0.8, star }); }

// ---------- güncelleme ----------
function update(dt) {
  if (!S) return;
  let wdt = dt;
  if (S.hitstop > 0) { S.hitstop -= dt; wdt = 0; }
  S.gameTime += dt; S.phaseT += dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
  if (S.tremble > 0) S.tremble = Math.max(0, S.tremble - dt);
  for (const sl of S.slices) { sl.xo += (sl.xoT - sl.xo) * Math.min(1, dt * 16); sl.r += (sl.rT - sl.r) * Math.min(1, dt * 16); }
  if (S.bubble) { S.bubble.t += dt; if (S.bubble.t > 1.1 && !S.bubble.stay) S.bubble = null; }

  if (wdt > 0) {
    const w = 2 * Math.PI * 1.6, k = w * w, c = 2 * 0.18 * w;
    const n = Math.ceil(wdt / 0.008), h = wdt / n;
    for (let i = 0; i < n; i++) { S.swayV += (-k * S.swayY - c * S.swayV) * h; S.swayY += S.swayV * h; }
    for (const s of S.slices) {
      if (!s.alive) continue;
      if (s.y > s.rest + 0.01) {
        s.vy -= 2600 * wdt; s.y += s.vy * wdt;
        if (s.y <= s.rest) { s.y = s.rest; s.vy = 0; }
      } else { s.y = s.rest; s.vy = 0; }
    }
    S.range = lerp(S.range, stackTopRest() + 48 - HB, Math.min(1, wdt * 6));
    if (S.phase === 'aim') S.phi += phiRate() * wdt;
  }

  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= wdt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += (p.kind === 'heart' || p.kind === 'puff' ? 0 : p.kind === 'dust' ? 200 : 1500) * wdt;
    p.x += p.vx * wdt; p.y += p.vy * wdt; if (p.rot !== undefined) p.rot += (p.vr || 0) * wdt;
  }
  for (let i = pops.length - 1; i >= 0; i--) { pops[i].age += dt; if (pops[i].age > pops[i].life) pops.splice(i, 1); }

  if (!S.over && wdt > 0) {
    S.timeLeft = Math.max(0, S.timeLeft - dt);
    if (S.timeLeft <= 5 && Math.ceil(S.timeLeft) !== S.lastTick) { S.lastTick = Math.ceil(S.timeLeft); Sfx.fx('tick'); }
  }

  if (S.timeLeft <= 0 && !S.over && (S.phase === 'aim' || S.phase === 'enter')) return gameOver();
  switch (S.phase) {
    case 'enter': if (S.phaseT >= 0.55) { S.phase = 'aim'; S.phaseT = 0; } break;
    case 'aim': break;
    case 'strike':
      if (!S.strike.fired && S.phaseT >= IMPACT) { S.strike.fired = true; S.strike.fire(); if (S.phase !== 'strike') break; }
      if (S.phaseT >= COOLDOWN) {
        if (!alive().length) served();
        else { S.phase = 'aim'; S.phaseT = 0; }
      }
      break;
    case 'leave': if (S.phaseT > 0.9) { if (S.timeLeft <= 0) gameOver(); else newCustomer(); } break;
    case 'fall': if (S.phaseT > 1.1) { if (S.timeLeft <= 0) gameOver(); else newCustomer(); } break;
    case 'over': if (S.phaseT > 1.0 && !S.shown) { S.shown = true; showResult(); } break;
  }
}
function served() {
  const perfect = S.edges === 0;
  const pay = 500 + (perfect ? 500 : 0);
  S.score += pay; S.served++; if (perfect) S.perfect++;
  S.phase = 'leave'; S.phaseT = 0;
  S.bubble = { t: -0.1, line: perfect ? 'Bayıldım!' : 'Teşekkürler!' };
  Sfx.fx('happy'); haptic([20, 40, 20]);
  hearts(perfect ? 6 : 3);
  pop(perfect ? `KUSURSUZ +${pay}` : `+${pay} ₺`, T.accent, 30, 150 + safeTop());
}
function fall(hx, hy) {
  S.falls++; S.combo = 0;
  S.score = Math.max(0, S.score - FALL_PENALTY);
  S.phase = 'fall'; S.phaseT = 0; S.shake = 0.35;
  S.bubble = { t: 0, line: CRIES[S.cry % CRIES.length] }; S.cry++;
  Sfx.fx('yelp', S.cry); setTimeout(() => Sfx.fx('lose'), 200); haptic([60, 40, 160]);
  pop(`DÜŞTÜ! −${FALL_PENALTY} ₺`, T.accent, 28, 150 + safeTop());
}
function gameOver() {
  S.over = true; S.phase = 'over'; S.phaseT = 0; S.timeLeft = 0;
  Sfx.fx('win');
  pop('MESAİ BİTTİ!', T.hud, 36, G - 320);
}

// ---------- çizim ----------
function drawBackground() {
  const x0 = -offX / scale - 2, ww = W + (offX * 2) / scale + 4;
  g.fillStyle = T.bg; g.fillRect(x0, 0, ww, LH);
  if (T.deco === 'bubbles') {
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(60, G - 300, 70, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(320, G - 170, 46, 0, 7); g.fill();
  } else if (T.deco === 'rays') {
    g.save(); g.globalAlpha = 0.18; g.strokeStyle = T.line; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.beginPath(); g.moveTo(180, G - 170); g.lineTo(180 + Math.cos(a) * 900, G - 170 + Math.sin(a) * 900); g.stroke(); }
    g.restore();
  }
  g.fillStyle = T.floor; g.fillRect(x0, G, ww, LH - G + 10);
  if (T.sw > 0) { g.strokeStyle = T.line; g.lineWidth = T.sw; g.beginPath(); g.moveTo(x0, G); g.lineTo(x0 + ww, G); g.stroke(); }
}

function sliceShape(x, y, w, h, col, shade, grain = 0.5) {
  const r = Math.min(SH.slice === 'wood' ? 3 : 4, h / 3);
  rr(x, y, w, h, r); g.fillStyle = col; g.fill();
  g.save(); rr(x, y, w, h, r); g.clip();
  g.fillStyle = shade; g.fillRect(x, y + h - Math.max(3, h * 0.22), w, h);
  if (SH.slice === 'wood') {
    g.strokeStyle = 'rgba(90,50,20,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const yy = y + h * (0.25 + i * 0.22); g.beginPath(); g.moveTo(x + 6, yy); g.bezierCurveTo(x + w * 0.3, yy - 3 + grain * 4, x + w * 0.6, yy + 3 - grain * 5, x + w - 6, yy); g.stroke(); }
  } else if (SH.slice === 'leather') {
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y + 1, w, 2);
  } else {
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 4, y + 2, Math.max(0, w * 0.18), Math.max(0, h - 6));
  }
  g.restore();
  rr(x, y, w, h, r); if (T.sw > 0) { g.lineWidth = T.sw * 0.8; g.strokeStyle = T.line; g.stroke(); }
}
function drawHeel(dropY) {
  const y0 = G + dropY - S.swayY;
  if (TIP > 0) { rr(HX - BOTW / 2 + 3, y0 - TIP, BOTW - 6, TIP + 1, 3); paint(T.tip, T.sw * 0.8); }
  for (const s of S.slices) {
    if (!s.alive) continue;
    if (s.r) { const cx = HX + s.xo, cy = y0 - s.y - s.h / 2; g.save(); g.translate(cx, cy); g.rotate(s.r); g.translate(-cx, -cy); }
    sliceShape(HX - s.wTop / 2 + s.xo, y0 - s.y - s.h, s.wTop, s.h, s.col, s.shade, s.grain);
    if (s.r) g.restore();
  }
}

function shoeLeft() { return HX - SH.cx; }
function drawShear(dropY) {
  const im = IMG[SH.img], seat = stackTopNow() + S.swayY;
  const left = shoeLeft(), top0 = G + dropY - SH.ground, d = SH.imgHeel - seat;
  const ankle = { x: HX + 50, y: G + dropY - seat - 110 };
  if (!im.complete || !im.naturalWidth) return { ankle };
  const R = im.naturalWidth / SH.w, ext = 12, span = SH.pivot - SH.cx;
  const bot = SHOE_BOTTOM[SH.key] || [], n = Math.ceil(SH.w), O = new Float32Array(n);
  for (let x = 0; x < n; x++) {
    if (SH.kind === 'flat') { O[x] = d; continue; }
    const t = clamp((SH.pivot - x - 0.5) / span, 0, 1); O[x] = d * t * t * (3 - 2 * t);
    if (d > 0 && bot[x] > 0) O[x] = Math.min(O[x], Math.max(0, SH.ground - bot[x])); // taban zemine gömülmesin
  }
  if (d > 0 && SH.kind !== 'flat') { // yırtılma olmasın: komşu sütunlar arası fark sınırlı
    for (let x = 1; x < n; x++) O[x] = Math.min(O[x], O[x - 1] + 1.4);
    for (let x = n - 2; x >= 0; x--) O[x] = Math.min(O[x], O[x + 1] + 1.4);
  }
  const off = (x) => O[Math.min(n - 1, Math.floor(x))];
  g.save(); g.beginPath(); g.rect(-50, -100, W + 100, G + dropY + 100 + 1.5); g.clip();
  // ayakkabıyı ince dikey şeritler halinde çiz: burun sabit, topuk tarafı yığınla iner; bacak ekranın üstüne kadar uzar
  for (let x = 0; x < SH.w; x += 1) {
    const sw = Math.min(1, SH.w - x), y0 = top0 + off(x + 0.5);
    g.drawImage(im, x * R, ext * R, sw * R, (SH.h - ext) * R, left + x, y0 + ext, sw + 0.5, SH.h - ext);
    g.drawImage(im, x * R, ext * R, sw * R, 1, left + x, -30, sw + 0.5, y0 + ext + 30.5);
  }
  g.restore();
  return { ankle };
}

// ayakkabı biçimi (deneme): ?ayak=bukul | kaldir | esnet
const SHOE_MODE = ({ bukul: 'bend', kaldir: 'lift', esnet: 'stretch' })[new URLSearchParams(location.search).get('ayak')] || null;
function drawLegAndShoe(dropY) {
  const mode = SHOE_MODE || SH.mode || 'stretch';
  if (SH.kind === 'flat' || mode === 'stretch') return drawShear(dropY);
  if (mode === 'lift') return drawLift(dropY);
  return drawBend(dropY);
}
function drawLift(dropY) {
  const im = IMG[SH.img], seat = stackTopNow() + S.swayY;
  const left = HX - SH.cx, top = G + dropY - SH.ground - (seat - SH.imgHeel);
  const ankle = { x: HX + 50, y: top + SH.ankle[1] - 60 };
  if (!im.complete || !im.naturalWidth) return { ankle };
  const R = im.naturalWidth / SH.w, ext = 12;
  g.save(); g.beginPath(); g.rect(-50, -100, W + 100, G + dropY + 100 + 1.5); g.clip();
  g.drawImage(im, 0, ext * R, im.naturalWidth, (SH.h - ext) * R, left, top + ext, SH.w, SH.h - ext);
  g.drawImage(im, 0, ext * R, im.naturalWidth, 1, left, -30, SH.w, top + ext + 30.5);
  g.restore();
  return { ankle };
}
// gerçek ayak gibi: burun yerde, ayak ön tabandan döner, bilekten yukarısı dik kalır (üçgen ağla çizilir)
function bendMap(seat) {
  // topuk çanağının altı (cx, zemin - seatH) yığının + ayrı çizilen kendi topuğunun üstüne oturur
  const hs = SH.seatH, B = { x: SH.pivot, y: SH.ground }, vx = SH.cx - B.x, vy = -hs;
  const r = Math.hypot(vx, vy), phi0 = Math.atan2(hs, B.x - SH.cx);
  const a = Math.asin(clamp((seat + SH.heelH) / r, -0.99, 0.99)) - phi0, c = Math.cos(a), s = Math.sin(a);
  // açısal karışım (eklem gibi): ön tabanda ve bilekte açı yumuşakça değişir, çizim katlanmaz
  const rotA = (ox, oy, ang, x, y) => { const cc = Math.cos(ang), ss = Math.sin(ang), dx = x - ox, dy = y - oy; return [ox + cc * dx - ss * dy, oy + ss * dx + cc * dy]; };
  const [Ax, Ay] = SH.ankle, band = a < 0 ? (SH.band || 110) : (SH.bandUp || 50), crease = a < 0 ? (SH.crease || 50) : (SH.creaseUp || 24);
  const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const wf = (x) => sm((B.x - x) / crease);
  const A2 = rotA(B.x, B.y, a * wf(Ax), Ax, Ay), lox = A2[0] - Ax, loy = A2[1] - Ay;
  // topuğun arkası (x < xr) dönmez, sadece xr sütununu izler: arka uç topuğun altına sarkmaz
  const xr = SH.cx + (SH.rearPad || 0);
  const f0 = (x, y) => {
    const wl = y >= Ay ? 0 : sm((Ay - y) / band);
    const q = rotA(B.x, B.y, a * wf(x) * (1 - wl), x, y);
    // bacak yukarı çıktıkça dönme azalır, yerine bileğin kayması gelir; açı sürekli olduğu için kırılma olmaz
    const rq = rotA(B.x, B.y, a * wf(x) * (1 - wl), Ax, Ay), k = wl;
    return [q[0] + k * (A2[0] - rq[0]), q[1] + k * (A2[1] - rq[1])];
  };
  // v2: taban ön tabandan döner, bacak ve ayağın üstü topuk çanağıyla birlikte kayar (bilek topuğun üstünde kalır, ayak şişmez)
  const Hp = [SH.cx, SH.ground - hs], Hr = rotA(B.x, B.y, a * wf(SH.cx), Hp[0], Hp[1]), dx = Hr[0] - Hp[0], dy = Hr[1] - Hp[1];
  const bandF = SH.bandF || 70, c2 = SH.c2 || 70, yTop = Ay + (SH.yTopOff || 40);
  const f1 = (x, y) => {
    const yl = Hp[1] + (B.y - Hp[1]) * clamp((x - Hp[0]) / (B.x - Hp[0]), 0, 1); // topuk çanağından ön tabana taban çizgisi
    const w = sm((yl - y) / bandF);
    const Yb = B.y - 15, wt = 1 - (1 - sm((B.x - x) / c2)) * (1 - sm((Yb - y) / (Yb - Ay + 10)));
    const q = rotA(B.x, B.y, a * wf(x), x, y);
    return [x + (1 - w) * (q[0] - x) + w * wt * dx, y + (1 - w) * (q[1] - y) + w * wt * dy];
  };
  const V2 = true;
  const f = V2 ? (x, y) => { if (x >= xr) return f1(x, y); const q = f1(xr, y); return [q[0] + (x - xr), q[1]]; }
    : (x, y) => { if (x >= xr) return f0(x, y); const q = f0(xr, y); return [q[0] + (x - xr), q[1]]; };
  const H = f(SH.cx, SH.ground - hs);
  if (V2) return { f, lox: dx, loy: dy, ox: HX - H[0], topLeg: Ay - 20 };
  return { f, lox, loy, ox: HX - H[0], topLeg: Ay - band };
}
let _occ = null;
function occupancy(im, R, cell) {
  if (_occ && _occ.im === im) return _occ.m;
  let m = null;
  try {
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, cv.width, cv.height).data;
    const cols = Math.ceil(SH.w / cell), rows = Math.ceil(SH.h / cell); m = new Uint8Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let any = 0;
      for (let y = Math.floor(j * cell * R); y < Math.min(cv.height, (j + 1) * cell * R) && !any; y += 2)
        for (let x = Math.floor(i * cell * R); x < Math.min(cv.width, (i + 1) * cell * R); x += 2) if (d[(y * cv.width + x) * 4 + 3] > 8) { any = 1; break; }
      m[j * cols + i] = any;
    }
    const m2 = m.slice(); // kenarlar eksik kalmasın: komşuları da çiz
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (m[j * cols + i])
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const jj = j + dj, ii = i + di; if (jj >= 0 && jj < rows && ii >= 0 && ii < cols) m2[jj * cols + ii] = 1; }
    m = m2;
  } catch (e) { m = null; } // file:// altında okunamaz: hepsini çiz
  _occ = { im, m }; return m;
}
function tri(im, R, s0, s1, s2, d0, d1, d2) {
  const [x0, y0] = s0, [x1, y1] = s1, [x2, y2] = s2, [u0, v0] = d0, [u1, v1] = d1, [u2, v2] = d2;
  const den = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (!den) return;
  const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / den, c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / den;
  const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / den, d = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / den;
  const e = u0 - a * x0 - c * y0, f = v0 - b * x0 - d * y0;
  const mx = (u0 + u1 + u2) / 3, my = (v0 + v1 + v2) / 3, grow = (u, v) => { const dx = u - mx, dy = v - my, l = Math.hypot(dx, dy) || 1; return [u + dx / l * 1.1, v + dy / l * 1.1]; };
  const p0 = grow(u0, v0), p1 = grow(u1, v1), p2 = grow(u2, v2);
  g.save(); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.closePath(); g.clip();
  g.transform(a, b, c, d, e, f);
  const sx = Math.max(0, Math.min(x0, x1, x2) - 2), sy = Math.max(0, Math.min(y0, y1, y2) - 2);
  const sw = Math.min(SH.w, Math.max(x0, x1, x2) + 2) - sx, sh = Math.min(SH.h, Math.max(y0, y1, y2) + 2) - sy;
  g.drawImage(im, sx * R, sy * R, sw * R, sh * R, sx, sy, sw, sh);
  g.restore();
}
function drawBend(dropY) {
  const im = IMG[SH.img], seat = stackTopNow() + S.swayY;
  const M = bendMap(seat), oy = G + dropY - SH.ground;
  const ankle = { x: M.ox + SH.ankle[0] + M.lox + 50, y: oy + SH.ankle[1] + M.loy - 60 };
  if (!im.complete || !im.naturalWidth) return { ankle };
  const R = im.naturalWidth / SH.w, ext = 12, cell = 12;
  const hi = IMG[SH.heelImg];
  if (hi && hi.complete && hi.naturalWidth) { g.drawImage(hi, HX - SH.heelCx, G + dropY - seat - SH.heelH, SH.heelW, SH.heelH); g.drawImage(hi, 0, 0, hi.naturalWidth, 2, HX - SH.heelCx, G + dropY - seat - SH.heelH - 4, SH.heelW, 4.5); } // kendi topuğu: hep dik
  g.save(); g.beginPath(); g.rect(-50, -100, W + 100, G + dropY + 100 + 1.5); g.clip(); g.translate(M.ox, oy);
  // bacak: düz kaydır
  const y1 = Math.max(ext, Math.floor(M.topLeg / cell) * cell);
  g.drawImage(im, 0, ext * R, im.naturalWidth, (y1 - ext) * R, M.lox, ext + M.loy, SH.w, y1 - ext);
  g.drawImage(im, 0, ext * R, im.naturalWidth, 1, M.lox, -oy - 30, SH.w, ext + M.loy + oy + 30.5);
  // ayak: üçgen ağ
  const cols = Math.ceil(SH.w / cell), occ = occupancy(im, R, cell), fineTo = SH.ankle[1] + 16;
  for (let y = y1; y < SH.h;) {
    const st = y < fineTo ? 6 : cell, yb = Math.min(SH.h, y + st); // bilek bükümünde ince ağ
    for (let x = 0; x < SH.w; x += st) {
      const xb = Math.min(SH.w, x + st);
      if (occ && !occ[Math.floor(y / cell) * cols + Math.floor(x / cell)]) continue;
      const a = M.f(x, y), b = M.f(xb, y), c = M.f(xb, yb), d = M.f(x, yb);
      tri(im, R, [x, y], [xb, y], [xb, yb], a, b, c);
      tri(im, R, [x, y], [xb, yb], [x, yb], a, c, d);
    }
    y = yb;
  }
  g.restore();
  return { ankle };
}

function drawHammer(hY, ang) {
  // çekiç tepe noktasından sarkar, başı hY yüksekliğindedir. Vuruşta tepe etrafında saat yönünde 60° geri kalkar
  // ve geri inerken başının ucu topuğa çarpar. Tepe noktası sabit bir dikey hatta gidip gelir.
  const H = HAMMER, contactX = HX - Math.max(TOPW, BOTW) / 2;
  const px = contactX - (H.w - H.cx) - 3, py = G - hY - H.headY;
  if (T.rail) {
    g.save(); g.strokeStyle = T.rail; g.lineWidth = 3; g.setLineDash([2, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, G - HB - S.range - H.headY - 18); g.lineTo(px, G - H.headY); g.stroke(); g.restore();
  }
  const im = IMG[H.img];
  g.save(); g.translate(px, py); g.rotate(ang);
  if (im.complete && im.naturalWidth) g.drawImage(im, -H.cx, 0, H.w, H.h);
  if (S.combo >= 2) { g.globalAlpha = 0.5; rr(-H.cx - 4, H.headY - H.headH / 2 - 5, H.w + 8, H.headH + 10, 10); g.lineWidth = 3; g.strokeStyle = T.accent; g.stroke(); g.globalAlpha = 1; }
  g.restore();
}

function drawParts() {
  for (const p of parts) {
    g.globalAlpha = clamp(p.life * 2.5, 0, 1);
    if (p.kind === 'slice') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); sliceShape(-p.w / 2, -p.h / 2, p.w, p.h, p.col, p.shade || p.col); g.restore(); }
    else if (p.kind === 'spark') { g.strokeStyle = T.hit === 'burst' ? T.line : T.accent; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke(); }
    else if (p.kind === 'puff') { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.3 - p.life), 0, 7); g.fill(); }
    else if (p.kind === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); starPath(0, 0, 9, 4); paint('#ffd23f', Math.max(2, T.sw * 0.6)); g.restore(); }
    else if (p.kind === 'dust') { g.fillStyle = 'rgba(160,140,120,.35)'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - p.life), 0, 7); g.fill(); }
    else if (p.kind === 'heart') heart(p.x, p.y, 11 * p.s, T.accent);
    g.globalAlpha = 1;
  }
}
function starPath(x, y, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
function heart(x, y, s, c) {
  g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  g.closePath(); paint(c, Math.min(T.sw, 2.5));
}
function drawPops() {
  for (const p of pops) {
    const t = p.age / p.life, s = t < 0.2 ? easeOutBack(t / 0.2) : 1;
    g.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    const sp = p.world ? toScreen(p.x, p.y) : p;
    g.save(); g.translate(clamp(sp.x, 60, W - 60), sp.y - t * 22); g.scale(s, s);
    if (p.star) { g.save(); g.scale(1.5, 1.5); starPath(0, 0, 26, 15); paint('#fff', 3); g.restore(); text(p.t, 0, 2, p.size, p.color); }
    else text(p.t, 0, 0, p.size, p.color, 'center', T.sw > 3 ? T.line : null, T.sw > 3 ? 5 : 0);
    g.restore(); g.globalAlpha = 1;
  }
}
function drawBubble(ankle) {
  const B = S.bubble; if (!B || B.t < 0) return;
  const s = B.t < 0.15 ? easeOutBack(B.t / 0.15) : 1;
  g.font = `800 20px ${FONT}`; const tw = g.measureText(B.line).width + 26;
  const x = clamp(ankle.x + 40, 8, W - tw - 8), y = Math.max(130 + safeTop(), ankle.y - 120);
  g.save(); g.translate(x, y); g.scale(s, s);
  rr(0, -20, tw, 40, 16); paint('#fff', Math.max(2, T.sw * 0.7));
  g.beginPath(); g.moveTo(14, 18); g.lineTo(2, 38); g.lineTo(30, 18); g.fillStyle = '#fff'; g.fill();
  if (T.sw > 0) { g.beginPath(); g.moveTo(14, 20); g.lineTo(2, 38); g.lineTo(30, 20); g.lineWidth = Math.max(2, T.sw * 0.7); g.strokeStyle = T.line; g.stroke(); }
  text(B.line, tw / 2, 1, 20, T.hud);
  g.restore();
}

let _safeTop = 0, _safeBot = 0;
function measureSafe() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden';
  document.body.appendChild(d); const cs = getComputedStyle(d);
  _safeTop = parseFloat(cs.paddingTop) || 0; _safeBot = parseFloat(cs.paddingBottom) || 0; d.remove();
}
const safeTop = () => _safeTop / scale, safeBottom = () => _safeBot / scale;

function drawHUD() {
  const y = 40 + safeTop();
  const tl = Math.max(0, S.timeLeft), low = tl <= 10 && !S.over;
  text('SÜRE', 22, y, 14, T.hudMute, 'left');
  text(String(Math.ceil(tl)), 22, y + 30, 36, low ? T.accent : T.hud, 'left');
  text('KASA', W - 22, y, 14, T.hudMute, 'right');
  text(`${S.score} ₺`, W - 22, y + 30, 30, T.hud, 'right');
  text(`Müşteri ${S.served}`, W - 22, y + 62, 15, T.hudMute, 'right');
  if (S.combo >= 2) text(`kombo x${Math.min(4, S.combo)}`, 22, y + 62, 15, T.accent, 'left', T.bg, 5);
  const by = LH - 30 - safeBottom();
  text(`${S.L.id}. müşteri · ${S.name}`, W / 2, by, 17, T.hudMute);
  if (S.cust === 1 && S.phase === 'aim' && S.score === 0) {
    g.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() * 0.006);
    text('Ekrana dokun, çekiç vursun!', W / 2, G + (by - G) / 2, 18, T.hud);
    g.globalAlpha = 1;
  }
}

function worldTransform() {}

function render() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = T.bg; g.fillRect(0, 0, cvs.width, cvs.height);
  g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, 0);
  if (!S) return;
  if (S.shake > 0) { const m = S.shake * 18; g.translate(rnd(-m, m), rnd(-m, m)); }
  drawBackground();
  if (T.shadow) { const c = { x: shoeLeft() + SH.w / 2 }; g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(c.x, G + 5, 120, 7, 0, 0, 7); g.fill(); }

  g.save();
  let dropY = 0;
  if (S.phase === 'enter') { const k = clamp(S.phaseT / 0.5, 0, 1); g.translate(Math.pow(1 - k, 3) * (W + 40), -Math.abs(Math.sin(S.phaseT * 16)) * 8 * (1 - k)); }
  else if (S.phase === 'leave') { const t = Math.max(0, S.phaseT - 0.35); g.translate(t * t * 2400, -Math.abs(Math.sin(S.phaseT * 14)) * 10); }
  else if (S.phase === 'fall') {
    const t = S.phaseT, pv = { x: HX - (SH.kind === 'flat' ? SH.w : Math.max(TOPW, BOTW)) / 2 };
    const a = Math.min(1.35, t * t * 5);
    g.translate(pv.x, G); g.rotate(-a); g.translate(-pv.x, -G);
    g.globalAlpha = clamp((1.1 - t) * 3, 0, 1);
  }
  if (S.tremble > 0) { // bacak titrer: zemindeki topuk noktası etrafında hızlı sallanma
    const k = Math.min(1, S.tremble / 0.8), px = HX, a = Math.sin(S.gameTime * 38) * 0.035 * k;
    g.translate(px + Math.sin(S.gameTime * 61) * 3 * k, G); g.rotate(a); g.translate(-px, -G);
  }
  worldTransform();
  drawHeel(dropY);
  const { ankle } = drawLegAndShoe(dropY);
  g.restore(); g.globalAlpha = 1;

  if (S.phase === 'aim' || S.phase === 'strike') {
    let hY, swing = 0;
    if (S.phase === 'aim') hY = hammerAt(S.phi);
    else {
      hY = S.strike.hY; const t = S.phaseT, U = Math.PI / 3; // 60°
      if (t < WIND) { const k = t / WIND; swing = U * (1 - (1 - k) * (1 - k)); }          // geri kalk
      else if (t < IMPACT) { const k = (t - WIND) / (IMPACT - WIND); swing = U * (1 - k * k); } // hızla in, vur
      else { const k = (t - IMPACT) / 0.18; swing = k < 1 ? -0.12 * Math.sin(k * Math.PI) * (1 - k) : 0; } // çarpınca hafif geri tepme
    }
    g.save(); worldTransform(); drawHammer(hY, swing); g.restore();
  }
  g.save(); worldTransform(); drawParts(); g.restore();
  drawPops(); drawHUD(); drawBubble(toScreen(ankle.x, ankle.y));
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
  if (!paused) update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------- giriş ----------
function tapNow(e) {
  Sfx.unlock();
  if (!S || paused || S.phase !== 'aim') return;
  let ts = e && e.timeStamp; const now = performance.now();
  if (!(ts > 0) || Math.abs(ts - now) > 1000) ts = now;
  strike(clamp(S.gameTime + (ts - lastNow) / 1000, S.gameTime - 0.05, S.gameTime + 0.05));
}
cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); tapNow(e); }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') { if (S && !paused) { e.preventDefault(); tapNow(null); } }
  else if (e.code === 'Escape' && S) togglePause(!paused);
});
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- menüler ----------
const screens = ['title', 'how', 'pause', 'result'];
function hideAll() { screens.forEach((s) => $(s).classList.add('hidden')); }
function show(id) { hideAll(); $(id).classList.remove('hidden'); }
function updateBest() { document.querySelectorAll('.bestTotal').forEach((el) => (el.textContent = save.best)); }
function updateMuteLabels() { const l = 'Ses: ' + (Sfx.isMuted() ? 'Kapalı' : 'Açık'); $('muteBtn').textContent = l; $('pMuteBtn').textContent = l; }
function toMenu() { S = null; paused = false; $('pauseBtn').classList.add('hidden'); updateBest(); show('title'); }
function showResult() {
  $('pauseBtn').classList.add('hidden');
  const medal = MEDALS.filter(([m]) => S.score >= m).length;
  const isBest = S.score > save.best;
  if (isBest) { save.best = S.score; persist(); }
  const starsEl = [...$('resStars').children]; starsEl.forEach((s) => s.classList.remove('on'));
  $('resTitle').textContent = medal ? `${MEDALS[medal - 1][1]} madalya!` : 'Mesai bitti!';
  $('resSub').textContent = isBest ? 'Yeni rekor!' : `Rekor: ${save.best} ₺`;
  $('resPay').innerHTML =
    `<div><span>Memnun müşteri</span><b>${S.served}</b></div>` +
    `<div><span>Kusursuz iş</span><b>${S.perfect}</b></div>` +
    `<div><span>En uzun kombo</span><b>${S.maxCombo}</b></div>` +
    (S.falls ? `<div><span>Düşen müşteri</span><b>${S.falls}</b></div>` : '') +
    `<div class="total"><span>Kasa</span><b>${S.score} ₺</b></div>`;
  starsEl.forEach((s, i) => { if (i < medal) setTimeout(() => { s.classList.add('on'); Sfx.fx('star', i); }, 250 + i * 280); });
  show('result'); updateBest();
}
function togglePause(p) {
  if (!S || S.over) return;
  paused = p; if (p) show('pause'); else { hideAll(); lastNow = performance.now(); }
}

$('playBtn').onclick = () => { Sfx.unlock(); Sfx.fx('click'); startRun(); };
$('howBtn').onclick = () => { Sfx.unlock(); show('how'); };
$('styleBtn').onclick = () => { Sfx.unlock(); Sfx.fx('click'); save.style = (save.style + 1) % THEMES.length; persist(); applyTheme(); };
document.querySelectorAll('.back').forEach((b) => (b.onclick = () => { Sfx.fx('click'); updateBest(); show('title'); }));
$('muteBtn').onclick = $('pMuteBtn').onclick = () => { Sfx.unlock(); Sfx.setMuted(!Sfx.isMuted()); updateMuteLabels(); Sfx.fx('click'); };
$('pauseBtn').onclick = (e) => { e.stopPropagation(); Sfx.fx('click'); togglePause(true); };
$('resumeBtn').onclick = () => { Sfx.fx('click'); togglePause(false); };
$('restartBtn').onclick = () => { Sfx.fx('click'); startRun(); };
$('pMenuBtn').onclick = $('rMenuBtn').onclick = () => { Sfx.fx('click'); toMenu(); };
$('retryBtn').onclick = () => { Sfx.fx('click'); startRun(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !paused) togglePause(true); });
addEventListener('pagehide', () => { if (S && !paused) togglePause(true); });

resize(); measureSafe(); applyTheme(); updateBest(); updateMuteLabels(); show('title');
requestAnimationFrame((t) => { lastNow = t; frame(t); });

window.__heel = { get S() { return S; }, startRun, newCustomer, strike, hammerAt, phiRate, setStyle(i) { save.style = i; applyTheme(); } };
})();
