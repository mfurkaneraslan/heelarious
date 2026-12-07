// Heelarious — seviye verileri (MVP: 2 bölüm, 20 seviye)
// blocks: alttan yukarı sıralı. normal | ince | kalin
// order: bottom_up | top_down
const N = 'normal', I = 'ince', K = 'kalin';

window.CHAPTERS = [
  { id: 1, name: 'Çırak', levels: [1, 10], need: 0 },
  { id: 2, name: 'Kalfa', levels: [11, 20], need: 20 },
];

window.LEVELS = [
  { id: 1,  shoe: 'wedge',    customer: 'sakin',    blocks: [N, N, N],             order: 'bottom_up', cursorSpeed: 0.60, cursorEase: 'linear', perfectZone: 0.30, time: 30, lives: 3 },
  { id: 2,  shoe: 'wedge',    customer: 'sakin',    blocks: [N, N, N],             order: 'bottom_up', cursorSpeed: 0.64, cursorEase: 'linear', perfectZone: 0.30, time: 30, lives: 3 },
  { id: 3,  shoe: 'stiletto', customer: 'sakin',    blocks: [N, N, N, N],          order: 'bottom_up', cursorSpeed: 0.66, cursorEase: 'linear', perfectZone: 0.28, time: 30, lives: 3 },
  { id: 4,  shoe: 'stiletto', customer: 'sallanan', blocks: [N, N, N, N],          order: 'bottom_up', cursorSpeed: 0.70, cursorEase: 'linear', perfectZone: 0.28, time: 30, lives: 3 },
  { id: 5,  shoe: 'wedge',    customer: 'sakin',    blocks: [N, N, N, N],          order: 'top_down',  cursorSpeed: 0.74, cursorEase: 'linear', perfectZone: 0.26, time: 30, lives: 3 },
  { id: 6,  shoe: 'stiletto', customer: 'sakin',    blocks: [N, I, N, N],          order: 'bottom_up', cursorSpeed: 0.70, cursorEase: 'linear', perfectZone: 0.27, time: 30, lives: 3 },
  { id: 7,  shoe: 'stiletto', customer: 'sallanan', blocks: [N, I, N, N, N],       order: 'bottom_up', cursorSpeed: 0.78, cursorEase: 'linear', perfectZone: 0.25, time: 30, lives: 3 },
  { id: 8,  shoe: 'wedge',    customer: 'sakin',    blocks: [N, N, I, N, I],       order: 'top_down',  cursorSpeed: 0.82, cursorEase: 'linear', perfectZone: 0.24, time: 30, lives: 3 },
  { id: 9,  shoe: 'stiletto', customer: 'sallanan', blocks: [I, N, I, N, N],       order: 'bottom_up', cursorSpeed: 0.86, cursorEase: 'sine',   perfectZone: 0.23, time: 30, lives: 3 },
  { id: 10, shoe: 'boot',     customer: 'gala',     blocks: [N, I, N, I, N],       order: 'top_down',  cursorSpeed: 0.90, cursorEase: 'sine',   perfectZone: 0.22, time: 30, lives: 3, boss: true },

  { id: 11, shoe: 'wedge',    customer: 'sakin',    blocks: [N, K, N, N, N],       order: 'bottom_up', cursorSpeed: 0.85, cursorEase: 'linear', perfectZone: 0.22, time: 30, lives: 3 },
  { id: 12, shoe: 'stiletto', customer: 'sakin',    blocks: [N, N, K, N, I],       order: 'bottom_up', cursorSpeed: 0.90, cursorEase: 'linear', perfectZone: 0.22, time: 30, lives: 3 },
  { id: 13, shoe: 'stiletto', customer: 'sallanan', blocks: [N, I, N, K, N, N],    order: 'top_down',  cursorSpeed: 0.92, cursorEase: 'linear', perfectZone: 0.21, time: 30, lives: 3 },
  { id: 14, shoe: 'stiletto', customer: 'sakin',    blocks: [N, I, N, K, N],       order: 'bottom_up', cursorSpeed: 1.00, cursorEase: 'linear', perfectZone: 0.20, time: 30, lives: 3 },
  { id: 15, shoe: 'wedge',    customer: 'sallanan', blocks: [K, N, I, N, K, N],    order: 'bottom_up', cursorSpeed: 0.98, cursorEase: 'sine',   perfectZone: 0.20, time: 30, lives: 3 },
  { id: 16, shoe: 'stiletto', customer: 'sakin',    blocks: [N, I, I, N, K, N],    order: 'top_down',  cursorSpeed: 1.00, cursorEase: 'linear', perfectZone: 0.20, time: 30, lives: 3 },
  { id: 17, shoe: 'wedge',    customer: 'sallanan', blocks: [I, N, K, N, I, N, N], order: 'bottom_up', cursorSpeed: 1.02, cursorEase: 'linear', perfectZone: 0.19, time: 30, lives: 3 },
  { id: 18, shoe: 'stiletto', customer: 'sakin',    blocks: [N, K, I, N, K, I, N], order: 'top_down',  cursorSpeed: 1.05, cursorEase: 'sine',   perfectZone: 0.19, time: 30, lives: 3 },
  { id: 19, shoe: 'stiletto', customer: 'sallanan', blocks: [I, N, I, K, N, I, N], order: 'bottom_up', cursorSpeed: 1.08, cursorEase: 'sine',   perfectZone: 0.18, time: 30, lives: 3 },
  { id: 20, shoe: 'boot',     customer: 'kemal',    blocks: [K, N, I, K, I, N, K], order: 'top_down',  cursorSpeed: 1.10, cursorEase: 'sine',   perfectZone: 0.18, time: 30, lives: 3, boss: true },
];

// Müşteriler: denge, başlangıç sallanması, görünüm
window.CUSTOMERS = {
  sakin:    { name: 'Sakin Suna',      balance: 120, wobble: 0,   skin: '#f4c59d', hair: '#5b3a29', outfit: '#ff7eb6', outfit2: '#ffd1e6', cries: ['Ayy!', 'Uff!', 'Ah ah!'] },
  sallanan: { name: 'Titrek Tülin',    balance: 100, wobble: 2.2, skin: '#e9b48a', hair: '#e2a23b', outfit: '#55c4a8', outfit2: '#c9f3e6', cries: ['Iiih!', 'Ayağım!', 'Off!'] },
  gala:     { name: 'Madam Gala',      balance: 110, wobble: 1.2, skin: '#c98d68', hair: '#2b1d2e', outfit: '#8f5bd6', outfit2: '#e3c7ff', cries: ['Pardon?!', 'Aman!', 'Skandal!'], boss: true, intro: 'Gala gecesine 30 saniye var!' },
  kemal:    { name: 'Kovboy Kemal',    balance: 110, wobble: 1.6, skin: '#d9a27a', hair: '#7a4a2a', outfit: '#3d6fb6', outfit2: '#a9c7f0', cries: ['Yeehaw-ay!', 'Hoppaa!', 'Vay be!'], boss: true, intro: 'Rodeo başlamadan çizmeyi kısalt!' },
};
