// Everything you hear being said, always in the robot's own voice. Recorded lines play from small files; answers made up on the spot are spoken by the engine in mouth.js.
// The loudness of the robot's voice, from 0 to 1, moves its jaw.
import { LINES, SCENES, AT } from './lines.js';
import { grab } from './far.js';
import { voiceOf, ready } from './mouth.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const box = document.getElementById('caption');

export function makeVoice(audio) {
  let ac = null, robotBus, radioBus, hall, meter, data, run = 0, active = -1, playing = null, quietAt = 0, level = 0; const files = new Map(), told = new Set();
  const v = {
    on: false, mood: 'cold', who: null, onchange: null, told,
    get busy() { return active === run; },
    unlock() {
      ac = audio(); if (!ac || robotBus) return ac;
      const out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; out.connect(ac.destination); robotBus = ac.createGain(); radioBus = ac.createGain(); robotBus.gain.value = 1; radioBus.gain.value = .85; meter = ac.createAnalyser(); meter.fftSize = 512; meter.smoothingTimeConstant = .2; data = new Float32Array(meter.fftSize); robotBus.connect(meter); robotBus.connect(out); radioBus.connect(out); v.out = out; hall = ac.createConvolver(); hall.normalize = false; hall.buffer = room(); const wet = ac.createGain(); wet.gain.value = .17; hall.connect(wet).connect(robotBus); return ac;
    },
    set(on) { if (on === v.on) return; v.on = on; if (on) { v.unlock(); drone(true); } else { v.stop(); drone(false); } v.onchange?.(on); },
    // How wide the mouth is open now
    level(dt) {
      let x = 0; if (playing && v.who === 'R' && meter) { meter.getFloatTimeDomainData(data); let s = 0; for (const q of data) s += q * q; x = clamp((Math.sqrt(s / data.length) - .018) / .15); }
      level += (x - level) * (1 - Math.exp(-(x > level ? 38 : 20) * dt)); return level;
    },
    stop() { run++; if (playing) { const p = playing; playing = null; try { p.g.gain.setTargetAtTime(0, ac.currentTime, .05); p.n.stop(ac.currentTime + .25); } catch { /* it had ended */ } p.done(); } caption(); },
    // Plays recorded lines one after another. Resolves true if nobody interrupted.
    async play(ids, { gap = 260, captions: show = true } = {}) { v.stop(); const me = active = ++run; for (const id of [].concat(ids)) { const [who, mood, text, len] = LINES[id]; const buf = v.on && ac ? await file(id) : null; if (me !== run) return false; v.who = who; v.mood = mood; if (show) captions(who, text, Math.max(1, (buf ? buf.duration - (who === 'R' ? 1.3 : .1) : 1.1 + text.length * .052))); if (buf) await sound(buf, who); else await wait(1100 + text.length * 52); if (me !== run) return false; caption(); await wait(gap); if (me !== run) return false; } v.who = null; active = -1; return true; },
    // Says something nobody recorded, in the same voice. The next sentence is made while this one is heard.
    async speak(text, mood = 'cold', first = true) {
      if (first) v.stop(); const me = first ? ++run : run; v.who = 'R'; v.mood = mood; if (!v.on || !ac || !text.trim()) return true; active = me;
      const parts = (text.match(/\S[^]*?(?:[.!?…।]+["”’)]*(?=\s|$)|$)/g) || [text]).map((p) => p.trim()).filter((p) => /[\p{L}\p{N}]/u.test(p)), make = (i) => (parts[i] ? voiceOf(parts[i], mood).catch((e) => { console.warn('voice:', e?.message || e); return null; }) : null); let next = make(0);
      for (let i = 0; i < parts.length; i++) { const r = await next; if (me !== run) return false; next = make(i + 1); if (r?.x.length > 1) { const buf = ac.createBuffer(1, r.x.length, r.sr); buf.copyToChannel(r.x, 0); await sound(buf, 'R', true); } else await wait(500 + parts[i].length * 45); if (me !== run) return false; await wait(130); if (me !== run) return false; }
      v.who = null; active = -1; return true;
    },
    warm: () => ready().catch((e) => console.warn('voice:', e?.message || e)),
    // A scene speaks once, the first time you reach it.
    async scene(name) { const l = SCENES[name]; if (!l || !v.on || told.has(name)) return; const me = ++quietAt; l.forEach(file); await wait(420); if (me !== quietAt || !v.on) return; told.add(name); v.play(l); },
    fetch: (n) => pack(n).catch(() => 0),
    caption(who, text) { caption(who, text); }, leave() { quietAt++; if (v.busy) v.stop(); }, ahead(name) { if (v.on) SCENES[name]?.forEach(file); }, file,
  };
  // One sentence at a time, each for as long as its share of the line
  let turn = 0; function captions(who, text, len) { const parts = text.match(/[^.!?]+[.!?]+["”’)]*\s*/g) || [text], join = []; for (const p of parts) { if (join.length && (join.at(-1) + p).length < 46) join[join.length - 1] += p; else join.push(p); } const all = join.reduce((a, p) => a + p.length + 6, 0), me = ++turn; let at = 0; for (const p of join) { setTimeout(() => { if (me === turn) caption(who, p.trim()); }, at); at += (p.length + 6) / all * len * 1000; } }
  function caption(who, text) { if (!text) { turn++; box.classList.remove('on'); document.documentElement.classList.remove('saying'); return; } box.classList.toggle('radio', who === 'H'); box.replaceChildren(); if (who === 'H') { const b = document.createElement('b'); b.textContent = 'Abhishek '; box.append(b); } box.append(text); box.classList.add('on'); document.documentElement.classList.add('saying'); }
  const packs = {}; const pack = (n) => (packs[n] ||= grab(`voice/${n}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch((e) => { delete packs[n]; throw e; }));
  async function file(id) { if (!files.has(id)) files.set(id, pack(AT[id][0]).then((b) => ac.decodeAudioData(b.slice(AT[id][1], AT[id][1] + AT[id][2]))).catch(() => { files.delete(id); return null; })); return files.get(id); }
  function sound(buf, who, live) { return new Promise((ok) => { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = buf; n.connect(g).connect(who === 'H' ? radioBus : robotBus); if (live) g.connect(hall); const done = () => { if (playing?.n === n) playing = null; ok(); }; playing = { n, g, done }; n.onended = done; n.start(); }); }
  // The empty space behind the glass, the same as around the recorded lines
  function room() { const sr = ac.sampleRate, n = sr * 1.5 | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); let lo = 0, hi = 0, e = 0; const a = Math.exp(-2 * Math.PI * 3800 / sr), c = Math.exp(-2 * Math.PI * 140 / sr); for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; lo = w + (lo - w) * a; hi = lo + (hi - lo) * c; d[i] = i < sr * .012 ? 0 : (lo - hi) * Math.exp(-i / sr / .29); e += d[i] * d[i]; } e = Math.sqrt(e); for (let i = 0; i < n; i++) d[i] /= e; return b; }
  // A low room tone under it all, so the silence is not empty
  let bed; function drone(on) { if (!ac) return; if (!bed && on) { bed = ac.createGain(); bed.gain.value = 0; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; for (const [hz, g] of [[36.7, .5], [55.1, .4], [73.2, .22], [110.4, .08]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; q.gain.value = g; o.connect(q).connect(f); o.start(); } const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .07; lg.gain.value = 80; l.connect(lg).connect(f.frequency); l.start(); f.connect(bed).connect(ac.destination); } bed?.gain.setTargetAtTime(on ? .035 : 0, ac.currentTime, 1.2); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) v.stop(); bed?.gain.setTargetAtTime(document.hidden || !v.on ? 0 : .035, ac.currentTime, .3); });
  return v;
}
