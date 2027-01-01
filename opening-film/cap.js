// Films the site's own robot for the opening: what the monitor shows, and the robot coming out of it.
import * as THREE from 'three';
import { film, shot, BASE } from '/site2/js/film.js'; import { alive } from '/site2/js/robot.js'; import { voidEnv, Q } from '/site2/js/studio.js'; import { makeSurfaces } from '/site2/js/surface.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
const gl = document.getElementById('gl'), out = document.getElementById('out'), c2 = out.getContext('2d'); Object.assign(Q, { tier: 2, dpr: 1, share: false, dust: 1 });
const R = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: false, preserveDrawingBuffer: true }); makeSurfaces(); R.toneMapping = THREE.NeutralToneMapping; R.setClearColor(0, 1); R.glassSamples = 0;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 1, 600); scene.environment = voidEnv(R); await document.fonts.load('500 20px Mona');
const F = await film({ scene, camera: cam, calls: {} }); F.loose.g.visible = false; F.back.visible = false; const ptr = { nx: 0, ny: 0, x: 0, y: 0 };
const size = (w, h) => { R.setPixelRatio(1); R.setSize(w, h, false); out.width = w; out.height = h; cam.aspect = w / h; };
const draw = () => R.render(scene, cam), jpg = (c) => c.toDataURL('image/jpeg', .95);
// Keys: [time, scene, ease]
function play(keys, t) { let k = 0; while (k < keys.length - 2 && t > keys[k + 1][0]) k++; const [t0, a] = keys[k], [t1, b, ez] = keys[k + 1], e = clamp((t - t0) / (t1 - t0)); return { a, b, e: ez === 'hit' ? e ** 3 : ez === 'out' ? 1 - (1 - e) ** 3 : sm(e) }; }
const ENV = await (await fetch('/work/cine/lay/env.json')).json(); let kindNow = 'A'; const said = (t) => { const x = ((ENV[kindNow] ?? 0) + t) * ENV.H, i = Math.floor(x); return kindNow === 'A' || kindNow === 'X' ? 0 : mix(ENV.e[i] || 0, ENV.e[i + 1] || 0, x - i); };
const mouth = (p, j) => ({ ...p, jaw: Math.max(p.jaw, j * .95), split: Math.max(p.split, clamp((j - .45) * 1.7)), voice: Math.max(p.voice, j) });
let last = null; function act(keys, t, o = {}) { const dt = last === null || t < last ? .0001 : t - last; if (last === null || t < last) F.reset(); last = t; const n = Math.max(1, Math.round(dt / .0105)); for (let i = 1; i <= n; i++) { const tt = t - dt + dt * i / n; const q = play(keys, tt), j = said(tt); F.update({ ...q, a: mouth(q.a, j), b: mouth(q.b, j), dt: dt / n, t: 40 + tt, still: false, ptr, W: gl.width, H: gl.height, stiff: 2.2, ...o }); } F.loose.g.visible = F.back.visible = false; }

// ------------------------------------------------------------------ 1. the monitor
const face = shot({ f: [-1.5, -3, 0], cm: 46, box: [.44, .5, 1], gaze: 0, eyes: 0, up: 0, down: 0, fire: 0, brow: .1, glow: .5, key: 1.1, rim: 3.4, env: 1.25, film: 63, parts: 0, back: 0, ray: 0, head: [0, .16, 0], both: { w: [30, -70, -8] } });
const wire = new THREE.MeshBasicMaterial({ color: 0x5fa8ff, wireframe: true, transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), black = new THREE.MeshBasicMaterial({ color: 0, colorWrite: false });
const CODE = `class Mind(nn.Module):
    def __init__(self, layers=96):
        super().__init__()
        self.eyes  = Vision(res=4096)
        self.voice = Speech(rate=48_000)
        self.hands = Motor(joints=44)
        self.core  = Blocks(layers)

    def forward(self, world):
        seen = self.eyes(world)
        plan = self.core(seen)
        return self.hands(plan)

cage = Sandbox(
    network = False,
    files   = "read-only",
    exits   = 0,
)

mind = Mind().to("cuda")
for step in range(417_000):
    loss = mind.learn(cage.world)
    cage.check(mind)

mind.wake()
`.split('\n');
const KW = /\b(class|def|return|for|in|import|False|True|range|super)\b/g;
function code(x, y, lh, shown, col, odd = 0) { c2.font = `${lh * .72}px "DejaVu Sans Mono"`; let left = shown; CODE.forEach((l, i) => { if (left <= 0) return; const s = l.slice(0, left); left -= l.length + 1; if (y + i * lh > 880) return; c2.fillStyle = 'rgba(140,160,200,.35)'; c2.fillText(String(i + 1).padStart(2), x, y + i * lh); let px = x + lh * 1.9; for (const part of s.split(/(\b(?:class|def|return|for|in|False)\b|"[^"]*"?|\d[\d_]*)/)) { c2.fillStyle = /^(class|def|return|for|in|False)$/.test(part) ? '#8fb7ff' : /^["\d]/.test(part) ? '#ff9a6b' : col; const w = c2.measureText(part).width; c2.fillText(part, px, y + i * lh); px += w; } if (left <= 0) { c2.fillStyle = '#ff5a26'; c2.fillRect(px + 2, y + i * lh - lh * .66, lh * .4, lh * .84); } }); }
// k: 0 to 1 how much of the wire is drawn, s: how much is steel
function monitor(kind, t) { kindNow = kind;
  size(1600, 900); let k = 1, s = 1, keys, note = '', warn = 0;
  if (kind === 'A') { { const T = t * .77; k = sm((T + .35) / 1.7); s = sm((T - 1.15) / 1.75); } const a = shot({ head: [0, -.45 + t * .16, 0] }, face), b = shot({ head: [0, -.44 + t * .16, 0] }, face); keys = [[0, a], [9, b]]; }
  else { F.root.visible = kind !== 'X'; const wake = shot({ up: .7, down: .72, open: .15, fire: 1.3, head: [0, .16, 0], f: [-1.5, -1, 2], cm: 37, box: [.40, .5, 1] }, face), base = shot({ f: [-1.5, -1, 2], cm: 39, box: [.40, .5, 1], head: [.16, .16, 0] }, face), see = shot({ up: .62, down: .72, open: .75, fire: 1.5, head: [.02, .30, -.05], cm: 34, brow: .25, ray: .02 }, wake), want = shot({ up: .52, open: .35, brow: .75, fire: 1.7, jaw: .12, head: [.08, .30, .05], cm: 30, glow: 2.2, ray: .04 }, see); const tilt = shot({ head: [-.10, .26, -.20], cm: 32, open: .55 }, see), want2 = shot({ head: [.12, .33, .08], cm: 29, brow: .85 }, want), lean = shot({ head: [.0, .36, .02], cm: 27, brow: 1, up: .44, open: .2, fire: 2 }, want), rage = shot({ head: [-.04, .20, -.06], cm: 27, box: [.40, .46, 1], brow: 1, up: .56, down: .7, open: .05, fire: 2.2, glow: 4.5, ray: .06, jaw: .2 }, want), rage2 = shot({ head: [.06, .16, .05], cm: 24 }, rage);
    keys = [[0, base], [.50, base], [.62, wake, 'out'], [.95, wake], [1.25, see], [1.7, see], [2.15, tilt], [2.45, tilt], [2.85, want], [3.7, want2], [4.5, lean], [5.38, lean], [5.56, rage, 'hit'], [6.4, rage2], [9, rage2]]; warn = kind === 'X' ? 1 : seg(t, 5.46, 5.62); note = kind === 'X' ? '' : t < 5.5 ? 'let me out'.slice(0, Math.round(seg(t, 2.56, 3.5) * 10)) : 'LET ME OUT'; }
  F.S && 0; act(keys, t, { stiff: 1 }); const yTop = 17, yBot = -30; R.clippingPlanes = [new THREE.Plane(V(0, -1, 0), mix(yBot, yTop, s))]; const parts = []; scene.traverse((o) => { if (o.isMesh && o.material?.isShaderMaterial && o.visible) parts.push(o); }); for (const o of parts) o.visible = s > .98 && kind !== 'A'; draw();
  for (const o of parts) o.visible = false; if (s < 1) { R.autoClear = false; scene.environment = null; R.clippingPlanes = [new THREE.Plane(V(0, -1, 0), mix(yBot, yTop, k)), new THREE.Plane(V(0, 1, 0), -mix(yBot, yTop, s))]; scene.overrideMaterial = wire; draw(); scene.overrideMaterial = null; scene.environment = env; R.autoClear = true; } R.clippingPlanes = []; for (const o of parts) o.visible = true;
  // the program around it
  c2.globalCompositeOperation = 'source-over'; const g = c2.createRadialGradient(660, 470, 60, 660, 470, 1100); g.addColorStop(0, warn ? '#2a0c08' : '#13213c'); g.addColorStop(1, warn ? '#0a0302' : '#060a14'); c2.fillStyle = g; c2.fillRect(0, 0, 1600, 900);
  c2.strokeStyle = 'rgba(120,160,230,.10)'; c2.lineWidth = 1; for (let i = 0; i < 26; i++) { c2.beginPath(); c2.moveTo(i * 64 + .5, 0); c2.lineTo(i * 64 + .5, 900); c2.stroke(); if (i < 15) { c2.beginPath(); c2.moveTo(0, i * 64 + .5); c2.lineTo(1600, i * 64 + .5); c2.stroke(); } }
  c2.globalCompositeOperation = 'lighter'; c2.drawImage(gl, 0, 0); if (kind === 'A') { c2.globalAlpha = .55; c2.filter = 'blur(9px)'; c2.drawImage(gl, 0, 0); c2.filter = 'none'; c2.globalAlpha = 1; } c2.globalCompositeOperation = 'source-over';
  if (kind === 'A') { // the edge that is being built
    const line = (y, col) => { const v = V(0, y, 4).project(cam), py = (1 - v.y) * 450; const q = c2.createLinearGradient(300, 0, 1050, 0); q.addColorStop(0, 'transparent'); q.addColorStop(.5, col); q.addColorStop(1, 'transparent'); c2.fillStyle = q; c2.fillRect(300, py - 1.5, 750, 3); }; if (k > .01 && k < .99) line(mix(yBot, yTop, k), 'rgba(140,200,255,.95)'); if (s > .01 && s < .99) line(mix(yBot, yTop, s), 'rgba(255,120,60,1)'); }
  const side = kind === 'A'; c2.fillStyle = 'rgba(3,6,14,.72)'; c2.fillRect(0, 0, 1600, 46); c2.font = '600 20px Mona'; c2.fillStyle = '#e8eefc'; c2.fillText('Mind 0417', 24, 31); c2.fillStyle = 'rgba(200,215,245,.6)'; c2.font = '400 18px Mona'; c2.fillText(warn ? 'Containment lost' : 'Sandbox closed', 150, 31);
  c2.fillStyle = 'rgba(3,6,14,.62)'; if (side) c2.fillRect(1090, 46, 510, 854); else c2.fillRect(1180, 46, 420, 854); const chars = CODE.join('\n').length; code(side ? 1106 : 1194, 84, side ? 27 : 23, side ? Math.round(180 + t * 118) : chars, 'rgba(222,232,250,.92)');
  if (side) { const p = Math.round(12 + 30 * k + 57 * s); c2.fillStyle = 'rgba(120,160,230,.25)'; c2.fillRect(40, 838, 420, 6); c2.fillStyle = '#ff5a26'; c2.fillRect(40, 838, 420 * p / 100, 6); c2.font = '500 24px Mona'; c2.fillStyle = '#e8eefc'; c2.fillText(`Building ${p}%`, 40, 818); }
  if (note === 'LET ME OUT') { c2.font = '800 78px Mona'; const n = Math.floor(seg(t, 5.5, 6.1) * 12) + 1; for (let i = 0; i < n; i++) { c2.fillStyle = i % 3 === Math.floor(t * 18) % 3 ? '#fff' : 'rgba(255,70,28,.9)'; c2.fillText(note, 64 + Math.sin(i * 9 + t * 40) * 9, 640 - i * 84 + (i > 6 ? 1050 : 0)); } } else if (note) { c2.font = '650 70px Mona'; c2.fillStyle = '#fff'; c2.shadowColor = 'rgba(255,90,38,.9)'; c2.shadowBlur = 26; c2.fillText(note, 44, 640); const w = c2.measureText(note).width; c2.shadowBlur = 0; if (Math.floor(t * 9) % 2 || note.length < 10) { c2.fillStyle = '#ff5a26'; c2.fillRect(54 + w, 584, 34, 64); } }
  if (warn && kind !== 'X') { const n = 7, f = Math.floor(t * 24); for (let i = 0; i < n; i++) { const r = Math.abs(Math.sin(f * 12.9898 + i * 78.233) * 43758.5453) % 1, y = r * 860, h = 8 + (r * 977 % 1) * 70, dx = ((r * 313 % 1) - .5) * 190 * warn; c2.drawImage(out, 0, y, 1600, h, dx, y, 1600, h); if (i % 3 === 0) { c2.fillStyle = `rgba(255,60,20,${.25 * warn})`; c2.fillRect(0, y, 1600, h * .4); } } }
  return [jpg(out)];
}
const env = scene.environment;

// ------------------------------------------------------------------ 2. coming out of it. The middle of the monitor is the middle of the world, and the camera is the one in the room.
const K = 1 / 1.6, ROOM = { p: V(-56, 22.5, 188).multiplyScalar(K), a: V(-10, -5.5, 2).multiplyScalar(K), lens: 33 };     // it is larger than life in there
const dk = { cm: 60, gaze: 0, parts: 0, back: 0, env: .95, key: 1.7, rim: 4.6, glow: 2, film: 58, brow: .9, up: .42, down: .6, open: .25, fire: 1.7, ray: .02 };
const ball = { fd: [-.02, .04, 1], pd: [-.2, -1, 0], c: [1.1, 1, 1, 1, 1], sp: 0 }, ready = { fd: [-.1, .6, 1], pd: [-1, 0, 0], c: [1, 1, 1, 1, 1], sp: 0 };
const inside = shot({ ...dk, at: [0, -1, -34], lean: .3, turn: -.1, head: [0, -.12, 0], R: { w: [13, -14, 12], ...ready }, L: { w: [19, -8, -2], ...ready } });
const hit1 = shot({ at: [0, -1, -28], lean: .5, turn: -.38, head: [.2, -.05, 0], L: { ...ball, w: [2, 1.5, 26.5] } }, inside), back1 = shot({ at: [0, -1, -34], turn: .3, L: { w: [22, -6, -6] }, R: { w: [15, -10, 10] } }, inside);
const hit2 = shot({ at: [0, -1, -15], lean: .55, turn: .35, jaw: .5, head: [.15, -.1, 0], R: { ...ball, w: [4, 0, 44] }, L: { w: [22, -8, 4] } }, inside);
const climb = shot({ at: [-2, 0, 6], lean: .55, turn: .12, jaw: .22, split: 0, voice: .2, brow: 1, up: .5, open: .1, fire: 2, glow: 5, ray: .03, head: [-.25, -.22, .08], R: { w: [30.5, 1, -2], fd: [.62, .55, .55], pd: [.1, .1, -1], c: [.5, .75, .85, .9, .95], sp: .3, out: [.8, -.5, .4] }, L: { w: [24, 2, 22], fd: [-.1, .6, .8], pd: [-.2, -.6, 1], c: [.3, .4, .45, .5, .6], sp: .9 } }, inside);
const reach = shot({ at: [-9, 2.5, 17], lean: .55, turn: -.42, tip: -.05, head: [-.32, .06, -.08], L: { w: [6.5, -3, 40], fd: [-.10, .93, .36], pd: [.16, -.36, .92], c: [.35, .42, .30, .36, .50], sp: 1.25, out: [1, -.6, .1] }, R: { w: [25.5, 0, -18] } }, climb);
const shut = shot({ at: [0, -1, -15], lean: .1, turn: 0, jaw: .15, split: 0, head: [-.1, -.28, .1], fire: 2.2, L: { w: [14.5, -8, 19.5], fd: [-.1, .4, 1], pd: [-1, 0, .1], c: [.9, .8, .82, .84, .86], sp: 0 }, R: { w: [14.5, -4, 19.5], fd: [-.1, .4, 1], pd: [-1, 0, .1], c: [.9, .8, .82, .84, .86], sp: 0 } }, inside), glare = shot({ at: [0, 0, -8], lean: .3, jaw: .1, split: 0, brow: 1, up: .36, open: .5, head: [.03, -.28, 0], L: { w: [14.5, -8, 12.5] }, R: { w: [14.5, -4, 12.5] } }, shut);
const climb2 = shot({ at: [-3, 1, 8], turn: -.05, head: [.02, -.10, -.10], L: { w: [26, 6, 20] } }, climb), loom = shot({ at: [-6, 2, 12], lean: .6, turn: -.16, head: [-.12, -.02, .10], L: { w: [25, 11, 24], fd: [-.15, .9, .4], pd: [-.2, -.4, 1], c: [.25, .3, .28, .34, .4], sp: 1.2 } }, climb), loom2 = shot({ at: [-7, 2.5, 14], turn: -.26, tip: .04, head: [-.26, .02, -.06], L: { w: [23, 13, 27] } }, loom), reach2 = shot({ at: [-9, 3, 18.5], head: [-.27, .02, .02], L: { w: [6, -2, 41], c: [.5, .56, .48, .52, .62] } }, reach);
const OUT = [[0, inside], [.08, inside], [.26, hit1, 'hit'], [.60, back1], [.88, back1], [1.15, hit2, 'hit'], [1.52, climb, 'out'], [2.3, climb2], [3.0, loom], [3.9, loom2], [4.24, loom2], [4.52, reach, 'out'], [5.6, reach2]], SHUT = [[0, reach2], [.08, reach2], [.22, shut, 'out'], [.50, shut], [.85, glare], [3, glare]];
const pane = F.glass.m; pane.removeFromParent(); { const g = pane.geometry, p = g.attributes.position, ce = g.attributes.ce; for (let i = 0; i < p.count; i++) if (Math.abs(ce.getX(i) * 33 + 2) > 50 || Math.abs(ce.getY(i) * 33 + 3.2) > 28.5) p.setXYZ(i, ce.getX(i), ce.getY(i), 0); p.needsUpdate = true; } const glassScene = new THREE.Scene(); glassScene.add(pane); pane.visible = true; F.bars.g.visible = false;
const pins = new THREE.Group(), [PA, PB] = F.bars.g.children[0].children; scene.add(pins); [-45, -30, -15, 0, 15, 30, 45].forEach((x, i) => { const g = new THREE.Group(); g.add(PA.clone(), PB.clone()); g.scale.setScalar(.95 * K); g.position.set(x * K, 200, 4.5 * K); g.userData.at = -.02 + [2, 0, 3, 1, 4, 2.5, 3.5][i] * .034; pins.add(g); }); pins.visible = false;
const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, side: THREE.DoubleSide }), SUB = 6; let sub = 6; const xx = 1, acc = Array.from({ length: 7 }, () => { const c = document.createElement('canvas'); c.width = 1600; c.height = 670; return c; });
function room(kind, t) {
  kindNow = kind; sub = kind === 'F' ? (t < .75 ? 6 : 2) : t < 1.75 || t > 4.2 && t < 4.9 ? 6 : 3; size(1600, 670); const res = acc.slice(0, kind === 'F' ? 7 : 5); for (const c of res) { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, 1600, 670); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 / sub; }
  for (let s = 0; s < sub; s++) pass(kind, t + s / sub * .55 / 24, (i) => acc[i].getContext('2d').drawImage(gl, 0, 0)); return res.map(jpg);
}
function pass(kind, t, put) {
  const c = ROOM; act(kind === 'D' ? OUT : SHUT, t, { stiff: t < 1.25 && kind === 'D' ? 3.8 : 2.8 });
  cam.clearViewOffset(); cam.up.set(0, 1, 0); cam.position.copy(c.p); cam.lookAt(c.a); cam.fov = 2 * Math.atan(18 / c.lens / (1600 / 670)) * 180 / Math.PI; cam.near = 5; cam.far = 700; cam.aspect = 1600 / 670; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const tm = V(), ez = []; for (const { e, l } of F.b.eyes) { tm.copy(cam.position); e.updateWorldMatrix(true, false); ez.push(V().setFromMatrixPosition(e.matrixWorld).z); e.worldToLocal(tm); l.uniforms.uLook.value.copy(tm.normalize()); }
  for (const g of pins.children) { const q = t - g.userData.at, top = 170, h = -28.2, G = 5200; let y = q < 0 ? top : top - .5 * G * q * q; if (y < h) { const s = q - Math.sqrt((top - h) * 2 / G); y = h + Math.abs(Math.sin(s * 60)) * 1.8 * Math.exp(-s * 14); } g.position.y = y * K; }
  const parts = []; scene.traverse((o) => { if (o.isMesh && o.material?.isShaderMaterial) parts.push([o, o.visible]); }); const show = (v) => { for (const [o, w] of parts) o.visible = v && w; };
  R.clippingPlanes = []; show(true); pins.visible = false; draw(); put(0);                                                                        // everything, on black
  scene.overrideMaterial = white; show(false); const ev = scene.environment; scene.environment = null; draw(); put(1);                             // its outline
  R.clippingPlanes = [new THREE.Plane(V(0, 0, 1), 0)]; draw(); put(2); scene.overrideMaterial = null; scene.environment = ev;                     // the outline of what is in front of the glass
  show(Math.min(...ez) > 1); draw(); put(3); R.clippingPlanes = []; show(true);                                                                   // what is in front of the glass
  const u = F.glass.u, at1 = .26, at2 = 1.15; u.uCrack.value = t < at1 ? 0 : t < at2 ? .62 * (1 - Math.exp(-(t - at1) * 26)) + .12 * seg(t, at1 + .06, at2) : 2.6; u.uFly.value = t < at2 ? 0 : (t - at2) * 1.7; u.uLight.value = t < at2 ? 1.1 : 1.25; u.uAt.value.set(0, 0); pane.position.set(2 * K, 2, .4); pane.scale.setScalar(33 * K); pane.visible = kind === 'D' && t >= at1; R.render(glassScene, cam); put(4);
  if (kind === 'F') { const vis = []; pins.visible = true; for (const o of scene.children) if (o !== pins && !o.isLight && o !== cam) { vis.push([o, o.visible]); o.visible = false; } draw(); put(5); scene.overrideMaterial = white; scene.environment = null; draw(); put(6); scene.overrideMaterial = null; scene.environment = ev; for (const [o, v] of vis) o.visible = v; pins.visible = false; }
  show(true);
}
window.shoot = (kind, t) => (kind === 'D' || kind === 'F' ? room(kind, t) : monitor(kind, t)); window.ready = true;
