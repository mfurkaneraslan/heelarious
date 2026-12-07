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
const save = Object.assign({ stars: {}, coins: 0, style: 0 }, JSON.parse(store.get('heel_save2') || '{}'));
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
// Ayakkabı katı bir cisimdir: şekli hiç değişmez; topuk kısaldıkça ön tabandaki pivot etrafında döner.
let LOC = null, PIV = null, LS = 1;
const SHAPE_KEYS = ['shoe', 'sole', 'shine', 'footIn', 'lining', 'laces', 'seam'];
function setShoe(def) {
  SH = def; HX = def.HX; TOPW = def.TOPW; BOTW = def.BOTW; TIP = def.TIP; HH = def.HH;
  if (def.kind !== 'heel') { LOC = null; return; }
  PIV = { x: def.pivot[0], y: def.pivot[1] };
  const Sx = HX - PIV.x, Sy = -HH - PIV.y; LS = Math.hypot(Sx, Sy);
  const ux = Sx / LS, uy = Sy / LS, nx = -uy, ny = ux;
  const tl = (x, y) => { const dx = x - PIV.x, dy = y - PIV.y; return [dx * ux + dy * uy, dx * nx + dy * ny]; };
  LOC = {};
  for (const k of SHAPE_KEYS) if (def.ref[k]) LOC[k] = def.ref[k].map(([c, ...v]) => { const o = [c]; for (let i = 0; i < v.length; i += 2) o.push(...tl(v[i], v[i + 1])); return o; });
  for (const k of ['ankleL', 'ankleR']) LOC[k] = tl(...def.ref[k]);
}
function shoeFrame(seatH, dropY) {
  const uy = clamp((-seatH - PIV.y) / LS, -0.999, 0.999), ux = Math.sqrt(1 - uy * uy);
  const ox = HX - LS * ux, oy = PIV.y, nx = -uy, ny = ux;
  return (a, p) => ({ x: ox + a * ux + p * nx, y: G + dropY + oy + a * uy + p * ny });
}
// tasarım koordinatından ekrana (yazılar ve balon için)
function toScreen(x, y) {
  const [ax, sx] = SH.anchor;
  return { x: W - (sx + (x - ax) * K), y: G + (y - G) * K };
}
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

function startLevel(id) {
  const L = LEVELS.find((l) => l.id === id);
  const r = seeded(id * 7 + 3);
  const ws = Array.from({ length: L.slices }, () => 1 + (r() * 2 - 1) * L.vary);
  const sum = ws.reduce((a, b) => a + b, 0);
  setShoe(SHOES[L.shoe]);
  const avail = HH - TIP;
  const pal = SH.colors === 'theme' ? T.shoes[L.color % T.shoes.length] : SH.colors.length === 2 && typeof SH.colors[0] === 'string' ? SH.colors : SH.colors[L.color % SH.colors.length];
  const [c1, c2] = pal;
  let y = TIP;
  const slices = ws.map((w, i) => {
    const h = (w / sum) * avail;
    const t0 = (y + h - TIP) / avail, t1 = (y - TIP) / avail;
    const wd = lerp(BOTW, TOPW, (t0 + t1) / 2);
    const s = { h, y, rest: y, vy: 0, alive: true, wTop: wd, wBot: wd, col: c1, shade: c2, grain: r() };
    y += h; return s;
  });
  parts.length = 0; pops.length = 0;
  S = {
    L, slices, shoe: c1, sole: c2, name: L.boss ? BOSS_NAMES[L.shoe] || 'Madam Gala' : (SH.leg === 'trousers' ? MEN_NAMES : CUSTOMER_NAMES)[(id - 1) % 4],
    phase: 'intro', phaseT: 0, gameTime: 0, introLen: L.boss ? 1.8 : 1.1,
    timeLeft: L.time, lives: 3, score: 0, combo: 0, maxCombo: 0, footHits: 0, clean: 0, edges: 0,
    phi: 0, range: HH + 48 - 3, swayY: 0, swayV: 0, hitstop: 0, shake: 0, strike: null, bubble: null, endReason: null,
    lastTick: 99, cry: 0, shown: false,
  };
  paused = false;
  hideAll(); $('pauseBtn').classList.remove('hidden');
}

function alive() { return S.slices.filter((s) => s.alive); }
function stackTopRest() { let t = TIP; for (const s of S.slices) if (s.alive) t = Math.max(t, s.rest + s.h); return t; }
function stackTopNow() { let t = TIP; for (const s of S.slices) if (s.alive) t = Math.max(t, s.y + s.h); return t; }
function relayout() { let y = TIP; for (const s of S.slices) if (s.alive) { s.rest = y; y += s.h; } }

// çekiç konumu: zemine göre yükseklik
const HB = 3, COOLDOWN = 0.42; // vuruştan sonra çekiç geri çekilirken dokunuş kabul edilmez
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
  const hx = HX + 22, hy = G - hY;

  if (res === 'clean') {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); S.clean++;
    const m = Math.min(4, S.combo);
    S.score += 100 * m;
    S.hitstop = 0.06; haptic(15); Sfx.fx('perfect', S.combo);
    burst(hx, hy, m > 1 ? `TAK! x${m}` : 'TAK!');
    knock(hitSlice);
  } else if (res === 'edge') {
    S.combo = 0; S.edges++; S.score += 30; S.swayV += 70;
    haptic(30); Sfx.fx('half');
    sparks(hx, hy, 6);
    pop('kenar!', T.hudMute, 22, hy - 30, false, hx + 40);
    knock(hitSlice);
  } else if (res === 'foot') {
    S.combo = 0; S.lives--; S.footHits++; S.swayV += 150; S.shake = 0.3;
    haptic([60, 40, 160]); Sfx.fx('bonk'); Sfx.fx('yelp', S.cry);
    S.bubble = { t: 0, line: CRIES[S.cry % CRIES.length] }; S.cry++;
    pop('AYAĞA!', T.accent, 30, hy - 40);
    stars(hx, hy);
  } else {
    S.combo = 0; S.timeLeft = Math.max(0, S.timeLeft - 1);
    Sfx.fx('miss'); haptic(20); dust(hx, G - 2);
    pop('boşa  −1 sn', T.hudMute, 20, G - 40);
  }
}

function knock(s) {
  s.alive = false;
  parts.push({ kind: 'slice', x: HX, y: G - (s.y + s.h / 2 + S.swayY), w: s.wTop, h: s.h, rot: 0, shade: s.shade, grain: s.grain,
    vr: rnd(-12, -7), vx: rnd(-480, -340), vy: rnd(-420, -260), life: 1.4, col: s.col });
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

  if ((S.phase === 'aim' || S.phase === 'strike') && wdt > 0) {
    S.timeLeft -= dt;
    if (S.timeLeft <= 5 && Math.ceil(S.timeLeft) !== S.lastTick) { S.lastTick = Math.ceil(S.timeLeft); Sfx.fx('tick'); }
  }

  switch (S.phase) {
    case 'intro': if (S.phaseT >= S.introLen) { S.phase = 'aim'; S.phaseT = 0; } break;
    case 'aim': if (S.timeLeft <= 0) lose('time'); break;
    case 'strike':
      if (S.phaseT >= COOLDOWN) {
        if (S.lives <= 0) lose('lives');
        else if (!alive().length) win();
        else if (S.timeLeft <= 0) lose('time');
        else { S.phase = 'aim'; S.phaseT = 0; }
      }
      break;
    case 'win': if (S.phaseT > 1.4 && !S.shown) { S.shown = true; showResult(true); } break;
    case 'lose': if (S.phaseT > 1.1 && !S.shown) { S.shown = true; showResult(false); } break;
  }
}
function win() {
  S.phase = 'win'; S.phaseT = 0;
  S.bubble = { t: -0.2, line: 'Bayıldım!', stay: true };
  Sfx.fx('happy'); setTimeout(() => Sfx.fx('win'), 250); haptic([20, 40, 20]);
  hearts(7);
  pop(S.footHits === 0 && S.edges === 0 ? 'KUSURSUZ!' : 'TAMAM!', T.accent, 40, G - 300);
}
function lose(reason) {
  S.phase = 'lose'; S.phaseT = 0; S.endReason = reason;
  S.bubble = { t: 0, line: reason === 'time' ? 'Geç kaldım!' : 'Yeter!', stay: true };
  setTimeout(() => Sfx.fx('lose'), 250);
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
    sliceShape(HX - s.wTop / 2, y0 - s.y - s.h, s.wTop, s.h, s.col, s.shade, s.grain);
  }
}

function drawLegAndShoe(dropY) {
  if (SH.kind === 'flat') return drawGeta(dropY);
  const seat = stackTopNow() + S.swayY;
  const F = shoeFrame(seat, dropY);
  const A1 = F(...LOC.ankleL), A2 = F(...LOC.ankleR);
  const trousers = SH.leg === 'trousers';
  if (!trousers) drawLeg(A1, A2, LOC.footIn, F, dropY);
  tracePath(LOC.shoe, F);
  const top = F(...LOC.ankleR), bot = F(LS * 0.3, 0);
  const grd = g.createLinearGradient(top.x, top.y, bot.x, bot.y);
  grd.addColorStop(0, S.shoe); grd.addColorStop(1, S.sole);
  paint(grd);
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (SH.lining) {
    tracePath(LOC.lining, F);
    g.lineWidth = 11; g.strokeStyle = T.line; g.stroke();
    g.lineWidth = 6.5; g.strokeStyle = T.lining || '#fbe6c8'; g.stroke();
  }
  if (LOC.seam) { tracePath(LOC.seam, F); g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(); }
  if (LOC.laces) { tracePath(LOC.laces, F); g.lineWidth = 4; g.strokeStyle = T.lining || '#fbe6c8'; g.stroke(); }
  tracePath(LOC.sole, F); g.lineWidth = T.sw + 6; g.strokeStyle = T.soleCol || T.line; g.stroke();
  if (T.shine) { tracePath(LOC.shine, F); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke(); }
  if (trousers) drawTrousers(A1, A2, dropY);
  return { ankle: A2 };
}

function legTop(dropY) { return G + (-40 - G) / K + dropY; }

function drawTrousers(A1, A2, dropY) {
  const AC = { x: (A1.x + A2.x) / 2 - 2, y: (A1.y + A2.y) / 2 - 6 };
  const TP = { x: AC.x - 8, y: legTop(dropY) };
  const ax = TP.x - AC.x, ay = TP.y - AC.y, len = Math.hypot(ax, ay);
  const ux = ax / len, uy = ay / len, px = uy, py = -ux;
  const at = (t, off) => ({ x: AC.x + ax * t + px * off, y: AC.y + ay * t + py * off });
  const prof = [[0, 34, 36], [0.25, 31, 34], [0.6, 33, 36], [1, 38, 40]];
  const front = prof.map(([t, f]) => at(t, f)), back = prof.map(([t, , b]) => at(t, -b)).reverse();
  g.beginPath(); g.moveTo(front[0].x, front[0].y); smoothLine(front); g.lineTo(back[0].x, back[0].y); smoothLine(back); g.closePath();
  paint(T.trousers || '#3d4250');
  g.save(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2.5; g.lineCap = 'round';
  const c1 = at(0.12, 4), c2 = at(0.9, 2); g.beginPath(); g.moveTo(c1.x, c1.y); g.lineTo(c2.x, c2.y); g.stroke();
  const h1 = at(0.04, 30), h2 = at(0.04, -32); g.beginPath(); g.moveTo(h1.x, h1.y); g.lineTo(h2.x, h2.y); g.stroke();
  g.restore();
}

// takunya: düz tahta taban, çıplak ayak ve parmak arası kayış
function drawGeta(dropY) {
  const seat = stackTopNow() + S.swayY;
  const [bx0, bx1, bt] = SH.board;
  const yb = G + dropY - seat;          // tahtanın alt kenarı
  const yt = yb - bt;                   // tahtanın üstü (ayak tabanı)
  const AC = { x: 248, y: yt - 74 };
  const TP = { x: AC.x - 6, y: legTop(dropY) };
  const ax = TP.x - AC.x, ay = TP.y - AC.y, len = Math.hypot(ax, ay);
  const ux = ax / len, uy = ay / len, px = uy, py = -ux;
  const at = (t, off) => ({ x: AC.x + ax * t + px * off, y: AC.y + ay * t + py * off });
  const front = LEG_PROFILE.map(([t, f]) => at(t, f));
  const back = LEG_PROFILE.map(([t, , b]) => at(t, -b)).reverse();
  const P = (x, y) => ({ x, y: yt + y });
  const footPath = () => {
    g.beginPath();
    const a = P(58, 0); g.moveTo(a.x, a.y);
    const b = P(268, 0); g.lineTo(b.x, b.y);
    const c1 = P(282, -6), c2 = P(284, -32), c3 = P(272, -50); g.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, c3.x, c3.y);
    const bl = back[back.length - 1]; g.quadraticCurveTo(bl.x + 4, (bl.y + c3.y) / 2, bl.x, bl.y);
    back.reverse(); smoothLine(back); back.reverse();
    g.lineTo(front[front.length - 1].x, front[front.length - 1].y);
    const fr = front.slice().reverse(); smoothLine(fr);
    const i1 = P(206, -58), i2 = P(150, -44), i3 = P(106, -32); g.bezierCurveTo(i1.x, i1.y, i2.x, i2.y, i3.x, i3.y);
    const t1 = P(88, -28), t2 = P(72, -27), t3 = P(62, -21); g.bezierCurveTo(t1.x, t1.y, t2.x, t2.y, t3.x, t3.y);
    const e1 = P(50, -16), e2 = P(48, -4), e3 = P(58, 0); g.bezierCurveTo(e1.x, e1.y, e2.x, e2.y, e3.x, e3.y);
    g.closePath();
  };
  footPath(); g.fillStyle = T.skin; g.fill();
  g.save(); footPath(); g.clip(); g.lineWidth = 16; g.strokeStyle = T.skinShade || 'rgba(0,0,0,.08)'; footPath(); g.stroke(); g.restore();
  footPath(); if (T.sw > 0) { g.lineWidth = T.sw; g.strokeStyle = T.line; g.lineJoin = 'round'; g.stroke(); }
  // parmak tırnağı ve bilek çizgisi
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(60, yt - 16, 5, 3.5, -0.3, 0, 7); g.fill();
  g.save(); g.strokeStyle = T.skinLine || 'rgba(0,0,0,.25)'; g.lineWidth = 2.5; g.lineCap = 'round';
  const k1 = at(0.16, -6), k2 = at(0.06, -2), k3 = at(0.0, -10); g.beginPath(); g.moveTo(k1.x, k1.y); g.quadraticCurveTo(k2.x, k2.y, k3.x, k3.y); g.stroke();
  g.restore();
  // tahta taban
  rr(bx0, yt, bx1 - bx0, bt, 6); paint(S.shoe, T.sw);
  g.save(); rr(bx0, yt, bx1 - bx0, bt, 6); g.clip(); g.fillStyle = S.sole; g.fillRect(bx0, yb - 5, bx1 - bx0, 6);
  g.strokeStyle = 'rgba(90,50,20,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx0 + 10, yt + 6); g.bezierCurveTo(120, yt + 3, 200, yt + 9, bx1 - 10, yt + 6); g.stroke(); g.restore();
  rr(bx0, yt, bx1 - bx0, bt, 6); g.lineWidth = T.sw; g.strokeStyle = T.line; g.stroke();
  // parmak arası kayış
  const s1 = P(72, -2), sa = P(78, -32), sb = P(106, -48), s2 = P(132, -42), sc = P(142, -30), sd = P(142, -10), s3 = P(138, 1);
  const strap = () => { g.beginPath(); g.moveTo(s1.x, s1.y); g.bezierCurveTo(sa.x, sa.y, sb.x, sb.y, s2.x, s2.y); g.bezierCurveTo(sc.x, sc.y, sd.x, sd.y, s3.x, s3.y); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  strap(); g.lineWidth = 15; g.strokeStyle = T.line; g.stroke();
  strap(); g.lineWidth = 9.5; g.strokeStyle = SH.strap; g.stroke();
  g.fillStyle = 'rgba(255,240,210,.8)';
  for (let i = 0; i < 6; i++) { const t = i / 5; const q = { x: lerp(lerp(s1.x, s2.x, t), sb.x, 0.3 * Math.sin(t * Math.PI)), y: lerp(lerp(s1.y, s2.y, t), sb.y, 0.5 * Math.sin(t * Math.PI)) }; g.beginPath(); g.arc(q.x, q.y, 1.6, 0, 7); g.fill(); }
  return { ankle: at(0, -20) };
}

// gerçekçi bacak: baldır kavisi, ince bilek, diz, ayak üstü (kağıt stilinde sade çizgi)
const LEG_PROFILE = [ // [eksen oranı, ön (kaval) genişlik, arka (baldır) genişlik]
  [0.00, 20, 19], [0.08, 19, 16], [0.20, 20, 25], [0.34, 22, 34], [0.48, 22, 31],
  [0.62, 21, 23], [0.72, 24, 23], [0.86, 29, 30], [1.00, 34, 36],
];
function smoothLine(pts) {
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
    g.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const l = pts[pts.length - 1]; g.lineTo(l.x, l.y);
}
function drawLeg(A1, A2, footIn, F, dropY) {
  const fi = footIn.flatMap(([, ...v]) => { const o = []; for (let i = 0; i < v.length; i += 2) o.push(F(v[i], v[i + 1])); return o; });
  const [V, a1, a2, P, b1, b2, H] = fi; // ayakkabı ağzının biraz içinden geçen çizgi
  const AC = { x: (A1.x + A2.x) / 2 - 2, y: (A1.y + A2.y) / 2 - 26 };
  const TP = { x: AC.x - 6, y: legTop(dropY) };
  const ax = TP.x - AC.x, ay = TP.y - AC.y, len = Math.hypot(ax, ay);
  const ux = ax / len, uy = ay / len, px = uy, py = -ux;
  const at = (t, off) => ({ x: AC.x + ax * t + px * off, y: AC.y + ay * t + py * off });
  const front = LEG_PROFILE.map(([t, f]) => at(t, f));
  const back = LEG_PROFILE.map(([t, , b]) => at(t, -b)).reverse();
  const legPath = () => {
    g.beginPath(); g.moveTo(V.x, V.y);
    const sx = front[0].x - V.x, sy2 = front[0].y - V.y, sl = Math.hypot(sx, sy2) || 1;
    const bulge = clamp(sl * 0.14, 6, 24);
    g.quadraticCurveTo(lerp(V.x, front[0].x, 0.5) + (sy2 / sl) * bulge, lerp(V.y, front[0].y, 0.5) - (sx / sl) * bulge, front[0].x, front[0].y);
    smoothLine(front);
    g.lineTo(back[0].x, back[0].y);
    smoothLine(back);
    const bl = back[back.length - 1];
    g.quadraticCurveTo(bl.x + 3, (bl.y + H.y) / 2, H.x, H.y);
    g.bezierCurveTo(b2.x, b2.y, b1.x, b1.y, P.x, P.y);
    g.bezierCurveTo(a2.x, a2.y, a1.x, a1.y, V.x, V.y);
    g.closePath();
  };
  legPath(); g.fillStyle = T.skin; g.fill();
  // kenar gölgesi (yumuşak hacim)
  g.save(); legPath(); g.clip();
  g.lineWidth = 16; g.strokeStyle = T.skinShade || 'rgba(0,0,0,.08)'; legPath(); g.stroke();
  g.restore();
  legPath(); if (T.sw > 0) { g.lineWidth = T.sw; g.strokeStyle = T.line; g.lineJoin = 'round'; g.stroke(); }
  // bilek kemiği ve aşil çizgileri
  g.save(); g.strokeStyle = T.skinLine || 'rgba(0,0,0,.25)'; g.lineWidth = 2.5; g.lineCap = 'round';
  const k1 = at(0.16, -6), k2 = at(0.06, -2), k3 = at(0.0, -10);
  g.beginPath(); g.moveTo(k1.x, k1.y); g.quadraticCurveTo(k2.x, k2.y, k3.x, k3.y); g.stroke();
  const t1 = at(0.22, -24), t2 = at(0.04, -13);
  g.globalAlpha = 0.6; g.beginPath(); g.moveTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.stroke();
  g.restore();
}

function drawHammer(hY, swing) {
  const al = S.slices.filter((sl) => sl.alive);
  let half = al.length ? al[al.length - 1].wTop / 2 : TOPW / 2;
  for (const sl of al) if (hY >= sl.y && hY < sl.y + sl.h) half = sl.wTop / 2;
  if (SH.kind === 'flat' && hY >= stackTopNow()) half = SH.board[1] - HX - 4;
  const restX = HX + half + 26, contactX = HX + half, railX = HX + Math.max(TOPW, BOTW) / 2 + 66;
  const x = lerp(restX, contactX, swing), y = G - hY;
  if (T.rail) {
    g.save(); g.strokeStyle = T.rail; g.lineWidth = 3; g.setLineDash([2, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(railX, G - HB - S.range - 18); g.lineTo(railX, G); g.stroke(); g.restore();
  }
  g.save(); g.translate(x, y); g.rotate(-0.18 * swing);
  rr(36, -4.5, 64, 9, 4); paint(T.handle, T.sw * 0.7);
  rr(0, -15, 42, 30, T.round); paint(T.head);
  g.beginPath(); g.rect(16, -15, 8, 30); paint(T.band, T.sw * 0.5);
  if (S.combo >= 2) { g.globalAlpha = 0.5; rr(-4, -19, 50, 38, T.round + 3); g.lineWidth = 3; g.strokeStyle = T.accent; g.stroke(); g.globalAlpha = 1; }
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
  const tl = Math.max(0, S.timeLeft), low = tl <= 5 && S.phase !== 'win';
  text('SÜRE', 22, y, 14, T.hudMute, 'left');
  text(String(Math.ceil(tl)), 22, y + 30, 36, low ? T.accent : T.hud, 'left');
  text('HAK', W - 22, y, 14, T.hudMute, 'right');
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.arc(W - 66 + i * 22, y + 26, 8, 0, 7);
    if (i < S.lives) paint(T.accent, Math.max(2, T.sw * 0.6));
    else { g.lineWidth = 2; g.strokeStyle = T.hudMute; g.stroke(); }
  }
  text(String(S.score), 22, y + 66, 20, T.hud, 'left', T.bg, 6);
  if (S.combo >= 2) text(`kombo x${Math.min(4, S.combo)}`, 22, y + 88, 15, T.accent, 'left', T.bg, 5);
  const by = LH - 30 - safeBottom();
  text(`Seviye ${S.L.id} · ${S.name}`, W / 2, by, 17, T.hudMute);
  if (S.L.id <= 2 && S.phase === 'aim' && S.score === 0 && S.footHits === 0) {
    g.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() * 0.006);
    text('Ekrana dokun, çekiç vursun!', W / 2, G + (by - G) / 2, 18, T.hud);
    g.globalAlpha = 1;
  }
}
function drawBanner() {
  const t = S.phaseT, len = S.introLen;
  const a = t < 0.2 ? t / 0.2 : t > len - 0.25 ? (len - t) / 0.25 : 1;
  g.globalAlpha = clamp(a, 0, 1);
  const y = Math.max(170 + safeTop(), G - 330);
  if (S.L.boss) text('PATRON MÜŞTERİ', W / 2, y - 34, 20, T.accent);
  text(`Seviye ${S.L.id}`, W / 2, y, 40, T.hud);
  text(S.name, W / 2, y + 34, 20, T.hudMute);
  g.globalAlpha = 1;
}

function worldTransform() {
  const [ax, sx] = SH.anchor;
  g.translate(W, 0); g.scale(-1, 1); g.translate(sx, G); g.scale(K, K); g.translate(-ax, -G);
}

function render() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = T.bg; g.fillRect(0, 0, cvs.width, cvs.height);
  g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, 0);
  if (!S) return;
  if (S.shake > 0) { const m = S.shake * 18; g.translate(rnd(-m, m), rnd(-m, m)); }
  drawBackground();
  if (T.shadow) { const c = toScreen(SH.kind === 'flat' ? 160 : 170, G); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(c.x, G + 5, 120, 7, 0, 0, 7); g.fill(); }

  g.save();
  let dropY = 0;
  if (S.phase === 'intro') { const k = clamp(S.phaseT / 0.6, 0, 1); dropY = -Math.pow(1 - k, 3) * (G + 60); }
  else if (S.phase === 'lose') {
    const t = S.phaseT;
    if (S.endReason === 'lives') g.translate(-t * 360, -Math.abs(Math.sin(t * 14)) * 14);
    else dropY = -t * t * 900;
  } else if (S.phase === 'win') dropY = -Math.abs(Math.sin(S.phaseT * 9)) * 10 * Math.max(0, 1 - S.phaseT);
  worldTransform(); // burun sağda, çekiç solda
  drawHeel(dropY);
  const { ankle } = drawLegAndShoe(dropY);
  g.restore();

  if (S.phase === 'aim' || S.phase === 'strike') {
    let hY, swing = 0;
    if (S.phase === 'aim') hY = hammerAt(S.phi);
    else { hY = S.strike.hY; const t = S.phaseT; swing = t < 0.05 ? t / 0.05 : t < 0.1 ? 1 : 1 - easeOutBack(clamp((t - 0.1) / (COOLDOWN - 0.1), 0, 1)); }
    g.save(); worldTransform(); drawHammer(hY, swing); g.restore();
  }
  g.save(); worldTransform(); drawParts(); g.restore();
  drawPops(); drawHUD(); drawBubble(toScreen(ankle.x, ankle.y));
  if (S.phase === 'intro') drawBanner();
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
const screens = ['title', 'how', 'levels', 'pause', 'result'];
function hideAll() { screens.forEach((s) => $(s).classList.add('hidden')); }
function show(id) { hideAll(); $(id).classList.remove('hidden'); }
function chapterOf(id) { return CHAPTERS.find((c) => id >= c.levels[0] && id <= c.levels[1]); }
function chapterStars(ch) { let s = 0; for (let i = ch.levels[0]; i <= ch.levels[1]; i++) s += save.stars[i] || 0; return s; }
function chapterUnlocked(ch) {
  const i = CHAPTERS.indexOf(ch); if (i === 0) return true;
  const prev = CHAPTERS[i - 1];
  return chapterStars(prev) >= ch.need && (save.stars[prev.levels[1]] || 0) > 0;
}
function levelUnlocked(id) {
  if (id === 1) return true;
  const ch = chapterOf(id); if (!chapterUnlocked(ch)) return false;
  if (id === ch.levels[0]) return true;
  return (save.stars[id - 1] || 0) > 0;
}
function updateCoins() { document.querySelectorAll('.coinTotal').forEach((el) => (el.textContent = save.coins)); }
function updateMuteLabels() { const l = 'Ses: ' + (Sfx.isMuted() ? 'Kapalı' : 'Açık'); $('muteBtn').textContent = l; $('pMuteBtn').textContent = l; }
function toMenu() { S = null; paused = false; $('pauseBtn').classList.add('hidden'); buildLevels(); show('levels'); }
function buildLevels() {
  updateCoins();
  const list = $('chapterList'); list.innerHTML = '';
  for (const ch of CHAPTERS) {
    const open = chapterUnlocked(ch);
    const div = document.createElement('div'); div.className = 'chapter' + (open ? '' : ' locked');
    const st = chapterStars(ch), max = (ch.levels[1] - ch.levels[0] + 1) * 3;
    const h = document.createElement('h3');
    h.innerHTML = `<span>${ch.id}. ${ch.name}</span><small>${open ? `★ ${st}/${max}` : `Kilitli: önceki bölümden ${ch.need}★`}</small>`;
    div.appendChild(h);
    const grid = document.createElement('div'); grid.className = 'grid';
    for (let i = ch.levels[0]; i <= ch.levels[1]; i++) {
      const L = LEVELS.find((l) => l.id === i), un = levelUnlocked(i), s = save.stars[i] || 0;
      const b = document.createElement('button');
      b.className = 'lv' + (L.boss ? ' boss' : '') + (un ? '' : ' locked');
      b.innerHTML = un ? `${i}<small>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</small>` : `<span class="lock"></span>`;
      if (un) b.onclick = () => { Sfx.unlock(); Sfx.fx('click'); startLevel(i); };
      grid.appendChild(b);
    }
    div.appendChild(grid); list.appendChild(div);
  }
}
function showResult(won) {
  const id = S.L.id;
  $('pauseBtn').classList.add('hidden');
  const starsEl = [...$('resStars').children]; starsEl.forEach((s) => s.classList.remove('on'));
  if (won) {
    const stars = S.footHits === 0 && S.edges === 0 ? 3 : S.footHits === 0 ? 2 : 1;
    const base = 20 + id * 2, comboB = S.maxCombo * 5, timeB = Math.floor(Math.max(0, S.timeLeft)) * 2, cut = S.footHits * 10;
    let total = base + comboB + timeB - cut; if (stars === 3) total *= 2; total = Math.max(5, total);
    save.coins += total; save.stars[id] = Math.max(save.stars[id] || 0, stars); persist();
    $('resTitle').textContent = stars === 3 ? 'Kusursuz topuk!' : 'Ayakkabı hazır!';
    $('resSub').textContent = `${S.name} çok memnun. Skor: ${S.score}`;
    $('resPay').innerHTML =
      `<div><span>Ücret</span><b>${base}</b></div><div><span>Kombo bonusu</span><b>+${comboB}</b></div>` +
      `<div><span>Kalan süre</span><b>+${timeB}</b></div>` +
      (cut ? `<div><span>Bahşiş kesintisi</span><b>−${cut}</b></div>` : '') +
      (stars === 3 ? `<div><span>Kusursuz bonus</span><b>×2</b></div>` : '') +
      `<div class="total"><span>Toplam</span><b>${total} ₺</b></div>`;
    $('resPay').classList.remove('hidden');
    starsEl.forEach((s, i) => { if (i < stars) setTimeout(() => { s.classList.add('on'); Sfx.fx('star', i); }, 250 + i * 280); });
    const next = LEVELS.find((l) => l.id === id + 1);
    $('nextBtn').classList.toggle('hidden', !(next && levelUnlocked(next.id)));
    $('retryBtn').classList.remove('big'); $('retryBtn').classList.add('ghost');
  } else {
    const msg = { lives: ['Müşteri topallayarak gitti', 'Çekiç üç kez ayağa geldi.'], time: ['Süre doldu!', 'Müşteri ayakkabıyı kapıp gitti.'] }[S.endReason];
    $('resTitle').textContent = msg[0]; $('resSub').textContent = msg[1];
    $('resPay').innerHTML = ''; $('resPay').classList.add('hidden');
    $('nextBtn').classList.add('hidden');
    $('retryBtn').classList.add('big'); $('retryBtn').classList.remove('ghost');
  }
  $('resStars').classList.toggle('hidden', !won);
  show('result'); updateCoins();
}
function togglePause(p) {
  if (!S || S.phase === 'win' || S.phase === 'lose') return;
  paused = p; if (p) show('pause'); else { hideAll(); lastNow = performance.now(); }
}

$('playBtn').onclick = () => { Sfx.unlock(); Sfx.fx('click'); toMenu(); };
$('howBtn').onclick = () => { Sfx.unlock(); show('how'); };
$('styleBtn').onclick = () => { Sfx.unlock(); Sfx.fx('click'); save.style = (save.style + 1) % THEMES.length; persist(); applyTheme(); };
document.querySelectorAll('.back').forEach((b) => (b.onclick = () => { Sfx.fx('click'); updateCoins(); show('title'); }));
$('muteBtn').onclick = $('pMuteBtn').onclick = () => { Sfx.unlock(); Sfx.setMuted(!Sfx.isMuted()); updateMuteLabels(); Sfx.fx('click'); };
$('pauseBtn').onclick = (e) => { e.stopPropagation(); Sfx.fx('click'); togglePause(true); };
$('resumeBtn').onclick = () => { Sfx.fx('click'); togglePause(false); };
$('restartBtn').onclick = () => { Sfx.fx('click'); startLevel(S.L.id); };
$('pMenuBtn').onclick = $('rMenuBtn').onclick = () => { Sfx.fx('click'); toMenu(); };
$('retryBtn').onclick = () => { Sfx.fx('click'); startLevel(S.L.id); };
$('nextBtn').onclick = () => { Sfx.fx('click'); startLevel(S.L.id + 1); };
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !paused) togglePause(true); });
addEventListener('pagehide', () => { if (S && !paused) togglePause(true); });

resize(); measureSafe(); applyTheme(); updateCoins(); updateMuteLabels(); show('title');
requestAnimationFrame((t) => { lastNow = t; frame(t); });

window.__heel = { get S() { return S; }, startLevel, strike, hammerAt, phiRate, setStyle(i) { save.style = i; applyTheme(); } };
})();
