// Every 3D object on the page. Each builder returns:
//   { group, size: [w, h], update(s), act(name) }
// s = { t, dt, p, mx, my, vel, still }: time, step, scroll position of the stage
// (-1 below, 0 centred, 1 above), pointer, scroll speed, and reduced motion.
import * as THREE from 'three';
import { COUNT, SHAPES } from './shapes.js';
import { ACCENT, Q, lacquer, satin, steel, gunmetal, black, white, accent, glass, glassShadow } from './studio.js';
import { grab } from './far.js';

export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

const cache = {};
export let onBytes = () => {};
export const setOnBytes = (f) => { onBytes = f; };
const raw = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
// Models are plain JSON: 16-bit positions, short normals and indices, named parts. See each part's fields below.
export function build(list) {
  const root = new THREE.Group(), mats = {};
  for (const n of list) {
    const parts = n.g.map((q) => {
      const g = new THREE.BufferGeometry(), p = new Uint16Array(raw(q.p)), v = new Float32Array(p.length);
      for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) v[i + k] = q.o[k] + p[i + k] * q.s / 65535;
      g.setAttribute('position', new THREE.BufferAttribute(v, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new (q.f ? Int16Array : Int8Array)(raw(q.n)), 3, true));
      if (q.c) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(raw(q.c)), 3, true));
      g.setIndex(new THREE.BufferAttribute(new (q.w ? Uint32Array : Uint16Array)(raw(q.i)), 1));
      return new THREE.Mesh(g, mats[q.m] ||= new THREE.MeshBasicMaterial({ name: q.m }));
    });
    const o = parts.length === 1 ? parts[0] : new THREE.Group().add(...parts);
    o.name = n.name; if (n.t) o.position.fromArray(n.t); if (n.r) o.quaternion.fromArray(n.r); if (n.s) o.scale.fromArray(n.s);
    root.add(o);
  }
  return root;
}
function load(name) {
  return cache[name] ||= (async () => {
    const r = await grab(`models/${name}.json`); if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const text = await r.text(); onBytes(name, text.length); return build(JSON.parse(text));
  })();
}

// Swap the exported placeholder materials for ours, matched by name.
function dress(root, mats) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const m = mats[o.material.name];
    if (m) o.material = m;
  });
  return root;
}
const find = (root, name) => root.getObjectByName(name);
const isGlass = (o) => { o.castShadow = true; o.receiveShadow = false; o.customDepthMaterial = glassShadow(); return o; };

// ---------------------------------------------------------------- the lock
const PX = [-1.5, -.9, -.3, .3, .9, 1.5], CUT = [.02, -.22, .12, -.12, .2, -.04], REST = -.34;
const PROFILE = [[-2.02, -.1], [-1.78, .14]];
PX.forEach((x, i) => { const c = CUT[i]; PROFILE.push([x - .21, Math.min(c + .2, .36)], [x - .05, c], [x + .05, c], [x + .21, Math.min(c + .2, .36)]); });
PROFILE.push([2.3, .36], [20, .36]);
function keyHeight(x) {
  if (x < PROFILE[0][0]) return REST;
  for (let i = 1; i < PROFILE.length; i++) {
    const [x0, y0] = PROFILE[i - 1], [x1, y1] = PROFILE[i];
    if (x <= x1) return Math.max(REST, y0 + (y1 - y0) * (x - x0) / (x1 - x0));
  }
  return .36;
}
export async function lock() {
  const [a, b] = await Promise.all([load('lock'), load('shell')]), src = a.clone(true);
  const pins = PX.map(() => accent({ roughness: .22, emissive: ACCENT, emissiveIntensity: 0 })), chrome = steel({ roughness: .12 });
  const mats = { cutB: satin(0x1a1a1d), plug: steel({ roughness: .24 }), steel: chrome, driver: chrome, key: steel({ roughness: .16 }), bow: accent() };
  for (let i = 0; i < 6; i++) mats['pin' + i] = pins[i];
  dress(src, mats);
  const block = dress(b.clone(true), { glass: glass({ thickness: 1.7, dispersion: 6 }) }); block.traverse((o) => o.isMesh && isGlass(o));
  const group = new THREE.Group(), inner = new THREE.Group(), rotor = new THREE.Group();
  group.add(inner); inner.position.set(-1.2, -.68, 0); inner.add(block, rotor);
  const key = find(src, 'key'), plug = find(src, 'plug'), kps = PX.map((_, i) => find(src, 'kp' + i));
  rotor.add(plug, key, ...kps);
  const drivers = PX.map((x) => { const d = find(src, 'driver').clone(); d.position.x = x; inner.add(d); return d; });
  const springs = PX.map((x) => { const d = find(src, 'spring').clone(); d.position.x = x; inner.add(d); return d; });
  const y = PX.map(() => .5);
  const tool = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [.03, -.1, 0], [.16, -.2, 0], [.5, -.24, 0], [3, -.25, 0], [6.4, -.2, 0]].map((v) => new THREE.Vector3(...v))), 60, .045, 10), chrome);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(4.1, .07), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, toneMapped: false })); line.position.set(0, .7, 0); line.renderOrder = 9;
  tool.castShadow = true; tool.visible = line.visible = false; inner.add(tool, line);
  const red = new THREE.Color(0xd42e00), done = new THREE.Color(0xf1f1ee), wait = new THREE.Color(0x4a1a0e); let tx = 2;
  // slide: how far the key is out. turn: 0 locked, 1 open. burst: 0 assembled, 1 exploded view.
  const st = { slide: 5.4, turn: 0, burst: 1.25, slideTo: 5.4, turnTo: 0, burstTo: 1, spin: 0, age: 0, game: null };
  return {
    group, size: [7.1, 4.1], state: st, light: [2.3, 1.5],
    update(s) {
      st.age += s.dt;
      const q = s.still;
      st.burst = q ? st.burstTo : damp(st.burst, st.burstTo, 2.6, s.dt);
      st.slide = q ? st.slideTo : damp(st.slide, st.slideTo, 3.2, s.dt);
      const g = st.game, seated = (g ? g.i > 5 : st.slide < .03) && st.burst < .05;
      st.turn = q ? st.turnTo : damp(st.turn, seated ? st.turnTo : 0, 4.2, s.dt);
      const e = st.burst, part = (i) => smooth(clamp(e * 1.75 - i * .14));     // parts leave one after another
      key.position.set(st.slide + e * 1.1, 0, e * .5);
      key.rotation.x = q ? 0 : e * Math.sin(s.t * .7) * .3;
      plug.position.set(-e * .15, -e * .3, e * .55);
      block.position.set(0, 0, -e * 1.5); block.rotation.y = -e * .12;
      PX.forEach((x, i) => {
        const h = keyHeight(x - st.slide), top = .7 + (h - CUT[i]), k = part(5 - i), sway = q ? 0 : Math.sin(s.t * 1.2 + i * .9) * .05 * k;
        if (g) { const to = g.set[i] ? .7 : i === g.i ? g.y : .28; y[i] = i === g.i ? to : damp(y[i], to, 22, s.dt); }
        else y[i] = q ? top : damp(y[i], top, 26, s.dt);
        const ok = g && g.set[i], hot = g && i === g.i; pins[i].color.lerp(ok ? done : g && !hot ? wait : red, q ? 1 : 1 - Math.exp(-14 * s.dt)); pins[i].emissiveIntensity = damp(pins[i].emissiveIntensity, hot ? .75 : 0, 12, s.dt);
        kps[i].position.set(x * (1 + .12 * k), y[i] + k * .55 + sway, k * 1.15);
        const base = Math.max(st.turn > .02 ? .7 : y[i], .3);
        drivers[i].position.set(x * (1 + .16 * k), base + k * 1.15 + sway, k * .95); drivers[i].rotation.y = k * 2;
        springs[i].position.set(x * (1 + .2 * k), base + .5 + k * 1.55 + sway, k * .75);
        springs[i].scale.y = (2.3 - base - .5) * (1 - .22 * k);
      });
      key.visible = !g; tool.visible = !!g && g.i < 6; line.visible = !!g && st.turn < .1; line.material.opacity = .85;
      if (g && g.i < 6) { tx = damp(tx, PX[g.i], 14, s.dt); tool.position.set(tx, y[g.i] - .7 + CUT[g.i] - .03, 0); tool.rotation.z = (y[g.i] - .6) * -.12; }
      rotor.rotation.x = st.turn * 1.2;
      const out = clamp(st.slide / 5.4) * (st.roam || 0);                 // make room for a key that is still outside
      inner.scale.setScalar(1 - .2 * clamp(e) - .2 * out); inner.position.x = -1.2 - .6 * out;
      group.rotation.set(.16 + s.my * .1 - e * .08, .3 + s.mx * .22 + (s.yaw || 0) + st.spin, 0);
      if (!q) group.position.y += Math.sin(s.t * .9) * .05;
    },
  };
}

// ---------------------------------------------------------------- a single pin, for the project index
let pinGeo;
export function pin() {
  pinGeo ||= new THREE.LatheGeometry([[0, -1.3], [.05, -1.29], [.34, -.98], [.42, -.8], [.42, .55], [.36, .62], [.3, .66], [.3, .8], [.36, .84], [.42, .9], [.42, 1.18], [.38, 1.27], [.3, 1.3], [0, 1.3]].map((v) => new THREE.Vector2(...v)), 28);
  const group = new THREE.Group(), m = new THREE.Mesh(pinGeo, steel({ roughness: .2 })), cold = new THREE.Color(0xd9dadc), hot = new THREE.Color(0xd42e00);
  m.castShadow = m.receiveShadow = true; group.add(m);
  let up = 0;
  return {
    group, size: [1.1, 3.4], lift: false,
    update(s) {
      up = damp(up, this.lift ? 1 : 0, 9, s.dt);
      m.position.y = up * .6 + (s.still ? 0 : Math.sin(s.t * 1.4 + this.i * .8) * .09);
      m.material.color.lerpColors(cold, hot, up); m.material.metalness = 1 - .9 * up; m.rotation.y = up * 3;
      group.rotation.set(.18, .3 + s.mx * .3, .06 * Math.sin(this.i));
    },
  };
}

// ---------------------------------------------------------------- AstraGate
export async function gate() {
  const src = await load('gate'), group = new THREE.Group(), inner = new THREE.Group();
  const L = [0, 1, 2].map(() => lacquer(0xe9e9e6, { emissive: ACCENT, emissiveIntensity: 0 })), off = new THREE.Color(0xe9e9e6), on_ = new THREE.Color(ACCENT);
  dress(src, { arch: glass({ thickness: 1.1, dispersion: 4 }), base: white({ roughness: .5, clearcoat: .4 }), dark: satin(0x17171a), steel: steel(), lamp0: L[0], lamp1: L[1], lamp2: L[2] });
  inner.add(...[...src.children]); group.add(inner); inner.position.set(0, .3, 0); isGlass(find(inner, 'arch'));
  const bars = find(inner, 'bars');
  const pill = new THREE.Mesh(new THREE.CapsuleGeometry(.27, .42, 12, 32), accent()); pill.castShadow = true; pill.rotation.z = Math.PI / 2; inner.add(pill);
  const S = { kind: 'idle', at: 0, lift: 0 }; const Y = -.9;
  let done = null;
  const put = (x, y = Y, r = 0) => { pill.position.set(x, y, 0); pill.rotation.set(0, 0, Math.PI / 2 + r); };
  put(-1.95);
  return {
    group, size: [6.5, 5.0], light: [1.8, 2.1],
    // decide: 'allow' | 'block' | 'hold'
    send(decide, cb) { S.kind = 'roll'; S.next = decide; S.at = 0; done = cb; pill.scale.setScalar(1); put(-2.1); L.forEach((l) => { l.emissiveIntensity = 0; }); },
    answer(ok, cb) { S.kind = ok ? 'allow' : 'block'; S.at = 0; done = cb; },
    update(s) {
      const quick = s.still ? 9 : 1; S.at += s.dt * quick;
      const a = S.at;
      let lamp = -1, open = 0;
      if (S.kind === 'roll') {
        put(-2.1 + 1.15 * smooth(a / .8)); pill.rotation.x = a * 5;
        if (a > .95) { S.kind = S.next; S.at = 0; if (S.kind === 'hold') { done?.(); done = null; } }
      } else if (S.kind === 'allow') {
        lamp = 0; open = smooth(a / .45);
        if (a > .45) { put(-.95 + 2.95 * smooth((a - .45) / 1.1)); pill.rotation.x = a * 7; }
        if (a > 1.9) { open = 1 - smooth((a - 1.9) / .5); }
        if (a > .5 && done) { done(); done = null; }
        if (a > 2.6) { S.kind = 'idle'; S.at = 0; }
      } else if (S.kind === 'block') {
        lamp = 2; const k = clamp(a / .9);
        put(-.95 - 2.1 * k, Y + 1.5 * k * (1 - k) * 2 - 3 * Math.max(0, k - .75) ** 2 * 8, -k * 5);
        if (a > .2 && done) { done(); done = null; }
        if (a > .9) pill.scale.setScalar(Math.max(.001, 1 - (a - .9) * 5));
        if (a > 1.6) { S.kind = 'back'; S.at = 0; }
      } else if (S.kind === 'back' || S.kind === 'idle') {
        if (S.kind === 'back') { pill.scale.setScalar(smooth(a / .4)); put(-1.95); if (a > .4) S.kind = 'idle'; }
        else if (pill.position.x > 0) { const k = smooth(a / .35); pill.scale.setScalar(a < .35 ? 1 - k : smooth((a - .35) / .35)); if (a >= .35) put(-1.95); if (a > .7) S.at = 0; }
        else pill.scale.setScalar(1);
      } else if (S.kind === 'hold') lamp = 1;
      S.lift = damp(S.lift, open, 12, s.dt);
      bars.position.y = S.lift * 1.55;
      L.forEach((l, i) => { const on = i === lamp ? (i === 1 && !s.still ? .8 + .7 * Math.sin(s.t * 7) : 1.3) : 0; l.emissiveIntensity = damp(l.emissiveIntensity, on, 14, s.dt); l.color.lerpColors(off, on_, clamp(l.emissiveIntensity)); });
      group.rotation.set(.3 + s.my * .06, .82 + s.mx * .18 - s.p * .45 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- NeuroQueue
export async function brain() {
  const [src, tex] = await Promise.all([load('brain'), new THREE.TextureLoader().loadAsync('./models/brain-slices.jpg')]);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  dress(src, {
    cortex: lacquer(0xffffff, { vertexColors: true, roughness: .38, clearcoat: .7, clearcoatRoughness: .2, envMapIntensity: .9 }),
    cut: satin(0xffffff, { map: tex, roughness: .5 }),
  });
  const group = new THREE.Group(), inner = new THREE.Group(); group.add(inner);
  const slices = [...src.children].map((o) => {
    const k = +o.name.slice(1), z = o.position.z;
    // Each slice reads its own tile of the painted cross-sections.
    o.traverse((m) => {
      if (!m.isMesh) return;
      const p = m.geometry.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[i * 2] = ((k % 4) + (p.getX(i) + 1.25) / 2.5) / 4;
        uv[i * 2 + 1] = 1 - (Math.floor(k / 4) + (1.35 - p.getY(i)) / 2.8) / 4;
      }
      m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    });
    inner.add(o); return { o, k, z };
  });
  let fan = 1, out = 0;
  return {
    group, size: [3.6, 3.1], open: false,
    update(s) {
      const want = this.open ? 1.95 : 1 + .05 * clamp(1 - Math.abs(s.p) * 2.2);
      fan = s.still ? want : damp(fan, want, 4.5, s.dt);
      out = s.still ? +this.open : damp(out, this.open ? 1 : 0, 4, s.dt);
      slices.forEach(({ o, k, z }) => {
        o.position.z = z * fan;
        const hot = k === 6 || k === 7;
        o.position.y = damp(o.position.y, hot ? out * (k === 6 ? 1.05 : 1.05) : (s.still || !this.open ? 0 : Math.sin(s.t * 1.6 + k * .5) * .03), 5, s.dt);
      });
      inner.scale.setScalar(1 - .32 * out); inner.position.y = -.25 * out;
      group.rotation.set(.26 + s.my * .08, -.95 + s.mx * .3 - s.p * .8 + out * .1 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- RedLine
export async function phone() {
  const src = await load('phone'), group = new THREE.Group(), inner = new THREE.Group();
  dress(src, { red: accent({ roughness: .26 }), dark: satin(0x111113), white: white(), clear: steel({ roughness: .22 }), steel: steel() });
  inner.add(...[...src.children]); inner.position.set(.12, -.98, 0); group.add(inner);
  const hs = find(inner, 'handset'), dial = find(inner, 'dial'), y0 = hs.position.y, q0 = dial.quaternion.clone(), axis = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion();
  let ring = 0;
  return {
    group, size: [3.9, 2.9],
    ring() { ring = 2.4; },
    update(s) {
      ring = Math.max(0, ring - s.dt);
      const on = ring > 0 && !s.still && (ring % 1.2) > .35 ? 1 : 0;
      hs.position.y = y0 + on * (.05 + .035 * Math.sin(s.t * 95));
      hs.rotation.z = on * .035 * Math.sin(s.t * 88);
      inner.rotation.z = on * .012 * Math.sin(s.t * 80);
      const turn = s.still ? 0 : Math.max(0, Math.sin(s.t * .8)) ** 2 * 2.4 * (ring > 0 ? 0 : 1);
      dial.quaternion.copy(q0).multiply(q.setFromAxisAngle(axis, -turn));
      group.rotation.set(.24 + s.my * .08, .42 + s.mx * .25 - s.p * .7 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- hardened assistant
export async function envelope() {
  const src = await load('envelope'), group = new THREE.Group(), inner = new THREE.Group();
  dress(src, { paper: satin(0xfafaf8, { roughness: .8 }), paper2: satin(0xe6e6e3, { roughness: .8 }), sheet: satin(0xffffff, { roughness: .85 }), ink: satin(0x1b1b1e), bad: satin(ACCENT), wax: accent({ roughness: .26 }) });
  inner.add(...[...src.children]); group.add(inner);
  const flap = find(inner, 'flap'), letter = find(inner, 'letter'), seal = find(inner, 'seal'), sz = seal.position.z;
  let a = 0, b = 0, hit = 0;
  return {
    group, size: [3.7, 3.6], sealed: false,
    update(s) {
      a = s.still ? +this.sealed : damp(a, this.sealed ? 1 : 0, 4.5, s.dt);
      const down = smooth(a / .45), shut = smooth((a - .4) / .35), wantSeal = a > .93 ? 1 : 0;
      const was = b; b = s.still ? wantSeal : damp(b, wantSeal, wantSeal ? 9 : 14, s.dt);
      if (was < .9 && b >= .9 && wantSeal) hit = 1;
      hit = damp(hit, 0, 7, s.dt);
      letter.position.y = (1 - down) * 1.12;
      flap.rotation.x = -(1 - shut) * 3.35;
      flap.position.z = .05 - .2 * smooth((1 - shut) * 1.6);
      seal.position.z = sz + (1 - b) * 2.2; seal.position.y = -.05 - (1 - b) * 1.15; seal.position.x = (1 - b) * 1.35;
      seal.rotation.set(-(1 - b) * .5, (1 - b) * .7 + (s.still ? 0 : (1 - b) * .25 * Math.sin(s.t)), (1 - b) * .4);
      inner.scale.setScalar(1 - hit * .05); inner.position.y = -.45 + .3 * shut;
      group.rotation.set(.1 + s.my * .1, -.42 + s.mx * .28 + s.p * .7 + (s.yaw || 0), -.07);
    },
  };
}

// ---------------------------------------------------------------- Pocketful
export async function coin() {
  const [src, disc] = await Promise.all([load('coin'), load('glasscoin')]), group = new THREE.Group(), c = new THREE.Group(), h = new THREE.Group();
  dress(src, { steel: steel({ roughness: .14 }), grip: satin(0x131315, { roughness: .5 }) });
  dress(disc, { glass: glass({ thickness: .7, dispersion: 6 }), inlay: accent() }); isGlass(find(disc, 'disc'));
  const ham = find(src, 'hammer');
  c.add(...[...disc.children]); h.add(ham); group.add(c, h);
  c.position.set(-.75, -.45, 0); h.position.set(1.62, -1.35, .2);
  let sw = 9, wob = 0, landed = false;
  return {
    group, size: [5.2, 4.1], light: [1.7, 1.7],
    hit() { sw = 0; landed = false; },
    update(s) {
      sw += s.dt * (s.still ? 9 : 1);
      // rest, draw back, strike, recover
      const rest = -.12; let r = rest;
      if (sw < .38) r = rest - .75 * smooth(sw / .38);
      else if (sw < .5) r = rest - .75 + 1.42 * ((sw - .38) / .12) ** 2;
      else if (sw < 1.3) r = rest + .67 * (1 - smooth((sw - .5) / .8));
      if (sw > .5 && !landed) { landed = true; wob = 1; }
      ham.rotation.z = r + (s.still ? 0 : Math.sin(s.t * 1.1) * .03);
      wob = damp(wob, 0, 1.7, s.dt);
      const w = s.still ? 0 : wob;
      c.rotation.set(Math.sin(s.t * 21) * .13 * w, .12 + Math.sin(s.t * 26) * .32 * w + s.p * 2.4, -.1 * w);
      c.position.x = -.75 - .14 * w;
      group.rotation.set(.16 + s.my * .08, .3 + s.mx * .28 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- GHOST
export async function ghost() {
  const src = await load('ghost'), group = new THREE.Group(), inner = new THREE.Group();
  dress(src, { ghost: glass({ thickness: 1.0, roughness: .03, dispersion: 2.5, attenuationColor: new THREE.Color(0xeaf0f2) }), eye: white({ roughness: .1, emissive: 0xffffff, emissiveIntensity: .35 }), cheek: accent() });
  inner.add(...[...src.children]); group.add(inner); isGlass(find(inner, 'body'));
  const eyes = [find(inner, 'eyeL'), find(inner, 'eyeR')], mouth = find(inner, 'mouth');
  let boo = 0, look = 0, tilt = 0;
  return {
    group, size: [3.1, 2.9], light: [1.4, 1.5],
    boo() { boo = 1; },
    update(s) {
      boo = Math.max(0, boo - s.dt * .75);
      const b = s.still ? 0 : boo > 0 ? Math.sin(Math.min(1, (1 - boo) * 5) * Math.PI / 2) * smooth(boo * 2.2) : 0;
      const blink = !s.still && (s.t % 3.7) < .13 ? .12 : 1;
      eyes.forEach((e) => { e.scale.set(1 + .28 * b, 1 + .28 * b, (1 + .28 * b)); e.scale.y *= blink; });
      mouth.scale.setScalar(1 + 1.9 * b);
      look = damp(look, s.mx * .7, 5, s.dt); tilt = damp(tilt, clamp(s.vel * .25, -.35, .35), 5, s.dt);
      inner.position.y = s.still ? 0 : Math.sin(s.t * 1.5) * .09 + b * .22; inner.scale.setScalar(1 + b * .16);
      inner.rotation.z = tilt + (s.still ? 0 : Math.sin(s.t * 1.1) * .05);
      group.rotation.set(.06 + s.my * .22, -.28 + look - s.p * .7 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- VIRUS: a studio microphone with a virus for a head
export async function virus() {
  const group = new THREE.Group(), inner = new THREE.Group(); group.add(inner);
  const V = (a) => a.map((v) => new THREE.Vector2(...v));
  const add = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; inner.add(o); return o; };
  add(new THREE.LatheGeometry(V([[0, -2.5], [.3, -2.5], [.36, -2.44], [.52, -.75], [.6, -.6], [.6, -.42], [.5, -.34], [0, -.34]]), 64), black({ roughness: .42, clearcoatRoughness: .2 }));
  add(new THREE.TorusGeometry(.58, .055, 16, 72).rotateX(Math.PI / 2), steel(), -.51);
  add(new THREE.CapsuleGeometry(.075, .2, 8, 20).translate(0, 0, .47), steel(), -1.25);
  const head = new THREE.Group(); head.position.y = .5; inner.add(head);
  const skin = accent();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.92, 64, 48), skin); ball.castShadow = ball.receiveShadow = true; head.add(ball);
  const N = 46, stalk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .1, 1, 14).translate(0, .5, 0), skin, N), tip = new THREE.InstancedMesh(new THREE.SphereGeometry(.15, 24, 18), steel({ roughness: .1 }), N);
  [stalk, tip].forEach((m) => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; head.add(m); });
  const dirs = [], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) { const y = 1 - 1.86 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; dirs.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), len = dirs.map(() => .25);
  let talk = 0;
  return {
    group, size: [3.6, 4.6],
    talk() { talk = 3.2; },
    update(s) {
      talk = Math.max(0, talk - s.dt);
      const loud = s.still ? 0 : talk > 0 ? 1 : .22;
      dirs.forEach((d, i) => {
        const wave = Math.abs(Math.sin(s.t * 7 + d.y * 5) * Math.sin(s.t * 3.1 + i * .7)) * loud;
        len[i] = damp(len[i], .27 + .42 * wave, 16, s.dt);
        qt.setFromUnitVectors(up, d);
        m4.compose(v.copy(d).multiplyScalar(.86), qt, sc.set(1, len[i], 1)); stalk.setMatrixAt(i, m4);
        const k = 1 + .25 * wave; m4.compose(v.copy(d).multiplyScalar(.86 + len[i]), qt, sc.set(k, k * .8, k)); tip.setMatrixAt(i, m4);
      });
      stalk.instanceMatrix.needsUpdate = tip.instanceMatrix.needsUpdate = true;
      head.rotation.y = s.still ? 0 : s.t * .18; inner.position.y = .55;
      group.rotation.set(.12 + s.my * .1, s.mx * .3 + (s.yaw || 0), -.32 - s.p * .35);
    },
  };
}

// ---------------------------------------------------------------- CyberLock: a padlock on a phishing hook
export async function padlock() {
  const [src, cast] = await Promise.all([load('padlock'), load('padglass')]), group = new THREE.Group(), sway = new THREE.Group(), body = new THREE.Group(), all = new THREE.Group();
  dress(src, { steel: steel({ roughness: .14 }), dark: satin(0x0c0c0e), line: satin(ACCENT) }); dress(cast, { glass: glass({ thickness: 1.2, dispersion: 5 }) });
  const sh = find(src, 'shackle'), hook = find(src, 'hook'), slab = cast.children[0]; isGlass(slab);
  dress(hook, { steel: accent({ metalness: .6 }) });
  find(src, 'ring').position.z += .09; find(src, 'hole').position.z += .09;
  const rest = [...src.children].filter((o) => o !== sh && o !== hook && o.name !== 'body' && o.name !== 'face'); rest.push(slab);
  body.add(...rest); all.add(body, sh); sway.add(all, hook); group.add(sway);
  sway.position.y = 2.1; all.position.y = hook.position.y = -2.1;
  const px = -.68; rest.forEach((o) => { o.position.x -= px; }); body.position.x = px;
  let ang = 0, w = 0, open = 0, tug = 0;
  return {
    group, size: [3.0, 4.3], open: false, light: [1.3, 1.6],
    tug() { tug = 1; w += 3.2; },
    update(s) {
      open = s.still ? +this.open : damp(open, this.open ? 1 : 0, 9, s.dt);
      body.position.y = -.42 * smooth(open * 1.6); body.rotation.y = .95 * smooth((open - .45) / .55);
      tug = damp(tug, 0, 3, s.dt);
      // pendulum, pushed by scrolling
      if (!s.still) { const dt = Math.min(s.dt, .033); w += (-14 * Math.sin(ang) - 1.3 * w + s.vel * 1.5 + s.mx * .5) * dt; ang = clamp(ang + w * dt, -.6, .6); } else ang = 0;
      sway.rotation.z = ang; group.children[0].position.y = 2.1 + tug * .5;
      group.rotation.set(.1 + s.my * .06, -.4 + s.mx * .2 + s.p * .5 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- bugs caught in amber
export async function beetle(kind, n) {
  const [src, resin] = await Promise.all([load('beetles'), load('amber')]), o = find(src, kind).clone(true); o.position.set(0, 0, 0);
  dress(o, { shell: gunmetal({ roughness: .2 }), thorax: gunmetal({ roughness: .3 }), legs: satin(0x0d0d0f) });
  const group = new THREE.Group(), bug = new THREE.Group(), stone = find(resin, 'amber' + n).clone(true); stone.position.set(0, 0, 0);
  dress(stone, { amber: glass({ thickness: 1.5, ior: 1.54, dispersion: 0, attenuationColor: new THREE.Color(0xff8433), attenuationDistance: 2.3, envMapIntensity: 1 }) }); stone.traverse((q) => q.isMesh && isGlass(q));
  bug.add(o); o.position.y = .3; o.scale.setScalar(.74); bug.position.z = -.05; group.add(bug, stone);
  const air = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), white(), 9), M = new THREE.Matrix4();
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + n, d = .55 + .35 * ((i * 37 % 10) / 10); M.makeScale(1, 1, 1).multiplyScalar(.014 + .016 * ((i * 13 % 7) / 7)); M.elements[15] = 1; M.setPosition(Math.cos(a) * d, Math.sin(a) * d * 1.3, -.1 + .3 * ((i * 7 % 5) / 5)); air.setMatrixAt(i, M); }
  group.add(air);
  let live = 0; const seed = kind.length;
  return {
    group, size: [2.8, 3.7], hover: false, caustic: [1.5, 1.9],
    update(s) {
      live = damp(live, this.hover ? 1 : 0, 6, s.dt);
      bug.rotation.z = s.still ? 0 : Math.sin(s.t * 13 + seed) * .03 * live;
      group.rotation.set(s.my * .22 + s.p * .5, -.24 + n * .2 + s.mx * .4 + (s.yaw || 0) + (s.still ? 0 : Math.sin(s.t * .6 + seed) * .07), n === 1 ? .06 : -.08);
      if (!s.still) group.position.y += Math.sin(s.t * .8 + n * 2) * .05;
    },
  };
}

// ---------------------------------------------------------------- combination dial: 36 marks, one per month from January 2024
export async function dial() {
  const src = await load('dial'), group = new THREE.Group();
  dress(src, { housing: steel({ roughness: .14 }), enamel: black({ roughness: .5, clearcoatRoughness: .25 }), mark: satin(0xffffff, { emissive: 0xffffff, emissiveIntensity: .25 }), knob: steel({ roughness: .26 }), pointer: accent() });
  group.add(...[...src.children]);
  const ring = find(group, 'ring'); let a = 0;
  return {
    group, size: [4.9, 4.9], month: 0,
    update(s) {
      const want = this.month * Math.PI / 18;
      a = s.still ? want : damp(a, want, 3.2, s.dt);
      ring.rotation.z = a;
      group.rotation.set(.1 + s.my * .14, -.36 + s.mx * .3 + (s.yaw || 0), 0);
    },
  };
}

// ---------------------------------------------------------------- the ring of keys
export async function keyring(defs) {
  const src = await load('keys'), group = new THREE.Group(), wheel = new THREE.Group(); group.add(wheel);
  const R = 2.25, n = defs.length, blade = steel({ roughness: .22 }), hot = new THREE.Color(0xd42e00);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(R, .075, 20, 160).rotateX(Math.PI / 2), steel()); hoop.castShadow = hoop.receiveShadow = true; wheel.add(hoop);
  const keys = defs.map((d, i) => {
    const k = find(src, 'key_' + d.shape).clone(true); k.position.set(0, 0, 0);
    const bow = d.dark ? black() : white(); dress(k, { blade, bow });
    const arm = new THREE.Group(), hang = new THREE.Group(); hang.add(k); hang.position.set(0, .02, R); arm.add(hang); arm.rotation.y = i / n * Math.PI * 2; k.scale.setScalar(.92); wheel.add(arm);
    return { hang, arm, bow, cold: bow.color.clone(), up: 0 };
  });
  let a = 0;
  return {
    group, size: [6.0, 5.1], pick: 0, free: 0,
    update(s) {
      const step = Math.PI * 2 / n, want = -this.pick * step;
      const near = want + Math.round((a - want) / (Math.PI * 2)) * Math.PI * 2;
      a = s.still ? near : damp(a, near, 4.5, s.dt);
      wheel.rotation.y = a;
      keys.forEach((k, i) => {
        k.up = s.still ? +(i === this.pick) : damp(k.up, i === this.pick ? 1 : 0, 7, s.dt);
        k.bow.color.lerpColors(k.cold, hot, clamp(k.up)); k.hang.scale.setScalar(1 + .38 * k.up); k.hang.position.z = R + .45 * k.up;
        k.hang.rotation.x = s.still ? 0 : Math.sin(s.t * 1.3 + i) * .05 + clamp(s.vel, -1, 1) * .12;
        k.hang.rotation.y = s.still ? 0 : Math.sin(s.t * .9 + i * 1.7) * .16 * (1 - k.up) + k.up * Math.sin(s.t * .7) * .25;
      });
      wheel.position.y = 1.62;
      group.rotation.set(.3 + s.my * .08, s.mx * .12, 0);
    },
  };
}

// ---------------------------------------------------------------- a tray of loose pins that ripples
export async function tray(cols, rows) {
  pin();
  const n = cols * rows, group = new THREE.Group(), m = new THREE.InstancedMesh(pinGeo, steel({ roughness: .22, color: 0xffffff }), n);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  const cold = new THREE.Color(0xd9dadc), hot = new THREE.Color(0xd42e00), c0 = new THREE.Color();
  for (let i = 0; i < n; i++) m.setColorAt(i, cold);
  const M = new THREE.Matrix4(), lift = new Float32Array(n);
  return {
    group, size: [cols * 1.06, 5.2],
    update(s) {
      const cx = s.mx * cols * .53, on = s.near ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = Math.floor(i / cols), x = (c - (cols - 1) / 2) * 1.06 + (r % 2 ? .27 : -.27), z = (r - (rows - 1) / 2) * 1.15;
        const d = Math.abs(x - cx), wave = s.still ? 0 : .28 * Math.sin(s.t * 1.3 - c * .55 + r * .6);
        const near = on * Math.exp(-d * d * .35 - Math.abs(r - 2) * .25);
        lift[i] = damp(lift[i], wave + 1.2 * near, 8, s.dt); m.setColorAt(i, c0.lerpColors(cold, hot, clamp((lift[i] - .32) * 1.8)));
        M.makeTranslation(x, lift[i], z); m.setMatrixAt(i, M);
      }
      m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      group.rotation.set(.55 + s.my * .05, 0, 0);
    },
  };
}

// ---------------------------------------------------------------- solid letters for the big titles
export async function glyphs() {
  const src = await load('letters'), map = {};
  src.children.forEach((o) => { map[String.fromCharCode(+o.name.slice(1))] = o.isMesh ? o.geometry : o.children[0].geometry; });
  return map;
}

// ---------------------------------------------------------------- dust
const dustVertex = (body, vars) => `${vars} varying float vA; attribute float seed; uniform float uTime, uPx, uTone;\nvoid main(){ vec3 p; float a = 1., size = 1.; ${body}\n vec4 mv = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * mv; gl_PointSize = max( 1.2, uPx * size * 24. / -mv.z ); vA = a; }`;
const dustFragment = `varying float vA; uniform vec3 uCold, uHot; uniform float uTone, uHeat; void main(){ float d = length( gl_PointCoord - .5 ) * 2.; float a = smoothstep( 1., .1, d ) * vA; gl_FragColor = vec4( mix( uCold, uHot, uHeat ), a ); \n#include <colorspace_fragment>\n }`;
const seeds = (n) => { const s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = (Math.sin(i * 127.1) * 43758.5453) % 1; return s.map(Math.abs); };
function points(n, body, vars, uniforms, blending) {
  const g = new THREE.BufferGeometry(), uni = { uTime: { value: 0 }, uPx: { value: 3 }, uTone: { value: 0 }, uHeat: { value: 0 }, uCold: { value: new THREE.Color(0x55554f) }, uHot: { value: new THREE.Color(ACCENT) }, ...uniforms };
  g.setAttribute('seed', new THREE.BufferAttribute(seeds(n), 1)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: dustVertex(body, vars), fragmentShader: dustFragment, transparent: true, depthWrite: false, toneMapped: false, blending })); m.frustumCulled = false; m.userData.u = uni;
  return m;
}
// Loose dust hanging in the hall; deeper grains move less when you scroll.
export function haze(n) {
  return points(n, `
    float s1 = fract( seed * 91.7 ), s2 = fract( seed * 57.3 ), s3 = fract( seed * 23.9 );
    float z = mix( -3., 7., s3 ), par = 1. + ( z + 3. ) * .1;
    p = vec3( ( s1 - .5 ) * 24., mod( s2 * 15. + uScroll * par + uTime * ( .05 + .1 * s1 ), 15. ) - 7.5, z );
    p.x += sin( uTime * .3 + seed * 60. ) * .4; p.y += uStir * sin( seed * 40. + uTime * 3. ) * .25;
    size = mix( .7, 2., s1 * s1 ); a = mix( .3, .6, uTone ) * mix( .3, 1., s2 );`, 'uniform float uScroll, uStir;', { uScroll: { value: 0 }, uStir: { value: 0 } }, THREE.NormalBlending);
}
// Dust drawn into a double spiral around the lock.
export function vortex(n) {
  return points(n, `
    float arm = step( .5, fract( seed * 7.31 ) ), k = fract( seed * 131.3 ), j = fract( seed * 311.7 ), w = fract( seed * 73.1 );
    float th = k * 13. + arm * 3.14159 + uTime * .35 + uTwist, y = ( k - .5 ) * 6.6;
    float r = mix( 8., 3.1 + .9 * sin( k * 3.14159 ), uIn ) + ( j - .5 ) * mix( .5, 1.7, j * j ) + .2 * sin( uTime + seed * 50. );
    p = vec3( cos( th ) * r * 1.35, y + ( w - .5 ) * .5, sin( th ) * r * .75 );
    size = mix( .7, 2.3, j * j ); a = uIn * mix( .25, .95, w ) * smoothstep( 0., .12, k ) * smoothstep( 1., .88, k );`, 'uniform float uIn, uTwist;', { uIn: { value: 0 }, uTwist: { value: 0 } }, THREE.NormalBlending);
}

// ---------------------------------------------------------------- eight projects on a spiral, with a dust hologram at its heart
export async function spiral() {
  pin();
  const raw = Uint8Array.from(atob(SHAPES), (c) => c.charCodeAt(0)), clouds = new Int8Array(raw.buffer);
  const n = Math.round(COUNT * (innerWidth < 860 ? .55 : Q.tier ? 1 : .75)), group = new THREE.Group(), screw = new THREE.Group(), core = new THREE.Group(); group.add(screw, core);
  const shape = (i) => { const a = new Float32Array(n * 3), o = i * COUNT * 3; for (let k = 0; k < n * 3; k++) a[k] = clouds[o + k] / 127; return a; }, sets = Array.from({ length: 8 }, (_, i) => new THREE.BufferAttribute(shape(i), 3));
  const holo = points(n, `
    float d = fract( seed * 17.3 ), m = smoothstep( 0., 1., clamp( uMix * 1.7 - d * .7, 0., 1. ) ), fly = sin( m * 3.14159 );
    p = mix( from, to, m ) * 1.9;
    float th = fly * ( 2.6 + d * 2.2 ) + uTime * .22, c = cos( th ), s = sin( th ), out_ = 1. + fly * ( .35 + d * .95 );
    p.xz = mat2( c, -s, s, c ) * p.xz * out_; p.y += fly * ( d - .5 ) * 2.4;
    p += .025 * sin( uTime * 2. + seed * vec3( 90., 140., 60. ) );
    float scan = .72 + .28 * sin( p.y * 34. - uTime * 5. ), band = smoothstep( .16, 0., abs( fract( p.y * .22 - uTime * .16 ) - .5 ) );
    size = mix( .8, 1.5, d ) * ( 1. + band * .8 ); a = ( scan * .95 + band * .9 ) * uOn * ( 1. - .35 * fly ) * ( .93 + .07 * sin( uTime * 41. ) );`,
    'attribute vec3 from, to; uniform float uMix, uOn;', { uMix: { value: 0 }, uOn: { value: 1 }, uHeat: { value: .86 }, uCold: { value: new THREE.Color(0xffffff) } }, THREE.AdditiveBlending);
  holo.geometry.setAttribute('from', sets[0]); holo.geometry.setAttribute('to', sets[1]); core.add(holo); core.position.y = .35;
  // the projector it comes out of
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.95, .5, 3.6, 72, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(ACCENT) }, t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 c; uniform float t; void main(){ float r = .6 + .4*sin(v.x*90. + t*.7)*sin(v.x*37. - t); gl_FragColor = vec4(c, .2 * pow(1.-v.y, 1.7) * r); \n#include <colorspace_fragment>\n }' }));
  beam.position.y = -1.45; group.add(beam);
  const V = (a) => a.map((v) => new THREE.Vector2(...v)), base = new THREE.Mesh(new THREE.LatheGeometry(V([[0, -.3], [1.05, -.3], [1.12, -.24], [1.12, -.1], [1.02, 0], [.72, .02], [.7, -.06], [0, -.06]]), 72), steel({ roughness: .24 })), lens = new THREE.Mesh(new THREE.CylinderGeometry(.68, .68, .05, 48), lacquer(ACCENT, { emissive: ACCENT, emissiveIntensity: 1.6 }));
  base.position.y = -3.2; lens.position.y = -3.26; base.castShadow = base.receiveShadow = true; group.add(base, lens);
  // the spiral rail and its eight pins
  const R = 3.05, turn = Math.PI / 2.6, rise = .92, at = (f) => new THREE.Vector3(Math.sin(f * turn) * R, -f * rise, Math.cos(f * turn) * R);
  class Helix extends THREE.Curve { getPoint(t) { return at(-2.2 + t * 11.4); } }
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 260, .035, 7), steel()); rail.castShadow = true; screw.add(rail);
  const cold = new THREE.Color(0xd9dadc), hot = new THREE.Color(0xd42e00);
  const pins = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(pinGeo, steel({ roughness: .16 })), g = new THREE.Group(); m.castShadow = true; m.scale.setScalar(.34); g.add(m); g.position.copy(at(i)); screw.add(g); return { m, g }; });
  let f = 0;
  return {
    group, size: [7.4, 7.6], at: 0,
    update(s) {
      f = s.still ? Math.round(this.at) : damp(f, this.at, 6, s.dt);
      const i = Math.min(6, Math.floor(f)), k = f - i, u = holo.userData.u;
      if (this.i !== i) { this.i = i; holo.geometry.setAttribute('from', sets[i]); holo.geometry.setAttribute('to', sets[i + 1]); }
      u.uMix.value = s.still ? Math.round(k) : clamp((k - .18) / .64); u.uTime.value = s.still ? 0 : s.t; u.uPx.value = s.px * 2.1; beam.material.uniforms.t.value = s.t;
      // show only the part of the spiral that fits the frame
      const reach = innerWidth < 860 ? 3.4 : 5.2, seg = (q) => clamp((q + 2.2) / 11.4) * 260, a0 = Math.floor(seg(f - reach)), a1 = Math.ceil(seg(f + reach)); rail.geometry.setDrawRange(a0 * 42, (a1 - a0) * 42);
      screw.rotation.y = -f * turn + .95; screw.position.y = f * rise - .35;
      pins.forEach((q, j) => { const near = clamp(1 - Math.abs(f - j) * 1.6); q.m.material.color.lerpColors(cold, hot, near); q.m.material.metalness = 1 - .9 * near; q.m.material.roughness = .16 + .2 * near; q.m.scale.setScalar((.34 + .2 * near) * smooth((reach - Math.abs(f - j)) * 2 + .4)); q.m.rotation.set(.1, s.t * .5 + j, near * (s.still ? 0 : Math.sin(s.t * 2) * .08)); });
      core.rotation.y = s.mx * .5 + (s.yaw || 0); core.rotation.x = s.my * .12;
      group.rotation.set(.12 + s.my * .05, s.mx * .1, 0);
    },
  };
}
