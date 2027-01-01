// The director: turns scrolling into a place in the film, brings the words in and out, and hands the robot its props.
import { cine } from './movie.js';
import * as THREE from 'three';
import { voidEnv, chooseQuality, Q } from './studio.js';
import * as O from './objects.js';
import { pacer } from './pace.js';
import { makeSurfaces } from './surface.js';
import { film as makeFilm } from './film.js';
import { alive } from './robot.js';
import { TOUR, PICK, OPEN, TALK, MOOD } from './shots.js';
import { BREAK, JAW } from './breakdata.js';
import { grab as bring } from './far.js';
import { makeVoice } from './voice.js';
import { makeChat } from './chat.js';
import { LINES } from './lines.js';
import { extras } from './extras.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const { clamp, damp, smooth } = O, mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover) and (pointer: fine)'), root = document.documentElement;
const kept = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } };
let tall = innerWidth < 860;

// ------------------------------------------------------------ renderer. The canvas is see-through, so that big words can stand behind the robot.
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { /* no WebGL: the page works as text */ }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(27, 1, 1, 400); let W = innerWidth, H = innerHeight, quality = 1, film = null, booted = false, night = false, nightK = 0;
if (renderer) {
  makeSurfaces(); chooseQuality(renderer.getContext(), tall); quality = Math.min(devicePixelRatio || 1, Q.dpr); renderer.toneMapping = THREE.NeutralToneMapping; renderer.setClearColor(0, 0);
  renderer.transmissionResolutionScale = Q.glass; if (Q.tier < 2) renderer.glassSamples = 0; scene.environment = voidEnv(renderer);
}

// ------------------------------------------------------------ beats: where each one starts and ends on the page
const beats = $$('.beat').map((el, i) => ({ el, i, name: el.dataset.shot, len: i ? .85 : .62, sec: el.closest('section'), y0: 0, y1: 0 })), sections = $$('main > section'), now = { i: 0, e: 0, q: 0, y: 0, dir: 1, text: -1 };
const LAST = beats.length - 1; for (const s of sections) { const n = beats.filter((b) => b.sec === s).reduce((a, b) => a + b.len, 0); s.style.setProperty('--n', n + (s.contains(beats[LAST].el) ? .45 : 0)); }
function measure() {
  tall = innerWidth < 860; let k = null, y = 0;
  for (const b of beats) { if (b.sec !== k) { k = b.sec; y = k.offsetTop; } const px = k.offsetHeight / parseFloat(k.style.getPropertyValue('--n')); b.y0 = y; b.y1 = y += b.len * px; b.a = b.i ? b.y0 + (b.y1 - b.y0) * .32 : -1; b.z = b.i === LAST ? 1e9 : b.i ? b.y1 - (b.y1 - b.y0) * .32 : b.y0 + (b.y1 - b.y0) * .18; }
}
// Words that do not fit the screen are set a little smaller, never cut off.
function fit() { if (root.classList.contains('flat')) return; for (const b of beats) { b.el.style.removeProperty('--z'); const kids = [...b.el.children].filter((c) => !c.matches('.count,#picker,.big') && c.offsetHeight); const cs = getComputedStyle(b.el), big = b.el.matches('.meet') ? $('.big', b.el).offsetHeight * (tall ? .5 : .62) : 0, room = innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - big, need = Math.max(...(tall ? [kids.reduce((a, c) => a + c.offsetHeight, 0) + (kids.length - 1) * parseFloat(cs.rowGap || 0)] : kids.map((c) => { const x = c.offsetLeft + c.offsetWidth / 2; return kids.reduce((a, q) => a + (q.offsetLeft < x && q.offsetLeft + q.offsetWidth > x ? q.offsetHeight + 6 : 0), 0); }))); if (need > room) b.el.style.setProperty('--z', Math.max(.7, room / need * .985).toFixed(3)); } }
const shotOf = (i) => { const s = TOUR[beats[i].name]; return tall ? s.tall : s; }, bottomY = () => root.scrollHeight - innerHeight, middle = (b) => (b.i === 0 ? 0 : b.i === LAST ? bottomY() : (b.a + b.z) / 2);
function place(y) { let i = 0; while (i < LAST && y > beats[i].z) i++; if (i && y < beats[i].a) { const p = beats[i - 1]; const e = clamp((y - p.z) / (beats[i].a - p.z)); return { i: i - 1, e, q: 1 - 2 * e }; } const b = beats[i], end = Math.min(b.z, bottomY()); return { i, e: 0, q: i ? clamp((y - b.a) / Math.max(1, end - b.a)) * 2 - 1 : clamp(y / b.z) }; }      // q: a slow drift from -1 to 1 while a scene holds, so the picture answers every turn of the wheel

// ------------------------------------------------------------ words. Big project names live on their own layer behind the robot.
const back = $('#back'), bigs = new Map();
if (renderer) for (const b of beats) { const h = $('.meet>.big', b.sec); if (h && b.el.contains(h)) { const c = h.cloneNode(true); c.style.setProperty('--fs', b.sec.style.getPropertyValue('--fs')); if ($('i', h)) c.classList.add('two'); back.append(c); bigs.set(b.i, c); } }
if (renderer && !calm.matches) for (const b of beats) {
  const kids = [...b.el.children].filter((c) => !c.matches('.big,.count,#picker')).flatMap((c) => (c.matches('.copy,.intro,.brief,.play,.more,.job,.facts,.study,.kit') ? [...c.children].flatMap((q) => (q.matches('.pts,.ranks,dl,.list ol') ? [...q.children] : [q])) : c.matches('.bugs,#keys-list') ? [...c.children] : c.matches('.name') ? [] : [c])); kids.forEach((c, i) => { c.classList.add('in'); c.style.setProperty('--i', Math.min(i, 11)); });
  $$('h2:not(.big)', b.el).forEach((h) => { h.setAttribute('aria-label', h.textContent); h.innerHTML = h.textContent.split(' ').map((w) => `<span class="wd" aria-hidden="true"><span>${w}</span></span>`).join(' '); });
}
const nameEl = $('.name'); if (renderer && !calm.matches) { nameEl.setAttribute('aria-label', nameEl.textContent.replace(/\s+/g, ' ').trim()); let c = 0; $$('span', nameEl).forEach((s) => { s.setAttribute('aria-hidden', 'true'); s.innerHTML = [...s.textContent].map((ch) => (ch === ' ' ? ' ' : `<i class="ch" style="font-style:normal;--c:${c++};--rx:${(Math.random() - .5) * .9};--ry:${-Math.random() * 1.1};--rr:${(Math.random() - .5) * 80}">${ch}</i>`)).join(''); }); }
const seen = new Set(), reelName = $('#reel-name'), reelAt = $('#reel-at span'), ringEl = $('#reel-at svg'), navs = $$('#links a'), pill = $('#links i');
const CHAPTER = { top: 'Opening', cell: 'The agent', how: 'How I work', match: 'What are you hiring for?', work: 'Projects', findings: 'Findings', experience: 'Experience', keys: 'Certifications', results: 'Results', tools: 'Tools', contact: 'Contact' }, OWNER = { findings: 'findings', experience: 'experience', keys: 'keys', results: 'keys', tools: 'keys', contact: 'contact', work: 'work' };
function showText(i) {                                               // -1: nobody is speaking, the camera is on the move
  if (i === now.text) return; now.text = i; root.style.setProperty('--dir', now.dir);
  beats.forEach((b) => b.el.classList.toggle('on', b.i === i)); if (i < 0) return;
  const b = beats[i], id = b.sec.id, own = b.sec.matches('.project') ? 'work' : OWNER[id]; root.dataset.at = b.name;
  if (!calm.matches) $$('.wd>span', b.el).forEach(decode); if (!seen.has(i)) { seen.add(i); $$('[data-count]', b.el).forEach(count); }
  reelName.textContent = b.sec.matches('.project') ? $('.big', b.sec).textContent.replace(/(.)(assistant)/, '$1 $2') : CHAPTER[id]; reelAt.textContent = i + 1; ringEl.style.setProperty('--p', (i + 1) / beats.length);
  let hit = null; navs.forEach((a) => { const on = a.hash === '#' + own; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on) hit = a; }); pill.style.opacity = hit ? 1 : 0; if (hit) { pill.style.width = hit.offsetWidth + 'px'; pill.style.transform = `translateX(${hit.offsetLeft}px)`; }
}
// Tabbing into a scene that is not on screen brings it there.
document.addEventListener('focusin', (e) => { const b = beats.find((q) => q.el.contains(e.target)); if (b && renderer && b.i !== now.text && !root.classList.contains('flat')) toBeat(b.i); });

// ------------------------------------------------------------ scrolling. With a mouse the page is moved here, once per drawn frame, so words and picture stay together.
const glide = { on: false, y: 0, to: 0, k: 11, from: 0, t: 0, len: 0 }; let stir = performance.now(), poked = 0, touching = false, busy = 0;
for (const k of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchmove', 'scroll']) addEventListener(k, () => { stir = performance.now(); if (k !== 'pointermove' && !glide.on) poked = stir; }, { passive: true });
addEventListener('touchstart', () => { touching = true; glide.on = false; }, { passive: true }); for (const k of ['touchend', 'touchcancel']) addEventListener(k, () => { touching = false; poked = performance.now(); }, { passive: true });
const typing = (e) => e.target.closest?.('input,textarea,select,dialog,#chat');
function goTo(y, len) { y = clamp(y, 0, bottomY()); if (calm.matches || !renderer || root.classList.contains('flat')) return scrollTo(0, y); Object.assign(glide, { on: true, from: scrollY, to: y, y: scrollY, t: 0, len: len ?? clamp(.9 + Math.abs(y - scrollY) / 7000, .9, 2.4) }); }
function toBeat(n) { const b = typeof n === 'number' ? beats[clamp(n, 0, LAST)] : beats.find((q) => q.name === n); if (!b) return; if (root.classList.contains('flat')) return b.el.scrollIntoView(); goTo(middle(b)); }
function travel(el) { const b = beats.find((q) => q.sec === el || q.el === el || el.contains(q.el) || q.el.contains(el)); b ? toBeat(b.i) : el.scrollIntoView(); }
const step = (d) => { const at = glide.on && glide.len ? place(glide.to).i : now.e > .5 ? now.i + 1 : now.i; toBeat(at + d); };
if (renderer) {
  addEventListener('wheel', (e) => { if (!fine.matches || calm.matches || e.ctrlKey || e.metaKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest?.('dialog,#log')) return; e.preventDefault(); lightsOn(); if (chat.open) chat.hide(); const d = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1); poked = performance.now(); if (!glide.on || glide.len) { glide.on = true; glide.len = 0; glide.y = glide.to = scrollY; } glide.k = Math.abs(d) < 50 ? 22 : 11; glide.to = clamp(glide.to + d, 0, bottomY()); }, { passive: false });
  addEventListener('keydown', (e) => { if (typing(e) || game.on || e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] || (e.key === ' ' && !e.target.closest('button,a') ? (e.shiftKey ? -1 : 1) : 0); if (d) { e.preventDefault(); lightsOn(); chat.hide(); step(d); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); toBeat(e.key === 'Home' ? 0 : LAST); } });
  addEventListener('pointerdown', () => { if (glide.on && !glide.len) glide.on = false; });
}
addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey) return; const el = document.getElementById(a.hash.slice(1)); if (!el) return; e.preventDefault(); lightsOn(); chat.hide(); travel(el); try { history.pushState(null, '', a.hash); } catch { /* sandboxed */ } });
$('#prev').addEventListener('click', () => step(-1)); $('#next').addEventListener('click', () => step(1));
function glideStep(dt) {
  if (!glide.on) { // left between two scenes: carry on to the next one, or fall back
    if (booted && !calm.matches && now.e > 0 && !touching && performance.now() - poked > (fine.matches ? 120 : 240) && !document.querySelector('dialog[open]')) { const on = now.dir > 0 ? now.e > .10 : now.e > .90, a = beats[now.i], b = beats[now.i + 1], y = on ? (b.z > 1e8 ? bottomY() : b.a + (b.z - b.a) * .5) : a.i ? a.z - (a.z - a.a) * .5 : 0; goTo(y, clamp(.45 + Math.abs(y - scrollY) / H * 1.5, .5, 1.5)); }
    return;
  }
  dt = Math.min(dt, glide.len ? .25 : .05); if (Math.abs(scrollY - glide.y) > 3) { glide.on = false; return; }      // someone else moved the page, so let them
  if (glide.len) { glide.t += dt / glide.len; const k = clamp(glide.t); glide.y = mix(glide.from, glide.to, k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2); if (k >= 1) glide.on = false; } else { glide.y = damp(glide.y, glide.to, glide.k, dt); if (Math.abs(glide.to - glide.y) < .6) { glide.y = glide.to; glide.on = false; } }
  scrollTo({ top: glide.y, behavior: 'instant' }); stir = performance.now();
}

// ------------------------------------------------------------ pointer
const ptr = { px: innerWidth / 2, py: innerHeight * .4, x: 0, y: 0, nx: 0, ny: 0 };
for (const k of ['pointermove', 'pointerdown']) addEventListener(k, (e) => { ptr.px = e.clientX; ptr.py = e.clientY; if (night) { const r = $('.secret').getBoundingClientRect(); root.style.setProperty('--mx', (e.clientX - r.left) + 'px'); root.style.setProperty('--my', (e.clientY - r.top) + 'px'); } }, { passive: true });
$$('button,.btn').forEach((b) => b.addEventListener('pointerenter', (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', e.clientX - r.left + 'px'); b.style.setProperty('--y', e.clientY - r.top + 'px'); }));
$$('[data-magnet]').forEach((b) => {
  b.addEventListener('pointermove', (e) => { if (!fine.matches || calm.matches) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px,${(e.clientY - r.top - r.height / 2) * .34}px)`; });
  b.addEventListener('pointerleave', () => { b.style.transform = ''; });
});
// ------------------------------------------------------------ sound, only after a press
let ac;
const audio = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); } catch { ac = null; } return ac; };
function blip(f, wait, len, g = .12, type = 'sine') { if (!ac) return; const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
const tick = (on) => { if (!audio()) return; blip(2100, 0, .03, .08, 'square'); blip(on ? 900 : 700, .09, .05, .1, 'triangle'); };
// Rubble, motors, and a voice made from a buzz pushed through the resonances of a horn.
let hiss; const noise = (len, at = 0) => { if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = ac.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(ac.currentTime + at); n.stop(ac.currentTime + at + len); return n; };
const swell = (peak, up, len, at = 0) => { const v = ac.createGain(), t = ac.currentTime + at; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(peak, t + up); v.gain.exponentialRampToValueAtTime(.0001, t + len); return v; }, tuned = (type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
function crash() { if (!ac) return; noise(1.6).connect(tuned('lowpass', 420, .7)).connect(swell(.55, .008, 1.5)).connect(ac.destination); noise(.5).connect(tuned('bandpass', 1900, .8)).connect(swell(.2, .004, .4)).connect(ac.destination); blip(46, 0, .9, .4); for (let i = 0; i < 12; i++) blip(300 + Math.random() * 900, .25 + Math.random() * 1.1, .05, .02, 'triangle'); }
function roar(len) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), out = swell(.16, .09, len), mix = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.setValueAtTime(128, t); o.frequency.linearRampToValueAtTime(171, t + len * .3); o.frequency.linearRampToValueAtTime(92, t + len); o2.frequency.setValueAtTime(131.5, t); o2.frequency.linearRampToValueAtTime(162, t + len * .35); o2.frequency.linearRampToValueAtTime(71, t + len); const w = ac.createOscillator(), wg = ac.createGain(); w.frequency.value = 27; wg.gain.value = 22; w.connect(wg); wg.connect(o.frequency); wg.connect(o2.frequency); o.connect(mix); o2.connect(mix); noise(len).connect(tuned('bandpass', 1500, .6)).connect(mix); for (const [f, q, g] of [[780, 7, 1], [1260, 9, .7], [2700, 9, .4]]) { const v = ac.createGain(); v.gain.value = g; mix.connect(tuned('bandpass', f, q)).connect(v).connect(out); } out.connect(ac.destination); for (const x of [o, o2, w]) { x.start(t); x.stop(t + len); } }
function servo(far) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), v = swell(.02 + Math.min(.03, far * .05), .015, .16 + far * .12); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(310 + far * 160, t + .07); o.frequency.linearRampToValueAtTime(190, t + .16 + far * .1); o.connect(tuned('bandpass', 1400, 2)).connect(v).connect(ac.destination); o.start(t); o.stop(t + .4); blip(2400, .12 + far * .1, .02, .012, 'square'); }
const bell = () => { if (!audio()) return; for (const s of [0, 1.2]) for (let i = 0; i < 17; i++) blip(i % 2 ? 1180 : 1480, s + i * .05, .16, .045); };
const clang = (i) => { blip(96 + i * 9, 0, .5, .16, 'triangle'); blip(1240 + i * 90, 0, .16, .025); blip(2870 + i * 140, .005, .3, .014); film?.hit(.5); film?.jolt(.8); };
const shatter = () => { if (!ac) return; crash(); for (let i = 0; i < 26; i++) blip(2200 + Math.random() * 5200, Math.random() * .9, .12 + Math.random() * .2, .02); };

// ------------------------------------------------------------ its voice, and the talk you can have with it
const voice = makeVoice(audio), speaker = $('#speaker'), face = { ...MOOD.cold }; let talkK = 0, saidAt = -1, stale = false;
voice.onchange = (on) => { speaker.setAttribute('aria-pressed', on); $('span', speaker).textContent = speaker.title = on ? 'Voice on' : 'Voice off'; root.classList.toggle('voiced', on); stale = true; if (on && booted && !intro.on && !cine.on && !chat.open && now.text >= 0) voice.scene(beats[now.text].name); };
speaker.addEventListener('click', () => voice.set(!voice.on));
const chat = makeChat({ voice, lightsOn: () => lightsOn(), toBeat: (n) => toBeat(n), film: () => film }); chat.lines(LINES);
// ------------------------------------------------------------ things it holds
const things = {}, order = [];
function thing(name, make, opt = {}) { const s = { name, make, opt, obj: null, yaw: 0, vyaw: 0, state: 'wait', a: 0, el: { addEventListener() {} } }; things[name] = s; order.push(s); return s; }
async function warm(obj) { try { const jobs = [renderer.compileAsync(obj, camera, scene)], tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(probe); jobs.push(renderer.compileAsync(obj, camera, scene)); renderer.setRenderTarget(null); renderer.toneMapping = tm; await Promise.race([Promise.all(jobs), new Promise((ok) => setTimeout(ok, 6000))]); } catch { /* it will compile when first drawn */ } }
const probe = renderer && new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
async function wake(s) { if (s.state !== 'wait') return; s.state = 'loading'; try { s.obj = await s.make(); Object.assign(s.obj, s.opt.props || {}); s.holder = new THREE.Group(); s.spin = new THREE.Group(); s.spin.add(s.obj.group); s.holder.add(s.spin); s.holder.visible = false; s.obj.group.traverse((o) => { o.castShadow = o.receiveShadow = false; }); scene.add(s.holder); await warm(s.holder); s.state = 'ready'; s.opt.ready?.(s.obj); } catch (e) { s.state = 'failed'; console.error(e); } }

const lockStage = thing('lock', O.lock, { onTap: () => turnBtn.click() }), turnBtn = $('#turn'); let heroTurn = 0, zoom = 0;
function turned(v) { heroTurn = v; turnBtn.textContent = v ? 'Lock it again' : 'Turn the key'; }
turnBtn.addEventListener('click', () => { turned(heroTurn ? 0 : 1); audio(); tick(heroTurn); });
const NOTES = [74, 77, 81, 84, 88, 91].map((n) => 440 * 2 ** ((n - 69) / 12)), chime = (f, wait = 0, g = .09) => { blip(f, wait, .9, g); blip(f * 2.76, wait, .22, g * .25); };
const picker = $('#picker'), pickSay = $('#pick-say'), pickTime = $('#pick-time'), pickSet = $('#pick-set'), pickAgain = $('#pick-again'), pickCopy = $('#pick-copy');
const best = (v) => { try { if (v) localStorage.setItem('lock-best', v); return +localStorage.getItem('lock-best') || 0; } catch { return 0; } };
const game = { on: false, won: false, i: 0, t0: 0, miss: 0, ph: 0, wait: 0, time: 0 };
function startGame() {
  const st = lockStage?.obj?.state; if (!st) return; lightsOn(); audio(); toBeat('lock');
  Object.assign(game, { on: true, won: false, i: 0, t0: performance.now(), miss: 0, ph: -1.2, wait: .9 }); st.game = { i: 0, y: .28, set: [] };
  root.classList.add('picking'); picker.hidden = false; pickSet.hidden = false; pickAgain.hidden = pickCopy.hidden = true;
  pickSay.textContent = fine.matches ? 'Press Space when the glowing pin reaches the line.' : 'Tap when the glowing pin reaches the line.'; pickSet.focus({ preventScroll: true });
}
function stopGame() { if (!game.on) return; game.on = false; const st = lockStage?.obj?.state; if (st) { st.game = null; st.slide = 5.4; } root.classList.remove('picking'); picker.hidden = true; turned(game.won ? 1 : 0); }
function setPin() {
  const st = lockStage?.obj?.state, g = st?.game; if (!game.on || game.won || !g || game.wait > 0) return;
  const off = g.y - .7;
  if (Math.abs(off) > .115) { game.miss++; game.wait = .35; game.ph = -1.2; blip(150, 0, .16, .16, 'triangle'); pickSay.textContent = off < 0 ? 'Too low. Try that pin again.' : 'Too high. Try that pin again.'; return; }
  g.set[g.i] = true; chime(NOTES[g.i]); blip(2300, 0, .03, .06, 'square'); g.i++; game.i++; game.wait = .28; game.ph = -1.2;
  if (g.i < 6) { pickSay.textContent = `${g.i} of 6 set.`; return; }
  game.won = true; game.time = (performance.now() - game.t0) / 1000; const was = best(), rec = !was || game.time < was; if (rec) best(game.time.toFixed(1));
  tick(1); NOTES.forEach((f, i) => chime(f, .25 + i * .06, .06)); pickSet.hidden = true; pickAgain.hidden = pickCopy.hidden = false;
  const m = game.miss === 0 ? 'no misses' : game.miss === 1 ? '1 miss' : `${game.miss} misses`;
  pickSay.textContent = `Open in ${game.time.toFixed(1)} seconds, ${m}. ${rec ? (was ? 'Your best yet.' : 'That is your time to beat.') : `Your best is ${was} seconds.`}`; pickTime.textContent = game.time.toFixed(1); more.found?.('lock'); pickAgain.focus({ preventScroll: true });
}
function playGame(dt) {
  const g = lockStage?.obj?.state.game; if (!game.on || !g) return;
  if (performance.now() - game.t0 > 1500 && beats[now.i].name !== 'lock') return stopGame();
  if (game.won) return;
  pickTime.textContent = ((performance.now() - game.t0) / 1000).toFixed(1);
  game.wait = Math.max(0, game.wait - dt); if (!game.wait) game.ph += dt * Math.PI * 2 / (2.5 - .15 * g.i); g.y = .63 + .35 * Math.sin(game.ph);
}
if (lockStage) {
  $('#pick').addEventListener('click', startGame); pickAgain.addEventListener('click', startGame); $('#pick-stop').addEventListener('click', () => { stopGame(); $('#pick').focus({ preventScroll: true }); });
  addEventListener('pointerdown', (e) => { if (game.on && !game.won && !e.target.closest('header,dialog,#dock,#picker,#pick')) { e.preventDefault(); setPin(); } });
  addEventListener('keydown', (e) => { if (!game.on || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') return stopGame(); if ((e.key === ' ' || e.key === 'Enter') && !game.won && !e.target.closest?.('#pick-stop,#pick-copy,header,#dock')) { e.preventDefault(); if (!e.repeat) setPin(); } });
  pickCopy.addEventListener('click', async () => { const t = `I picked Veera Siva Abhishek's glass lock in ${game.time.toFixed(1)} seconds. Can you beat that? ${location.origin + location.pathname}`; try { await navigator.clipboard.writeText(t); pickCopy.textContent = 'Copied'; } catch { pickCopy.textContent = 'Copy failed'; } setTimeout(() => { pickCopy.textContent = 'Copy my time'; }, 1800); });
}
// ------------------------------------------------------------ the eight projects, and what each one does when you press it
const THING = { neuroqueue: 'brain', redline: 'phone', assistant: 'envelope', pocketful: 'coin', ghost: 'ghost', virus: 'virus', cyberlock: 'padlock' }, say = (id, text) => { $(`#${id} .said`).textContent = text; };
let askGate;
{ // AstraGate
  const s = thing('gate', O.gate, { demo: (o) => { if (!busy) o.send('allow'); } }), box = $('#astragate .ask'), judge = $('#astragate .judge');
  const lines = { allow: 'Allowed. A rule covers this request, so the gate opens.', hold: 'Held. This one waits until a person decides.', block: 'Blocked. A rule forbids sending customer data outside.', none: 'Blocked. No rule mentions this tool, and no rule means no.' };
  let busy = false;
  const ask = (r, b, line) => {
    if (busy) return; $$('[data-req]', box).forEach((x) => x.setAttribute('aria-pressed', x === b)); judge.hidden = true;
    const show = () => { say('astragate', line || lines[r]); if (r === 'hold') judge.hidden = false; busy = false; };
    if (!s?.obj) return show();
    busy = true; say('astragate', 'Checking the request…'); s.obj.send(r === 'none' ? 'block' : r, show);
  };
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-req]'); if (b) ask(b.dataset.req, b); });
  askGate = ask;
  judge.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const ok = b.value === 'yes'; judge.hidden = true;
    const show = () => say('astragate', ok ? 'Approved by a person. The gate opens, and the decision is logged.' : 'Refused by a person. The gate stays shut.');
    s?.obj ? s.obj.answer(ok, show) : show();
  });
}
const toggle = (id, make, prop, on, off, said, extra = {}) => {
  const b = $(`#${id} .act`); let v = false;
  const go = () => { v = !v; if (s?.obj) { s.obj[prop] = v; if (v) extra.go?.(s.obj); } b.textContent = v ? off : on; say(id, v ? said : ''); extra.sound?.(v); };
  const s = thing(THING[id], make, { beat: id, onTap: go, demo: extra.demo || ((o) => { o[prop] = true; setTimeout(() => { if (!v) o[prop] = false; }, 1900); }) }); b.addEventListener('click', go); return s;
};
const poke = (id, make, fn, said, sound) => {
  const b = $(`#${id} .act`); let n = 0;
  const go = () => { s?.obj?.[fn](); const dark = night && more.inTheDark?.(id); say(id, dark || said[n++ % said.length]); sound?.(); };
  const s = thing(THING[id], make, { beat: id, onTap: go, demo: (o) => o[fn]() }); b.addEventListener('click', go); return s;
};
toggle('neuroqueue', O.brain, 'open', 'Fan out the slices', 'Put it back together', 'The slices with the marked patch lift out first, the way an urgent scan jumps the queue.');
poke('redline', O.phone, 'ring', ['Helpdesk here. We need to reset your password. Hang up?', 'Fraud department calling. Please read out your code. Hang up?', 'It is the director’s office, and it is urgent. Hang up?'], bell);
toggle('assistant', O.envelope, 'sealed', 'Approve the email', 'Take it back', 'Approved by a person, so it can be sent.', { sound: tick });
poke('pocketful', O.coin, 'hit', ['Still in one piece.', 'Not a scratch.', 'Try again. The breaker agent did.'], () => { if (audio()) { blip(1900, .42, .9, .07); blip(2850, .42, .6, .04); } });
poke('ghost', O.ghost, 'boo', ['Boo.', 'It only haunts systems it has permission to test.', 'Boo, again.']);
poke('virus', O.virus, 'talk', ['Listening…', 'A good microphone never makes up an answer.', 'Listening…'], () => film?.say(1.8));
toggle('cyberlock', O.padlock, 'open', 'Click the phishing link', 'Take the training', 'Hooked. In CyberLock the admin sees the click and assigns training straight away.', { go: (o) => o.tug(), sound: tick, demo: (o) => o.tug() });
// ------------------------------------------------------------ the index: point at a name and that thing appears in its hand
const picks = $$('#work li'), PICKS = ['gate', 'brain', 'phone', 'envelope', 'coin', 'ghost', 'virus', 'padlock']; let picked = 0, auto = 0;
const choosePick = (i) => { picked = i; picks.forEach((li, k) => li.classList.toggle('on', k === i)); }; choosePick(0);
picks.forEach((li, i) => { li.addEventListener('pointerenter', () => { choosePick(i); auto = -6; }); $('a', li).addEventListener('focus', () => { choosePick(i); auto = -6; }); });

// ------------------------------------------------------------ findings, experience, certificates
const bugEls = $$('.bugs li'); let bug = 0, bugAuto = 0; ['scarab', 'stag', 'long'].forEach((k, n) => thing('amber' + n, async () => { const o = await O.beetle(k, n); o.group.traverse((m) => { if (m.material?.transmission > 0) { m.material = m.material.clone(); m.material.emissive.set(0xff5206); m.material.emissiveIntensity = .08; } }); return o; }, { demo: (o) => { o.hover = true; } }));
const chooseBug = (i) => { bug = i; bugEls.forEach((li, k) => li.classList.toggle('on', k === i)); }; chooseBug(0);
bugEls.forEach((li, i) => { for (const k of ['pointerenter', 'focus', 'click']) li.addEventListener(k, () => { chooseBug(i); bugAuto = -9; }); });
const jobs = $$('[data-month]'); thing('dial', O.dial);
{
  const rows = $$('#keys-list li'), shapes = ['shield', 'hexa', 'round', 'square', 'clover', 'tri', 'oval', 'ring', 'round', 'hexa']; let pick = 0, acc = 0;
  const choose = (i) => { pick = (i + rows.length) % rows.length; rows.forEach((r, k) => { r.classList.toggle('on', k === pick); $('button', r).setAttribute('aria-pressed', k === pick); }); if (s?.obj) s.obj.pick = pick; };
  const s = thing('ring', () => O.keyring(rows.map((_, i) => ({ shape: shapes[i], dark: i % 2 }))), { onDrag: (d) => { acc += d; if (Math.abs(acc) > 46) { choose(pick - Math.sign(acc)); acc = 0; } }, onTap: () => choose(pick + 1), demo: (o) => { [5, 2, 0].forEach((k, i) => setTimeout(() => { if (pick === 0) o.pick = k; }, i * 380)); } });
  rows.forEach((r, i) => { $('button', r).addEventListener('click', () => choose(i)); if (fine.matches) r.addEventListener('pointerenter', () => choose(i)); }); choose(0);
}

// ------------------------------------------------------------ press or drag on the picture itself
const grab = { on: false, x: 0, moved: 0, s: null }, mainThing = () => { const n = Object.keys(shotOf(now.i).things)[0]; return n === 'pick' ? null : n === 'amber0' ? things['amber' + bug] : things[n]; };
addEventListener('pointerdown', (e) => { if (!booted || game.on || e.pointerType === 'touch' || e.target.closest('a,button,input,label,dialog,header,li,nav')) return; grab.s = now.e < .05 ? mainThing() : null; grab.on = true; grab.x = e.clientX; grab.moved = 0; });
addEventListener('pointermove', (e) => { if (!grab.on) return; const d = e.clientX - grab.x; grab.x = e.clientX; grab.moved += Math.abs(d); if (grab.s) { grab.s.vyaw = d * .7; grab.s.yaw += d * .011; grab.s.opt.onDrag?.(d); } });
addEventListener('pointerup', () => { if (!grab.on) return; grab.on = false; if (grab.moved < 6) { grab.s ? grab.s.opt.onTap?.() : film?.jolt(1); } });

// ------------------------------------------------------------ words that arrive scrambled, and numbers that count
const SOUP = '01#%&?/<>=+*xXkKzZ47';
function decode(el, i) {
  const word = el.dataset.word ||= el.textContent, box = el.parentNode, t0 = performance.now() + i * 70, len = 420 + word.length * 45; box.style.width = box.getBoundingClientRect().width + 'px'; el.style.whiteSpace = 'nowrap'; let last = 0;
  const step = (t) => { const k = clamp((t - t0) / len), done = Math.floor(k * (word.length + .99)); if (k >= 1) { el.textContent = word; box.style.width = ''; return; } if (t - last > 38) { last = t; el.textContent = word.slice(0, done) + [...word.slice(done)].map(() => SOUP[Math.random() * SOUP.length | 0]).join(''); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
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
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', links.classList.toggle('open'))); links.addEventListener('click', (e) => { if (e.target.closest('a')) shut(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
function setNight(v) { lightsOn(); night = v; root.classList.toggle('night', v); if (audio()) { blip(v ? 420 : 640, 0, .05, .12, 'square'); blip(v ? 300 : 900, .05, .04, .07, 'triangle'); } }

// ------------------------------------------------------------ the opening: it breaks your screen from the inside
// A voice behind the glass, three blows, a silence, and it is through. Sound, captions, jaw and picture all follow the clock in breakdata.js.
const P = new THREE.Vector3(), intro = { on: !!renderer && !calm.matches && (!location.hash || location.hash === '#debug') && scrollY < 40, t: 0, marks: 0, line: null }, again = $('#again'), IN = BREAK.end, [H1, H2, H3, H4, H5] = BREAK.hits.map((h) => h[0]), BU = BREAK.burst;
const KEYS = [[0, 'far'], [1.3, 'far'], [2.15, 'face'], [H1 - .50, 'face'], [H1 - .17, 'coilL'], [H1, 'slap'], [H1 + .40, 'slap'], [H1 + .85, 'glare'], [H2 - .34, 'glare'], [H2 - .15, 'coilR'], [H2, 'hitR'], [H2 + .28, 'hitR'], [H3 - .18, 'coilL'], [H3, 'hitL'], [H3 + .26, 'hitL'], [H4 - .18, 'coilR'], [H4, 'hitR'], [H4 + .34, 'hitR'], [H4 + .95, 'push'], [H5 - .36, 'push'], [H5 - .15, 'coilB'], [H5, 'hitB'], [H5 + .42, 'hitB'], [H5 + 1.15, 'still'], [BU - .36, 'still'], [BU - .13, 'coilB'], [BU, 'hitB'], [BU + .50, 'through'], [BU + 1.30, 'roar'], [BU + 1.85, 'roar'], [BU + 2.12, 'lunge'], [BU + 2.70, 'lunge'], [IN, null]];
if (intro.on) root.classList.add('opening');
cine.unlock = () => { audio(); voice.unlock(); tape.load(); }; cine.done = (cut) => { stir = performance.now(); if (cine.heard) { cine.unlock(); if (ac) voice.set(true); } if (cut) lightsOn(); else intro.since = 0; };
// The recording of the break. It can join late, be switched off and on, and it is the clock while it runs.
const tape = { buf: null, src: null, want: null, at: 0,
  load() { if (ac) tape.want ||= bring('voice/break.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((b) => { tape.buf = b; }).catch(() => { tape.want = null; }); },
  play(t) { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = tape.buf; g.gain.value = .68; n.connect(g).connect(ac.destination); n.start(0, t); tape.at = ac.currentTime - t; tape.src = { n, g }; n.onended = () => { if (tape.src?.n === n) tape.src = null; }; },
  stop(fade = .12) { const s = tape.src; tape.src = null; if (s) { s.g.gain.setTargetAtTime(0, ac.currentTime, fade); s.n.stop(ac.currentTime + fade * 6); } },
};
const breakRow = $('#break-row'), breakSound = $('#break-sound'); $('#break-skip').addEventListener('click', () => lightsOn()); breakSound.addEventListener('click', () => { audio(); voice.set(!voice.on); tape.load(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && intro.on && !cine.on && intro.t > 0) lightsOn(); });
function lightsOn() { if (cine.on) return cine.stop(true); if (!intro.on) return; if (intro.t < IN) tape.stop(); intro.on = false; intro.line = null; voice.caption(); root.classList.remove('opening'); kept('seen', 1); film?.glass.reset(); }
function strike(hand) { if (hand === 'B') { film.hold('L', 11, 0, 0, P); const q = P.clone(); film.hold('R', 11, 0, 0, P); P.lerp(q, .5); } else film.hold(hand, 11, 0, 0, P); P.project(camera); P.applyMatrix4(camera.projectionMatrixInverse).multiplyScalar(-10 / P.z / film.glass.m.scale.x); const w = .62 * (W / H) / (1.15 * Math.max(1, W / H * .62)); return [clamp(P.x, -w, w), clamp(P.y, -.55, .55)]; }
function playIntro(dt) {
  intro.since ||= performance.now(); tape.load(); if (voice.on && ac && tape.buf && !tape.src && intro.t < IN) tape.play(intro.t); else if (!voice.on && tape.src) tape.stop(.03);
  const q = tape.src && ac.state === 'running' ? ac.currentTime - tape.at : -1; intro.t = q > intro.t ? q : q > intro.t - .2 ? intro.t : intro.t + dt; const t = intro.t, G = film.glass; if (breakSound.dataset.on !== String(voice.on)) { breakSound.dataset.on = voice.on; breakSound.textContent = voice.on ? 'Sound off' : 'Sound on'; }
  for (; intro.marks < BREAK.hits.length && t >= BREAK.hits[intro.marks][0]; intro.marks++) { const [at, hand, size] = BREAK.hits[intro.marks], [x, y] = strike(hand); if (hand === 'B') { G.blow(at, x, y, .62); G.web(at, x, y); } else G.blow(at, x, y, size); film.hit(1 + size); film.jolt(1 + size); if (intro.marks === 3) voice.ahead('hero'); }
  if (intro.marks === 5 && t >= BU) { intro.marks = 6; G.burst(BU); film.hit(3); film.jolt(2.4); } if (intro.marks === 6 && t >= BU + 1.95) { intro.marks = 7; film.hit(1.6); nameEl.classList.remove('smash'); void nameEl.offsetWidth; nameEl.classList.add('smash'); }
  if (t > H4 + .9 && t < H5 - .3) film.hit(.30 + .12 * Math.sin(t * 9)); G.update(t, (renderer?.domElement.height || H) / 1080 * 3);
  const say = BREAK.say.find((s) => t >= s[0] && t < s[1]) || null; breakRow.classList.toggle('gone', t > BU + 1.9); if (say !== intro.line) { intro.line = say; if (say) voice.caption(say[3] ? 'R' : 'H', say[2]); else voice.caption(); }
  if (t > IN || performance.now() - intro.since > (IN + 9) * 1000) lightsOn();
  let k = 0; while (k < KEYS.length - 2 && t > KEYS[k + 1][0]) k++; const [t0, a] = KEYS[k], [t1, b] = KEYS[k + 1], get = (n) => { const s = n ? OPEN[n] : TOUR.hero; return tall ? s.tall : s; }, e = clamp((t - t0) / (t1 - t0)), hard = /^hit|slap/.test(b || ''); return { a: get(a), b: get(b), e: hard ? e ** 3 : /roar|lunge/.test(b || '') ? 1 - (1 - e) ** 3 : soft(e), stiff: t < BU ? (k > 3 ? 3.6 : 1.6) : t < IN - .8 ? 2.2 : 1 };
}
again.addEventListener('click', () => { audio(); voice.stop(); voice.told.delete('hero'); toBeat(0); tape.stop(); film.glass.reset(); Object.assign(intro, { on: true, t: 0, marks: 0, since: 0, line: null }); root.classList.add('opening'); cine.play(); });

// ------------------------------------------------------------ frame
const clock = { last: performance.now(), seen: performance.now(), t: 0 }, aimAt = new THREE.Vector3(), countEl = $('.count'), countB = $('.count b'); let beat = 0, lastY = scrollY, vel = 0, pickK = 0;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden || cine.on) { clock.last = clock.seen = t; return; }
  const idle = booted && t - stir > 6000 && !intro.on && !game.on && !chat.open && !voice.busy, due = govern.due((t - clock.seen) / 1000, idle); clock.seen = t; if (!due) return;
  const raw = (t - clock.last) / 1000; clock.last = t; advance(raw, Math.min(raw, .05), true); if (booted) govern.drawn(raw, idle);
}
function advance(raw, dt, draw) {
  if (stale) { stale = false; resize(); } clock.t += dt; if (!booted) return;
  glideStep(raw); const y = scrollY, moved = y - lastY; if (Math.abs(moved) > .5) now.dir = Math.sign(moved); vel = damp(vel, clamp(moved / Math.max(raw, .008) / 1400, -2.5, 2.5), 9, dt); lastY = y; now.y = y; Object.assign(now, place(y));
  ptr.nx = damp(ptr.nx, ptr.px / W * 2 - 1, 6, dt); ptr.ny = damp(ptr.ny, ptr.py / H * 2 - 1, 6, dt); ptr.x = ptr.px / W * 2 - 1; ptr.y = 1 - ptr.py / H * 2;
  const still = calm.matches, open = intro.on ? playIntro(Math.min(raw, .1)) : null, i = now.i, e = still ? (now.e > .5 ? 1 : 0) : soft(now.e);
  showText(open ? (intro.t > BU + 2 ? 0 : -1) : now.e < .16 ? i : now.e > .80 ? i + 1 : -1); const at = open || chat.open ? -2 : now.text; if (at !== saidAt) { if (at >= 0 && saidAt !== at) { voice.scene(beats[at].name); if (at < LAST) voice.ahead(beats[at + 1].name); } else if (at === -1 && !chat.open) voice.leave(); saidAt = at; } again.classList.toggle('off', !!open || now.text !== 0 || chat.open); again.hidden = false;
  bigs.forEach((c, k) => c.classList.toggle('on', k === now.text));
  // ---- which two scenes, and how far between them
  let a = shotOf(i), b = i < LAST ? shotOf(i + 1) : a, k = e, stiff = 1; if (open) { a = open.a; b = open.b; k = open.e; stiff = open.stiff; }
  const close = game.on ? 1 : 0; zoom = still ? close : damp(zoom, close, 4, dt); if (Math.abs(zoom - close) < .003) zoom = close; playGame(dt); if (zoom > 0 && !open) { a = k > .5 ? b : a; b = tall ? PICK.tall : PICK; k = soft(zoom); }
  talkK = still ? +chat.open : damp(talkK, chat.open ? 1 : 0, chat.open ? 3.4 : 5, dt); if (talkK < .002) talkK = 0; if (talkK > 0 && !open) { const T = tall ? TALK.tall : TALK, m = MOOD[chat.thinking ? 'think' : chat.mood] || MOOD.cold; for (const n in face) face[n] = still ? m[n] : damp(face[n], m[n], 5, dt); a = k > .5 ? b : a; k = soft(talkK); b = { ...T, brow: face.brow, up: face.up, open: face.open, fire: face.fire, glow: face.glow, lean: face.lean, cm: T.cm * face.zoom, head: [0, 0, face.tilt] }; }
  const lead = k > .5 ? b : a, aimN = lead.aim === 'pick' ? PICKS[picked] : lead.aim, aim = aimN && things[aimN]?.pos ? aimAt.copy(things[aimN].pos) : null;
  film.update({ a, b, e: k, via: open || zoom > 0 || talkK > 0 ? null : b.via, voice: still ? 0 : open ? +(JAW[intro.t * 30 | 0] || 0) / 9 : voice.level(dt), loud: open ? intro.t > H2 - .1 : voice.mood === 'rage' || voice.mood === 'angry', dt, t: clock.t, still, ptr, W, H, aim, aimed: lead.aimed, stiff, drift: y / H * 14, sway: sway = open || still ? 0 : damp(sway, now.q || 0, 9, dt) });
  // ---- the index deals through the projects until someone points at one
  if (beats[i].name === 'index' && now.e < .1) { auto += dt; if (auto > 2.1 && !still) { auto = 0; choosePick((picked + 1) % 8); } } if (beats[i].name === 'eyes' && now.e < .1) { bugAuto += dt; if (bugAuto > 4.2 && !still) { bugAuto = 0; chooseBug((bug + 1) % 3); } }
  // ---- things
  const ta = a.things || {}, tb = b.things || {}, st = lockStage.obj?.state; for (const s of order) {
    let A = ta[s.name], B = tb[s.name], ka = 1 - smooth(k * 2.1), kb = smooth(k * 2.1 - 1.1); if (PICKS.includes(s.name)) { const on = PICKS[picked] === s.name; if (ta.pick && on) A = ta.pick; if (tb.pick && on && !B) B = tb.pick; if (tb.pick && !on && !B) B = null; }
    if (/^amber/.test(s.name)) { const n = +s.name[5], q = `amber${(n - bug + 3) % 3}`; if (ta.amber0) A = ta[q]; if (tb.amber0) B = tb[q]; }
    const want = A && B ? 1 : A ? ka : B ? kb : 0; s.a = still ? want : damp(s.a, want, want > s.a ? 9 : 14, dt); if (s.state === 'wait' && (A || B)) wake(s); if (s.state !== 'ready') continue; const show = s.a > .004; s.holder.visible = show; if (!show) { s.dwell = 0; s.pos = null; continue; }
    const put = (T, out) => (T.hold ? film.hold(T.hold, T.along, T.up, T.side || 0, out) : out.set(...T.at)), T = A || B || s.last; if (!T) continue; s.last = T; put(T, P); let cm = T.cm, rot = T.rot || [0, 0, 0]; if (A && B && A !== B) { const q = put(B, new THREE.Vector3()); P.lerp(q, k); cm = mix(A.cm, B.cm, k); const rb = B.rot || [0, 0, 0]; rot = rot.map((v, n) => mix(v, rb[n], k)); }
    if (/^amber/.test(s.name) && !still) { s.spot ||= P.clone(); s.spot.lerp(P, 1 - Math.exp(-6 * dt)); P.copy(s.spot); }
    (s.pos ||= new THREE.Vector3()).copy(P); const [w, h] = s.obj.size, scale = cm / h * smooth(s.a); s.holder.position.copy(P); s.holder.position.y -= (1 - s.a) * 9; s.holder.scale.setScalar(Math.max(.0001, scale)); s.holder.rotation.set(rot[0], rot[1] + (1 - s.a) * 2.2 * (B && !A ? 1 : -1), rot[2]);
    if (!(grab.on && grab.s === s)) { s.vyaw = damp(s.vyaw, 0, 3, dt); s.yaw = damp(s.yaw + s.vyaw * dt, Math.round(s.yaw / 6.2832) * 6.2832, 1.4, dt); }
    if (!s.shown && !still && s.opt.demo && s.a > .97 && now.e < .02 && !ta.pick) { s.dwell = (s.dwell || 0) + dt; if (s.dwell > .5) { s.shown = true; s.opt.demo(s.obj); } }
    if (s.name === 'dial') s.obj.month = +jobs[clamp((now.e > .5 ? i + 1 : i) - beats.findIndex((q) => q.name === 'job1'), 0, 2)].dataset.month; if (s.name === 'lock' && st) { st.burstTo = 0; st.spin = 0; st.roam = 0; if (game.on) { st.slideTo = 5.4; st.turnTo = game.won ? 1 : 0; } else { st.slideTo = 0; st.turnTo = heroTurn; } } if (/^amber/.test(s.name)) s.obj.hover = +s.name[5] === bug;
    s.obj.update({ t: clock.t, dt, p: 0, mx: still ? 0 : ptr.nx, my: still ? 0 : ptr.ny, vel: still ? 0 : vel, yaw: s.yaw, still, near: true, px: quality });
  }
  // ---- the dial fills as you stay with it: eighteen caught at first, then all twenty-six
  { const di = beats.findIndex((q) => q.name === 'dial'), on = now.text === di; dialT = on ? dialT + Math.min(raw, .3) : 0; const n = still ? 26 : on ? Math.min(26, Math.min(18, dialT * 22) + Math.max(0, dialT - 2.1) * 9) : 0; film.S.count = n; film.dial.u.uN.value = damp(film.dial.u.uN.value, n, 12, dt); countB.textContent = Math.round(n); countEl.style.opacity = on ? 1 : 0; film.dial.m.scale.setScalar(12 * (.6 + .4 * film.S.dial)); if (film.S.dial > .01) { film.dial.m.position.set(-1.2, -4.9, 26.6); film.dial.m.quaternion.copy(camera.quaternion); P.copy(film.dial.m.position).project(camera); countEl.style.transform = `translate(${((P.x + 1) / 2 * W).toFixed(1)}px,${((1 - P.y) / 2 * H).toFixed(1)}px)`; } }
  // ---- lights off: the pointer is a torch
  nightK = still ? +night : damp(nightK, night ? 1 : 0, 7, dt); if (nightK > .003) { scene.environmentIntensity *= 1 - .95 * nightK; alive.uKey.value = mix(alive.uKey.value, 2.6, nightK); alive.uGlow.value *= 1 - .9 * nightK; alive.uRim.value *= 1 - .95 * nightK; P.set(ptr.x, ptr.y, .5).unproject(camera).sub(camera.position).normalize(); alive.uKeyAt.value.lerp(P.multiplyScalar(film.dist * .62).add(camera.position), nightK); film.back.material.uniforms.uAmt.value *= 1 - nightK; }
  if (!draw) return; renderer.holdGlass = Q.share && ++beat % 2 === 1; renderer.render(scene, camera);
}
let dialT = 0, sway = 0;
function resize() { W = innerWidth; H = innerHeight; if (renderer) { W = $('#gl').clientWidth || W; H = $('#gl').clientHeight || H; camera.aspect = W / H; camera.updateProjectionMatrix(); renderer.setPixelRatio(quality); renderer.setSize(W, H, false); } const i = now.i, e = now.e; measure(); fit(); if (booted && !root.classList.contains('flat')) { const b = beats[i]; if (e < .01) { const y = middle(b); if (Math.abs(place(scrollY).i - i) > 0) scrollTo({ top: y, behavior: 'instant' }); } } }
const govern = pacer(quality, Math.min(quality, Q.tier ? .8 : .7), (q) => { quality = q; renderer?.setPixelRatio(q); }); addEventListener('resize', () => { stale = true; });

const load = $('#load'), flat = () => { root.classList.remove('film', 'opening'); root.classList.add('flat'); beats.forEach((b) => b.el.classList.add('on')); again.hidden = true; load.textContent = ''; }; if (!renderer) voice.told.add('hero');
const more = extras({ $, $$, askGate, say, blip, audio, chime, NOTES, setNight, isNight: () => night, startGame, travel, has3d: !!renderer, lightsOn, meet: () => chat.show(), cheer: () => { film?.say(1.6); film?.jolt(2); } });
if (!renderer) flat();
else {
  root.classList.add('film'); resize(); beats[place(scrollY).i].el.classList.add('on'); now.text = place(scrollY).i; load.textContent = 'Waking the robot';
  const slow = setTimeout(() => { if (!booted) load.textContent = 'Still loading the 3D. You can scroll already.'; }, 9000);
  Promise.all([makeFilm({ scene, camera, calls: { servo, clang } }), document.fonts?.ready]).then(async ([f]) => {
    film = f; fit(); film.glass.warm(); film.glass.m.visible = true; film.bars.g.visible = true; await warm(scene); film.glass.reset(); clearTimeout(slow); if (location.hash.length > 1 && location.hash !== '#debug') { const el = document.getElementById(location.hash.slice(1)); if (el) { const b = beats.find((q) => q.sec === el); if (b) scrollTo({ top: middle(b), behavior: 'instant' }); } }
    booted = true; now.text = -2; root.classList.add('gl'); load.textContent = ''; clock.last = performance.now();
    const idle = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 900 }) : setTimeout(ok, 120))); await new Promise((ok) => setTimeout(ok, intro.on ? 5200 : 900)); for (const s of order) { await idle(); await wake(s); if (s === lockStage) turnBtn.disabled = $('#pick').disabled = false; }
  }).catch((e) => { console.error(e); renderer = null; flat(); });
  requestAnimationFrame(frame);
}
if (location.hash === '#debug') window.__site = { voice, chat, tape, THREE, scene, camera, renderer, things, order, beats, now, TOUR, OPEN, intro, game, glide, startGame, setPin, setNight, lightsOn, toBeat, choosePick, chooseBug, turned, judge: more.judge, Q, govern, alive, get film() { return film; }, get booted() { return booted; }, advance, wake, async at(n, sec = 1.5) { lightsOn(); const b = typeof n === 'number' ? beats[n] : beats.find((q) => q.name === n); glide.on = false; scrollTo({ top: middle(b), behavior: 'instant' }); Object.assign(now, place(scrollY)); for (const k of Object.keys(shotOf(b.i).things)) { const t = things[k === 'pick' ? PICKS[picked] : k]; if (t?.state === 'wait') await wake(t); } this.skip(sec); }, skip(sec) { for (let i = 0; i < sec * 30; i++) advance(1 / 30, 1 / 30, false); advance(1 / 60, 1 / 60, true); } };
