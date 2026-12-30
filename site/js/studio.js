// Light, wall and materials shared by every object. Palette: glass, steel, black, white and one accent.
import * as THREE from 'three';

export const ACCENT = 0xff4a1c;

// How much work the graphics card gets. Chosen from its name, then lowered on the fly if frames come late.
export const Q = { tier: 1, dpr: 1.25, glass: .5, shadow: 1536, every: 2, dust: 1 };
export function chooseQuality(gl, phone) {
  let name = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); name = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''; } catch { /* keep the middle setting */ }
  const strong = /GeForce|RTX|GTX|Quadro|Radeon RX|Radeon Pro|Arc\(TM\) A|Apple M|Apple GPU/i.test(name), weak = /Intel|UHD|Iris|Mali|Adreno|PowerVR|Radeon\(TM\) Graphics|Vega|Basic Render|SwiftShader|llvmpipe/i.test(name);
  Object.assign(Q, strong && !phone ? { tier: 2, dpr: 1.5, glass: .7, shadow: 2048, every: 1, dust: 1 } : weak || phone ? { tier: 0, dpr: phone ? 1.3 : 1, glass: .55, shadow: 1024, every: 2, dust: .6 } : {});
}
// Clear glass needs one look at the scene behind it, not the sixteen that frosted glass does.
THREE.ShaderChunk.transmission_pars_fragment = THREE.ShaderChunk.transmission_pars_fragment.replace(/return textureBicubic\( transmissionSamplerMap, fragCoord\.xy, lod \);/, 'return textureLod( transmissionSamplerMap, fragCoord.xy, lod );');

// A photo studio with soft boxes all around. It is only ever seen as reflections.
export function studioEnv(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x85868a, side: THREE.BackSide })));
  const box = (w, h, pos, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  // Graded fill in front, so flat metal facing us runs from dark to light.
  const g = new THREE.PlaneGeometry(18, 18, 1, 8), col = [];
  for (let i = 0; i < g.attributes.position.count; i++) { const t = g.attributes.position.getY(i) / 18 + .5, k = .16 + 1.3 * t * t; col.push(k, k, k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const fill = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); fill.position.z = 9.2; s.add(fill);
  box(9, 5, [0, 9, 2], 10);
  box(2.4, 11, [-8.6, 2, 4.5], 9);
  box(.25, 11, [-7.2, 2, 5.6], .02);
  box(1.6, 9, [8.8, 1, 3.4], 7);
  box(7, 1.3, [2.5, 4.6, 7.8], 4);
  box(14, 3, [0, -9.5, 0], .5);
  box(.6, 10, [-5, 0, -8.6], 9); box(.6, 10, [5.6, 0, -8.6], 9);
  box(5, 14, [9.6, 0, -3.5], .02); box(5, 14, [-9.6, 0, -3.5], .02);
  box(1.2, 10, [6.6, -1, 7.2], .03);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, .012, .1, 100, { size: 512 });
  pm.dispose();
  return rt.texture;
}

const P = (o) => new THREE.MeshPhysicalMaterial(o);
export const lacquer = (color, o = {}) => P({ color, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, ...o });
const S = (o) => new THREE.MeshStandardMaterial(o);
export const satin = (color, o = {}) => S({ color, roughness: .5, ...o });
export const metal = (color, o = {}) => S({ color, roughness: .18, metalness: 1, ...o });
export const steel = (o) => metal(0xd9dadc, o);
export const gunmetal = (o) => metal(0x4a4b50, { roughness: .26, ...o });
export const black = (o) => lacquer(0x0d0d0f, { roughness: .3, ...o });
export const white = (o) => lacquer(0xf4f4f2, { roughness: .4, ...o });
export const accent = (o) => lacquer(0xd42e00, { roughness: .34, specularIntensity: .45, envMapIntensity: .75, clearcoat: .4, clearcoatRoughness: .05, ...o });

// Real refraction: the glass samples whatever is rendered behind it, split slightly by colour.
export const glass = (o = {}) => P({
  color: 0xffffff, roughness: 0, metalness: 0, transmission: 1, thickness: 1.5, ior: 1.5, dispersion: 5,
  attenuationColor: new THREE.Color(0xdfe9e6), attenuationDistance: 7, specularIntensity: 1, envMapIntensity: 1.15, ...o,
});
// Glass lets light through. Its shadow map is drawn as a fine checkerboard, which the shadow filter averages to half strength.
export function glassShadow() {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if ( mod( floor( gl_FragCoord.x ) + floor( gl_FragCoord.y ), 2. ) > .5 ) discard;'); };
  m.customProgramCacheKey = () => 'glass';
  return m;
}

// The room: a round hall with a ramp spiralling down its wall. It moves with the page, so scrolling
// feels like travelling down the spiral. A light strip runs along the ramp when the lights go down.
export const TONES = { light: ['#f3f3f1', '#c9c9c5'], dark: ['#26272a', '#070708'] };
export const SUN_AT = [-4.4, 6.6, 18];
export const PITCH = 9.4, FRONT = -4.2, BACK = -6;
const SUN = new THREE.Vector3(...SUN_AT).normalize();
export function rotunda() {
  const HALF = 21, step = FRONT - BACK, band = PITCH * .36;
  // cross-section of the ramp, bottom to top: [height, how far it stands out, light reaching it, distance to the light strip]
  const prof = [[0, 0, .5, 0], [.02, .06, .5, 0], [.03, step * .5, .55, 0], [.04, step - .16, .7, 0], [.06, step - .05, .85, 0], [.16, step, .97, 1], [.24, step, 1, .2], [band - .3, step, 1.02, 0], [band - .1, step - .02, 1.08, 0], [band, step - .12, 1.12, 0], [band, step - .5, .8, 0], [band - .06, step - .62, .62, 0], [band - .05, .1, .66, 0], [band + .12, 0, .74, 0]];
  for (let k = 1; k <= 8; k++) { const t = k / 8; prof.push([band + .12 + (PITCH - band - .12) * t, 0, .8 - .3 * t * t, 0]); }
  const A = 78, turns = 4, pos = [], nor = [], info = [], idx = [], n = prof.length;
  for (let s = 0; s < turns; s++) for (let a = 0; a <= A; a++) {
    const x = (a / A - .5) * 2 * HALF, bow = .0105 * x * x + .00004 * x ** 4, lean = Math.atan(.021 * x + .00016 * x ** 3), lift = x * .135 + .0009 * x * Math.abs(x);
    prof.forEach(([h, d, light, strip], i) => {
      const p0 = prof[Math.max(0, i - 1)], p1 = prof[Math.min(n - 1, i + 1)], dh = p1[0] - p0[0], dd = p1[1] - p0[1], l = Math.hypot(dh, dd) || 1;
      const nr = dh / l, ny = -dd / l;                                  // outward and vertical parts of the normal
      pos.push(x - Math.sin(lean) * d, h + lift + (s - turns / 2) * PITCH, BACK + bow + Math.cos(lean) * d);
      nor.push(-Math.sin(lean) * nr, ny, Math.cos(lean) * nr);
      // glow on the recess and the underside just below the strip of the turn above
      const below = i > 13 ? Math.exp(-(PITCH - h) * 1.5) : i < 5 ? .6 : 0;
      info.push(light, strip, below);
      if (a < A && i < n - 1) { const v = (s * (A + 1) + a) * n + i; idx.push(v, v + n, v + 1, v + 1, v + n, v + n + 1); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3)); g.setIndex(idx);
  const m = new THREE.ShadowMaterial(); m.transparent = false; m.toneMapped = false; m.side = THREE.DoubleSide;
  const col = (c) => ({ value: new THREE.Color(c) });
  const u = { uTone: { value: 0 }, uTime: { value: 0 }, uAim: { value: new THREE.Vector2(.5, .6) }, uRes: { value: new THREE.Vector2(1, 1) }, uSun: { value: SUN }, uHot: col(ACCENT), a0: col(TONES.light[0]), a1: col(TONES.light[1]), b0: col(TONES.dark[0]), b1: col(TONES.dark[1]) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 info; varying vec3 vI, vN, vP;\nvoid main() { vI = info; vN = normal; vP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', 'uniform float uTone, uTime; uniform vec2 uAim, uRes; uniform vec3 uSun, uHot, a0, a1, b0, b1; varying vec3 vI, vN, vP;\nvoid main() {')
      .replace(/gl_FragColor = vec4\([^;]*;/, `
        vec2 q = gl_FragCoord.xy / uRes;
        float g = smoothstep( 0., 1.1, length( ( q - uAim ) * vec2( uRes.x / uRes.y, 1. ) ) );
        float lamb = max( 0., dot( normalize( vN ), uSun ) );
        float lit = vI.x * mix( .8, 1.05, lamb );
        lit = mix( lit, mix( 1., lit, .8 ), 1. - uTone );
        vec3 c = mix( mix( a0, a1, g ), mix( b0, b1, g ), uTone ) * lit;
        c *= 1. - ( 1. - getShadowMask() ) * mix( .42, .78, uTone );
        float run = .55 + .45 * sin( vP.x * .35 - uTime * 1.3 );
        float strip = smoothstep( .55, 1., vI.y );
        c = mix( c, uHot * ( 1. + .5 * run ), strip * uTone );
        c += uHot * vI.z * .3 * uTone * ( .5 + .5 * run );
        float n = fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - .5;
        gl_FragColor = vec4( c * ( 1. + n * .02 ), 1. );`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.u = u;
  return mesh;
}
