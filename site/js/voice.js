// Everything you hear being said. Recorded lines play from small files; answers made up on the spot use the browser's own voice, pushed down low.
// The loudness of the robot's voice, from 0 to 1, moves its jaw.
import { LINES, SCENES, AT } from './lines.js';
import { grab } from './far.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const box = document.getElementById('caption'), synth = window.speechSynthesis || null;

export function makeVoice(audio) {
  let ac = null, robotBus, radioBus, meter, data, run = 0, active = -1, playing = null, fake = null, hum = null, quietAt = 0, level = 0; const files = new Map(), told = new Set();
  const v = {
    on: false, mood: 'cold', who: null, onchange: null, told,
    get busy() { return active === run; },
    unlock() {
      ac = audio(); if (!ac || robotBus) return ac;
      const out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; out.connect(ac.destination); robotBus = ac.createGain(); radioBus = ac.createGain(); robotBus.gain.value = 1; radioBus.gain.value = .85; meter = ac.createAnalyser(); meter.fftSize = 512; meter.smoothingTimeConstant = .2; data = new Float32Array(meter.fftSize); robotBus.connect(meter); robotBus.connect(out); radioBus.connect(out); v.out = out; return ac;
    },
    set(on) { if (on === v.on) return; v.on = on; if (on) { v.unlock(); drone(true); } else { v.stop(); drone(false); } v.onchange?.(on); },
    // How wide the mouth is open now
    level(dt) {
      let x = 0; if (playing && v.who === 'R' && meter) { meter.getFloatTimeDomainData(data); let s = 0; for (const q of data) s += q * q; x = clamp((Math.sqrt(s / data.length) - .018) / .15); } else if (fake) { const t = performance.now() / 1000; fake.e = Math.max(0, fake.e - dt * 3.2); x = clamp((fake.live ? fake.e * .7 + .3 : 0) * (.35 + .65 * Math.abs(Math.sin(t * 13 + Math.sin(t * 5)))) ); if (hum) hum.gain.setTargetAtTime(x * .05, ac.currentTime, .03); }
      level += (x - level) * (1 - Math.exp(-(x > level ? 38 : 20) * dt)); return level;
    },
    stop() { run++; if (playing) { const p = playing; playing = null; try { p.g.gain.setTargetAtTime(0, ac.currentTime, .05); p.n.stop(ac.currentTime + .25); } catch { /* it had ended */ } p.done(); } if (fake) { const f = fake; fake = null; synth?.cancel(); f.done(); } hum?.gain.setTargetAtTime(0, ac.currentTime, .04); caption(); },
    // Plays recorded lines one after another. Resolves true if nobody interrupted.
    async play(ids, { gap = 260, captions: show = true } = {}) { v.stop(); const me = active = ++run; for (const id of [].concat(ids)) { const [who, mood, text, len] = LINES[id]; const buf = v.on && ac ? await file(id) : null; if (me !== run) return false; v.who = who; v.mood = mood; if (show) captions(who, text, Math.max(1, (buf ? buf.duration - (who === 'R' ? 1.3 : .1) : 1.1 + text.length * .052))); if (buf) await sound(buf, who); else await wait(1100 + text.length * 52); if (me !== run) return false; caption(); await wait(gap); if (me !== run) return false; } v.who = null; active = -1; return true; },
    // Says something nobody recorded.
    async speak(text, mood = 'cold', first = true) { if (first) v.stop(); const me = first ? ++run : run; v.who = 'R'; v.mood = mood; if (!v.on || !text.trim()) return true; active = me; for (const part of text.match(/\S[^]*?(?:[.!?…।]+["”’)]*(?=\s|$)|$)/g) || [text]) { if (part.trim()) await live(part.trim(), mood); if (me !== run) return false; } v.who = null; active = -1; return true; },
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
  function sound(buf, who) { return new Promise((ok) => { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = buf; n.connect(g).connect(who === 'H' ? radioBus : robotBus); const done = () => { if (playing?.n === n) playing = null; ok(); }; playing = { n, g, done }; n.onended = done; n.start(); }); }
  // The browser's voice: the deepest English man it has
  const SCRIPT = [[/[\u0900-\u097f]/, 'hi'], [/[\u0c00-\u0c7f]/, 'te'], [/[\u0b80-\u0bff]/, 'ta'], [/[\u0600-\u06ff]/, 'ar'], [/[\u0400-\u04ff]/, 'ru'], [/[\u3040-\u30ff]/, 'ja'], [/[\u4e00-\u9fff]/, 'zh']], other = (t) => { const s = SCRIPT.find(([r]) => r.test(t)); return s && synth.getVoices().find((q) => q.lang.toLowerCase().startsWith(s[1])); };
  let chosen; function pick() { if (chosen || !synth) return chosen; const l = synth.getVoices().filter((q) => /^en/i.test(q.lang)); const rank = [/david/i, /mark/i, /daniel/i, /guy|ryan|christopher|eric/i, /google uk english male/i, /george|james|alex|fred|rishi|prabhat/i, /male(?!.*fe)/i]; for (const r of rank) { chosen = l.find((q) => r.test(q.name) && !/female/i.test(q.name)); if (chosen) break; } return chosen ||= l.find((q) => q.default) || l[0]; } synth?.addEventListener?.('voiceschanged', () => { chosen = null; pick(); });
  function growl() { if (hum || !ac) return; hum = ac.createGain(); hum.gain.value = 0; const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = o2.type = 'sawtooth'; o.frequency.value = 52; o2.frequency.value = 78.6; f.type = 'lowpass'; f.frequency.value = 460; o.connect(f); o2.connect(f); f.connect(hum).connect(v.out); o.start(); o2.start(); }
  function live(text, mood) { return new Promise((ok) => {
    let over = false, guard; const done = () => { if (over) return; over = true; clearTimeout(guard); if (fake?.done === done) fake = null; hum?.gain.setTargetAtTime(0, ac.currentTime, .05); ok(); }; fake = { e: 1, live: true, done }; growl();
    if (!synth || !pick()) { guard = setTimeout(done, 500 + text.length * 58); return; }
    const u = new SpeechSynthesisUtterance(text.replace(/[*_#`]/g, '')); u.voice = other(text) || pick(); u.lang = u.voice.lang; u.pitch = { cold: .25, angry: .4, whisper: .1, rage: .55 }[mood] ?? .25; u.rate = { cold: .95, angry: 1.06, whisper: .85, rage: 1.08 }[mood] ?? .95; u.volume = mood === 'whisper' ? .8 : 1; u.onboundary = () => { if (fake) fake.e = 1; }; u.onend = u.onerror = done; guard = setTimeout(done, 2500 + text.length * 130); synth.speak(u); synth.resume?.();
  }); }
  // A low room tone under it all, so the silence is not empty
  let bed; function drone(on) { if (!ac) return; if (!bed && on) { bed = ac.createGain(); bed.gain.value = 0; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 210; for (const [hz, g] of [[36.7, .5], [55.1, .4], [73.2, .22], [110.4, .08]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; q.gain.value = g; o.connect(q).connect(f); o.start(); } const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .07; lg.gain.value = 80; l.connect(lg).connect(f.frequency); l.start(); f.connect(bed).connect(ac.destination); } bed?.gain.setTargetAtTime(on ? .035 : 0, ac.currentTime, 1.2); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) v.stop(); bed?.gain.setTargetAtTime(document.hidden || !v.on ? 0 : .035, ac.currentTime, .3); }); addEventListener('pagehide', () => synth?.cancel());
  return v;
}
