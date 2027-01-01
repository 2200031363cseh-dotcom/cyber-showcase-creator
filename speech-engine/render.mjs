import fs from 'fs'; import { raw, wav, SR } from './try.mjs'; import { throat, stretch } from '/home/claude/site2/js/throat.js';
const jobs = JSON.parse(fs.readFileSync(process.argv[3])); for (const j of jobs) { const p = { voice: j.voice, rate: Math.round(j.rate * j.k), pitch: j.pitch, range: j.range }; const a = stretch(raw(j.text, p), j.k), b = stretch(raw(j.text, { ...p, pitch: 0, range: Math.round(j.range * .5) }), j.k); wav(j.out, j.plainin ? a : throat(a, j.lowhalf ? half(b) : b, SR, j.mood || 'cold', !!j.plain), SR); }
function half(x) { return x; }
