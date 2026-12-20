// Apartment 73 — shell traced from the architect's plan (1:50).
// Units: metres. Origin: north-west corner of the living room. +X east, +Z south, +Y up.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as M from './materials.js';

const FRAME_DARK = '#4a443d';   // bronze aluminium, as in the photos
const FRAME_LIGHT = '#f4efe6';
const CLAY = '#e9e2d4';

// ── plan data ────────────────────────────────────────────────────────────────
// Walls are listed clockwise (as seen on the plan), so the room is on the right-hand side of a→b.
// open: u0/u1 = distance along the wall from a, sill/head = heights. walk = passable sub-range.
export const ROOMS = [
  {
    id: 'living', name: 'סלון', h: 2.6, designed: true, area: 30.0,
    floor: [[0, 0], [6.87, 0], [6.87, 4.37], [0, 4.37]],
    walls: [
      { a: [5.4, 0], b: [6.87, 0], paint: 'main' },
      { a: [6.87, 0], b: [6.87, 4.37], paint: 'main' },
      { a: [6.87, 4.37], b: [0, 4.37], paint: 'main', open: [
        { u0: 0.72, u1: 2.09, sill: 1.05, head: 2.15, kind: 'window' },
        { u0: 3.18, u1: 6.57, sill: 0, head: 2.2, kind: 'slider', walk: [4.31, 5.44] },
      ] },
      { a: [0, 4.37], b: [0, 0.98], paint: 'tv' },
    ],
  },
  {
    id: 'dining', name: 'פינת אוכל', h: 2.35, designed: true, area: 10.5,
    floor: [[0, -1.94], [5.4, -1.94], [5.4, 0], [0, 0]],
    walls: [
      { a: [0, 0], b: [0, -1.94], paint: 'main' },
      { a: [0, -1.94], b: [5.4, -1.94], paint: 'dining' },
      { a: [5.4, -1.94], b: [5.4, 0], paint: 'main', open: [
        { u0: 0.14, u1: 1.24, sill: 0, head: 2.1, kind: 'entry' },
      ] },
    ],
  },
  {
    id: 'hall', name: 'מסדרון', h: 2.3, designed: false, area: 7.2,
    floor: [[-1.2, -1.56], [-0.15, -1.56], [-0.15, 0], [0, 0], [0, 0.98], [-0.15, 0.98], [-0.15, 4.95], [-1.2, 4.95]],
    walls: [
      { a: [-1.2, -1.56], b: [-0.15, -1.56], paint: 'main', open: [{ u0: 0.12, u1: 0.92, sill: 0, head: 2.05, kind: 'door' }] },
      { a: [-0.15, -1.56], b: [-0.15, 0], paint: 'main' },
      { a: [-0.15, 0], b: [0, 0], paint: 'main' },
      { a: [0, 0.98], b: [-0.15, 0.98], paint: 'main' },
      { a: [-0.15, 0.98], b: [-0.15, 4.95], paint: 'main' },
      { a: [-0.15, 4.95], b: [-1.2, 4.95], paint: 'main' },
      { a: [-1.2, 4.95], b: [-1.2, -1.56], paint: 'main', open: [
        { u0: 0.15, u1: 0.95, sill: 0, head: 2.05, kind: 'door' },   // master
        { u0: 2.55, u1: 3.35, sill: 0, head: 2.05, kind: 'door' },   // mamad
        { u0: 5.55, u1: 6.35, sill: 0, head: 2.05, kind: 'door' },   // bedroom
      ] },
    ],
  },
  {
    id: 'master', name: 'חדר שינה הורים', h: 2.6, designed: false, area: 12.5,
    floor: [[-4.35, 3.55], [-1.35, 3.55], [-1.35, 7.7], [-4.35, 7.7]],
    walls: [
      { a: [-4.35, 3.55], b: [-1.35, 3.55], paint: 'clay' },
      { a: [-1.35, 3.55], b: [-1.35, 7.7], paint: 'clay', open: [{ u0: 0.45, u1: 1.25, sill: 0, head: 2.05, kind: 'door' }] },
      { a: [-1.35, 7.7], b: [-4.35, 7.7], paint: 'clay' },
      { a: [-4.35, 7.7], b: [-4.35, 3.55], paint: 'clay', open: [{ u0: 1.3, u1: 2.7, sill: 1.0, head: 2.1, kind: 'window' }] },
    ],
  },
  {
    id: 'mamad', name: 'ממ״ד', h: 2.6, designed: false, area: 9.9,
    floor: [[-4.35, 0.05], [-1.35, 0.05], [-1.35, 3.35], [-4.35, 3.35]],
    walls: [
      { a: [-4.35, 0.05], b: [-1.35, 0.05], paint: 'clay' },
      { a: [-1.35, 0.05], b: [-1.35, 3.35], paint: 'clay', open: [{ u0: 1.55, u1: 2.35, sill: 0, head: 2.05, kind: 'door' }] },
      { a: [-1.35, 3.35], b: [-4.35, 3.35], paint: 'clay' },
      { a: [-4.35, 3.35], b: [-4.35, 0.05], paint: 'clay', open: [{ u0: 1.15, u1: 2.15, sill: 1.0, head: 2.0, kind: 'window' }] },
    ],
  },
  {
    id: 'bedroom', name: 'חדר שינה', h: 2.6, designed: false, area: 9.7,
    floor: [[-4.35, -3.92], [-1.35, -3.92], [-1.35, -0.15], [-4.35, -0.15]],
    walls: [
      { a: [-4.35, -3.92], b: [-1.35, -3.92], paint: 'clay' },
      { a: [-1.35, -3.92], b: [-1.35, -0.15], paint: 'clay', open: [{ u0: 2.52, u1: 3.32, sill: 0, head: 2.05, kind: 'door' }] },
      { a: [-1.35, -0.15], b: [-4.35, -0.15], paint: 'clay' },
      { a: [-4.35, -0.15], b: [-4.35, -3.92], paint: 'clay', open: [{ u0: 1.2, u1: 2.6, sill: 1.0, head: 2.1, kind: 'window' }] },
    ],
  },
  {
    id: 'bath', name: 'אמבטיה', h: 2.3, designed: false, area: 3.4,
    floor: [[-1.2, -3.92], [-0.15, -3.92], [-0.15, -1.71], [-1.2, -1.71]],
    walls: [
      { a: [-1.2, -3.92], b: [-0.15, -3.92], paint: 'clay' },
      { a: [-0.15, -3.92], b: [-0.15, -1.71], paint: 'clay' },
      { a: [-0.15, -1.71], b: [-1.2, -1.71], paint: 'clay', open: [{ u0: 0.13, u1: 0.93, sill: 0, head: 2.05, kind: 'door' }] },
      { a: [-1.2, -1.71], b: [-1.2, -3.92], paint: 'clay' },
    ],
  },
  {
    id: 'balcony', name: 'מרפסת', h: 2.6, designed: true, area: 22.0, outdoor: true,
    floor: [[0.3, 4.65], [6.87, 4.65], [6.87, 8.0], [0.3, 8.0]],
    walls: [
      { a: [0.3, 4.65], b: [6.87, 4.65], paint: 'ext', open: [
        { u0: 0, u1: 3.39, sill: 0, head: 2.2, kind: 'slider-ext', walk: [1.13, 2.26] },
        { u0: 4.48, u1: 5.85, sill: 1.05, head: 2.15, kind: 'window-ext' },
      ] },
      { a: [0.3, 8.0], b: [0.3, 4.65], paint: 'ext' },
    ],
  },
];

// Solid blocks the walker cannot pass through: [x0, z0, x1, z1]
const BLOCKS = [
  [6.15, 0.05, 6.87, 0.87],   // fridge
  [6.25, 0.87, 6.87, 4.37],   // kitchen run
  [4.55, 1.9, 5.25, 4.37],    // peninsula
];

// Hero viewpoints (eye position → look-at), roughly the angles of the client's photos.
export const VIEWS = {
  living:  { room: 'living',  name: 'סלון',      pos: [4.75, 1.55, -0.75], look: [1.5, 0.9, 3.3],  before: 'img/before-living.jpg',  ref: 'img/ref-living.jpg' },
  kitchen: { room: 'living',  name: 'מטבח',      pos: [2.35, 1.5, 1.2],    look: [6.6, 1.1, 2.85],  before: 'img/before-kitchen.jpg', ref: 'img/ref-kitchen.jpg' },
  dining:  { room: 'dining',  name: 'פינת אוכל', pos: [4.95, 1.5, 0.75],   look: [0.6, 1.05, -1.35], before: 'img/before-dining.jpg',  ref: 'img/ref-dining.jpg' },
  sofa:    { room: 'living',  name: 'מהספה',     pos: [3.7, 1.12, 2.45],   look: [0, 0.92, 2.75],     before: null, ref: null },
  balcony: { room: 'balcony', name: 'מרפסת',     pos: [5.9, 1.55, 7.3],    look: [1.6, 0.9, 5.4],   before: null, ref: null },
  entry:   { room: 'dining',  name: 'כניסה',     pos: [4.7, 1.62, -1.15],  look: [0.2, 1.48, -0.62],  before: null, ref: null },
};

// ── helpers ──────────────────────────────────────────────────────────────────
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};
const rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};

function polyShape(pts) {
  const s = new THREE.Shape();
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z)));
  s.closePath();
  return s;
}
function normalizeUV(geo) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / w, (pos.getY(i) - bb.min.y) / h);
  return [w, h];
}

function wallGeometry(len, h, open = []) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  const doors = open.filter(o => o.sill === 0).sort((p, q) => p.u0 - q.u0);
  for (const o of doors) {
    if (o.u0 > 0.001) s.lineTo(o.u0, 0);
    s.lineTo(o.u0, o.head); s.lineTo(o.u1, o.head);
    if (o.u1 < len - 0.001) s.lineTo(o.u1, 0); else s.lineTo(len, o.head);
  }
  const last = doors[doors.length - 1];
  if (!last || last.u1 < len - 0.001) s.lineTo(len, 0);
  s.lineTo(len, h); s.lineTo(0, h); s.closePath();
  for (const o of open.filter(o => o.sill > 0)) {
    const p = new THREE.Path();
    p.moveTo(o.u0, o.sill); p.lineTo(o.u0, o.head); p.lineTo(o.u1, o.head); p.lineTo(o.u1, o.sill); p.closePath();
    s.holes.push(p);
  }
  return new THREE.ShapeGeometry(s);
}

// ── build ────────────────────────────────────────────────────────────────────
export function buildApartment() {
  const root = new THREE.Group(); root.name = 'apartment';
  const pick = [];             // meshes the pointer can hit
  const colliders = [];        // [x0, z0, x1, z1] wall segments for walking
  const ceilings = new THREE.Group(); ceilings.name = 'ceilings';
  const rims = new THREE.Group(); rims.name = 'rims';
  const paintAreas = { main: 0, tv: 0, dining: 0 };
  const extWalls = [];

  const wallMat = id => new THREE.MeshStandardMaterial({ color: id === 'ext' ? '#e4d6bd' : CLAY, roughness: 0.94, metalness: 0, shadowSide: THREE.DoubleSide });
  const paint = { main: wallMat('main'), tv: wallMat('tv'), dining: wallMat('dining'), clay: wallMat('clay'), ext: wallMat('ext') };
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.97, shadowSide: THREE.DoubleSide });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#3b1612', roughness: 0.8 });
  const frameDark = M.metal(FRAME_DARK, { rough: 0.55 });
  const frameLight = M.paint(FRAME_LIGHT, { rough: 0.6 });
  const glass = M.glass('#cfe3ea', { opacity: 0.1 });
  const floorBase = M.tile('#d6cfc3', { size: 0.6, grout: '#c2b9ac', gloss: false, variation: 0.035 });
  const deckBase = M.tile('#b9ad9c', { size: 0.4, grout: '#a39786', gloss: false, variation: 0.06 });
  const slabMat = new THREE.MeshStandardMaterial({ color: '#4a1d17', roughness: 0.85 });

  for (const room of ROOMS) {
    const g = new THREE.Group(); g.name = 'room:' + room.id; root.add(g);

    // floor
    const fgeo = new THREE.ShapeGeometry(polyShape(room.floor));
    const [fw, fh] = normalizeUV(fgeo);
    const floor = new THREE.Mesh(fgeo, M.fitTile(room.outdoor ? deckBase : floorBase, fw, fh));
    floor.rotation.x = Math.PI / 2; floor.scale.y = 1; floor.receiveShadow = true;
    // ShapeGeometry lies in XY facing +Z; rotating +90° about X maps (x, y) → (x, 0, y) and makes it face −Y, so flip the side.
    floor.material.side = THREE.BackSide; floor.material.shadowSide = THREE.FrontSide;
    floor.userData.floor = room.id;
    g.add(floor); pick.push(floor);

    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(polyShape(room.floor), { depth: 0.22, bevelEnabled: false }), slabMat);
    slab.rotation.x = Math.PI / 2; slab.position.y = -0.004; g.add(slab);

    // ceiling (faces down; culled from above, so the dollhouse view sees in)
    const cgeo = new THREE.ShapeGeometry(polyShape(room.floor));
    const ceil = new THREE.Mesh(cgeo, ceilMat);
    ceil.rotation.x = Math.PI / 2; ceil.position.y = room.h; ceil.castShadow = true; ceil.receiveShadow = true;
    ceil.userData.room = room.id;
    ceilings.add(ceil);

    for (const w of room.walls) {
      const [ax, az] = w.a, [bx, bz] = w.b;
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      const ux = dx / len, uz = dz / len, nx = -uz, nz = ux;   // n points into the room
      const theta = Math.atan2(-dz, dx);
      const mesh = new THREE.Mesh(wallGeometry(len, room.h, w.open), paint[w.paint]);
      mesh.position.set(ax, 0, az); mesh.rotation.y = theta;
      mesh.castShadow = true; mesh.receiveShadow = true;
      if (paint[w.paint] && paintAreas[w.paint] !== undefined) {
        let area = len * room.h; for (const o of w.open || []) area -= (o.u1 - o.u0) * (o.head - o.sill);
        paintAreas[w.paint] += area;
      }
      if (['main', 'tv', 'dining'].includes(w.paint)) { mesh.userData.pick = { type: 'paint', id: 'paint_' + w.paint }; pick.push(mesh); }
      else { mesh.userData.blocker = true; pick.push(mesh); }
      if (w.paint === 'ext') extWalls.push(mesh);
      g.add(mesh);

      // wall-top rim — reads as the poché of a plan in the dollhouse view
      const t = w.t ?? 0.14;
      const rim = box(len + 0.0, 0.03, t, rimMat, ax + ux * len / 2 - nx * t / 2, room.h + 0.015, az + uz * len / 2 - nz * t / 2);
      rim.rotation.y = theta; rim.castShadow = false; rims.add(rim);

      // colliders
      let cur = 0;
      const gaps = (w.open || []).filter(o => o.sill === 0 && o.kind !== 'entry').map(o => o.walk || [o.u0, o.u1]).sort((p, q) => p[0] - q[0]);
      for (const [g0, g1] of gaps) { if (g0 > cur) colliders.push([ax + ux * cur, az + uz * cur, ax + ux * g0, az + uz * g0]); cur = g1; }
      if (cur < len) colliders.push([ax + ux * cur, az + uz * cur, bx, bz]);

      // openings
      for (const o of w.open || []) {
        const ow = o.u1 - o.u0, oh = o.head - o.sill, cu = (o.u0 + o.u1) / 2;
        const og = new THREE.Group();
        og.position.set(ax + ux * cu, 0, az + uz * cu); og.rotation.y = theta;   // local +X along wall, +Z into room
        g.add(og);
        const ext = o.kind.endsWith('-ext');
        const depth = (o.kind.startsWith('slider') || o.kind.startsWith('window')) ? 0.28 : t;
        if (ext) continue;   // the interior side builds the frame once
        const fm = (o.kind === 'door' || o.kind === 'entry') ? frameLight : frameDark;
        const fz = -depth / 2, ft = 0.05;
        og.add(box(ft, oh, depth, fm, -ow / 2 + ft / 2, o.sill + oh / 2, fz));
        og.add(box(ft, oh, depth, fm, ow / 2 - ft / 2, o.sill + oh / 2, fz));
        og.add(box(ow, ft, depth, fm, 0, o.head - ft / 2, fz));
        if (o.sill > 0) og.add(box(ow, ft, depth + 0.04, fm, 0, o.sill + ft / 2, fz));
        else { const th = box(ow, 0.012, depth, M.paint('#b9b0a2', { rough: 0.7 }), 0, 0.004, fz); th.castShadow = false; og.add(th); }

        if (o.kind === 'window') {
          og.add(box(0.04, oh, 0.04, frameDark, 0, o.sill + oh / 2, fz));
          const gl = new THREE.Mesh(new THREE.PlaneGeometry(ow, oh), glass); gl.position.set(0, o.sill + oh / 2, fz); og.add(gl);
          og.add(box(ow + 0.06, 0.26, 0.07, frameDark, 0, o.head + 0.13, 0.035));          // shutter box, like in the photos
        }
        if (o.kind === 'slider') {
          const pw = ow / 3;
          // three panels; the middle one is slid open behind the right-hand one
          const panel = (cx, z) => {
            const p = new THREE.Group(); p.position.set(cx, 0, z);
            p.add(box(0.05, oh - 0.05, 0.035, frameDark, -pw / 2 + 0.025, oh / 2, 0));
            p.add(box(0.05, oh - 0.05, 0.035, frameDark, pw / 2 - 0.025, oh / 2, 0));
            p.add(box(pw, 0.05, 0.035, frameDark, 0, oh - 0.05, 0));
            p.add(box(pw, 0.06, 0.035, frameDark, 0, 0.04, 0));
            const gl = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.1, oh - 0.12), glass); gl.position.set(0, oh / 2, 0); p.add(gl);
            return p;
          };
          og.add(panel(-pw, fz + 0.03)); og.add(panel(pw, fz + 0.03)); og.add(panel(pw * 0.94, fz - 0.03));
          og.add(box(ow + 0.08, 0.3, 0.07, frameDark, 0, o.head + 0.15, 0.035));
        }
        if (o.kind === 'door') {      // interior door, standing open
          const leaf = box(ow - 0.08, oh - 0.03, 0.04, frameLight, 0, oh / 2, 0);
          const hinge = new THREE.Group(); hinge.position.set(-ow / 2 + 0.05, 0, -t); hinge.rotation.y = Math.PI / 2 - 0.12;
          leaf.position.x = (ow - 0.08) / 2; hinge.add(leaf); og.add(hinge);
        }
        if (o.kind === 'entry') {
          og.add(box(ow - 0.1, oh - 0.05, 0.05, M.wood('#5a3524', { gloss: 0.3 }), 0, oh / 2, -t / 2));
          const knob = box(0.03, 0.14, 0.05, M.metal('#b08d57', { rough: 0.35 }), -ow / 2 + 0.16, 1.02, -t / 2 + 0.05); og.add(knob);
        }
      }
    }
  }
  root.add(ceilings); root.add(rims);
  for (const [x0, z0, x1, z1] of BLOCKS) colliders.push([x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]);
  // balcony edge
  colliders.push([0.3, 8.0, 6.87, 8.0], [6.87, 4.65, 6.87, 8.0]);

  // lowered-ceiling fascia between the living room (2.60) and the dining nook (2.35) / hall (2.30)
  const fascia = box(5.4, 0.25, 0.02, ceilMat, 2.7, 2.475, 0.0); root.add(fascia);
  const fascia2 = box(0.02, 0.3, 0.98, ceilMat, 0.0, 2.45, 0.49); root.add(fascia2);

  // ── balcony: glass balustrade, soffit columns ──
  const bal = new THREE.Group(); root.add(bal);
  const railGlass = M.glass('#d6e6e8', { opacity: 0.16 });
  const g1 = new THREE.Mesh(new THREE.PlaneGeometry(6.57, 1.02), railGlass); g1.position.set(3.585, 0.53, 8.0); bal.add(g1);
  const g2 = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 1.02), railGlass); g2.position.set(6.87, 0.53, 6.325); g2.rotation.y = Math.PI / 2; bal.add(g2);
  bal.add(box(6.6, 0.04, 0.06, frameDark, 3.585, 1.06, 8.0));
  bal.add(box(0.06, 0.04, 3.38, frameDark, 6.87, 1.06, 6.325));
  for (let i = 0; i <= 5; i++) bal.add(box(0.04, 1.06, 0.04, frameDark, 0.3 + i * 1.314, 0.53, 8.0));
  for (let i = 1; i <= 2; i++) bal.add(box(0.04, 1.06, 0.04, frameDark, 6.87, 0.53, 4.65 + i * 1.117));
  bal.add(box(0.3, 2.6, 0.3, paint.ext, 6.72, 1.3, 7.85));

  // ── kitchen ──
  const kitchen = buildKitchen(root, pick);

  // ── clay furniture for the rooms that are not designed yet ──
  const clay = M.paint('#e4dccd', { rough: 0.9 });
  const clayRoom = new THREE.Group(); clayRoom.name = 'clay'; root.add(clayRoom);
  const bed = (x, z, w, d, rot) => {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rot;
    b.add(rbox(w, 0.3, d, 0.04, clay, 0, 0.17, 0)); b.add(rbox(w - 0.04, 0.2, d - 0.06, 0.08, clay, 0, 0.4, 0.02));
    b.add(rbox(w, 0.95, 0.08, 0.03, clay, 0, 0.5, -d / 2 + 0.04));
    b.add(rbox(w * 0.42, 0.12, 0.38, 0.05, clay, -w * 0.24, 0.55, -d / 2 + 0.33)); b.add(rbox(w * 0.42, 0.12, 0.38, 0.05, clay, w * 0.24, 0.55, -d / 2 + 0.33));
    clayRoom.add(b);
  };
  bed(-2.85, 6.5, 1.7, 2.05, Math.PI);                       // master: headboard on the south wall
  clayRoom.add(rbox(2.9, 2.3, 0.6, 0.01, clay, -2.85, 1.15, 3.87));   // master wardrobe
  bed(-3.8, -3.3, 0.95, 1.95, Math.PI / 2 * 0 );              // bedroom
  clayRoom.add(rbox(1.6, 2.3, 0.58, 0.01, clay, -2.2, 1.15, -0.46));
  clayRoom.add(rbox(1.2, 0.74, 0.6, 0.02, clay, -3.7, 0.37, 2.95));   // mamad desk
  clayRoom.add(rbox(0.45, 0.45, 0.45, 0.1, clay, -3.7, 0.23, 2.3));
  clayRoom.add(rbox(0.75, 0.55, 1.6, 0.12, clay, -0.57, 0.28, -3.05)); // bath tub
  clayRoom.add(rbox(0.5, 0.85, 0.42, 0.03, clay, -0.9, 0.43, -1.95));

  // ── far context: neighbouring towers seen from the 14th floor ──
  const city = new THREE.Group(); city.name = 'city'; root.add(city);
  const stone = M.paint('#dccdb2', { rough: 0.95 });
  const towers = [[-14, 30, 14, 60, 12], [6, 42, 16, 80, 14], [24, 34, 12, 52, 12], [-34, 44, 18, 70, 16], [40, 52, 16, 90, 16], [-6, 70, 22, 64, 18], [18, 78, 20, 100, 18], [-48, 20, 14, 46, 30], [52, 18, 14, 58, 26]];
  for (const [x, z, w, h, d] of towers) {
    const tw = box(w, h, d, stone, x, -45 + h / 2, z); tw.castShadow = false; tw.receiveShadow = false; city.add(tw);
  }
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48), M.paint('#cbbf9f', { rough: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -45; city.add(ground);

  return { root, pick, colliders, ceilings, rims, paint, paintAreas, kitchen, city, clayRoom, extWalls };
}

// ── kitchen run on the east wall + peninsula ─────────────────────────────────
function buildKitchen(root, pick) {
  const g = new THREE.Group(); g.name = 'kitchen'; root.add(g);
  const std = (c, r = 0.55) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const mats = {
    upper: std('#f2ece0', 0.5), lower: std('#f2ece0', 0.5),
    handle: new THREE.MeshStandardMaterial({ color: '#b08d57', roughness: 0.32, metalness: 0.9 }),
    counter: std('#efe7d8', 0.28), steel: new THREE.MeshStandardMaterial({ color: '#c9c9c6', roughness: 0.3, metalness: 0.85 }),
    black: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.15, metalness: 0.2 }),
    white: std('#f4f1ea', 0.4), plinth: std('#8d8478', 0.7),
  };
  const tag = (mesh, id) => { mesh.userData.pick = { type: 'finish', id }; pick.push(mesh); return mesh; };
  const X = 6.87, D = 0.6, CH = 0.87;
  const handles = new THREE.Group(); g.add(handles);
  const door = (zc, w, y0, h, mat, id, xFace, depth = 0.02, hpos = 'top') => {
    const m = rbox(depth, h - 0.006, w - 0.006, 0.004, mat, xFace - depth / 2, y0 + h / 2, zc); tag(m, id); g.add(m);
    const hb = box(0.022, 0.012, Math.min(0.16, w * 0.5), mats.handle, xFace - depth - 0.018, hpos === 'top' ? y0 + h - 0.06 : hpos === 'bottom' ? y0 + 0.06 : y0 + h / 2, zc);
    hb.castShadow = false; tag(hb, 'handle'); handles.add(hb);
    return m;
  };
  // fridge
  const fr = rbox(0.7, 1.82, 0.72, 0.02, mats.white, X - 0.36, 0.91, 0.48); g.add(fr);
  g.add(box(0.01, 0.004, 0.72, mats.plinth, X - 0.712, 1.18, 0.48));
  g.add(box(0.03, 0.5, 0.02, mats.steel, X - 0.73, 1.5, 0.76)); g.add(box(0.03, 0.6, 0.02, mats.steel, X - 0.73, 0.7, 0.76));
  // cabinet above fridge + tall oven unit
  const carc = std('#ebe5d9', 0.6);
  g.add(box(0.6, 0.38, 0.74, carc, X - 0.3, 2.01, 0.48)); door(0.48, 0.74, 1.84, 0.36, mats.upper, 'kitchen_upper', X - 0.6, 0.02, 'bottom');
  g.add(box(D, 2.2, 0.6, carc, X - D / 2, 1.1, 1.15));
  door(1.15, 0.6, 0.1, 0.5, mats.lower, 'kitchen_lower', X - D);
  const oven = rbox(0.02, 0.6, 0.594, 0.004, mats.black, X - D - 0.01, 0.95, 1.15); g.add(oven);
  g.add(box(0.03, 0.02, 0.46, mats.steel, X - D - 0.04, 1.18, 1.15));
  g.add(box(0.012, 0.09, 0.594, mats.steel, X - D - 0.012, 1.3, 1.15));
  door(1.15, 0.6, 1.36, 0.42, mats.lower, 'kitchen_lower', X - D, 0.02, 'bottom');
  door(1.15, 0.6, 1.8, 0.4, mats.upper, 'kitchen_upper', X - D, 0.02, 'bottom');
  // base run 1.45 → 4.37
  const z0 = 1.45, z1 = 4.37, runLen = z1 - z0;
  g.add(box(D - 0.03, CH - 0.1, runLen, carc, X - D / 2 + 0.015, 0.1 + (CH - 0.1) / 2, z0 + runLen / 2));
  g.add(box(D - 0.08, 0.1, runLen, mats.plinth, X - D / 2 + 0.04, 0.05, z0 + runLen / 2));
  const dw = rbox(0.02, CH - 0.11, 0.594, 0.004, mats.white, X - D - 0.01, 0.1 + (CH - 0.1) / 2, z0 + 0.3); g.add(dw);
  g.add(box(0.012, 0.05, 0.5, mats.plinth, X - D - 0.022, CH - 0.06, z0 + 0.3));
  const doorsZ = [[z0 + 0.6, 0.8], [z0 + 1.4, 0.6], [z0 + 2.0, 0.6]];
  for (const [zs, w] of doorsZ) {
    if (w > 0.7) { door(zs + w / 4, w / 2, 0.1, CH - 0.1, mats.lower, 'kitchen_lower', X - D); door(zs + 3 * w / 4, w / 2, 0.1, CH - 0.1, mats.lower, 'kitchen_lower', X - D); }
    else { door(zs + w / 2, w, 0.1 + (CH - 0.1) * 0.5, (CH - 0.1) * 0.5, mats.lower, 'kitchen_lower', X - D); door(zs + w / 2, w, 0.1, (CH - 0.1) * 0.5, mats.lower, 'kitchen_lower', X - D); }
  }
  door(z1 - 0.16, 0.32, 0.1, CH - 0.1, mats.lower, 'kitchen_lower', X - D);
  // worktop
  const top = rbox(D + 0.02, 0.04, runLen, 0.008, mats.counter, X - D / 2 - 0.01, CH + 0.02, z0 + runLen / 2); g.add(top);
  // sink + tap
  g.add(box(0.4, 0.012, 0.5, mats.steel, X - 0.32, CH + 0.036, z0 + 1.0));
  g.add(box(0.34, 0.01, 0.44, new THREE.MeshStandardMaterial({ color: '#8f8f8c', roughness: 0.45, metalness: 0.8 }), X - 0.32, CH + 0.043, z0 + 1.0));
  const tap = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.011, 8, 20, Math.PI), mats.steel); tap.position.set(X - 0.13, CH + 0.28, z0 + 1.0); tap.rotation.y = 0; g.add(tap);
  g.add(box(0.022, 0.26, 0.022, mats.steel, X - 0.04, CH + 0.16, z0 + 1.0));
  // hob
  g.add(box(0.5, 0.008, 0.58, mats.black, X - 0.31, CH + 0.044, z0 + 2.3));
  // wall cabinets 1.45 → 3.25
  for (let i = 0; i < 3; i++) {
    g.add(box(0.33, 0.7, 0.6, carc, X - 0.165, 1.8, z0 + 0.3 + i * 0.6));
    door(z0 + 0.3 + i * 0.6, 0.6, 1.45, 0.7, mats.upper, 'kitchen_upper', X - 0.33, 0.02, 'bottom');
  }
  // under-cabinet light strip
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 1.7), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffc98a', emissiveIntensity: 2.2 }));
  led.position.set(X - 0.06, 1.443, z0 + 0.9); g.add(led);
  // backsplash on the east wall
  const tileBase = M.tile('#6f1d22', { size: 0.1, grout: '#e8ddd0', gloss: true, variation: 0.14 });
  const tiles = [];
  const tileFace = (w, h, pos, rotY) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.fitTile(tileBase, w, h));
    m.position.set(...pos); m.rotation.y = rotY; m.receiveShadow = true; m.userData.size = [w, h];
    tag(m, 'backsplash'); g.add(m); tiles.push(m); return m;
  };
  tileFace(runLen, 0.54, [X - 0.006, CH + 0.04 + 0.27, z0 + runLen / 2], -Math.PI / 2);
  tileFace(1.12, 0.7, [X - 0.006, 1.8, 3.81], -Math.PI / 2);       // wall beside the cabinets up to cabinet height
  tileFace(0.72, 0.14, [6.51, CH + 0.04 + 0.07, 4.364], Math.PI);  // return under the window
  // peninsula 4.55–5.25 × 1.9–4.37
  const px0 = 4.55, px1 = 5.25, pz0 = 1.9, pz1 = 4.37, pl = pz1 - pz0, pw = px1 - px0;
  g.add(box(pw - 0.04, CH - 0.1, pl, carc, (px0 + px1) / 2 + 0.01, 0.1 + (CH - 0.1) / 2, pz0 + pl / 2));
  g.add(box(pw - 0.1, 0.1, pl, mats.plinth, (px0 + px1) / 2, 0.05, pz0 + pl / 2));
  for (let i = 0; i < 4; i++) door(pz0 + 0.31 + i * 0.6, 0.6, 0.1, CH - 0.1, mats.lower, 'kitchen_lower', px1 + 0.022);
  // those doors face east: flip their handles to the kitchen side
  handles.children.slice(-4).forEach(h => { h.position.x = px1 + 0.04; });
  g.children.filter(c => c.userData.pick?.id === 'kitchen_lower').slice(-4).forEach(d => { d.position.x = px1 + 0.012; });
  g.add(rbox(pw + 0.1, 0.04, pl + 0.03, 0.008, mats.counter, (px0 + px1) / 2 - 0.03, CH + 0.02, pz0 + pl / 2 - 0.015));
  tileFace(pl, CH, [px0 - 0.002, CH / 2, pz0 + pl / 2], -Math.PI / 2);     // living-room face, tiled like the reference
  tileFace(pw, CH, [(px0 + px1) / 2, CH / 2, pz0 - 0.002], Math.PI);       // end face

  const setTile = (hex, opt = {}) => {
    const base = M.tile(hex, { size: opt.size ?? 0.1, grout: opt.grout ?? '#e8ddd0', gloss: opt.gloss ?? true, variation: opt.variation ?? 0.14 });
    for (const m of tiles) m.material = M.fitTile(base, m.userData.size[0], m.userData.size[1]);
  };
  const tileArea = tiles.reduce((s, m) => s + m.userData.size[0] * m.userData.size[1], 0);
  return { group: g, mats, setTile, tileArea, led };
}

// ── walking collision: keep a circle of radius r out of the wall segments ────
export function resolveCollision(p, colliders, r = 0.24) {
  for (let pass = 0; pass < 2; pass++) {
    for (const [x0, z0, x1, z1] of colliders) {
      const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1e-9;
      let t = ((p.x - x0) * dx + (p.z - z0) * dz) / l2; t = Math.max(0, Math.min(1, t));
      const cx = x0 + dx * t, cz = z0 + dz * t, ox = p.x - cx, oz = p.z - cz, d = Math.hypot(ox, oz);
      if (d < r && d > 1e-6) { p.x = cx + (ox / d) * r; p.z = cz + (oz / d) * r; }
    }
  }
  p.x = Math.max(-4.2, Math.min(6.7, p.x)); p.z = Math.max(-3.8, Math.min(7.85, p.z));
  return p;
}

export function roomAt(x, z) {
  for (const r of ROOMS) {
    const pts = r.floor; let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    if (inside) return r;
  }
  return null;
}
