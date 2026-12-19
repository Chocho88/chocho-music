// furniture.js — procedural, parametric 3D stand-ins for real catalogue products.
// buildProduct(product, opts) → THREE.Group, sized from the product's real dimensions.
// Units: metres, Y up. Floor items: origin at footprint centre on the floor, front faces +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as M from './materials.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const PI = Math.PI;

/* ───────────────────────── catalogue defaults ───────────────────────── */

/** Default dimensions per slot, in centimetres. */
export const SLOT_DEFAULTS = {
  sofa: { w: 280, d: 98, h: 78, chaise_d: 160 },
  armchair: { w: 85, d: 85, h: 75 },
  coffee_table: { w: 120, d: 65, h: 38 },
  tv_console: { w: 200, d: 42, h: 45 },
  rug: { w: 200, d: 300, h: 1.2 },
  dining_table: { w: 200, d: 100, h: 75 },
  dining_chair: { w: 48, d: 54, h: 82 },
  accent_chair: { w: 46, d: 52, h: 86 },
  sideboard: { w: 170, d: 45, h: 78 },
  mirror: { w: 90, d: 3, h: 90 },
  pendant_living: { w: 70, d: 70, h: 40 },
  pendant_dining: { w: 65, d: 65, h: 30 },
  pendant_kitchen: { w: 32, d: 32, h: 26 },
  table_lamp: { w: 28, d: 28, h: 38 },
  floor_lamp: { w: 40, d: 40, h: 160 },
  curtain: { w: 300, d: 8, h: 250 },
  throw_cushion: { w: 45, d: 45, h: 14 },
  balcony_chair: { w: 65, d: 70, h: 78 },
  planter: { w: 40, d: 40, h: 40 },
  wall_art: { w: 100, d: 3.5, h: 140 },
  tv: { w: 145, d: 4, h: 83 },
};

const SHAPES = {
  sofa: ['L-modular-blocky', 'L-classic-legs', 'straight-3seat', 'curved'],
  armchair: ['blob-boucle', 'classic-arms-legs', 'shell-swivel', 'wood-frame'],
  coffee_table: ['oval-pedestal', 'round', 'rect-legs', 'organic'],
  tv_console: ['floating', 'legs', 'plinth'],
  rug: ['solid', 'checker', 'stripe', 'border', 'abstract'],
  dining_table: ['oval-pedestal', 'round-pedestal', 'rect-4legs', 'rect-trestle'],
  dining_chair: ['upholstered-wood-legs', 'bentwood', 'cantilever', 'shell-metal-legs', 'wishbone'],
  accent_chair: ['bentwood', 'upholstered-wood-legs', 'cantilever', 'shell-metal-legs', 'wishbone'],
  sideboard: ['rounded-plinth', 'legs', 'slatted'],
  mirror: ['round', 'arch', 'rect'],
  pendant_living: ['paper-sculpt', 'globe', 'dome', 'cloud-fabric', 'tiered-glass', 'linear', 'drum', 'rattan'],
  pendant_dining: ['cloud-fabric', 'globe', 'dome', 'paper-sculpt', 'tiered-glass', 'linear', 'drum', 'rattan'],
  pendant_kitchen: ['tiered-glass', 'globe', 'dome', 'cloud-fabric', 'paper-sculpt', 'linear', 'drum', 'rattan'],
  table_lamp: ['mushroom', 'shade-classic', 'globe'],
  floor_lamp: ['arc', 'tripod', 'column', 'shade-classic'],
  curtain: ['sheer', 'linen', 'blackout'],
  throw_cushion: ['cushion', 'throw'],
  balcony_chair: ['lounge', 'bistro', 'armchair', 'folding'],
  planter: ['cylinder', 'tapered', 'bowl', 'square'],
  wall_art: ['geometric', 'abstract', 'photo', 'typographic'],
  tv: ['panel'],
};
export { SHAPES as SLOT_SHAPES };

const pick = (shape, list) => (list.includes(shape) ? shape : list[0]);

/** Resolve a product's dimensions to metres, with per-slot defaults and sanity clamps. */
function dims(p) {
  const def = SLOT_DEFAULTS[p.slot] || { w: 60, d: 60, h: 60 };
  const src = p.dims_cm || {};
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
  const o = {};
  for (const k of Object.keys(def)) o[k] = num(src[k]) ?? def[k];
  const shape = p.shape || '';

  switch (p.slot) {
    case 'sofa': {
      const isL = !/straight|curved/.test(shape);
      if (o.d > 125) { // stores list the chaise depth as "depth" for corner sofas
        if (!num(src.chaise_d)) o.chaise_d = o.d;
        o.d = def.d;
      }
      o.w = clamp(o.w, 150, 400); o.d = clamp(o.d, 80, 118); o.h = clamp(o.h, 64, 98);
      o.chaise_d = isL ? clamp(o.chaise_d, o.d + 35, 235) : o.d;
      break;
    }
    case 'rug':
      if (!num(src.d) && num(src.h) > 20) o.d = num(src.h);
      o.h = 1.2; o.w = clamp(o.w, 60, 400); o.d = clamp(o.d, 60, 450);
      break;
    case 'mirror':
      if (!num(src.h)) o.h = shape === 'arch' ? o.w * 1.7 : o.w;
      o.d = def.d; o.w = clamp(o.w, 30, 200); o.h = clamp(o.h, 30, 220);
      break;
    case 'wall_art':
      o.d = def.d; o.w = clamp(o.w, 20, 260); o.h = clamp(o.h, 20, 220);
      break;
    case 'tv':
      o.d = def.d; o.w = clamp(o.w, 80, 220); o.h = clamp(o.h, 45, 125);
      break;
    case 'pendant_living': case 'pendant_dining': case 'pendant_kitchen':
      o.w = clamp(o.w, 12, 160);
      if (o.h > o.w * 1.25 || o.h < o.w * 0.12) o.h = o.w * (def.h / def.w); // listed height usually includes the cord
      break;
    case 'table_lamp':
      o.h = clamp(o.h, 18, 75); o.w = clamp(o.w, 12, Math.min(55, o.h * 1.1));
      break;
    case 'floor_lamp':
      o.h = clamp(o.h, 110, 225); o.w = clamp(o.w, 20, 70);
      break;
    case 'dining_table':
      o.w = clamp(o.w, 90, 320); o.d = clamp(o.d, 70, 140); o.h = clamp(o.h, 70, 79);
      if (shape === 'round-pedestal') o.d = o.w = clamp(Math.min(o.w, Math.max(o.d, 90)), 90, 180);
      break;
    case 'dining_chair': case 'accent_chair':
      o.w = clamp(o.w, 40, 62); o.d = clamp(o.d, 42, 64); o.h = clamp(o.h, 72, 100);
      break;
    case 'coffee_table':
      o.w = clamp(o.w, 45, 180); o.d = clamp(o.d, 40, 120); o.h = clamp(o.h, 25, 52);
      if (shape === 'round') o.d = o.w = Math.min(o.w, Math.max(o.d, 45));
      break;
    case 'tv_console':
      o.w = clamp(o.w, 100, 300); o.d = clamp(o.d, 30, 60); o.h = clamp(o.h, 28, 75);
      break;
    case 'sideboard':
      o.w = clamp(o.w, 80, 260); o.d = clamp(o.d, 32, 60); o.h = clamp(o.h, 60, 110);
      break;
    case 'armchair':
      o.w = clamp(o.w, 60, 120); o.d = clamp(o.d, 60, 115); o.h = clamp(o.h, 62, 105);
      break;
    case 'balcony_chair':
      o.w = clamp(o.w, 40, 90); o.d = clamp(o.d, 42, 100); o.h = clamp(o.h, 65, 100);
      break;
    case 'planter':
      o.w = clamp(o.w, 18, 80); o.d = o.w; o.h = clamp(o.h, 15, 80);
      break;
    case 'throw_cushion':
      o.w = clamp(o.w, 30, 70); o.d = clamp(o.d, 30, 70); o.h = clamp(o.h, 8, 20);
      break;
    default:
      for (const k of ['w', 'd', 'h']) o[k] = clamp(o[k], def[k] * 0.4, def[k] * 2.2);
  }
  const m = {};
  for (const k of Object.keys(o)) m[k] = o[k] / 100;
  return m;
}

/** Footprint (metres) the model actually occupies on the floor / wall. */
export function footprint(product, opts = {}) {
  const p = product || {};
  const D = dims(p);
  switch (p.slot) {
    case 'sofa': {
      const shape = pick(p.shape, SHAPES.sofa);
      if (shape === 'curved') { const c = curvedSofaDims(D); return { w: D.w, d: c.depth }; }
      return { w: D.w, d: shape.startsWith('L-') ? D.chaise_d : D.d };
    }
    case 'pendant_living': case 'pendant_dining': case 'pendant_kitchen':
      return pick(p.shape, SHAPES[p.slot]) === 'linear' ? { w: Math.max(D.w, 0.8), d: 0.08 } : { w: D.w, d: D.w };
    case 'floor_lamp':
      return pick(p.shape, SHAPES.floor_lamp) === 'arc' ? { w: 1.35, d: 0.4 } : { w: Math.max(D.w, 0.36), d: Math.max(D.w, 0.36) };
    case 'curtain': return { w: opts.width || D.w, d: 0.12 };
    case 'throw_cushion': return pick(p.shape, SHAPES.throw_cushion) === 'throw' ? { w: 0.6, d: 0.6 } : { w: D.w, d: 0.2 };
    case 'planter': return { w: D.w, d: D.w };
    case 'coffee_table': case 'dining_table': return { w: D.w, d: D.d };
    default: return { w: D.w, d: D.d };
  }
}

/* ───────────────────────── mesh helpers ───────────────────────── */

function sh(m, cast = true, recv = true) { m.castShadow = cast; m.receiveShadow = recv; return m; }
function at(m, x, y, z) { m.position.set(x, y, z); return m; }
function add(g, ...ms) { for (const m of ms) if (m) g.add(m); return g; }

function rbox(w, h, d, r, mat, seg = 3) {
  r = Math.max(0.001, Math.min(r, Math.min(w, h, d) / 2 - 0.0005));
  return sh(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat));
}
function box(w, h, d, mat) { return sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); }
function cyl(rTop, rBot, h, mat, seg = 32, open = false) {
  return sh(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open), mat));
}
/** Lathe from [[r, y], …] listed bottom → top (outward normals). */
function lathe(pts, mat, seg = 48) {
  return sh(new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg), mat));
}
function tube(pts, r, mat, { closed = false, seg = 48, rad = 8 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (Array.isArray(p) ? V3(...p) : p)), closed, 'catmullrom', 0.5);
  return sh(new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, rad, closed), mat));
}
/** Straight tapered strut between two points (radius rA at a, rB at b). */
function strut(a, b, rA, rB, mat, seg = 12) {
  a = Array.isArray(a) ? V3(...a) : a; b = Array.isArray(b) ? V3(...b) : b;
  const dir = b.clone().sub(a), len = dir.length();
  const m = cyl(rB, rA, len, mat, seg);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  return m;
}
/** Polyline with rounded corners → tube (bent metal / steam-bent wood). */
function roundedPath(pts, cr = 0.04) {
  const P = pts.map((v) => (Array.isArray(v) ? V3(...v) : v.clone()));
  const path = new THREE.CurvePath();
  let prev = P[0];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1];
    const r = Math.min(cr, a.distanceTo(b) / 2.02, b.distanceTo(c) / 2.02);
    const p1 = b.clone().add(a.clone().sub(b).setLength(r));
    const p2 = b.clone().add(c.clone().sub(b).setLength(r));
    if (prev.distanceTo(p1) > 1e-5) path.add(new THREE.LineCurve3(prev.clone(), p1));
    path.add(new THREE.QuadraticBezierCurve3(p1.clone(), b.clone(), p2));
    prev = p2;
  }
  path.add(new THREE.LineCurve3(prev.clone(), P[P.length - 1]));
  return path;
}
function pipe(pts, r, mat, { cr = 0.04, seg = 72, rad = 8 } = {}) {
  return sh(new THREE.Mesh(new THREE.TubeGeometry(roundedPath(pts, cr), seg, r, rad, false), mat));
}

/* 2D outlines (shape Y maps to world −Z once laid flat) */
function stadium(w, d) {
  if (d > w) { const s = stadium(d, w); const pts = s.getPoints(16).map((p) => new THREE.Vector2(-p.y, p.x)); return new THREE.Shape(pts); }
  const s = new THREE.Shape(), r = d / 2, hx = Math.max(0, w / 2 - r);
  s.moveTo(-hx, -r); s.lineTo(hx, -r);
  s.absarc(hx, 0, r, -PI / 2, PI / 2, false);
  s.lineTo(-hx, r);
  s.absarc(-hx, 0, r, PI / 2, PI * 1.5, false);
  return s;
}
function circle(r) { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, PI * 2, false); return s; }
function rrect(w, d, r) {
  r = Math.min(r, w / 2 - 0.001, d / 2 - 0.001);
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5, false);
  return s;
}
/** Soft "super-ellipse" table outline. */
function superEllipse(w, d, n = 2.6, seg = 72) {
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(new THREE.Vector2(Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * w / 2, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * d / 2));
  }
  return new THREE.Shape(pts);
}
function sectorShape(rIn, rOut, theta, center = PI / 2) {
  const a0 = center - theta / 2, a1 = center + theta / 2, s = new THREE.Shape();
  s.moveTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
  s.absarc(0, 0, rOut, a0, a1, false);
  s.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
  s.absarc(0, 0, rIn, a1, a0, true);
  s.closePath();
  return s;
}
function archShape(w, h) {
  const s = new THREE.Shape(), r = w / 2, y0 = -h / 2, yArc = h / 2 - r;
  s.moveTo(-r, y0); s.lineTo(r, y0); s.lineTo(r, yArc);
  s.absarc(0, yArc, r, 0, PI, false);
  s.lineTo(-r, y0);
  return s;
}
function blobShape(w, d, seed = 1) {
  const r = M.rng(seed + 5), n = 7, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, k = 0.78 + r() * 0.3;
    pts.push(new THREE.Vector3(Math.cos(a) * w / 2 * k, Math.sin(a) * d / 2 * k * (i === 1 || i === 2 ? 0.8 : 1), 0));
  }
  const c = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.6);
  const out = c.getPoints(72).map((p) => new THREE.Vector2(p.x, p.y));
  // normalise to exactly w × d
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of out) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  for (const p of out) { p.x = ((p.x - minX) / (maxX - minX) - 0.5) * w; p.y = ((p.y - minY) / (maxY - minY) - 0.5) * d; }
  return new THREE.Shape(out);
}

/** Horizontal slab from a 2D outline: bottom at y = 0, thickness t. */
function slab(shape, t, mat, { bevel = 0.008, curve = 24 } = {}) {
  const b = Math.max(0.0005, Math.min(bevel, t / 2 - 0.0005));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: curve });
  g.rotateX(-PI / 2); g.translate(0, b, 0);
  return sh(new THREE.Mesh(g, mat));
}
/** Vertical panel from a 2D outline in the XY plane, centred on z = 0, thickness t. */
function panel(shape, t, mat, { bevel = 0.006, curve = 24 } = {}) {
  const b = Math.max(0.0005, Math.min(bevel, t / 2 - 0.0005));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: curve });
  g.translate(0, 0, -(t - 2 * b) / 2);
  return sh(new THREE.Mesh(g, mat));
}

/** Re-centre a group's content on x = 0, z = 0 (keeps y). */
function centerXZ(g) {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3());
  for (const ch of g.children) { ch.position.x -= c.x; ch.position.z -= c.z; }
  return g;
}

function glowMesh(g, mesh) {
  mesh.castShadow = false; mesh.receiveShadow = false;
  (g.userData.glow || (g.userData.glow = [])).push(mesh);
  return mesh;
}
function setLamp(g, x, y, z, power, color = '#ffd7a8') {
  g.userData.lamp = { pos: V3(x, y, z), color, power };
}

/* ───────────────────────── material pickers ───────────────────────── */

const textOf = (p) => `${p.material || ''} ${p.name || ''} ${p.color_name || ''}`.toLowerCase();
const colorOf = (p, fb) => M.normHex(p.color_hex, fb);
const color2Of = (p, fb) => M.normHex(p.color2_hex, fb);

function hsl(hex) { const c = new THREE.Color(M.normHex(hex)); const o = {}; c.getHSL(o, THREE.SRGBColorSpace); return o; }
function isWoodTone(hex) {
  const { h, s, l } = hsl(hex);
  return h > 0.03 && h < 0.14 && s > 0.15 && s < 0.85 && l > 0.1 && l < 0.72;
}

const RX = {
  boucle: /boucl|בוקלה|teddy|טדי|sherpa|פרוות/,
  velvet: /velvet|velour|קטיפה/,
  leather: /leather|עור |עור$|דמוי עור/,
  linen: /linen|פשתן|cotton|כותנה|weave|אריג|canvas/,
  wood: /wood|oak|walnut|ash|beech|birch|pine|teak|acacia|bamboo|veneer|עץ|אלון|אגוז|פורניר|בוק|טיק|שיטה|במבוק|אורן/,
  glassy: /glass|זכוכית/,
  stone: /marble|stone|travertine|terrazzo|granite|ceramic top|sintered|שיש|אבן|טרוורטין|טרצו|גרניט|קרמי/,
  metal: /metal|steel|iron|chrome|brass|alumin|nickel|מתכת|פלדה|ברזל|כרום|פליז|אלומיניום|ניקל|נירוסטה/,
  lacquer: /lacquer|mdf|painted|laminate|melamine|לכה|צבוע|למינציה|פורמייקה|מלמין/,
  slat: /slat|ribbed|flut|reeded|חריצ|סלט|מחורץ|פסי עץ/,
  rattan: /rattan|wicker|cane|ראטן|קש|נצרים/,
};

function upholstery(p, defKind = 'linen') {
  const s = textOf(p);
  let kind = defKind;
  if (RX.boucle.test(s)) kind = 'boucle';
  else if (RX.velvet.test(s)) kind = 'velvet';
  else if (RX.leather.test(s)) kind = 'leather';
  else if (RX.linen.test(s)) kind = 'linen';
  return M.fabric(colorOf(p, '#b9ad9c'), { kind });
}

/** Main hard surface of a product (table top, cabinet body). */
function surface(p, hex, { def = 'wood', vertical = false, gloss = 0.35 } = {}) {
  const s = textOf(p);
  let kind = def;
  if (RX.wood.test(s)) kind = 'wood';
  else if (RX.glassy.test(s)) kind = 'glass';
  else if (RX.stone.test(s)) kind = 'stone';
  else if (RX.metal.test(s)) kind = 'metal';
  else if (RX.lacquer.test(s)) kind = 'lacquer';
  else if (def === 'wood' && !isWoodTone(hex)) kind = 'lacquer';
  switch (kind) {
    case 'glass': return M.glass(M.luma(hex) < 0.3 ? '#3a3f42' : '#dfeee9', { opacity: M.luma(hex) < 0.3 ? 0.55 : 0.3 });
    case 'stone': return M.stone(hex);
    case 'metal': return M.metal(hex, { rough: 0.35 });
    case 'lacquer': return M.paint(hex, { rough: 0.42 });
    default: return M.wood(hex, { vertical, gloss });
  }
}

/** Legs / frame material from the secondary colour. */
function legMat(p, defHex = '#3b2a1f') {
  const s = textOf(p), c2 = M.normHex(p.color2_hex, null);
  if (RX.metal.test(s) && (!c2 || !isWoodTone(c2))) return M.metal(c2 || '#1c1c1c', { rough: 0.32 });
  if (c2 && !isWoodTone(c2)) return M.luma(c2) < 0.22 ? M.paint(c2, { rough: 0.5 }) : M.metal(c2, { rough: 0.3 });
  return M.wood(c2 || defHex, { vertical: true });
}
function fittingHex(p) {
  return M.normHex(p.color2_hex, p.style === 'A' ? '#b08d57' : p.style === 'B' ? '#c9b99a' : '#1b1b1b');
}
/** Emissive shade: pale shades glow strongly, coloured shades glow softly in their own colour. */
function shadeGlow(hex, { bright = 1.25, dim = 0.3, double = false } = {}) {
  const L = M.luma(hex);
  return M.glow(hex, L > 0.6 ? bright : dim + L * 0.5, { double });
}

/* ───────────────────────── SOFAS ───────────────────────── */

function curvedSofaDims(D) {
  const theta = 1.45;
  const R = D.w / (2 * Math.sin(theta / 2));
  const depth = R - (R - D.d) * Math.cos(theta / 2);
  return { theta, R, depth };
}

function buildSofa(p, o) {
  const D = dims(p);
  const shape = pick(p.shape, SHAPES.sofa);
  const blocky = shape === 'L-modular-blocky';
  const fab = upholstery(p, blocky || shape === 'curved' ? 'boucle' : 'linen');
  const g = new THREE.Group();
  const { w, d } = D, h = D.h;

  if (shape === 'curved') {
    const { theta, R } = curvedSofaDims(D);
    const seatTop = 0.42, backT = 0.3;
    const plinth = slab(sectorShape(R - d + 0.08, R - 0.06, theta - 0.06), 0.04, M.paint('#1d1a18', { rough: 0.8 }), { bevel: 0.002, curve: 32 });
    const seat = at(slab(sectorShape(R - d, R - backT + 0.05, theta), seatTop - 0.035, fab, { bevel: 0.07, curve: 40 }), 0, 0.035, 0);
    const back = at(slab(sectorShape(R - backT, R, theta), h - 0.035, fab, { bevel: 0.09, curve: 40 }), 0, 0.035, 0);
    add(g, plinth, seat, back);
    // end bolsters
    for (const s of [-1, 1]) {
      const a = PI / 2 + s * (theta / 2 - 0.09), rm = R - d / 2 - 0.05;
      const b = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, d * 0.45, 6, 14), fab));
      b.rotation.z = PI / 2; b.rotation.y = a; // lie along the radius
      at(b, Math.cos(a) * rm, seatTop + 0.11, -Math.sin(a) * rm);
      g.add(b);
    }
    return centerXZ(g);
  }

  const isL = shape.startsWith('L-');
  const sx = o.mirror ? -1 : 1;
  const X = (x) => x * sx;
  const cd = isL ? D.chaise_d : d;
  const zB = -cd / 2;

  if (blocky) {
    const legH = 0.035, seatTop = 0.43, backT = 0.3, armW = 0.26, armH = 0.6;
    const hh = Math.max(h, 0.68);
    const runW = w - armW;
    const n = Math.max(2, Math.round(runW / 0.95)), mw = runW / n;
    const plinth = M.paint('#1d1a18', { rough: 0.8 });
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + armW + mw * (i + 0.5);
      const depth = isL && i === n - 1 ? cd : d;
      const sd = depth - backT + 0.03;
      add(g,
        at(rbox(mw - 0.014, hh - legH, backT, 0.115, fab, 4), X(cx), legH + (hh - legH) / 2, zB + backT / 2),
        at(rbox(mw - 0.014, seatTop - legH, sd, 0.1, fab, 4), X(cx), legH + (seatTop - legH) / 2, zB + backT - 0.03 + sd / 2),
        at(box(mw - 0.12, legH, depth - 0.12, plinth), X(cx), legH / 2, zB + depth / 2));
    }
    add(g,
      at(rbox(armW - 0.012, armH - legH, d, 0.115, fab, 4), X(-w / 2 + armW / 2), legH + (armH - legH) / 2, zB + d / 2),
      at(box(armW - 0.1, legH, d - 0.12, plinth), X(-w / 2 + armW / 2), legH / 2, zB + d / 2));
    return g;
  }

  // classic: frame on legs, loose seat + back cushions
  const legH = 0.14, frameH = 0.17, armW = 0.17, armH = 0.62, backT = 0.15;
  const legs = legMat(p);
  const armL = true, armR = !isL;                     // the chaise end stays open
  const x0 = -w / 2 + (armL ? armW : 0), x1 = w / 2 - (armR ? armW : 0);
  const iw = x1 - x0;
  const n = clamp(Math.round(iw / 0.8), 2, 4), cw = iw / n;
  add(g, at(rbox(w, frameH, d, 0.05, fab), 0, legH + frameH / 2, zB + d / 2));
  add(g, at(rbox(w, h - 0.12 - legH, backT, 0.06, fab), 0, legH + (h - 0.12 - legH) / 2, zB + backT / 2));
  if (armL) add(g, at(rbox(armW, armH - legH, d, 0.07, fab), X(-w / 2 + armW / 2), legH + (armH - legH) / 2, zB + d / 2));
  if (armR) add(g, at(rbox(armW, armH - legH, d, 0.07, fab), X(w / 2 - armW / 2), legH + (armH - legH) / 2, zB + d / 2));
  if (isL) add(g, at(rbox(cw, frameH, cd, 0.05, fab), X(x1 - cw / 2), legH + frameH / 2, zB + cd / 2));
  const seatY = legH + frameH;
  for (let i = 0; i < n; i++) {
    const cx = x0 + cw * (i + 0.5), chaise = isL && i === n - 1;
    const sd = (chaise ? cd : d) - backT + 0.02;
    add(g, at(rbox(cw - 0.012, 0.15, sd, 0.06, fab, 4), X(cx), seatY + 0.07, zB + backT + sd / 2 - 0.005));
    const bcH = clamp(h + 0.03 - (seatY + 0.14), 0.28, 0.5);
    const bc = rbox(cw - 0.03, bcH, 0.2, 0.09, fab, 4);
    bc.rotation.x = -0.13;
    add(g, at(bc, X(cx), seatY + 0.13 + bcH / 2, zB + backT + 0.085));
  }
  const lz = [zB + 0.08, zB + d - 0.08], lx = [-w / 2 + 0.08, 0, w / 2 - 0.08];
  for (const x of lx) for (const z of lz) add(g, at(cyl(0.024, 0.015, legH, legs, 12), X(x), legH / 2, z));
  if (isL) add(g, at(cyl(0.024, 0.015, legH, legs, 12), X(x1 - 0.08), legH / 2, zB + cd - 0.08), at(cyl(0.024, 0.015, legH, legs, 12), X(x1 - cw + 0.08), legH / 2, zB + cd - 0.08));
  return g;
}

/* ───────────────────────── ARMCHAIRS ───────────────────────── */

function buildArmchair(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES.armchair);
  const g = new THREE.Group();
  const legs = legMat(p);

  if (shape === 'blob-boucle') {
    const fab = upholstery(p, 'boucle');
    const seatTop = 0.4;
    add(g, at(cyl(w * 0.36, w * 0.36, 0.03, M.paint('#1d1a18', { rough: 0.8 }), 24), 0, 0.015, 0));
    add(g, at(rbox(w * 0.94, seatTop - 0.03, d * 0.9, 0.16, fab, 5), 0, 0.03 + (seatTop - 0.03) / 2, 0.02));
    add(g, at(rbox(w * 0.6, 0.12, d * 0.58, 0.06, fab, 4), 0, seatTop + 0.035, 0.1));
    // fat back roll
    const br = clamp((h - seatTop) * 0.56, 0.16, 0.26);
    const roll = sh(new THREE.Mesh(new THREE.CapsuleGeometry(br, Math.max(0.05, w - 2 * br - 0.04), 8, 20), fab));
    roll.rotation.z = PI / 2; roll.scale.set(1.12, 1, 1); // local X (after rotation = world Y) a touch taller
    add(g, at(roll, 0, h - br * 1.12, -d / 2 + br + 0.02));
    // side rolls wrapping forward as arms
    const ar = br * 0.72;
    for (const s of [-1, 1]) {
      const arm = sh(new THREE.Mesh(new THREE.CapsuleGeometry(ar, d * 0.42, 8, 16), fab));
      arm.rotation.x = PI / 2;
      add(g, at(arm, s * (w / 2 - ar - 0.01), seatTop + ar * 0.75, -d * 0.08));
    }
    return g;
  }

  if (shape === 'shell-swivel') {
    const fab = upholstery(p, 'velvet');
    const metalM = M.metal(color2Of(p, '#1c1c1c'), { rough: 0.3 });
    const R = Math.min(w, d) / 2, seatY = 0.26, seatTop = 0.43;
    add(g, at(cyl(R * 0.62, R * 0.66, 0.018, metalM, 40), 0, 0.009, 0), at(cyl(0.032, 0.032, seatY, metalM, 16), 0, seatY / 2, 0));
    add(g, at(lathe([[0, 0], [R * 0.86, 0], [R * 0.93, 0.04], [R * 0.93, seatTop - seatY - 0.05], [R * 0.84, seatTop - seatY], [0, seatTop - seatY]], fab, 40), 0, seatY, 0));
    const shellH = h - seatY - 0.02;
    const shell = slab(sectorShape(R - 0.085, R + 0.01, PI * 1.22), shellH, fab, { bevel: 0.038, curve: 40 });
    // slope the top edge down toward the front so the sides read as arms
    const pos = shell.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), z = pos.getZ(i);
      const fwd = clamp((z + R) / (1.34 * R), 0, 1);        // 0 at the back, 1 at the arm tips
      const k = clamp((y - 0.1) / (shellH - 0.1), 0, 1);
      pos.setY(i, y - k * fwd * fwd * shellH * 0.5);
    }
    shell.geometry.computeVertexNormals();
    add(g, at(shell, 0, seatY + 0.02, 0));
    return g;
  }

  if (shape === 'wood-frame') {
    const fab = upholstery(p, 'linen');
    const frame = M.wood(color2Of(p, '#8a5a34'), { vertical: true });
    const frameH = M.wood(color2Of(p, '#8a5a34'));
    const armY = 0.56, seatY = 0.3;
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.03);
      add(g,
        strut([x, 0, d / 2 - 0.06], [x, armY, d / 2 - 0.1], 0.018, 0.022, frame),
        strut([x, 0, -d / 2 + 0.13], [x, h * 0.9, -d / 2 + 0.02], 0.018, 0.02, frame),
        at(rbox(0.06, 0.028, d * 0.86, 0.012, frameH), x, armY + 0.014, -0.03),
        at(box(0.03, 0.045, d * 0.74, frameH), x, seatY - 0.03, 0));
    }
    add(g, at(box(w - 0.08, 0.045, 0.03, frameH), 0, seatY - 0.03, d / 2 - 0.09), at(box(w - 0.08, 0.045, 0.03, frameH), 0, seatY - 0.03, -d / 2 + 0.07));
    const seat = rbox(w - 0.13, 0.14, d * 0.72, 0.055, fab, 4); seat.rotation.x = -0.07;
    const backH = clamp(h - seatY - 0.1, 0.3, 0.6);
    const back = rbox(w - 0.13, backH, 0.14, 0.06, fab, 4); back.rotation.x = -0.22;
    add(g, at(seat, 0, seatY + 0.07, 0.04), at(back, 0, seatY + 0.09 + backH / 2, -d / 2 + 0.2));
    return g;
  }

  // classic-arms-legs
  const fab = upholstery(p, 'linen');
  const legH = 0.16, frameH = 0.16, armW = 0.15, armH = 0.6, backT = 0.14, zB = -d / 2;
  add(g, at(rbox(w, frameH, d, 0.05, fab), 0, legH + frameH / 2, 0));
  add(g, at(rbox(w, h - 0.08 - legH, backT, 0.06, fab), 0, legH + (h - 0.08 - legH) / 2, zB + backT / 2));
  for (const s of [-1, 1]) add(g, at(rbox(armW, armH - legH, d, 0.07, fab), s * (w / 2 - armW / 2), legH + (armH - legH) / 2, 0));
  const sd = d - backT + 0.02;
  const seatTop = legH + frameH + 0.14;
  add(g, at(rbox(w - 2 * armW - 0.012, 0.15, sd, 0.06, fab, 4), 0, seatTop - 0.07, zB + backT + sd / 2));
  const bcH = clamp(h + 0.03 - seatTop, 0.26, 0.5);
  const bc = rbox(w - 2 * armW - 0.03, bcH, 0.19, 0.085, fab, 4); bc.rotation.x = -0.14;
  add(g, at(bc, 0, seatTop - 0.01 + bcH / 2, zB + backT + 0.085));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(g, strut([sx * (w / 2 - 0.08), legH, sz * (d / 2 - 0.08)], [sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05)], 0.024, 0.014, legs));
  }
  return g;
}

/* ───────────────────────── TABLES ───────────────────────── */

function buildCoffeeTable(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES.coffee_table);
  const hex = colorOf(p, '#6b4226');
  const top = surface(p, hex), body = surface(p, hex, { vertical: true });
  const solid = top.transparent ? legMat(p, '#2a2420') : body;
  const g = new THREE.Group();

  if (shape === 'oval-pedestal') {
    const t = 0.05, r = Math.min(d * 0.27, w * 0.15);
    add(g, at(slab(stadium(w, d), t, top, { bevel: 0.014, curve: 28 }), 0, h - t, 0));
    for (const s of [-1, 1]) add(g, at(cyl(r, r, h - t, solid, 36), s * (w / 2 - r - w * 0.1), (h - t) / 2, 0));
  } else if (shape === 'round') {
    const t = 0.03, R = w / 2, legs = top.transparent || RX.stone.test(textOf(p)) ? legMat(p, '#2a2420') : body;
    add(g, at(slab(circle(R), t, top, { bevel: 0.009, curve: 48 }), 0, h - t, 0));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2 + PI / 6;
      add(g, strut([Math.cos(a) * R * 0.55, h - t, Math.sin(a) * R * 0.55], [Math.cos(a) * R * 0.78, 0, Math.sin(a) * R * 0.78], 0.02, 0.013, legs));
    }
    const brace = sh(new THREE.Mesh(new THREE.TorusGeometry(R * 0.655, 0.008, 8, 48), legs)); brace.rotation.x = PI / 2;
    add(g, at(brace, 0, (h - t) * 0.45, 0));
  } else if (shape === 'organic') {
    const t = 0.045, legs = top.transparent ? legMat(p, '#2a2420') : body;
    add(g, at(slab(blobShape(w, d, M.hash(p.id || 'organic')), t, top, { bevel: 0.014, curve: 12 }), 0, h - t, 0));
    for (const [x, z, r] of [[-w * 0.26, d * 0.12, 0.06], [w * 0.24, d * 0.16, 0.05], [w * 0.04, -d * 0.22, 0.055]]) {
      add(g, at(cyl(r, r * 0.9, h - t, legs, 24), x, (h - t) / 2, z));
    }
  } else { // rect-legs
    const t = 0.035, legs = legMat(p, hex), inset = 0.05;
    add(g, at(slab(rrect(w, d, 0.03), t, top, { bevel: 0.006 }), 0, h - t, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, at(box(0.035, h - t, 0.035, legs), sx * (w / 2 - inset), (h - t) / 2, sz * (d / 2 - inset)));
    add(g, at(slab(rrect(w - 2 * inset, d - 2 * inset, 0.01), 0.018, surface(p, hex), { bevel: 0.003 }), 0, 0.11, 0));
  }
  return g;
}

function buildDiningTable(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES.dining_table);
  const hex = colorOf(p, '#6b4226');
  const top = surface(p, hex, { gloss: 0.45 }), body = surface(p, hex, { vertical: true });
  const legM = top.transparent || RX.stone.test(textOf(p)) || M.normHex(p.color2_hex, null) ? legMat(p, '#2a2420') : body;
  const g = new THREE.Group();
  const t = 0.04;

  if (shape === 'oval-pedestal') {
    add(g, at(slab(superEllipse(w, d, 2.7), t, top, { bevel: 0.014 }), 0, h - t, 0));
    const pw = w * 0.42, pd = d * 0.4;
    add(g, at(slab(stadium(pw, pd), h - t - 0.02, legM, { bevel: 0.01, curve: 28 }), 0, 0.02, 0));
    add(g, slab(stadium(pw + 0.06, pd + 0.06), 0.022, legM, { bevel: 0.006, curve: 28 }));
  } else if (shape === 'round-pedestal') {
    const R = w / 2;
    add(g, at(slab(circle(R), t, top, { bevel: 0.014, curve: 56 }), 0, h - t, 0));
    const H = h - t;
    add(g, lathe([[0, 0], [R * 0.52, 0], [R * 0.52, 0.02], [R * 0.16, 0.09], [0.07, H * 0.45], [0.075, H * 0.75], [R * 0.3, H - 0.01], [R * 0.3, H], [0, H]], legM, 48));
  } else if (shape === 'rect-trestle') {
    add(g, at(slab(rrect(w, d, 0.02), t, top, { bevel: 0.006 }), 0, h - t, 0));
    const H = h - t, lx = w / 2 - 0.3;
    for (const s of [-1, 1]) {
      add(g,
        strut([s * lx, H, 0], [s * lx, 0.03, d / 2 - 0.1], 0.03, 0.03, legM, 4),
        strut([s * lx, H, 0], [s * lx, 0.03, -d / 2 + 0.1], 0.03, 0.03, legM, 4),
        at(box(0.07, 0.05, d - 0.16, legM), s * lx, H - 0.025, 0),
        at(box(0.07, 0.04, d - 0.12, legM), s * lx, 0.02, 0));
    }
    add(g, at(box(2 * lx, 0.06, 0.035, legM), 0, H * 0.42, 0));
  } else { // rect-4legs
    add(g, at(slab(rrect(w, d, 0.025), t, top, { bevel: 0.006 }), 0, h - t, 0));
    const H = h - t, inset = 0.06;
    add(g, at(box(w - 0.2, 0.07, 0.022, legM), 0, H - 0.035, d / 2 - 0.085), at(box(w - 0.2, 0.07, 0.022, legM), 0, H - 0.035, -d / 2 + 0.085),
      at(box(0.022, 0.07, d - 0.2, legM), w / 2 - 0.085, H - 0.035, 0), at(box(0.022, 0.07, d - 0.2, legM), -w / 2 + 0.085, H - 0.035, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(g, strut([sx * (w / 2 - inset - 0.02), H, sz * (d / 2 - inset - 0.02)], [sx * (w / 2 - inset), 0, sz * (d / 2 - inset)], 0.034, 0.022, legM, 16));
    }
  }
  return g;
}

/* ───────────────────────── CHAIRS ───────────────────────── */

function buildChair(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES[p.slot] || SHAPES.dining_chair);
  const g = new THREE.Group();
  const sH = 0.46;
  const hex = colorOf(p, '#7b1e22');

  if (shape === 'bentwood') {
    const mat = isWoodTone(hex) || RX.wood.test(p.material || '') && !M.normHex(p.color_hex, null) ? M.wood(hex, { vertical: true, gloss: 0.5 }) : M.paint(hex, { rough: 0.38 });
    const R = Math.min(w, d) * 0.43, r = 0.0125, zb = -R * 0.82;
    add(g, at(cyl(R, R * 0.97, 0.03, mat, 40), 0, sH - 0.015, 0));
    const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(R * 0.7, 0.009, 8, 40), mat)); ring.rotation.x = PI / 2;
    add(g, at(ring, 0, sH * 0.42, 0));
    // front legs
    for (const s of [-1, 1]) add(g, strut([s * R * 0.62, sH - 0.02, R * 0.62], [s * R * 0.78, 0, R * 0.8], r * 1.15, r * 0.9, mat));
    // back legs flow into the outer hoop
    add(g, tube([[-R * 0.82, 0, zb - 0.05], [-R * 0.7, sH * 0.6, zb + 0.01], [-R * 0.68, sH, zb + 0.02], [-R * 0.66, h * 0.82, zb - 0.05], [-R * 0.42, h * 0.97, zb - 0.09], [0, h, zb - 0.1],
      [R * 0.42, h * 0.97, zb - 0.09], [R * 0.66, h * 0.82, zb - 0.05], [R * 0.68, sH, zb + 0.02], [R * 0.7, sH * 0.6, zb + 0.01], [R * 0.82, 0, zb - 0.05]], r, mat, { seg: 80 }));
    // inner hoop
    add(g, tube([[-R * 0.4, sH, zb + 0.1], [-R * 0.4, h * 0.74, zb - 0.03], [-R * 0.22, h * 0.86, zb - 0.07], [0, h * 0.88, zb - 0.08], [R * 0.22, h * 0.86, zb - 0.07], [R * 0.4, h * 0.74, zb - 0.03], [R * 0.4, sH, zb + 0.1]], r * 0.85, mat, { seg: 56 }));
    return g;
  }

  if (shape === 'cantilever') {
    const frame = M.metal(color2Of(p, '#c9ccd1'), { rough: 0.14 });
    const pad = upholstery(p, 'leather');
    const xs = w / 2 - 0.02, r = 0.0125, zf = d / 2 - 0.03, zb = -d / 2 + 0.05;
    add(g, pipe([[-xs, h, zb - 0.02], [-xs, sH, zb + 0.03], [-xs, sH, zf], [-xs, r, zf + 0.01], [-xs, r, zb], [xs, r, zb], [xs, r, zf + 0.01], [xs, sH, zf], [xs, sH, zb + 0.03], [xs, h, zb - 0.02]], r, frame, { cr: 0.05, seg: 140 }));
    add(g, at(rbox(w - 0.035, 0.05, d * 0.76, 0.02, pad), 0, sH + 0.012, 0.02));
    const back = rbox(w - 0.035, 0.22, 0.032, 0.014, pad); back.rotation.x = -0.06;
    add(g, at(back, 0, h - 0.13, zb - 0.012));
    return g;
  }

  if (shape === 'shell-metal-legs') {
    const soft = RX.velvet.test(textOf(p)) || RX.boucle.test(textOf(p)) || RX.linen.test(textOf(p)) || RX.leather.test(textOf(p));
    const shell = soft ? upholstery(p, 'velvet') : M.paint(hex, { rough: 0.4 });
    const rod = M.metal(color2Of(p, '#1c1c1c'), { rough: 0.3 });
    add(g, at(slab(rrect(w, d * 0.82, 0.12), 0.04, shell, { bevel: 0.016, curve: 12 }), 0, sH - 0.03, 0.02));
    const back = panel(rrect(w * 0.94, h - sH - 0.02, 0.13), 0.035, shell, { bevel: 0.014, curve: 12 });
    back.rotation.x = -0.2;
    add(g, at(back, 0, sH + (h - sH) / 2 - 0.01, -d / 2 + 0.1));
    add(g, at(rbox(w * 0.6, 0.05, 0.07, 0.02, shell), 0, sH + 0.01, -d / 2 + 0.13));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, strut([sx * w * 0.2, sH - 0.03, sz * d * 0.18], [sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.03)], 0.009, 0.008, rod, 8));
    add(g, strut([-w * 0.3, sH * 0.55, d * 0.27], [w * 0.3, sH * 0.55, d * 0.27], 0.005, 0.005, rod, 6), strut([-w * 0.3, sH * 0.55, -d * 0.27], [w * 0.3, sH * 0.55, -d * 0.27], 0.005, 0.005, rod, 6));
    return g;
  }

  if (shape === 'wishbone') {
    const wd = isWoodTone(hex) || !M.normHex(p.color_hex, null) ? M.wood(colorOf(p, '#c9a574'), { vertical: true }) : M.paint(hex, { rough: 0.45 });
    const cord = M.fabric(color2Of(p, '#d9c8a2'), { kind: 'linen' });
    const railY = clamp(h - 0.03, 0.68, 0.8), fx = w / 2 - 0.04, fz = d / 2 - 0.05, bx = w * 0.36, bz = -d / 2 + 0.07;
    for (const s of [-1, 1]) {
      add(g, strut([s * fx, 0, fz], [s * fx * 0.97, sH + 0.01, fz - 0.01], 0.015, 0.019, wd));
      add(g, tube([[s * bx, 0, bz - 0.02], [s * bx * 1.02, sH, bz + 0.02], [s * bx * 1.12, railY - 0.01, bz - 0.01]], 0.017, wd, { seg: 20 }));
      add(g, at(box(0.022, 0.03, d - 0.14, wd), s * (w / 2 - 0.05), sH - 0.03, 0));
    }
    add(g, at(box(w - 0.1, 0.03, 0.022, wd), 0, sH - 0.03, fz), at(box(w * 0.7, 0.03, 0.022, wd), 0, sH - 0.03, bz + 0.02));
    add(g, at(rbox(w - 0.07, 0.035, d - 0.11, 0.014, cord), 0, sH - 0.005, 0.005));
    // steam-bent top rail
    add(g, tube([[-w / 2 + 0.01, railY - 0.04, d * 0.12], [-w / 2 + 0.005, railY - 0.01, -d * 0.12], [-w * 0.33, railY + 0.01, bz - 0.04], [0, railY + 0.02, bz - 0.07],
      [w * 0.33, railY + 0.01, bz - 0.04], [w / 2 - 0.005, railY - 0.01, -d * 0.12], [w / 2 - 0.01, railY - 0.04, d * 0.12]], 0.016, wd, { seg: 56 }));
    // Y splat
    add(g, strut([0, sH - 0.02, bz + 0.03], [0, sH + (railY - sH) * 0.5, bz - 0.03], 0.012, 0.012, wd, 8));
    for (const s of [-1, 1]) add(g, strut([0, sH + (railY - sH) * 0.5, bz - 0.03], [s * w * 0.11, railY + 0.01, bz - 0.065], 0.011, 0.011, wd, 8));
    return g;
  }

  // upholstered-wood-legs
  const fab = upholstery(p, 'velvet');
  const legs = legMat(p, '#5a3a24');
  add(g, at(slab(rrect(w, d * 0.84, 0.09), 0.1, fab, { bevel: 0.035, curve: 12 }), 0, sH - 0.085, 0.03));
  const bh = h - sH + 0.04;
  const back = panel(rrect(w * 0.96, bh, Math.min(0.2, w * 0.4)), 0.075, fab, { bevel: 0.03, curve: 14 });
  back.rotation.x = -0.15;
  add(g, at(back, 0, sH + bh / 2 - 0.06, -d / 2 + 0.085));
  const y = sH - 0.08;
  for (const sx of [-1, 1]) {
    add(g, strut([sx * (w / 2 - 0.07), y, d / 2 - 0.1], [sx * (w / 2 - 0.035), 0, d / 2 - 0.03], 0.021, 0.012, legs));
    add(g, strut([sx * (w / 2 - 0.08), y, -d / 2 + 0.13], [sx * (w / 2 - 0.04), 0, -d / 2 + 0.02], 0.021, 0.012, legs));
  }
  return g;
}

/* ───────────────────────── CABINETS ───────────────────────── */

function doorFronts(g, p, w, bh, y0, d, front, { slatted = false } = {}) {
  if (slatted) {
    const pitch = 0.032, n = Math.floor((w - 0.02) / pitch);
    for (let i = 0; i < n; i++) add(g, at(rbox(pitch * 0.62, bh - 0.02, 0.014, 0.004, front, 1), -((n - 1) * pitch) / 2 + i * pitch, y0 + bh / 2, d / 2 + 0.004));
    return;
  }
  const n = Math.max(2, Math.round(w / 0.5)), dw = (w - 0.012) / n;
  for (let i = 0; i < n; i++) add(g, at(box(dw - 0.005, bh - 0.016, 0.014, front), -w / 2 + 0.006 + dw * (i + 0.5), y0 + bh / 2, d / 2 + 0.003));
}

function buildTvConsole(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES.tv_console);
  const hex = colorOf(p, '#5c3a22');
  const front = surface(p, hex), carcass = M.paint(M.shade(hex, -0.55), { rough: 0.7 }), topM = surface(p, hex, { gloss: 0.4 });
  const slatted = RX.slat.test(textOf(p));
  const g = new THREE.Group();
  let y0, bh;
  if (shape === 'floating') { bh = clamp(h, 0.28, 0.45); y0 = 0.25; }
  else if (shape === 'legs') { const lh = clamp(h * 0.3, 0.12, 0.2); bh = h - lh; y0 = lh; }
  else { bh = h - 0.06; y0 = 0.06; }
  add(g, at(rbox(w, bh, d, 0.012, carcass, 2), 0, y0 + bh / 2, 0));
  add(g, at(box(w + 0.004, 0.018, d + 0.008, topM), 0, y0 + bh - 0.007, 0.002));
  add(g, at(box(0.016, bh, d + 0.004, front), -w / 2 - 0.001 + 0.008, y0 + bh / 2, 0.002), at(box(0.016, bh, d + 0.004, front), w / 2 + 0.001 - 0.008, y0 + bh / 2, 0.002));
  doorFronts(g, p, w - 0.03, bh - 0.018, y0, d, front, { slatted });
  if (shape === 'legs') {
    const legs = legMat(p, hex);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, strut([sx * (w / 2 - 0.1), y0, sz * (d / 2 - 0.07)], [sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.05)], 0.02, 0.012, legs));
  } else if (shape === 'plinth') {
    add(g, at(box(w - 0.08, y0, d - 0.08, M.paint('#191716', { rough: 0.8 })), 0, y0 / 2, -0.01));
  }
  return g;
}

function buildSideboard(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES.sideboard);
  const hex = colorOf(p, '#6b4226');
  const front = surface(p, hex), body = surface(p, hex, { vertical: true }), dark = M.paint(M.shade(hex, -0.6), { rough: 0.7 });
  const g = new THREE.Group();

  if (shape === 'rounded-plinth') {
    const ph = 0.05, bh = h - ph, r = Math.min(d / 2 - 0.01, 0.2);
    add(g, at(slab(rrect(w - 0.1, d - 0.1, r * 0.7), ph, M.paint('#191716', { rough: 0.8 }), { bevel: 0.002 }), 0, 0, 0));
    add(g, at(slab(rrect(w, d, r), bh, body, { bevel: 0.01, curve: 16 }), 0, ph, 0));
    // door reveals on the flat part of the front
    const flat = w - 2 * r, n = Math.max(2, Math.round(flat / 0.48));
    for (let i = 0; i <= n; i++) add(g, at(box(0.004, bh - 0.05, 0.004, dark), -flat / 2 + (flat / n) * i, ph + bh / 2, d / 2 - 0.0005));
    add(g, at(box(flat, 0.004, 0.004, dark), 0, ph + bh - 0.03, d / 2 - 0.0005));
    return g;
  }
  const lh = shape === 'slatted' ? 0.12 : clamp(h * 0.22, 0.14, 0.22), bh = h - lh;
  const carcass = M.paint(M.shade(hex, -0.55), { rough: 0.7 });
  add(g, at(rbox(w, bh, d, 0.012, carcass, 2), 0, lh + bh / 2, 0));
  add(g, at(box(w + 0.006, 0.02, d + 0.008, surface(p, hex, { gloss: 0.4 })), 0, lh + bh - 0.008, 0.002));
  add(g, at(box(0.018, bh, d + 0.004, front), -w / 2 + 0.008, lh + bh / 2, 0.002), at(box(0.018, bh, d + 0.004, front), w / 2 - 0.008, lh + bh / 2, 0.002));
  doorFronts(g, p, w - 0.034, bh - 0.02, lh, d, front, { slatted: shape === 'slatted' || RX.slat.test(textOf(p)) });
  const legs = shape === 'slatted' ? M.metal(color2Of(p, '#1c1c1c'), { rough: 0.35 }) : legMat(p, hex);
  if (shape === 'slatted') {
    for (const sx of [-1, 1]) add(g, pipe([[sx * (w / 2 - 0.12), lh, d / 2 - 0.06], [sx * (w / 2 - 0.12), 0.008, d / 2 - 0.06], [sx * (w / 2 - 0.12), 0.008, -d / 2 + 0.06], [sx * (w / 2 - 0.12), lh, -d / 2 + 0.06]], 0.008, legs, { cr: 0.02, seg: 32, rad: 6 }));
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, strut([sx * (w / 2 - 0.1), lh, sz * (d / 2 - 0.07)], [sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.045)], 0.022, 0.012, legs));
    if (shape === 'legs') { // small round knobs
      const n = Math.max(2, Math.round((w - 0.034) / 0.5)), dw = (w - 0.046) / n, kn = M.metal(color2Of(p, '#b08d57'), { rough: 0.3 });
      for (let i = 0; i < n; i++) add(g, at(sh(new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), kn)), -w / 2 + 0.023 + dw * (i + (i % 2 ? 0.12 : 0.88)), lh + bh * 0.62, d / 2 + 0.018));
    }
  }
  return g;
}

/* ───────────────────────── WALL ITEMS ───────────────────────── */

function buildMirror(p) {
  const { w, h } = dims(p);
  const shape = pick(p.shape, SHAPES.mirror);
  const frameHex = M.normHex(p.color2_hex, null) || colorOf(p, '#b08d57');
  const frame = isWoodTone(frameHex) && !RX.metal.test(textOf(p)) ? M.wood(frameHex, { gloss: 0.4 }) : M.luma(frameHex) < 0.2 ? M.paint(frameHex, { rough: 0.5 }) : M.metal(frameHex, { rough: 0.28 });
  const glassM = M.mirrorGlass();
  const g = new THREE.Group();
  if (shape === 'round') {
    const R = Math.min(w, h) / 2;
    const back = cyl(R, R, 0.018, frame, 64); back.rotation.x = PI / 2;
    const mir = cyl(R - 0.012, R - 0.012, 0.004, glassM, 64); mir.rotation.x = PI / 2; mir.castShadow = false;
    const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(R - 0.008, 0.011, 12, 80), frame));
    add(g, at(back, 0, 0, 0.009), at(mir, 0, 0, 0.02), at(ring, 0, 0, 0.02));
  } else {
    const outline = shape === 'arch' ? archShape(w, Math.max(h, w * 0.8)) : rrect(w, h, 0.025);
    const fw = 0.018;
    const inner = shape === 'arch' ? archShape(w - 2 * fw, Math.max(h, w * 0.8) - 2 * fw) : rrect(w - 2 * fw, h - 2 * fw, 0.012);
    const cs = shape === 'arch' ? 32 : 8;
    const mir = panel(inner, 0.004, glassM, { bevel: 0.001, curve: cs }); mir.castShadow = false;
    add(g, at(panel(outline, 0.022, frame, { bevel: 0.004, curve: cs }), 0, 0, 0.011), at(mir, 0, 0, 0.0245));
  }
  return g;
}

const ART_PALETTES = {
  A: ['#7b1e22', '#ead9bd', '#6d8ea6', '#d7a3a0', '#2f241d'],
  B: ['#d8cdb8', '#a9b49a', '#f3ede1', '#c7a17a', '#6c6f5a'],
  C: ['#151515', '#e8e4dc', '#b0562f', '#7a7a7a', '#2b3a4a'],
};

function buildWallArt(p, o) {
  const { w, h } = dims(p);
  const shape = pick(p.shape, SHAPES.wall_art);
  const base = ART_PALETTES[p.style] || ART_PALETTES.A;
  const own = [M.normHex(p.color_hex, null), M.normHex(p.color2_hex, null)].filter(Boolean);
  const palette = [...own, ...base].slice(0, 5);
  const seed = o.seed ?? M.hash(p.id || p.name || shape);
  const fw = clamp(Math.min(w, h) * 0.025, 0.012, 0.03), depth = 0.034;
  const frameM = p.style === 'C' ? M.paint('#141414', { rough: 0.5 }) : M.wood(p.style === 'B' ? '#c9a574' : '#8a5a34', { gloss: 0.4 });
  const g = new THREE.Group();
  add(g, at(box(w, fw, depth, frameM), 0, h / 2 - fw / 2, depth / 2), at(box(w, fw, depth, frameM), 0, -h / 2 + fw / 2, depth / 2),
    at(box(fw, h - 2 * fw, depth, frameM), -w / 2 + fw / 2, 0, depth / 2), at(box(fw, h - 2 * fw, depth, frameM), w / 2 - fw / 2, 0, depth / 2));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * fw, h - 2 * fw), M.artMaterial(shape, palette, seed, (w - 2 * fw) / (h - 2 * fw)));
  art.receiveShadow = true;
  add(g, at(art, 0, 0, depth * 0.62), at(box(w - fw, h - fw, 0.006, M.paint('#d9d2c6')), 0, 0, 0.004));
  return g;
}

function buildTv(p) {
  const { w, h } = dims(p);
  const g = new THREE.Group();
  add(g, at(rbox(w, h, 0.028, 0.006, M.paint('#0c0c0d', { rough: 0.55 }), 2), 0, 0, 0.03));
  add(g, at(box(w * 0.3, h * 0.3, 0.02, M.paint('#141414', { rough: 0.8 })), 0, 0, 0.01));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.014, h - 0.014), new THREE.MeshPhysicalMaterial({ color: '#040506', roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }));
  add(g, at(screen, 0, 0, 0.0445));
  return g;
}

/* ───────────────────────── PENDANTS ───────────────────────── */

function domeProfile(R, H, { open = 0.06, pow = 0.75, steps = 14 } = {}) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([Math.max(open, R * Math.pow(Math.cos((t * PI) / 2), pow)), H * Math.sin((t * PI) / 2)]);
  }
  return pts;
}

/** Lathe with scalloped lobes: radius pinched at `lobes` vertical ribs. profile = [[r, y], …]. */
function lobedLathe(profile, lobes, amp, mat) {
  const seg = lobes * 12, rows = profile.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const phi = (i / seg) * PI * 2, k = 1 - amp + amp * Math.abs(Math.sin((lobes * phi) / 2));
    for (let j = 0; j < rows; j++) {
      const [r, y] = profile[j];
      // keep the openings round, scallop the belly
      const kk = 1 + (k - 1) * Math.sin((j / (rows - 1)) * PI);
      pos.push(Math.cos(phi) * r * kk, y, Math.sin(phi) * r * kk);
      uv.push(i / seg, j / (rows - 1));
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rows - 1; j++) {
    const a = i * rows + j, b = (i + 1) * rows + j;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** Twisting pleated ribbon loop — the building block of the sculptural paper shade. */
function ribbonLoop(R, bw, twist, phase, wob, mat) {
  const segU = 120, segV = 10, pos = [], uv = [], idx = [];
  for (let i = 0; i <= segU; i++) {
    const u = (i / segU) * PI * 2, cu = Math.cos(u), su = Math.sin(u);
    const a = twist * u + phase, ca = Math.cos(a), sa = Math.sin(a);
    const band = bw * (0.72 + 0.28 * Math.sin(3 * u + phase * 2));
    const cy = wob * Math.sin(2 * u + phase), cr = R * (1 + 0.1 * Math.sin(3 * u + phase));
    for (let j = 0; j <= segV; j++) {
      const v = (j / segV - 0.5) * 2, off = v * band, pleat = 0.012 * Math.sin(v * 9 + u * 14);
      pos.push(cu * (cr + off * ca) + cu * pleat * sa, cy + off * sa - pleat * ca, su * (cr + off * ca) + su * pleat * sa);
      uv.push(i / segU, j / segV);
    }
  }
  for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) {
    const a = i * (segV + 1) + j, b = (i + 1) * (segV + 1) + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function buildPendant(p, o) {
  const D = dims(p);
  const shape = pick(p.shape, SHAPES[p.slot] || SHAPES.pendant_living);
  const hex = colorOf(p, '#f4ead8');
  const g = new THREE.Group();
  const R = D.w / 2;
  let H = D.h;
  const power = p.slot === 'pendant_living' ? 1 : p.slot === 'pendant_dining' ? 0.9 : 0.6;
  const fit = M.metal(fittingHex(p), { rough: 0.33 });
  const cordM = M.paint('#1a1a1a', { rough: 0.6 });
  let drop = Number.isFinite(o.drop) && o.drop > 0 ? o.drop : 0.9;
  const s = new THREE.Group(); // shade group, local origin = bottom centre of the shade
  let rod = false;

  if (shape === 'globe') {
    H = 2 * R;
    const sph = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), shadeGlow(M.luma(hex) > 0.55 ? hex : M.mixHex(hex, '#fff3e0', 0.75), { bright: 1.2 }));
    add(s, at(glowMesh(g, sph), 0, R, 0), at(cyl(R * 0.2, R * 0.24, 0.035, fit, 24), 0, 2 * R + 0.005, 0));
    H += 0.02;
  } else if (shape === 'dome') {
    H = clamp(H, R * 0.5, R * 1.3);
    const outer = RX.metal.test(textOf(p)) ? M.metal(hex, { rough: 0.38 }) : M.paint(hex, { rough: 0.5, double: true });
    const shell = lathe(domeProfile(R, H, { open: 0.03 }), outer, 48);
    shell.material = outer; if (outer.side !== THREE.DoubleSide) { const inner = lathe(domeProfile(R * 0.985, H * 0.985, { open: 0.028 }), M.paint(M.luma(hex) > 0.5 ? '#fff6e6' : '#f0e2c8', { rough: 0.6, double: true }), 48); inner.castShadow = false; s.add(inner); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.86, 40), M.glow('#fff0d6', 1.5)); disc.rotation.x = PI / 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(Math.min(0.045, R * 0.3), 16, 12), M.glow('#fff4e0', 2));
    add(s, shell, at(glowMesh(g, disc), 0, H * 0.34, 0), at(glowMesh(g, bulb), 0, H * 0.3, 0), at(cyl(0.02, 0.03, 0.04, fit, 16), 0, H + 0.015, 0));
    H += 0.03;
  } else if (shape === 'cloud-fabric') {
    H = clamp(H, R * 0.55, R * 1.1);
    const prof = [];
    for (let i = 0; i <= 18; i++) { const t = i / 18, a = PI * t; prof.push([Math.max(R * (t < 0.5 ? 0.34 : 0.08), R * Math.pow(Math.sin(a), 0.62)), (H / 2) * (1 - Math.cos(a))]); }
    const shell = lobedLathe(prof, 10, 0.13, shadeGlow(hex, { bright: 1.05, dim: 0.26, double: true }));
    const diff = new THREE.Mesh(new THREE.CircleGeometry(R * 0.36, 32), M.glow('#fff1da', 1.7)); diff.rotation.x = PI / 2;
    add(s, glowMesh(g, shell), at(glowMesh(g, diff), 0, 0.012, 0), at(cyl(0.022, R * 0.09, 0.03, fit, 20), 0, H + 0.01, 0));
    H += 0.02;
  } else if (shape === 'paper-sculpt') {
    H = clamp(H, R * 0.5, R * 1.1);
    const paperHex = M.luma(hex) > 0.6 ? hex : M.mixHex(hex, '#fff3df', 0.7);
    const mk = () => { const m = M.glow(paperHex, 0.95, { double: true }); m.bumpMap = M.paperBump(); m.bumpScale = 0.25; return m; };
    const bw = H * 0.42;
    const l1 = ribbonLoop(R - bw * 0.55, bw, 1, 0.4, H * 0.1, mk());
    const l2 = ribbonLoop((R - bw * 0.55) * 0.72, bw * 0.85, 2, 2.1, H * 0.12, mk());
    l2.rotation.y = 0.9; l2.rotation.z = 0.12;
    const core = new THREE.Mesh(new THREE.SphereGeometry(Math.min(0.07, R * 0.22), 18, 12), M.glow('#fff3de', 1.9));
    const rib = new THREE.Group();
    add(rib, glowMesh(g, l1), at(glowMesh(g, l2), 0, H * 0.04, 0));
    const bb = new THREE.Box3().setFromObject(rib), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3());
    rib.scale.set((2 * R) / sz.x, H / sz.y, (2 * R) / sz.z);
    rib.position.set(-ct.x * rib.scale.x, -bb.min.y * rib.scale.y, -ct.z * rib.scale.z);
    add(s, rib, at(glowMesh(g, core), 0, H / 2, 0));
  } else if (shape === 'tiered-glass') {
    H = clamp(H, R * 1.0, R * 2.0);
    rod = true;
    const opal = shadeGlow(M.luma(hex) > 0.55 ? hex : M.mixHex(hex, '#fff3e0', 0.8), { bright: 1.15 });
    // stacked soft discs: small · LARGE · medium (top)
    const tiers = [[0.5, 0.0, 0.26], [1.0, 0.26, 0.4], [0.6, 0.66, 0.34]];
    const prof = [[0.001, 0]];
    for (const [rr, y0, hh] of tiers) {
      const r = R * rr, a = H * y0, b = H * hh;
      for (let i = 0; i <= 8; i++) { const t = i / 8; prof.push([Math.max(0.02, r * Math.pow(Math.sin(PI * (0.08 + 0.84 * t)), 0.7)), a + b * t]); }
    }
    prof.push([0.02, H]);
    const m = lathe(prof, opal, 56);
    add(s, glowMesh(g, m), at(cyl(0.028, 0.04, 0.04, fit, 20), 0, H + 0.015, 0));
    H += 0.03;
  } else if (shape === 'linear') {
    const L = Math.max(D.w, 0.8); H = 0.05;
    const bodyM = RX.wood.test(textOf(p)) ? M.wood(hex) : M.luma(hex) > 0.75 ? M.paint(hex, { rough: 0.5 }) : M.metal(hex, { rough: 0.4 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(L - 0.03, 0.008, 0.035), M.glow('#fff0d8', 2));
    add(s, at(rbox(L, H, 0.055, 0.012, bodyM, 2), 0, H / 2, 0), at(glowMesh(g, strip), 0, -0.001, 0));
    for (const sx of [-1, 1]) add(g, at(cyl(0.0022, 0.0022, Math.max(0.02, drop - H), cordM, 6), sx * L * 0.38, -(drop - H) / 2, 0));
    add(g, at(box(L * 0.82, 0.022, 0.05, fit), 0, -0.011, 0));
    at(s, 0, -drop, 0); g.add(s);
    setLamp(g, 0, -drop - 0.02, 0, power);
    return g;
  } else if (shape === 'rattan') {
    H = clamp(H, R * 0.7, R * 1.4);
    const cane = M.paint(M.luma(hex) > 0.8 ? '#c9a878' : hex, { rough: 0.8 });
    const prof = domeProfile(R, H, { open: 0.05, pow: 0.6, steps: 10 });
    for (let j = 0; j < prof.length - 1; j += 1) {
      const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(prof[j][0], 0.0045, 5, 44), cane)); ring.rotation.x = PI / 2;
      add(s, at(ring, 0, prof[j][1], 0));
    }
    const ribs = 18;
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * PI * 2;
      const rib = tube(prof.map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), 0.0035, cane, { seg: 14, rad: 5 });
      s.add(rib);
    }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(Math.min(0.06, R * 0.3), 18, 12), M.glow('#fff1d8', 2));
    add(s, at(glowMesh(g, bulb), 0, H * 0.45, 0));
  } else { // drum
    H = clamp(H, R * 0.5, R * 1.5);
    const shell = cyl(R, R, H, shadeGlow(hex, { bright: 1.0, dim: 0.28, double: true }), 48, true);
    const diff = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 40), M.glow('#fff1da', 1.3)); diff.rotation.x = PI / 2;
    const top = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 40), M.glow('#fff1da', 0.8)); top.rotation.x = -PI / 2;
    add(s, at(glowMesh(g, shell), 0, H / 2, 0), at(glowMesh(g, diff), 0, H * 0.12, 0), at(glowMesh(g, top), 0, H * 0.9, 0));
  }

  drop = Math.max(drop, H + 0.08);
  at(s, 0, -drop, 0); g.add(s);
  const cordLen = Math.max(0.02, drop - H - 0.02);
  add(g, at(cyl(0.055, 0.055, 0.022, fit, 28), 0, -0.011, 0));
  add(g, at(cyl(rod ? 0.006 : 0.0026, rod ? 0.006 : 0.0026, cordLen, rod ? fit : cordM, 8), 0, -0.02 - cordLen / 2, 0));
  setLamp(g, 0, -drop + H * 0.45, 0, power);
  return g;
}

/* ───────────────────────── TABLE & FLOOR LAMPS ───────────────────────── */

function drumShade(g, Rt, Rb, H, hex) {
  const grp = new THREE.Group();
  const shell = cyl(Rt, Rb, H, shadeGlow(hex, { bright: 1.0, dim: 0.3, double: true }), 40, true);
  add(grp, glowMesh(g, shell));
  return grp;
}

function buildTableLamp(p) {
  const { w, h } = dims(p);
  const shape = pick(p.shape, SHAPES.table_lamp);
  const hex = colorOf(p, '#f4ead8'), R = w / 2;
  const g = new THREE.Group();
  const pale = M.luma(hex) > 0.6;

  if (shape === 'mushroom') {
    const capH = h * 0.42, y0 = h - capH, sR = R * 0.2, bR = R * 0.56;
    const stemM = pale ? shadeGlow(hex, { bright: 0.55 }) : M.ceramic(hex);
    const stem = lathe([[0, 0], [bR, 0], [bR, 0.012], [sR * 1.5, 0.035], [sR, y0 * 0.35], [sR, y0 + 0.02], [0, y0 + 0.02]], stemM, 36);
    if (pale) glowMesh(g, stem);
    const cap = lathe([[R * 0.9, 0.012], [R * 0.985, 0], ...domeProfile(R, capH, { open: 0.001, pow: 0.7 }).slice(1)], shadeGlow(hex, { bright: 1.25, dim: 0.34, double: true }), 44);
    const under = new THREE.Mesh(new THREE.CircleGeometry(R * 0.92, 36), M.glow('#fff0d6', pale ? 1.2 : 1.6)); under.rotation.x = PI / 2;
    add(g, stem, at(glowMesh(g, cap), 0, y0, 0), at(glowMesh(g, under), 0, y0 + 0.011, 0));
    setLamp(g, 0, y0 + capH * 0.3, 0, 0.35);
    return g;
  }
  if (shape === 'globe') {
    const br = Math.min(R, h * 0.42), baseH = Math.max(0.03, h - 2 * br);
    add(g, lathe([[0, 0], [br * 0.6, 0], [br * 0.62, 0.012], [br * 0.42, baseH], [0, baseH]], M.metal(fittingHex(p), { rough: 0.32 }), 32));
    const sph = new THREE.Mesh(new THREE.SphereGeometry(br, 32, 24), shadeGlow(pale ? hex : M.mixHex(hex, '#fff3e0', 0.75), { bright: 1.2 }));
    add(g, at(glowMesh(g, sph), 0, baseH + br * 0.96, 0));
    setLamp(g, 0, baseH + br, 0, 0.35);
    return g;
  }
  // shade-classic: ceramic base + tapered fabric shade
  const shadeH = h * 0.4, baseH = h - shadeH, bR = R * 0.55;
  const baseHex = M.normHex(p.color2_hex, null) || (pale ? (p.style === 'C' ? '#1b1b1b' : '#b9a58a') : hex);
  add(g, lathe([[0, 0], [bR * 0.7, 0], [bR * 0.75, 0.012], [bR, baseH * 0.3], [bR * 0.85, baseH * 0.62], [bR * 0.3, baseH * 0.86], [0.012, baseH * 0.9], [0.012, baseH + shadeH * 0.5], [0, baseH + shadeH * 0.5]], M.ceramic(baseHex), 36));
  const shadeHex = pale ? hex : '#f4ead8';
  add(g, at(drumShade(g, R * 0.72, R, shadeH, shadeHex), 0, baseH + shadeH / 2 - 0.02, 0));
  setLamp(g, 0, baseH + shadeH * 0.4, 0, 0.4);
  return g;
}

function buildFloorLamp(p) {
  const { w, h } = dims(p);
  const shape = pick(p.shape, SHAPES.floor_lamp);
  const hex = colorOf(p, '#f4ead8');
  const g = new THREE.Group();
  const fit = M.metal(M.normHex(p.color2_hex, null) || (p.style === 'A' ? '#b08d57' : '#1b1b1b'), { rough: 0.3 });
  const R = clamp(w / 2, 0.14, 0.3);

  if (shape === 'arc') {
    const H = clamp(h, 1.7, 2.15), bx = -0.52, hx = 0.5;
    add(g, at(cyl(0.16, 0.17, 0.07, M.stone(p.style === 'C' ? '#2a2a2c' : '#e9e4dc'), 36), bx, 0.035, 0));
    add(g, tube([[bx, 0.07, 0], [bx - 0.01, H * 0.5, 0], [bx + 0.1, H * 0.86, 0], [bx + 0.42, H, 0], [hx - 0.2, H * 0.97, 0], [hx, H * 0.84, 0]], 0.011, fit, { seg: 64 }));
    const sH = R * 0.85, y = H * 0.84 - sH - 0.02;
    const outer = (M.luma(hex) > 0.75 ? fit : M.paint(hex, { rough: 0.45 })).clone(); outer.side = THREE.DoubleSide;
    const shell = lathe(domeProfile(R, sH, { open: 0.02 }), outer, 40);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R * 0.88, 32), M.glow('#fff0d6', 1.5)); disc.rotation.x = PI / 2;
    add(g, at(shell, hx, y, 0), at(glowMesh(g, disc), hx, y + sH * 0.3, 0));
    setLamp(g, hx, y + sH * 0.2, 0, 0.7);
    return g;
  }
  if (shape === 'column') {
    const cr = clamp(w / 2, 0.1, 0.2);
    add(g, at(cyl(cr * 1.05, cr * 1.1, 0.03, fit, 32), 0, 0.015, 0));
    const col = new THREE.Mesh(new THREE.CapsuleGeometry(cr, Math.max(0.2, h - 0.03 - 2 * cr), 8, 28), shadeGlow(M.luma(hex) > 0.6 ? hex : '#f6ecd9', { bright: 1.0 }));
    add(g, at(glowMesh(g, col), 0, 0.03 + (h - 0.03) / 2, 0));
    for (let i = 1; i < 6; i++) { const ring = sh(new THREE.Mesh(new THREE.TorusGeometry(cr + 0.001, 0.0025, 5, 36), fit), false, false); ring.rotation.x = PI / 2; add(g, at(ring, 0, 0.03 + cr * 0.6 + ((h - 0.03 - cr * 1.2) / 6) * i, 0)); }
    setLamp(g, 0, h * 0.55, 0, 0.6);
    return g;
  }
  const shadeH = clamp(R * 1.15, 0.2, 0.36), yS = h - shadeH;
  if (shape === 'tripod') {
    const legM = RX.wood.test(textOf(p)) || p.style === 'B' ? M.wood(color2Of(p, '#b98d5a'), { vertical: true }) : fit;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 2; add(g, strut([Math.cos(a) * 0.035, yS - 0.02, Math.sin(a) * 0.035], [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], 0.013, 0.011, legM, 10)); }
    add(g, at(cyl(0.05, 0.05, 0.03, fit, 20), 0, yS - 0.03, 0));
  } else {
    add(g, at(cyl(0.14, 0.15, 0.022, fit, 36), 0, 0.011, 0), at(cyl(0.009, 0.009, yS + shadeH * 0.4, fit, 10), 0, (yS + shadeH * 0.4) / 2, 0));
  }
  add(g, at(drumShade(g, R * 0.86, R, shadeH, M.luma(hex) > 0.6 ? hex : '#f4ead8'), 0, yS + shadeH / 2, 0));
  const diff = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 32), M.glow('#fff1da', 1.1)); diff.rotation.x = PI / 2;
  add(g, at(glowMesh(g, diff), 0, yS + shadeH * 0.2, 0));
  setLamp(g, 0, yS + shadeH * 0.45, 0, 0.65);
  return g;
}

/* ───────────────────────── SOFT FURNISHINGS ───────────────────────── */

function buildCurtain(p, o) {
  const D = dims(p);
  const W = clamp(o.width || D.w, 0.6, 8), H = clamp(o.height || D.h, 1.2, 4);
  const shape = pick(p.shape, SHAPES.curtain);
  const hex = colorOf(p, '#efe6d6');
  const mat = shape === 'sheer' ? M.fabric(hex, { kind: 'sheer' }) : M.fabric(hex, { kind: shape === 'blackout' ? 'velvet' : 'linen', double: true });
  const g = new THREE.Group();
  const rodY = H - 0.04;
  const rod = cyl(0.011, 0.011, W + 0.16, M.metal(color2Of(p, p.style === 'A' ? '#b08d57' : '#1b1b1b'), { rough: 0.35 }), 12); rod.rotation.z = PI / 2;
  add(g, at(rod, 0, rodY, 0));
  for (const sx of [-1, 1]) add(g, at(sh(new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), rod.material)), sx * (W / 2 + 0.08), rodY, 0));
  const open = 0.55, pw = (W * (1 - open)) / 2, ph = rodY - 0.012;
  const cloth = pw * 2.1; // gathered: more cloth than visible width
  for (const sx of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(pw, ph, 56, 10);
    const pos = geo.attributes.position, folds = Math.max(5, Math.round(cloth / 0.16));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const u = x / pw + 0.5, v = y / ph + 0.5;           // v = 1 at the rod
      const loose = 0.55 + 0.45 * (1 - v);                 // folds open up toward the hem
      const a = u * folds * PI * 2 + sx * 0.7;
      pos.setZ(i, Math.sin(a) * 0.045 * loose + Math.sin(a * 0.37 + 1.3) * 0.012);
      pos.setX(i, x + Math.cos(a) * 0.012 * loose + sx * (1 - v) * 0.03 * (u - 0.5));
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shape !== 'sheer'; m.receiveShadow = shape !== 'sheer';
    if (shape === 'sheer') m.renderOrder = 2;
    add(g, at(m, sx * (W / 2 - pw / 2), ph / 2 + 0.004, 0));
  }
  return g;
}

function buildRug(p) {
  const { w, d } = dims(p);
  const pattern = pick(p.shape, SHAPES.rug);
  const hex1 = colorOf(p, '#1c1a19');
  const hex2 = M.normHex(p.color2_hex, null) || (M.luma(hex1) > 0.55 ? M.shade(hex1, -0.4) : '#efe6d5');
  const g = new THREE.Group();
  const t = 0.012;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), M.rugMaterial(pattern, hex1, hex2, w, d));
  m.receiveShadow = true; m.castShadow = false;
  add(g, at(m, 0, t / 2, 0));
  return g;
}

function buildThrowCushion(p, o) {
  const { w } = dims(p);
  const shape = pick(p.shape, SHAPES.throw_cushion);
  const g = new THREE.Group();
  const kind = RX.velvet.test(textOf(p)) ? 'velvet' : RX.boucle.test(textOf(p)) ? 'boucle' : 'linen';
  const hex = colorOf(p, '#7b1e22');

  if (shape === 'throw') {
    // draped blanket: lies on a surface, folds over the +Z edge and hangs down. Origin = centre of the lying part.
    const W = 0.62, top = o.over || 0.52, hang = o.hang || 0.46, r = 0.035;
    const L = top + (PI / 2) * r + hang, nU = 12, nV = 40;
    const geo = new THREE.PlaneGeometry(W, L, nU, nV), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), s = L / 2 - pos.getY(i);     // distance along the cloth from the far (−Z) end
      let y, z;
      if (s <= top) { y = 0.012; z = -top / 2 + s; }
      else if (s <= top + (PI / 2) * r) { const a = (s - top) / r; y = 0.012 - r + Math.cos(a) * r; z = top / 2 + Math.sin(a) * r; }
      else { y = 0.012 - r - (s - top - (PI / 2) * r); z = top / 2 + r; }
      const ripple = Math.sin(x * 21 + s * 6) * 0.006 + Math.sin(x * 9 + 1) * 0.004;
      if (s <= top) y += Math.abs(ripple); else z += ripple * 1.6;
      pos.setXYZ(i, x + Math.sin(s * 5) * 0.008, y, z);
    }
    geo.computeVertexNormals();
    const m = sh(new THREE.Mesh(geo, M.fabric(hex, { kind: kind === 'velvet' ? 'velvet' : 'boucle', double: true })));
    g.add(m);
    // fringe
    const fr = M.fabric(M.shade(hex, -0.12), { kind: 'linen' });
    for (let i = 0; i < 14; i++) add(g, at(box(0.006, 0.05, 0.004, fr), -W / 2 + 0.02 + (i * (W - 0.04)) / 13, 0.012 - r - hang - 0.022, top / 2 + r));
    return g;
  }

  // cushion: soft puffy square
  const S = w, T = clamp(S * 0.34, 0.11, 0.2);
  const geo = new RoundedBoxGeometry(S, T, S, 6, T * 0.48);
  const pos = geo.attributes.position, half = S / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const e = Math.max(Math.abs(x), Math.abs(z)) / half;   // 0 centre → 1 edge
    const k = 1 - 0.72 * Math.pow(e, 2.4);
    const pinch = 1 - 0.05 * Math.pow(Math.min(Math.abs(x), Math.abs(z)) / half, 2);
    pos.setXYZ(i, x * pinch, y * (0.3 + 0.7 * k), z * pinch);
  }
  geo.computeVertexNormals();
  const m = sh(new THREE.Mesh(geo, M.fabric(hex, { kind })));
  if (o.flat) { add(g, at(m, 0, T / 2 * 0.95, 0)); return g; }
  // default: standing on its edge, leaning back (toward −Z) against a sofa back
  const lean = Number.isFinite(o.lean) ? o.lean : 0.24;
  const tilt = new THREE.Group();
  m.rotation.x = PI / 2;            // thickness along Z, square in XY
  at(m, 0, S / 2 - 0.01, 0);
  tilt.add(m); tilt.rotation.x = -lean;
  at(tilt, 0, 0, T * 0.3);
  g.add(tilt);
  return g;
}

/* ───────────────────────── BALCONY ───────────────────────── */

function buildBalconyChair(p) {
  const { w, d, h } = dims(p);
  const shape = pick(p.shape, SHAPES.balcony_chair);
  const hex = colorOf(p, '#8a5a34');
  const frame = isWoodTone(hex) ? M.wood(hex, { vertical: true }) : M.luma(hex) < 0.25 ? M.paint(hex, { rough: 0.5 }) : M.paint(hex, { rough: 0.45 });
  const frameH = isWoodTone(hex) ? M.wood(hex) : frame;
  const cush = M.fabric(M.normHex(p.color2_hex, null) || (isWoodTone(hex) || M.luma(hex) < 0.3 ? '#e9e0cf' : M.shade(hex, 0.5)), { kind: 'linen' });
  const g = new THREE.Group();

  if (shape === 'bistro') {
    const R = Math.min(w, d) * 0.4, sH = 0.45, r = 0.009;
    add(g, at(cyl(R, R, 0.016, frame, 36), 0, sH, 0));
    for (const sx of [-1, 1]) {
      add(g, strut([sx * R * 0.7, sH, R * 0.6], [sx * R * 0.95, 0, R * 0.95], r, r, frame, 8));
      add(g, pipe([[sx * R * 0.95, 0, -R * 0.95], [sx * R * 0.75, sH, -R * 0.7], [sx * R * 0.72, h, -R * 0.86]], r, frame, { cr: 0.05, seg: 28, rad: 6 }));
    }
    add(g, strut([-R * 0.72, h, -R * 0.86], [R * 0.72, h, -R * 0.86], r, r, frame, 8), strut([-R * 0.74, h - 0.14, -R * 0.83], [R * 0.74, h - 0.14, -R * 0.83], r * 0.8, r * 0.8, frame, 8));
    for (let i = -1; i <= 1; i++) add(g, strut([i * R * 0.36, h - 0.14, -R * 0.83], [i * R * 0.36, h, -R * 0.86], r * 0.6, r * 0.6, frame, 6));
    return g;
  }

  if (shape === 'folding') {
    const sH = 0.44, r = 0.014, xs = w / 2 - 0.03;
    for (const sx of [-1, 1]) {
      add(g, strut([sx * xs, 0, d / 2 - 0.04], [sx * xs, h, -d / 2 + 0.06], r, r, frame, 8));
      add(g, strut([sx * xs, 0, -d / 2 + 0.06], [sx * xs, sH + 0.16, d / 2 - 0.08], r, r, frame, 8));
      add(g, at(rbox(0.04, 0.02, d * 0.62, 0.008, frameH, 1), sx * xs, sH + 0.17, 0.02));
    }
    const seat = rbox(w - 0.07, 0.012, d * 0.62, 0.005, cush, 1); seat.rotation.x = -0.05;
    const back = rbox(w - 0.07, 0.2, 0.012, 0.005, cush, 1); back.rotation.x = -0.2;
    add(g, at(seat, 0, sH, 0.02), at(back, 0, h - 0.13, -d / 2 + 0.085));
    add(g, strut([-xs, 0.2, d / 2 - 0.13], [xs, 0.2, d / 2 - 0.13], 0.009, 0.009, frame, 6));
    return g;
  }

  if (shape === 'lounge') {
    const sH = 0.3, xs = w / 2 - 0.03;
    for (const sx of [-1, 1]) {
      add(g, strut([sx * xs, 0, d / 2 - 0.05], [sx * xs, 0.5, d / 2 - 0.12], 0.02, 0.02, frame, 4));
      add(g, strut([sx * xs, 0, -d / 2 + 0.04], [sx * xs, h, -d / 2 - 0.02 + 0.02], 0.02, 0.02, frame, 4));
      add(g, at(rbox(0.07, 0.025, d * 0.92, 0.01, frameH, 1), sx * xs, 0.51, -0.02));
      add(g, at(box(0.03, 0.05, d * 0.8, frameH), sx * (xs - 0.01), sH - 0.05, 0));
    }
    for (let i = 0; i < 5; i++) add(g, at(box(w - 0.1, 0.018, 0.07, frameH), 0, sH - 0.02, -d / 2 + 0.14 + i * ((d - 0.3) / 4)));
    const seat = rbox(w - 0.13, 0.11, d * 0.7, 0.045, cush, 3); seat.rotation.x = -0.09;
    const back = rbox(w - 0.13, h - sH - 0.06, 0.11, 0.045, cush, 3); back.rotation.x = -0.34;
    add(g, at(seat, 0, sH + 0.05, 0.03), at(back, 0, sH + (h - sH) / 2 + 0.01, -d / 2 + 0.22));
    return g;
  }

  // armchair: slim outdoor frame with seat & back cushions
  const sH = 0.32, xs = w / 2 - 0.025, r = 0.016;
  for (const sx of [-1, 1]) {
    add(g, pipe([[sx * xs, 0, d / 2 - 0.05], [sx * xs, 0.6, d / 2 - 0.05], [sx * xs, 0.6, -d / 2 + 0.05], [sx * xs, 0, -d / 2 + 0.05]], r, frame, { cr: 0.07, seg: 48, rad: 8 }));
    add(g, at(box(0.02, 0.04, d - 0.14, frame), sx * xs, sH - 0.05, 0));
  }
  add(g, at(box(w - 0.05, 0.04, 0.02, frame), 0, sH - 0.05, d / 2 - 0.07), at(box(w - 0.05, 0.04, 0.02, frame), 0, sH - 0.05, -d / 2 + 0.07));
  add(g, at(box(w - 0.07, 0.015, d - 0.14, frameH), 0, sH - 0.025, 0));
  add(g, strut([-xs, h - 0.05, -d / 2 + 0.03], [xs, h - 0.05, -d / 2 + 0.03], r * 0.8, r * 0.8, frame, 8));
  for (const sx of [-1, 1]) add(g, strut([sx * xs, 0.58, -d / 2 + 0.06], [sx * xs, h - 0.05, -d / 2 + 0.03], r * 0.8, r * 0.8, frame, 8));
  const seat = rbox(w - 0.1, 0.12, d - 0.16, 0.05, cush, 3);
  const back = rbox(w - 0.1, h - sH - 0.1, 0.12, 0.05, cush, 3); back.rotation.x = -0.16;
  add(g, at(seat, 0, sH + 0.045, 0.02), at(back, 0, sH + (h - sH) / 2 + 0.03, -d / 2 + 0.14));
  return g;
}

function buildPlanter(p, o) {
  const { w, h } = dims(p);
  const shape = pick(p.shape, SHAPES.planter);
  const hex = colorOf(p, '#b5654a');
  const s = textOf(p);
  const potM = /glaz|ceramic|קרמי|מזוגג/.test(s) ? M.ceramic(hex) : RX.metal.test(s) ? M.metal(hex, { rough: 0.45 }) : M.paint(hex, { rough: 0.88 });
  const g = new THREE.Group();
  const R = w / 2;
  let soilY = h - 0.03, soilR = R * 0.9;
  if (shape === 'square') {
    add(g, at(rbox(w, h, w, 0.02, potM, 2), 0, h / 2, 0));
    add(g, at(box(w - 0.04, 0.01, w - 0.04, M.paint('#2b2018', { rough: 1 })), 0, h - 0.012, 0));
    soilY = h - 0.006; soilR = 0;
  } else if (shape === 'bowl') {
    add(g, lathe([[0, 0], [R * 0.45, 0], [R * 0.5, 0.012], [R * 0.86, h * 0.5], [R, h * 0.92], [R, h], [R - 0.016, h], [R - 0.02, h - 0.04]], potM, 44));
  } else if (shape === 'tapered') {
    add(g, lathe([[0, 0], [R * 0.62, 0], [R * 0.64, 0.012], [R * 0.98, h - 0.035], [R, h - 0.03], [R, h], [R - 0.016, h], [R - 0.018, h - 0.04]], potM, 44));
  } else {
    add(g, lathe([[0, 0], [R * 0.95, 0], [R, 0.012], [R, h], [R - 0.016, h], [R - 0.016, h - 0.04]], potM, 44));
  }
  if (soilR) { const soil = new THREE.Mesh(new THREE.CircleGeometry(soilR, 28), M.paint('#2b2018', { rough: 1 })); soil.rotation.x = -PI / 2; soil.receiveShadow = true; add(g, at(soil, 0, soilY, 0)); }

  const seed = o.seed ?? M.hash(p.id || p.name || 'plant');
  const r = M.rng(seed);
  const kind = o.plant || (seed % 2 ? 'olive' : 'monstera');
  g.userData.dimBox = { w, d: w, h };                  // the pot is what the catalogue measures, not the plant
  const total = clamp(w * 3.6, 0.85, 1.85);            // pot + plant height
  const PH = Math.max(0.4, total - h);
  if (kind === 'olive') {
    const bark = M.paint('#6b5a48', { rough: 1 });
    const lean = (r() - 0.5) * 0.16;
    add(g, tube([[0, soilY - 0.02, 0], [lean * 0.4, soilY + PH * 0.25, 0.01], [lean, soilY + PH * 0.48, -0.01], [lean * 0.7, soilY + PH * 0.62, 0]], clamp(w * 0.035, 0.009, 0.022), bark, { seg: 16, rad: 7 }));
    const tips = [];
    const nb = 5;
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * PI * 2 + r() * 0.8, len = PH * (0.22 + r() * 0.16), rise = PH * (0.2 + r() * 0.2);
      const base = V3(lean * 0.7, soilY + PH * (0.45 + r() * 0.15), 0), tip = V3(base.x + Math.cos(a) * len, base.y + rise, base.z + Math.sin(a) * len);
      add(g, tube([base, base.clone().lerp(tip, 0.5).add(V3(0, rise * 0.12, 0)), tip], 0.006, bark, { seg: 8, rad: 5 }));
      tips.push(tip, base.clone().lerp(tip, 0.6));
    }
    tips.push(V3(lean * 0.7, soilY + PH * 0.82, 0));
    const leafGeo = new THREE.PlaneGeometry(0.02, 0.075); leafGeo.translate(0, 0.0375, 0);
    const n = 46 * tips.length;
    const leaves = new THREE.InstancedMesh(leafGeo, M.paint('#7f8c66', { rough: 0.8, double: true }), n);
    const dummy = new THREE.Object3D(), cr = PH * 0.17;
    for (let i = 0; i < n; i++) {
      const c = tips[i % tips.length];
      const u = r() * 2 - 1, th = r() * PI * 2, rr = cr * Math.cbrt(r()), q = Math.sqrt(1 - u * u);
      dummy.position.set(c.x + rr * q * Math.cos(th), c.y + rr * u * 0.8, c.z + rr * q * Math.sin(th));
      dummy.rotation.set((r() - 0.5) * 2.2, r() * PI * 2, (r() - 0.5) * 2.2);
      dummy.scale.setScalar(0.7 + r() * 0.7);
      dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true; leaves.castShadow = true; leaves.receiveShadow = true;
    leaves.computeBoundingBox(); leaves.computeBoundingSphere();
    g.add(leaves);
  } else {
    const stemM = M.paint('#4f6b3a', { rough: 0.7 }), leafM = M.paint('#3f6b3a', { rough: 0.55, double: true });
    const heart = new THREE.Shape();
    heart.moveTo(0, 0); heart.bezierCurveTo(0.55, -0.25, 0.62, 0.55, 0, 1); heart.bezierCurveTo(-0.62, 0.55, -0.55, -0.25, 0, 0);
    const nL = 9;
    for (let i = 0; i < nL; i++) {
      const a = (i / nL) * PI * 2 + r() * 0.6, reach = R * (0.9 + r() * 1.5), top = soilY + PH * (0.42 + r() * 0.58), size = clamp(PH * (0.2 + r() * 0.12), 0.14, 0.4);
      const tip = V3(Math.cos(a) * reach, top, Math.sin(a) * reach);
      add(g, tube([[Math.cos(a) * R * 0.2, soilY - 0.02, Math.sin(a) * R * 0.2], [Math.cos(a) * reach * 0.45, soilY + (top - soilY) * 0.7, Math.sin(a) * reach * 0.45], tip], 0.006, stemM, { seg: 10, rad: 5 }));
      const geo = new THREE.ShapeGeometry(heart, 10); geo.scale(size, size, size);
      // gentle fold along the midrib
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) pos.setZ(k, -Math.abs(pos.getX(k)) * 0.35 + pos.getY(k) * pos.getY(k) * -0.25);
      geo.computeVertexNormals();
      const leaf = sh(new THREE.Mesh(geo, leafM));
      leaf.position.copy(tip);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = -a + PI / 2;      // local +Y (leaf length) will point outward after the X tilt
      leaf.rotation.x = PI / 2 - 0.5 - r() * 0.5;
      g.add(leaf);
    }
  }
  return g;
}

/* ───────────────────────── fallback + dispatch ───────────────────────── */

function buildFallback(p) {
  const def = SLOT_DEFAULTS[p.slot] || { w: 60, d: 60, h: 60 };
  const src = p.dims_cm || {};
  const v = (k) => clamp((Number(src[k]) > 0 ? Number(src[k]) : def[k]) / 100, 0.05, 4);
  const g = new THREE.Group();
  add(g, at(rbox(v('w'), v('h'), v('d'), 0.03, M.paint(colorOf(p, '#b9ad9c'), { rough: 0.8 })), 0, v('h') / 2, 0));
  return g;
}

const BUILDERS = {
  sofa: buildSofa,
  armchair: buildArmchair,
  coffee_table: buildCoffeeTable,
  tv_console: buildTvConsole,
  rug: buildRug,
  dining_table: buildDiningTable,
  dining_chair: buildChair,
  accent_chair: buildChair,
  sideboard: buildSideboard,
  mirror: buildMirror,
  pendant_living: buildPendant,
  pendant_dining: buildPendant,
  pendant_kitchen: buildPendant,
  table_lamp: buildTableLamp,
  floor_lamp: buildFloorLamp,
  curtain: buildCurtain,
  throw_cushion: buildThrowCushion,
  balcony_chair: buildBalconyChair,
  planter: buildPlanter,
  wall_art: buildWallArt,
  tv: buildTv,
};

/**
 * Build a 3D stand-in for a catalogue product.
 * @param {object} product  {slot, shape, dims_cm:{w,d,h}, color_hex, color2_hex, material, style, id, …}
 * @param {object} [opts]   mirror (L sofas), drop (pendants, m), width/height (curtains, m),
 *                          plant: 'olive'|'monstera', flat/lean (cushions), over/hang (throws), seed
 * @returns {THREE.Group}   userData: { slot, productId, shape, footprint:{w,d}, lamp?, glow? }
 */
export function buildProduct(product, opts = {}) {
  const p = product || {};
  const o = opts || {};
  let g;
  try {
    g = (BUILDERS[p.slot] || buildFallback)(p, o);
  } catch (err) {
    console.warn('[furniture] falling back to a box for', p.id || p.slot, err);
    g = buildFallback(p);
  }
  g.name = p.id || p.slot || 'product';
  g.userData.slot = p.slot;
  g.userData.productId = p.id ?? null;
  g.userData.shape = SHAPES[p.slot] ? pick(p.shape, SHAPES[p.slot]) : null;
  g.userData.footprint = footprint(p, o);
  if (!g.userData.glow) g.userData.glow = [];
  return g;
}
