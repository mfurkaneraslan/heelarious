// Heelarious — seviyeler (2 bölüm, 20 seviye)
// slices: topuk dilimi sayısı · speed: çekiç hızı (px/sn) · ease: linear | sine
// vary: dilim kalınlıkları ne kadar farklı (0 = hepsi eşit)
window.CHAPTERS = [
  { id: 1, name: 'Çırak', levels: [1, 10], need: 0 },
  { id: 2, name: 'Kalfa', levels: [11, 20], need: 20 },
];

window.LEVELS = [
  { id: 1,  slices: 5,  speed: 140, ease: 'linear', vary: 0,    time: 30, shoe: 0 },
  { id: 2,  slices: 6,  speed: 150, ease: 'linear', vary: 0,    time: 30, shoe: 1 },
  { id: 3,  slices: 6,  speed: 160, ease: 'linear', vary: 0,    time: 30, shoe: 2 },
  { id: 4,  slices: 7,  speed: 165, ease: 'linear', vary: 0.15, time: 30, shoe: 3 },
  { id: 5,  slices: 7,  speed: 175, ease: 'sine',   vary: 0.15, time: 30, shoe: 0 },
  { id: 6,  slices: 8,  speed: 170, ease: 'linear', vary: 0.25, time: 30, shoe: 1 },
  { id: 7,  slices: 8,  speed: 180, ease: 'linear', vary: 0.25, time: 30, shoe: 2 },
  { id: 8,  slices: 9,  speed: 185, ease: 'sine',   vary: 0.3,  time: 30, shoe: 3 },
  { id: 9,  slices: 9,  speed: 195, ease: 'linear', vary: 0.3,  time: 30, shoe: 0 },
  { id: 10, slices: 10, speed: 200, ease: 'sine',   vary: 0.35, time: 30, shoe: 4, boss: true },
  { id: 11, slices: 9,  speed: 190, ease: 'linear', vary: 0.3,  time: 30, shoe: 1 },
  { id: 12, slices: 10, speed: 200, ease: 'linear', vary: 0.35, time: 30, shoe: 2 },
  { id: 13, slices: 10, speed: 205, ease: 'sine',   vary: 0.35, time: 30, shoe: 3 },
  { id: 14, slices: 11, speed: 210, ease: 'linear', vary: 0.4,  time: 30, shoe: 0 },
  { id: 15, slices: 11, speed: 215, ease: 'sine',   vary: 0.4,  time: 30, shoe: 1 },
  { id: 16, slices: 12, speed: 215, ease: 'linear', vary: 0.4,  time: 30, shoe: 2 },
  { id: 17, slices: 12, speed: 225, ease: 'sine',   vary: 0.45, time: 30, shoe: 3 },
  { id: 18, slices: 13, speed: 225, ease: 'linear', vary: 0.45, time: 30, shoe: 0 },
  { id: 19, slices: 13, speed: 235, ease: 'sine',   vary: 0.5,  time: 30, shoe: 1 },
  { id: 20, slices: 14, speed: 240, ease: 'sine',   vary: 0.5,  time: 30, shoe: 4, boss: true },
];

window.CUSTOMER_NAMES = ['Suna Hanım', 'Tülin Hanım', 'Nermin Hanım', 'Ayla Hanım', 'Madam Gala'];
window.CRIES = ['Ayy!', 'Uff!', 'Ayağım!', 'Off!', 'Iiih!'];
