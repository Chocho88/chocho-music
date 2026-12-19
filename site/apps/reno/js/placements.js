// Where every swappable thing lives in apartment 73, and how it reacts to its neighbours.
// layout(ctx) returns one spot per copy: {x, y, z, rot, ax, az}. ctx.fp = size of the product being placed,
// ctx.prod(id) = product currently in another slot, ctx.box(id) = its world bounding box.
const PI = Math.PI;
const cm = (p, k, fallback) => ((p?.dims_cm?.[k] ?? fallback) / 100);

export const SOFA_BACK_X = 4.5, SOFA_SOUTH_Z = 4.2, TV_Z = 2.95;
export const TABLE = { x: 2.55, z: -0.73 };

export const sofaDepth = p => Math.min(1.15, Math.max(0.8, cm(p, 'd', 95)));

export const INSTANCES = [
  // ── living room ──
  { id: 'rug', slot: 'rug', room: 'living', label: 'שטיח',
    layout: ({ fp }) => [{ x: 3.72 - fp.w / 2, z: 2.75 }] },
  { id: 'sofa', slot: 'sofa', room: 'living', label: 'ספה', dependents: ['coffee_table', 'cushions'],
    layout: () => [{ x: SOFA_BACK_X, z: SOFA_SOUTH_Z, rot: -PI / 2, ax: 'max', az: 'min' }] },
  { id: 'coffee_table', slot: 'coffee_table', room: 'living', label: 'שולחן קפה',
    layout: ({ fp, prod, box }) => {
      const s = prod('sofa'), b = box('sofa');
      const front = SOFA_BACK_X - sofaDepth(s);
      const north = b ? b.min.z : 1.3;
      const round = Math.abs(fp.w - fp.d) < 0.08;
      return [{ x: front - 0.42 - (round ? fp.w : fp.d) / 2, z: (north + SOFA_SOUTH_Z - 1.05) / 2, rot: round ? 0 : PI / 2 }];
    } },
  { id: 'cushions', slot: 'throw_cushion', room: 'living', label: 'כריות', count: 3,
    layout: ({ prod, box, product }) => {
      const b = box('sofa'), north = b ? b.min.z : 1.3, seat = 0.44, x = SOFA_BACK_X - 0.36;
      if (product.shape === 'throw') return [{ x: SOFA_BACK_X - 0.55, y: seat, z: north + 0.45, rot: -PI / 2 + 0.2 }];
      return [
        { x, y: seat, z: north + 0.42, rot: -PI / 2 + 0.25 },
        { x, y: seat, z: (north + SOFA_SOUTH_Z) / 2 - 0.25, rot: -PI / 2 - 0.1 },
        { x: x - 0.02, y: seat, z: SOFA_SOUTH_Z - 0.5, rot: -PI / 2 - 0.3 },
      ];
    } },
  { id: 'armchair', slot: 'armchair', room: 'living', label: 'כורסה',
    layout: () => [{ x: 1.3, z: 1.2, rot: PI / 4 + 0.1 }] },
  { id: 'tv_console', slot: 'tv_console', room: 'living', label: 'מזנון טלוויזיה', dependents: ['lamp_living'],
    layout: () => [{ x: 0.015, z: TV_Z, rot: PI / 2, az: 'min' }] },
  { id: 'lamp_living', slot: 'table_lamp', room: 'living', label: 'מנורת שולחן',
    layout: ({ box }) => { const b = box('tv_console'); return [{ x: b ? (b.min.x + b.max.x) / 2 : 0.25, y: b ? b.max.y : 0.5, z: b ? b.min.z + 0.24 : 2.2 }]; } },
  { id: 'floor_lamp', slot: 'floor_lamp', room: 'living', label: 'מנורת רצפה',
    layout: ({ fp }) => [{ x: 0.12 + fp.w / 2, z: 4.1 - fp.d / 2, rot: Math.PI / 2 }] },
  { id: 'pendant_living', slot: 'pendant_living', room: 'living', label: 'גוף תאורה — סלון', hang: true, opts: { drop: 0.72 },
    layout: () => [{ x: 2.45, y: 2.6, z: 2.75 }] },
  { id: 'art_living', slot: 'wall_art', room: 'living', label: 'תמונה — סלון', wall: true,
    layout: () => [{ x: 0.012, y: 1.52, z: 1.5, rot: PI / 2 }] },
  { id: 'curtain', slot: 'curtain', room: 'living', label: 'וילון', opts: { width: 4.0, height: 2.5 }, wall: true,
    layout: () => [{ x: 2.0, y: 0, z: 4.26, rot: PI }] },
  { id: 'tv', slot: 'tv', room: 'living', label: 'טלוויזיה', fixed: true, wall: true,
    layout: () => [{ x: 0.015, y: 1.3, z: TV_Z, rot: PI / 2 }] },

  // ── dining nook ──
  { id: 'dining_table', slot: 'dining_table', room: 'dining', label: 'שולחן אוכל', dependents: ['dining_chairs', 'accent_chair'],
    layout: () => [{ x: TABLE.x, z: TABLE.z }] },
  { id: 'dining_chairs', slot: 'dining_chair', room: 'dining', label: 'כיסאות אוכל', count: 4,
    layout: ({ prod, fp }) => {
      const t = prod('dining_table'), w = cm(t, 'w', 200), d = cm(t, 'd', 95);
      const off = d / 2 + fp.d / 2 - 0.22, dx = Math.min(0.62, w * 0.26);
      return [
        { x: TABLE.x - dx, z: TABLE.z - off, rot: 0 }, { x: TABLE.x + dx, z: TABLE.z - off, rot: 0 },
        { x: TABLE.x - dx, z: TABLE.z + off, rot: PI }, { x: TABLE.x + dx, z: TABLE.z + off, rot: PI },
      ];
    } },
  { id: 'accent_chair', slot: 'accent_chair', room: 'dining', label: 'כיסא אקסנט',
    layout: ({ prod, fp }) => { const w = cm(prod('dining_table'), 'w', 200); return [{ x: TABLE.x + w / 2 + fp.d / 2 - 0.2, z: TABLE.z, rot: -PI / 2 }]; } },
  { id: 'sideboard', slot: 'sideboard', room: 'dining', label: 'מזנון', dependents: ['lamp_dining'],
    layout: () => [{ x: 0.015, z: -0.97, rot: PI / 2, az: 'min' }] },
  { id: 'lamp_dining', slot: 'table_lamp', room: 'dining', label: 'מנורת שולחן — מזנון',
    layout: ({ box }) => { const b = box('sideboard'); return [{ x: b ? (b.min.x + b.max.x) / 2 : 0.25, y: b ? b.max.y : 0.75, z: b ? b.min.z + 0.24 : -1.6 }]; } },
  { id: 'mirror', slot: 'mirror', room: 'dining', label: 'מראה', wall: true,
    layout: () => [{ x: 0.012, y: 1.52, z: -0.87, rot: PI / 2 }] },
  { id: 'pendant_dining', slot: 'pendant_dining', room: 'dining', label: 'גוף תאורה — אוכל', hang: true, opts: { drop: 0.78 },
    layout: () => [{ x: TABLE.x, y: 2.35, z: TABLE.z }] },
  { id: 'art_dining', slot: 'wall_art', room: 'dining', label: 'תמונה — פינת אוכל', wall: true,
    layout: () => [{ x: 3.15, y: 1.5, z: -1.928, rot: 0 }] },

  // ── kitchen ──
  { id: 'pendant_kitchen', slot: 'pendant_kitchen', room: 'living', zone: 'kitchen', label: 'תאורה מעל הדלפק', count: 2, hang: true, opts: { drop: 0.95 },
    layout: () => [{ x: 4.88, y: 2.6, z: 2.55 }, { x: 4.88, y: 2.6, z: 3.6 }] },

  // ── balcony ──
  { id: 'balcony_chairs', slot: 'balcony_chair', room: 'balcony', label: 'ישיבה במרפסת', count: 2,
    layout: () => [{ x: 1.7, z: 6.55, rot: PI - 0.35 }, { x: 3.15, z: 6.6, rot: PI + 0.35 }] },
  { id: 'planters', slot: 'planter', room: 'balcony', label: 'עציצים', count: 3,
    layout: () => [{ x: 0.72, z: 5.15 }, { x: 5.9, z: 7.45 }, { x: 0.8, z: 7.5 }] },
];

// Surfaces and finishes: no geometry of their own, they recolour parts of the shell.
export const SURFACES = [
  { id: 'paint_main', slot: 'paint', room: 'living', label: 'צבע קירות', kind: 'paint' },
  { id: 'paint_tv', slot: 'paint', room: 'living', label: 'קיר הטלוויזיה', kind: 'paint' },
  { id: 'paint_dining', slot: 'paint', room: 'dining', label: 'קיר פינת האוכל', kind: 'paint' },
  { id: 'kitchen_upper', slot: 'kitchen_front', room: 'living', zone: 'kitchen', label: 'ארונות עליונים', kind: 'finish', count: 5 },
  { id: 'kitchen_lower', slot: 'kitchen_front', room: 'living', zone: 'kitchen', label: 'ארונות תחתונים', kind: 'finish', count: 13 },
  { id: 'backsplash', slot: 'backsplash_tile', room: 'living', zone: 'kitchen', label: 'חיפוי מטבח ודלפק', kind: 'finish' },
  { id: 'handle', slot: 'handle', room: 'living', zone: 'kitchen', label: 'ידיות', kind: 'finish', count: 19 },
];

export const ALL = [...INSTANCES, ...SURFACES];
export const byId = Object.fromEntries(ALL.map(d => [d.id, d]));

export const ROOM_LABEL = { living: 'סלון', kitchen: 'מטבח', dining: 'פינת אוכל', balcony: 'מרפסת' };
export const zoneOf = d => d.zone || d.room;
