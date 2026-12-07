// Heelarious — ayakkabı tipleri. Çizim koordinatları: zemin y=0 (negatif = yukarı), burun solda.
// Oyun sahneyi aynalar, ekranda burun sağda görünür.
// kind 'heel': burun yerde sabit, topuk yığını oturağın altında; topuk kısaldıkça ayakkabı ön tabandan
//              (pivot) topuğa doğru aşağı esner, eni hiç değişmez.
// kind 'flat': takunya; düz tahta taban yığının üstünde durur, yığın kısaldıkça olduğu gibi aşağı iner.
(() => {
const PUMP = {
  shoe: [['M', 30, -2], ['C', 14, -6, 12, -34, 36, -44], ['C', 60, -56, 92, -66, 118, -72],
         ['C', 150, -80, 190, -140, 212, -205], ['C', 226, -224, 250, -238, 266, -238],
         ['C', 282, -216, 284, -186, 276, -165], ['L', 226, -165], ['C', 196, -140, 152, -32, 112, -7], ['L', 30, -2], ['Z']],
  sole: [['M', 26, -3], ['C', 60, -1, 90, -1, 114, -6]],
  lining: [['M', 118, -72], ['C', 150, -80, 190, -140, 212, -205], ['C', 226, -224, 250, -238, 266, -238]],
  shine: [['M', 34, -32], ['C', 44, -40, 58, -46, 72, -50]],
  footIn: [['M', 120, -65], ['C', 150, -73, 186, -134, 207, -199], ['C', 222, -217, 246, -231, 262, -231]],
  ankleL: [214, -204], ankleR: [266, -236],
};
const STILETTO = Object.assign({}, PUMP, {
  shoe: [['M', 36, -2], ['C', 8, -4, 2, -14, 30, -34], ['C', 60, -54, 92, -66, 118, -72]].concat(PUMP.shoe.slice(3)),
  sole: [['M', 30, -3], ['C', 60, -1, 90, -1, 114, -6]],
  shine: [['M', 40, -26], ['C', 52, -36, 64, -44, 78, -50]],
});
const KUNDURA = {
  shoe: [['M', 30, -2], ['C', 12, -6, 8, -44, 40, -56], ['C', 70, -68, 100, -76, 128, -84],
         ['C', 160, -96, 190, -140, 208, -168], ['C', 224, -190, 254, -196, 270, -192],
         ['C', 286, -170, 286, -140, 276, -120], ['L', 226, -120], ['C', 196, -100, 150, -30, 112, -7], ['L', 30, -2], ['Z']],
  sole: [['M', 26, -3], ['C', 60, -1, 90, -1, 114, -6]],
  lining: [['M', 208, -168], ['C', 224, -190, 254, -196, 270, -192]],
  shine: [['M', 36, -40], ['C', 46, -50, 60, -56, 76, -60]],
  footIn: [['M', 196, -150], ['C', 204, -160, 210, -168, 214, -174], ['C', 228, -188, 250, -190, 266, -188]],
  laces: [['M', 146, -98], ['L', 162, -86], ['M', 158, -114], ['L', 174, -102], ['M', 170, -130], ['L', 186, -118]],
  seam: [['M', 82, -72], ['C', 74, -52, 70, -28, 72, -6]],
  ankleL: [208, -168], ankleR: [270, -192],
};

window.SHOES = {
  geta: {
    name: 'Takunya', kind: 'flat', HX: 160, anchor: [160, 180], TOPW: 214, BOTW: 214, TIP: 0, HH: 140,
    colors: ['#c58c55', '#93602f'], slice: 'wood', leg: 'skin', board: [40, 280, 16], strap: '#2b3a67',
  },
  getaMid: {
    name: 'Tek dişli takunya', kind: 'flat', HX: 160, anchor: [160, 180], TOPW: 72, BOTW: 64, TIP: 0, HH: 140,
    colors: ['#c58c55', '#93602f'], slice: 'wood', leg: 'skin', board: [40, 280, 16], strap: '#8c2f39',
  },
  pump: {
    name: 'Topuklu', kind: 'heel', HX: 250, anchor: [250, 262], pivot: [104, -4], TOPW: 60, BOTW: 40, TIP: 9, HH: 165,
    ref: PUMP, colors: 'theme', slice: 'shoe', leg: 'skin', lining: true,
  },
  stiletto: {
    name: 'Stiletto', kind: 'heel', HX: 250, anchor: [250, 262], pivot: [104, -4], TOPW: 26, BOTW: 14, TIP: 7, HH: 165,
    ref: STILETTO, colors: 'theme', slice: 'shoe', leg: 'skin', lining: true,
  },
  kundura: {
    name: 'Kundura', kind: 'heel', HX: 251, anchor: [250, 262], pivot: [104, -4], TOPW: 54, BOTW: 50, TIP: 10, HH: 120,
    ref: KUNDURA, colors: [['#7a4426', '#55301a'], ['#3b2a25', '#221714'], ['#8e5a2b', '#643c1a']], slice: 'leather', leg: 'trousers', lining: false,
  },
};
})();
