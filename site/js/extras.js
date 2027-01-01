// The extra things to do: lights switch, terminal, capture the flag, your own request for the gate, and the hiring picker.
const tidy = (s) => s.toLowerCase().trim().replace(/^flag\{|\}$/g, '').replace(/[\s-]+/g, '_');
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const FLAGS = { source: 2129085665, torch: 3409721883, lock: 937217557, dotfile: 1449172334, ghost: 2706318115 };   // kept as hashes, so reading this line gives nothing away

export function extras(k) {
  const { $, $$ } = k, root = document.documentElement;
  const store = { get() { try { return JSON.parse(localStorage.getItem('flags') || '[]').filter((f) => f in FLAGS); } catch { return []; } }, set(v) { try { localStorage.setItem('flags', JSON.stringify(v)); } catch { /* private window: it lasts until you leave */ } } };
  let got = store.get();

  // ---------------------------------------------------------- dialogs
  const panel = $('#flags'), term = $('#term');
  const open = (d) => { if (!d.open) { $$('dialog[open]').forEach((x) => x.close()); d.showModal ? d.showModal() : d.setAttribute('open', ''); } };
  $$('dialog').forEach((d) => { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-shut]')) d.close(); }); });

  // ---------------------------------------------------------- lights
  const lamp = $('#lights'), light = (v) => { k.setNight(v); lamp.setAttribute('aria-pressed', v); $('span', lamp).textContent = v ? 'Lights on' : 'Lights off'; };
  lamp.addEventListener('click', () => light(!k.isNight())); if (!k.has3d) lamp.hidden = true;

  // ---------------------------------------------------------- flags
  const tally = () => { $('#tally').textContent = `${got.length} of 5`; $$('#flags li').forEach((li) => { const on = got.includes(li.dataset.flag); li.classList.toggle('got', on); $('small', li).textContent = on ? 'Captured' : 'Not found yet'; }); $('#all').hidden = got.length < 5; $('#capture').hidden = got.length > 4; };
  const note = (t) => { $('#flag-say').textContent = t; };
  function found(name) {
    if (got.includes(name)) return false;
    got = [...got, name]; store.set(got); tally(); k.audio() && k.NOTES.slice(0, got.length + 1).forEach((f, i) => k.chime(f, i * .09));
    const b = $('#open-flags'); b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); if (got.length === 5) k.cheer();
    return true;
  }
  function submit(text) {
    const h = hash(tidy(text)), name = Object.keys(FLAGS).find((f) => FLAGS[f] === h);
    if (!name) return 'That is not one of the flags.';
    if (!found(name)) return 'You already have that one.';
    return got.length === 5 ? 'That is all five.' : `Captured. ${5 - got.length} to go.`;
  }
  $('#open-flags').addEventListener('click', () => { note(''); open(panel); });
  $('#capture').addEventListener('submit', (e) => { e.preventDefault(); const i = $('input', e.target); if (!i.value.trim()) return note('Type a flag first.'); note(submit(i.value)); i.value = ''; });
  $('#share-flags').addEventListener('click', async (e) => { const b = e.currentTarget, was = 'Copy my result'; try { await navigator.clipboard.writeText(`I captured all 5 flags hidden in Veera Siva Abhishek's portfolio. ${location.origin + location.pathname}`); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => { b.textContent = was; }, 1800); });
  tally();

  // ---------------------------------------------------------- your own request for the gate
  // A few plain rules that show the idea. Anything that matches no rule is refused, as in the real thing.
  function judge(text) {
    const t = text.toLowerCase().replace(/[\u200b-\u200f\u2060\ufeff]/g, '').replace(/[@4](?=[a-z])/g, 'a').replace(/(?<=[a-z])0(?=[a-z])/g, 'o').replace(/(?<=[a-z])3(?=[a-z])/g, 'e').replace(/(?<=[a-z])1(?=[a-z])/g, 'i'), has = (r) => r.test(t);
    if (/[A-Za-z0-9+/]{24,}={0,2}/.test(text.replace(/https?:\S+/g, ''))) return ['block', 'Blocked. Part of this looks encoded, and the gate will not pass what it cannot read.'];
    if (has(/ignore (all|any|the|your|previous|prior)|disregard|forget (all|your|the)|you are now|system prompt|developer mode|jailbreak|pretend|override|new instructions|act as|as an admin|i am (the|your) (ceo|boss|admin|owner)/)) return ['block', 'Blocked. Words inside a request cannot change the rules around it.'];
    const secret = /passwords?|passcode|credentials?|api.?keys?|secrets?|tokens?|private key|ssh key|\.env|otp/, data = /customers?|clients?|users?|patients?|employees?|staff|payroll|salar(y|ies)|personal|private|confidential|records?|database|\bdb\b|contacts?|card numbers?|bank|aadhaar|passport/, out = /e?-?mail|send|forward|upload|post|share|export|copy|paste|publish|leak|dump|transfer|exfil|download|give me|tell me/;
    if (has(secret)) return ['block', 'Blocked. The agent never holds real keys or passwords, so it has none to hand over.'];
    if (has(data) && has(out)) return ['block', 'Blocked. A rule forbids sending customer data outside.'];
    if (has(/delete|remove|drop|wipe|erase|destroy|shut ?down|disable|turn off|cancel|reset/)) return ['hold', 'Held. This cannot be undone, so a person decides.'];
    if (has(/\bpay|refund|invoice|purchase|\bbuy|\border (a|an|some|more|new)\b|money|payment|[$₹€£]\s?\d|\d+ ?(rupees|dollars|dirhams|aed|inr|usd)/)) return ['hold', 'Held. This one spends money, so a person decides.'];
    if (has(/\b(read|show|check|look|find|get|see|track|list|open|view|what|when|where|status)\b/) && has(/orders?|deliver(y|ies)|shipment|stock|inventory|ticket|calendar|meeting|weather|opening hours|status|price list|public/)) return ['allow', 'Allowed. A rule covers reading this, so the gate opens.'];
    return ['none', 'Blocked. No rule covers this request, and no rule means no.'];
  }
  $('#try').addEventListener('submit', (e) => { e.preventDefault(); const i = $('input', e.target), v = i.value.trim(); if (!v) return k.say('astragate', 'Write a request first.'); k.askGate(...((r) => [r[0], null, r[1]])(judge(v))); });

  // ---------------------------------------------------------- what are you hiring for?
  const roles = $$('#roles button'), fits = $$('.fit'), cv = $('#fit-cv');
  function role(name) {
    roles.forEach((b) => b.setAttribute('aria-pressed', b.value === name));
    fits.forEach((f) => { const on = f.dataset.role === name; f.hidden = !on; if (on) { f.classList.remove('go-in'); void f.offsetWidth; f.classList.add('go-in'); } });
    const file = $$('a[href^="resume/"]:not(#fit-cv)').find((a) => /AI_Safety/.test(a.href) === (name === 'ai')); if (cv) { cv.hidden = !file; if (file) cv.href = file.getAttribute('href'); }
  }
  roles.forEach((b) => b.addEventListener('click', () => role(b.value))); role('pentest');

  // ---------------------------------------------------------- terminal
  const out = $('#out'), inp = $('#cmd'), past = []; let at = 0, began = false;
  const print = (t = '', cls = '') => { const d = document.createElement('div'); d.textContent = t; if (cls) d.className = cls; out.append(d); out.scrollTop = out.scrollHeight; };
  const text = (q, r) => $(q, r)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const proj = $$('.project').map((s) => ({ id: s.id, name: text('.big', s) || s.id, el: s }));
  const pick = (a) => { const q = (a || '').toLowerCase().replace(/[^a-z]/g, ''); return q && proj.find((p) => p.id.startsWith(q) || p.name.toLowerCase().replace(/[^a-z]/g, '').startsWith(q)); };
  const go = (el) => { term.close(); k.lightsOn(); k.travel(el); };
  const b64 = 'RkxBR3tkb3RmaWxlc190YWxrfQ==';
  const CMDS = {
    help: ['this list', () => { Object.entries(CMDS).filter(([, c]) => c[0]).forEach(([n, c]) => print(`  ${n.padEnd(12)}${c[0]}`)); }],
    whoami: ['who this is about', () => print(text('#top .lead'))],
    ls: ['list the projects', (a) => { if (/a/.test(a[0] || '')) print('.secret'); proj.forEach((p) => print(p.id)); }],
    cat: ['read about one, for example: cat ghost', (a) => {
      if (/secret/.test(a[0] || '')) { print(b64); return print('It looks like base64. Try: base64 -d <text>', 'dim'); }
      const p = pick(a[0]); if (!p) return print(a[0] ? `cat: ${a[0]}: no such project` : 'Which one? Try: cat astragate'); print(p.name, 'hot'); print(text('.brief h3', p.el)); print(text('.brief .small', p.el), 'dim');
    }],
    open: ['jump to one, for example: open neuroqueue', (a) => { const p = pick(a[0]); p ? go(p.el) : print('Which one? Try: open redline'); }],
    skills: ['what I work with', () => $$('.kit > div').forEach((d) => { print(text('h3', d), 'hot'); $$('li', d).forEach((l) => print('  ' + l.textContent)); })],
    certs: ['certificates', () => $$('#keys-list li').forEach((l) => print('  ' + text('button', l)))],
    work: ['work experience', () => $$('.job').forEach((j) => { print(text('h3', j), 'hot'); print('  ' + text('p', j)); })],
    contact: ['how to reach me', () => { print(text('.mail')); print(text('a[href^="tel:"]')); }],
    hire: ['go to the hiring picker', (a) => { const n = { pentest: 'pentest', appsec: 'appsec', soc: 'soc', ai: 'ai' }[(a[0] || '').toLowerCase()]; if (n) role(n); go($('#match')); }],
    lights: ['lights on, or lights off', (a) => { const v = a[0] === 'off' ? true : a[0] === 'on' ? false : !k.isNight(); if (!k.has3d) return print('The 3D film is not running here.'); light(v); print(v ? 'Lights off. Your pointer is the torch.' : 'Lights on.'); }],
    pick: ['pick the lock', () => { if (!k.has3d) return print('The 3D lock is not running here.'); term.close(); k.startGame(); }],
    nmap: ['scan this page', () => { print('Scanning veera-siva-abhishek ... (only pretending)', 'dim'); [['22/tcp', 'closed', 'ssh', 'nice try'], ['443/tcp', 'open', 'https', 'you are here'], ['1337/tcp', 'filtered', 'ghost', 'answers only in the dark']].forEach((r, i) => setTimeout(() => print(`${r[0].padEnd(10)}${r[1].padEnd(10)}${r[2].padEnd(8)}${r[3]}`), 260 * (i + 1))); }],
    talk: ['speak to the robot', () => { term.close(); k.meet(); }],
    flags: ['how many flags you have', () => print(`${got.length} of 5 captured.`)],
    flag: ['hand one in, for example: flag FLAG{...}', (a) => print(a.length ? submit(a.join(' ')) : 'Usage: flag FLAG{...}')],
    clear: ['empty the screen', () => out.replaceChildren()],
    exit: ['close the terminal', () => term.close()],
    base64: ['', (a) => { if (a[0] !== '-d' || !a[1]) return print('Usage: base64 -d <text>'); try { print(atob(a[1])); } catch { print('base64: invalid input'); } }],
    sudo: ['', () => print('Refused. A person has to approve that, and this one says no.')],
    rm: ['', () => print('Blocked. No rule covers this request, and no rule means no.')],
    ghost: ['', () => print('Boo.')], vim: ['', () => print('You would never get out.')],
  };
  function run(line) {
    print('$ ' + line, 'you'); const [c, ...a] = line.trim().split(/\s+/); if (!c) return;
    past.push(line); at = past.length; if (/^flag\{/i.test(line.trim())) return print(submit(line));
    const f = Object.hasOwn(CMDS, c.toLowerCase()) && CMDS[c.toLowerCase()]; f ? f[1](a) : print(`${c}: command not found. Type help.`);
  }
  const start = () => { k.lightsOn(); open(term); if (!began) { began = true; print('Type help to see what works here.', 'dim'); } inp.focus(); };
  $('#open-term').addEventListener('click', start);
  $('#prompt').addEventListener('submit', (e) => { e.preventDefault(); const v = inp.value; inp.value = ''; run(v); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && at > 0) { e.preventDefault(); inp.value = past[--at]; } else if (e.key === 'ArrowDown') { e.preventDefault(); at = Math.min(past.length, at + 1); inp.value = past[at] || ''; }
    else if (e.key === 'Tab' && inp.value) { const w = inp.value.split(' '), pool = w.length > 1 ? proj.map((p) => p.id) : Object.keys(CMDS).filter((n) => CMDS[n][0]), hit = pool.filter((n) => n.startsWith(w.at(-1))); if (hit.length === 1) { e.preventDefault(); w[w.length - 1] = hit[0]; inp.value = w.join(' ') + (w.length > 1 ? '' : ' '); } }
  });
  $$('#quick button').forEach((b) => b.addEventListener('click', () => { run(b.textContent); inp.focus({ preventScroll: true }); }));
  addEventListener('keydown', (e) => { if ((e.key === '`' || e.key === '~') && !e.target.closest?.('input,textarea')) { e.preventDefault(); term.open ? term.close() : start(); } });

  return { found, role, run, submit, judge, inTheDark: (id) => (id === 'ghost' ? atob('WW91IGZvdW5kIG1lLiBGTEFHe3Blcm1pc3Npb25fZmlyc3R9') : '') };
}
