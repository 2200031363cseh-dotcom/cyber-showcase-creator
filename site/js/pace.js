// Keeps the picture smooth. An even rhythm looks better than a faster one that stumbles, so when frames come late this first
// draws fewer pixels, and if that is not enough it settles on every second or third refresh of the screen. It climbs back when there is room.
const WINDOW = 30;
export function pacer(top, floor, set) {
  let q = top, ceil = top, last = top, n = 0, base = 0, worse = 0, good = 0, climbed = 0, tick = 0, refresh = 1 / 60, moved = false, drew = true, warm = 9, patience = 8;
  const gaps = [], seen = []; let rest = 24;
  const steps = () => Math.max(1, Math.round(.0112 / refresh));               // about 60 to 90 frames a second to begin with
  const go = (to) => { q = to; rest = 20; good = 0; set(q); };
  return {
    // called on every refresh of the screen: is this one of ours to draw?
    due(gap, idle) {
      // Only the wait after a refresh that drew nothing shows the screen's own speed; after a drawn one it may just show how slow we were.
      if (!drew && gap > .003 && gap < .05) { gaps.push(gap); if (gaps.length > 6) { refresh = gaps.sort((a, b) => a - b)[3]; gaps.length = 0; const b = steps(); if (b !== base) { n = n ? Math.max(b, Math.round(n / (base || 1) * b)) : b; base = b; } } }
      if (warm > 0) { warm--; return drew = false; }
      if (!n) n = base = steps();
      if (++tick < (idle ? Math.max(n, Math.round(.030 / refresh)) : n)) return drew = false; tick = 0; return drew = true;
    },
    // called after a drawn frame with the time since the one before
    drawn(raw, idle) {
      if (raw > .4 || idle || rest-- > 0) return;
      seen.push(raw > n * refresh * 1.32 ? 1 : 0); if (seen.length < WINDOW) return;
      const late = seen.reduce((a, b) => a + b, 0) / WINDOW; seen.length = 0;
      if (late > (q > floor && !climbed ? .2 : .07)) {
        good = 0;
        if (climbed) { climbed = 0; patience = Math.min(160, patience * 2);      // that did not work out, so wait longer before trying again
          if (moved) { moved = false; n++; rest = 20; } else { ceil = last; go(last); } return; }
        if (q > floor) { last = q; go(Math.max(floor, q * .84)); } else if (n * refresh < .032 && ++worse > 1) { worse = 0; n++; rest = 20; }
      } else if (late < .04) {
        worse = 0; if (climbed && good > 3) climbed = 0;
        if (++good < patience) return;
        if (n > base) { n--; moved = true; climbed = 1; good = 0; rest = 20; } else if (q < ceil) { last = q; climbed = 1; go(Math.min(ceil, q * 1.19)); }
      } else { good = 0; worse = 0; }
    },
    get state() { return { q, n, base, refresh }; },
  };
}
