// The performer and the camera. One robot, one take: every scene of the page is a pose and a camera position, and scrolling moves from one to the next without a cut.
// Lengths are centimetres. The robot's head is at the middle of the world, y is up, and z points at you.
import * as THREE from 'three';
import { robot, alive } from './robot.js';
import { Q } from './studio.js';
import { grain } from './surface.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, soft = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a, b, k) => a + (b - a) * k;
const hill = (u, a, b, c, d) => smooth((u - a) / (b - a)) * (1 - smooth((u - c) / (d - c)));
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const spring = (k, c) => ({ x: 0, v: 0, k, c, set(x) { this.x = x; this.v = 0; }, go(to, dt, m = 1) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((to - this.x) * this.k * m * m - this.v * this.c * m) * h; this.x += this.v * h; } return this.x; } });

// ------------------------------------------------------------------ what a scene is made of
// f: the point the camera looks at. az, el, roll: from where. cm: how much of the world fits into the box. box: where on the screen, as fractions (middle x, middle y, height).
// hands: x counts outwards from the middle on both sides. w wrist, fd fingers point, pd palm faces, c curl of thumb and fingers.
const REST = { w: [21, -58, 4], fd: [0, -1, .15], pd: [-1, 0, .1], c: [.25, .2, .24, .28, .34], sp: .3, out: [.6, -.4, -1] };
export const BASE = { f: [0, -3, 0], az: 0, el: 0, roll: 0, cm: 60, box: [.5, .5, 1], at: [0, 0, 0], lean: .04, turn: 0, tip: 0, head: [0, 0, 0], gaze: .7, eyes: 1, jaw: 0, split: 0, brow: .15, lift: 0, up: .62, down: .72, open: .5, fire: 1, voice: 0, ray: .012, L: REST, R: REST, bars: 0, burst: 0, dial: 0, count: 0, key: 1.5, glow: 2.4, rim: 3, env: 1.3, spin: 0, film: 63, dim: 1, parts: 1, back: .5, fov: 27 };
export function shot(o, from = BASE) { const r = { ...from, ...o }; for (const k of ['L', 'R']) r[k] = { ...REST, ...(from[k] === REST ? {} : from[k]), ...(o.both || {}), ...(o[k] || {}) }; delete r.both; delete r.p; delete r.via; return r; }
function blend(a, b, e, out, v, keys = a) { for (const k in keys) { const x = a[k], y = b[k]; if (typeof x === 'number') { out[k] = v ? (1 - e) * (1 - e) * x + 2 * e * (1 - e) * (2 * v[k] - (x + y) / 2) + e * e * y : x + (y - x) * e; } else if (x && typeof x === 'object') blend(x, y, e, out[k] ||= Array.isArray(x) ? [] : {}, v?.[k]); } return out; }

// ------------------------------------------------------------------ glass: the screen itself, which cracks and then flies apart
const ADD = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };      // light only: adds to what is behind the canvas as well
const FILM = 'vec3 film( float d ) { return .5 + .5 * cos( 30.16 * d / vec3( 640., 540., 455. ) ); }';
function pane() {
  const cells = [], spokes = 19, rings = [0, .10, .22, .40, .66, 1.05, 1.6, 2.3], ang = Array.from({ length: spokes }, (_, i) => (i + (rnd() - .5) * .62) / spokes * 6.2832), pt = rings.map((r, j) => ang.map((a, i) => { const q = r * (1 + (rnd() - .5) * .34), b = a + (j ? (rnd() - .5) * .10 : 0); return [Math.cos(b) * q, Math.sin(b) * q]; }));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < spokes; i++) { const n = (i + 1) % spokes, a = pt[j][i], b = pt[j + 1][i], c = pt[j + 1][n], d = pt[j][n]; if (!j) cells.push([a, b, c]); else if (rnd() < .5) cells.push([a, b, c], [a, c, d]); else cells.push([a, b, d], [b, c, d]); }
  const p = [], ce = [], ed = [], sd = [];
  for (const t of cells) { const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3, s = [rnd(), rnd(), rnd(), rnd()]; const h = (i) => { const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; return Math.abs((c[0] - b[0]) * (a[1] - b[1]) - (c[1] - b[1]) * (a[0] - b[0])) / l; }; const H = [h(0), h(1), h(2)]; for (let i = 0; i < 3; i++) { p.push(t[i][0], t[i][1], 0); ce.push(cx, cy); ed.push(i === 0 ? H[0] : 0, i === 1 ? H[1] : 0, i === 2 ? H[2] : 0); sd.push(...s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('ce', new THREE.Float32BufferAttribute(ce, 2)); g.setAttribute('ed', new THREE.Float32BufferAttribute(ed, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 4));
  const u = { uCrack: { value: 0 }, uFly: { value: 0 }, uAt: { value: new THREE.Vector2() }, uLight: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec2 ce; attribute vec3 ed; attribute vec4 sd; uniform float uFly, uCrack; uniform vec2 uAt; varying vec3 vE, vN, vP; varying float vR, vA, vS; mat3 turn( vec3 a, float t ) { float c = cos( t ), s = sin( t ), k = 1. - c; return mat3( a.x*a.x*k+c, a.x*a.y*k+a.z*s, a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s, a.y*a.y*k+c, a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, a.z*a.z*k+c ); }
      void main() { vS = fract( sd.x * 7. + sd.y * 3. ); vR = length( ce ); float t = max( 0., uFly - vR * .11 ); vec3 ax = normalize( sd.xyz - .5 ); mat3 R = turn( ax, t * ( 2. + sd.w * 5. ) ); vec3 c = vec3( ce, 0. ), q = R * ( position - c ) * ( 1. - .12 * step( .001, t ) );
        c += vec3( normalize( ce + 1e-4 ) * ( .5 + sd.x * 1.1 ) * t, ( .35 + sd.y * 2.0 * exp( - vR * .7 ) ) * t ); c.y -= .55 * t * t; vE = ed; vN = R * vec3( 0., 0., 1. ); vA = 1. - smoothstep( .9, 2.1, t ); vec4 mv = modelViewMatrix * vec4( c + q + vec3( uAt, 0. ), 1. ); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uCrack, uFly, uLight; varying vec3 vE, vN, vP; varying float vR, vA, vS; ${FILM}
      void main() { float e = min( vE.x, min( vE.y, vE.z ) ), w = fwidth( e ), line = smoothstep( w * 1.15, 0., e ) * ( .25 + .95 * vS ) + .10 * smoothstep( .012 + .02 * vS, 0., e ); float on = smoothstep( uCrack * ( .55 + .75 * vS ), uCrack * ( .55 + .75 * vS ) - .05, vR ); vec3 n = normalize( vN ), r = reflect( normalize( vP ), n ); float g = pow( max( 0., r.y * .7 + .3 * r.x ), 5. ) * .5 + pow( max( 0., - r.x ), 12. ) * .9; vec3 oil = film( 52. + 26. * abs( n.z ) + vR * 9. );
        vec3 c = vec3( .82, .88, 1. ) * line * ( .55 + .45 * g ) + oil * g * step( .001, uFly ) * .55 + oil * mix( .006 + .030 * vS * vS, .035, step( .001, uFly ) ); gl_FragColor = vec4( c * on * vA * uLight, 0. );\n#include <colorspace_fragment>\n gl_FragColor.a = 0.; }` }));
  m.frustumCulled = false; m.renderOrder = 60; m.visible = false; return { m, u };
}

// ------------------------------------------------------------------ loose parts adrift around it: splinters of the screen, lock pins, nuts
function parts(M) {
  const g = new THREE.Group(), lathe = (pr, n) => new THREE.LatheGeometry(pr.map((q) => new THREE.Vector2(...q)), n), sliver = () => { const s = new THREE.Shape(), k = 3 + (rnd() * 2 | 0); for (let i = 0; i < k; i++) { const a = i / k * 6.28 + rnd() * .9, r = .6 + rnd() * 1.2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * .7); } return new THREE.ExtrudeGeometry(s, { depth: .09, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }); };
  const kinds = [sliver(), sliver(), sliver(), lathe([[0, -1.6], [.32, -1.25], [.55, -1.05], [.55, .7], [.42, .82], [.42, 1.0], [.55, 1.1], [.55, 1.5], [.44, 1.62], [0, 1.62]], 18), lathe([[.42, -.35], [.85, -.35], [.95, -.26], [.95, .26], [.85, .35], [.42, .35], [.42, -.35]], 6)], list = [];
  kinds.forEach((geo, k) => { const n = Math.round((k < 3 ? 6 : 6) * (Q.tier ? 1 : .7)); const c = new Float32Array(geo.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = 1; c[i + 1] = .25; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.InstancedMesh(geo, M.armour, n); m.frustumCulled = false; m.renderOrder = -4; g.add(m);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 24 + rnd() * 50, h = (rnd() - .5) * 74 - 4; list.push({ m, i, p: V(Math.cos(a) * r, h, -Math.abs(Math.sin(a)) * r * .9 + 6), s: (k < 3 ? .8 + rnd() * 1.5 : .8 + rnd() * .5), ax: V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), w: .12 + rnd() * .4, o: rnd() * 6.28 }); } });
  const D = new THREE.Object3D(); return { g, update(t, amt, y) { g.visible = amt > .02; if (!g.visible) return; for (const q of list) { D.position.set(q.p.x + Math.sin(t * .13 + q.o) * 1.6, ((q.p.y + y * .55 + t * .25 + 60) % 80 + 80) % 80 - 42, q.p.z + Math.cos(t * .11 + q.o) * 1.6); D.quaternion.setFromAxisAngle(q.ax, q.o + t * q.w); D.scale.setScalar(q.s * amt); D.updateMatrix(); q.m.setMatrixAt(q.i, D.matrix); } for (const m of g.children) m.instanceMatrix.needsUpdate = true; } };
}

// ------------------------------------------------------------------ a dial of light: one segment for every protection
function lightDial() {
  const u = { uN: { value: 0 }, uIn: { value: 0 }, uT: alive.uT, uHot: alive.uHot }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec2 q; uniform float uN, uIn, uT; uniform vec3 uHot; void main() { float r = length( q ), a = fract( atan( q.x, q.y ) / 6.2831853 + 1. ), w = fwidth( r ), s = a * 26., i = floor( s ), k = fract( s ); if ( r > .99 ) discard; float gap = smoothstep( .06, .10, k ) * smoothstep( .94, .90, k ), band = smoothstep( .74, .74 + w, r ) * smoothstep( .84, .84 - w, r ) * gap; float lit = clamp( uN - i, 0., 1. ), head = smoothstep( 1.6, 0., abs( uN - i - .5 ) ) * step( .01, uN ) * step( uN, 25.99 );
      float thin = smoothstep( w * 1.4, 0., abs( r - .92 ) ) * .35 + smoothstep( w * 1.4, 0., abs( r - .66 ) ) * .18 * step( .5, fract( a * 60. ) ), tick = step( fract( a * 104. ), .12 ) * smoothstep( .93, .932, r ) * smoothstep( mod( floor( a * 104. ), 4. ) < .5 ? .985 : .955, .95, r ) * .5, glow = exp( - abs( r - .79 ) * 16. ) * .16 * lit;
      vec3 c = mix( vec3( .10, .10, .12 ), uHot * 1.25 + head * .9, lit ) * band + vec3( .75, .78, .9 ) * ( thin + tick ) + uHot * glow; gl_FragColor = vec4( c * uIn, 0. );\n#include <colorspace_fragment>\n gl_FragColor.a = 0.; }` })); m.frustumCulled = false; m.renderOrder = 20; return { m, u };
}
// ------------------------------------------------------------------ the pins that shut it in
function cage(M) {
  const g = new THREE.Group(), pr = [[0, 0], [1.1, .9], [1.75, 2.4], [1.75, 13], [1.35, 14], [1.35, 16], [1.75, 17], [1.75, 40], [1.4, 41], [1.4, 43], [1.75, 44], [1.75, 110], [0, 110]].map((q) => new THREE.Vector2(...q)), geo = new THREE.LatheGeometry(pr, Q.tier ? 40 : 28), band = new THREE.CylinderGeometry(1.80, 1.80, 1.5, 32, 1, true), fill = (q, e) => { const c = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = 1; c[i + 1] = e; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); }; fill(geo, .1); fill(band, 0);
  const X = [-21.6, -7.2, 7.2, 21.6, 36], list = X.map((x, i) => { const q = new THREE.Group(), a = new THREE.Mesh(geo, M.armour), b = new THREE.Mesh(band, M.orange); b.position.y = 15; a.frustumCulled = b.frustumCulled = false; q.add(a, b); q.position.set(x, 90, 27); g.add(q); return { q, x, i, y: 90, v: 0, down: false }; });
  return { g, X, update(k, dt, still, clang) { g.visible = k > .001; for (const p of list) { const on = k > .12 + ((p.i * 5) % 6) * .11, to = on ? -62 : 62; if (still) { p.y = to; p.v = 0; } else if (on) { if (!p.down) { p.v -= 900 * dt; p.y += p.v * dt; if (p.y <= to) { p.y = to; p.v = 0; p.down = true; p.hit = 0; clang?.(p.i); } } } else { p.down = false; p.y = damp(p.y, to, 6, dt); p.v = 0; } p.hit = (p.hit ?? 9) + dt; p.q.position.y = p.y + (still ? 0 : Math.sin(p.hit * 70) * .5 * Math.exp(-p.hit * 9)); } } };
}
const halo = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...ADD, depthTest: true, uniforms: { uHot: alive.uHot, uAmt: { value: 1 } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; vec4 c = modelViewMatrix * vec4( 0., 0., 0., 1. ); c.xy += position.xy * length( modelMatrix[0].xyz ); c.z += 1.5; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 q; uniform vec3 uHot; uniform float uAmt; void main() { float r = length( q ), s = exp( - abs( q.y ) * 34. ) * exp( - q.x * q.x * 5. ); gl_FragColor = vec4( vec3( 1., .29, .10 ) * uAmt * ( .30 * exp( - r * r * 26. ) * ( 1. - r ) + .16 * s * ( 1. - r ) ) * step( r, 1. ), 0. ); }' })); m.frustumCulled = false; m.renderOrder = 30; return m; };
// a soft light far behind, dithered so that it never shows bands
const backLight = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...ADD, depthTest: false, uniforms: { uAt: { value: new THREE.Vector2(.5, .5) }, uAmt: { value: .5 }, uAsp: { value: 1.7 } }, vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: 'varying vec2 q; uniform vec2 uAt; uniform float uAmt, uAsp; void main() { vec2 d = ( q - uAt ) * vec2( uAsp, 1. ); float r = length( d ), n = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); vec3 c = vec3( .15, .09, .42 ) * exp( - r * r * 6. ) * .52 + vec3( .52, .13, .03 ) * exp( - dot( d - vec2( 0., -.62 ), d - vec2( 0., -.62 ) ) * 5. ) * .62; gl_FragColor = vec4( max( vec3( 0. ), c * uAmt + ( n - .5 ) / 255. ), 0. ); }' })); m.frustumCulled = false; m.renderOrder = -50; return m; };

// ------------------------------------------------------------------ the film
export async function film({ scene, camera, calls }) {
  const b = await robot(), root = new THREE.Group(), body = new THREE.Group(), props = new THREE.Group(); body.add(b.body, ...b.arms.map((a) => a.mesh)); for (const m of [b.body, ...b.arms.map((a) => a.mesh)]) m.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  Object.assign(b.ray, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const glass = pane(), loose = parts(b.M), dial = lightDial(), bars = cage(b.M), back = backLight(), stars = b.eyes.map(({ e }) => { const h = halo(); h.position.z = 2; e.add(h); return h; }); root.add(body, props, loose.g, dial.m, bars.g, back); scene.add(root); camera.add(glass.m); scene.add(camera);
  const S = blend(BASE, BASE, 0, {}), sp = { yaw: spring(260, 24), pitch: spring(260, 24), roll: spring(200, 20), lean: spring(120, 17), turn: spring(110, 17), tip: spring(110, 17), x: spring(120, 17), y: spring(120, 17), z: spring(120, 17) }, held = { yaw: 0, pitch: 0, t: 0 }, blink = { at: 2, t: 9 }, E = {}, look = V(0, 0, 60), tmp = V(), tm2 = V(), Qt = new THREE.Quaternion(), ray = new THREE.Raycaster(), speech = { t: 9, len: 0 }, punch = { t: 9 }, jolt = { t: 9, a: 0 };
  const hands = b.arms.map((a) => ({ arm: a, k: a.side, key: a.side > 0 ? 'L' : 'R', p: [spring(150, 21), spring(150, 21), spring(150, 21)], fd: V(0, -1, 0), pd: V(-a.side, 0, 0), out: V(a.side, -1, -1), c: [.3, .3, .3, .3, .3], sp: .3, w: V(), grip: new THREE.Matrix4() }));
  let fresh = true, ex = 0, ey = 0, focus = 0, shake = 0; const home = new Map(); for (const n in b.B) home.set(b.B[n], b.B[n].position.clone());
  const vec = (v, a, k) => v.set(a[0] * k, a[1], a[2]);
  const api = {
    b, S, root, props, hands, glass, dial, bars, loose, back, sp,
    say(len = 1.4) { speech.t = 0; speech.len = len; }, hit(a = 1) { shake = Math.max(shake, a); }, jolt(a = 1) { jolt.t = 0; jolt.a = a; },
    // Where a hand holds something, in the world: along the fingers, and up out of the palm.
    hold(key, along, up, side = 0, out = V()) { const h = hands.find((q) => q.key === key); return out.copy(h.w).addScaledVector(h.fd, along).addScaledVector(h.pd, up).addScaledVector(tmp.copy(h.pd).cross(h.fd), side * h.k).add(body.position); },
    reset() { fresh = true; },
    // o: a, b (scenes), e (0 to 1 between them), via, dt, t, still, ptr {nx, ny}, W, H, aim (a point it should look at, or null), free (from 0: hold the pose, to 1: follow the pointer), px, drift
    update(o) {
      const { dt, t, still } = o; blend(o.a, o.b, o.e, S, o.via, BASE); alive.uT.value = still ? 0 : t; shake = damp(shake, 0, 7, dt); speech.t += dt; jolt.t += dt;
      const cut = still || fresh, go = (s, to, m = 1) => (cut ? (s.set(to), to) : s.go(to, dt, m));
      // ---- camera
      camera.fov = S.fov; const tan = Math.tan(S.fov * Math.PI / 360), view = S.cm / S.box[2], dist = view / (2 * tan), sw = o.sway || 0, az = S.az + sw * .075 + (still ? 0 : o.ptr.nx * .055), el = clamp(S.el - sw * .025 - (still ? 0 : o.ptr.ny * .035), -1.4, 1.4); camera.up.set(0, 1, 0);
      camera.position.set(S.f[0] + Math.sin(az) * Math.cos(el) * dist, S.f[1] + Math.sin(el) * dist, S.f[2] + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(S.f[0], S.f[1], S.f[2]); camera.rotateZ(S.roll + (still ? 0 : shake * Math.sin(t * 57) * .012)); if (!still && shake > .01) { camera.position.x += Math.sin(t * 71) * shake * view * .010; camera.position.y += Math.sin(t * 93 + 1) * shake * view * .013; }
      camera.near = Math.max(.5, dist * .04); camera.far = dist + 260; camera.setViewOffset(o.W, o.H, -(S.box[0] - .5) * o.W, -(S.box[1] - .5) * o.H, o.W, o.H); camera.updateMatrixWorld(true);
      glass.m.position.set(0, 0, -10); glass.m.scale.setScalar(10 * tan * 1.15 * Math.max(1, o.W / o.H * .62)); back.material.uniforms.uAt.value.set(S.box[0], 1 - S.box[1]); back.material.uniforms.uAmt.value = S.back; back.material.uniforms.uAsp.value = o.W / o.H;
      // ---- light
      alive.uKey.value = S.key; alive.uGlow.value = S.glow; alive.uRim.value = S.rim; alive.uFilm.value = S.film; alive.uDim.value = S.dim; alive.uKeyAt.value.set(24, 22, 34); alive.uGlowAt.value.set(0, -30, 14); alive.uRimAt.value.set(-26, 22, -24); scene.environmentIntensity = S.env; scene.environmentRotation.set(0, S.spin + sw * .22 + (still ? 0 : o.ptr.nx * .16), 0);
      // ---- trunk and head
      const breath = still ? 0 : Math.sin(t * 1.1), jl = still ? 0 : jolt.a * Math.exp(-jolt.t * 9) * Math.sin(jolt.t * 60); body.position.set(go(sp.x, S.at[0]), go(sp.y, S.at[1]) + breath * .10, go(sp.z, S.at[2]));
      const lean = go(sp.lean, S.lean) + breath * .006, turn = go(sp.turn, S.turn), tipz = go(sp.tip, S.tip);
      // The place it watches: the pointer, or the thing it is holding.
      ray.setFromCamera({ x: o.ptr.x, y: o.ptr.y }, camera); tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, dist * .5); if (o.aim) tmp.lerp(o.aim, o.aimed ?? 1); if (cut) look.copy(tmp); else look.lerp(tmp, 1 - Math.exp(-14 * dt));
      tm2.copy(look).sub(body.position); const wy = clamp(Math.atan2(tm2.x, tm2.z + 8) - turn, -1.05, 1.05), wp = clamp(-Math.atan2(tm2.y - 3, Math.hypot(tm2.x, tm2.z + 8)), -.6, .75), gz = still ? 0 : S.gaze, yaw = mix(S.head[0], wy, gz), pit = mix(S.head[1], wp, gz);
      // The neck does not glide after things. It waits, then steps.
      held.t += dt; const far = Math.hypot(yaw - held.yaw, pit - held.pitch); if (cut || o.e > .02 && o.e < .98 || far > .13 && held.t > .13 || far > .025 && held.t > .6) { if (far > .16 && !cut && held.t > .3) calls.servo?.(far); held.yaw = yaw; held.pitch = pit; held.t = 0; }
      const hy = go(sp.yaw, held.yaw), hp = go(sp.pitch, held.pitch), hr = go(sp.roll, S.head[2]) + jl * .06;
      b.chest.position.set(0, -17, -6); b.chest.rotation.set(lean, turn, tipz); b.neck.rotation.set(-lean * .42 + hp * .35, hy * .35, hr * .35 - tipz * .4); b.skull.rotation.set(-lean * .58 + hp * .65 + (still ? 0 : Math.sin(t * 41) * .0012), hy * .65 + jl * .05, hr * .65 - tipz * .5);
      // ---- face
      if (!still) { blink.t += dt; blink.at -= dt; if (blink.at < 0) { blink.t = 0; blink.at = 2.4 + Math.random() * 4.5; } } const shut = still ? 0 : hill(blink.t, 0, .05, .08, .18), talk = speech.t < speech.len ? Math.max(0, Math.sin(speech.t * 19)) * (.55 + .45 * Math.sin(speech.t * 7.3)) * smooth((speech.len - speech.t) * 6) : 0;
      const vo = o.voice || 0, g = { jaw: Math.max(S.jaw, talk * .42, vo * .9), split: Math.max(S.split, o.loud ? clamp((vo - .5) * 1.7) : 0), brow: S.brow, lift: S.lift, up: S.up * (1 - shut), down: S.down * (1 - shut), open: S.open, fire: S.fire, voice: Math.max(S.voice, talk, vo) }; for (const n in g) E[n] = cut ? g[n] : damp(E[n] ?? g[n], g[n], n === 'voice' ? 40 : n === 'jaw' ? 30 : 20, dt);
      body.updateMatrixWorld(true); b.head.getWorldQuaternion(Qt).invert(); b.B.eyeL.getWorldPosition(tmp); tmp.add(b.B.eyeR.getWorldPosition(tm2)).multiplyScalar(.5); const d = tm2.copy(look).sub(tmp).applyQuaternion(Qt), ty = clamp(Math.atan2(d.x, d.z), -.42, .42) * S.eyes, tx = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.34, .36) * S.eyes; ey = cut ? ty : damp(ey, ty, 34, dt); ex = cut ? tx : damp(ex, tx, 34, dt); if (!still) focus += dt * (.05 + .5 * Math.abs(E.open - S.open));
      b.face({ ...E, eyeX: ex, eyeY: ey, focus }); alive.uVoice.value = E.voice * (still ? 1 : .7 + .3 * Math.sin(t * 70)); alive.uVein.value = clamp(E.fire * .8, 0, 1.4); b.ray.uniforms.uAmt.value = S.ray * clamp(E.up * 1.6); stars.forEach((h) => { h.scale.setScalar(9 + 5 * E.fire); h.material.uniforms.uAmt.value = E.fire * clamp(E.up * 1.5) * .8; });
      // ---- pulled apart
      const q = S.burst; for (const [bn, p0] of home) { if (bn === b.head) { bn.position.copy(p0); bn.position.z += q * 1.5; continue; } if (/^brow/.test(bn.name)) continue; bn.position.copy(p0); } if (q > .001) for (const n in b.B) { const bn = b.B[n], p0 = home.get(bn); if (n === 'skull') continue; if (n === 'collar') { bn.position.y -= q * 7; continue; } tmp.copy(p0).normalize(); const far2 = /eye/.test(n) ? 13 : /lid/.test(n) ? 8 : /brow/.test(n) ? 9 : 10; bn.position.x += Math.sign(p0.x) * q * far2 * (/eye/.test(n) ? .55 : .8); bn.position.y += (/jaw|lidD/.test(n) ? -1 : /eye/.test(n) ? 0 : 1) * q * far2 * .55; bn.position.z += q * far2 * (/eye/.test(n) ? 1.1 : .75); }
      body.updateMatrixWorld(true); for (const { e, l } of b.eyes) { tmp.copy(camera.position); e.updateWorldMatrix(true, false); e.worldToLocal(tmp); l.uniforms.uLook.value.copy(tmp.normalize()); } b.settle(q);
      // ---- hands
      for (const h of hands) {
        const s = S[h.key], k = h.k, m = (o.stiff || 1), bob = still ? 0 : Math.sin(t * .9 + k) * .22; vec(tmp, s.w, k); tmp.y += bob; if (o.fist) o.fist(h, tmp); const p = [tmp.x, tmp.y, tmp.z].map((v, i) => go(h.p[i], v, m)); h.w.set(p[0], p[1], p[2]);
        const ez = cut ? 1 : 1 - Math.exp(-13 * m * dt); h.fd.lerp(vec(tmp, s.fd, k).normalize(), ez).normalize(); vec(tmp, s.pd, k).normalize(); h.pd.lerp(tmp, ez); h.pd.addScaledVector(h.fd, -h.pd.dot(h.fd)).normalize(); h.out.lerp(vec(tmp, s.out, k), ez); s.c.forEach((v, i) => { const id = still ? 0 : Math.sin(t * (1.1 + i * .23) + i * 1.9 + k) * .025; h.c[i] = cut ? v : damp(h.c[i], v + id, 16 * m, dt); }); h.sp = cut ? s.sp : damp(h.sp, s.sp, 12, dt);
        const sh = V(k * 14.8, -1, 1).applyMatrix4(b.chest.matrixWorld).sub(body.position); if (q > 0) sh.x += k * q * 7; h.arm.pose({ s: sh, w: h.w, out: h.out, fd: h.fd, pd: h.pd, c: h.c, spread: h.sp, burst: q });
      }
      // ---- the rest of the set
      bars.update(S.bars, dt, still, calls.clang); dial.m.visible = S.dial > .01; dial.u.uIn.value = S.dial; dial.u.uN.value = S.count; loose.update(still ? 0 : t, S.parts, o.drift || 0); glass.m.visible = glass.u.uCrack.value > 0 && glass.u.uFly.value < 2.6; fresh = false;
    },
    // Head and trunk at once, for a cut
    get dist() { return S.cm / S.box[2] / (2 * Math.tan(S.fov * Math.PI / 360)); },
  };
  return api;
}
