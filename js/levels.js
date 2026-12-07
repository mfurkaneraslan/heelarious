// Heelarious — seviyeler (3 bölüm, 30 seviye)
// shoe: geta | getaMid | pump | stiletto | kundura (bkz. shoes.js) · color: renk sırası
// slices: dilim sayısı · speed: çekiç hızı (px/sn) · ease: linear | sine · vary: dilim kalınlık farkı
window.CHAPTERS = [
  { id: 1, name: 'Takunya', levels: [1, 10], need: 0 },
  { id: 2, name: 'Dükkân', levels: [11, 20], need: 18 },
  { id: 3, name: 'Moda haftası', levels: [21, 30], need: 18 },
];

const lv = (id, shoe, color, slices, speed, ease, vary, extra) => Object.assign({ id, shoe, color, slices, speed, ease, vary, time: 30 }, extra);
window.LEVELS = [
  lv(1,  'geta',     0, 4,  130, 'linear', 0),
  lv(2,  'geta',     0, 5,  140, 'linear', 0),
  lv(3,  'geta',     0, 5,  150, 'linear', 0.1),
  lv(4,  'geta',     0, 6,  155, 'linear', 0.15),
  lv(5,  'geta',     0, 6,  160, 'sine',   0.15),
  lv(6,  'geta',     0, 7,  165, 'linear', 0.2),
  lv(7,  'geta',     0, 7,  170, 'linear', 0.25),
  lv(8,  'geta',     0, 8,  175, 'sine',   0.25),
  lv(9,  'geta',     0, 8,  180, 'linear', 0.3),
  lv(10, 'getaMid',  0, 8,  180, 'sine',   0.3, { boss: true }),
  lv(11, 'getaMid',  0, 7,  175, 'linear', 0.2),
  lv(12, 'getaMid',  0, 8,  185, 'linear', 0.3),
  lv(13, 'kundura',  0, 6,  180, 'linear', 0.2),
  lv(14, 'kundura',  1, 7,  190, 'sine',   0.3),
  lv(15, 'pump',     0, 8,  190, 'linear', 0.3),
  lv(16, 'pump',     1, 9,  195, 'sine',   0.3),
  lv(17, 'kundura',  2, 8,  200, 'linear', 0.35),
  lv(18, 'pump',     2, 10, 200, 'linear', 0.35),
  lv(19, 'getaMid',  0, 10, 205, 'sine',   0.4),
  lv(20, 'stiletto', 1, 10, 205, 'sine',   0.35, { boss: true }),
  lv(21, 'stiletto', 0, 9,  200, 'linear', 0.3),
  lv(22, 'pump',     3, 11, 210, 'linear', 0.4),
  lv(23, 'kundura',  1, 9,  210, 'sine',   0.4),
  lv(24, 'stiletto', 2, 11, 215, 'linear', 0.4),
  lv(25, 'getaMid',  0, 11, 220, 'sine',   0.45),
  lv(26, 'pump',     4, 12, 220, 'linear', 0.45),
  lv(27, 'kundura',  0, 10, 225, 'sine',   0.45),
  lv(28, 'stiletto', 3, 12, 230, 'linear', 0.5),
  lv(29, 'pump',     1, 13, 235, 'sine',   0.5),
  lv(30, 'stiletto', 4, 13, 240, 'sine',   0.5, { boss: true }),
];

window.CUSTOMER_NAMES = ['Suna Hanım', 'Tülin Hanım', 'Nermin Hanım', 'Ayla Hanım'];
window.MEN_NAMES = ['Kemal Bey', 'Selim Bey', 'Orhan Bey', 'Cemil Bey'];
window.BOSS_NAMES = { getaMid: 'Usta Hanako', stiletto: 'Madam Gala' };
window.CRIES = ['Ayy!', 'Uff!', 'Ayağım!', 'Off!', 'Iiih!'];
