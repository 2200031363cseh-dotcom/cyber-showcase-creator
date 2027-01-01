// Surface detail, made here instead of downloaded: plaster, scratches, fingerprints, leaf shadows and the light that glass throws.
import * as THREE from 'three';

let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// Smooth noise that repeats every `n` pixels, summed over several sizes.
function noise(n, sizes) {
  const out = new Float32Array(n * n); let sum = 0, amp = 1;
  for (const c of sizes) {
    const g = Float32Array.from({ length: c * c }, rnd), at = [], fr = [];
    for (let i = 0; i < n; i++) { const f = i / n * c, k = Math.floor(f), t = f - k; at.push(k); fr.push(t * t * (3 - 2 * t)); }
    for (let y = 0; y < n; y++) { const a = at[y] * c, b = ((at[y] + 1) % c) * c, v = fr[y]; for (let x = 0; x < n; x++) { const p = at[x], q = (p + 1) % c, u = fr[x], s = g[a + p] + (g[a + q] - g[a + p]) * u, t = g[b + p] + (g[b + q] - g[b + p]) * u; out[y * n + x] += amp * (s + (t - s) * v); } }
    sum += amp; amp *= .56;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
function tile(data, n, format) {
  const t = new THREE.DataTexture(data, n, n, format); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const pen = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); };

// red: plaster. green: scratches. blue: fingerprints and wear. alpha: the bright web that light makes after passing through glass.
// wall: height and slope of the plaster. leaf: branch shadow, and a broad patchiness of light. Both are worked out once, so the wall needs one or two lookups.
export const grain = { value: null }, leaf = { value: null }, wall = { value: null };
export function makeSurfaces() {
  if (grain.value) return;
  const n = 512, plaster = noise(n, [6, 13, 29, 61, 127, 251]), wear = noise(n, [4, 9, 19, 41]), web = noise(n, [5, 11, 23]), c = pen(n);
  c.fillRect(0, 0, n, n); c.lineCap = 'round';
  for (let i = 0; i < 520; i++) { const x = rnd() * n, y = rnd() * n, l = 14 + rnd() * 120, a = (rnd() - .5) * .5 + (rnd() < .2 ? 1.4 : 0); c.strokeStyle = `rgba(255,255,255,${.08 + rnd() * .4})`; c.lineWidth = .4 + rnd() * .7; for (const ox of [0, -n]) for (const oy of [0, -n]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a) * l * .5, y + oy + Math.sin(a) * l * .5 + 3, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); } }
  const lines = c.getImageData(0, 0, n, n).data, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const w = Math.max(0, 1 - Math.abs(web[i] * 2 - 1) * 5.2);
    d[i * 4] = plaster[i] * 255; d[i * 4 + 1] = lines[i * 4]; d[i * 4 + 2] = Math.min(1, Math.max(0, (wear[i] - .46) * 4)) * 255; d[i * 4 + 3] = w * w * 255;
  }
  grain.value = tile(d, n, THREE.RGBAFormat);
  const h = new Uint8Array(n * n * 2), at = (x, y) => plaster[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 2, s = at(x, y) - at(x - 2, y + 2); h[i] = at(x, y) * 255; h[i + 1] = Math.min(255, Math.max(0, 128 + s * 420)); }
  wall.value = tile(h, n, THREE.RGFormat);
  // Twigs with leaves, drawn black on white and then softened, because the sun is not a point.
  const L = pen(n); L.fillStyle = '#fff'; L.fillRect(0, 0, n, n); L.fillStyle = L.strokeStyle = '#000';
  for (let k = 0; k < 9; k++) {
    const x0 = rnd() * n, y0 = rnd() * n, dir = -.5 + rnd() * 1.1 + (k % 2 ? Math.PI : 0), len = 190 + rnd() * 130, bend = (rnd() - .5) * 1.4;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
      let x = x0 + ox, y = y0 + oy, a = dir; L.lineWidth = 3.4; L.beginPath(); L.moveTo(x, y);
      const spots = []; for (let s = 0; s < 12; s++) { a += bend / 12; x += Math.cos(a) * len / 12; y += Math.sin(a) * len / 12; L.lineTo(x, y); spots.push([x, y, a]); }
      L.stroke();
      spots.forEach(([px, py, pa], s) => { const side = s % 2 ? 1 : -1, r = 24 * (1 - s / 26), b = pa + side * (.75 + (s % 3) * .12); L.save(); L.translate(px, py); L.rotate(b); L.beginPath(); L.moveTo(0, 0); L.bezierCurveTo(r * .6, -r * .62, r * 1.5, -r * .5, r * 2.1, 0); L.bezierCurveTo(r * 1.5, r * .5, r * .6, r * .62, 0, 0); L.fill(); L.restore(); });
    }
  }
  const src = L.getImageData(0, 0, n, n).data; let a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = src[i * 4];
  const blur = (r) => { for (const [sx, sy] of [[1, n], [n, 1]]) { for (let j = 0; j < n; j++) { let s = 0; for (let k = -r; k <= r; k++) s += a[j * sy + ((k + n) % n) * sx]; for (let i = 0; i < n; i++) { b[j * sy + i * sx] = s / (2 * r + 1); s += a[j * sy + ((i + r + 1) % n) * sx] - a[j * sy + ((i - r + n) % n) * sx]; } } [a, b] = [b, a]; } };
  blur(4); blur(4); blur(3);
  const lit = Float32Array.from(a); for (const r of [26, 26, 20]) blur(r);
  const two = new Uint8Array(n * n * 2); for (let i = 0; i < n * n; i++) { const j = ((Math.floor(i / n) * 1 + 190) % n) * n + (i % n + 230) % n; two[i * 2] = lit[i]; two[i * 2 + 1] = Math.min(255, Math.max(0, (a[j] - 95) * 1.75)); }
  leaf.value = tile(two, n, THREE.RGFormat);
}

// Fine wear for metal, lacquer and glass. Worked out from the object's own shape, so the models need no texture coordinates.
export function detail(m, scratch, smudge, scale = .37) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrain = grain; s.uniforms.uWear = { value: new THREE.Vector3(scratch, smudge, scale) };
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vDp, vDn;\nvoid main() { vDp = position; vDn = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform sampler2D uGrain; uniform vec3 uWear; varying vec3 vDp, vDn;\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        vec3 dn = abs( vDn ); vec2 duv = dn.x > dn.y && dn.x > dn.z ? vDp.zy : dn.y > dn.z ? vDp.xz : vDp.xy;
        vec4 wearTex = texture2D( uGrain, duv * uWear.z ); float wearOut = wearTex.g * uWear.x + wearTex.b * uWear.y;
        roughnessFactor = min( 1., roughnessFactor + wearOut );`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoatRoughness = min( 1., material.clearcoatRoughness + wearOut );\n#endif');
  };
  m.customProgramCacheKey = () => 'wear';
  return m;
}

// Sunlight through a branch, laid on whatever it falls on. Shared by the wall and the big letters so the shadows line up.
export const shade = { uLeaf: leaf, uTime: { value: 0 }, uFall: { value: 0 }, uShade: { value: 1 }, uSway: { value: new THREE.Vector4() }, uS1: { value: new THREE.Vector3() }, uS2: { value: new THREE.Vector3() } };
export const SHADE = `uniform sampler2D uLeaf; uniform float uTime, uFall, uShade; uniform vec3 uS1, uS2; uniform vec4 uSway;
float leaves( vec3 p ) {
  vec2 q = vec2( dot( p, uS1 ), dot( p, uS2 ) ), t = texture2D( uLeaf, q * .066 + uSway.xy + q.yx * uSway.zw ).rg;
  return smoothstep( .08, .92, t.r ) * mix( .5, 1., t.g );
}`;
// The branch sways: a slide and a slight lean, set once a frame.
export function sway(t) { shade.uTime.value = t; shade.uSway.value.set(Math.sin(t * .61) * .011 + Math.sin(t * 1.37) * .004, Math.cos(t * .47) * .009, Math.sin(t * .83) * .0022, Math.cos(t * 1.13) * .0018); }
export function sunAxes(sun) { const s = sun.clone().normalize(); shade.uS1.value.set(0, 1, 0).cross(s).normalize(); shade.uS2.value.crossVectors(s, shade.uS1.value); }

// The web of light under a glass object. `tint` set: amber, which stains the wall. Unset: clear glass, which brightens its own shadow.
export function throwLight(tint, split) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: tint ? THREE.NormalBlending : THREE.AdditiveBlending, defines: split && !tint ? { SPLIT: 1 } : {},
    uniforms: { uGrain: grain, uTime: shade.uTime, uAmt: { value: 0 }, uTurn: { value: 0 }, uCol: { value: new THREE.Color(tint || 0xffffff) } },
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D uGrain; uniform float uTime, uAmt, uTurn; uniform vec3 uCol;
      float web( vec2 p ){ return min( texture2D( uGrain, p + uTime * vec2( .013, .008 ) ).a, texture2D( uGrain, p * 1.17 + vec2( .41, .23 ) - uTime * vec2( .010, -.014 ) ).a ); }
      void main(){
        float d = length( v ) * 2., soft = smoothstep( 1., .2, d ); if ( soft <= 0. ) discard;
        vec2 p = mat2( cos( uTurn ), sin( uTurn ), -sin( uTurn ), cos( uTurn ) ) * v * vec2( .5, .62 ) + uTurn * .2;
        ${tint ? `float k = web( p * 1.3 ); gl_FragColor = vec4( uCol, clamp( ( .42 + k * 1.5 ) * pow( max( 0., 1. - d ), 1.3 ), 0., .9 ) * uAmt );\n#include <colorspace_fragment>` : `
        #ifdef SPLIT
          vec2 s = v * .012; vec3 w = vec3( web( p + s ), web( p ), web( p - s ) );
        #else
          vec3 w = vec3( web( p ) );
        #endif
        gl_FragColor = vec4( ( w * 1.25 + .06 ) * soft * uAmt, 1. );`}
      }` }));
  m.renderOrder = -5; m.visible = false; return m;
}

// Writing on the wall that only a torch shows.
export const torch = { uTorch: { value: new THREE.Vector2() }, uNight: { value: 0 } };
export function writing(lines, wide) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), h = 150; c.width = 1024; c.height = h * lines.length; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
  lines.forEach((t, i) => { let s = 104; do { x.font = `800 ${s}px "Mona Sans", sans-serif`; s -= 4; } while (x.measureText(t).width > 1000 && s > 20); x.fillText(t, 512, h * (i + .5)); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * c.height / c.width), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { map: { value: t }, ...torch, uCol: { value: new THREE.Color(0xff4a1c) } },
    vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v = uv; vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec2 v; varying vec3 w; uniform sampler2D map; uniform vec2 uTorch; uniform float uNight; uniform vec3 uCol; void main(){ float d = length( w.xy - uTorch ), k = smoothstep( 4.6, 2.2, d ); gl_FragColor = vec4( uCol * 1.15, texture2D( map, v ).a * k * uNight ); \n#include <colorspace_fragment>\n }' }));
  m.renderOrder = -4; m.visible = false; return m;
}
