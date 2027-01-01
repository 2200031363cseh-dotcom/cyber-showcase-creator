// The screen between you and it. Every blow leaves its own cracks, they creep while it pushes, and then the whole pane goes, shard by shard.
// Everything here is a function of one clock, so picture and sound can never drift apart.
import * as THREE from 'three';
const TAU = Math.PI * 2, dice = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const MIX = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// One blow, drawn once: red is the cracks, green the crushed glass, blue how the light falls on each piece.
function blowPicture(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), r = dice(41), M = size / 2, K = M * .97; g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; g.translate(M, M);
  const fade = (q) => clamp((1 - q) * 3.2), at = (a, q) => [Math.cos(a) * q * K, Math.sin(a) * q * K], seg = (p, q, w, v, ch = 'R') => { const n = Math.round(clamp(v) * 255); if (n < 3) return; g.strokeStyle = ch === 'R' ? `rgb(${n},0,0)` : `rgb(0,${n},0)`; g.lineWidth = w * size / 1024; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); };
  const N = 17, spokes = []; for (let i = 0; i < N; i++) { let a = (i + (r() - .5) * .7) / N * TAU, q = .012; const reach = .45 + r() * .55, pts = [[a, q]]; while (q < reach) { q += .022 + r() * .035; a += (r() - .5) * .075 / (1 + q * 2); pts.push([a, q]); } spokes.push({ pts, reach }); }
  const ang = (s, q) => { const p = s.pts; for (let i = 1; i < p.length; i++) if (p[i][1] >= q) { const k = (q - p[i - 1][1]) / (p[i][1] - p[i - 1][1]); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k; } return p.at(-1)[0]; };
  const rings = [.05, .085, .13, .19, .27, .37, .50, .66, .84];
  for (let i = 0; i < N; i++) { const A = spokes[i], B = spokes[(i + 1) % N], wrap = i === N - 1 ? TAU : 0; for (let j = 0; j < rings.length - 1; j++) { const q0 = rings[j], q1 = rings[j + 1]; if (q1 > Math.max(A.reach, B.reach)) break; const v = Math.round(255 * r() * r() * fade(q1)); g.fillStyle = `rgb(0,0,${v})`; g.beginPath(); g.moveTo(...at(ang(A, q0), q0)); g.lineTo(...at(ang(A, q1), q1)); g.lineTo(...at(ang(B, q1) + wrap, q1)); g.lineTo(...at(ang(B, q0) + wrap, q0)); g.fill(); } }
  for (const s of spokes) for (let i = 1; i < s.pts.length; i++) { const p = s.pts[i - 1], q = s.pts[i], f = fade(q[1]) * clamp((s.reach - q[1]) * 7 + .25); seg(at(...p), at(...q), 3.2 - q[1] * 2, (.55 + r() * .45) * f); if (r() < .30) { let a = q[0], k = q[1], d = (r() < .5 ? -1 : 1) * (.5 + r() * .6), o = at(a, k); const n = 2 + r() * 5 | 0; for (let m = 0; m < n; m++) { const h = Math.atan2(o[1], o[0]) + d + (r() - .5) * .5, l = (.018 + r() * .035) * K, e = [o[0] + Math.cos(h) * l, o[1] + Math.sin(h) * l]; seg(o, e, 1.3, (.55 - m * .07) * f); o = e; d *= .86; } } }
  for (let i = 0; i < N; i++) { const A = spokes[i], B = spokes[(i + 1) % N], wrap = i === N - 1 ? TAU : 0; for (const q0 of rings) { if (r() > .92 - q0 * .55 || q0 > Math.min(A.reach, B.reach)) continue; const a0 = ang(A, q0), a1 = ang(B, q0) + wrap, qa = q0 * (1 + (r() - .5) * .10), qb = q0 * (1 + (r() - .5) * .10), n = 3; let p = at(a0, qa); for (let m = 1; m <= n; m++) { const k = m / n, e = at(a0 + (a1 - a0) * k, (qa + (qb - qa) * k) * (m < n ? 1 - .035 * r() : 1)); seg(p, e, 2.1 - q0, (.35 + r() * .55) * fade(q0)); p = e; } } }
  for (let i = 0; i < 260; i++) { const a = r() * TAU, q = .09 * Math.sqrt(r()) * (1 + r() * .6), o = at(a, q), h = r() * TAU, l = (.006 + r() * .020) * K; seg(o, [o[0] + Math.cos(h) * l, o[1] + Math.sin(h) * l], 1 + r() * 1.6, .35 + r() * .6, r() < .5 ? 'R' : 'G'); }
  const f = g.createRadialGradient(0, 0, 0, 0, 0, K * .15); f.addColorStop(0, 'rgb(0,235,0)'); f.addColorStop(.35, 'rgb(0,120,0)'); f.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, K * .15, 0, TAU); g.fill();
  for (let i = 0; i < 420; i++) { const a = r() * TAU, q = .04 + .5 * r() * r(), o = at(a, q); g.fillStyle = `rgb(0,${60 + r() * 160 | 0},0)`; g.fillRect(o[0], o[1], 1 + r() * 2.2, 1 + r() * 2.2); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 2; return t;
}
function blow(map) {
  const u = { uT: { value: map }, uGrow: { value: 0 }, uFlash: { value: 0 }, uSeed: { value: 0 }, uOut: { value: 1 }, uLit: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...MIX, uniforms: u, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `uniform sampler2D uT; uniform float uGrow, uFlash, uSeed, uOut, uLit; varying vec2 vU;
      void main() { vec2 p = vU * 2. - 1.; float a = atan( p.y, p.x ), r0 = length( p ), r = r0 * ( 1. + .13 * sin( a * 5. + uSeed ) + .09 * sin( a * 11. - uSeed * 2. ) ); float on = smoothstep( uGrow, uGrow - .05, r ); vec3 t = texture2D( uT, vU ).rgb; float s = texture2D( uT, vU + vec2( .0019, .0026 ) ).r, hi = max( 0., t.r - s * .55 ), lo = max( 0., s - t.r * .5 );
        vec3 c = ( vec3( .80, .90, 1. ) * ( hi * .80 + t.r * .16 ) + vec3( .70, .80, .92 ) * t.g * .20 + t.b * ( vec3( .016, .026, .042 ) + vec3( .07, .011, .003 ) * smoothstep( .6, 0., r0 ) ) ) * uLit; c += vec3( .9, .95, 1. ) * t.r * exp( - pow( ( r - uGrow ) / .05, 2. ) ) * .8;
        float al = clamp( lo * .60 + t.g * .22 + t.b * .10, 0., 1. ); c = c * on + vec3( .85, .92, 1. ) * uFlash * exp( - r0 * 6.5 ) * smoothstep( .95, .35, r0 ); gl_FragColor = vec4( c * uOut, 0. );
        #include <colorspace_fragment>
        gl_FragColor.a = al * on * uOut; }` }));
  m.frustumCulled = false; m.renderOrder = 60; return { m, u, t0: -1, size: 1 };
}

// The pane that flies: each piece a polygon with a front, a back and cut edges that catch the light.
function shards() {
  const r = dice(7), S = 21, rings = [0, .055, .13, .24, .40, .62, .92, 1.34, 1.9, 2.6], ang = Array.from({ length: S }, (_, i) => (i + (r() - .5) * .66) / S * TAU), pt = rings.map((q, j) => ang.map((a) => { const k = q * (1 + (r() - .5) * .30), b = a + (j ? (r() - .5) * .13 : 0); return [Math.cos(b) * k, Math.sin(b) * k]; })), W = new Map(), key = (a, b) => [a, b].map((p) => p.map((v) => v.toFixed(4)).join()).sort().join('|');
  const weight = (a, b, kind) => { const k = key(a, b); if (!W.has(k)) W.set(k, kind ? (kind > 1 ? .2 + r() * .35 : r() < .16 ? .05 : .25 + r() * .55) : .6 + r() * .4); return W.get(k); }, cells = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < S; i++) { const n = (i + 1) % S, a = pt[j][i], b = pt[j + 1][i], c = pt[j + 1][n], d = pt[j][n]; if (!j) cells.push([[a, b, c], [0, 1, 0]]); else { const q = r(); if (q < .42) cells.push([[a, b, c, d], [0, 1, 0, 1]]); else if (q < .71) cells.push([[a, b, c], [0, 1, 2]], [[a, c, d], [2, 0, 1]]); else cells.push([[a, b, d], [0, 2, 1]], [[b, c, d], [1, 0, 2]]); } }
  const A = { position: [], ce: [], ed: [], ew: [], sd: [], sk: [] }, put = (p, z, ce, ed, ew, sd, sk) => { A.position.push(p[0], p[1], z); A.ce.push(...ce); A.ed.push(...ed); A.ew.push(...ew); A.sd.push(...sd); A.sk.push(sk); }, T = .016;
  for (const [P, K] of cells) { const n = P.length, ce = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / n), sd = [r(), r(), r(), r()], dist = (p, i) => { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l; }, ew = [0, 1, 2, 3].map((i) => (i < n ? weight(P[i], P[(i + 1) % n], K[i]) : 0)), E = P.map((p) => [0, 1, 2, 3].map((i) => (i < n ? dist(p, i) : 9)));
    for (const [z, sk] of [[0, 0], [-T, 1]]) for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) put(P[k], z, ce, E[k], ew, sd, sk);
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; for (const [q, z] of [[i, 0], [k, 0], [k, -T], [i, 0], [k, -T], [i, -T]]) put(P[q], z, ce, [9, 9, 9, 9], ew, sd, 2); } }
  const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['ce', 2], ['ed', 4], ['ew', 4], ['sd', 4], ['sk', 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(A[n], k));
  const u = { uCrack: { value: 0 }, uFly: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: 1 }, uLit: { value: 1 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...MIX, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec2 ce; attribute vec4 ed, ew, sd; attribute float sk; uniform float uFly; varying vec4 vE, vW; varying vec3 vN, vP; varying float vR, vA, vS, vK, vT; mat3 turn( vec3 a, float t ) { float c = cos( t ), s = sin( t ), k = 1. - c; return mat3( a.x*a.x*k+c, a.x*a.y*k+a.z*s, a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s, a.y*a.y*k+c, a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s, a.y*a.z*k-a.x*s, a.z*a.z*k+c ); }
      void main() { vS = fract( sd.x * 7. + sd.y * 3. ); vR = length( ce ); vK = sk; vW = ew; float t = max( 0., uFly - vR * .075 ); vT = t; vec3 ax = normalize( sd.xyz - .5 ); mat3 R = turn( ax, t * ( 1.4 + sd.w * 4.6 ) ); vec3 c = vec3( ce, 0. ), q = R * ( position - c ) * ( 1. - .05 * step( .0001, t ) );
        c += vec3( normalize( ce + 1e-4 ) * ( .35 + sd.x * 1.15 ) * t, ( .30 + sd.y * sd.y * 3.1 * exp( - vR * .45 ) ) * t ); c.y -= .62 * t * t; vE = ed; vN = R * vec3( 0., 0., 1. ); vA = 1. - smoothstep( 1.15, 2.2, t ); vec4 mv = modelViewMatrix * vec4( c + q, 1. ); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uCrack, uFly, uFlash, uGlow, uLit; varying vec4 vE, vW; varying vec3 vN, vP; varying float vR, vA, vS, vK, vT;
      float ln( float d, float w, float k ) { return smoothstep( w * 1.5, 0., d ) * k; }
      void main() { float flying = step( .0001, uFly ), on = smoothstep( uCrack * ( .72 + .5 * vS ), uCrack * ( .72 + .5 * vS ) - .06, vR ); if ( flying < .5 && vK > .5 ) discard; vec3 n = normalize( vN ), v = normalize( vP ), r = reflect( v, n ); float fr = pow( 1. - abs( dot( n, v ) ), 3. );
        float soft = pow( max( 0., r.y * .75 + r.x * .25 ), 7. ) + .8 * pow( max( 0., - r.x * .9 + r.y * .2 ), 14. ), red = pow( max( 0., - r.z ), 5. ) * .5 + pow( max( 0., - r.y ), 6. ); vec3 c; float al;
        if ( vK > 1.5 ) { c = vec3( .30, .62, .60 ) * ( .14 + .95 * soft ) + vec3( .9, .97, 1. ) * pow( vS, 3. ) * .22 + vec3( 1., .22, .06 ) * red * .22 * uGlow; al = .42; }
        else { vec4 w = fwidth( vE ); float e = max( max( ln( vE.x, w.x, vW.x ), ln( vE.y, w.y, vW.y ) ), max( ln( vE.z, w.z, vW.z ), ln( vE.w, w.w, vW.w ) ) ), b = min( min( vE.x, vE.y ), min( vE.z, vE.w ) ), bev = smoothstep( .016 + .012 * vS, 0., b );
          c = vec3( .80, .90, 1. ) * e * ( .30 * flying + .42 * ( 1. - flying ) + soft ) + vec3( .55, .75, .95 ) * bev * ( .05 + .55 * soft + .10 * flying ) + mix( vec3( .002, .003, .005 ) + vec3( .016, .024, .038 ) * vS * vS * vS, vec3( .020, .032, .048 ) + vec3( .46, .60, .80 ) * soft * ( .12 + .78 * vS * vS ) + vec3( .30, .42, .55 ) * fr * .35, flying ) + vec3( 1., .20, .05 ) * red * .10 * flying * uGlow; al = mix( .05 + .10 * vS * vS, .10 + .20 * fr, flying ); if ( vK > .5 ) { c *= .45; al *= .5; } }
        c *= mix( uLit, 1., flying ); c += vec3( .85, .92, 1. ) * uFlash * exp( - vR * 1.5 ) * ( .25 + .75 * vS ); float k = on * vA; gl_FragColor = vec4( c * k, 0. );
        #include <colorspace_fragment>
        gl_FragColor.a = al * k; }` }));
  m.frustumCulled = false; m.renderOrder = 61; return { m, u };
}

// Glass dust: a puff at every blow, a cloud at the end
function dust(n, px) {
  const r = dice(19), d = [], s = []; for (let i = 0; i < n; i++) { const a = r() * TAU, k = r(); d.push(Math.cos(a) * (.15 + k), Math.sin(a) * (.15 + k), .15 + r() * r() * 2.2); s.push(r(), i / n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(s, 2)); const u = { uAge: { value: -1 }, uPow: { value: 1 }, uPx: { value: px } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...MIX, uniforms: u, vertexShader: `attribute vec2 sd; uniform float uAge, uPow, uPx; varying float vA; void main() { float t = max( 0., uAge ), k = ( 1. - exp( - t * 3.4 ) ) / 3.4; vec3 p = position * vec3( 1.7, 1.7, 1.2 ) * k * ( .35 + .9 * uPow ) * ( .5 + sd.x ); p.y -= ( .22 + .25 * sd.x ) * t * t; float life = .5 + sd.x * ( .5 + uPow ); vA = step( sd.y, uPow ) * step( 0., uAge ) * ( 1. - smoothstep( life * .4, life, t ) ) * ( .35 + .65 * abs( sin( t * ( 9. + sd.x * 26. ) + sd.y * 90. ) ) ); vec4 mv = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * ( 9. + 24. * sd.x * sd.x ) / max( 1., - mv.z ); if ( vA < .004 ) gl_Position = vec4( 9., 9., 9., 1. ); }`,
    fragmentShader: `varying float vA; void main() { vec2 p = gl_PointCoord - .5; float a = smoothstep( .5, .05, length( p ) ) * vA; gl_FragColor = vec4( vec3( .78, .88, 1. ) * a * .9, 0. );
      #include <colorspace_fragment>
      gl_FragColor.a = 0.; }` })); m.frustumCulled = false; m.renderOrder = 62; return { m, u };
}

export function makeGlass({ size = 1024, grains = 520 } = {}) {
  const map = blowPicture(size), g = new THREE.Group(), marks = [0, 1, 2, 3].map(() => blow(map)), pane = shards(), puff = dust(grains, 1); g.add(...marks.map((b) => b.m), pane.m, puff.m); let next = 0, webAt = -1, burstAt = -1, puffAt = -1; const o = {
    m: g, live: false,
    reset() { next = 0; webAt = burstAt = puffAt = -1; for (const b of marks) { b.t0 = -1; b.m.visible = false; } pane.m.visible = false; pane.u.uFly.value = pane.u.uCrack.value = 0; puff.u.uAge.value = -1; o.live = false; },
    // A blow at (x, y) in the plane of the glass. `size` is how far its cracks run.
    blow(t, x, y, size) { const b = marks[next++ % 4]; b.t0 = t; b.size = size; b.u.uSeed.value = next * 2.3; b.m.position.set(x, y, 0); b.m.rotation.z = next * 1.37; b.m.scale.setScalar(size); puff.m.position.set(x, y, 0); puff.u.uPow.value = .10 + size * .22; puffAt = t; o.live = true; },
    web(t, x, y) { webAt = t; pane.m.position.set(x, y, -.002); puff.m.position.set(x, y, 0); puff.u.uPow.value = .45; puffAt = t; o.live = true; },
    burst(t) { burstAt = t; puff.m.position.copy(pane.m.position); puff.u.uPow.value = 1; puffAt = t; o.live = true; },
    update(t, px) {
      puff.u.uPx.value = px; puff.u.uAge.value = puffAt < 0 ? -1 : t - puffAt; const f = burstAt < 0 ? 0 : t - burstAt, out = burstAt < 0 ? 1 : 1 - smooth(f / .07), dim = webAt < 0 ? 1 : 1 - .68 * smooth((t - webAt - .25) / .9);      // the light leaves the cracks, and its eyes are behind them
      for (const b of marks) { const k = t - b.t0; b.m.visible = b.t0 >= 0 && out > .01; if (!b.m.visible) continue; b.u.uGrow.value = (1 - Math.exp(-k * 20)) * .80 + .55 * smooth(k / 5); b.u.uFlash.value = .55 * Math.exp(-k * 17); b.u.uOut.value = out; b.u.uLit.value = (.42 + .75 * Math.exp(-k * 2.2)) * dim; }
      pane.m.visible = webAt >= 0; if (webAt >= 0) { const k = t - webAt; pane.u.uCrack.value = (1 - Math.exp(-k * 13)) * 3.6; pane.u.uFlash.value = burstAt < 0 ? .16 * Math.exp(-k * 14) : .34 * Math.exp(-f * 11); pane.u.uLit.value = (.45 + .6 * Math.exp(-k * 2)) * dim; }
      // It hangs in the air for half a second before it comes at you.
      if (burstAt >= 0) { pane.u.uFly.value = Math.max(.0002, f < .62 ? .30 * f + .11 * (1 - Math.exp(-f * 22)) : .296 + (f - .62) * (.30 + .62 * smooth((f - .62) / .45))); if (pane.u.uFly.value > 2.6) o.live = false; }
    },
    warm() { o.live = true; for (const b of marks) b.m.visible = true; pane.m.visible = true; pane.u.uFly.value = 9; puff.u.uAge.value = 9; },
  }; o.reset(); return o;
}
