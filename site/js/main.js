// Places every 3D object over its spot in the page, and drives scroll, pointer and reveal motion.
import * as THREE from 'three';
import { studioEnv, rotunda, glassShadow, chooseQuality, Q, PITCH, FRONT, SUN_AT, ACCENT } from './studio.js';
import * as O from './objects.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const { clamp, damp, smooth } = O;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
const root = document.documentElement;
const phone = innerWidth < 860;

// ------------------------------------------------------------ renderer
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); } catch { /* no WebGL: the page works as text */ }
if (!renderer) root.classList.add('no3d');

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 60), D = 24, WALL = FRONT;
camera.position.z = D;
let W = 0, H = 0, unit = 1, quality = 1, room, sun, haze, swirl;
if (renderer) {
  chooseQuality(renderer.getContext(), phone); quality = Math.min(devicePixelRatio || 1, Q.dpr);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.transmissionResolutionScale = Q.glass;
  scene.environment = studioEnv(renderer); scene.environmentIntensity = .9;
  sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(...SUN_AT); sun.castShadow = true;
  sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = Q.shadow / 230;
  scene.add(sun, sun.target);
  room = rotunda(); haze = O.haze(Math.round((phone ? 260 : 560) * Q.dust)); swirl = O.vortex(Math.round((phone ? 1500 : 3400) * Q.dust)); swirl.visible = false; scene.add(room, haze, swirl);
}
const at = (z) => unit * (D - z) / D;             // world units per CSS pixel at depth z
function resize() {
  W = innerWidth; H = innerHeight;
  if (!renderer) return;
  W = $('#gl').clientWidth || W; H = $('#gl').clientHeight || H;
  camera.aspect = W / H; camera.updateProjectionMatrix();
  unit = 2 * D * Math.tan(camera.fov * Math.PI / 360) / H;
  renderer.setPixelRatio(quality); renderer.setSize(W, H, false);
  room.userData.u.uRes.value.set(W * quality, H * quality);
  const c = sun.shadow.camera, hw = W * unit / 2 + 1.4, hh = H * unit / 2 + 1.4;
  Object.assign(c, { left: -hw, right: hw, top: hh, bottom: -hh, near: 1, far: 46 }); c.updateProjectionMatrix();
  remember(); titles.forEach(measure);
}
// Where things sit in the page, remembered instead of asked for on every frame. Sticky parts are the exception.
const spots = new Map();
function remember() { spots.clear(); }
function spot(el) {
  if (el._sticky === undefined) el._sticky = !!el.closest('.hold');
  if (el._sticky) return el.getBoundingClientRect();
  let b = spots.get(el);
  if (!b) { const r = el.getBoundingClientRect(); spots.set(el, b = { left: r.left, y: r.top + scrollY, width: r.width, height: r.height }); }
  b.top = b.y - nowY; b.bottom = b.top + b.height; return b;
}
let nowY = scrollY;

// ------------------------------------------------------------ stages
const stages = [];
function stage(el, make, opt = {}) {
  if (!el || !renderer) return null;
  const s = { el, make, opt, obj: null, yaw: 0, vyaw: 0, drag: false, state: 'wait' };
  stages.push(s);
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button,a')) return;
    s.drag = true; s.x = e.clientX; s.moved = 0; el.setPointerCapture(e.pointerId); el.classList.add('held');
  });
  el.addEventListener('pointermove', (e) => { if (!s.drag) return; const d = e.clientX - s.x; s.x = e.clientX; s.moved += Math.abs(d); s.vyaw = d * .7; s.yaw += d * .011; opt.onDrag?.(d); });
  const up = (tap) => () => { if (!s.drag) return; s.drag = false; el.classList.remove('held'); if (tap && s.moved < 6) opt.onTap?.(); };
  el.addEventListener('pointerup', up(true)); el.addEventListener('pointercancel', up(false));
  return s;
}
const blotGeo = new THREE.PlaneGeometry(1, 1);
const blot = () => new THREE.Mesh(blotGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { c: { value: new THREE.Color(ACCENT) } }, vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 c; void main(){ float d = length(v)*2.; gl_FragColor = vec4(c, .55*pow(max(0.,1.-d),1.6)); \n#include <colorspace_fragment>\n }' }));
// Compile an object's shaders in the background before it is ever shown, so nothing stalls mid-scroll.
const probe = renderer && new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
async function warm(obj) {
  try {
    const jobs = [renderer.compileAsync(obj, camera, scene)], tm = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(probe); jobs.push(renderer.compileAsync(obj, camera, scene)); renderer.setRenderTarget(null); renderer.toneMapping = tm;   // the pass seen through glass
    await Promise.race([Promise.all(jobs), new Promise((ok) => setTimeout(ok, 6000))]);
  } catch { /* it will compile when first drawn */ }
}
async function wake(s) {
  if (s.state !== 'wait') return; s.state = 'loading';
  try {
    s.obj = await s.make(); Object.assign(s.obj, s.opt.props || {});
    s.holder = new THREE.Group(); s.holder.add(s.obj.group); s.holder.visible = false; scene.add(s.holder);
    if (s.obj.caustic) { s.blot = blot(); s.blot.visible = false; scene.add(s.blot); }   // coloured light that amber throws on the wall
    await warm(s.holder);
    s.state = 'ready'; s.opt.ready?.(s.obj); s.el.classList.add('live');
  } catch (e) { s.state = 'failed'; console.error(e); }
}

// ------------------------------------------------------------ titles as solid letters, laid out exactly over the HTML text
const titles = []; let glyphs = null;
const letterMat = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: .42, envMapIntensity: .6 }), letterShade = glassShadow();
function addTitle(el, hero) { titles.push({ el, hero, letters: [], born: 0 }); }
if (renderer) { $$('#top .t3d').forEach((e) => addTitle(e, true)); $$('.big.t3d').forEach((e) => addTitle(e, false)); }
function measure(t) {
  if (!glyphs) return;
  const box = t.el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(t.el).fontSize), r = document.createRange(), walk = document.createTreeWalker(t.el, NodeFilter.SHOW_TEXT);
  let n, i = 0;
  while ((n = walk.nextNode())) for (let k = 0; k < n.data.length; k++) {
    const ch = n.data[k]; if (!glyphs[ch]) continue;
    r.setStart(n, k); r.setEnd(n, k + 1); const q = r.getBoundingClientRect(); if (!q.width) continue;
    let L = t.letters[i];
    if (!L) { const m = new THREE.Mesh(glyphs[ch], letterMat); m.castShadow = !phone; m.receiveShadow = true; m.customDepthMaterial = letterShade; m.visible = false; const g = new THREE.Group(); g.add(m); scene.add(g); L = t.letters[i] = { m, g, push: 0 }; }
    L.x = q.left - box.left + q.width / 2; L.w = q.width; L.y = (q.top + q.bottom) / 2 - box.top + (1.09 - .705) * fs;   // baseline, from the font's own metrics
    L.fs = fs; i++;
  }
  t.fs = fs;
}
const LZ = phone ? -3.85 : -2.5;                                  // the letters stand just clear of the ramp
function drawTitles(dt, now) {
  const u = at(LZ), still = calm.matches;
  for (const t of titles) {
    const b = spot(t.el), on = b.bottom > -H * .15 && b.top < H * 1.1 && t.letters.length;
    if (!on) { t.letters.forEach((l) => { l.m.visible = false; }); continue; }
    if (t.hero && !t.born && booted) t.born = now;
    t.age = (t.age || 0) + (t.born ? dt : 0); const age = t.age;
    const rise = clamp((H * 1.0 - b.top) / (H * .5)), leave = clamp((H * .02 - b.bottom) / (H * .2) + 1);
    t.letters.forEach((l, i) => {
      // hero letters arrive on a clock, project letters are tied to the scroll; both one after another
      const k = still ? 1 : t.hero ? (t.born ? smooth((age - .15 - i * .07) / .95) : 0) : smooth(rise * (1 + t.letters.length * .085) - i * .085);
      const away = still ? 0 : smooth(leave * 1.5 - i * .05) * (t.hero ? 1 : .8);
      const px = b.left + l.x, py = b.top + l.y, cap = l.fs * .36;
      const dx = (ptr.x - px) / l.fs, dy = (ptr.y - (py - cap)) / l.fs, near = fine.matches && !still ? Math.exp(-(dx * dx + dy * dy) * 2.4) : 0;
      l.push = damp(l.push, near, 9, dt);
      l.g.position.set((px - W / 2) * u, -(py - cap - H / 2) * u, LZ + l.push * .5 - away * .6);
      l.g.scale.setScalar(l.fs * u);
      l.g.rotation.set((1 - k) * -1.75 + away * 1.1 + l.push * .28 * clamp(dy, -1, 1), l.push * .4 * clamp(dx, -1, 1), 0);
      l.m.position.set(-l.w / l.fs / 2, -.36 - (1 - k) * .55, 0);
      l.m.visible = k > .002 && away < .995;
    });
  }
}
// ------------------------------------------------------------ pointer, magnetic buttons
const ptr = { x: innerWidth / 2, y: innerHeight * .4, nx: 0, ny: 0 };
addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; }, { passive: true });
$$('button,.btn').forEach((b) => b.addEventListener('pointerenter', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px'); }));
$$('[data-magnet]').forEach((b) => {
  b.addEventListener('pointermove', (e) => { if (!fine.matches || calm.matches) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .34}px)`; });
  b.addEventListener('pointerleave', () => { b.style.transform = ''; });
});

// ------------------------------------------------------------ the lock: hero, method and contact share one object
const heroSpot = $('#lock-hero'), howSpot = $('#lock-how'), endSpot = $('#lock-end'), steps = $$('.step');
let heroTurn = 0;
const lockStage = stage(heroSpot, O.lock, { onTap: () => turnBtn.click() });
const turnBtn = $('#turn');
turnBtn.addEventListener('click', () => { heroTurn = heroTurn ? 0 : 1; turnBtn.textContent = heroTurn ? 'Lock it again' : 'Turn the key'; tick(heroTurn); });
const mix = (a, b, k) => a + (b - a) * k;
function lockRect() {
  const a = spot(heroSpot), b = spot(howSpot), c = spot(endSpot), st = lockStage.obj?.state;
  if (c.top < H * 1.15) {
    if (st) { const k = clamp((H * 1.05 - c.top) / (H * .75)); st.burstTo = 1 - smooth(k * 1.5); st.slideTo = 3.4 * (1 - smooth((k - .4) / .5)); st.turnTo = k > .93 ? 1 : 0; st.spin = 0; st.roam = 1; }
    return c;
  }
  const how = howSpot.parentElement, stuck = howSpot.offsetTop, k = smooth(clamp((H - b.top) / Math.max(1, H - stuck)));
  if (st) {
    if (k < .25) { const intro = st.age < 1.5 && !calm.matches; st.burstTo = intro ? 1 : 0; st.slideTo = st.age < 2.5 && !calm.matches ? 5.4 : 0; st.turnTo = st.age > 4.2 || calm.matches ? heroTurn : 0; st.spin = 0; st.roam = 0; }
    else {
      const f = steps.reduce((n, e) => { const r = spot(e); return n + clamp((H * .75 - r.top) / r.height); }, 0);   // 0 to 4 through the steps
      st.burstTo = 1 - smooth((f - .75) / .75); st.slideTo = 2.9 * (1 - smooth((f - 1.45) / .75)); st.turnTo = f > 3.2 ? 1 : 0; st.roam = phone ? 1.9 : 1;
      st.spin = -.75 * Math.sin(clamp(f / 4) * Math.PI * 2) * .6;
    }
  }
  return { left: mix(a.left, b.left, k), top: mix(a.top, b.top, k), width: mix(a.width, b.width, k), height: mix(a.height, b.height, k), bottom: mix(a.top + a.height, b.top + b.height, k) };
}

// ------------------------------------------------------------ sound, only after a press
let ac;
const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); } catch { ac = null; } return ac; };
function blip(f, wait, len, g = .12, type = 'sine') { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
const tick = (on) => { if (!audio()) return; blip(2100, 0, .03, .08, 'square'); blip(on ? 900 : 700, .09, .05, .1, 'triangle'); };
const bell = () => { if (!audio()) return; for (const s of [0, 1.2]) for (let i = 0; i < 17; i++) blip(i % 2 ? 1180 : 1480, s + i * .05, .16, .045); };

// ------------------------------------------------------------ project index: scrolling turns the spiral
const work = $('#work'), picks = $$('#work li'), spiralStage = stage($('#spiral'), O.spiral, { onTap: () => { location.hash = $('a', picks[Math.round(turnAt())]).hash; } });
const turnAt = () => { const r = spot(work); return clamp(-r.top / Math.max(1, r.height - H)) * 7; };
let picked = -1;
function turnSpiral() {
  const f = turnAt(), i = Math.round(f); if (spiralStage?.obj) spiralStage.obj.at = f;
  if (i !== picked) { picked = i; picks.forEach((li, k) => li.classList.toggle('on', k === i)); }
}

// ------------------------------------------------------------ projects
const by = (id) => $(`#${id} .stage`), say = (id, text) => { $(`#${id} .said`).textContent = text; };
{ // AstraGate
  const s = stage(by('astragate'), O.gate), box = $('#astragate .ask'), judge = $('#astragate .judge');
  const lines = { allow: 'Allowed. A rule covers this request, so the gate opens.', hold: 'Held. This one waits until a person decides.', block: 'Blocked. A rule forbids sending customer data outside.', none: 'Blocked. No rule mentions this tool, and no rule means no.' };
  let busy = false;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-req]'); if (!b || busy) return;
    const r = b.dataset.req; $$('[data-req]', box).forEach((x) => x.setAttribute('aria-pressed', x === b)); judge.hidden = true;
    const show = () => { say('astragate', lines[r]); if (r === 'hold') judge.hidden = false; busy = false; };
    if (!s?.obj) return show();
    busy = true; say('astragate', 'Checking the request…'); s.obj.send(r === 'none' ? 'block' : r, show);
  });
  judge.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const ok = b.value === 'yes'; judge.hidden = true;
    const show = () => say('astragate', ok ? 'Approved by a person. The gate opens, and the decision is logged.' : 'Refused by a person. The gate stays shut.');
    s?.obj ? s.obj.answer(ok, show) : show();
  });
}
const toggle = (id, make, prop, on, off, said, extra = {}) => {
  const b = $(`#${id} .act`); let v = false;
  const go = () => { v = !v; if (s?.obj) { s.obj[prop] = v; if (v) extra.go?.(s.obj); } b.textContent = v ? off : on; say(id, v ? said : ''); extra.sound?.(v); };
  const s = stage(by(id), make, { onTap: go }); b.addEventListener('click', go); return s;
};
const poke = (id, make, fn, said, sound) => {
  const b = $(`#${id} .act`); let n = 0;
  const go = () => { s?.obj?.[fn](); say(id, said[n++ % said.length]); sound?.(); };
  const s = stage(by(id), make, { onTap: go }); b.addEventListener('click', go); return s;
};
toggle('neuroqueue', O.brain, 'open', 'Fan out the slices', 'Put it back together', 'The slices with the marked patch lift out first, the way an urgent scan jumps the queue.');
poke('redline', O.phone, 'ring', ['Helpdesk here. We need to reset your password. Hang up?', 'Fraud department calling. Please read out your code. Hang up?', 'It is the director’s office, and it is urgent. Hang up?'], bell);
toggle('assistant', O.envelope, 'sealed', 'Approve the email', 'Take it back', 'Approved by a person, so it can be sent.', { sound: tick });
poke('pocketful', O.coin, 'hit', ['Still in one piece.', 'Not a scratch.', 'Try again. The breaker agent did.'], () => { if (audio()) { blip(1900, .42, .9, .07); blip(2850, .42, .6, .04); } });
poke('ghost', O.ghost, 'boo', ['Boo.', 'It only haunts systems it has permission to test.', 'Boo, again.']);
poke('virus', O.virus, 'talk', ['Listening…', 'A good microphone never makes up an answer.', 'Listening…']);
toggle('cyberlock', O.padlock, 'open', 'Click the phishing link', 'Take the training', 'Hooked. In CyberLock the admin sees the click and assigns training straight away.', { go: (o) => o.tug(), sound: tick });

// ------------------------------------------------------------ findings, experience, certificates, tools
['scarab', 'stag', 'long'].forEach((k, n) => {
  const li = $(`[data-bug=${k}]`), s = stage($('.stage', li), () => O.beetle(k, n)), on = (v) => () => { if (s?.obj) s.obj.hover = v; };
  li.addEventListener('pointerenter', on(true)); li.addEventListener('pointerleave', on(false));
});
const dialStage = stage($('#dial'), O.dial), jobs = $$('[data-month]');
function turnDial() {
  if (!dialStage?.obj) return;
  let best = jobs[0], d = 1e9;
  for (const j of jobs) { const r = spot(j), k = Math.abs(r.top + r.height / 2 - H * .5); if (k < d) { d = k; best = j; } }
  dialStage.obj.month = +best.dataset.month;
}
{
  const rows = $$('#keys-list li'), shapes = ['shield', 'hexa', 'round', 'square', 'clover', 'tri', 'oval', 'ring', 'round', 'hexa'];
  let pick = 0, acc = 0;
  const choose = (i) => { pick = (i + rows.length) % rows.length; rows.forEach((r, k) => { r.classList.toggle('on', k === pick); $('button', r).setAttribute('aria-pressed', k === pick); }); $('#picked').textContent = $('button', rows[pick]).textContent; if (s?.obj) s.obj.pick = pick; };
  const s = stage($('#ring'), () => O.keyring(rows.map((_, i) => ({ shape: shapes[i], dark: i % 2 }))), { onDrag: (d) => { acc += d; if (Math.abs(acc) > 46) { choose(pick - Math.sign(acc)); acc = 0; } }, onTap: () => choose(pick + 1) });
  rows.forEach((r, i) => { $('button', r).addEventListener('click', () => choose(i)); if (fine.matches) r.addEventListener('pointerenter', () => choose(i)); });
  choose(0);
}
stage($('#tray'), () => O.tray(phone ? 7 : 17, 4), { cover: true });

// ------------------------------------------------------------ staggered reveal of everything still below the fold
if (!calm.matches && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; seen.unobserve(e.target); e.target.classList.remove('wait'); $$('.rv', e.target).concat(e.target.classList.contains('rv') ? e.target : []).forEach((x) => x.classList.add('in')); $$('[data-count]', e.target).forEach(count); }), { rootMargin: '0px 0px -12% 0px' });
  const below = (el) => el.getBoundingClientRect().top > innerHeight * .9;
  $$('h2:not(.t3d)').filter(below).forEach((h) => {
    h.setAttribute('aria-label', h.textContent);
    h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class="wd" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
    h.classList.add('wait'); seen.observe(h);
  });
  $$('[data-stagger]').filter(below).forEach((box) => {
    const kids = [...box.children].flatMap((c) => (/^(UL|OL|DL)$/.test(c.tagName) && !c.matches('.bars') ? [...c.children] : c.matches('.side') ? [...c.children] : [c]));
    kids.forEach((c, i) => { c.classList.add('rv'); c.style.setProperty('--i', i); }); seen.observe(box);
  });
}
function count(el) {
  const text = el.textContent, to = parseFloat(text), dp = (text.split('.')[1] || '').replace(/\D/g, '').length, tail = text.replace(/[\d.]/g, ''), t0 = performance.now();
  const step = (t) => { const k = clamp((t - t0) / 1300), e = 1 - (1 - k) ** 4; el.textContent = k < 1 ? (to * e).toFixed(dp) + tail : text; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ------------------------------------------------------------ page chrome
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const was = b.dataset.was ||= b.textContent;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy it'; }
  setTimeout(() => { b.textContent = was; }, 1800);
}));
const menu = $('#menu'), links = $('#links'), shut = () => { links.classList.remove('open'); menu.setAttribute('aria-expanded', false); };
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', links.classList.toggle('open')));
links.addEventListener('click', (e) => { if (e.target.closest('a')) shut(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey) $('#cols').classList.toggle('on'); });

const sections = $$('main > section'), rail = $('#rail'), railLinks = $$('#rail a'), projects = $$('.project'), pill = $('#links i'), navs = $$('#links a');
const owner = { top: '', how: '', work: 'work', findings: 'findings', experience: 'experience', keys: 'keys', results: 'keys', tools: 'keys', contact: 'contact' };
let tone = 0, here = null;
function chrome() {
  let cur = sections[0];
  for (const s of sections) if (spot(s).top < H * .55) cur = s;
  if (cur === here) return;
  here = cur; root.dataset.tone = cur.dataset.tone;
  const n = projects.indexOf(cur), id = n >= 0 ? 'work' : owner[cur.id];
  rail.classList.toggle('on', n >= 0);
  railLinks.forEach((a, i) => { a.classList.toggle('set', n >= 0 && i <= n); if (i === n) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  let hit = null; navs.forEach((a) => { const on = a.hash === '#' + id; a.classList.toggle('on', on); if (on) hit = a; });
  pill.style.opacity = hit ? 1 : 0; if (hit) { pill.style.width = hit.offsetWidth + 'px'; pill.style.transform = `translateX(${hit.offsetLeft}px)`; }
}

// ------------------------------------------------------------ frame
const ptrTone = (r) => r.top < H * .9 && r.top + r.height > 0;
const clock = { last: performance.now(), t: 0 }, ink = { light: new THREE.Color(0x0c0c0e), dark: new THREE.Color(0xf6f6f3) }, dustInk = { light: new THREE.Color(0x6b6b66), dark: new THREE.Color(0xffffff) };
let booted = false, lastY = scrollY, vel = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { clock.last = now; return; }
  if (now - clock.last < 11.5) return;                 // no need for more than about 60 to 80 frames a second
  const raw = (now - clock.last) / 1000; clock.last = now;
  advance(now, raw, Math.min(raw, .05), true);
}
function advance(now, raw, dt, draw) {
  if (stale && draw) { stale = false; resize(); }
  clock.t += dt;
  const y = nowY = scrollY, v = clamp((y - lastY) / Math.max(raw, .008) / 1400, -2.5, 2.5); lastY = y; vel = damp(vel, v, 9, dt);
  ptr.nx = damp(ptr.nx, ptr.x / W * 2 - 1, 5, dt); ptr.ny = damp(ptr.ny, ptr.y / H * 2 - 1, 5, dt);
  chrome(); if (!renderer) return;
  turnDial(); turnSpiral();
  const still = calm.matches, want = root.dataset.tone === 'dark' ? 1 : 0;
  tone = still ? want : clamp(tone + Math.sign(want - tone) * dt / .38); if (Math.abs(want - tone) < .02) tone = want;
  const u = room.userData.u; u.uTone.value = tone; u.uTime.value = clock.t; u.uAim.value.set(.5 + ptr.nx * .22, .56 - ptr.ny * .2);
  const fall = y * at(WALL); room.position.y = ((fall % PITCH) + PITCH) % PITCH - PITCH * .3; room.rotation.y = still ? 0 : ptr.nx * .025;
  const h = haze.userData.u; h.uScroll.value = y * unit; h.uTime.value = still ? 0 : clock.t; h.uPx.value = quality * 1.9; h.uTone.value = tone; h.uStir.value = damp(h.uStir.value, Math.abs(vel), 4, dt); h.uCold.value.lerpColors(dustInk.light, dustInk.dark, tone);
  letterMat.color.lerpColors(ink.light, ink.dark, smooth(tone)); sun.intensity = mix(1.7, 2.3, tone);
  for (const s of stages) {
    const r = s === lockStage ? lockRect() : spot(s.el), bottom = r.top + r.height;
    if (s.state === 'wait' && booted && r.top < H * 1.5 && bottom > -H * .5) wake(s);
    if (s.state !== 'ready') continue;
    const show = bottom > -H * .15 && r.top < H * 1.15 && r.width > 0;
    s.holder.visible = show; if (s === lockStage && !show) swirl.visible = false; if (s.blot) s.blot.visible = show; if (!show) continue;
    const [w, h] = s.obj.size, k = (s.opt.cover ? r.width / w : Math.min(r.width / w, r.height / h)) * unit;
    const cx = (r.left + r.width / 2 - W / 2) * unit, cy = -(r.top + r.height / 2 - H / 2) * unit;
    const p = still ? 0 : clamp((H / 2 - (r.top + r.height / 2)) / H, -1.2, 1.2);
    // objects travel in from depth and settle as their section reaches the middle of the screen
    const e = still || s === lockStage || s.opt.cover ? 0 : smooth((Math.abs(p) - .22) / .75) * Math.sign(p);
    s.holder.position.set(cx, cy - e * 1.1, 0); s.holder.rotation.set(e * -.55, 0, e * .16); s.holder.scale.setScalar(k * (1 - .28 * Math.abs(e)));
    if (!s.drag) { s.vyaw = damp(s.vyaw, 0, 3, dt); s.yaw = damp(s.yaw + s.vyaw * dt, Math.round(s.yaw / (Math.PI * 2)) * Math.PI * 2, 1.4, dt); }
    s.obj.group.position.set(0, 0, 0);
    s.obj.update({ t: clock.t, dt, p, mx: still ? 0 : ptr.nx, my: still ? 0 : ptr.ny, vel: still ? 0 : vel, yaw: s.yaw, still, near: ptr.y > r.top && ptr.y < bottom, px: quality });
    if (s === lockStage) { const q = swirl.userData.u, on = booted && !still && ptrTone(r) ? 1 : 0; swirl.visible = q.uIn.value > .01 || on > 0; q.uIn.value = damp(q.uIn.value, on, 1.3, dt); q.uTime.value = clock.t; q.uTwist.value += vel * dt * 2.4; q.uPx.value = quality * 1.9; q.uTone.value = tone; q.uHeat.value = .55; q.uCold.value.lerpColors(dustInk.light, dustInk.dark, tone); swirl.position.set(cx, cy, 0); swirl.scale.setScalar(k); swirl.rotation.set(.35, 0, -.12); }
    if (s.blot) { const z = WALL + .03, f = (D - z) / D, [a, b] = s.obj.caustic; s.blot.position.set(cx * f + 1, cy * f - 1.5, z); s.blot.scale.set(a * k * 2.1, b * k * 2.1, 1); }
  }
  drawTitles(dt, now);
  if (!draw) return;
  if (++beat % Q.every === 0 || Math.abs(vel) > .05) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  govern(raw);
}
let beat = 0;
// If frames come late for about half a second, do less work per frame.
const recent = [];
let rest = 0, stale = false;
function govern(raw) {
  if (raw > .4 || !booted || rest-- > 0) return;
  recent.push(raw); if (recent.length < 28) return;
  const mid = recent.sort((a, b) => a - b)[14]; recent.length = 0;
  if (mid < .0205 || quality <= .6) return;
  quality = Math.max(.6, quality * (mid > .034 ? .72 : .85)); Q.every = Math.min(3, Q.every + 1);
  renderer.transmissionResolutionScale = Math.max(.42, renderer.transmissionResolutionScale * .85); rest = 20; stale = true;   // applied just before the next frame is drawn, so nothing flickers
}
addEventListener('resize', () => { stale = true; }); resize();

const load = $('#load');
if (lockStage) {
  let got = 0; O.setOnBytes(() => { got++; if (!booted) load.textContent = `Loading the lock, ${Math.min(99, Math.round(got / 3 * 100))}%`; });
  Promise.all([wake(lockStage), warm(room), O.glyphs().then((g) => { glyphs = g; }), document.fonts?.ready]).then(() => {
    titles.forEach(measure); booted = true; root.classList.add('gl'); load.textContent = ''; turnBtn.disabled = false;
    if (lockStage.obj) lockStage.obj.state.age = 0;
    // Then bring in the rest one at a time, in page order, while the visitor is still reading.
    const idle = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 900 }) : setTimeout(ok, 120)));
    (async () => { await new Promise((ok) => setTimeout(ok, 2600)); for (const s of stages) { await idle(); await wake(s); } })();
  }).catch((e) => { console.error(e); load.textContent = ''; });
} else load.textContent = '';
addEventListener('load', () => { remember(); titles.forEach(measure); });
if ('ResizeObserver' in window) new ResizeObserver(() => { remember(); }).observe($('main'));
requestAnimationFrame(frame);
if (location.hash === '#debug') window.__site = { stages, renderer, scene, camera, advance, Q, get booted() { return booted; }, skip(sec) { for (let i = 0; i < sec * 30; i++) advance(performance.now(), 1 / 30, 1 / 30, false); } };
