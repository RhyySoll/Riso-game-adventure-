import * as THREE from 'three';

export interface TextureBundle {
  crispyGoldMap: THREE.CanvasTexture;
  crispyGoldBump: THREE.CanvasTexture;
  crispyChocoMap: THREE.CanvasTexture;
  crispyChocoBump: THREE.CanvasTexture;
  crumbGroundMap: THREE.CanvasTexture;
  crumbGroundBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  flourMap: THREE.CanvasTexture;
  waferMap: THREE.CanvasTexture;
  waferBump: THREE.CanvasTexture;
  biscuitMap: THREE.CanvasTexture;
  chocoRiverMap: THREE.CanvasTexture;
  chiliLavaMap: THREE.CanvasTexture;
  chiliRockMap: THREE.CanvasTexture;
  chiliRockBump: THREE.CanvasTexture;
  cityDeckMap: THREE.CanvasTexture;
  cityFacadeA: THREE.CanvasTexture;
  cityFacadeB: THREE.CanvasTexture;
  marshmallowMap: THREE.CanvasTexture;
  awningRedWhite: THREE.CanvasTexture;
  awningBlueCream: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  wrap = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeCrispyPanko(
  baseHex: string,
  darkHex: string,
  lightHex: string,
  toastedHex: string,
  seed: number,
  anisotropy: number,
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const cCtx = col.getContext('2d')!;

  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bCtx = bmp.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7a7a7a';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(seed);

  // Underlying warm mottled dough base
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 14;
    const pick = rand();
    cCtx.fillStyle = pick < 0.45 ? darkHex : pick < 0.8 ? baseHex : lightHex;
    cCtx.globalAlpha = 0.45;
    cCtx.beginPath();
    cCtx.ellipse(x, y, r, r * (0.55 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = pick < 0.5 ? '#5c5c5c' : '#9c9c9c';
    bCtx.globalAlpha = 0.35;
    bCtx.beginPath();
    bCtx.ellipse(x, y, r * 0.8, r * 0.5, rand() * Math.PI, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Distinct crispy panko breadcrumb flakes (sharp crunchy relief)
  for (let i = 0; i < 1900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 6.5;
    const h = 1.5 + rand() * 3.8;
    const angle = rand() * Math.PI * 2;
    const tone = rand();

    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate(angle);
    cCtx.globalAlpha = 0.88;
    cCtx.fillStyle =
      tone < 0.25 ? toastedHex : tone < 0.55 ? darkHex : tone < 0.82 ? lightHex : '#fff0c8';
    if (seed === 777 && tone >= 0.82) cCtx.fillStyle = '#c88c55';
    cCtx.fillRect(-w * 0.5, -h * 0.5, w, h);
    cCtx.restore();

    bCtx.save();
    bCtx.translate(x, y);
    bCtx.rotate(angle);
    bCtx.globalAlpha = 0.85;
    const gray = Math.floor(tone < 0.3 ? 45 : tone < 0.7 ? 185 : 245);
    bCtx.fillStyle = `rgb(${gray},${gray},${gray})`;
    bCtx.fillRect(-w * 0.5, -h * 0.5, w, h);
    bCtx.restore();
  }

  cCtx.globalAlpha = 1;
  bCtx.globalAlpha = 1;

  return {
    map: configureTex(col, true, anisotropy, 2, 2),
    bump: configureTex(bmp, false, anisotropy, 2, 2),
  };
}

function makeCrumbGround(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const cCtx = col.getContext('2d')!;
  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bCtx = bmp.getContext('2d')!;

  cCtx.fillStyle = '#e7b96b';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(2025);
  // Subtle rounded cobblestone / baked crumb path
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 8;
    const t = rand();
    cCtx.fillStyle = t < 0.33 ? '#cf9444' : t < 0.7 ? '#f0c97f' : '#fbe3ac';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const g = Math.floor(80 + t * 145);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: configureTex(col, true, anisotropy, 3, 1),
    bump: configureTex(bmp, false, anisotropy, 3, 1),
  };
}

function makeWoodPlank(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const cCtx = col.getContext('2d')!;
  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bCtx = bmp.getContext('2d')!;

  const rand = seededRand(303);
  cCtx.fillStyle = '#a46434';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const planks = 4;
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    cCtx.fillStyle = p % 2 === 0 ? '#b26f39' : '#9c5c2d';
    cCtx.fillRect(0, y + 2, size, ph - 4);
    cCtx.fillStyle = '#5a3214';
    cCtx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y, size, 4);

    for (let g = 0; g < 18; g++) {
      cCtx.fillStyle = rand() > 0.5 ? 'rgba(255,220,170,0.12)' : 'rgba(65,32,12,0.15)';
      cCtx.fillRect(0, y + 4 + rand() * (ph - 8), size, 2 + rand() * 3);
    }

    // Nail heads
    cCtx.fillStyle = '#4f3520';
    for (const nx of [18, size - 18]) {
      cCtx.beginPath();
      cCtx.arc(nx, y + ph * 0.5, 4, 0, Math.PI * 2);
      cCtx.fill();
    }
  }

  return {
    map: configureTex(col, true, anisotropy, 2, 1),
    bump: configureTex(bmp, false, anisotropy, 2, 1),
  };
}

function makeFlour(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6ecd7';
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(505);
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.6)' : 'rgba(210,185,140,0.35)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 2 + rand() * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureTex(c, true, anisotropy, 2, 1);
}

function makeWafer(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const cCtx = col.getContext('2d')!;
  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bCtx = bmp.getContext('2d')!;

  cCtx.fillStyle = '#d49a58';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      cCtx.fillStyle = '#a86b32';
      cCtx.fillRect(x + 4, y + 4, step - 8, step - 8);
      cCtx.fillStyle = '#e8ba78';
      cCtx.fillRect(x + 6, y + 6, step - 12, 3);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(x + 4, y + 4, step - 8, step - 8);
    }
  }
  return {
    map: configureTex(col, true, anisotropy, 2, 1),
    bump: configureTex(bmp, false, anisotropy, 2, 1),
  };
}

function makeBiscuit(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e2a95f';
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(88);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(180,115,48,0.22)' : 'rgba(255,232,185,0.25)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 2 + rand() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Classic biscuit pinholes
  ctx.fillStyle = '#9c6228';
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configureTex(c, true, anisotropy, 1, 1);
}

function makeFlowTexture(
  base: string,
  swirlA: string,
  swirlB: string,
  highlight: string,
  seed: number,
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(seed);

  for (let y = 0; y < size; y += 20) {
    ctx.strokeStyle = y % 40 === 0 ? swirlA : swirlB;
    ctx.lineWidth = 10 + rand() * 8;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const yy = y + Math.sin((x / size) * Math.PI * 4 + y * 0.08) * 10;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = highlight;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, 6 + rand() * 14, 3 + rand() * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return configureTex(c, true, anisotropy, 6, 1);
}

function makeChiliRock(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const col = document.createElement('canvas');
  col.width = size;
  col.height = size;
  const cCtx = col.getContext('2d')!;
  const bmp = document.createElement('canvas');
  bmp.width = size;
  bmp.height = size;
  const bCtx = bmp.getContext('2d')!;

  cCtx.fillStyle = '#5c2b29';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(909);
  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 14;
    const t = rand();
    cCtx.fillStyle = t < 0.25 ? '#7c3426' : t < 0.7 ? '#4a2120' : '#3a1a1a';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const g = Math.floor(40 + t * 180);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }
  // Glowing spicy cracks
  cCtx.strokeStyle = '#ff6a2b';
  cCtx.lineWidth = 3;
  cCtx.globalAlpha = 0.65;
  for (let i = 0; i < 6; i++) {
    let x = rand() * size;
    let y = rand() * size;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
      cCtx.lineTo(x, y);
    }
    cCtx.stroke();
  }
  cCtx.globalAlpha = 1;
  return {
    map: configureTex(col, true, anisotropy, 2, 1),
    bump: configureTex(bmp, false, anisotropy, 2, 1),
  };
}

function makeCityDeck(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, size, size);
  // Warm curb stripe
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, size, 16);
  ctx.fillStyle = '#fbbf24';
  for (let x = 0; x < size; x += 64) {
    ctx.fillRect(x + 8, size / 2 - 5, 36, 10);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, size - 14, size, 14);
  return configureTex(c, true, anisotropy, 3, 1);
}

function makeCityFacade(bg: string, winOn: string, winOff: string, seed: number, anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const rand = seededRand(seed);
  for (let y = 16; y < size - 16; y += 36) {
    for (let x = 16; x < size - 16; x += 36) {
      ctx.fillStyle = rand() > 0.35 ? winOn : winOff;
      ctx.fillRect(x, y, 22, 22);
    }
  }
  return configureTex(c, true, anisotropy, 1, 2);
}

function makeAwning(stripeA: string, stripeB: string, anisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = (x / 32) % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(x, 0, 32, size);
  }
  return configureTex(c, true, anisotropy, 2, 1);
}

function makeContactShadow(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(35, 22, 12, 0.55)');
  grad.addColorStop(0.55, 'rgba(35, 22, 12, 0.25)');
  grad.addColorStop(1, 'rgba(35, 22, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.58, horizonHex);
  grad.addColorStop(1, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTextureBundle(anisotropy: number): TextureBundle {
  const crispyGold = makeCrispyPanko('#e4a03a', '#bc741b', '#f7ca66', '#924f10', 111, anisotropy);
  const crispyChoco = makeCrispyPanko('#5d321c', '#3d1d0e', '#8b512e', '#261006', 777, anisotropy);
  const crumbGround = makeCrumbGround(anisotropy);
  const wood = makeWoodPlank(anisotropy);
  const wafer = makeWafer(anisotropy);
  const chiliRock = makeChiliRock(anisotropy);
  const flourMap = makeFlour(anisotropy);
  const biscuitMap = makeBiscuit(anisotropy);
  const chocoRiverMap = makeFlowTexture('#4a2414', '#6b3821', '#38180c', '#8c5236', 444, anisotropy);
  const chiliLavaMap = makeFlowTexture('#c82818', '#ff6b1a', '#991b1b', '#ffd04d', 666, anisotropy);
  const cityDeckMap = makeCityDeck(anisotropy);
  const cityFacadeA = makeCityFacade('#fef3c7', '#fde047', '#475569', 808, anisotropy);
  const cityFacadeB = makeCityFacade('#dbeafe', '#fdba74', '#334155', 819, anisotropy);
  const marshmallowMap = makeFlour(anisotropy);
  const awningRedWhite = makeAwning('#dc2626', '#fff8eb', anisotropy);
  const awningBlueCream = makeAwning('#0284c7', '#fff8eb', anisotropy);
  const contactShadow = makeContactShadow();

  const all: THREE.Texture[] = [
    crispyGold.map,
    crispyGold.bump,
    crispyChoco.map,
    crispyChoco.bump,
    crumbGround.map,
    crumbGround.bump,
    wood.map,
    wood.bump,
    flourMap,
    wafer.map,
    wafer.bump,
    biscuitMap,
    chocoRiverMap,
    chiliLavaMap,
    chiliRock.map,
    chiliRock.bump,
    cityDeckMap,
    cityFacadeA,
    cityFacadeB,
    marshmallowMap,
    awningRedWhite,
    awningBlueCream,
    contactShadow,
  ];

  return {
    crispyGoldMap: crispyGold.map,
    crispyGoldBump: crispyGold.bump,
    crispyChocoMap: crispyChoco.map,
    crispyChocoBump: crispyChoco.bump,
    crumbGroundMap: crumbGround.map,
    crumbGroundBump: crumbGround.bump,
    woodMap: wood.map,
    woodBump: wood.bump,
    flourMap,
    waferMap: wafer.map,
    waferBump: wafer.bump,
    biscuitMap,
    chocoRiverMap,
    chiliLavaMap,
    chiliRockMap: chiliRock.map,
    chiliRockBump: chiliRock.bump,
    cityDeckMap,
    cityFacadeA,
    cityFacadeB,
    marshmallowMap,
    awningRedWhite,
    awningBlueCream,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
