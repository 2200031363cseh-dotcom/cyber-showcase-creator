// Keeps the picture smooth. If frames come late, draw fewer pixels; if that does not help, put the sharpness back,
// because something other than drawing is the cause. When there is room again, climb back towards full sharpness.
export const TOO_SOON = 9;                        // milliseconds; 90 and 100 Hz screens get every frame, 120 Hz and up every second one
const LATE = .0205, EASY = .0178, WINDOW = 28;
export function pacer(top, floor, set) {
  let q = top, ceil = top, last = top, before = 0, climbed = false, good = 0, hold = 0, rest = 0;
  const seen = [], go = (to) => { q = to; rest = 20; good = 0; set(q); };
  return (raw) => {
    if (raw > .4 || rest-- > 0) return;
    seen.push(raw); if (seen.length < WINDOW) return;
    const mid = seen.sort((a, b) => a - b)[WINDOW >> 1]; seen.length = 0;
    if (hold > 0) hold--;
    if (before) {
      if (mid >= before * .9) { if (q > floor) { go(floor); return; } before = 0; hold = 30; go(last); return; }   // try the lowest setting once, then give up
      before = 0;
    }
    if (mid > LATE) {
      good = 0; if (hold) return;
      if (climbed) { climbed = false; ceil = last; go(last); return; }      // the last step up was one too many
      if (q > floor) { last = q; before = mid; go(Math.max(floor, q * (mid > .034 ? .75 : .87))); }
    } else if (mid < EASY) {
      if (climbed && good > 2) climbed = false;
      if (++good >= 5 && q < ceil) { last = q; climbed = true; go(Math.min(ceil, q * 1.15)); }
    } else good = 0;
  };
}
