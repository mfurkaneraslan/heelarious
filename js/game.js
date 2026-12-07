// Heelarious — oyun çekirdeği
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
const INK = '#2a1b2e';
const LW = 4; // kontur kalınlığı

function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function fillStroke(fill, lw = LW, stroke = INK) {
  g.fillStyle = fill; g.fill();
  if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.stroke(); }
}
function text(t, x, y, size, fill, align = 'center', stroke = INK, sw = 0) {
  g.font = `900 ${size}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Nunito, system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (sw === 0) sw = Math.max(3, size / 6);
  if (sw > 0) { g.lineWidth = sw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(t, x, y); }
  g.fillStyle = fill; g.fillText(t, x, y);
}

// ---------- ekran ölçeği ----------
const W = 400;
let LH = 720, scale = 1, dpr = 1, offX = 0, CY = 460;
const TX = 62;           // ayak ucu (burun) x
const HX = 258;          // topuk yığını x
const TIP = 10;          // topuk ucu yüksekliği

function resize() {
  const w = innerWidth, h = innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  scale = w / W; LH = h / scale;
  if (LH < 660) { LH = 660; scale = h / LH; }
  offX = (w - W * scale) / 2;
  cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
  CY = Math.round(Math.min(LH * 0.64, LH - 230));
  $('rotate').classList.toggle('hidden', !(w > h && h < 500));
}
addEventListener('resize', resize);
resize();

// ---------- kayıt ----------
const save = Object.assign({ stars: {}, coins: 0, losses: {} }, JSON.parse(store.get('heel_save') || '{}'));
const persist = () => store.set('heel_save', JSON.stringify(save));

function chapterOf(id) { return CHAPTERS.find((c) => id >= c.levels[0] && id <= c.levels[1]); }
function chapterStars(ch) { let s = 0; for (let i = ch.levels[0]; i <= ch.levels[1]; i++) s += save.stars[i] || 0; return s; }
function chapterUnlocked(ch) {
  const idx = CHAPTERS.indexOf(ch);
  if (idx === 0) return true;
  const prev = CHAPTERS[idx - 1];
  return chapterStars(prev) >= ch.need && (save.stars[prev.levels[1]] || 0) > 0;
}
function levelUnlocked(id) {
  if (id === 1) return true;
  const ch = chapterOf(id);
  if (!chapterUnlocked(ch)) return false;
  if (id === ch.levels[0]) return true;
  return (save.stars[id - 1] || 0) > 0;
}

// ---------- oyun durumu ----------
let S = null;      // aktif seviye
let paused = false;
let lastNow = performance.now();
const parts = [];  // parçacıklar
const pops = [];   // yazı efektleri

function blockH(type, H) { return H * (type === 'ince' ? 0.5 : type === 'kalin' ? 1.6 : 1); }

function startLevel(id) {
  const L = LEVELS.find((l) => l.id === id);
  const C = CUSTOMERS[L.customer];
  const units = L.blocks.reduce((a, t) => a + blockH(t, 1), 0);
  const H = clamp(250 / units, 26, 56);
  const shoeW = { stiletto: 48, wedge: 66, boot: 58 }[L.shoe];
  let y = TIP;
  const blocks = L.blocks.map((t) => {
    const h = blockH(t, H);
    const b = { type: t, h, base: h, state: 'full', hp: t === 'kalin' ? 2 : 1, y, rest: y, vy: 0, alive: true, crack: 0 };
    y += h; return b;
  });
  const pity = (save.losses[id] || 0) >= 3 ? 1.1 : 1;
  parts.length = 0; pops.length = 0;
  S = {
    L, C, H, W: shoeW, blocks,
    phase: 'intro', phaseT: 0, gameTime: 0,
    timeLeft: L.time, lives: L.lives, balance: C.balance, maxBal: C.balance,
    score: 0, combo: 0, maxCombo: 0, footHits: 0, allPerfect: true, results: [],
    speedMul: 1, pz: L.perfectZone * pity,
    aimStart: 0, target: null,
    sway: { y: 0, v: 0 }, tilt: 0,
    strike: null, hitstop: 0, shake: 0, face: null, endReason: null, lastTick: 99,
    introLen: C.boss ? 2.0 : 1.1, cry: 0,
  };
  paused = false;
  hideAll(); $('pauseBtn').classList.remove('hidden');
}

function layout() {
  let y = TIP;
  for (const b of S.blocks) if (b.alive) { b.rest = y; y += b.h; }
}
function aliveBlocks() { return S.blocks.filter((b) => b.alive); }
function pickTarget() {
  const a = aliveBlocks();
  if (!a.length) return null;
  return S.L.order === 'top_down' ? a[a.length - 1] : a[0];
}
function beginAim() {
  S.target = pickTarget();
  S.phase = 'aim'; S.phaseT = 0; S.aimStart = S.gameTime;
}

// imleç: -1 (alt) .. 1 (üst)
function cursorU(dt) {
  const p = (((dt * S.L.cursorSpeed * S.speedMul) % 1) + 1) % 1;
  if (S.L.cursorEase === 'sine') return -Math.cos(p * Math.PI * 2);
  return p < 0.5 ? -1 + 4 * p : 3 - 4 * p;
}
function gaugeOf(b) {
  const center = b.rest + b.h / 2;
  const R = b.h / 2 + 0.4 * S.H;
  return { center, R };
}
function tiltBias() { return S.tilt * 0.07 * S.H; }
function blockNowCenter(b) { return b.y + b.h / 2 + S.sway.y + tiltBias(); }

// ---------- vuruş ----------
function strike(tEv) {
  const b = S.target;
  const { center, R } = gaugeOf(b);
  const u = cursorU(tEv - S.aimStart);
  const hitH = center + u * R;
  const d = (hitH - blockNowCenter(b)) / b.h;
  const pzh = S.pz / 2, goodh = pzh + 0.2;
  let res;
  if (Math.abs(d) <= pzh) res = 'perfect';
  else if (Math.abs(d) <= goodh) res = 'good';
  else if (Math.abs(d) <= 0.5) res = 'half';
  else res = d > 0 ? 'foot' : 'miss';

  S.results.push(res);
  S.phase = 'strike'; S.phaseT = 0;
  S.strike = { res, hitH, b, done: false };
  const hx = HX + S.W / 2, hy = CY - hitH;

  if (res !== 'perfect') { S.combo = 0; S.allPerfect = false; }

  if (res === 'perfect') {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    const mult = Math.min(4, S.combo);
    S.score += 100 * mult;
    S.balance = Math.min(S.maxBal, S.balance + 3);
    S.hitstop = 0.075;
    haptic(15); Sfx.fx('perfect', S.combo);
    sparks(hx, hy, 16, '#fff27a');
    pop(mult > 1 ? `KUSURSUZ x${mult}` : 'KUSURSUZ!', '#3ddc84', 30);
    hitBlock(b, 'clean');
  } else if (res === 'good') {
    S.score += 50; S.balance -= 5; kick(38);
    haptic(10); Sfx.fx('good');
    sparks(hx, hy, 8, '#ffd23f');
    pop('İYİ', '#ffd23f', 28);
    hitBlock(b, 'clean');
  } else if (res === 'half') {
    S.score += 10; S.balance -= 15; kick(85);
    haptic(30); Sfx.fx('half');
    sparks(hx, hy, 6, '#ff9f1c');
    pop('YARIM', '#ff9f1c', 28);
    hitBlock(b, 'half');
  } else if (res === 'foot') {
    S.lives--; S.footHits++; S.balance -= 25; kick(170);
    S.shake = 0.35; haptic([60, 40, 160]);
    Sfx.fx('bonk'); Sfx.fx('yelp', S.cry);
    S.face = { t: 0, kind: 'ouch', line: S.C.cries[S.cry % S.C.cries.length] };
    S.cry++;
    stars2(hx, hy);
    pop('AYAĞA!', '#ff4f6d', 32);
    if (S.footHits === 2 && S.lives > 0) {
      S.speedMul *= 1.15;
      setTimeout(() => S && pop('Çabuk ol!', '#fff4e0', 26, 70), 350);
    }
  } else {
    S.timeLeft = Math.max(0, S.timeLeft - 1);
    Sfx.fx('miss'); haptic(20);
    dust(hx, CY - 2);
    pop('BOŞA  −1 sn', '#cfd3da', 24);
  }
}

function hitBlock(b, kind) {
  const thickFirst = b.type === 'kalin' && b.hp === 2;
  if (thickFirst) {
    b.hp = 1; b.h /= 2; b.state = 'half'; b.thickChip = true;
    chip(b);
    return;
  }
  if (kind === 'clean') { removeBlock(b); return; }
  // yarım vuruş
  if (b.state === 'full') {
    b.state = 'half'; b.h /= 2; chip(b);
  } else {
    // ince kalmış blokta ikinci yarım vuruş: eğri kırılır, topuk yana yatar
    S.tilt += 1;
    pop('EĞRİ KIRILDI!', '#ff9f1c', 22, 50);
    removeBlock(b);
  }
}

function blockColors(b) {
  return b.type === 'ince' ? ['#b9d3ea', '#8fb2d4'] : b.type === 'kalin' ? ['#a9a2b8', '#857d96'] : ['#cfd3da', '#a7adb8'];
}
function removeBlock(b) {
  b.alive = false;
  const [c1] = blockColors(b);
  parts.push({ kind: 'block', x: HX, y: CY - (b.y + b.h / 2 + S.sway.y), w: S.W, h: b.h, rot: 0,
    vr: rnd(-14, -8), vx: rnd(-520, -380), vy: rnd(-520, -320), life: 1.6, color: c1, half: b.state === 'half' });
  layout();
}
function chip(b) {
  const [c1] = blockColors(b);
  parts.push({ kind: 'block', x: HX - 4, y: CY - (b.y + b.h + S.sway.y), w: S.W * 0.8, h: b.h * 0.9, rot: 0,
    vr: rnd(-10, -6), vx: rnd(-380, -260), vy: rnd(-420, -300), life: 1.4, color: c1, half: true });
  b.crack = 1;
  layout();
}

// ---------- efektler ----------
function kick(v) { S.sway.v += v; }
function sparks(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI * 0.6, Math.PI * 1.4), s = rnd(180, 520);
    parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.25, 0.5), color });
  }
}
function stars2(x, y) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push({ kind: 'star', x, y, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 60, life: 0.8, rot: 0, vr: 8, color: '#ffd23f' });
  }
}
function dust(x, y) {
  for (let i = 0; i < 10; i++) parts.push({ kind: 'dust', x: x + rnd(-10, 10), y, vx: rnd(-120, 120), vy: rnd(-120, -30), life: 0.6, r: rnd(5, 10) });
}
function hearts(x, y, n) {
  for (let i = 0; i < n; i++) parts.push({ kind: 'heart', x: x + rnd(-40, 40), y: y + rnd(-10, 10), vx: rnd(-30, 30), vy: rnd(-160, -90), life: rnd(1, 1.5), s: rnd(0.8, 1.3) });
}
function pop(t, color, size, dy = 0) {
  pops.push({ t, color, size, x: W / 2, y: CY - 300 + dy + (S ? 0 : 0), life: 0.9, age: 0 });
}

// ---------- güncelleme ----------
function update(dt) {
  if (!S) return;
  let wdt = dt;
  if (S.hitstop > 0) { S.hitstop -= dt; wdt = 0; }
  S.gameTime += dt;
  S.phaseT += dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt);
  if (S.face) S.face.t += dt;

  // sallanma: yay-sönümleyici sarkaç
  if (wdt > 0) {
    const w = 2 * Math.PI * 1.5, k = w * w, c = 2 * 0.16 * w;
    let amp = S.C.wobble;
    if (S.balance < 40) amp += 5 + (40 - S.balance) / 40 * 5;
    else if (S.balance < 70) amp += 3;
    if (S.phase === 'intro' || S.phase === 'win' || S.phase === 'lose') amp = 0;
    const F = amp * c * w * Math.sin(w * S.gameTime);
    const steps = Math.ceil(wdt / 0.008);
    const h = wdt / steps;
    for (let i = 0; i < steps; i++) {
      S.sway.v += (-k * S.sway.y - c * S.sway.v + F) * h;
      S.sway.y += S.sway.v * h;
    }
    // düşen bloklar
    for (const b of S.blocks) {
      if (!b.alive) continue;
      if (b.y > b.rest + 0.01) {
        b.vy -= 2800 * wdt; b.y += b.vy * wdt;
        if (b.y <= b.rest) {
          if (b.vy < -250 && b === aliveBlocks().slice(-1)[0]) Sfx.fx('land');
          b.y = b.rest; b.vy = 0;
        }
      } else { b.y = b.rest; b.vy = 0; }
    }
  }

  // parçacıklar
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= wdt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += (p.kind === 'heart' ? 0 : p.kind === 'dust' ? 200 : 1600) * wdt;
    p.x += p.vx * wdt; p.y += p.vy * wdt;
    if (p.rot !== undefined) p.rot += (p.vr || 0) * wdt;
  }
  for (let i = pops.length - 1; i >= 0; i--) { pops[i].age += dt; if (pops[i].age > pops[i].life) pops.splice(i, 1); }

  const ticking = S.phase === 'aim' || S.phase === 'strike';
  if (ticking && wdt > 0) {
    S.timeLeft -= dt;
    if (S.timeLeft <= 5 && Math.ceil(S.timeLeft) !== S.lastTick) { S.lastTick = Math.ceil(S.timeLeft); Sfx.fx('tick'); }
  }

  switch (S.phase) {
    case 'intro':
      if (S.phaseT >= S.introLen) beginAim();
      break;
    case 'aim':
      if (S.timeLeft <= 0) lose('time');
      break;
    case 'strike':
      if (S.phaseT >= 0.26) {
        if (S.balance <= 0) lose('fall');
        else if (S.lives <= 0) lose('lives');
        else if (!aliveBlocks().length) win();
        else if (S.timeLeft <= 0) lose('time');
        else beginAim();
      }
      break;
    case 'win':
      if (S.phaseT > 1.3 && !S.shown) { S.shown = true; showResult(true); }
      break;
    case 'lose':
      if (S.phaseT > 1.1 && !S.shown) { S.shown = true; showResult(false); }
      break;
  }
}

function win() {
  S.phase = 'win'; S.phaseT = 0;
  S.face = { t: 0, kind: 'happy', line: 'Bayıldım!' };
  Sfx.fx('happy'); setTimeout(() => Sfx.fx('win'), 250);
  haptic([20, 40, 20]);
  hearts(150, CY - 220, 8);
  pop('TOPUK TAMAM!', '#3ddc84', 34, 40);
}
function lose(reason) {
  S.phase = 'lose'; S.phaseT = 0; S.endReason = reason;
  S.face = { t: 0, kind: reason === 'time' ? 'annoyed' : 'ouch', line: reason === 'time' ? 'Geç kaldım!' : reason === 'fall' ? 'Aaaah!' : 'Yeter!' };
  if (reason === 'fall') { Sfx.fx('yelp', 2); haptic([100, 50, 200]); S.shake = 0.4; }
  setTimeout(() => Sfx.fx('lose'), 300);
}

// ---------- çizim ----------
function drawBackground() {
  // duvar
  g.fillStyle = '#2f5d62'; g.fillRect(-offX / scale - 2, 0, W + offX * 2 / scale + 4, CY);
  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let x = -offX / scale - 40; x < W + offX / scale + 40; x += 44) g.fillRect(x, 0, 18, CY);
  // raf ve kutular
  const sy = CY - 330;
  if (sy > 40) {
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(14, sy + 12, 150, 8);
    rr(10, sy, 160, 10, 3); fillStroke('#c98a4b', 3);
    const boxes = [['#ff7eb6', 44], ['#ffd23f', 36], ['#55c4a8', 40]];
    let bx = 20;
    for (const [c, w] of boxes) { rr(bx, sy - 26, w, 26, 3); fillStroke(c, 3); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(bx + 3, sy - 15, w - 6, 3); bx += w + 6; }
  }
  // ayna/poster
  const py = 150 + safeTop();
  if (CY - py > 330) {
    rr(300, py - 60, 82, 98, 12); fillStroke('#fff4e0', 3);
    g.save(); g.translate(341, py - 10); g.rotate(-0.2);
    g.beginPath(); g.moveTo(-26, 16); g.quadraticCurveTo(-4, 10, 10, -14); g.lineTo(22, -18); g.lineTo(20, 22); g.lineTo(16, 22); g.lineTo(14, 2); g.quadraticCurveTo(0, 22, -26, 22); g.closePath();
    fillStroke('#ff4f6d', 3); g.restore();
    text('TAMİR', 341, py + 26, 14, '#2a1b2e', 'center', '#fff4e0', -1);
  }
  // tezgâh
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(-offX / scale - 2, CY - 4, W + offX * 2 / scale + 4, 4);
  g.beginPath(); g.rect(-offX / scale - 10, CY, W + offX * 2 / scale + 20, 16); fillStroke('#e0a565', LW);
  g.beginPath(); g.rect(-offX / scale - 10, CY + 16, W + offX * 2 / scale + 20, 46); fillStroke('#9a5b33', LW);
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3;
  for (let x = 20; x < W; x += 70) { g.beginPath(); g.moveTo(x, CY + 22); g.lineTo(x, CY + 56); g.stroke(); }
  // alt panel
  g.fillStyle = '#3b2433'; g.fillRect(-offX / scale - 2, CY + 62, W + offX * 2 / scale + 4, LH - CY);
  g.fillStyle = 'rgba(255,255,255,0.04)';
  for (let x = -40; x < W + 40; x += 28) { g.beginPath(); g.arc(x, CY + 62 + ((x / 28) % 2 ? 20 : 40), 6, 0, Math.PI * 2); g.fill(); }
}

// yığın dönüşümü: taban merkezi (HX, CY) etrafında
function stackFrame() {
  const ang = (S.tilt ? 0.06 * S.tilt : 0) - S.sway.y * 0.0035;
  return { ox: HX, oy: CY - S.sway.y, ang };
}
function toScreen(f, lx, ly) {
  const c = Math.cos(f.ang), s = Math.sin(f.ang);
  return { x: f.ox + lx * c - ly * s, y: f.oy + lx * s + ly * c };
}

function drawStack(f, aimB) {
  g.save(); g.translate(f.ox, f.oy); g.rotate(f.ang);
  const w = S.W;
  // topuk ucu
  rr(-w * 0.36, -TIP, w * 0.72, TIP + 2, 3); fillStroke('#3a2a3f', 3);
  for (const b of S.blocks) {
    if (!b.alive) continue;
    const [c1, c2] = blockColors(b);
    const target = b === aimB;
    const y = -(b.y + b.h);
    g.globalAlpha = target || !aimB ? 1 : 0.72;
    if (b.state === 'half') {
      // kırık üst kenar
      g.beginPath();
      g.moveTo(-w / 2, y + b.h);
      g.lineTo(-w / 2, y + 3);
      const n = 5;
      for (let i = 1; i <= n; i++) g.lineTo(-w / 2 + (w * i) / n, y + (i % 2 ? 0 : 5));
      g.lineTo(w / 2, y + b.h);
      g.closePath();
    } else rr(-w / 2, y, w, b.h, 4);
    fillStroke(target ? lightColor(c1) : c1, 3);
    // gölge çizgisi
    g.fillStyle = c2; g.fillRect(-w / 2 + 3, y + b.h - Math.min(6, b.h * 0.25), w - 6, Math.min(4, b.h * 0.2));
    if (b.type === 'kalin' && b.hp === 2) { g.strokeStyle = 'rgba(42,27,46,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w / 2 + 4, y + b.h / 2); g.lineTo(w / 2 - 4, y + b.h / 2); g.stroke(); dots(w, y, b.h); }
    if (b.type === 'ince') { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-w / 2 + 4, y + 3, w - 8, 2); }
    if (target) {
      g.globalAlpha = 0.65 + 0.35 * Math.sin(perfNow() * 0.012);
      rr(-w / 2 - 4, y - 3, w + 8, b.h + 6, 6);
      g.lineWidth = 3; g.strokeStyle = '#fff27a'; g.stroke();
    }
    g.globalAlpha = 1;
  }
  g.restore();
}
function dots(w, y, h) { g.fillStyle = 'rgba(42,27,46,.45)'; for (const sx of [-1, 1]) for (const sy of [0.25, 0.75]) { g.beginPath(); g.arc(sx * (w / 2 - 7), y + h * sy, 2, 0, 7); g.fill(); } }
function lightColor(c) { return c === '#cfd3da' ? '#f1f3f7' : c === '#b9d3ea' ? '#dcecfb' : '#cdc6dc'; }

function stackTop() {
  const a = aliveBlocks();
  if (!a.length) return TIP;
  let top = TIP;
  for (const b of a) top = Math.max(top, b.y + b.h);
  return top;
}

// ayak + ayakkabı + bacak
function drawFoot(f, dropY) {
  const seat = toScreen(f, 0, -stackTop());
  const toe = { x: TX, y: CY - Math.max(0, S.sway.y * 0.15) };
  const dx = seat.x - toe.x, dy = seat.y - toe.y;
  const L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
  const C = S.C, shoe = S.L.shoe;
  const loc = (lx, ly) => ({ x: toe.x + lx * Math.cos(ang) - ly * Math.sin(ang), y: toe.y + lx * Math.sin(ang) + ly * Math.cos(ang) });
  const ankle = shoe === 'boot' ? loc(L * 0.66, -40) : loc(L * 0.8, -40);
  const top = { x: ankle.x + 36, y: -30 + dropY * 0 };
  // bacak
  const legColor = shoe === 'boot' ? C.outfit : C.skin;
  drawLeg(ankle, top, legColor, C);
  // ayakkabı yerel çerçevesinde
  g.save(); g.translate(toe.x, toe.y); g.rotate(ang);
  // ayağın üstü (deri)
  if (shoe !== 'boot') {
    g.beginPath();
    g.moveTo(L * 0.15, -14); g.quadraticCurveTo(L * 0.45, -44, L * 0.78, -60);
    g.lineTo(L * 0.98, -50); g.lineTo(L * 0.95, -10); g.closePath();
    fillStroke(C.skin, LW);
  }
  if (shoe === 'stiletto') {
    g.beginPath();
    g.moveTo(-4, 4); g.quadraticCurveTo(-16, -14, 10, -24);
    g.quadraticCurveTo(L * 0.3, -34, L * 0.46, -30);
    g.quadraticCurveTo(L * 0.62, -18, L * 0.8, -30);
    g.lineTo(L * 0.98, -40); g.quadraticCurveTo(L + 8, -18, L + 2, 4);
    g.quadraticCurveTo(L * 0.55, 0, 6, 6); g.closePath();
    fillStroke('#ff4f6d', LW);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(L * 0.18, -18, 14, 4, -0.2, 0, 7); g.fill();
    g.beginPath(); g.moveTo(4, 6); g.quadraticCurveTo(L * 0.55, 2, L + 2, 6); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  } else if (shoe === 'wedge') {
    // taban (mantar)
    g.beginPath(); g.moveTo(-6, 6); g.quadraticCurveTo(-10, -4, 0, -8); g.lineTo(L + 4, -8); g.lineTo(L + 4, 6); g.closePath();
    fillStroke('#d9a066', LW);
    g.strokeStyle = 'rgba(42,27,46,.25)'; g.lineWidth = 2;
    for (let x = 10; x < L; x += 12) { g.beginPath(); g.moveTo(x, -6); g.lineTo(x - 4, 4); g.stroke(); }
    // kayışlar
    for (const [a, b2, w2] of [[0.12, 0.26, 14], [0.42, 0.5, 12], [0.8, 0.95, 12]]) {
      g.beginPath(); g.moveTo(L * a, -6); g.quadraticCurveTo(L * (a + b2) / 2, -48 - w2, L * b2, -6);
      g.lineWidth = w2; g.strokeStyle = INK; g.stroke(); g.lineWidth = w2 - 7; g.strokeStyle = '#ffd23f'; g.stroke();
    }
    // ayak parmakları
    g.fillStyle = C.skin; g.strokeStyle = INK; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(4 + i * 9, -14 + i * 2, 6, 7, 0, 0, 7); g.fill(); g.stroke(); }
  } else {
    // çizme
    g.beginPath();
    g.moveTo(-6, 4); g.quadraticCurveTo(-18, -18, 12, -28);
    g.quadraticCurveTo(L * 0.4, -40, L * 0.56, -50);
    g.lineTo(L * 1.0, -46); g.quadraticCurveTo(L + 8, -20, L + 2, 4);
    g.quadraticCurveTo(L * 0.55, 0, 6, 6); g.closePath();
    fillStroke('#8a5530', LW);
    g.strokeStyle = '#f0c27a'; g.lineWidth = 2; g.setLineDash([5, 5]);
    g.beginPath(); g.moveTo(12, -18); g.quadraticCurveTo(L * 0.35, -30, L * 0.55, -52); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(4, 6); g.quadraticCurveTo(L * 0.55, 2, L + 2, 6); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  }
  g.restore();
  if (shoe === 'boot') drawBootShaft(ankle, top);
}

function legPoints(ankle, top) {
  const ax = top.x - ankle.x, ay = top.y - ankle.y, len = Math.hypot(ax, ay);
  const ux = ax / len, uy = ay / len, px = -uy, py = ux; // dik
  const at = (t, w) => [{ x: ankle.x + ax * t + px * w, y: ankle.y + ay * t + py * w }, { x: ankle.x + ax * t - px * w, y: ankle.y + ay * t - py * w }];
  return { at, len };
}
function drawLeg(ankle, top, color, C) {
  const { at, len } = legPoints(ankle, top);
  const prof = [[-0.06, 22], [0.08, 17], [0.35, 30], [0.62, 26], [0.75, 23], [1.05, 34]];
  const A = prof.map(([t, w]) => at(t, w)[0]), B = prof.map(([t, w]) => at(t, w)[1]);
  g.beginPath(); g.moveTo(A[0].x, A[0].y);
  for (let i = 1; i < A.length - 1; i++) { const mx = (A[i].x + A[i + 1].x) / 2, my = (A[i].y + A[i + 1].y) / 2; g.quadraticCurveTo(A[i].x, A[i].y, mx, my); }
  g.lineTo(A[A.length - 1].x, A[A.length - 1].y); g.lineTo(B[B.length - 1].x, B[B.length - 1].y);
  for (let i = B.length - 2; i > 0; i--) { const mx = (B[i].x + B[i - 1].x) / 2, my = (B[i].y + B[i - 1].y) / 2; g.quadraticCurveTo(B[i].x, B[i].y, mx, my); }
  g.lineTo(B[0].x, B[0].y); g.closePath();
  fillStroke(color, LW);
  // diz kapağı çizgisi
  const k = at(0.72, 0)[0];
  g.strokeStyle = 'rgba(42,27,46,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(k.x + 4, k.y, 10, -0.6, 0.9); g.stroke();
  // etek / kıyafet
  if (S.L.shoe === 'boot') {
    // kot dikişi
    g.strokeStyle = '#f0c27a'; g.lineWidth = 2; g.setLineDash([5, 5]);
    const s1 = at(0.15, -12)[0], s2 = at(1, -18)[0];
    g.beginPath(); g.moveTo(s1.x, s1.y); g.lineTo(s2.x, s2.y); g.stroke(); g.setLineDash([]);
    if (C === CUSTOMERS.kemal) return;
  }
  const h0 = at(0.86, 0)[0];
  const span = 120;
  g.beginPath(); g.moveTo(h0.x - span / 2 - 10, -10); g.lineTo(h0.x + span / 2 + 10, -10);
  const n = 6, step = (span + 20) / n;
  g.lineTo(h0.x + span / 2 + 10, h0.y - 6);
  for (let i = n; i > 0; i--) {
    const x0 = h0.x - span / 2 - 10 + step * i;
    g.quadraticCurveTo(x0 - step / 2, h0.y + 18 + (i % 2) * 4, x0 - step, h0.y - 6);
  }
  g.closePath();
  fillStroke(C.outfit, LW);
  g.fillStyle = C.outfit2;
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(h0.x - 50 + i * 17, h0.y - 22 - (i % 2) * 14, 4, 0, 7); g.fill(); }
}
function drawBootShaft(ankle, top) {
  const { at } = legPoints(ankle, top);
  const prof = [[-0.12, 24], [0.3, 29], [0.4, 31]];
  const A = prof.map(([t, w]) => at(t, w)[0]), B = prof.map(([t, w]) => at(t, w)[1]);
  g.beginPath(); g.moveTo(A[0].x, A[0].y); g.lineTo(A[1].x, A[1].y); g.lineTo(A[2].x, A[2].y);
  g.lineTo(B[2].x, B[2].y); g.lineTo(B[1].x, B[1].y); g.lineTo(B[0].x, B[0].y); g.closePath();
  fillStroke('#8a5530', LW);
  const m = at(0.2, 0)[0];
  g.fillStyle = '#ffd23f'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 5 : 11; g.lineTo(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
}

// gösterge ve çekiç
function drawGauge(b, cursorH) {
  const { center, R } = gaugeOf(b);
  const gx = HX + S.W / 2 + 20;
  const top = CY - (center + R), bot = CY - (center - R);
  const bc = CY - blockNowCenter(b);
  const pzh = (S.pz / 2) * b.h, goodh = pzh + 0.2 * b.h, halfh = 0.5 * b.h;
  g.save();
  rr(gx - 14, top - 4, 28, bot - top + 8, 10); fillStroke('#3b2433', 3);
  g.beginPath(); g.rect(gx - 20, top, 40, bot - top); g.clip();
  // bölgeler: farklı kalınlık (renk körleri için)
  const band = (hh, w, c) => { g.fillStyle = c; g.fillRect(gx - w / 2, bc - hh, w, hh * 2); };
  band(R * 3, 8, '#ff4f6d');
  band(halfh, 14, '#ff9f1c');
  band(goodh, 19, '#ffd23f');
  band(pzh, 24, '#3ddc84');
  g.restore();
  // imleç
  const cy = CY - cursorH;
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([4, 4]);
  g.beginPath(); g.moveTo(HX + S.W / 2 + 2, cy); g.lineTo(gx - 10, cy); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(gx - 17, cy); g.lineTo(gx + 17, cy); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke();
}

function drawHammer(y, swing, glow) {
  const restX = HX + S.W / 2 + 76;
  const contactX = HX + S.W / 2 + 30;
  const hx = lerp(restX, contactX, swing);
  const rot = -0.25 * swing;
  g.save(); g.translate(hx, y); g.rotate(rot);
  // sap
  g.beginPath(); g.moveTo(14, -5); g.lineTo(150, 70); g.lineTo(144, 80); g.lineTo(8, 5); g.closePath();
  fillStroke('#c98a4b', LW);
  if (glow > 0) { g.shadowColor = '#fff27a'; g.shadowBlur = 16 + glow * 10; }
  rr(-30, -21, 60, 42, 10); fillStroke(glow > 0 ? '#5ee6d8' : '#2ec4b6', LW);
  g.shadowBlur = 0;
  g.fillStyle = '#ffd23f'; g.fillRect(-6, -19, 12, 38); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(-6, -19, 12, 38);
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-20, -12, 10, 6);
  g.restore();
}

function drawParts() {
  for (const p of parts) {
    const a = clamp(p.life * 2, 0, 1);
    g.globalAlpha = a;
    if (p.kind === 'block') {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
      rr(-p.w / 2, -p.h / 2, p.w, p.h, 3); fillStroke(p.color, 3); g.restore();
    } else if (p.kind === 'spark') {
      g.strokeStyle = p.color; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
    } else if (p.kind === 'star') {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); starPath(0, 0, 10, 4.5); fillStroke(p.color, 2.5); g.restore();
    } else if (p.kind === 'dust') {
      g.fillStyle = 'rgba(240,220,200,.8)'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.5 - p.life), 0, 7); g.fill();
    } else if (p.kind === 'heart') {
      heart(p.x, p.y, 12 * p.s, '#ff4f6d');
    }
    g.globalAlpha = 1;
  }
}
function starPath(x, y, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr2 = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); }
function heart(x, y, s, c, stroke = true) {
  g.beginPath(); g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  g.closePath(); fillStroke(c, stroke ? 3 : 0);
}

function drawPops() {
  for (const p of pops) {
    const t = p.age / p.life;
    const s = t < 0.15 ? easeOutBack(t / 0.15) : 1;
    g.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
    g.save(); g.translate(p.x, p.y - t * 30); g.scale(s, s);
    text(p.t, 0, 0, p.size, p.color);
    g.restore(); g.globalAlpha = 1;
  }
}

function drawFace() {
  const F = S.face; if (!F) return;
  const dur = F.kind === 'happy' ? 99 : 1.1;
  if (F.t > dur) { S.face = null; return; }
  const s = F.t < 0.18 ? easeOutBack(F.t / 0.18) : F.t > dur - 0.15 ? (dur - F.t) / 0.15 : 1;
  const C = S.C;
  const x = 74, y = 140;
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(F.t * 30) * (F.kind === 'ouch' ? 0.08 : 0.02));
  // saç arka
  g.beginPath(); g.arc(0, -4, 48, 0, Math.PI * 2); fillStroke(C.hair, LW);
  // yüz
  g.beginPath(); g.ellipse(0, 6, 36, 40, 0, 0, Math.PI * 2); fillStroke(C.skin, LW);
  // perçem
  g.beginPath(); g.moveTo(-38, -4); g.quadraticCurveTo(-30, -44, 10, -40); g.quadraticCurveTo(38, -36, 38, -4); g.quadraticCurveTo(10, -24, -38, -4);
  fillStroke(C.hair, 3);
  if (C === CUSTOMERS.kemal) { // şapka
    g.beginPath(); g.ellipse(0, -34, 62, 12, 0, 0, 7); fillStroke('#8a5530', LW);
    rr(-30, -70, 60, 38, 12); fillStroke('#8a5530', LW);
  } else if (C === CUSTOMERS.gala) { // taç
    g.beginPath(); g.moveTo(-22, -40); g.lineTo(-16, -62); g.lineTo(-6, -46); g.lineTo(0, -66); g.lineTo(6, -46); g.lineTo(16, -62); g.lineTo(22, -40); g.closePath(); fillStroke('#ffd23f', 3);
  }
  g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round';
  if (F.kind === 'ouch') {
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 15 - 7, -2); g.lineTo(sx * 15 + 7, 6); g.moveTo(sx * 15 + 7, -2); g.lineTo(sx * 15 - 7, 6); g.stroke(); }
    g.beginPath(); g.ellipse(0, 26, 12, 15, 0, 0, 7); fillStroke('#7a1f3d', 3);
    g.fillStyle = '#7fd4ff'; g.beginPath(); g.ellipse(30, 0, 4, 7, 0, 0, 7); g.fill();
  } else if (F.kind === 'happy') {
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 15, 4, 7, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.beginPath(); g.arc(0, 18, 14, 0.1, Math.PI - 0.1); fillStroke('#7a1f3d', 3);
    g.fillStyle = 'rgba(255,79,109,.35)'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 24, 16, 7, 0, 7); g.fill(); }
  } else {
    for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 15 - 8, 2); g.lineTo(sx * 15 + 8, 2); g.stroke(); g.beginPath(); g.moveTo(sx * 24, -10); g.lineTo(sx * 8, -6); g.stroke(); }
    g.beginPath(); g.moveTo(-10, 28); g.quadraticCurveTo(0, 20, 10, 28); g.stroke();
  }
  g.lineCap = 'butt';
  g.restore();
  // konuşma balonu
  if (s > 0.5) {
    g.save(); g.translate(x + 58, y - 52);
    g.font = '900 20px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
    const tw = g.measureText(F.line).width + 22;
    rr(0, -18, tw, 36, 14); fillStroke('#fff', 3);
    g.beginPath(); g.moveTo(10, 14); g.lineTo(-8, 30); g.lineTo(24, 16); fillStroke('#fff', 0);
    g.beginPath(); g.moveTo(10, 17); g.lineTo(-8, 30); g.lineTo(24, 18); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
    text(F.line, tw / 2, 1, 20, INK, 'center', INK, -1);
    g.restore();
  }
}

function drawHUD() {
  // üst: seviye ve süre
  const ty = 30 + safeTop();
  rr(10, ty - 18, 120, 36, 12); fillStroke('#fff4e0', 3);
  text(`Seviye ${S.L.id}`, 70, ty + 1, 18, INK, 'center', INK, -1);
  const tl = Math.max(0, S.timeLeft);
  const low = tl <= 5 && S.phase !== 'win';
  const pulse = low ? 1 + 0.08 * Math.sin(perfNow() * 0.02) : 1;
  g.save(); g.translate(166, ty); g.scale(pulse, pulse);
  g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); fillStroke(low ? '#ff4f6d' : '#fff4e0', 3);
  g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (tl / S.L.time)); g.closePath();
  g.fillStyle = low ? 'rgba(255,255,255,.35)' : 'rgba(46,196,182,.35)'; g.fill();
  text(String(Math.ceil(tl)), 0, 1, 22, low ? '#fff' : INK, 'center', INK, low ? 4 : -1);
  g.restore();

  // alt panel
  const py = CY + 86;
  text('DENGE', 22, py, 15, '#fff4e0', 'left', INK, 3);
  const bw = 170, bx = 90;
  rr(bx, py - 11, bw, 22, 11); fillStroke('#2a1b2e', 3);
  const bal = clamp(S.balance / S.maxBal, 0, 1);
  if (bal > 0) { rr(bx + 3, py - 8, (bw - 6) * bal, 16, 8); g.fillStyle = S.balance > 70 ? '#3ddc84' : S.balance > 40 ? '#ffd23f' : '#ff4f6d'; g.fill(); }
  for (let i = 0; i < S.L.lives; i++) heart(296 + i * 34, py + 1, 12, i < S.lives ? '#ff4f6d' : '#5a4458');
  // skor & kombo
  const sy = py + 38;
  text(`${S.score}`, 22, sy, 24, '#ffd23f', 'left', INK, 5);
  if (S.combo >= 2) text(`KOMBO x${Math.min(4, S.combo)}`, W - 22, sy, 20, '#3ddc84', 'right', INK, 5);
  // dokunma alanı
  const tapTop = sy + 30, tapH = Math.min(110, LH - tapTop - 18 - safeBottom());
  if (tapH > 44) {
    const active = S.phase === 'aim';
    const pr = active ? 1 + 0.03 * Math.sin(perfNow() * 0.008) : 1;
    g.save(); g.translate(W / 2, tapTop + tapH / 2); g.scale(pr, pr);
    rr(-150, -tapH / 2, 300, tapH, 26);
    g.fillStyle = active ? 'rgba(255,244,224,.10)' : 'rgba(255,244,224,.04)'; g.fill();
    g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,244,224,.35)'; g.stroke(); g.setLineDash([]);
    text(active ? 'DOKUN = VUR!' : '...', 0, 2, 24, active ? '#fff4e0' : 'rgba(255,244,224,.4)', 'center', INK, active ? 5 : -1);
    g.restore();
  }
}
let _safeTop = 0, _safeBot = 0;
function measureSafe() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden';
  document.body.appendChild(d);
  const cs = getComputedStyle(d);
  _safeTop = parseFloat(cs.paddingTop) || 0; _safeBot = parseFloat(cs.paddingBottom) || 0;
  d.remove();
}
const safeTop = () => _safeTop / scale;
const safeBottom = () => _safeBot / scale;

function drawBanner() {
  const t = S.phaseT, len = S.introLen;
  const a = t < 0.2 ? t / 0.2 : t > len - 0.25 ? (len - t) / 0.25 : 1;
  g.globalAlpha = clamp(a, 0, 1);
  const y = CY - 300;
  g.fillStyle = 'rgba(42,27,46,.75)'; g.fillRect(-offX / scale, y - 46, W + offX * 2 / scale, S.C.boss ? 120 : 92);
  if (S.C.boss) {
    text('PATRON MÜŞTERİ!', W / 2, y - 18, 30, '#ffd23f');
    text(S.C.name, W / 2, y + 16, 24, '#fff4e0');
    text(S.C.intro, W / 2, y + 46, 16, '#ff9f1c', 'center', INK, 3);
  } else {
    text(`Seviye ${S.L.id}`, W / 2, y - 14, 32, '#ffd23f');
    text(S.C.name, W / 2, y + 22, 20, '#fff4e0');
  }
  g.globalAlpha = 1;
}

const perfNow = () => performance.now();

function render() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#3b2433'; g.fillRect(0, 0, cvs.width, cvs.height);
  const sc = dpr * scale;
  g.setTransform(sc, 0, 0, sc, dpr * offX, 0);
  if (!S) { drawIdle(); return; }
  if (S.shake > 0) { const m = S.shake * 22; g.translate(rnd(-m, m), rnd(-m, m)); }
  drawBackground();

  // ayak grubu (giriş / bitiş animasyonları)
  g.save();
  let dropY = 0;
  if (S.phase === 'intro') {
    const k = clamp(S.phaseT / 0.7, 0, 1);
    dropY = -(1 - (1 - Math.pow(1 - k, 3))) * (CY + 100) - Math.sin(clamp((S.phaseT - 0.7) / 0.25, 0, 1) * Math.PI) * 10;
    g.translate(0, dropY);
  } else if (S.phase === 'lose') {
    const t = S.phaseT;
    if (S.endReason === 'fall') { g.translate(TX, CY); g.rotate(-t * t * 1.6); g.translate(-TX + t * 60, -CY + t * t * 500); }
    else if (S.endReason === 'lives') { g.translate(t * 380, -Math.abs(Math.sin(t * 14)) * 18); }
    else { g.translate(0, -t * t * 900); }
  } else if (S.phase === 'win') {
    const t = S.phaseT;
    g.translate(0, -Math.abs(Math.sin(t * 8)) * 8 * Math.max(0, 1 - t));
  }
  const f = stackFrame();
  const aiming = S.phase === 'aim' || S.phase === 'strike';
  const tB = aiming ? S.target : null;
  drawStack(f, tB);
  drawFoot(f, dropY);
  g.restore();

  // gösterge & çekiç
  if (aiming && S.target) {
    let cursorH, swing = 0;
    if (S.phase === 'aim') {
      const { center, R } = gaugeOf(S.target);
      cursorH = center + cursorU(S.gameTime - S.aimStart) * R;
      if (S.target.alive) drawGauge(S.target, cursorH);
    } else {
      cursorH = S.strike.hitH;
      const t = S.phaseT;
      swing = t < 0.05 ? t / 0.05 : t < 0.12 ? 1 : Math.max(0, 1 - (t - 0.12) / 0.14);
      if (S.strike.res === 'miss') cursorH = Math.max(cursorH, 4);
      if (S.strike.res === 'foot') cursorH = Math.max(cursorH, stackTop() + S.sway.y + 18);
    }
    drawHammer(CY - cursorH, swing, S.combo >= 2 ? Math.min(S.combo, 4) / 4 : 0);
  }
  drawParts();
  drawPops();
  drawHUD();
  drawFace();
  if (S.phase === 'intro') drawBanner();
}

function drawIdle() {
  g.fillStyle = '#2f5d62'; g.fillRect(-offX / scale, 0, W + offX * 2 / scale, LH);
}

// ---------- döngü ----------
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (!paused) update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------- giriş ----------
function evTime(e) {
  let ts = e.timeStamp;
  const now = performance.now();
  if (!(ts > 0) || Math.abs(ts - now) > 1000) ts = now;
  return S.gameTime + (ts - lastNow) / 1000;
}
function onTap(e) {
  e.preventDefault();
  Sfx.unlock();
  if (!S || paused) return;
  if (S.phase !== 'aim' || !S.target) return;
  const t = clamp(evTime(e), S.aimStart, S.gameTime + 0.05);
  strike(t);
}
cvs.addEventListener('pointerdown', onTap, { passive: false });
addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    if (S && S.phase === 'aim' && !paused) { e.preventDefault(); Sfx.unlock(); strike(S.gameTime + (performance.now() - lastNow) / 1000); }
  } else if (e.code === 'Escape' && S) togglePause(!paused);
});
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------- menüler ----------
const screens = ['title', 'how', 'levels', 'pause', 'result'];
function hideAll() { screens.forEach((s) => $(s).classList.add('hidden')); }
function show(id) { hideAll(); $(id).classList.remove('hidden'); }

function updateCoins() {
  $('coinTotal').textContent = save.coins;
  document.querySelectorAll('.coinTotal2').forEach((el) => (el.textContent = save.coins));
}
function updateMuteLabels() {
  const l = 'Ses: ' + (Sfx.isMuted() ? 'Kapalı' : 'Açık');
  $('muteBtn').textContent = l; $('pMuteBtn').textContent = l;
}
function toMenu() {
  S = null; paused = false; $('pauseBtn').classList.add('hidden');
  buildLevels(); show('levels');
}
function buildLevels() {
  updateCoins();
  const list = $('chapterList'); list.innerHTML = '';
  for (const ch of CHAPTERS) {
    const open = chapterUnlocked(ch);
    const div = document.createElement('div');
    div.className = 'chapter' + (open ? '' : ' locked');
    const st = chapterStars(ch), max = (ch.levels[1] - ch.levels[0] + 1) * 3;
    div.innerHTML = `<h3><span>${ch.id}. ${ch.name}</span><small>${open ? `★ ${st}/${max}` : `🔒 Önceki bölümden ${ch.need}★`}</small></h3>`;
    const grid = document.createElement('div'); grid.className = 'grid';
    for (let i = ch.levels[0]; i <= ch.levels[1]; i++) {
      const L = LEVELS.find((l) => l.id === i);
      const b = document.createElement('button');
      const un = levelUnlocked(i);
      const s = save.stars[i] || 0;
      b.className = 'lv' + (L.boss ? ' boss' : '') + (un ? '' : ' locked');
      b.innerHTML = un ? `${i}<small>${'★'.repeat(s)}${'☆'.repeat(3 - s)}</small>` : `🔒<small></small>`;
      if (un) b.onclick = () => { Sfx.unlock(); Sfx.fx('click'); startLevel(i); };
      grid.appendChild(b);
    }
    div.appendChild(grid); list.appendChild(div);
  }
}

function showResult(won) {
  const id = S.L.id;
  $('pauseBtn').classList.add('hidden');
  const starsEl = [...$('resStars').children];
  starsEl.forEach((s) => s.classList.remove('on'));
  if (won) {
    const stars = S.allPerfect && S.footHits === 0 ? 3 : S.footHits === 0 ? 2 : 1;
    const base = 20 + id * 2, comboB = S.maxCombo * 5, timeB = Math.floor(Math.max(0, S.timeLeft)) * 2, tipCut = S.footHits * 10;
    let total = base + comboB + timeB - tipCut;
    if (stars === 3) total *= 2;
    total = Math.max(5, total);
    save.coins += total;
    save.stars[id] = Math.max(save.stars[id] || 0, stars);
    save.losses[id] = 0;
    persist();
    $('resTitle').textContent = stars === 3 ? 'Kusursuz topuk!' : 'Topuk tamam!';
    $('resSub').textContent = `${S.C.name} çok memnun. Skor: ${S.score}`;
    $('resPay').innerHTML =
      `<div><span>Ücret</span><b>${base}</b></div>` +
      `<div><span>Kombo bonusu</span><b>+${comboB}</b></div>` +
      `<div><span>Kalan süre</span><b>+${timeB}</b></div>` +
      (tipCut ? `<div><span>Bahşiş kesintisi</span><b>−${tipCut}</b></div>` : '') +
      (stars === 3 ? `<div><span>Kusursuz bitiriş</span><b>×2</b></div>` : '') +
      `<div class="total"><span>Toplam</span><b>${total} ●</b></div>`;
    $('resPay').classList.remove('hidden');
    starsEl.forEach((s, i) => { if (i < stars) setTimeout(() => { s.classList.add('on'); Sfx.fx('star', i); }, 250 + i * 280); });
    const next = LEVELS.find((l) => l.id === id + 1);
    $('nextBtn').classList.toggle('hidden', !(next && levelUnlocked(next.id)));
    $('retryBtn').classList.remove('big'); $('retryBtn').classList.add('ghost');
  } else {
    save.losses[id] = (save.losses[id] || 0) + 1; persist();
    const msg = {
      fall: ['Müşteri düştü!', 'Denge sıfırlandı. Yavaş çekimde bir yere yığılma...'],
      lives: ['Müşteri topallayarak gitti', 'Çekiç üç kez ayağa geldi.'],
      time: ['Süre doldu!', 'Müşteri saatine bakıp ayakkabıyı kaptı.'],
    }[S.endReason];
    $('resTitle').textContent = msg[0];
    $('resSub').textContent = msg[1];
    $('resPay').innerHTML = ''; $('resPay').classList.add('hidden');
    $('nextBtn').classList.add('hidden');
    $('retryBtn').classList.add('big'); $('retryBtn').classList.remove('ghost');
  }
  $('resStars').classList.toggle('hidden', !won);
  show('result');
  updateCoins();
}

function togglePause(p) {
  if (!S || S.phase === 'win' || S.phase === 'lose') return;
  paused = p;
  if (p) show('pause'); else hideAll();
}

$('playBtn').onclick = () => { Sfx.unlock(); Sfx.fx('click'); toMenu(); };
$('howBtn').onclick = () => { Sfx.unlock(); show('how'); };
document.querySelectorAll('.back').forEach((b) => (b.onclick = () => { Sfx.fx('click'); updateCoins(); show('title'); }));
$('muteBtn').onclick = $('pMuteBtn').onclick = () => { Sfx.unlock(); Sfx.setMuted(!Sfx.isMuted()); updateMuteLabels(); Sfx.fx('click'); };
$('pauseBtn').onclick = (e) => { e.stopPropagation(); Sfx.fx('click'); togglePause(true); };
$('resumeBtn').onclick = () => { Sfx.fx('click'); togglePause(false); lastNow = performance.now(); };
$('restartBtn').onclick = () => { Sfx.fx('click'); startLevel(S.L.id); };
$('pMenuBtn').onclick = $('rMenuBtn').onclick = () => { Sfx.fx('click'); toMenu(); };
$('retryBtn').onclick = () => { Sfx.fx('click'); startLevel(S.L.id); };
$('nextBtn').onclick = () => { Sfx.fx('click'); startLevel(S.L.id + 1); };

document.addEventListener('visibilitychange', () => {
  if (document.hidden && S && !paused) togglePause(true);
});
addEventListener('pagehide', () => { if (S && !paused) togglePause(true); });

// başlangıç
measureSafe();
updateCoins(); updateMuteLabels();
show('title');
requestAnimationFrame((t) => { lastNow = t; frame(t); });

// test kancası
window.__heel = { get S() { return S; }, startLevel, strike: (t) => strike(t), cursorU, gaugeOf, blockNowCenter };
})();
