// Papel avulso fora do bloco costurado do livro: os marcadores recortados e a cartela sobre a mesa.
// Compartilha as mesmas texturas de fibra, relevo, tom e envelhecimento das páginas do livro.
import * as THREE from 'three';
import { BEIRA, imagem } from './adesivos.js';
import { COMMON, paperUniforms } from './bookmats.js';
import { applyPaper } from './paper.js';
import { FAR_CM, NEAR_CM } from './papermaps.js';
import { roomUniforms, ROOM_GLSL } from './room.js';
import { roomLight, ROOM_LIGHT_GLSL, OPEN } from './roomlight.js';
import { CLEAN, LEAF_YEARS_GLSL, YEARS_GLSL } from './years.js';

const VERT = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec2 vCm;
#ifndef FOLHA
attribute vec2 cm;
attribute vec3 cor;
attribute vec3 par;
attribute float sorte;
varying vec3 vCor;
varying vec3 vPar;
varying float vSorte;
#else
uniform vec2 pageSize;
#endif
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vN = mat3(modelMatrix) * normal;
  vUv = uv;
#ifndef FOLHA
  vCm = cm;
  vCor = cor;
  vPar = par;
  vSorte = sorte;
#else
  vCm = uv * pageSize;
#endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
varying vec2 vCm;
uniform sampler2D paperNear;
uniform sampler2D paperFar;
uniform sampler2D paperSkin;
uniform vec4 skinK;
uniform vec3 skinMean;
uniform vec3 paperTint;
uniform vec2 reliefK;
uniform float grainK;
uniform float laidK;
uniform vec4 vida; // tom de idade, manchas, desgaste, ondulação
uniform sampler2D arte;
#ifdef FOLHA
uniform vec2 pageSize;
${LEAF_YEARS_GLSL}
#else
varying vec3 vCor;
varying vec3 vPar;
varying float vSorte;
#endif
${COMMON}
${YEARS_GLSL}
${ROOM_GLSL}
${ROOM_LIGHT_GLSL}
void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vP);
#ifdef FOLHA
  vec2 q = vCm + vec2(4.3, 7.7);
#else
  vec2 q = vCm + 9.0 * vec2(vSorte, fract(vSorte * 7.31));
#endif
  vec3 fibres = texture2D(paperNear, q / ${NEAR_CM.toFixed(1)}).rgb;
  vec4 pulp = texture2D(paperFar, q / ${FAR_CM.toFixed(1)});
  vec3 pele = vec3(1.0);
  if (skinK.x > 0.5) pele = texture2D(paperSkin, q / ${FAR_CM.toFixed(1)}).rgb / skinMean;
  vec3 massa = pele * pulp.a * (1.0 + (fibres.b - 0.5) * (grainK + 0.05));
  vec2 g = (1.0 - 2.0 * fibres.xy) * reliefK.x + (1.0 - 2.0 * pulp.xy) * reliefK.y;
  vec3 col;
  float alfa = 1.0;
#ifdef FOLHA
  vec4 bend = texture2D(tBend, vCm * bendAt.xy + bendAt.zw);
  float dentro = (2.0 * bend.b - 1.0) * RIM_CM + 0.03 * (fibres.b - 0.5) * step(bend.b, 0.95);
  float px = 0.7 * fwidth(vCm.x) + 1e-4;
  alfa = smoothstep(-px, px, dentro);
  if (alfa < 0.02) discard;
  col = paperTint * massa * texture2D(arte, vUv).rgb;
  vec4 st = texture2D(tStain, vUv) * STAIN_FULL;
  col *= folioStain(st.r, st.g, st.b * (1.0 + 1.1 * (0.5 - fibres.b)) + 0.3 * bend.a);
  g += (1.0 - 2.0 * bend.xy) * bendK;
#else
  vec4 a = texture2D(arte, vUv);
  float beira = a.b * ${BEIRA.toFixed(2)};
  float largo = folioNoise(q * 1.1 + 31.0 * vSorte);
  float fino = folioNoise(q * 5.3 + 17.0 * vSorte);
  alfa = a.a;
  if (alfa < 0.02) discard;
  float t = a.r * 2.0 - 1.004;
  vec3 tinta = mix(vCor, vPar, a.g);
  tinta = mix(tinta, tinta * tinta * 0.12 + vec3(0.006), max(0.0, -t));
  tinta = mix(tinta, vec3(0.88, 0.85, 0.79), max(0.0, t));
  col = tinta * (paperTint / 0.8) * massa;
  float perto = exp(-beira / 0.14);
  col = mix(col, vec3(dot(col, vec3(0.3, 0.55, 0.15))), 0.22 * min(1.0, vida.x));
  col *= folioStain(
    vida.x * (0.35 + 0.75 * perto + 0.5 * largo),
    vida.y * 0.8 * smoothstep(0.62, 0.8, fino) * largo,
    vida.z * (0.12 + 0.35 * perto * fino) * (1.0 + 1.1 * (0.5 - fibres.b))
  );
  float gasto = vida.z * smoothstep(0.35, 0.75, 0.55 * fino + 0.6 * fibres.b) * exp(-beira / 0.05);
  col = mix(col, col * 0.5 + vec3(0.36, 0.34, 0.29), 0.75 * gasto);
  float vinco = vida.z * smoothstep(0.045, 0.0, abs(vCm.y - 0.55 - 0.5 * (vSorte - 0.5) - 0.12 * vCm.x + 0.05 * (fino - 0.5)));
  col = mix(col, col * 0.7 + 0.16, 0.5 * vinco * fibres.b);
  g.y += 0.3 * vinco;
  col *= mix(0.8, 1.0, smoothstep(0.0, 0.035, beira));
#endif
  if (laidK > 0.0) {
    float lf = vCm.y * 9.0;
    col *= 1.0 - laidK * 0.02 * (abs(fract(lf) - 0.5) * 2.0 - 0.5) * (1.0 - smoothstep(0.15, 0.35, fwidth(lf)));
  }
  vec3 p1 = dFdx(vP);
  vec3 p2 = dFdy(vP);
  vec2 u1 = dFdx(vCm);
  vec2 u2 = dFdy(vCm);
  vec3 q2 = cross(p2, N);
  vec3 q1 = cross(N, p1);
  vec3 T = q2 * u1.x + q1 * u2.x;
  vec3 B = q2 * u1.y + q1 * u2.y;
  float k = max(dot(T, T), dot(B, B));
  vec3 n = k > 0.0 ? normalize(N + (T * g.x + B * g.y) * inversesqrt(k)) : N;
  vec2 gate;
  vec3 glint;
  vec3 E = roomLightAt(vP, n, N, V, 0.8, gate, glint);
  gl_FragColor = vec4(folioOut(col * folioAdapt(E)), alfa);
}`;

/** Uniforms de papel para os marcadores de um livro fechado na estante. */
export function papelDe(paper, r, W = 15, H = 22.6) {
  const u = paperUniforms({ ...paper, u: null });
  applyPaper(u, r, W, H);
  return { ...u, ...estado(r) };
}

/** Estado de idade e manuseio do papel: { vida }. */
export const estado = (r, em = { vida: { value: new THREE.Vector4() } }) => {
  em.vida.value.set(r.ageTone, r.foxK, r.wear, r.cockleK);
  return em;
};

const comum = (u, mais, defines = {}) =>
  new THREE.ShaderMaterial({
    defines,
    uniforms: { ...roomUniforms, ...roomLight, ...OPEN, ...u, ...mais },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
  });

export const materialMarcador = (u) => comum(u, { arte: { value: imagem() } });

export const materialFolha = (u, arte) =>
  comum(
    u,
    {
      arte: { value: arte },
      tStain: { value: CLEAN },
      tBend: { value: CLEAN },
      bendAt: { value: new THREE.Vector4(1, 1, 0, 0) },
      bendK: { value: 0 },
    },
    { FOLHA: 1 },
  );
