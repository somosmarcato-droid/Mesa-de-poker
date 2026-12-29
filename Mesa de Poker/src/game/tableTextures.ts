/**
 * Procedural offscreen Canvas PBR texture map generators (albedo, bump/normal, roughness)
 * calibrated to real-world casino table dimensions (2.00 m × 1.05 m):
 * - Matte pebbled dark leather bolster (0.12 m wide)
 * - Satin dark walnut/ebony hardwood racetrack (0.09 m wide)
 * - Woven matte wool baize felt (1.56 m × 0.61 m, micro-fibers + center wear, ZERO plastic shine)
 */

export interface TableTextureSet {
  // Leather bolster maps
  leatherAlbedoUrl: string;
  leatherBumpUrl: string;
  // Satin walnut racetrack maps
  walnutAlbedoUrl: string;
  walnutRoughnessUrl: string;
  // Matte wool baize maps
  feltAlbedoUrl: string;
  feltBumpUrl: string;
  feltRoughnessUrl: string;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let cachedTextures: TableTextureSet | null = null;

/** Leather Albedo: deep warm charcoal-espresso hide with organic tonal mottling & fine pebble cells. */
function buildLeatherAlbedo(): string {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(40219);
  ctx.fillStyle = '#191411';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 48; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 44;
    const light = rand() > 0.45;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, light ? 'rgba(50, 38, 30, 0.24)' : 'rgba(9, 7, 6, 0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 1650; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 1.4 + rand() * 2.1;
    const ry = 1.1 + rand() * 1.9;
    const rot = rand() * Math.PI;
    const shade = rand();
    const draw = (ox: number, oy: number) => {
      ctx.save();
      ctx.translate(x + ox, y + oy);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(5, 4, 3, 0.46)';
      ctx.beginPath();
      ctx.ellipse(0.45, 0.65, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${Math.round(25 + shade * 17)},${Math.round(20 + shade * 13)},${Math.round(16 + shade * 10)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    draw(0, 0);
    if (x < 5) draw(size, 0);
    if (x > size - 5) draw(-size, 0);
    if (y < 5) draw(0, size);
    if (y > size - 5) draw(0, -size);
  }

  return c.toDataURL('image/png');
}

/** Leather Bump/Normal shading pass: micro-crease normal relief aligned to overhead zenith light. */
function buildLeatherBump(): string {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(40219);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 1650; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 1.4 + rand() * 2.1;
    const ry = 1.1 + rand() * 1.9;
    const rot = rand() * Math.PI;
    const shade = rand();
    if (shade > 0.32) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = `rgba(210, 188, 166, ${(0.05 + shade * 0.075).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(-0.3, -0.5, rx * 0.55, ry * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 72; i += 1) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3 + Math.floor(rand() * 3); s += 1) {
      x += (rand() - 0.5) * 16;
      y += (rand() - 0.5) * 12;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

/** Walnut Albedo: rich aged dark hardwood growth rings & open pores. */
function buildWalnutAlbedo(): string {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(88317);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a1a11');
  g.addColorStop(0.5, '#352116');
  g.addColorStop(1, '#21140d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 2) {
    const band = Math.sin(y * 0.09) * 0.5 + Math.cos(y * 0.22) * 0.3 + (rand() - 0.5) * 0.32;
    ctx.strokeStyle =
      band < 0
        ? `rgba(12, 7, 4, ${(0.22 + Math.abs(band) * 0.3).toFixed(3)})`
        : `rgba(98, 66, 42, ${(0.1 + band * 0.16).toFixed(3)})`;
    ctx.lineWidth = 1.0 + rand() * 1.9;
    const phase = rand() * Math.PI * 2;
    const amp = 2 + rand() * 4.5;
    const freq = 0.008 + rand() * 0.014;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const yy = y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.1 + phase) * (amp * 0.3);
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 680; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.strokeStyle = `rgba(8, 4, 2, ${(0.24 + rand() * 0.26).toFixed(3)})`;
    ctx.lineWidth = 0.5 + rand() * 0.65;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 + rand() * 26, y + (rand() - 0.5) * 1.2);
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

/** Walnut Roughness: subtle satin longitudinal sheen variation breaking flat specular lines. */
function buildWalnutRoughness(): string {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(91502);
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 240; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.strokeStyle =
      rand() > 0.35
        ? `rgba(215, 172, 128, ${(0.032 + rand() * 0.055).toFixed(3)})`
        : `rgba(0, 0, 0, ${(0.06 + rand() * 0.08).toFixed(3)})`;
    ctx.lineWidth = 0.8 + rand() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 22 + rand() * 54, y + (rand() - 0.5) * 1.4);
    ctx.stroke();
  }
  return c.toDataURL('image/png');
}

/** Baize Felt Albedo: dense worsted wool twill & matte organic fibers (tintable overlay). */
function buildFeltAlbedo(): string {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(19403);
  ctx.clearRect(0, 0, size, size);

  // Fine matte diagonal twill weave
  for (let i = -size; i < size * 2; i += 3) {
    ctx.strokeStyle = i % 6 === 0 ? 'rgba(232, 228, 214, 0.024)' : 'rgba(0, 0, 0, 0.044)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  for (let i = -size; i < size * 2; i += 4) {
    ctx.strokeStyle = i % 8 === 0 ? 'rgba(0, 0, 0, 0.032)' : 'rgba(240, 236, 222, 0.016)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - size, size);
    ctx.stroke();
  }

  for (let i = 0; i < 6200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const light = rand() > 0.53;
    const a = 0.022 + rand() * 0.048;
    ctx.fillStyle = light
      ? `rgba(228, 226, 212, ${a.toFixed(3)})`
      : `rgba(3, 9, 6, ${(a * 1.3).toFixed(3)})`;
    ctx.fillRect(x, y, 1.1, 1.1);
  }

  return c.toDataURL('image/png');
}

/** Baize Felt Bump: directional short wool hairs creating authentic velvety matte micro-relief. */
function buildFeltBump(): string {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(53089);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 1600; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const angle = rand() * Math.PI * 2;
    const len = 1.6 + rand() * 3.4;
    const light = rand() > 0.48;
    ctx.strokeStyle = light
      ? `rgba(235, 232, 218, ${(0.028 + rand() * 0.045).toFixed(3)})`
      : `rgba(0, 5, 3, ${(0.04 + rand() * 0.07).toFixed(3)})`;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  return c.toDataURL('image/png');
}

/** Baize Felt Roughness / Wear: cloudy wool nap variation & subtle brushed slide trails. */
function buildFeltRoughness(): string {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const rand = seededRand(77211);
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 110; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 24 + rand() * 72;
    const ry = 16 + rand() * 48;
    const light = rand() > 0.47;
    const g = ctx.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry));
    g.addColorStop(0, light ? 'rgba(220, 226, 206, 0.036)' : 'rgba(2, 9, 6, 0.068)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 130; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 42;
    const angle = (rand() - 0.5) * 0.6;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(228, 224, 208, 0.02)' : 'rgba(0, 0, 0, 0.028)';
    ctx.lineWidth = 1.6 + rand() * 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  return c.toDataURL('image/png');
}

export function getTableTextures(): TableTextureSet | null {
  if (typeof document === 'undefined') return null;
  if (cachedTextures) return cachedTextures;
  try {
    cachedTextures = {
      leatherAlbedoUrl: buildLeatherAlbedo(),
      leatherBumpUrl: buildLeatherBump(),
      walnutAlbedoUrl: buildWalnutAlbedo(),
      walnutRoughnessUrl: buildWalnutRoughness(),
      feltAlbedoUrl: buildFeltAlbedo(),
      feltBumpUrl: buildFeltBump(),
      feltRoughnessUrl: buildFeltRoughness(),
    };
    return cachedTextures;
  } catch {
    return null;
  }
}
