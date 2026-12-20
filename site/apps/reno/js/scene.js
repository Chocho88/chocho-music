// Stage: renderer, light, camera modes (dollhouse / walk / plan), picking and live product swaps.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildApartment, resolveCollision, roomAt, VIEWS } from './apartment.js';
import { buildProduct } from './furniture.js';
import { mirrorGlass } from './materials.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const ease = {
  io: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};

// Light recipes per time of day. sun = direction the light comes FROM.
const TIMES = {
  morning: { sun: [7, 6.5, 7], sunColor: '#fff1dc', sunI: 1.9, hemiSky: '#e3ecf2', hemiGround: '#cdbfa8', hemiI: 0.62, env: 0.34, lamps: 0, sky: ['#9cc4e4', '#f3e7d3'], exposure: 0.98 },
  noon:    { sun: [1.5, 11, 6], sunColor: '#fffaf0', sunI: 2.1, hemiSky: '#e6eef4', hemiGround: '#d6c9b2', hemiI: 0.7, env: 0.36, lamps: 0, sky: ['#7fb2df', '#eaf0f2'], exposure: 0.96 },
  sunset:  { sun: [-4.2, 2.7, 9], sunColor: '#ffab66', sunI: 3.0, hemiSky: '#f2d2b4', hemiGround: '#a88a72', hemiI: 0.3, env: 0.2, lamps: 0.7, sky: ['#6f86b8', '#ffc591'], exposure: 1.0 },
  night:   { sun: [-5, 8, 6], sunColor: '#8fa6d8', sunI: 0.16, hemiSky: '#39456b', hemiGround: '#2a2420', hemiI: 0.16, env: 0.08, lamps: 1, sky: ['#0d1430', '#2c3358'], exposure: 1.08 },
};
// The studio backdrop is meant to reach the screen as #efe9dd, the page's own cream. The whole frame passes through filmic tone mapping,
// so the colour fed in is the one that comes out as that cream (measured on screen), not the cream itself.
const studioBg = () => new THREE.Color().setRGB(1.5868, 1.2434, 0.8027);

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.listeners = {};
    this.instances = new Map();     // id → { def, product, group, lights[] }
    this.defs = new Map();
    this.tweens = [];
    this.mode = 'orbit';
    this.time = 'sunset';
    this.keys = new Set();
    const calm = matchMedia('(prefers-reduced-motion: reduce)'); this.reduceMotion = calm.matches;
    calm.addEventListener?.('change', e => { this.reduceMotion = e.matches; });
    this.walk = { yaw: 0, pitch: 0, target: null };
    this.hoverId = null; this.selectedId = null;
    this.quality = 2;
  }
  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); return this; }
  emit(ev, ...a) { (this.listeners[ev] || []).forEach(f => f(...a)); }

  init() {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;

    const scene = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.4;
    const mg = mirrorGlass(); mg.envMap = scene.environment; mg.envMapIntensity = 2.4; mg.roughness = 0.08; mg.needsUpdate = true;

    // sky dome with a two-colour vertical gradient that we can tween
    this.skyU = { top: { value: studioBg() }, bottom: { value: studioBg() } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.skyU, toneMapped: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6+0.12, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.75)), 1.0); }',
    }));
    sky.renderOrder = -10; scene.add(sky);

    const apt = this.apt = buildApartment();
    scene.add(apt.root);
    apt.city.visible = false;

    // lights
    this.hemi = new THREE.HemisphereLight('#f0cfae', '#b89a80', 0.6); scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight('#ffb070', 3);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
    sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.025;
    sun.target.position.set(1.2, 0, 2); scene.add(sun, sun.target);
    this.fill = new THREE.DirectionalLight('#ffffff', 0.0); this.fill.position.set(6, 10, -6); scene.add(this.fill);
    this._initFloor();
    this.dimMats = [
      new LineMaterial({ color: 0xf6f1e6, linewidth: 5.5, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false }),
      new LineMaterial({ color: 0x6d1414, linewidth: 2.2, transparent: true, depthTest: false, depthWrite: false }),
    ];

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.08, 900);
    this.orbitHome = { pos: new THREE.Vector3(11.5, 15.5, 18.5), target: new THREE.Vector3(1.9, 0.2, 2.5) };
    this.camera.position.copy(this._homePos());
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: 1.47, minDistance: 3.5, maxDistance: 82, zoomSpeed: 0.7, rotateSpeed: 0.6 });
    this.controls.target.copy(this.orbitHome.target); this.controls.update();
    this.controls.addEventListener('start', () => { this._orbited = true; this._back = this._returning = null; this._focusTok = (this._focusTok || 0) + 1; });

    // post
    const size = new THREE.Vector2(); r.getSize(size);
    const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
    const comp = this.composer = new EffectComposer(r, rt);
    comp.addPass(new RenderPass(scene, this.camera));
    try {
      const ao = this.ao = new GTAOPass(scene, this.camera, 2, 2);
      ao.updateGtaoMaterial({ radius: 0.42, distanceExponent: 1.2, thickness: 1.2, scale: 1.25, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 });
      ao.blendIntensity = 0.95;
      // glass and anything else see-through has no say in the shading: drawn solid there, a window pane seen from outside laid a black slab over the room behind it
      const solidOnly = ao.overrideVisibility.bind(ao);
      ao.overrideVisibility = () => { solidOnly(); scene.traverse(o => { if (o.isMesh && o.material?.transparent) o.visible = false; }); };
      comp.addPass(ao);
    } catch (e) { console.warn('GTAO unavailable', e); }
    this.outline = new OutlinePass(new THREE.Vector2(1, 1), scene, this.camera);
    Object.assign(this.outline, { edgeStrength: 3.2, edgeGlow: 0.25, edgeThickness: 1.2, pulsePeriod: 0 });
    this.outline.visibleEdgeColor.set('#ffffff'); this.outline.hiddenEdgeColor.set('#6b1a1a');
    comp.addPass(this.outline);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.55, 2.2); comp.addPass(this.bloom);
    this.outPass = new OutputPass(); comp.addPass(this.outPass);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;

    this.ray = new THREE.Raycaster();
    this.clock = new THREE.Clock();
    this._bind();
    this.resize();
    this.setTime(this.time, false);
    this._applyModeLook(false);
    r.setAnimationLoop(() => this._frame());
    return this;
  }

  // ── instances ──────────────────────────────────────────────────────────────
  define(defs) { for (const d of defs) this.defs.set(d.id, d); }

  box(id) { const i = this.instances.get(id); return i?.group ? new THREE.Box3().setFromObject(i.group) : null; }
  product(id) { return this.instances.get(id)?.product || null; }

  _ctx() { return { box: id => this.box(id), prod: id => this.product(id) }; }

  _buildGroup(def, product) {
    const g = new THREE.Group(); g.name = 'inst:' + def.id; g.userData.pick = { type: 'product', id: def.id };
    const probe = buildProduct(product, def.opts || {});
    const bb = new THREE.Box3().setFromObject(probe);
    const fp = { w: bb.max.x - bb.min.x, d: bb.max.z - bb.min.z, h: bb.max.y - bb.min.y, bb };
    const spots = def.layout({ ...this._ctx(), fp, product });
    const lamps = [];
    spots.forEach((s, i) => {
      const item = i === 0 ? probe : buildProduct(product, def.opts || {});
      const inner = new THREE.Group(); inner.add(item);
      const ox = s.ax === 'min' ? -bb.min.x : s.ax === 'max' ? -bb.max.x : def.wall || def.hang ? 0 : -(bb.min.x + bb.max.x) / 2;
      const oz = s.az === 'min' ? -bb.min.z : s.az === 'max' ? -bb.max.z : def.wall || def.hang ? 0 : -(bb.min.z + bb.max.z) / 2;
      item.position.set(ox, 0, oz);
      inner.position.set(s.x, s.y || 0, s.z); inner.rotation.y = s.rot || 0;
      if (s.tilt) item.rotation.x = s.tilt;
      g.add(inner);
      if (item.userData.lamp) {
        const L = item.userData.lamp;
        const light = new THREE.PointLight(L.color || '#ffd2a0', 0, 7.5, 1.9);
        light.position.set(L.pos.x + ox, L.pos.y, L.pos.z + oz); light.userData.power = L.power ?? 0.7;
        inner.add(light); lamps.push(light);
      }
    });
    g.userData.lamps = lamps; g.userData.fp = fp;
    return g;
  }

  setProduct(id, product, { animate = true, delay = 0 } = {}) {
    const def = this.defs.get(id); if (!def || !product) return;
    const prev = this.instances.get(id);
    const group = this._buildGroup(def, product);
    this.instances.set(id, { def, product, group });
    this._applyLampLevel(group);
    const add = () => {
      if (this.instances.get(id)?.group !== group) return;   // superseded by a newer swap while we were animating
      this.scene.add(group);
      if (animate) {
        group.scale.setScalar(0.72); group.position.y = 0.0;
        const piv = this._pivot(group);
        this.tween(420, t => { const s = 0.72 + 0.28 * ease.back(t); this._scaleAbout(group, piv, s); });
      }
      for (const dep of def.dependents || []) { const d = this.instances.get(dep); if (d) this.setProduct(dep, d.product, { animate: false }); }
      if (this.selectedId === id || this.hoverId === id) this._refreshOutline();
      if (this.selectedId === id || (def.dependents || []).includes(this.selectedId)) { this._clearDims(); this.tween(animate ? 450 : 1, () => {}, () => this._buildDims()); }
    };
    if (prev?.group && animate) {
      const old = prev.group, piv = this._pivot(old);
      const live = old.parent === this.scene;
      this.tween(live ? 170 : 1, t => live && this._scaleAbout(old, piv, 1 - 0.3 * ease.in(t)), () => { this.scene.remove(old); add(); }, delay);
    } else { if (prev?.group) this.scene.remove(prev.group); if (delay && animate) this.tween(1, () => {}, add, delay); else add(); }
  }
  _pivot(group) { const b = new THREE.Box3().setFromObject(group); const c = b.getCenter(new THREE.Vector3()); c.y = b.min.y; return c; }
  _scaleAbout(group, piv, s) { group.scale.setScalar(s); group.position.set(piv.x * (1 - s), piv.y * (1 - s), piv.z * (1 - s)); }

  setPaint(id, hex, animate = true) {
    const mat = this.apt.paint[id.replace('paint_', '')]; if (!mat) return;
    const to = new THREE.Color(hex), from = mat.color.clone();
    if (!animate) { mat.color.copy(to); return; }
    this.tween(650, t => mat.color.lerpColors(from, to, ease.io(t)));
  }
  setFinish(id, product, animate = true) {
    const k = this.apt.kitchen, hex = product.color_hex || '#ffffff';
    if (id === 'backsplash') { k.setTile(hex, { size: Math.max(0.05, Math.min(0.3, (product.dims_cm?.w || 10) / 100)), gloss: product.finish !== 'matte', variation: product.finish === 'matte' ? 0.05 : 0.14 }); return; }
    const mat = { kitchen_upper: k.mats.upper, kitchen_lower: k.mats.lower, handle: k.mats.handle }[id]; if (!mat) return;
    const to = new THREE.Color(hex), from = mat.color.clone();
    if (id !== 'handle') mat.roughness = product.finish === 'glossy' ? 0.18 : 0.55;
    if (!animate) { mat.color.copy(to); return; }
    this.tween(600, t => mat.color.lerpColors(from, to, ease.io(t)));
  }

  // ── tweens ─────────────────────────────────────────────────────────────────
  tween(ms, step, done, delay = 0) { if (this.reduceMotion) { ms = 1; delay = 0; } const tw = { ms, step, done, t0: performance.now() + delay }; this.tweens.push(tw); return tw; }
  _runTweens(now) {
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i]; if (now < tw.t0) continue;
      const t = Math.min(1, (now - tw.t0) / tw.ms); tw.step(t);
      if (t >= 1) { this.tweens.splice(i, 1); tw.done && tw.done(); }
    }
  }

  // ── time of day ────────────────────────────────────────────────────────────
  setTime(name, animate = true) {
    const T = TIMES[name]; if (!T) return; this.time = name;
    const from = { sunC: this.sun.color.clone(), sunI: this.sun.intensity, hs: this.hemi.color.clone(), hg: this.hemi.groundColor.clone(), hi: this.hemi.intensity, env: this.scene.environmentIntensity, lamps: this.lampLevel ?? 0, exp: this.renderer.toneMappingExposure, dir: this.sunDir ? this.sunDir.clone() : new THREE.Vector3(...T.sun) };
    const to = { sunC: new THREE.Color(T.sunColor), hs: new THREE.Color(T.hemiSky), hg: new THREE.Color(T.hemiGround), dir: new THREE.Vector3(...T.sun) };
    const apply = t => {
      const e = ease.io(t);
      this.sun.color.lerpColors(from.sunC, to.sunC, e); this.sun.intensity = from.sunI + (T.sunI * (this.sunScale ?? 1) - from.sunI) * e;
      this.hemi.color.lerpColors(from.hs, to.hs, e); this.hemi.groundColor.lerpColors(from.hg, to.hg, e); this.hemi.intensity = from.hi + (T.hemiI - from.hi) * e;
      this.scene.environmentIntensity = from.env + (T.env - from.env) * e;
      this.renderer.toneMappingExposure = from.exp + (T.exposure - from.exp) * e;
      this.sunDir = from.dir.clone().lerp(to.dir, e);
      this.lampLevel = from.lamps + (T.lamps - from.lamps) * e;
      this._placeSun(); this._applyLampLevel();
    };
    if (animate) this.tween(1100, apply); else apply(1);
    this._applyModeLook(animate);
    this.emit('time', name);
  }
  _placeSun() {
    // In the dollhouse the roof is off, so use a high studio sun for readable shadows; inside, use the real one.
    const d = this.mode === 'walk' ? this.sunDir : new THREE.Vector3(-0.38 * 12, 12, 0.5 * 12);
    this.sun.position.copy(this.sun.target.position).add(d.clone().normalize().multiplyScalar(26));
  }
  _applyLampLevel(only) {
    const lvl = this.lampLevel ?? 0;
    const each = g => {
      for (const l of g.userData.lamps || []) l.intensity = lvl * l.userData.power * (this.mode === 'walk' ? 3.6 : 1.5);
      g.traverse(o => { if (o.isMesh && o.material?.userData?.glow) o.material.emissiveIntensity = Math.min(3.2, (o.material.userData.baseIntensity ?? 1)) * (0.06 + 0.94 * lvl); });
    };
    if (only) each(only); else for (const i of this.instances.values()) each(i.group);
    if (this.apt) this.apt.kitchen.led.material.emissiveIntensity = 0.2 + 2.6 * lvl;
    this.bloom.strength = 0.06 + 0.2 * lvl;
  }
  _applyModeLook(animate = true) {
    const T = TIMES[this.time];
    const walk = this.mode === 'walk';
    const top = walk || this.time === 'night' ? new THREE.Color(walk ? T.sky[0] : '#241a18') : studioBg();
    const bottom = walk || this.time === 'night' ? new THREE.Color(walk ? T.sky[1] : '#3a2a25') : studioBg();
    const f = { top: this.skyU.top.value.clone(), bottom: this.skyU.bottom.value.clone() };
    const step = t => { this.skyU.top.value.lerpColors(f.top, top, t); this.skyU.bottom.value.lerpColors(f.bottom, bottom, t); };
    if (animate) this.tween(900, step); else step(1);
    this.apt.city.visible = walk;
    this.apt.rims.visible = !walk;
    this.apt.ceilings.children.forEach(c => { c.castShadow = walk; });
    this.fill.intensity = walk ? 0 : (this.time === 'night' ? 0.1 : 0.32);
    this.sunScale = walk ? 1 : 0.72; this.sun.intensity = (TIMES[this.time].sunI) * this.sunScale;
    for (const m of this.apt.extWalls) m.visible = walk;
    this._placeSun(); this._applyLampLevel();
    if (this.floor) {
      // the lettering belongs to the dollhouse; the plan is a drawing and walking has a sky
      const show = this.mode === 'orbit' ? 1 : 0, m = this.word.material, o0 = m.opacity;
      if (show) this.floor.visible = true;
      const fade = t => { m.opacity = o0 + (show - o0) * t; if (t >= 1 && !show) this.floor.visible = false; };
      if (animate && !this.reduceMotion) this.tween(show ? 700 : 260, fade); else fade(1);
      const c0 = this.word.material.color.clone(), w1 = new THREE.Color(this.time === 'night' ? '#f6f1e6' : '#6d1414');
      const tint = t => this.word.material.color.lerpColors(c0, w1, t);
      if (animate) this.tween(700, tint); else tint(1);
      if (this.wordText && this.mode === 'orbit') this._aimFloor(false, false);
    }
  }

  // ── floor lettering: the direction's name painted on the studio floor behind the model ──
  // The lettering lies square to the dollhouse camera, so it reads straight while the building sits askew on it.
  _initFloor() {
    const g = this.floor = new THREE.Group(); g.name = 'floor-lettering'; this.scene.add(g);
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const m = this.word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#6d1414' }));
    m.rotation.x = -Math.PI / 2; m.position.y = -0.24; m.visible = false; g.add(m);
    this.floorCfg = { near: 7.0, stretch: 2.5, maxD: 7.4, fill: 0.94 };
  }
  _aimFloor(plan = this.mode === 'plan', animate = true) {
    const t = this.orbitHome.target, o = this.orbitHome.pos.clone().sub(t);
    const yaw = plan ? 0 : Math.atan2(o.x, o.z), y0 = this.floor.rotation.y;
    const pivot = plan ? new THREE.Vector3(1.26, 0, 2.5) : t, p0 = this.floor.position.clone();
    const step = k => { this.floor.rotation.y = y0 + (yaw - y0) * k; this.floor.position.lerpVectors(p0, new THREE.Vector3(pivot.x, 0, pivot.z), k); };
    if (animate && !this.reduceMotion) this.tween(900, k => step(ease.io(k))); else step(1);
  }
  async _paintFloor() {
    try { await document.fonts.load('800 200px "Noto Sans Hebrew"', this.wordText || ''); } catch {}
    this._wordFont = true; this._wordKey = null;
  }
  // The stretch of the lettering that the building hides, seen from the dollhouse camera, in metres across the floor.
  _floorGap(W, z) {
    const eye = this._homePos(), rc = this._gapRay || (this._gapRay = new THREE.Raycaster()), n = 72, y = this.word.position.y;
    const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const solid = h => h.object.isMesh && shown(h.object) && !(h.object.material?.transparent && h.object.material.opacity < 0.5);
    this.floor.updateMatrixWorld(true); this.apt.root.updateMatrixWorld(true);
    let run = null, best = null;
    for (let i = 0; i <= n; i++) {
      let hit = false;
      if (i < n) {
        const d = new THREE.Vector3(((i + 0.5) / n - 0.5) * W, y, z).applyMatrix4(this.floor.matrixWorld).sub(eye), len = d.length();
        rc.set(eye, d.normalize()); rc.far = len - 0.05; hit = rc.intersectObject(this.apt.root, true).some(solid);
      }
      if (hit) { run = run || { a: i, b: i }; run.b = i; } else if (run) { if (!best || run.b - run.a > best.b - best.a) best = run; run = null; }
    }
    return best ? { a: (best.a / n - 0.5) * W, b: ((best.b + 1) / n - 0.5) * W } : null;
  }
  // Letters are stretched in depth, like road markings, so they keep their height when seen from the dollhouse camera.
  // The building stands on the lettering and hides its middle, so a name of two words is set around the building:
  // each half takes the free floor on its own side, and no letter is lost behind a wall.
  _layoutFloor() {
    const name = this.wordText; if (!name || !this._wordFont || !this.word) return;
    const el = this.canvas.parentElement, w = el.clientWidth || 2, h = el.clientHeight || 2, f = this.floorCfg;
    const dist = this._homePos().distanceTo(this.orbitHome.target) + f.near;
    const visW = 2 * dist * Math.tan((36 * Math.PI) / 360) * (w / h), free = 1 - Math.min(0.5, Math.abs(this.viewOff ?? 0) * 2 / w);
    const W = Math.max(6, Math.min(26, visW * free * f.fill)), mid = -f.near - f.maxD * 0.55;
    const c = this.word.material.map.image, fam = '"Noto Sans Hebrew", system-ui, sans-serif', pad = 24, px = 4096, perM = px / W;
    let ctx = c.getContext('2d'); ctx.font = `800 400px ${fam}`; ctx.direction = 'rtl'; ctx.textAlign = 'left';
    const ink = s => { const m = ctx.measureText(s); return { s, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, dn: m.actualBoundingBoxDescent }; };
    const whole = ink(name), depth = k => Math.min(f.maxD, (((whole.up + whole.dn) * k + 2 * pad) / px) * W * f.stretch);
    const fit = gap => {
      let k = (px - 2 * pad) / whole.w, parts = [{ ...whole, x: pad }], best = null;
      if (!gap) return { k, parts };
      const air = 0.3 * perM, ga = (gap.a + W / 2) * perM - air, gb = (gap.b + W / 2) * perM + air, L = ga - pad, R = px - pad - gb;
      if (L > px * 0.1 && R > px * 0.1) for (let i = 1; i < name.length - 1; i++) {
        if (name[i] !== ' ' && name[i] !== '־') continue;
        const first = ink(name.slice(0, name[i] === '־' ? i + 1 : i).trim()), second = ink(name.slice(i + 1).trim()), kk = Math.min(R / first.w, L / second.w, k);
        if (!best || kk > best.k) best = { k: kk, first, second };
      }
      // Hebrew runs from the right, so the first half of the name stands to the right of the building
      return best ? { k: best.k, parts: [{ ...best.first, x: gb }, { ...best.second, x: ga - best.second.w * best.k }] } : { k, parts };
    };
    // the building hides more of the floor nearer to it, so the gap is read where the letters' lower part will lie; two passes settle it
    const fitFor = name + '|' + W.toFixed(1);
    if (this.mode === 'orbit' || this._fitFor !== fitFor) { let d = 4.2; for (let i = 0; i < 2; i++) { this._fit = fit(this._floorGap(W, mid + d * 0.32)); d = depth(this._fit.k); } this._fitFor = fitFor; }
    const { k, parts } = this._fit, key = [name, W.toFixed(1), k.toFixed(3), parts.map(p => Math.round(p.x)).join(' ')].join('|');
    if (key !== this._wordKey) {
      this._wordKey = key;
      c.width = px; c.height = Math.ceil((whole.up + whole.dn) * k + 2 * pad);
      ctx = c.getContext('2d'); ctx.font = `800 ${400 * k}px ${fam}`; ctx.direction = 'rtl'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
      for (const p of parts) ctx.fillText(p.s, p.x + p.l * k, pad + whole.up * k);
      this.word.material.map.dispose(); this.word.material.map.needsUpdate = true;
      this.word.userData.ratio = c.height / c.width; this.word.userData.split = parts.length > 1;
    }
    const D = Math.min(f.maxD, W * this.word.userData.ratio * f.stretch);
    this.word.scale.set(W, D, 1); this.word.userData.z = this.word.userData.split ? mid : -f.near - D / 2; this.word.userData.d = D;
    this.word.position.x = 0; if (!this._sliding) this.word.position.z = this.word.userData.z;
  }
  // how far the lettering travels to be wholly under the building
  _floorHide() { const u = this.word.userData; return u.d ? u.d / 2 - u.z - 5.5 : 7.5; }
  async setFloorWord(text) {
    if (this.wordText === text) return; const first = !this.wordText; this.wordText = text;
    const swap = async () => { await this._paintFloor(); this._layoutFloor(); this.word.visible = true; };
    if (first) this._aimFloor(undefined, false);
    if (this.reduceMotion) return swap();
    // the old word slides back under the building, the new one is pulled out from beneath it
    this._sliding = true;
    const out = first ? Promise.resolve() : new Promise(r => { const z0 = this.word.position.z, by = this._floorHide(); this.tween(380, t => { this.word.position.z = z0 + by * ease.in(t); }, r); });
    await out; await swap();
    const hide = this._floorHide();
    this.word.position.z = this.word.userData.z + hide;
    this.tween(first ? 1300 : 900, t => { this.word.position.z = this.word.userData.z + hide * Math.pow(2, -10 * t) * (1 - t); }, () => { this._sliding = false; this._layoutFloor(); }, first ? 500 : 0);
  }
  // ── dimension lines: the selected item's real size, drawn around it in the room ──
  // lines for the rules that concern the selected item; `quiet` when the item is about to be redrawn anyway
  setRuleLines(list, quiet = false) { this.ruleLines = list || []; if (!quiet && this.selectedId) this._buildDims(); }
  _ruleMat(level) {
    const m = this._ruleMats || (this._ruleMats = {}), key = level === 'fail' || level === 'kept' ? level : 'warn';
    // a note the owners accepted keeps its line, in the quiet tone
    if (!m[key]) { m[key] = this.dimMats[1].clone(); m[key].color.set({ fail: '#b32d19', warn: '#8a5608', kept: '#765b52' }[key]); m[key].opacity = 1; }
    m[key].resolution.copy(this.dimMats[1].resolution);
    return m[key];
  }
  _clearDims() { if (this.dims) { this.scene.remove(this.dims); this.dims.traverse(o => o.geometry?.dispose()); this.dims = null; } this.emit('dims', []); }
  _buildDims() {
    this._clearDims();
    const inst = this.instances.get(this.selectedId); if (!inst || inst.def.fixed) return;
    const def = inst.def, p = inst.product, inner = inst.group.children[0], item = inner?.children[0]; if (!item) return;
    inst.group.updateMatrixWorld(true);
    const bb = inst.group.userData.fp.bb, o = item.position;
    const mn = new THREE.Vector3(bb.min.x + o.x, bb.min.y, bb.min.z + o.z), mx = new THREE.Vector3(bb.max.x + o.x, bb.max.y, bb.max.z + o.z);
    const db = item.userData.dimBox;      // measure the part the catalogue measures when the model carries more (a planter's plant)
    if (db) { mn.set(o.x - db.w / 2, bb.min.y, o.z - db.d / 2); mx.set(o.x + db.w / 2, bb.min.y + db.h, o.z + db.d / 2); }
    const cam = inner.worldToLocal(this.camera.position.clone());
    const sx = cam.x >= (mn.x + mx.x) / 2 ? 1 : -1, sz = cam.z >= (mn.z + mx.z) / 2 ? 1 : -1;
    const g = 0.16, e = 0.07, tk = 0.05, onWall = !!(def.wall || def.hang);
    const seg = [], labels = [];
    const L = (a, b) => seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const world = v => v.clone().applyMatrix4(inner.matrixWorld);
    // the catalogue size when the model matches it, otherwise what the model measures
    const value = (key, ext) => { const d = p.dims_cm?.[key], m = Math.round(ext * 100); return d && Math.abs(d - m) <= Math.max(3, m * 0.12) ? `${Math.round(d)} ס״מ` : `≈ ${m} ס״מ`; };
    const sizeX = mx.x - mn.x, sizeY = mx.y - mn.y, sizeZ = mx.z - mn.z;
    const zf = sz > 0 ? mx.z : mn.z, xf = sx > 0 ? mx.x : mn.x, xo = sx > 0 ? mn.x : mx.x;
    const small = def.slot === 'throw_cushion';
    if (!small) {
      if (onWall) {
        const y = mn.y - g, z = mx.z + 0.02;
        L(V(mn.x, y, z), V(mx.x, y, z));
        for (const x of [mn.x, mx.x]) { L(V(x, mn.y - 0.03, z), V(x, y - e, z)); L(V(x - tk, y - tk, z), V(x + tk, y + tk, z)); }
        labels.push({ kind: 'w', pos: world(V((mn.x + mx.x) / 2, y, z)), text: value('w', sizeX) });
        if (!def.hang) {
          const x = xo - sx * g;
          L(V(x, mn.y, z), V(x, mx.y, z));
          for (const yy of [mn.y, mx.y]) { L(V(xo - sx * 0.03, yy, z), V(x - sx * e, yy, z)); L(V(x - tk, yy - tk, z), V(x + tk, yy + tk, z)); }
          labels.push({ kind: 'h', pos: world(V(x, (mn.y + mx.y) / 2, z)), text: value('h', sizeY) });
        }
      } else {
        const y = mn.y + 0.015, zl = zf + sz * g, xl = xf + sx * g;
        L(V(mn.x, y, zl), V(mx.x, y, zl));
        for (const x of [mn.x, mx.x]) { L(V(x, y, zf + sz * 0.03), V(x, y, zl + sz * e)); L(V(x - tk, y, zl - tk), V(x + tk, y, zl + tk)); }
        labels.push({ kind: 'w', pos: world(V((mn.x + mx.x) / 2, y, zl)), text: value('w', sizeX) });
        L(V(xl, y, mn.z), V(xl, y, mx.z));
        for (const z of [mn.z, mx.z]) { L(V(xf + sx * 0.03, y, z), V(xl + sx * e, y, z)); L(V(xl - tk, y, z - tk), V(xl + tk, y, z + tk)); }
        const isL = def.slot === 'sofa' && (p.shape || '').startsWith('L');
        labels.push({ kind: 'd', pos: world(V(xl, y, (mn.z + mx.z) / 2)), text: value(isL ? 'chaise_d' : 'd', sizeZ) });
        if (sizeY > 0.12) {
          const x = xo - sx * g;
          L(V(x, mn.y, zf), V(x, mx.y, zf));
          for (const yy of [mn.y + 0.005, mx.y]) { L(V(xo - sx * 0.03, yy, zf), V(x - sx * e, yy, zf)); L(V(x - tk, yy - tk, zf), V(x + tk, yy + tk, zf)); }
          labels.push({ kind: 'h', pos: world(V(x, (mn.y + mx.y) / 2, zf)), text: value('h', sizeY) });
        }
      }
    }
    // leader up from the top corner nearest the camera, carrying the code and price tag
    const top = V(xf, mx.y, zf), lift = V(xf, mx.y + 0.34, zf);
    L(top, lift); labels.push({ kind: 'tag', pos: world(lift), id: def.id });
    const geo = new LineSegmentsGeometry(); geo.setPositions(seg);
    const root = this.dims = new THREE.Group(); root.name = 'dims';
    const grp = new THREE.Group(); grp.matrixAutoUpdate = false; grp.matrix.copy(inner.matrixWorld); root.add(grp);
    this.dimMats.forEach((m, i) => { const l = new LineSegments2(geo, m); l.renderOrder = 900 + i; l.frustumCulled = false; grp.add(l); });
    // a design rule that has something to say about this item is drawn the same way: the gap it measures, edge to edge, on the floor
    for (const r of this.ruleLines || []) {
      const a = V(r.a[0], 0.03, r.a[1]), b = V(r.b[0], 0.03, r.b[1]); if (a.distanceTo(b) < 0.04) continue;
      const dir = b.clone().sub(a).normalize(), side = V(-dir.z, 0, dir.x), rs = [], R = (p, q) => rs.push(p.x, p.y, p.z, q.x, q.y, q.z);
      R(a, b);
      for (const p of [a, b]) { R(p.clone().addScaledVector(side, -0.14), p.clone().addScaledVector(side, 0.14)); const k = dir.clone().add(side).multiplyScalar(tk); R(p.clone().sub(k), p.clone().add(k)); }
      const rg = new LineSegmentsGeometry(); rg.setPositions(rs);
      [this.dimMats[0], this._ruleMat(r.level)].forEach((m, i) => { const l = new LineSegments2(rg, m); l.renderOrder = 902 + i; l.frustumCulled = false; root.add(l); });
      labels.push({ kind: 'rule', level: r.level, pos: a.clone().lerp(b, 0.5), text: r.text });
    }
    this.scene.add(root);
    if (!this.reduceMotion) { this.dimMats[1].opacity = 0; this.dimMats[0].opacity = 0; this.tween(320, t => { const k = ease.out(t); this.dimMats[1].opacity = k; this.dimMats[0].opacity = 0.92 * k; }); }
    this.emit('dims', labels);
  }

  // ── camera modes ───────────────────────────────────────────────────────────
  setMode(mode, view) {
    if (mode === 'walk') return this.flyTo(view || this.lastView || 'living');
    this._back = this._returning = null; this._focusTok = (this._focusTok || 0) + 1;
    this.mode = mode; this.controls.enabled = false; this._applyModeLook();
    const target = this.orbitHome.target.clone();
    const pos = mode === 'plan' ? new THREE.Vector3(target.x - 0.3, 27, target.z + 1.2) : this._homePos();
    if (mode === 'plan') target.set(0.8, 0, 2.0), pos.set(0.8, 30, 2.05);
    this._flyCamera(pos, target, mode === 'plan' ? 30 : 36, () => { this.controls.target.copy(target); this.controls.enabled = true; this.controls.update(); });
    this.emit('mode', mode);
  }
  flyTo(viewKey) {
    const v = VIEWS[viewKey]; if (!v) return;
    this.lastView = viewKey; this._back = this._returning = null; this._focusTok = (this._focusTok || 0) + 1;
    const was = this.mode; this.mode = 'walk'; this.controls.enabled = false;
    if (was !== 'walk') this._applyModeLook();
    const pos = new THREE.Vector3(...v.pos), look = new THREE.Vector3(...v.look);
    this._flyCamera(pos, look, 62, () => {
      const d = look.clone().sub(pos).normalize();
      this.walk.yaw = Math.atan2(-d.x, -d.z); this.walk.pitch = Math.asin(d.y); this.walk.target = null; this.walk.free = false; this.emit('settled', viewKey);
    }, was === 'walk' ? 1100 : 1700);
    this.emit('mode', 'walk'); this.emit('view', viewKey, v);
    this._emitRoom(pos);
  }
  _flyCamera(pos, look, fov, done, ms = 1500) {
    const cam = this.camera, p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov;
    const m = new THREE.Matrix4().lookAt(pos, look, cam.up); const q1 = new THREE.Quaternion().setFromRotationMatrix(m);
    this.flying = true;
    // lift the path a little so the camera arcs over furniture instead of ploughing through it
    const lift = Math.min(2.2, p0.distanceTo(pos) * 0.12);
    this.tween(ms, t => {
      const e = ease.io(t);
      cam.position.lerpVectors(p0, pos, e); cam.position.y += Math.sin(Math.PI * e) * (this.mode === 'walk' && p0.y < 3 ? 0 : lift);
      cam.quaternion.slerpQuaternions(q0, q1, e); cam.fov = f0 + (fov - f0) * e; cam.updateProjectionMatrix();
    }, () => { this.flying = false; done && done(); });
  }
  focus(id) {
    const b = this.box(id) || this._surfaceBox(id); if (!b) return;
    const c = b.getCenter(new THREE.Vector3());
    if (this.mode === 'walk') {
      const d = c.clone().sub(this.camera.position); if (d.length() < 0.4) return;
      const yaw = Math.atan2(-d.x, -d.z), pitch = Math.max(-0.6, Math.min(0.5, Math.asin(d.y / d.length())));
      const y0 = this.walk.yaw, p0 = this.walk.pitch; let dy = yaw - y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
      this.tween(600, t => { this.walk.yaw = y0 + dy * ease.io(t); this.walk.pitch = p0 + (pitch - p0) * ease.io(t); });
    } else {
      const t0 = this.controls.target.clone(), off = this.camera.position.clone().sub(t0);
      // where the view was before it went in on an item, so closing the item can give it back
      if (!this._back) this._back = (this._returning?.mode === this.mode && this._returning) || { pos: this.camera.position.clone(), target: t0.clone(), mode: this.mode };
      this._returning = null;
      const tok = this._focusTok = (this._focusTok || 0) + 1;
      const to = c.clone(); to.y = Math.min(c.y, 1.0);
      // the plan keeps a wider margin, so the figures around the item stay clear of the controls at the screen's edge
      const d0 = off.length(), d1 = Math.min(d0, Math.max(this.mode === 'plan' ? 12 : 7.5, b.getSize(new THREE.Vector3()).length() * (this._tall ? 4.4 : 2.6))), dir0 = off.clone().normalize();
      const flat = Math.hypot(dir0.x, dir0.z) || 1, el = Math.max(Math.asin(dir0.y), 0.96);      // at least 55° above the floor
      const dir1 = new THREE.Vector3(dir0.x / flat * Math.cos(el), Math.sin(el), dir0.z / flat * Math.cos(el));
      this.tween(800, t => { if (tok !== this._focusTok) return; const e = ease.io(t), dir = dir0.clone().lerp(dir1, e).normalize(); this.controls.target.lerpVectors(t0, to, e); this.camera.position.copy(this.controls.target).addScaledVector(dir, d0 + (d1 - d0) * e); }, () => { if (this.selectedId === id) this._buildDims(); });
    }
  }
  // the item is closed: the view goes back to where it was, unless the camera was moved by hand in the meantime
  unfocus() {
    const b = this._back; this._back = null; if (!b || b.mode !== this.mode || this.flying) return;
    this._returning = b;   // reopened on the way back, the item still returns to the same place
    const tok = this._focusTok = (this._focusTok || 0) + 1, p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    if (this.reduceMotion) { this.controls.target.copy(b.target); this.camera.position.copy(b.pos); return; }
    this.tween(700, t => { if (tok !== this._focusTok) return; const e = ease.io(t); this.controls.target.lerpVectors(t0, b.target, e); this.camera.position.lerpVectors(p0, b.pos, e); }, () => { if (this._returning === b) this._returning = null; });
  }
  _surfaceBox(id) {
    const b = new THREE.Box3(); let any = false;
    this.apt.root.traverse(o => { if (o.userData.pick?.id === id) { b.expandByObject(o); any = true; } });
    return any ? b : null;
  }

  // ── selection / hover ──────────────────────────────────────────────────────
  select(id) { this.selectedId = id; this._refreshOutline(); this._buildDims(); }
  _refreshOutline() {
    const objs = [];
    for (const id of new Set([this.selectedId, this.hoverId])) {
      if (!id) continue;
      const inst = this.instances.get(id);
      if (inst) objs.push(inst.group); else this.apt.root.traverse(o => { if (o.userData.pick?.id === id) objs.push(o); });
    }
    this.outline.selectedObjects = objs;
  }
  _pickAt(cx, cy) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const targets = [...this.apt.pick]; for (const i of this.instances.values()) targets.push(i.group);
    const hits = this.ray.intersectObjects(targets, true);
    for (const h of hits) {
      if (h.object.material?.transparent && h.object.material.opacity < 0.3) continue;
      let o = h.object; while (o && !o.userData.pick && o.userData.floor === undefined && !o.userData.blocker) o = o.parent;
      if (!o) continue;
      if (o.userData.pick) return { pick: o.userData.pick, point: h.point };
      if (o.userData.floor !== undefined) return { floor: o.userData.floor, point: h.point };
      return null;
    }
    return null;
  }

  _bind() {
    const c = this.canvas; let down = null;
    c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: this.walk.yaw, pitch: this.walk.pitch, moved: false }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.hypot(dx, dy) > 5) down.moved = true;
        if (this.mode === 'walk' && down.moved && !this.flying) {
          this._free();
          this.walk.yaw = down.yaw + dx * 0.0042; this.walk.pitch = Math.max(-1.1, Math.min(1.1, down.pitch + dy * 0.0036));
        }
        return;
      }
      if (this.flying) return;
      const hit = this._pickAt(e.clientX, e.clientY);
      const id = hit?.pick?.id || null;
      if (id !== this.hoverId) { this.hoverId = id; this._refreshOutline(); }
      this.emit('hover', id, e.clientX, e.clientY, hit);
    });
    c.addEventListener('pointerleave', () => { if (this.hoverId) { this.hoverId = null; this._refreshOutline(); this.emit('hover', null); } });
    c.addEventListener('pointerup', e => {
      const d = down; down = null; if (!d || d.moved || this.flying) return;
      const hit = this._pickAt(e.clientX, e.clientY);
      if (hit?.pick) { this.emit('pick', hit.pick.id, hit.pick.type); return; }
      if (hit?.floor !== undefined && this.mode === 'walk') { this.walk.target = new THREE.Vector3(hit.point.x, 0, hit.point.z); this._free(); return; }
      this.emit('pick', null);
    });
    c.addEventListener('wheel', e => {
      if (this.mode !== 'walk') return; e.preventDefault();
      const f = this._forward(); const p = this.camera.position; const s = -Math.sign(e.deltaY) * Math.min(0.5, Math.abs(e.deltaY) * 0.004);
      p.x += f.x * s; p.z += f.z * s; resolveCollision(p, this.apt.colliders); this.walk.target = null; this._free();
    }, { passive: false });
    const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
    // the keys drive the room only while nothing in front of it is open, and the arrows only when the room itself has the keyboard
    const free = () => !typing() && !document.querySelector('#intro, #modal:not([hidden])');
    addEventListener('keydown', e => {
      if (!free() || e.metaKey || e.ctrlKey) return;
      if (/^Arrow/.test(e.code) && document.activeElement !== c && this.mode !== 'walk') return;
      if (document.activeElement === c && /^(Arrow|Equal|Minus|NumpadAdd|NumpadSubtract)/.test(e.code)) { e.preventDefault(); if (!e.repeat && this.mode !== 'walk' && !this.flying && this.controls.enabled) this._orbitKeys(new Set([e.code]), 0.07); }
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    new ResizeObserver(() => this.resize()).observe(c.parentElement);
  }
  _free() { if (!this.walk.free) { this.walk.free = true; this.emit('walkto'); } }
  _forward() { return new THREE.Vector3(-Math.sin(this.walk.yaw), 0, -Math.cos(this.walk.yaw)); }

  resize() {
    const el = this.canvas.parentElement, w = el.clientWidth || 2, h = el.clientHeight || 2;
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h);
    const pr = this.renderer.getPixelRatio(); this.outline.setSize(w * pr, h * pr);
    this.camera.aspect = w / h;
    for (const m of this.dimMats || []) m.resolution.set(w, h);
    const tall = w / h < 0.8;
    if (this.controls && tall !== this._tall && this.mode === 'orbit' && !this.flying && !this._orbited) { this.camera.position.copy(this._homePos()); this.controls.update(); }
    this._tall = tall; this._homeDist = null;
    this._applyOffset(); this._layoutFloor();
  }
  // keep the model centred in the part of the screen that panels do not cover
  _homePos() {
    const el = this.canvas.parentElement, tall = (el.clientWidth || 2) / (el.clientHeight || 2) < 0.8;
    return this.orbitHome.target.clone().add(this.orbitHome.pos.clone().sub(this.orbitHome.target).multiplyScalar(tall ? 2.5 : 1));
  }
  setInsets(left, right, animate = true, bottom = 0) {
    const to = (right - left) / 2, from = this.viewOff ?? to, toY = bottom / 2, fromY = this.viewOffY ?? toY;
    if (!animate) { this.viewOff = to; this.viewOffY = toY; this._applyOffset(); return this._layoutFloor(); }
    this.tween(500, t => { const e = ease.io(t); this.viewOff = from + (to - from) * e; this.viewOffY = fromY + (toY - fromY) * e; this._applyOffset(); }, () => this._layoutFloor());
  }
  _applyOffset() {
    const el = this.canvas.parentElement, w = el.clientWidth || 2, h = el.clientHeight || 2, off = Math.round(this.viewOff ?? 196), offY = Math.round(this.viewOffY ?? 0);
    if (off || offY) this.camera.setViewOffset(w, h, off, offY, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  _emitRoom(p) { const r = roomAt(p.x, p.z); const id = r?.id || null; if (id !== this.roomId) { this.roomId = id; this.emit('room', r); } }

  _frame() {
    const dt = Math.min(0.05, this.clock.getDelta()), now = performance.now();
    this._runTweens(now);
    if (this.mode === 'walk' && !this.flying) {
      const cam = this.camera, k = this.keys, p = cam.position;
      if (k.has('KeyQ')) this.walk.yaw += dt * 1.6; if (k.has('KeyE')) this.walk.yaw -= dt * 1.6;
      const f = this._forward(), rgt = new THREE.Vector3(-f.z, 0, f.x);
      let mx = 0, mz = 0;
      if (k.has('KeyW') || k.has('ArrowUp')) mz += 1; if (k.has('KeyS') || k.has('ArrowDown')) mz -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) mx += 1; if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
      if (mx || mz) {
        this.walk.target = null; this._free(); const sp = (k.has('ShiftLeft') ? 3.4 : 1.9) * dt;
        p.x += (f.x * mz + rgt.x * mx) * sp; p.z += (f.z * mz + rgt.z * mx) * sp;
      } else if (this.walk.target) {
        const d = this.walk.target.clone().sub(p); d.y = 0; const dist = d.length();
        if (dist < 0.12) this.walk.target = null; else { const st = Math.min(dist, 2.6 * dt * (0.4 + Math.min(1, dist))); p.x += (d.x / dist) * st; p.z += (d.z / dist) * st; }
      }
      const before = p.clone(); resolveCollision(p, this.apt.colliders);
      if (this.walk.target && before.distanceTo(p) > 0.02) { this.walk.stuck = (this.walk.stuck || 0) + 1; if (this.walk.stuck > 40) { this.walk.target = null; this.walk.stuck = 0; } }
      p.y += (1.58 - p.y) * Math.min(1, dt * 4);
      cam.rotation.set(0, 0, 0); cam.rotation.order = 'YXZ'; cam.rotation.y = this.walk.yaw; cam.rotation.x = this.walk.pitch;
      this._emitRoom(p);
    } else if (!this.flying && this.controls.enabled) {
      if (this.keys.size && document.activeElement === this.canvas) this._orbitKeys(this.keys, dt);
      this.controls.update();
    }
    this.composer.render();
    const ft = now - (this._last || now); this._last = now;
    if (ft > 0 && ft < 180 && !document.hidden) {
      this._avg = (this._avg ?? 16) * 0.95 + ft * 0.05; this._n = (this._n || 0) + 1;
      if (this._n > 90 && this._avg > 30 && this.quality > 0) {
        this.quality--; this._n = 0; this._avg = 16;
        if (this.quality === 0 && this.ao) this.ao.enabled = false;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality === 1 ? 1.25 : 1)); this.resize();
      }
    }
    // the lettering belongs to the whole-building view: as the camera goes in on an item it fades, so no cut-off letters stay behind the walls
    if (this.word?.visible) {
      const near = this.mode === 'orbit' ? this.camera.position.distanceTo(this.orbitHome.target) / (this._homeDist || (this._homeDist = this._homePos().distanceTo(this.orbitHome.target))) : 1;
      const to = this.selectedId ? 0 : Math.max(0, Math.min(1, (near - 0.66) / 0.2)), m = this.word.material;   // and it leaves while an item's sheet is up
      if (Math.abs(to - m.opacity) > 0.004) m.opacity = this.reduceMotion ? to : m.opacity + (to - m.opacity) * 0.2;
    }
    this.emit('frame', this.camera);
  }

  // A clean still of the current view at a fixed size: no hover outline, no panel offset. Returns a JPEG blob.
  capture(w = 1600, h = 1200) {
    const sel = this.outline.selectedObjects; this.outline.selectedObjects = [];
    const dimsOn = this.dims?.visible; if (this.dims) this.dims.visible = false;
    const pr = this.renderer.getPixelRatio(), fov = this.camera.fov;
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.composer.setSize(w, h); this.outline.setSize(w, h);
    this.camera.clearViewOffset(); this.camera.aspect = w / h;
    if (h > w) this.camera.fov = Math.min(80, fov * 1.18);      // portrait stills need a little more height
    this.camera.updateProjectionMatrix();
    this.composer.render();
    return new Promise(res => this.canvas.toBlob(b => {
      this.outline.selectedObjects = sel; if (this.dims) this.dims.visible = dimsOn; this.camera.fov = fov; this.renderer.setPixelRatio(pr); this.resize(); res(b);
    }, 'image/jpeg', 0.93));
  }

  // keyboard view of the dollhouse and the plan: arrows turn and tilt, plus and minus move in and out
  _orbitKeys(k, dt) {
    const t = this.controls.target, off = this.camera.position.clone().sub(t), sp = new THREE.Spherical().setFromVector3(off);
    if (this.mode === 'orbit') {
      if (k.has('ArrowLeft')) sp.theta -= dt * 1.3; if (k.has('ArrowRight')) sp.theta += dt * 1.3;
      if (k.has('ArrowUp')) sp.phi -= dt * 0.9; if (k.has('ArrowDown')) sp.phi += dt * 0.9;
      sp.phi = Math.max(0.12, Math.min(this.controls.maxPolarAngle, sp.phi));
    }
    if (k.has('Equal') || k.has('NumpadAdd')) sp.radius *= 1 - dt * 1.1; if (k.has('Minus') || k.has('NumpadSubtract')) sp.radius *= 1 + dt * 1.1;
    sp.radius = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, sp.radius));
    this.camera.position.copy(t).add(off.setFromSpherical(sp));
  }

  // how bright the picture is behind a screen rectangle (relative luminance, 0–1), so type laid straight on the room can pick its colour
  luminance(rect) {
    const c = this.canvas, cr = c.getBoundingClientRect(), s = c.width / (cr.width || 1), gl = this.renderer.getContext();
    const x = Math.max(0, Math.round((rect.left - cr.left) * s)), y = Math.max(0, Math.round(c.height - (rect.bottom - cr.top) * s));
    const w = Math.min(c.width - x, Math.round(rect.width * s)), h = Math.min(c.height - y, Math.round(rect.height * s));
    if (w < 4 || h < 4) return null;
    const px = this._lumPx?.length === w * h * 4 ? this._lumPx : (this._lumPx = new Uint8Array(w * h * 4));
    this.renderer.setRenderTarget(null); gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const lin = v => Math.pow(v / 255, 2.2), step = Math.max(1, Math.floor(Math.sqrt((w * h) / 400)));
    // besides the mean: the share of the area where dark ink, and where warm white, would fall under 3:1
    let sum = 0, n = 0, ink = 0, light = 0;
    for (let j = 0; j < h; j += step) for (let i = 0; i < w; i += step) { const k = (j * w + i) * 4, L = 0.2126 * lin(px[k]) + 0.7152 * lin(px[k + 1]) + 0.0722 * lin(px[k + 2]); sum += L; n++; if (L < 0.136) ink++; else if (L > 0.277) light++; }
    return n ? { mean: sum / n, inkFails: ink / n, lightFails: light / n } : null;
  }

  // screen position of a world point (for floating labels)
  project(v) {
    const p = v.clone().project(this.camera), r = this.canvas.getBoundingClientRect();
    return { x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, behind: p.z > 1 };
  }
}

// ── product thumbnails: a tiny second renderer shooting each product on a studio sweep ──
export class ThumbStudio {
  constructor() {
    this.cache = new Map();
  }
  _init() {
    const c = document.createElement('canvas'); c.width = c.height = 220;
    this.r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.1;
    this.scene = new THREE.Scene();
    this.scene.environment = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.75;
    const k = new THREE.DirectionalLight('#fff4e4', 2.4); k.position.set(3, 5, 4); this.scene.add(k);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#c9b9a2', 0.7));
    this.cam = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
  }
  shoot(product, opts = {}) {
    if (this.cache.has(product.id)) return this.cache.get(product.id);
    if (!this.r) this._init();
    let url = '';
    try {
      const g = buildProduct(product, opts);
      g.traverse(o => { if (o.isMesh && o.material?.userData?.glow) o.material.emissiveIntensity = (o.material.userData.baseIntensity ?? 1) * 0.45; });
      this.scene.add(g);
      const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3());
      const rad = Math.max(0.12, s.length() / 2);
      const flat = s.y < 0.06;
      const dir = flat ? new THREE.Vector3(0.25, 1, 0.55) : new THREE.Vector3(0.62, 0.42, 0.86);
      this.cam.position.copy(c).add(dir.normalize().multiplyScalar(rad / Math.sin((28 * Math.PI) / 360) * 1.02));
      this.cam.lookAt(c); this.r.render(this.scene, this.cam);
      url = this.r.domElement.toDataURL('image/png');
      this.scene.remove(g);
    } catch (e) { console.warn('thumb failed', product.id, e); }
    this.cache.set(product.id, url); return url;
  }
}
