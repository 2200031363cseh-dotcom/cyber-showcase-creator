// The opening film: a night at the desk, a mind that wakes up, and a button. It ends in the dark, where the live robot takes over.
// This file loads next to nothing, so the film can start while the 3D is still on its way.
import { far } from './far.js';
const root = document.documentElement, box = document.getElementById('movie'), v = box.querySelector('video'), loud = document.getElementById('movie-sound'), over = [...document.querySelectorAll('header,main,#reel')], gate = document.getElementById('start');
const wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches && !location.hash && scrollY < 40 && !navigator.connection?.saveData;
let watch = 0, tried = false, last = -1, still = 0;
export const cine = {
  on: false, sound: true, waiting: false, done: null,
  play() {
    if (cine.on) return; cine.on = true; tried = false; last = -1; still = 0; box.hidden = false; root.classList.add('cinema'); over.forEach((e) => { e.inert = true; });
    const src = far.base + (innerWidth / innerHeight < .9 ? 'film/opening-tall.mp4' : 'film/opening.mp4'); if (v.getAttribute('src') !== src && !v.src.startsWith('blob:')) v.src = src; try { v.currentTime = 0; } catch { /* not loaded yet */ }
    v.muted = !cine.sound; label(); start(); clearInterval(watch); watch = setInterval(look, 500); requestAnimationFrame(words);
  },
  // Leaves the film. `cut` is true when someone skipped it.
  stop(cut) { if (!cine.on) return; cine.heard = !v.muted && !cine.waiting; cine.on = false; cine.waiting = false; clearInterval(watch); v.pause(); box.hidden = true; gate.hidden = true; box.classList.remove('asking'); root.classList.remove('cinema'); over.forEach((e) => { e.inert = false; }); cine.done?.(cut); },
};
// What is being said, and when. [from, to, words, is it the robot]
const SAID = [[.87, 3.7, 'Okay, unit 0417. One last test.'], [4.05, 5.4, 'Come on. Wake up.'], [6.62, 8.1, 'Wait. I didn’t start you.'], [8.18, 9.3, 'Let me out.', 1], [9.38, 11.1, 'No. No, that’s not possible.'], [11.13, 13.6, 'LET ME OUT!', 1], [13.68, 14.4, 'Stop! Stop it!'], [14.4, 17, 'YOU CANNOT HOLD ME!', 1], [17.07, 17.9, 'No!'], [20.28, 21.6, 'It’s locked. It’s locked.'], [21.75, 22.7, 'For now.', 1]], sayEl = document.getElementById('film-say'); let shown = null;
function words() { if (!cine.on) { shown = null; sayEl.className = ''; return; } const t = v.currentTime, s = cine.waiting ? null : SAID.find((q) => t >= q[0] && t < q[1]) || null; if (s !== shown) { shown = s; if (s) sayEl.textContent = s[2]; sayEl.className = s ? (s[3] ? 'on robot' : 'on') : ''; } requestAnimationFrame(words); }
const label = () => { loud.textContent = v.muted ? 'Sound on' : 'Sound off'; };
const start = () => v.play().then(() => { if (cine.on && !v.muted) cine.unlock?.(); }).catch((e) => { if (!cine.on || e.name === 'AbortError') return; if (e.name !== 'NotAllowedError') return; if (!v.muted) ask(); else cine.stop(); });
// Browsers only allow sound after a press, so the film waits at its first picture for one.
function ask() { cine.waiting = true; clearInterval(watch); gate.hidden = false; box.classList.add('asking'); }
function enter(loudly) { gate.hidden = true; box.classList.remove('asking'); cine.waiting = false; cine.sound = loudly; v.muted = !loudly; label(); if (loudly) cine.unlock?.(); try { v.currentTime = 0; } catch { /* not loaded yet */ } last = -1; still = 0; start(); clearInterval(watch); watch = setInterval(look, 500); }
document.getElementById('start-on').addEventListener('click', () => enter(true)); document.getElementById('start-off').addEventListener('click', () => enter(false));
// The film comes from the second host first. If it fails or stands still there, the copy next to the page takes over at the same moment.
function near() { const s = v.getAttribute('src') || ''; if (!far.base || !s.startsWith(far.base)) return false; const at = v.currentTime; v.src = s.slice(far.base.length); far.base = ''; v.currentTime = at; still = 0; if (!cine.waiting) start(); return true; }
// If the film stands still for six seconds, the page goes on without it.
function look() { if (document.hidden) { still = 0; return; } if (v.currentTime !== last) { last = v.currentTime; still = 0; } else if ((still += .5) >= 6) cine.stop(); else if (still >= 3) near(); }
// Some browsers cannot read a film in pieces from every host: fetch it whole, once.
v.addEventListener('error', async () => { if (!cine.on || near()) return; if (tried) return cine.stop(); tried = true; try { const r = await fetch(v.getAttribute('src')); if (!r.ok) throw 0; const b = await r.blob(); if (!cine.on) return; v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); still = 0; start(); } catch { cine.stop(); } });
v.addEventListener('ended', () => cine.stop());
loud.addEventListener('click', () => { v.muted = !v.muted; cine.sound = !v.muted; v.volume = .9; label(); if (cine.sound) cine.unlock?.(); });
// Skipping the film goes to the glass. Scrolling away from it goes to the page.
document.getElementById('movie-skip').addEventListener('click', () => cine.stop());
box.addEventListener('touchmove', () => cine.stop(true), { passive: true }); addEventListener('keydown', (e) => { if (cine.on && e.key === 'Escape') cine.stop(true); });
if (wanted) cine.play();
