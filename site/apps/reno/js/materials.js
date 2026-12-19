// materials.js — cached PBR material factories with procedural canvas textures.
// World units are metres. No image files: every texture is drawn on a canvas.
import * as THREE from 'three';

const _mat = new Map();
const _tex = new Map();

/* ───────────────────────── small utilities ───────────────────────── */

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Normalise any colour-ish input to '#rrggbb'; falls back when invalid. */
export function normHex(hex, fallback = '#bfb5a6') {
  if (typeof hex !== 'string') return fallback;
  let s = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toLowerCase() : fallback;
}

function rgb(hex) {
  const h = normHex(hex).slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** f > 0 lightens toward white, f < 0 darkens toward black. Returns '#rrggbb'. */
export function shade(hex, f) {
  const [r, g, b] = rgb(hex);
  const t = f > 0 ? 255 : 0;
  const k = Math.min(1, Math.abs(f));
  const m = (v) => Math.round(v + (t - v) * k).toString(16).padStart(2, '0');
  return '#' + m(r) + m(g) + m(b);
}

export function mixHex(a, b, t) {
  const A = rgb(a), B = rgb(b);
  const m = (i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0');
  return '#' + m(0) + m(1) + m(2);
}

/** Perceived lightness 0..1. */
export function luma(hex) {
  const [r, g, b] = rgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function rgba(hex, a) { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; }

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h));
  return c;
}

function toTex(c, { srgb = true, repeat = [1, 1], wrap = THREE.RepeatWrapping } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = wrap;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cached(key, make) {
  let m = _mat.get(key);
  if (!m) { m = make(); _mat.set(key, m); }
  return m;
}

function cachedTex(key, make) {
  let t = _tex.get(key);
  if (!t) { t = make(); _tex.set(key, t); }
  return t;
}

/* ───────────────────────── bump textures ───────────────────────── */

function bumpTex(kind) {
  return cachedTex('bump:' + kind, () => {
    const S = 256, c = makeCanvas(S, S), x = c.getContext('2d'), r = rng(hash(kind));
    x.fillStyle = '#808080'; x.fillRect(0, 0, S, S);
    if (kind === 'boucle' || kind === 'wool') {
      const n = kind === 'boucle' ? 2600 : 4200, rad = kind === 'boucle' ? [1.8, 4.6] : [0.8, 2.2];
      for (let i = 0; i < n; i++) {
        const g = Math.round(40 + r() * 200), px = r() * S, py = r() * S, rr = rad[0] + r() * (rad[1] - rad[0]);
        x.fillStyle = `rgba(${g},${g},${g},0.55)`;
        // wrap around the edges so the texture tiles
        for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) {
          if (px + ox < -6 || px + ox > S + 6 || py + oy < -6 || py + oy > S + 6) continue;
          x.beginPath(); x.arc(px + ox, py + oy, rr, 0, Math.PI * 2); x.fill();
        }
      }
    } else if (kind === 'linen') {
      for (let i = 0; i < S; i += 2) {
        let g = Math.round(90 + r() * 90);
        x.fillStyle = `rgba(${g},${g},${g},0.55)`; x.fillRect(0, i, S, 1);
        g = Math.round(90 + r() * 90);
        x.fillStyle = `rgba(${g},${g},${g},0.45)`; x.fillRect(i, 0, 1, S);
      }
      for (let i = 0; i < 500; i++) {
        const g = Math.round(60 + r() * 150);
        x.fillStyle = `rgba(${g},${g},${g},0.35)`;
        x.fillRect(r() * S, r() * S, 1 + r() * 9, 1);
      }
    } else if (kind === 'leather') {
      for (let i = 0; i < 5200; i++) {
        const g = Math.round(70 + r() * 120);
        x.fillStyle = `rgba(${g},${g},${g},0.5)`;
        x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
      }
    } else if (kind === 'paper') {
      for (let i = 0; i < 1800; i++) {
        const g = Math.round(100 + r() * 60);
        x.fillStyle = `rgba(${g},${g},${g},0.4)`;
        x.fillRect(r() * S, r() * S, 1 + r() * 14, 1);
      }
    }
    return toTex(c, { srgb: false });
  });
}

function withRepeat(tex, rx, ry) {
  const t = tex.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

/* ───────────────────────── fabrics ───────────────────────── */

/**
 * fabric(hex, {kind, double})
 * kind: 'boucle' | 'velvet' | 'linen' | 'leather' | 'sheer'
 */
export function fabric(hex, { kind = 'linen', double = false } = {}) {
  hex = normHex(hex, '#b9ad9c');
  return cached(`fabric|${hex}|${kind}|${double}`, () => {
    const side = double ? THREE.DoubleSide : THREE.FrontSide;
    switch (kind) {
      case 'boucle':
        return new THREE.MeshPhysicalMaterial({
          color: hex, roughness: 1, metalness: 0, side,
          sheen: 0.55, sheenRoughness: 0.85, sheenColor: new THREE.Color(shade(hex, 0.35)),
          bumpMap: withRepeat(bumpTex('boucle'), 3, 3), bumpScale: 0.7,
        });
      case 'velvet':
        return new THREE.MeshPhysicalMaterial({
          color: hex, roughness: 0.82, metalness: 0, side,
          sheen: 1, sheenRoughness: 0.32, sheenColor: new THREE.Color(shade(hex, 0.42)),
        });
      case 'leather':
        return new THREE.MeshPhysicalMaterial({
          color: hex, roughness: 0.46, metalness: 0, side,
          clearcoat: 0.18, clearcoatRoughness: 0.6,
          bumpMap: withRepeat(bumpTex('leather'), 3, 3), bumpScale: 0.12,
        });
      case 'sheer':
        return new THREE.MeshStandardMaterial({
          color: hex, roughness: 1, metalness: 0, transparent: true, opacity: 0.46,
          side: THREE.DoubleSide, depthWrite: false,
          emissive: new THREE.Color(hex), emissiveIntensity: 0.06,
        });
      case 'linen':
      default:
        return new THREE.MeshStandardMaterial({
          color: hex, roughness: 0.96, metalness: 0, side,
          bumpMap: withRepeat(bumpTex('linen'), 5, 5), bumpScale: 0.28,
        });
    }
  });
}

/* ───────────────────────── wood ───────────────────────── */

function woodTexture(hex) {
  return cachedTex('wood:' + hex, () => {
    const S = 512, c = makeCanvas(S, S), x = c.getContext('2d'), r = rng(hash('wood' + hex));
    x.fillStyle = hex; x.fillRect(0, 0, S, S);
    // broad tonal bands along the grain (grain runs along U / canvas X)
    for (let i = 0; i < 14; i++) {
      const y = r() * S, h = 12 + r() * 70;
      x.fillStyle = rgba(r() > 0.5 ? shade(hex, -0.35) : shade(hex, 0.3), 0.05 + r() * 0.07);
      x.fillRect(0, y, S, h);
    }
    // fine grain lines with a gentle wobble
    for (let i = 0; i < 150; i++) {
      const y0 = r() * S, amp = 1 + r() * 5, ph = r() * 6.28, f = 0.5 + r() * 1.6;
      x.strokeStyle = rgba(r() > 0.3 ? shade(hex, -0.5) : shade(hex, 0.35), 0.06 + r() * 0.2);
      x.lineWidth = 0.6 + r() * 1.7;
      x.beginPath();
      for (let px = 0; px <= S; px += 16) {
        const py = y0 + Math.sin((px / S) * 6.28 * f + ph) * amp;
        if (px === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();
    }
    // a couple of cathedral arches
    for (let i = 0; i < 3; i++) {
      const cx = r() * S, cy = r() * S, w = 90 + r() * 160;
      for (let k = 1; k < 6; k++) {
        x.strokeStyle = rgba(shade(hex, -0.55), 0.07);
        x.lineWidth = 1.2;
        x.beginPath(); x.ellipse(cx, cy, w * k * 0.35, 3 + k * 4, 0, 0, Math.PI * 2); x.stroke();
      }
    }
    return toTex(c);
  });
}

/** wood(hex, {gloss=0.35, grainScale=1, vertical=false}) — grain runs along U (or V if vertical). */
export function wood(hex, { gloss = 0.35, grainScale = 1, vertical = false } = {}) {
  hex = normHex(hex, '#6b4226');
  return cached(`wood|${hex}|${gloss}|${grainScale}|${vertical}`, () => {
    const map = withRepeat(woodTexture(hex), grainScale, grainScale);
    if (vertical) { map.center.set(0.5, 0.5); map.rotation = Math.PI / 2; }
    return new THREE.MeshStandardMaterial({
      map, color: 0xffffff, metalness: 0,
      roughness: THREE.MathUtils.clamp(0.78 - gloss * 0.7, 0.12, 0.95),
    });
  });
}

/* ───────────────────────── plain surfaces ───────────────────────── */

export function paint(hex, { rough = 0.92, double = false } = {}) {
  hex = normHex(hex, '#f1ece2');
  return cached(`paint|${hex}|${rough}|${double}`, () => new THREE.MeshStandardMaterial({
    color: hex, roughness: rough, metalness: 0, side: double ? THREE.DoubleSide : THREE.FrontSide,
  }));
}

export function metal(hex, { rough = 0.3 } = {}) {
  hex = normHex(hex, '#b08d57');
  return cached(`metal|${hex}|${rough}`, () => new THREE.MeshStandardMaterial({
    color: hex, roughness: rough, metalness: 1,
  }));
}

export function glass(hex = '#ffffff', { opacity = 0.25 } = {}) {
  hex = normHex(hex, '#ffffff');
  return cached(`glass|${hex}|${opacity}`, () => new THREE.MeshPhysicalMaterial({
    color: hex, roughness: 0.04, metalness: 0, transparent: true, opacity,
    envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide,
  }));
}

export function ceramic(hex) {
  hex = normHex(hex, '#efe7da');
  return cached(`ceramic|${hex}`, () => new THREE.MeshPhysicalMaterial({
    color: hex, roughness: 0.2, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.14,
  }));
}

/** Polished stone / marble with faint veining. */
export function stone(hex) {
  hex = normHex(hex, '#e8e2d8');
  return cached(`stone|${hex}`, () => {
    const map = cachedTex('stone:' + hex, () => {
      const S = 512, c = makeCanvas(S, S), x = c.getContext('2d'), r = rng(hash('stone' + hex));
      x.fillStyle = hex; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 60; i++) {
        x.fillStyle = rgba(r() > 0.5 ? shade(hex, 0.3) : shade(hex, -0.2), 0.05);
        x.beginPath(); x.ellipse(r() * S, r() * S, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, 6.3); x.fill();
      }
      for (let i = 0; i < 9; i++) {
        x.strokeStyle = rgba(shade(hex, luma(hex) > 0.45 ? -0.45 : 0.5), 0.1 + r() * 0.14);
        x.lineWidth = 0.6 + r() * 1.6;
        let px = r() * S, py = r() * S;
        x.beginPath(); x.moveTo(px, py);
        for (let k = 0; k < 9; k++) { px += (r() - 0.3) * 90; py += (r() - 0.5) * 70; x.lineTo(px, py); }
        x.stroke();
      }
      return toTex(c);
    });
    return new THREE.MeshPhysicalMaterial({ map, color: 0xffffff, roughness: 0.28, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  });
}

/** Very reflective mirror surface (relies on the scene environment map). */
export function mirrorGlass() {
  return cached('mirror', () => new THREE.MeshStandardMaterial({ color: '#e6eaec', roughness: 0.03, metalness: 1, envMapIntensity: 1.4 }));
}

/**
 * glow(hex, intensity=1, opts) — emissive lamp-shade material. NOT cached: each lamp owns its
 * material so the scene can dim it independently. userData.baseIntensity keeps the day-1 value.
 */
export function glow(hex, intensity = 1, { double = false, opacity = 1 } = {}) {
  hex = normHex(hex, '#fff1dc');
  const m = new THREE.MeshStandardMaterial({
    color: hex, emissive: new THREE.Color(hex), emissiveIntensity: intensity,
    roughness: 0.75, metalness: 0, side: double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: opacity < 1, opacity, toneMapped: true,
  });
  m.userData.baseIntensity = intensity;
  m.userData.glow = true;
  return m;
}

/* ───────────────────────── tiles ───────────────────────── */

const TILE_N = 8;

/**
 * tile(hex, {size=0.1, grout='#e9e2d6', gloss=true, variation=0.12})
 * One texture = 8 × 8 tiles = (8·size) metres. Use fitTile() to get a clone whose repeat
 * matches a surface of widthM × heightM.
 */
export function tile(hex, { size = 0.1, grout = '#e9e2d6', gloss = true, variation = 0.12 } = {}) {
  hex = normHex(hex, '#7b1e22'); grout = normHex(grout, '#e9e2d6');
  return cached(`tile|${hex}|${size}|${grout}|${gloss}|${variation}`, () => {
    const S = 512, T = S / TILE_N, g = Math.max(1.5, T * 0.035);
    const c = makeCanvas(S, S), x = c.getContext('2d'), r = rng(hash('tile' + hex + size));
    const b = makeCanvas(S, S), bx = b.getContext('2d');
    x.fillStyle = grout; x.fillRect(0, 0, S, S);
    bx.fillStyle = '#3a3a3a'; bx.fillRect(0, 0, S, S);
    for (let i = 0; i < TILE_N; i++) for (let j = 0; j < TILE_N; j++) {
      const v = (r() * 2 - 1) * variation;
      const base = shade(hex, v);
      const px = i * T + g, py = j * T + g, w = T - 2 * g;
      x.fillStyle = base; x.fillRect(px, py, w, w);
      // hand-made glaze: pooled darker edges + a soft off-centre highlight
      const gr = x.createRadialGradient(px + w * (0.3 + r() * 0.4), py + w * (0.3 + r() * 0.4), 1, px + w / 2, py + w / 2, w * 0.75);
      gr.addColorStop(0, rgba(shade(base, 0.35), 0.28));
      gr.addColorStop(0.6, rgba(base, 0));
      gr.addColorStop(1, rgba(shade(base, -0.45), 0.3));
      x.fillStyle = gr; x.fillRect(px, py, w, w);
      for (let k = 0; k < 5; k++) {
        x.fillStyle = rgba(shade(base, r() > 0.5 ? 0.4 : -0.4), 0.08);
        x.fillRect(px + r() * w, py + r() * w, 1 + r() * 3, 1 + r() * 3);
      }
      const hgt = Math.round(190 + r() * 50);
      bx.fillStyle = `rgb(${hgt},${hgt},${hgt})`;
      bx.fillRect(px + 1, py + 1, w - 2, w - 2);
    }
    const mat = new THREE.MeshPhysicalMaterial({
      map: toTex(c), bumpMap: toTex(b, { srgb: false }), bumpScale: 0.5,
      color: 0xffffff, metalness: 0,
      roughness: gloss ? 0.16 : 0.72, clearcoat: gloss ? 0.7 : 0, clearcoatRoughness: 0.12,
    });
    mat.userData.tileSpan = TILE_N * size;
    return mat;
  });
}

/** Clone a tile() material with texture repeat set for a surface of widthM × heightM metres. */
export function fitTile(material, widthM, heightM) {
  const span = (material.userData && material.userData.tileSpan) || TILE_N * 0.1;
  const m = material.clone();
  m.userData.tileSpan = span;
  for (const k of ['map', 'bumpMap']) {
    if (material[k]) {
      const t = material[k].clone();
      t.repeat.set(Math.max(0.01, widthM / span), Math.max(0.01, heightM / span));
      t.needsUpdate = true;
      m[k] = t;
    }
  }
  return m;
}

/* ───────────────────────── rugs ───────────────────────── */

/** rugMaterial(pattern, hex1, hex2, wM, dM) — pattern: checker | solid | stripe | border | abstract */
export function rugMaterial(pattern = 'solid', hex1 = '#1c1a19', hex2 = '#efe6d5', wM = 2, dM = 3) {
  hex1 = normHex(hex1, '#b8a58c'); hex2 = normHex(hex2, luma(hex1) > 0.55 ? shade(hex1, -0.45) : '#efe6d5');
  wM = Math.max(0.3, wM || 2); dM = Math.max(0.3, dM || 3);
  return cached(`rug|${pattern}|${hex1}|${hex2}|${wM.toFixed(2)}|${dM.toFixed(2)}`, () => {
    const k = Math.min(512 / wM, 512 / dM, 170);
    const W = Math.round(wM * k), H = Math.round(dM * k);
    const c = makeCanvas(W, H), x = c.getContext('2d'), r = rng(hash(pattern + hex1 + hex2));
    x.fillStyle = hex1; x.fillRect(0, 0, W, H);
    if (pattern === 'checker') {
      const cols = Math.max(2, Math.round(wM / 0.25)), rows = Math.max(2, Math.round(dM / 0.25));
      const cw = W / cols, ch = H / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        x.fillStyle = (i + j) % 2 ? hex2 : hex1;
        x.fillRect(Math.floor(i * cw), Math.floor(j * ch), Math.ceil(cw), Math.ceil(ch));
      }
    } else if (pattern === 'stripe') {
      const band = 0.13 * k; let on = false;
      for (let y = 0; y < H; y += band) { if (on) { x.fillStyle = hex2; x.fillRect(0, y, W, band * (0.45 + r() * 0.5)); } on = !on; }
    } else if (pattern === 'border') {
      const m = 0.12 * k, t = 0.07 * k;
      x.strokeStyle = hex2; x.lineWidth = t; x.strokeRect(m + t / 2, m + t / 2, W - 2 * m - t, H - 2 * m - t);
      x.lineWidth = Math.max(1, t * 0.18); x.strokeRect(m + t * 1.6, m + t * 1.6, W - 2 * (m + t * 1.6), H - 2 * (m + t * 1.6));
    } else if (pattern === 'abstract') {
      const mid = mixHex(hex1, hex2, 0.5);
      for (let i = 0; i < 5; i++) {
        x.fillStyle = i % 2 ? hex2 : mid;
        x.beginPath();
        x.ellipse(r() * W, r() * H, W * (0.2 + r() * 0.3), H * (0.12 + r() * 0.2), r() * 3.14, 0, Math.PI * 2);
        x.fill();
      }
      x.strokeStyle = hex1; x.lineWidth = Math.max(2, 0.03 * k);
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(r() * W, r() * H, W * (0.25 + r() * 0.3), r() * 6.28, r() * 6.28 + 2.4); x.stroke(); }
    }
    // wool mottling
    for (let i = 0; i < W * H * 0.05; i++) {
      x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
      x.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
    }
    return new THREE.MeshStandardMaterial({
      map: toTex(c, { wrap: THREE.ClampToEdgeWrapping }), color: 0xffffff, roughness: 1, metalness: 0,
      bumpMap: withRepeat(bumpTex('wool'), wM * 3, dM * 3), bumpScale: 0.5,
    });
  });
}

/* ───────────────────────── wall art ───────────────────────── */

const ART_WORDS = ['CAFFÈ', 'SOL', 'CIAO', '1973', 'BUON GIORNO', 'LUNA', 'MARE', 'OLÉ'];

/**
 * artMaterial(shape, palette[], seed, aspect = w/h)
 * shape: 'geometric' | 'abstract' | 'photo' | 'typographic'
 */
export function artMaterial(shape = 'geometric', palette = [], seed = 1, aspect = 0.72) {
  const def = ['#7b1e22', '#ead9bd', '#6d8ea6', '#d7a3a0', '#2f241d'];
  const pal = (Array.isArray(palette) ? palette : []).filter((h) => typeof h === 'string').map((h) => normHex(h, null)).filter(Boolean);
  while (pal.length < 4) pal.push(def[pal.length % def.length]);
  aspect = THREE.MathUtils.clamp(aspect || 0.72, 0.3, 3.2);
  return cached(`art|${shape}|${pal.join(',')}|${seed}|${aspect.toFixed(2)}`, () => {
    const W = aspect >= 1 ? 512 : Math.round(512 * aspect), H = aspect >= 1 ? Math.round(512 / aspect) : 512;
    const c = makeCanvas(W, H), x = c.getContext('2d'), r = rng((seed >>> 0) + 17);
    // pick the lightest palette entry as paper
    const sorted = [...pal].sort((a, b) => luma(b) - luma(a));
    const paper = luma(sorted[0]) > 0.6 ? sorted[0] : '#ece2cf';
    const inks = pal.filter((h) => h !== paper);
    const ink = (i) => inks[i % inks.length];
    x.fillStyle = paper; x.fillRect(0, 0, W, H);

    if (shape === 'photo') {
      const sky = x.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mixHex(ink(1), '#ffffff', 0.45));
      sky.addColorStop(0.55, mixHex(paper, ink(0), 0.18));
      sky.addColorStop(1, mixHex(paper, ink(0), 0.4));
      x.fillStyle = sky; x.fillRect(0, 0, W, H);
      x.fillStyle = rgba(mixHex(ink(0), '#ffd9a0', 0.6), 0.9);
      x.beginPath(); x.arc(W * (0.3 + r() * 0.4), H * 0.42, Math.min(W, H) * 0.09, 0, 6.3); x.fill();
      for (let l = 0; l < 4; l++) {
        const y0 = H * (0.5 + l * 0.12);
        x.fillStyle = mixHex(ink(l), '#3a2e2a', 0.25 + l * 0.15);
        x.beginPath(); x.moveTo(0, H); x.lineTo(0, y0);
        const ph = r() * 6.28, f = 1 + r() * 2;
        for (let px = 0; px <= W; px += 8) x.lineTo(px, y0 + Math.sin((px / W) * 6.28 * f + ph) * H * 0.035 + Math.sin((px / W) * 17 + ph) * H * 0.008);
        x.lineTo(W, H); x.closePath(); x.fill();
      }
    } else if (shape === 'typographic') {
      const bg = ink(seed % inks.length), fg = luma(bg) > 0.5 ? '#2a1f1b' : paper;
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.strokeStyle = fg; x.lineWidth = Math.max(2, W * 0.008);
      x.strokeRect(W * 0.07, W * 0.07, W - W * 0.14, H - W * 0.14);
      const word = ART_WORDS[seed % ART_WORDS.length];
      // simple emblem
      x.fillStyle = fg;
      x.beginPath(); x.arc(W / 2, H * 0.38, Math.min(W, H) * 0.2, Math.PI, 0); x.fill();
      x.fillRect(W / 2 - Math.min(W, H) * 0.2, H * 0.38, Math.min(W, H) * 0.4, Math.min(W, H) * 0.035);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      let fs = Math.round(H * 0.13);
      x.font = `800 ${fs}px Poppins, "Helvetica Neue", Arial, sans-serif`;
      const mw = x.measureText(word).width || W * 0.6;
      if (mw > W * 0.74) { fs = Math.round(fs * (W * 0.74) / mw); x.font = `800 ${fs}px Poppins, "Helvetica Neue", Arial, sans-serif`; }
      x.fillText(word, W / 2, H * 0.66);
      x.font = `600 ${Math.round(H * 0.028)}px Poppins, "Helvetica Neue", Arial, sans-serif`;
      x.fillText('E D I Z I O N E   N º ' + (1 + (seed % 73)), W / 2, H * 0.8);
    } else if (shape === 'abstract') {
      // soft cut-out blobs, Matisse-ish
      x.fillStyle = luma(ink(0)) < 0.5 ? ink(0) : paper; x.fillRect(0, 0, W, H);
      const fg = luma(ink(0)) < 0.5 ? [paper, ink(1), ink(2)] : [ink(0), ink(1), ink(2)];
      for (let i = 0; i < 5; i++) {
        x.fillStyle = fg[i % fg.length];
        const cx = W * (0.2 + r() * 0.6), cy = H * (0.15 + r() * 0.7), R = Math.min(W, H) * (0.16 + r() * 0.2);
        x.beginPath();
        if (i % 2 === 0) {
          x.arc(cx, cy, R, 0, Math.PI * 2);
          x.arc(cx + R * 0.9, cy + R * 0.7, R * 0.62, 0, Math.PI * 2);
        } else {
          x.ellipse(cx, cy, R * 1.5, R * 0.6, r() * 3.14, 0, Math.PI * 2);
        }
        x.fill();
      }
      x.strokeStyle = fg[0]; x.lineWidth = Math.min(W, H) * 0.06; x.lineCap = 'round';
      x.beginPath(); x.arc(W * 0.5, H * (0.3 + r() * 0.4), Math.min(W, H) * 0.3, r() * 6.28, r() * 6.28 + 3); x.stroke();
    } else {
      // 'geometric' — Bauhaus blocks: quarter / half circles on a grid
      const cols = aspect >= 1.25 ? 4 : aspect >= 0.9 ? 3 : 2;
      const rows = Math.max(2, Math.round(cols / aspect));
      const cw = W / cols, ch = H / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const px = i * cw, py = j * ch, a = ink(Math.floor(r() * 8)), b = r() > 0.4 ? paper : ink(Math.floor(r() * 8) + 1);
        x.save(); x.beginPath(); x.rect(px, py, cw + 0.5, ch + 0.5); x.clip();
        x.fillStyle = b; x.fillRect(px, py, cw + 1, ch + 1);
        x.fillStyle = a === b ? ink(2) : a;
        const m = Math.floor(r() * 5), R = Math.max(cw, ch);
        x.beginPath();
        if (m === 0) x.arc(px, py, R, 0, Math.PI * 2);
        else if (m === 1) x.arc(px + cw, py + ch, R, 0, Math.PI * 2);
        else if (m === 2) x.arc(px + cw / 2, py + ch, Math.min(cw, ch) / 2, Math.PI, 0);
        else if (m === 3) x.arc(px + cw / 2, py + ch / 2, Math.min(cw, ch) * 0.36, 0, Math.PI * 2);
        else x.arc(px + cw, py, R, 0, Math.PI * 2);
        x.fill(); x.restore();
      }
    }
    // paper / canvas grain
    for (let i = 0; i < W * H * 0.03; i++) {
      x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      x.fillRect(r() * W, r() * H, 1 + r() * 2, 1);
    }
    return new THREE.MeshStandardMaterial({ map: toTex(c, { wrap: THREE.ClampToEdgeWrapping }), color: 0xffffff, roughness: 0.92, metalness: 0 });
  });
}

/** Paper bump for sculptural paper shades (exported for furniture.js). */
export function paperBump() { return bumpTex('paper'); }

/** Drop every cached material / texture (e.g. on hot reload). */
export function disposeMaterials() {
  for (const m of _mat.values()) m.dispose();
  for (const t of _tex.values()) t.dispose();
  _mat.clear(); _tex.clear();
}
