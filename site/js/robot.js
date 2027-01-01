// The machine behind the wall. Worn white armour over steel, a black glass face, two lens eyes with shutters, and a jaw that opens in halves.
// Drawn for this site from scratch, part by part. Vertex colours carry shading (red) and how worn an edge is (green).
import * as THREE from 'three';
import { build } from './objects.js';
import { ACCENT } from './studio.js';
import { grain } from './surface.js';
import { grab } from './far.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Shared by every part: how hard it is running, the light behind it, the lamp beside it, and the time.
export const alive = { uT: { value: 0 }, uVein: { value: .6 }, uHot: { value: new THREE.Color(ACCENT) }, uEmber: { value: new THREE.Color().setRGB(1, .19, .035) }, uGlowAt: { value: V(0, 0, -6) }, uGlow: { value: 0 }, uKeyAt: { value: V(8, 8, 8) }, uKey: { value: 0 }, uVoice: { value: 0 }, uFilm: { value: 63 }, uRim: { value: 0 }, uRimAt: { value: V(-9, 7, -7) }, uRimC: { value: new THREE.Color(0xffffff) }, uDim: { value: 1 } };
const HEAD = `uniform sampler2D uGrain; uniform float uT, uVein, uGlow, uKey, uVoice, uFilm, uRim, uDim; uniform vec3 uHot, uEmber, uGlowAt, uKeyAt, uRimAt, uRimC; varying vec3 vRest, vRn; varying vec2 vInfo;
// Steel that has been heated grows a skin of oxide a few dozen nanometres thick, and the skin's thickness decides its colour: straw, copper, purple, blue, pale blue. Same sum as in a soap bubble.
vec3 film( float d ) { return .5 + .5 * cos( 30.16 * d / vec3( 640., 540., 455. ) ); }
vec3 lamp( vec3 at, float soft, vec3 n, vec3 v, vec3 base, float rough, float metal ) {      // one extra light, worked out here so that no other material has to know about it
  vec3 l = ( viewMatrix * vec4( at, 1. ) ).xyz + vViewPosition; float d2 = dot( l, l ); l *= inversesqrt( d2 );
  float dl = dot( n, l ), nl = max( 0., ( dl + soft ) / ( 1. + soft ) ), nh = max( 0., dot( n, normalize( l + v ) ) ), g = 2. / max( rough * rough * rough, .004 );
  return ( base * nl * ( 1. - metal ) + mix( vec3( .05 ), base, metal ) * exp2( g * 1.4427 * ( nh - 1. ) ) * min( ( g + 2. ) * .10, 5. ) * smoothstep( - .05, .15, dl ) ) / ( 1. + d2 * .0026 );
}`;
const WEAR = `float ao = vInfo.x, edge = vInfo.y; vec3 an = abs( vRn ); vec2 gu = an.x > an.y && an.x > an.z ? vRest.zy : an.y > an.z ? vRest.xz : vRest.xy; vec4 ga = texture2D( uGrain, gu * .075 ), gb = texture2D( uGrain, gu * .021 + .37 );
  float bare = smoothstep( .50, .62, edge * .52 + ( ga.r - .5 ) * .9 + ( gb.b - .3 ) * .35 ), chip = smoothstep( .60, .64, gb.r * .55 + ga.r * .45 + .06 * edge ), dirt = smoothstep( .95, .25, ao + ( ga.r - .5 ) * .5 );`;
const LIT = `vec3 vv = normalize( vViewPosition ); outgoingLight *= mix( .16, 1., ao ); outgoingLight += uEmber * uGlow * lamp( uGlowAt, .15, normal, vv, diffuseColor.rgb, roughnessFactor, metalnessFactor ) * ao * ao + vec3( 1., .97, .93 ) * uKey * lamp( uKeyAt, .05, normal, vv, diffuseColor.rgb, roughnessFactor, metalnessFactor ) * mix( .15, 1., ao ) + uRimC * uRim * lamp( uRimAt, .10, normal, vv, mix( diffuseColor.rgb, vec3( .8 ), .35 ), roughnessFactor, metalnessFactor ) * ao; outgoingLight *= uDim;\n#include <opaque_fragment>`;
function make(key, o, body = '', glow = '') {
  const m = new THREE.MeshStandardMaterial(o); m.vertexColors = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, alive, { uGrain: grain });
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vRest, vRn; varying vec2 vInfo;\nvoid main() { vRest = position; vRn = normal; vInfo = color.rg;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', HEAD + '\nvoid main() {').replace('#include <color_fragment>', WEAR).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + body).replace('#include <emissivemap_fragment>', glow).replace('#include <opaque_fragment>', LIT);
  };
  m.customProgramCacheKey = () => 'robot-' + key; return m;
}
const STEEL = 'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .78, .77, .75 ), bare * .6 ); diffuseColor.rgb *= 1. - .55 * dirt; roughnessFactor = clamp( roughnessFactor + ga.g * .22 + ga.b * .16 + dirt * .3 - bare * .06, .08, 1. );';
// Outer shell first, insides last: whatever the armour covers is then skipped instead of being shaded and painted over.
const ORDER = { armour: -9, orange: -8, steel: -7, gun: -6, lid: -5, ink: -3, glow: -3, glass: -3, dark: -2, rubber: -2 };
export function materials() {
  const temper = `vec3 fn = normalize( vNormal ); float ndv = abs( dot( fn, normalize( vViewPosition ) ) ), flow = sin( vRest.y * .42 + vRest.x * .30 + gb.r * 7. ) * .5 + sin( vRest.z * .5 - vRest.y * .23 + ga.r * 2. ) * .5;
    float heat = uFilm + flow * 13. + ( ga.r - .5 ) * 7. - edge * 20. - ( 1. - ao ) * 16.; vec3 oil = film( heat * mix( .46, 1.10, smoothstep( .05, .95, ndv ) ) ); oil = pow( oil, vec3( 1.2 ) ) * 1.45 + .025; float worn = max( bare, chip * .45 );
    diffuseColor.rgb = mix( oil, vec3( .74, .70, .66 ), worn * .75 ) * ( 1. - .55 * dirt ); metalnessFactor = 1.; roughnessFactor = clamp( .16 + ga.g * .20 + ga.b * .12 + dirt * .22 + gb.r * .08 - bare * .04, .1, 1. );`;
  const paint = 'float worn = max( bare, chip * .9 ); diffuseColor.rgb *= ( .80 + .28 * gb.r ) * ( 1. - .72 * dirt ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .62, .52, .42 ), smoothstep( .42, .8, gb.g * .6 + ( 1. - ao ) * .7 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .30, .295, .29 ), worn ); metalnessFactor = worn; roughnessFactor = mix( .42 + ga.b * .25 + dirt * .3, .34 + ga.r * .2, worn );';
  const M = {
    armour: make('temper', { color: 0xffffff, roughness: .2, metalness: 1, envMapIntensity: 1.5 }, temper), orange: make('paint', { color: 0xd43a08, roughness: .4, envMapIntensity: .5 }, paint), ink: make('ink', { color: 0x141416, roughness: .6, envMapIntensity: .3 }, 'if ( ga.r + gb.r * .5 > .86 ) discard;'),
    steel: make('steel', { color: 0x9d9ea6, metalness: 1, roughness: .24, envMapIntensity: 1.3 }, STEEL), gun: make('steel', { color: 0x2e2f38, metalness: 1, roughness: .28, envMapIntensity: 1.5 }, STEEL), lid: make('steel', { color: 0x54565c, metalness: 1, roughness: .28, envMapIntensity: 1.2 }, STEEL),
    dark: make('dark', { color: 0x0b0b0d, roughness: .6, envMapIntensity: .35, side: THREE.DoubleSide }), rubber: make('dark', { color: 0x101012, roughness: .78, envMapIntensity: .3, side: THREE.DoubleSide }), glass: make('glass', { color: 0x040405, roughness: .06, envMapIntensity: .8 }, 'roughnessFactor = .05 + ga.g * .10 + ga.b * .07;'),
    glow: make('glow', { color: 0x1a0601, roughness: .5, envMapIntensity: .2 }, '', 'totalEmissiveRadiance += uHot * ( .5 + 1.5 * uVein + 3. * uVoice );'),
  };
  return M;
}
// The lens: a sensor deep inside, a ring of blades that opens and shuts, and lights around it.
const lens = () => new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...alive, uOpen: { value: .5 }, uFire: { value: .7 }, uLook: { value: V(0, 0, 1) }, uFocus: { value: 0 } },
  vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
  fragmentShader: `varying vec2 q; uniform float uOpen, uFire, uFocus, uT; uniform vec3 uHot, uLook; const float N = 9.;
    vec3 film( float d ) { return .5 + .5 * cos( 30.16 * d / vec3( 640., 540., 455. ) ); }
    void main() {
      vec2 par = uLook.xy / max( .35, uLook.z ); vec2 p = q + par * .16; float r = length( p ), a = atan( p.y, p.x ), rim = length( q ); vec3 c = vec3( .004 );
      // blades: each one a straight edge, turned a little past the last, and heated to its own colour
      float hole = mix( .06, .60, uOpen ), tw = uOpen * 1.1, d = -9., id = 0.; for ( float i = 0.; i < N; i ++ ) { float t = i * 6.2831853 / N + tw; float e = dot( p, vec2( cos( t ), sin( t ) ) ); if ( e > d ) { d = e; id = i; } }
      float th = id * 6.2831853 / N + tw, along = dot( p, vec2( - sin( th ), cos( th ) ) ), brush = .5 + .5 * sin( along * 260. + d * 40. );
      vec3 blade = film( 44. + 26. * fract( id * .37 ) + along * 22. + par.x * 9. ) * ( .10 + .20 * smoothstep( - .6, .7, along + par.y * .3 ) ) * ( .8 + .2 * brush ) + vec3( .55, .42, .34 ) * smoothstep( .022, .0, abs( d - hole - .012 ) ) + uHot * uFire * .22 * smoothstep( .34, .0, d - hole );
      // behind the blades: rings of glass going down to the sensor
      vec2 s = q + par * .62; float k = length( s ), sa = atan( s.y, s.x ); vec3 deep = uHot * uFire * ( 2.8 * smoothstep( .17, .05, k ) + 1.1 * exp( - k * k * 20. ) + .30 * smoothstep( .016, .0, abs( length( q + par * .4 ) - .34 ) ) + .14 * smoothstep( .014, .0, abs( length( q + par * .3 ) - .47 ) ) + .10 * smoothstep( .30, .34, k ) * step( .5, fract( sa * 11.46 ) ) * smoothstep( .44, .40, k ) ) + vec3( 1., .86, .74 ) * uFire * 1.5 * smoothstep( .065, .02, k );
      deep *= .84 + .16 * sin( s.y * 210. + uT * 9. ); deep += film( 58. + 60. * length( q + par * .5 ) ) * .05 * smoothstep( .1, .7, length( q - par * .4 + .2 ) ); c = mix( deep, blade, smoothstep( hole - .006, hole + .006, d ) );
      float ring = smoothstep( .72, .735, rim ); c = mix( c, vec3( .010, .010, .013 ), ring ); float qa = atan( q.y, q.x ) / 6.2831853; c += vec3( .16, .15, .15 ) * ring * step( fract( qa * 120. ), .22 ) * smoothstep( .765, .77, rim ) * smoothstep( mod( floor( qa * 120. ), 10. ) < .5 ? .81 : .788, mod( floor( qa * 120. ), 10. ) < .5 ? .805 : .784, rim );
      float led = floor( fract( qa + uFocus ) * 24. ), lx = fract( qa * 24. + uFocus * 24. ) - .5; c += uHot * uFire * 1.5 * smoothstep( .30, .16, length( vec2( lx, ( rim - .885 ) * 9. ) ) ) * ( mod( led, 3. ) < 1. ? 1. : .14 );
      gl_FragColor = vec4( c, 1. );\n#include <colorspace_fragment>\n }` });
const flare = () => new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .03, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.6 });

const rest = () => new Promise((ok) => setTimeout(ok, 0));
// Many stiff parts become a few meshes, one for each material, so the graphics card is called a dozen times instead of a hundred. Every part keeps its own bone.
function weld(list, bones, M, flip = 1) {
  const by = new Map(); for (const [node, bone] of list) node.traverse((o) => { if (o.isMesh) { const k = o.material.name; by.has(k) || by.set(k, []); by.get(k).push([o.geometry, bone]); } });
  const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), out = [];
  for (const [k, l] of by) {
    let n = 0, m = 0; for (const [g] of l) { n += g.attributes.position.count; m += g.index.count; } const p = new Float32Array(n * 3), q = new Int8Array(n * 3), c = new Uint8Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), ix = new (n > 65535 ? Uint32Array : Uint16Array)(m); let a = 0, b = 0;
    for (const [g, bone] of l) {
      const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, z = P.length / 3; p.set(P, a * 3); q.set(N, a * 3); if (g.attributes.color) c.set(g.attributes.color.array, a * 3); else c.fill(255, a * 3, (a + z) * 3);
      if (flip < 0) for (let i = a * 3; i < (a + z) * 3; i += 3) { p[i] *= -1; q[i] *= -1; } for (let i = 0; i < z; i++) { si[(a + i) * 4] = bone; sw[(a + i) * 4] = 255; }
      for (let i = 0; i < I.length; i += 3) { ix[b + i] = I[i] + a; ix[b + i + 1] = I[i + (flip < 0 ? 2 : 1)] + a; ix[b + i + 2] = I[i + (flip < 0 ? 1 : 2)] + a; } a += z; b += I.length;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const o = new THREE.SkinnedMesh(g, M[k] || M.steel); o.bind(skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.castShadow = k !== 'glow' && k !== 'ink' && k !== 'glass'; o.receiveShadow = true; o.renderOrder = ORDER[k] ?? -4; out.push(o);
  }
  return out;
}
const aimer = new THREE.Quaternion(), tip = V();
export async function robot() {
  const r = await grab('models/robot.json'); if (!r.ok) throw new Error('robot: ' + r.status); const { gz } = await r.json(), bytes = Uint8Array.from(atob(gz), (c) => c.charCodeAt(0)); await rest();
  const D = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); await rest();
  const src = build(D.head); await rest(); const limb = build(D.arm); await rest(); const M = materials(), get = (n) => src.getObjectByName(n);
  // the body is one tree of joints: chest, neck, head, and everything that moves on the head
  const body = new THREE.Group(), chest = new THREE.Bone(), neck = new THREE.Bone(), joint = new THREE.Bone(), skull = new THREE.Bone(), bones = [], list = [], B = {};
  chest.position.set(0, -17, -6); neck.position.set(0, 3.5, 2.5); joint.position.set(0, 8, 2); skull.position.set(0, 5.5, 1.5); body.add(chest); chest.add(neck); neck.add(joint); joint.add(skull);
  const bone = (name, part, parent, own) => { const b = own || new THREE.Bone(); if (!own) { b.position.copy(get(part).position); parent.add(b); } b.userData.home = b.position.clone(); B[name] = b; list.push([get(part), bones.length]); bones.push(b); return b; };
  bone('skull', 'skull', null, skull); for (const n of ['jawL', 'jawR', 'browL', 'browR', 'eyeL', 'eyeR', 'lidUL', 'lidUR', 'lidDL', 'lidDR']) bone(n, n, skull); const collar = new THREE.Bone(); collar.position.set(0, .4, .6); collar.rotation.x = .1; chest.add(collar); bone('collar', 'collar', null, collar);
  const loose = (part) => { const b = new THREE.Bone(); body.add(b); list.push([get(part), bones.length]); bones.push(b); return b; }, rings = Array.from({ length: 7 }, () => loose('vert')), rams = [];
  for (const k of [1, -1]) { rams.push({ a: loose('sleeve'), b: loose('rodp'), from: V(k * 7.0, 2.6, 2.6), to: V(k * 6.45, -6.4, 4.6).sub(get(k > 0 ? 'jawL' : 'jawR').position), top: skull, end: B[k > 0 ? 'jawL' : 'jawR'] }); for (const z of [3.6, -2.6]) rams.push({ a: loose('nsleeve'), b: loose('nrod'), from: V(k * 5.4, 1.2, z), to: V(k * 4.3, -5.2, z * .55), top: collar, end: skull }); }
  body.add(...weld(list, bones, M)); await rest();
  // glass eyes
  const eyes = ['L', 'R'].map((k) => { const e = B['eye' + k], l = lens(), disc = new THREE.Mesh(new THREE.CircleGeometry(1, 56), l), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, .62), flare()); disc.scale.setScalar(1.26); disc.position.z = 1.25; dome.rotation.x = Math.PI / 2; dome.scale.set(1.98, 1.98, 1.75); dome.position.z = .22; disc.frustumCulled = dome.frustumCulled = false; e.add(disc, dome); return { e, l }; });
  // light from the eyes, seen in the dust
  const cone = new THREE.CylinderGeometry(.9, 13, 62, 28, 1, true); cone.translate(0, -31, 0); cone.rotateX(-Math.PI / 2); const ray = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...alive, uAmt: { value: 0 } },
    vertexShader: 'varying float d, f; void main(){ d = position.z / 62.; vec4 m = modelViewMatrix * vec4( position, 1. ); f = abs( dot( normalize( normalMatrix * normal ), normalize( - m.xyz ) ) ); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float d, f; uniform vec3 uHot; uniform float uAmt; void main(){ gl_FragColor = vec4( uHot * uAmt * pow( f, 2.2 ) * pow( 1. - d, 2.4 ), 1. );\n#include <colorspace_fragment>\n }' });
  eyes.forEach(({ e }) => { const c = new THREE.Mesh(cone, ray); c.position.z = 1.6; c.frustumCulled = false; c.renderOrder = 6; e.add(c); });
  // cables down the neck
  const CN = 6, CS = 16, CR = 6, cg = new THREE.BufferGeometry(), cp = new Float32Array(CN * (CS + 1) * CR * 3), cn = new Float32Array(cp.length), ci = []; for (let c = 0; c < CN; c++) for (let i = 0; i < CS; i++) for (let j = 0; j < CR; j++) { const o = c * (CS + 1) * CR, a = o + i * CR + j, b = o + i * CR + (j + 1) % CR; ci.push(a, b, a + CR, b, b + CR, a + CR); }
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(cn, 3)); cg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cp.length).fill(.8), 3)); cg.setIndex(ci); const cables = new THREE.Mesh(cg, M.rubber); cables.frustumCulled = false; cables.castShadow = cables.receiveShadow = true; body.add(cables);
  const J = D.rig.joints.map((v) => V(...v)), TIP = D.rig.tips.map((v) => V(...v)), order = ['upper', 'fore', 'hand', ...Array.from({ length: 15 }, (_, i) => `f${i / 3 | 0}${i % 3}`)], arms = [];
  for (const side of [1, -1]) { const ab = J.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; return o; }), g = new THREE.Group(); g.add(...ab, ...weld(order.map((n, i) => [limb.getObjectByName(n), i]), ab, M, side)); arms.push(arm(g, ab, J.map((v) => V(v.x * side, v.y, v.z)), TIP.map((v) => V(v.x * side, v.y, v.z)), D.rig.parents, side)); await rest(); }
  const inv = new THREE.Matrix4(), p0 = V(), p1 = V(), p2 = V(), p3 = V(), q = V(), n1 = V(), n2 = V(), tan = V(), local = (o, v, out) => out.copy(v).applyMatrix4(o.matrixWorld).applyMatrix4(inv), bez = (t, out) => { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(p0, u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(p3, t * t * t); };
  return {
    body, chest, neck, skull: joint, head: skull, B, eyes, arms, ray, M,
    // o: jaw, split, brow (down in the middle), lift, up / down (how far the shutters are open, 0 to 1), open (the lens blades), fire, focus, eyeY, eyeX
    face(o) {
      for (const [k, s] of [['L', 1], ['R', -1]]) { B['jaw' + k].rotation.set(o.jaw * .62, s * o.split * .30, s * o.split * .05); const b = B['brow' + k]; b.rotation.z = s * o.brow * .30; b.position.copy(b.userData.home); b.position.y += o.lift * .9 - o.brow * .35; b.position.z += o.lift * .2; B['lidU' + k].rotation.set(-o.up * 1.12 + o.eyeX * .5, 0, s * o.brow * .26); B['lidD' + k].rotation.set(o.down * 1.12 + o.eyeX * .4, 0, s * o.brow * .10); B['eye' + k].rotation.set(o.eyeX, o.eyeY, 0); }
      for (const { l } of eyes) { l.uniforms.uOpen.value = o.open; l.uniforms.uFire.value = o.fire; l.uniforms.uFocus.value = o.focus; }
    },
    // after the joints are set: neck rings, cables and pistons follow
    settle(apart = 0) {
      body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert(); local(collar, p0.set(0, .6, 0), p0); local(collar, p1.set(0, 7, 0), p1); local(skull, p3.set(0, -4.4, -2.2), p3); local(skull, p2.set(0, -9.5, -3.6), p2);
      rings.forEach((b, i) => { const t = (i + .5) / rings.length; bez(t, b.position); bez(Math.min(1, t + .03), q); tan.copy(q).sub(b.position).normalize(); b.quaternion.setFromUnitVectors(tip.set(0, 0, 1), tan); if (apart) b.position.y += (i - 3) * apart * 1.5; }); cables.visible = apart < .25;
      for (let c = 0; c < CN; c++) { const a = c * 1.047 + .5, bulge = 3.9 + (c % 2) * .5, r0 = c % 3 ? .36 : .52; for (let i = 0; i <= CS; i++) { const t = i / CS; bez(t, q); bez(Math.min(1, t + .02), tan); if (t < 1) tan.sub(q).normalize(); else tan.set(0, 1, 0); n1.set(1, 0, 0).addScaledVector(tan, -tan.x).normalize(); n2.copy(tan).cross(n1); const w = bulge + Math.sin(t * 3.14) * 1.1, x = q.x + (n1.x * Math.cos(a) + n2.x * Math.sin(a)) * w, y = q.y + (n1.y * Math.cos(a) + n2.y * Math.sin(a)) * w, z = q.z + (n1.z * Math.cos(a) + n2.z * Math.sin(a)) * w; for (let j = 0; j < CR; j++) { const e = j / CR * 6.2832, k = (c * (CS + 1) + i) * CR + j, ux = n1.x * Math.cos(e) + n2.x * Math.sin(e), uy = n1.y * Math.cos(e) + n2.y * Math.sin(e), uz = n1.z * Math.cos(e) + n2.z * Math.sin(e); cp[k * 3] = x + ux * r0; cp[k * 3 + 1] = y + uy * r0; cp[k * 3 + 2] = z + uz * r0; cn[k * 3] = ux; cn[k * 3 + 1] = uy; cn[k * 3 + 2] = uz; } } }
      cg.attributes.position.needsUpdate = cg.attributes.normal.needsUpdate = true;
      for (const m of rams) { local(m.top, m.from, p1); local(m.end, m.to, p2); tan.copy(p2).sub(p1); const L = tan.length(); tan.normalize(); aimer.setFromUnitVectors(tip.set(0, 0, 1), tan); m.a.position.copy(p1); m.a.quaternion.copy(aimer); m.b.quaternion.copy(aimer); m.b.position.copy(p2).addScaledVector(tan, -Math.min(L - .4, m.top === collar ? 7 : 5)); if (apart) { const o = Math.sign(p1.x) * apart * 9; m.a.position.x += o; m.b.position.x += o * 1.5; m.a.position.z += apart * 4; } }
    },
  };
}

// Bends an arm so its wrist reaches a place, turns the hand, and curls the fingers. Everything is in the arm's own units, centimetres.
function arm(mesh, bones, J, TIP, par, side) {
  const D = bones.map(() => new THREE.Matrix4()), X = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Matrix4(), v = V(), basis = (d, p) => { const z = d.clone().normalize(), x = p.clone().addScaledVector(z, -p.dot(z)).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z); };
  const L1 = J[1].distanceTo(J[0]), L2 = J[2].distanceTo(J[1]), u0 = J[1].clone().sub(J[0]), f0 = J[2].clone().sub(J[1]), hinge = u0.clone().cross(f0).normalize();      // the way the elbow is bent at rest
  const finger = J[9].clone().sub(J[2]).normalize(), across = J[6].clone().sub(J[15]).normalize(), palm = finger.clone().cross(across).normalize().multiplyScalar(side), rest = [basis(u0, hinge).invert(), basis(f0, hinge).invert(), basis(finger, palm).invert()];
  const about = (i, m, at) => D[i].makeTranslation(at.x, at.y, at.z).multiply(m).multiply(A.makeTranslation(-J[i].x, -J[i].y, -J[i].z));
  const elbow = V(), dir = V(), pole = V(), twist = V(), curl = [0, 0, 0, 0, 0];
  return {
    mesh, side, palm, finger,
    // s: shoulder, w: wrist, out: where the elbow points, fd / pd: directions of the fingers and of the palm, c: curl of thumb and four fingers (0 flat, 1 fist), spread
    pose({ s, w, out, fd, pd, c, spread = 0, burst = 0 }) {
      dir.copy(w).sub(s); let d = dir.length(); const reach = (L1 + L2) * .995; const wrist = d > reach ? s.clone().addScaledVector(dir, reach / d) : w; d = Math.min(d, reach); dir.normalize();
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); pole.copy(out).addScaledVector(dir, -out.dot(dir)).normalize(); elbow.copy(s).addScaledVector(dir, a).addScaledVector(pole, h);
      const u = elbow.clone().sub(s), f = wrist.clone().sub(elbow), hg = u.clone().cross(f).normalize(); if (hg.lengthSq() < .5) hg.copy(hinge);
      about(0, X.copy(basis(u, hg)).multiply(rest[0]), s);
      // the forearm turns half way with the hand, as real ones do
      const hand = basis(fd, pd).multiply(rest[2]), fore = basis(f, hg).multiply(rest[1]), hq = new THREE.Quaternion().setFromRotationMatrix(hand), fq = new THREE.Quaternion().setFromRotationMatrix(fore), rel = hq.clone().multiply(fq.clone().invert()), ax = f.clone().normalize(), t = 2 * Math.atan2(rel.x * ax.x + rel.y * ax.y + rel.z * ax.z, rel.w); let tw = t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t; tw = Math.max(-1.5, Math.min(1.5, tw)) * .6;
      about(1, X.makeRotationFromQuaternion(Q.setFromAxisAngle(ax, tw).multiply(fq)), elbow); about(2, hand, wrist);
      for (let i = 3; i < J.length; i++) {
        const n = (i - 3) / 3 | 0, k = (i - 3) % 3, bone = TIP[i].clone().sub(J[i]).normalize(), axis = n ? bone.clone().cross(palm).normalize() : bone.clone().cross(palm.clone().multiplyScalar(.6).add(across.clone().multiplyScalar(-.8))).normalize(), amt = c[n] * (n ? [1.25, 1.65, 1.0][k] : [.5, .7, .9][k]);
        Q.setFromAxisAngle(axis, amt); if (!k && n) Q.premultiply(new THREE.Quaternion().setFromAxisAngle(palm, spread * (2.5 - n) * .16 * side)); X.makeRotationFromQuaternion(Q); about(i, X, J[i]); D[i].premultiply(D[par[i]]);
      }
      bones.forEach((b, i) => { b.matrix.copy(D[i]); if (burst) { const e = b.matrix.elements, k = i < 3 ? .10 + i * .22 : 1.1, c0 = i < 3 ? s : wrist; e[12] += (e[12] - c0.x) * k * burst; e[13] += (e[13] - c0.y) * k * burst + (i < 3 ? 0 : (wrist.y - s.y) * .54 * burst); e[14] += (e[14] - c0.z) * k * burst; if (i > 2) { e[12] += (wrist.x - s.x) * .54 * burst; e[14] += (wrist.z - s.z) * .54 * burst; } } b.matrixWorldNeedsUpdate = true; });
    },
  };
}
