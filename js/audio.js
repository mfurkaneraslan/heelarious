// localStorage kapalı olsa da (gizli sekme, gömülü görünüm) oyun çalışsın
window.store = (() => { const mem = {}; return {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
}; })();

// Heelarious — sentezlenmiş sesler (dosya yok, hepsi WebAudio)
window.Sfx = (() => {
  let ctx = null, master = null, muted = store.get('heel_muted') === '1';

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function setMuted(m) {
    muted = m;
    store.set('heel_muted', m ? '1' : '0');
    if (master) master.gain.value = m ? 0 : 0.6;
  }

  function noiseBuf() {
    const len = ctx.sampleRate * 0.5;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  let _noise = null;

  function noise(t, dur, freq, q, vol) {
    if (!_noise) _noise = noiseBuf();
    const s = ctx.createBufferSource(); s.buffer = _noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  function tone(t, dur, f0, f1, type, vol) {
    const o = ctx.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // dilsiz "insan" sesi: formant filtreli testere dalgası
  function voice(t, dur, pitches, vowelHz, vol) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const step = dur / (pitches.length - 1);
    o.frequency.setValueAtTime(pitches[0], t);
    pitches.forEach((p, i) => { if (i) o.frequency.exponentialRampToValueAtTime(p, t + step * i); });
    const vib = ctx.createOscillator(); vib.frequency.value = 9;
    const vg = ctx.createGain(); vg.gain.value = pitches[0] * 0.04;
    vib.connect(vg); vg.connect(o.frequency);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = vowelHz[0]; f1.Q.value = 6;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = vowelHz[1]; f2.Q.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(master);
    o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
  }

  const play = {
    perfect(combo) {
      const t = ctx.currentTime, p = 1 + Math.min(combo, 6) * 0.12;
      tone(t, 0.12, 900 * p, 500 * p, 'triangle', 0.5);
      noise(t, 0.05, 3000 * p, 2, 0.5);
      tone(t + 0.03, 0.18, 1400 * p, 1400 * p, 'sine', 0.18);
    },
    good() { const t = ctx.currentTime; tone(t, 0.12, 600, 320, 'triangle', 0.45); noise(t, 0.05, 1800, 2, 0.35); },
    half() { const t = ctx.currentTime; noise(t, 0.22, 900, 1.2, 0.6); tone(t, 0.1, 380, 200, 'square', 0.12); },
    miss() { const t = ctx.currentTime; tone(t, 0.18, 140, 60, 'sine', 0.7); noise(t, 0.12, 300, 1, 0.4); },
    bonk() { const t = ctx.currentTime; tone(t, 0.25, 260, 90, 'square', 0.25); noise(t, 0.08, 700, 1, 0.5); },
    land() { const t = ctx.currentTime; tone(t, 0.08, 180, 90, 'sine', 0.35); },
    yelp(kind) {
      const t = ctx.currentTime + 0.05;
      const k = kind % 3;
      if (k === 0) voice(t, 0.45, [420, 820, 560], [800, 1200], 0.7);
      else if (k === 1) voice(t, 0.5, [300, 300, 210], [600, 1000], 0.7);
      else voice(t, 0.55, [520, 900, 900, 400], [350, 2200], 0.6);
    },
    happy() { const t = ctx.currentTime; voice(t, 0.35, [380, 520, 640], [700, 1100], 0.4); },
    win() {
      const t = ctx.currentTime;
      [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.09, 0.25, f, f, 'triangle', 0.35));
    },
    lose() {
      const t = ctx.currentTime;
      [392, 349, 311, 262].forEach((f, i) => tone(t + i * 0.16, 0.25, f, f * 0.97, 'square', 0.12));
    },
    tick() { const t = ctx.currentTime; tone(t, 0.04, 1500, 1500, 'sine', 0.12); },
    click() { const t = ctx.currentTime; tone(t, 0.05, 700, 900, 'triangle', 0.25); },
    star(i) { const t = ctx.currentTime; tone(t, 0.3, 880 * (1 + i * 0.25), 880 * (1 + i * 0.25), 'triangle', 0.3); },
  };

  function fx(name, ...args) {
    if (!ctx || muted) return;
    try { play[name](...args); } catch (e) { /* ses hatası oyunu durdurmasın */ }
  }

  return { unlock, fx, setMuted, isMuted: () => muted };
})();

window.haptic = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
