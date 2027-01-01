// Light, wall and materials shared by every object. Palette: glass, steel, black, white and one accent.
import * as THREE from 'three';
import { detail } from './surface.js';

export const ACCENT = 0xff4a1c;

// How much work the graphics card gets. Chosen from its name, then lowered on the fly if frames come late.
// share: shadows and the view through glass are redrawn on alternate frames instead of together.
export const Q = { tier: 1, dpr: 1.25, glass: .55, shadow: 1536, share: true, dust: .8 };
export function chooseQuality(gl, phone) {
  let name = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); name = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''; } catch { /* keep the middle setting */ }
  const strong = /GeForce|RTX|GTX|Quadro|Radeon RX|Radeon Pro|Arc\(TM\) A|Apple M|Apple GPU/i.test(name), weak = /Intel|UHD|Iris|Mali|Adreno|PowerVR|Radeon\(TM\) Graphics|Vega|Basic Render|SwiftShader|llvmpipe/i.test(name);
  Object.assign(Q, strong && !phone ? { tier: 2, dpr: 1.5, glass: .7, shadow: 2048, share: false, dust: 1 } : weak || phone ? { tier: 0, dpr: phone ? 1.3 : 1, glass: .55, shadow: 1024, share: true, dust: .4 } : {});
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

// The void: black all around, with a few long lamps, so that bare metal draws itself out of the dark with nothing but reflections.
export function voidEnv(renderer) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050507, side: THREE.BackSide })));
  const lampAt = (w, h, pos, power, tint = 0xffffff, soft = 1) => { const g = new THREE.PlaneGeometry(w, h, 8, 8), c = [], q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = Math.abs(q.getX(i) / w * 2), y = Math.abs(q.getY(i) / h * 2), k = soft ? (1 - x ** 3) * (1 - y ** 3) + .02 : 1; c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), vertexColors: true, side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
  lampAt(11, 3.2, [0, 9.5, 3.5], 9); lampAt(1.7, 13, [-9, 1.5, 3.8], 13); lampAt(1.1, 12, [9.4, .5, 2.2], 10); lampAt(4, 7, [6.6, 3.5, 8.2], 1.1); lampAt(7, 9, [-3, 1, 11], .34);
  lampAt(.7, 12, [-6.4, 0, -8.4], 15, 0xcfe4ff); lampAt(.7, 12, [7, 0, -8], 15, 0xffd9c4); lampAt(12, 1.3, [0, -9.2, 4.5], 2.2, 0xff8a5c); lampAt(5, .5, [2, -5.4, 10], 1.6);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, .008, .1, 100, { size: 512 }); pm.dispose(); return rt.texture;
}

const P = (o) => new THREE.MeshPhysicalMaterial(o);
export const lacquer = (color, o = {}) => detail(P({ color, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, ...o }), .05, .10);
const S = (o) => new THREE.MeshStandardMaterial(o);
export const satin = (color, o = {}) => S({ color, roughness: .5, ...o });
export const metal = (color, o = {}) => detail(S({ color, roughness: .18, metalness: 1, ...o }), .20, .13);
export const steel = (o) => metal(0xd9dadc, o);
export const gunmetal = (o) => metal(0x4a4b50, { roughness: .26, ...o });
export const black = (o) => lacquer(0x0d0d0f, { roughness: .3, ...o });
export const white = (o) => lacquer(0xf4f4f2, { roughness: .4, ...o });
export const accent = (o) => lacquer(0xd42e00, { roughness: .34, specularIntensity: .45, envMapIntensity: .75, clearcoat: .4, clearcoatRoughness: .05, ...o });

// Real refraction: the glass samples whatever is rendered behind it, split slightly by colour.
export const glass = (o = {}) => detail(P({
  color: 0xffffff, roughness: 0, metalness: 0, transmission: 1, thickness: 1.5, ior: 1.5, dispersion: 5,
  attenuationColor: new THREE.Color(0xdfe9e6), attenuationDistance: 7, specularIntensity: 1, envMapIntensity: 1.15, ...o,
}), .05, .045, .3);
// Glass lets light through. Its shadow map is drawn as a fine checkerboard, which the shadow filter averages to half strength.
export function glassShadow() {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if ( mod( floor( gl_FragCoord.x ) + floor( gl_FragCoord.y ), 2. ) > .5 ) discard;'); };
  m.customProgramCacheKey = () => 'glass';
  return m;
}

