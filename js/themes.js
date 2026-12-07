// Heelarious — görsel stiller. Oyunun tüm renkleri buradan gelir.
// shoes: [ayakkabı rengi, topuk dilimi ikinci tonu]
window.THEMES = [
  {
    id: 'kagit', name: 'Kağıt',
    bg: '#ffffff', floor: '#f1ede6', line: '#2b1d1a', sw: 3.5, skin: '#f8bb93', sole: '#2b1d1a',
    skinShade: 'rgba(214,120,80,.32)', skinLine: 'rgba(170,80,50,.55)', lining: '#fbe6c8', soleCol: '#3a2418',
    shoes: [['#f4600c', '#c2470a'], ['#e8343f', '#b3222c'], ['#16a596', '#0f7d72'], ['#2f6fdf', '#2152ad'], ['#c0521d', '#8e3a13']],
    tip: '#3a2418', head: '#8a6a52', band: '#c9a27f', handle: '#c9a27f', round: 4,
    accent: '#e8434f', hud: '#2b2530', hudMute: '#9a919e', shine: true, shadow: true, rail: '#d9d2c8', hit: 'text',
    ui: { bg: '#ffffff', board: '#f6f3ee', ink: '#2b2530', accent: '#e8434f', btn: '#e8434f', btnInk: '#fff', card: '#ffffff', soft: '#f1ede6', bw: '2.5px', shadow: '0 4px 0' },
  },
  {
    id: 'pastel', name: 'Pastel',
    bg: '#ffe3ea', floor: '#ffc9d6', line: 'rgba(0,0,0,0)', sw: 0, skin: '#ffd9c4', sole: 'auto',
    shoes: [['#9a7ff0', '#8f75ef'], ['#ff8fb1', '#f2709a'], ['#5fd0b5', '#43b99c'], ['#ffb86b', '#f59f48'], ['#6fa8ff', '#4f8ff0']],
    tip: '#7a5fd6', head: '#5fd0b5', band: '#fff3c4', handle: '#ffd38a', round: 10,
    accent: '#9a7ff0', hud: '#5a3e7a', hudMute: '#c18ba3', shine: true, shadow: true, rail: null, hit: 'puff',
    deco: 'bubbles',
    ui: { bg: '#ffe3ea', board: '#ffd6e0', ink: '#5a3e7a', accent: '#9a7ff0', btn: '#9a7ff0', btnInk: '#fff', card: '#fff7f9', soft: '#ffe9ef', bw: '0px', shadow: '0 6px 16px -6px rgba(90,62,122,.45),0 0 0' },
  },
  {
    id: 'kalin', name: 'Kalın çizgi',
    bg: '#ffcf3f', floor: '#f2a93b', line: '#141014', sw: 5, skin: '#ffd7b0', sole: '#141014',
    shoes: [['#1fb5a8', '#168f85'], ['#e8434f', '#c22f3a'], ['#3b6fe0', '#2a55b8'], ['#8a4fd8', '#6c36b5'], ['#ff6fa8', '#e04f8a']],
    tip: '#141014', head: '#e8434f', band: '#141014', handle: '#f7f3ea', round: 6,
    accent: '#e8434f', hud: '#141014', hudMute: '#6b4a10', shine: false, shadow: false, rail: null, hit: 'burst',
    deco: 'rays',
    ui: { bg: '#ffcf3f', board: '#f7c22c', ink: '#141014', accent: '#e8434f', btn: '#e8434f', btnInk: '#fff', card: '#fff8e6', soft: '#fff1c2', bw: '4px', shadow: '0 5px 0' },
  },
];
