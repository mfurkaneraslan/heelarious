// Heelarious — arcade akışı: süre bitene kadar müşteriler sırayla gelir.
// Her müşteriyle topuk dilimi artar, çekiç hızlanır. customerCfg(n): n. müşterinin ayarları (0'dan).
window.RUN_TIME = 60;          // bir mesai (sn)
window.FALL_PENALTY = 2000;    // müşteri düşerse kesilen para
window.MEDALS = [[8000, 'Bronz'], [16000, 'Gümüş'], [26000, 'Altın']];
const ORDER = ['geta', 'geta', 'kundura', 'pump', 'getaMid', 'kundura', 'pump', 'stiletto'];
const POOL = ['geta', 'getaMid', 'kundura', 'pump', 'stiletto', 'pump', 'stiletto'];
window.customerCfg = (n, rnd) => ({
  id: n + 1,
  shoe: n < ORDER.length ? ORDER[n] : POOL[Math.floor(rnd() * POOL.length)],
  color: n,
  slices: Math.min(11, 4 + Math.floor(n * 0.7)),
  speed: Math.min(270, 140 + n * 12),
  ease: n >= 4 && n % 3 === 2 ? 'sine' : 'linear',
  vary: Math.min(0.45, n * 0.06),
});
window.CUSTOMER_NAMES = ['Suna Hanım', 'Tülin Hanım', 'Nermin Hanım', 'Ayla Hanım', 'Leyla Hanım', 'Sevim Hanım'];
window.MEN_NAMES = ['Kemal Bey', 'Selim Bey', 'Orhan Bey', 'Cemil Bey'];
window.CRIES = ['Ayy!', 'Uff!', 'Ayağım!', 'Off!', 'Iiih!'];
