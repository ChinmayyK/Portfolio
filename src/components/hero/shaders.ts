// One light, up and to the left. The wall is z = 0; a point's shadow lands at xy - LIGHT.xy / LIGHT.z * z.
const HEAD = `#version 300 es
precision highp float;
const vec3 LIGHT = normalize(vec3(-.62, .58, .62));
uniform vec2 uView; uniform vec2 uCenter; uniform float uDepth;
`;
const PROJECT = `
vec4 project(vec3 q) { q.xy += uCenter; float w = uDepth - q.z; return vec4(q.xy / (uView * .5) * uDepth, -q.z * .0008 * w, w); }
vec2 onWall(vec3 q) { return (q.xy + uCenter - LIGHT.xy / LIGHT.z * q.z) / uView + .5; }
`;

export const SHADOW_VS = HEAD + PROJECT + `
layout(location=0) in vec3 aPos;
void main() { gl_Position = vec4(onWall(aPos) * 2. - 1., -aPos.z * .0008, 1.); }`;
export const SHADOW_FS = HEAD + `out vec4 o; void main() { o = vec4(1.); }`;

export const QUAD_VS = HEAD + `out vec2 vUv;
void main() { vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;
export const BLUR_FS = HEAD + `in vec2 vUv; uniform sampler2D uTex; uniform vec2 uStep; out vec4 o;
void main() { float s = 0., t = 0.; for (int i = -8; i <= 8; i++) { float f = float(i), w = exp(-f * f / 30.); s += texture(uTex, vUv + uStep * f).r * w; t += w; } o = vec4(s / t); }`;
export const WALL_FS = HEAD + `in vec2 vUv; uniform sampler2D uTex; out vec4 o;
void main() { o = vec4(vec3(.13, .115, .09), 1.) * texture(uTex, vUv).r * .27; }`;

export const CLOTH_VS = HEAD + PROJECT + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aUv; layout(location=3) in float aFold;
out vec3 vNormal; out vec2 vUv; out float vFold; out vec3 vShade;
void main() { vNormal = aNormal; vUv = aUv; vFold = aFold; vShade = vec3(onWall(aPos), aPos.z); gl_Position = project(aPos); }`;
export const CLOTH_FS = HEAD + `
in vec3 vNormal; in vec2 vUv; in float vFold; in vec3 vShade;
uniform sampler2D uPrint; uniform highp sampler2DShadow uDepthMap; uniform vec2 uSize; out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
// a crease left by having been folded away: a thin ridge, softer in places
float crease(float d, float along) { d /= 2.6; return d * exp(-d * d) * (.45 + .75 * noise(vec2(along * .03, 7.))); }
void main() {
  vec2 px = vUv * uSize;
  vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
  vec2 bump = vec2(0);
  for (float i = 1.; i < 4.; i++) bump.x += crease(px.x - uSize.x * i / 4. + 1.5 * noise(vec2(px.y * .02, i)), px.y);
  bump.y += crease(px.y - uSize.y * .5 + 1.5 * noise(vec2(px.x * .02, 3.)), px.x);
  // yarn: slubs run along each thread, so stretch the noise both ways
  float warp = noise(px * vec2(1.7, .06)), weft = noise(px * vec2(.06, 1.7));
  bump += vec2(warp - .5, weft - .5) * .11;
  n = normalize(n + vec3(bump.x, -bump.y, 0.) * .55);

  vec4 print = texture(uPrint, vUv);
  float ink = 1. - smoothstep(.08, .5, dot(print.rgb, vec3(.33)));
  vec3 base = print.rgb * print.rgb;
  base *= 1. - (1. - ink) * .06 * (warp + weft - .7);
  base += ink * .01 * smoothstep(.5, .95, max(warp, weft)); // the ink misses the highest threads
  if (!gl_FrontFacing) base = mix(base, vec3(.72, .71, .67), .55);

  float lit = 0.; vec2 e = 2.6 / vec2(textureSize(uDepthMap, 0));
  for (float y = -1.5; y < 2.; y++) for (float x = -1.5; x < 2.; x++)
    lit += texture(uDepthMap, vec3(vShade.xy + vec2(x, y) * e, .5 - (vShade.z + 5.) * .0004)) / 16.;
  float d = dot(n, LIGHT);
  float sun = max(d, 0.) * lit;
  float through = max(-d, 0.) * .3 + (1. - lit) * .06;
  float sky = .5 + .5 * n.y * .5 + .12 * n.z;
  float valley = clamp(1. - vFold * 6., .62, 1.1);
  vec3 c = base * (sun * vec3(.98, .945, .88) + (sky * vec3(.60, .615, .64) + through * vec3(1., .93, .8)) * valley);
  c += ink * pow(max(dot(n, normalize(LIGHT + vec3(0, 0, 1))), 0.), 14.) * .012 * lit;
  o = vec4(sqrt(c), 1.);
}`;

export const NAIL_VS = HEAD + PROJECT + `
uniform vec3 uAt; uniform float uR; out vec2 vP;
void main() { vP = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; gl_Position = project(uAt + vec3(vP * uR * 1.15, 0.)); }`;
export const NAIL_FS = HEAD + `in vec2 vP; out vec4 o;
void main() { vec2 p = vP * 1.15; float r = length(p), a = 1. - smoothstep(.93, 1.06, r); if (a <= 0.) discard;
  vec3 n = normalize(vec3(p * .8, sqrt(max(0., 1.2 - r * r))));
  float s = pow(max(dot(n, normalize(LIGHT + vec3(0, 0, 1))), 0.), 26.);
  o = vec4((vec3(.13) + .3 * max(dot(n, LIGHT), 0.) + s * .75) * a, a); }`;
