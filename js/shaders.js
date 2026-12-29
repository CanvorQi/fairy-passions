// All GLSL. Lighting happens in linear colour; the last pass turns it into screen colour.

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow; precision highp sampler2DArray;
`;
const LIGHT = `
uniform vec3 uSun, uSunCol, uSkyCol, uGndCol, uFogCol, uEye, uTopCol;
uniform mat4 uShadowM; uniform sampler2DShadow uShadow; uniform sampler2D uNoise;
uniform float uTime, uNight, uFar;
vec3 lin(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(2.2)); } // antialiasing can carry colours past their ends
float shadowAt(vec3 p) {
  vec3 s = (uShadowM * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  vec2 e = abs(s.xy - 0.5) * 2.0; float edge = smoothstep(0.86, 1.0, max(e.x, e.y));
  if (edge >= 1.0 || s.z >= 1.0) return 1.0;
  float t = 1.0 / float(textureSize(uShadow, 0).x), a = 0.0;
  for (int i = 0; i < 9; i++) a += texture(uShadow, vec3(s.xy + (vec2(i % 3, i / 3) - 1.0) * t, s.z));
  return mix(a / 9.0, 1.0, edge);
}
float cloudShade(vec3 p) { return 1.0 - 0.35 * smoothstep(0.52, 0.7, texture(uNoise, p.xz * 0.0021 + uTime * 0.0012).r) * (1.0 - uNight); }
vec3 ambient(vec3 n) { return mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5); }
uniform vec4 uLamps[8]; // the nearest lamps: place and strength
vec3 lamps(vec3 p, vec3 n) {
  if (uNight < 0.02) return vec3(0.0);
  float s = 0.0;
  for (int i = 0; i < 8; i++) if (uLamps[i].w > 0.0) { vec3 d = uLamps[i].xyz - p; float q = dot(d, d); if (q < 260.0) s += uLamps[i].w * (max(dot(n, d) / sqrt(q + 0.01), 0.0) * 0.75 + 0.25) / (1.0 + q * 0.13) * smoothstep(260.0, 60.0, q); }
  return vec3(1.55, 0.86, 0.38) * s * uNight;
}
vec3 fog(vec3 c, vec3 p) {
  vec3 d = p - uEye; float l = length(d), f = 1.0 - exp(-pow(l / uFar, 1.6)), s = pow(max(dot(d / l, uSun), 0.0), 6.0);
  return mix(c, uFogCol + uSunCol * s * 0.16, f * 0.94);
}
`;

export const SHADERS = {
  terrain: [HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
uniform mat4 uView; out vec3 vP, vN;
void main() { vP = aPos; vN = aNor; gl_Position = uView * vec4(aPos, 1.0); }`, HEAD + LIGHT + `
in vec3 vP, vN; out vec4 o; uniform sampler2D uGround; uniform float uSize, uWhite; uniform vec2 uSquare;
void main() {
  vec3 n = normalize(vN);
  vec2 uv = (vP.xz + uSize * 0.5 + 0.5) / (uSize + 1.0);
  float big = texture(uNoise, vP.xz * 0.013).r, fine = texture(uNoise, vP.xz * 0.11).g, tiny = texture(uNoise, vP.xz * 0.47).b;
  vec3 g = texture(uGround, uv + (vec2(fine, tiny) - 0.5) * 0.0035).rgb;
  g *= 0.86 + 0.18 * fine + 0.12 * tiny;
  float snow = uWhite * smoothstep(0.68, 0.82, g.b);
  // The square of the town: rings of cobbles around its middle
  vec2 sq = vP.xz - uSquare; float ring = length(sq), soft = fwidth(ring) * 1.5 + 0.03;
  if (ring < 12.6) {
    float row = floor(ring / 0.62), count = max(6.0, floor((row + 0.5) * 0.62 * 6.2832 / 0.95)), turn = (atan(sq.y, sq.x) / 6.2832 + 0.5) * count + row * 0.37, one = fract(sin(row * 41.3 + mod(floor(turn), count) * 17.7) * 4375.5);
    vec2 q = vec2(abs(fract(ring / 0.62) - 0.5) * 0.62, abs(fract(turn) - 0.5) * (row + 0.5) * 0.62 * 6.2832 / count);
    float gap = max(q.x - 0.27, q.y - (row + 0.5) * 0.62 * 3.1416 / count + 0.04), fade = 1.0 - smoothstep(0.1, 0.45, fwidth(ring)), worn = smoothstep(12.2 - fine * 1.8, 10.8 - fine * 1.8, ring);
    vec3 cobble = mix(vec3(0.6, 0.57, 0.52), vec3(0.76, 0.72, 0.64), one) * (0.88 + 0.2 * tiny); if (row == 7.0 || row == 14.0) cobble *= vec3(0.74, 0.8, 0.86);
    g = mix(g, mix(mix(vec3(0.66, 0.63, 0.56), cobble, fade), vec3(0.44, 0.47, 0.36), smoothstep(-soft, soft, gap) * 0.8 * fade), worn);
  }
  // Cliffs: tilted strata, cracks and a lighter worn top
  vec2 side = abs(n.x) > abs(n.z) ? vP.zy : vP.xy;
  float layer = texture(uNoise, vec2(side.x * 0.012, side.y * 0.085 + big * 0.25)).r, crack = texture(uNoise, side * vec2(0.09, 0.035)).g, grain = texture(uNoise, side * 0.31).b;
  vec3 rock = mix(vec3(0.47, 0.43, 0.42), vec3(0.74, 0.68, 0.6), smoothstep(0.35, 0.65, layer));
  rock = mix(rock, vec3(0.36, 0.35, 0.39), smoothstep(0.56, 0.68, crack) * 0.65) * (0.74 + 0.3 * grain + 0.24 * texture(uNoise, side * 1.4).b);
  rock = mix(rock, mix(vec3(0.42, 0.55, 0.3), vec3(0.88, 0.92, 0.97), snow), mix(smoothstep(0.55, 0.68, big + n.y * 0.25) * 0.55, smoothstep(0.42, 0.78, big * 0.3 + layer * 0.35 + grain * 0.2 + n.y * 0.5) * 0.85, snow));
  float steep = 1.0 - smoothstep(0.62, 0.8, n.y + (fine - 0.5) * 0.25);
  vec3 bump = normalize(n + (vec3(crack, layer, grain) - 0.5) * vec3(0.9, 0.7, 0.9) * steep);
  vec3 c = lin(mix(g, rock, steep));
  float wet = 1.0 - smoothstep(0.05, 0.5, vP.y); c *= 1.0 - wet * 0.35;
  float lit = smoothstep(0.0, 0.55, dot(bump, uSun)) * shadowAt(vP + n * 0.09) * cloudShade(vP);
  c *= uSunCol * lit + ambient(bump) + lamps(vP, bump);
  if (vP.y < 0.4) { float w = texture(uNoise, vP.xz * 0.12 + uTime * 0.02).r - texture(uNoise, vP.xz * 0.13 - uTime * 0.018).r; c += uSunCol * smoothstep(0.06, 0.0, abs(w)) * 0.12 * smoothstep(0.3, -0.6, vP.y) * lit; }
  o = vec4(fog(c, vP), 1.0);
}`],

  // Trees, rocks, ruins and flowers. aCol.a: 0 solid, 1 leaves, 2 glowing, 3 stem or petal
  prop: [HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol;
layout(location=6) in vec4 iA; layout(location=7) in vec4 iB;
uniform mat4 uView; uniform float uTime, uSpin, uBreeze; uniform vec3 uPlayer;
out vec3 vP, vN, vC; out vec2 vUv; flat out float vK; out float vH;
void main() {
  float s = sin(iB.x), c = cos(iB.x); mat3 r = mat3(c, 0, -s, 0, 1, 0, s, 0, c);
  vec3 a = aPos, m = aNor; if (aUv.x > 8.5) { float q = sin(uSpin), k = cos(uSpin); mat2 t = mat2(k, q, -q, k); a.xy = t * a.xy; m.xy = t * m.xy; } // sails
  vec3 p = r * a * iA.w + iA.xyz; vN = r * m; vC = aCol.rgb * mix(vec3(1), iB.yzw, step(0.5, aCol.a)); vUv = aUv; vK = aCol.a; vH = aPos.y;
  if (aCol.a > 0.5 && aCol.a < 1.5) { float w = sin(uTime * 1.3 + p.x * 0.35 + p.z * 0.25); p += (vec3(0.07, 0.02, 0.05) * w + vec3(0.025, 0.03, -0.02) * sin(uTime * 3.7 + p.y * 2.0 + p.x * 3.0)) * uBreeze; }
  if (aCol.a > 2.5 && aCol.a < 3.5) { p.xz += aPos.y * vec2(0.16, 0.1) * sin(uTime * 1.9 + iA.x * 0.6 + iA.z * 0.4); vec2 d = p.xz - uPlayer.xz; p.xz += normalize(d + 0.001) * max(0.0, 0.6 - length(d)) * aPos.y * step(abs(p.y - uPlayer.y), 1.5); }
  vP = p; gl_Position = uView * vec4(p, 1.0);
}`, HEAD + LIGHT + `
in vec3 vP, vN, vC; in vec2 vUv; flat in float vK; in float vH; out vec4 o; uniform sampler2D uLeaf, uGround; uniform float uSize, uWhite;
void main() {
  vec3 c = vC, n = normalize(vN); float leaf = step(0.5, vK) * step(vK, 1.5);
  if (leaf > 0.5) { vec4 t = texture(uLeaf, vUv); if (t.a < 0.42) discard; c *= t.rgb; }
#ifdef DEPTH
  o = vec4(1);
#else
  else if (vK < 0.5) { float a = texture(uNoise, vP.xz * 0.21 + vP.y * 0.17).g, b = texture(uNoise, vP.xy * 0.6 + vP.z * 0.4).b; c *= 0.76 + a * 0.3 + b * 0.22; vec3 g = texture(uGround, (vP.xz + uSize * 0.5 + 0.5) / (uSize + 1.0)).rgb; float w = uWhite * smoothstep(0.68, 0.82, g.b); c = mix(c, mix(vec3(0.42, 0.56, 0.3), vec3(0.9, 0.94, 0.99), w), smoothstep(0.55 - w * 0.2, 0.95 - w * 0.3, n.y + (a - 0.5) * 0.9) * (0.45 + 0.5 * w)); }
  else if (vK > 4.5) c *= 0.84 + 0.2 * texture(uNoise, vP.xz * 0.31 + vP.y * 0.23).g + 0.1 * texture(uNoise, vP.xy * 0.9 + vP.z * 0.7).b;
  c = lin(c);
  float d = dot(n, uSun), lit = leaf > 0.5 ? smoothstep(-0.35, 0.5, d) : smoothstep(0.0, 0.4, d);
  lit *= shadowAt(vP + (leaf > 0.5 ? uSun * 0.7 : n * 0.07)) * cloudShade(vP);
  vec3 l = uSunCol * lit + ambient(n) + lamps(vP, n);
  if (leaf > 0.5) l += uSunCol * pow(max(dot(normalize(vP - uEye), uSun), 0.0), 4.0) * 0.5 * lit;
  vec3 pane = lin(vec3(0.2, 0.3, 0.36)) * l + uTopCol * 0.35 * pow(1.0 - abs(dot(n, normalize(uEye - vP))), 2.0) + c * uNight * 1.7;
  c = vK > 1.5 && vK < 2.5 ? c * 2.6 : vK > 3.5 && vK < 4.5 ? pane : c * l;
  o = vec4(fog(c, vP), 1.0);
#endif
}`],

  // Tufts live on a grid that wraps around the camera; height and density come from textures
  grass: [HEAD + `
layout(location=0) in vec3 aPos; layout(location=6) in vec4 iA;
uniform mat4 uView; uniform sampler2D uHeight, uGround; uniform vec3 uPlayer, uCentre; uniform float uRange, uSize, uBreeze;
` + LIGHT + `
out vec3 vC, vP;
float heightAt(vec2 p) { p += uSize * 0.5; ivec2 i = ivec2(floor(p)); vec2 f = fract(p); float a = texelFetch(uHeight, i, 0).r, b = texelFetch(uHeight, i + ivec2(1, 0), 0).r, c = texelFetch(uHeight, i + ivec2(0, 1), 0).r, d = texelFetch(uHeight, i + ivec2(1, 1), 0).r; return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }
void main() {
  vec2 b = iA.xy * uRange; b += floor((uCentre.xz - b) / uRange + 0.5) * uRange;
  float far = length(b - uCentre.xz) / (uRange * 0.5);
  vec4 g = texture(uGround, (b + uSize * 0.5 + 0.5) / (uSize + 1.0));
  float keep = smoothstep(0.0, 0.25, g.a - iA.z * 0.8) * (1.0 - smoothstep(0.72, 1.0, far));
  if (keep < 0.05 || max(abs(b.x), abs(b.y)) > uSize * 0.5 - 2.0) { gl_Position = vec4(2, 2, 2, 1); vC = vP = vec3(0); return; }
  float a = iA.w * 6.283, h = aPos.y * (0.26 + 0.34 * iA.z + 0.22 * texture(uNoise, b * 0.02).r) * keep;
  vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * aPos.xz;
  float gust = texture(uNoise, b * 0.011 - uTime * vec2(0.035, 0.022)).r;
  vec2 bend = vec2(0.9, 0.55) * (gust - 0.38) * 1.5 + 0.12 * vec2(sin(uTime * 2.6 + b.x * 1.7), cos(uTime * 2.2 + b.y * 1.9)); bend *= uBreeze;
  vec3 p = vec3(b.x + q.x, heightAt(b + q * 0.5), b.y + q.y);
  vec2 d = p.xz - uPlayer.xz; float near = max(0.0, 0.75 - length(d)) * step(abs(p.y - uPlayer.y), 0.8);
  bend += normalize(d + 0.001) * near * 2.4;
  p.xz += bend * h * aPos.y; p.y += h * (1.0 - 0.35 * min(1.0, dot(bend, bend)));
  float lit = shadowAt(p + vec3(0, 0.12, 0)) * cloudShade(p) * smoothstep(0.0, 0.55, uSun.y);
  vec3 c = lin(g.rgb * mix(vec3(0.8, 0.86, 0.8), vec3(1.06, 1.05, 0.95), aPos.y)) * (1.0 + (gust - 0.4) * 0.7 * aPos.y);
  vec3 view = normalize(p - uEye);
  vC = c * (uSunCol * lit * (1.0 + aPos.y * 0.75 * pow(max(dot(view, uSun), 0.0), 3.0)) + ambient(vec3(0, 1, 0)) + lamps(p, vec3(0, 1, 0)));
  vP = p; gl_Position = uView * vec4(p, 1.0);
}`, HEAD + LIGHT + `
in vec3 vC, vP; out vec4 o;
void main() { o = vec4(fog(vC, vP), 1.0); }`],

  water: [HEAD + `
layout(location=0) in vec3 aPos; uniform mat4 uView; uniform vec3 uCentre; out vec3 vP;
void main() { vP = vec3(aPos.x + uCentre.x, 0.0, aPos.z + uCentre.z); gl_Position = uView * vec4(vP, 1.0); }`, HEAD + LIGHT + `
in vec3 vP; out vec4 o; uniform sampler2D uHeight; uniform float uSize; uniform vec3 uPlayer; uniform float uSwim;
float bed(vec2 p) { p = clamp(p + uSize * 0.5, vec2(0), vec2(uSize - 0.01)); ivec2 i = ivec2(floor(p)); vec2 f = fract(p); return mix(mix(texelFetch(uHeight, i, 0).r, texelFetch(uHeight, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uHeight, i + ivec2(0, 1), 0).r, texelFetch(uHeight, i + ivec2(1, 1), 0).r, f.x), f.y); }
void main() {
  float l = distance(vP, uEye), depth = -bed(vP.xz), calm = exp(-l * 0.006);
  vec2 a = texture(uNoise, vP.xz * 0.021 + uTime * vec2(0.009, 0.006)).rg, b = texture(uNoise, vP.xz * 0.057 - uTime * vec2(0.012, 0.017)).gb, d = texture(uNoise, vP.xz * 0.19 + uTime * vec2(-0.03, 0.021)).rb;
  vec3 n = normalize(vec3((a + b * 0.8 + d * 0.5 - 1.15) * 0.42 * calm, 1.0).xzy);
  vec3 v = normalize(uEye - vP), r = reflect(-v, n); r.y = abs(r.y);
  float fr = 0.03 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 4.0), lit = shadowAt(vP) * cloudShade(vP);
  vec3 sky = mix(uFogCol, uTopCol, smoothstep(0.0, 0.55, r.y));
  vec3 shallow = lin(vec3(0.36, 0.83, 0.77)), deep = lin(vec3(0.07, 0.36, 0.5));
  vec3 c = mix(shallow, deep, smoothstep(0.2, 5.0, depth)) * (uSunCol * (0.35 + 0.5 * lit) * max(uSun.y, 0.15) + uSkyCol);
  c = mix(c, sky, fr);
  c += uSunCol * smoothstep(0.9965, 0.9995, dot(normalize(r + vec3(d.x - 0.5, 0.0, d.y - 0.5) * 0.22), uSun)) * lit * 1.4;
  float ripple = distance(vP.xz, uPlayer.xz), ring = uSwim * smoothstep(0.75, 0.95, sin(ripple * 7.0 - uTime * 7.0)) * smoothstep(2.4, 0.4, ripple) * 0.55;
  float edge = depth + (a.x - 0.5) * 0.7, foam = smoothstep(0.32, 0.05, edge) + smoothstep(0.1, 0.0, abs(edge - 0.62 - 0.25 * sin(uTime * 0.8 + a.y * 5.0))) * 0.55 * step(0.4, d.x);
  foam = clamp(foam + ring, 0.0, 1.0);
  c = mix(c, vec3(0.95) * (uSunCol * lit * 0.8 + uSkyCol), foam * 0.85);
  o = vec4(fog(c, vP), clamp(max(smoothstep(-0.02, 2.6, depth) * 0.88 + fr * 0.5, foam * 0.85), 0.0, 1.0) * smoothstep(-0.03, 0.06, depth));
}`],

  sky: [HEAD + `
uniform vec3 uRight, uUp, uFwd; out vec3 vD;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vD = uFwd + uRight * p.x + uUp * p.y; gl_Position = vec4(p, 0.99999, 1.0); }`, HEAD + LIGHT + `
in vec3 vD; out vec4 o; uniform float uStudio;
void main() {
  vec3 d = normalize(vD);
  if (uStudio > 0.5) { // backdrop of the character screen
    float r = length(vec2(d.x * 0.8, d.y - 0.02)), a = atan(d.y - 0.02, d.x);
    vec3 c = mix(vec3(0.16, 0.42, 0.4), vec3(0.018, 0.06, 0.09), smoothstep(0.0, 0.62, r));
    c += vec3(0.25, 0.55, 0.45) * 0.05 * smoothstep(0.35, 0.8, texture(uNoise, vec2(a * 0.32 + uTime * 0.004, r * 0.3 - uTime * 0.01)).r) * smoothstep(0.65, 0.1, r);
    for (int i = 0; i < 3; i++) { float R = 0.2 + float(i) * 0.085; c += vec3(0.75, 0.62, 0.35) * smoothstep(0.0011, 0.0, abs(r - R)) * 0.22 * step(0.12, fract(a * (1.0 + float(i)) * 0.9549 + uTime * 0.012 * (float(i) - 0.7))); }
    o = vec4(c, 1.0); return;
  }
  float y = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
  vec3 c = mix(uFogCol, uTopCol, smoothstep(0.0, 0.62, pow(y, 0.72)));
  c += uSunCol * (pow(s, 6.0) * 0.1 + pow(s, 60.0) * 0.25);
  float day = 1.0 - uNight; c += uSunCol * smoothstep(0.99935, 0.9996, s) * mix(1.4, 5.0, day);
  if (uNight > 0.02 && d.y > 0.0) {
    vec3 q = d * 210.0; vec3 id = floor(q); float h = fract(sin(dot(id, vec3(12.98, 78.23, 37.7))) * 43758.5);
    c += vec3(0.8, 0.9, 1.0) * step(0.9965, h) * smoothstep(0.5, 0.05, length(fract(q) - 0.5)) * uNight * 2.2 * (0.6 + 0.4 * sin(uTime * 2.0 + h * 900.0)) * smoothstep(0.0, 0.2, d.y);
    c += mix(vec3(0.1, 0.3, 0.32), vec3(0.24, 0.16, 0.4), y) * uNight * 0.2 * smoothstep(0.45, 0.75, texture(uNoise, d.xz / (y + 0.35) * 0.09).r);
  }
  if (d.y > 0.005) { // painted cumulus: flat bases, bright rims
    vec2 p = d.xz / (d.y + 0.13); float t = uTime * 0.0016;
    float n = texture(uNoise, p * 0.052 + t).r * 0.72 + texture(uNoise, p * 0.19 + t * 1.6).g * 0.28, up = texture(uNoise, (p + uSun.xz * 0.35) * 0.052 + t).r * 0.72 + texture(uNoise, (p + uSun.xz * 0.2) * 0.19 + t * 1.6).g * 0.28;
    float m = smoothstep(0.52, 0.6, n) * smoothstep(0.01, 0.16, d.y), light = clamp(0.62 + (n - up) * 5.0, 0.0, 1.0);
    vec3 k = mix(uSkyCol * 1.05 + uFogCol * 0.3, uSunCol * 0.42 + uSkyCol * 0.72, smoothstep(0.35, 0.7, light));
    c = mix(c, k, m * 0.9);
  }
  // Far islands on the horizon
  float az = atan(d.x, d.z); vec2 far = vec2(texture(uNoise, vec2(az * 0.35, 0.31)).r, texture(uNoise, vec2(az * 0.9, 0.77)).r);
  float ridge = (far.x - 0.47) * 0.42 + (far.y - 0.5) * 0.07; if (d.y > 0.0) c = mix(c, mix(uFogCol, uTopCol * 0.8, 0.42), smoothstep(0.0025, -0.0025, d.y - ridge) * 0.7);
  o = vec4(c, 1.0);
}`],

  // Skinned characters with cel shading. Materials: 0 skin 1 cloth 2 hair 3 metal 4 face 5 gem 6 leather
  actor: [HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aB; layout(location=5) in vec4 aW;
uniform mat4 uView; uniform vec4 uBones[228]; uniform vec3 uCam; uniform float uLine;
out vec3 vP, vN, vC, vR; out vec2 vUv; flat out float vM;
void main() {
  ivec4 b = ivec4(aB + 0.5) * 3;
  vec4 x = uBones[b.x] * aW.x + uBones[b.y] * aW.y + uBones[b.z] * aW.z + uBones[b.w] * aW.w;
  vec4 y = uBones[b.x + 1] * aW.x + uBones[b.y + 1] * aW.y + uBones[b.z + 1] * aW.z + uBones[b.w + 1] * aW.w;
  vec4 z = uBones[b.x + 2] * aW.x + uBones[b.y + 2] * aW.y + uBones[b.z + 2] * aW.z + uBones[b.w + 2] * aW.w;
  vec4 p = vec4(aPos, 1.0); vP = vec3(dot(x, p), dot(y, p), dot(z, p)); vN = normalize(vec3(dot(x.xyz, aNor), dot(y.xyz, aNor), dot(z.xyz, aNor)));
  vC = aCol.rgb; vUv = aUv; vM = aCol.a; vR = aPos;
#ifdef LINE
  float d = distance(vP, uCam), w = min(0.0004 + d * 0.0006, 0.0065) * uLine * (vM == 4.0 ? 0.75 : 0.9); if (vM > 1.5 && vM < 2.5) w *= 0.25 + 0.75 * (1.0 - vUv.y);
  vP += vN * w;
#endif
  gl_Position = uView * vec4(vP, 1.0);
}`, HEAD + LIGHT + `
in vec3 vP, vN, vC, vR; in vec2 vUv; flat in float vM; out vec4 o;
uniform sampler2DArray uFace; uniform float uExpr, uStudio, uGone; uniform vec3 uHeadUp; uniform vec4 uGlow;
void main() {
  float burnt = uGone > 0.0 ? texture(uNoise, vec2(vR.x + vR.z * 0.7, vR.y) * 0.6).g * 0.7 + 0.15 + vR.y * 0.03 - uGone : 1.0;
  if (burnt < 0.0) discard;
#if defined(DEPTH)
  o = vec4(1);
#elif defined(LINE)
  vec3 c = lin(vC); float g = dot(c, vec3(0.33));
  c = mix(vec3(g), c, 1.5) * (vM == 4.0 || vM == 0.0 ? vec3(0.46, 0.2, 0.16) : vM == 2.0 ? vec3(0.26, 0.17, 0.24) : vec3(0.2, 0.17, 0.24));
  o = vec4(fog(max(c, 0.0) * (uSunCol * 0.5 + uSkyCol), vP), 1.0);
#else
  vec3 v = normalize(uEye - vP), n = dot(vN, vN) > 1e-4 ? normalize(vN) : v, c = vC; // normals cancel out on the rim of thin cloth
  bool face = vM == 4.0, skin = vM < 0.5 || face, hair = vM == 2.0, cloth = vM == 1.0; float eye = distance(vP, uEye);
  float sh = uStudio > 0.5 ? 1.0 : shadowAt(vP + uSun * 0.5) * cloudShade(vP);
  vec4 t = vec4(0);
  if (face && vR.z > 0.0) { vec2 u = vec2(vR.x, 1.605 - vR.y) / 0.2 + 0.5; t = texture(uFace, vec3(u, uExpr)); c = pow(lin(c) * (1.0 - t.a) + pow(t.rgb / max(t.a, 0.001), vec3(2.2)) * t.a, vec3(1.0 / 2.2)); }
  c = lin(c);
  float d = dot(n, uSun), grey = dot(c, vec3(0.3, 0.55, 0.15));
  if (cloth && vR.y < 1.46) { // a woven lattice with small blossoms, seen from close by
    float a = atan(vR.x, vR.z), near = 1.0 - smoothstep(2.6, 7.0, eye); vec2 q = vec2(a * 3.8197, vR.y * 26.0); q = vec2(q.x + q.y, q.x - q.y) * 0.5; vec2 g = abs(fract(q) - 0.5); vec2 m = fract(q + 0.5) - 0.5;
    float r = length(m), petal = 0.17 + 0.07 * cos(4.0 * atan(m.y, m.x)), w = 0.012 + 0.012 * eye;
    float weave = max(smoothstep(0.03 + w, 0.012, min(g.x, g.y)) * 0.65, smoothstep(petal + w, petal - w, r));
    c *= 1.0 + weave * near * mix(0.42, -0.1, smoothstep(0.05, 0.55, grey));
  }
  if (cloth || vM == 6.0) c *= mix(vec3(0.8, 0.8, 0.9), vec3(1.05), smoothstep(0.15, 1.25, vR.y)); // garments darken softly towards the ground
  if (hair) d += (texture(uNoise, vec2(vUv.x * 0.3 + vR.x * 1.7, vR.y * 0.35)).g - 0.5) * 0.25;
  // Two bands: a crisp edge into the shadow, and a wide soft one between half tone and full light
  float lit = (face ? smoothstep(-0.14, 0.02, d) : skin ? smoothstep(-0.03, 0.09, d) : smoothstep(0.02, 0.075, d)) * sh, full = smoothstep(0.12, 0.62, d) * lit;
  // The fringe and the chin cast a painted shadow
  float under = 0.0;
  if (face) { under = smoothstep(1.632, 1.65, vR.y + abs(vR.x) * 0.1); lit *= 1.0 - under * 0.8; }
  if (vM < 0.5 && vR.y > 1.4) lit *= smoothstep(1.482, 1.465, vR.y + vR.z * 0.12);
  vec3 tint = skin ? vec3(0.95, 0.66, 0.62) : hair ? vec3(0.7, 0.5, 0.62) : vec3(0.62, 0.6, 0.82);
  vec3 key = uSunCol * 0.53 + uSkyCol * 0.5, dim = (uSunCol * 0.27 + uSkyCol * 0.62) * tint;
  vec3 deep = c * mix(vec3(1.0), c / max(grey, 0.02), skin ? 0.25 : 0.18); // shadows keep their colour instead of turning grey
  vec3 col = mix(deep * dim, c * key * mix(skin ? 0.95 : 0.86, 1.05, face ? 1.0 : full), lit);
  if (skin) col += c * vec3(0.24, 0.05, 0.03) * key * smoothstep(0.0, 0.35, lit) * smoothstep(1.0, 0.65, lit) * (1.0 - under); // light glows red at the edge of a shadow
  if (skin && !face) col += c * key * 0.1 * smoothstep(0.55, 0.9, dot(n, normalize(uSun + v)));
  if (!skin && !hair) col *= 1.0 - 0.16 * smoothstep(0.2, -0.75, n.y); // folds that look down
  vec3 h = normalize(uSun + v); float nh = max(dot(n, h), 0.0);
  if (hair) { // a broken ring of light around the crown, fading down the length
    float strand = texture(uNoise, vec2(vUv.x * 1.1 + vR.x * 4.0, vUv.y * 0.1)).b, fine = texture(uNoise, vec2(vUv.x * 3.1 + vR.x * 9.0 + vR.z * 5.0, vUv.y * 0.07)).g;
    vec3 up = uHeadUp; float ring = dot(normalize(n - up * dot(n, up) * 0.15), normalize(v + up * 0.55)), jag = texture(uNoise, vec2(vUv.x * 0.7 + vR.x * 3.1, vR.z * 2.3)).b, on = smoothstep(1.2, 1.6, vR.y) * (0.35 + 0.65 * lit);
    col *= mix(0.8, 1.04, smoothstep(0.0, 0.3, abs(vUv.x - 0.5) + 0.12 + strand * 0.3)); // each clump is darker along its seam
    col *= 0.82 + 0.36 * smoothstep(0.32, 0.68, mix(strand, fine, 0.4));
    float edge = ring + (jag - 0.5) * 0.1 + (fine - 0.5) * 0.06;
    col += mix(c, vec3(1.0), 0.16) * key * (smoothstep(0.945, 0.965, edge) * 0.42 + smoothstep(0.895, 0.945, edge) * 0.2) * on;
    col += c * key * 0.35 * smoothstep(0.9, 0.97, nh + (fine - 0.5) * 0.12) * lit;
  }
  if (vM == 3.0) { float m = dot(n, normalize(v + vec3(0.2, 0.7, 0.1))), w = dot(n, normalize(v + vec3(-0.9, -0.1, 0.2))); col = c * key * (0.34 + 0.62 * smoothstep(0.5, 0.6, m) + 0.5 * smoothstep(0.84, 0.89, m)) + deep * key * 0.3 * smoothstep(0.72, 0.8, w) + key * smoothstep(0.965, 0.98, m) * 0.6; }
  if (vM == 5.0) { float f = max(dot(n, v), 0.0); col = c * (0.5 + 1.5 * f * f) + c * 0.8 * smoothstep(0.55, 0.6, dot(n, normalize(v - vec3(0.25, 0.65, 0.0)))) + smoothstep(0.93, 0.95, dot(n, normalize(v + vec3(0.3, 0.6, 0.0)))) * 0.9; }
  if (vM == 6.0) col += mix(c, vec3(0.6), 0.3) * key * (smoothstep(0.8, 0.86, nh) * 0.14 + smoothstep(0.95, 0.97, nh) * 0.2) * lit;
  if (cloth) col += c * key * 0.12 * smoothstep(0.4, 0.85, nh) * lit;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * (face ? 0.35 : 1.0);
  col += (uSunCol * 0.45 * c + uSkyCol * 0.1) * smoothstep(0.3, 0.42, rim) * (0.3 + 0.7 * smoothstep(-0.4, 0.4, d)) * sh;
  col = mix(col, uGlow.rgb, uGlow.a * (0.35 + 0.65 * smoothstep(0.1, 0.6, rim)));
  col += vec3(0.5, 2.0, 1.5) * smoothstep(0.07, 0.0, burnt);
  o = vec4(fog(col, vP), 1.0);
#endif
}`],

  // Slashes, rings, warnings and fields. iB.w: 0 slash 1 ring 2 warning 3 field 4 stab 5 column, 11 ring facing the camera
  arc: [HEAD + `
layout(location=0) in vec2 aPos; layout(location=6) in vec4 iA; layout(location=7) in vec4 iB; layout(location=8) in vec4 iC;
uniform mat4 uView; uniform vec3 uRight, uUp; uniform sampler2D uHeight; uniform float uSize;
out vec2 vUv; flat out vec3 vC; flat out float vK, vT;
float ground(vec2 p) { p = clamp(p + uSize * 0.5, vec2(0), vec2(uSize - 0.01)); ivec2 i = ivec2(floor(p)); vec2 f = fract(p); return mix(mix(texelFetch(uHeight, i, 0).r, texelFetch(uHeight, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uHeight, i + ivec2(0, 1), 0).r, texelFetch(uHeight, i + ivec2(1, 1), 0).r, f.x), f.y); }
void main() {
  float u = aPos.x, v = aPos.y, t = iB.z, k = iB.w, a = u * 6.2832, s = sin(iB.x), c = cos(iB.x); vec3 p = vec3(0);
  vUv = aPos; vC = iC.rgb; vK = k; vT = t;
  if (k < 0.5) {
    float b = (u - 0.5) * iC.w, r = iA.w * mix(0.35, 1.0, v) * (0.94 + 0.1 * t); vec3 q = vec3(sin(b) * r, 0.0, cos(b) * r);
    q = vec3(q.x * cos(iB.y), q.x * sin(iB.y), q.z); p = iA.xyz + vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s);
  } else if (k > 10.0) { float r = iA.w * mix(0.3, 1.0, 1.0 - (1.0 - t) * (1.0 - t)) * mix(0.72, 1.0, v); p = iA.xyz + (normalize(uRight) * cos(a) + normalize(uUp) * sin(a)) * r; }
  else if (k < 3.5) {
    float r = iA.w * (k < 1.5 ? mix(0.15, 1.0, 1.0 - pow(1.0 - t, 2.5)) * mix(0.55, 1.0, v) : v); p = iA.xyz + vec3(sin(a), 0.0, cos(a)) * r;
    p.y = iA.y > ground(iA.xz) + 0.35 ? iA.y : ground(p.xz); p.y += 0.07;
    if (k > 2.5) vUv.x = fract(u + iB.x * 0.1592);
  } else if (k < 4.5) { float l = iA.w * mix(0.15, 1.0, u) * min(1.0, t * 5.0), w = (v - 0.5) * 0.75 * (1.0 - u); vec3 f = vec3(s, 0, c), side = normalize(cross(f, normalize(cross(uRight, uUp)))); p = iA.xyz + f * l + side * w; }
  else p = iA.xyz + vec3(sin(a) * iA.w * (1.0 + v * 0.3), v * (1.2 + iA.w * 1.6) * min(1.0, t * 4.0), cos(a) * iA.w * (1.0 + v * 0.3));
  gl_Position = uView * vec4(p, 1.0);
}`, HEAD + `
in vec2 vUv; flat in vec3 vC; flat in float vK, vT; out vec4 o; uniform sampler2D uNoise; uniform float uTime;
void main() {
  float u = vUv.x, v = vUv.y, a, white = 0.0;
  if (vK < 0.5) {
    float inner = 0.75 - 0.72 * sin(u * 3.1416), body = smoothstep(inner, inner + 0.55, v), streak = texture(uNoise, vec2(u * 0.35 - vT * 0.3, v * 0.9)).r;
    a = body * smoothstep(vT * 1.7 - 0.75, vT * 1.7 - 0.1, u) * step(u, vT * 3.2) * (0.35 + 1.1 * smoothstep(0.35, 0.65, streak)) * (1.0 - vT * vT); white = smoothstep(0.86, 0.97, v) * a * 1.2; a *= 0.75;
  } else if (vK < 1.5 || vK > 10.0) { a = smoothstep(0.0, 0.8, v) * smoothstep(1.0, 0.92, v) * (1.0 - vT); white = smoothstep(0.82, 0.92, v) * a * 0.5; }
  else if (vK < 2.5) { a = (smoothstep(0.95, 0.97, v) + 0.16 + 0.3 * step(v, vT) + 0.7 * smoothstep(0.05, 0.0, abs(v - vT))) * 0.55; }
  else if (vK < 3.5) { float seg = step(0.12, fract(u * 12.0)), n = texture(uNoise, vec2(sin(u * 6.2832), cos(u * 6.2832)) * v * 0.3 + uTime * 0.03).r; a = (smoothstep(0.03, 0.0, abs(v - 0.96)) + smoothstep(0.02, 0.0, abs(v - 0.8)) * seg * 0.6 + smoothstep(0.012, 0.0, abs(v - 0.45)) * 0.5 + 0.28 * smoothstep(0.45, 0.7, n) + 0.07) * vT; }
  else if (vK < 4.5) { float w = 1.0 - abs(v - 0.5) * 2.0; a = w * w * (1.0 - vT) * smoothstep(0.0, 0.3, u) * 1.6; white = w * w * w * w * a; }
  else { a = pow(1.0 - v, 2.0) * (1.0 - vT) * (0.3 + 0.8 * texture(uNoise, vec2(u * 2.0, v * 0.4 - uTime * 0.5)).r); }
  o = vec4(vC * a + white, 0.0);
}`],

  // Wings of light: uv.x across, uv.y from root to tip
  wing: [HEAD + `
layout(location=0) in vec3 aPos; layout(location=2) in vec2 aUv; uniform mat4 uView, uModel; out vec2 vUv;
void main() { vUv = aUv; gl_Position = uView * uModel * vec4(aPos, 1.0); }`, HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uNoise; uniform float uOpen, uTime;
void main() {
  float x = abs(vUv.x * 2.0 - 1.0), y = vUv.y, edge = smoothstep(0.86, 0.97, x) + smoothstep(0.93, 1.0, y) * 0.6;
  float vein = 0.0; for (int i = 0; i < 4; i++) { float k = 0.14 + float(i) * 0.21; vein += smoothstep(0.022, 0.0, abs(x - k * smoothstep(0.0, 0.75, y))) * 0.5; }
  vein += smoothstep(0.02, 0.0, abs(fract(y * 6.0 - x * 0.9) - 0.5) * 0.17) * 0.35 * step(0.14, y);
  float shimmer = texture(uNoise, vec2(vUv.x * 0.3 + uTime * 0.03, y * 0.4 - uTime * 0.05)).r;
  vec3 c = mix(vec3(0.25, 0.95, 0.7), vec3(0.75, 0.85, 1.0), y) * (0.32 + 0.45 * shimmer) + vec3(1.0, 0.92, 0.6) * (edge * 1.1 + vein * 0.7);
  o = vec4(c * uOpen, 1.0) * (0.75 + 0.25 * smoothstep(0.0, 0.2, y));
}`],

  // Camera-facing glows, petals and rings
  sprite: [HEAD + `
layout(location=0) in vec2 aPos; layout(location=6) in vec4 iA; layout(location=7) in vec4 iB;
uniform mat4 uView; uniform vec3 uRight, uUp; out vec2 vUv; out vec4 vC;
void main() { vUv = aPos; vC = iB; bool streak = iB.a > 1.5 && iB.a < 2.5; vec3 p = iA.xyz + normalize(uRight) * aPos.x * iA.w * (streak ? 0.05 : 1.0) + (streak ? vec3(0, 1, 0) : normalize(uUp)) * aPos.y * iA.w; gl_Position = uView * vec4(p, 1.0); }`, HEAD + `
in vec2 vUv; in vec4 vC; out vec4 o;
void main() {
  float r = length(vUv), k = floor(vC.a + 0.01), a;
  if (k < 1.0) a = pow(max(1.0 - r, 0.0), 2.4) + smoothstep(0.24, 0.12, r) * 1.6;
  else if (k < 2.0) a = smoothstep(1.0, 0.85, r) * smoothstep(0.7, 0.92, r);
  else a = (1.0 - vUv.y * vUv.y) * (1.0 - abs(vUv.x));
  o = vec4(vC.rgb * a, 0.0);
}`],

  bright: [HEAD + `out vec2 vUv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0, 1); }`, HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uTex;
void main() { vec2 t = 1.0 / vec2(textureSize(uTex, 0)); vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += min(texture(uTex, vUv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * t).rgb, 4.0); c *= 0.25; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(0.85, 1.5, l), 1.0); }`],
  blur: [null, HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir;
void main() { vec2 t = uDir / vec2(textureSize(uTex, 0)); vec3 c = texture(uTex, vUv).rgb * 0.227; c += (texture(uTex, vUv + t * 1.385).rgb + texture(uTex, vUv - t * 1.385).rgb) * 0.316; c += (texture(uTex, vUv + t * 3.231).rgb + texture(uTex, vUv - t * 3.231).rgb) * 0.07; o = vec4(c, 1.0); }`],
  final: [null, HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uTex, uBloom, uBloom2; uniform float uFade;
void main() {
  vec3 c = texture(uTex, vUv).rgb + texture(uBloom, vUv).rgb * 0.45 + texture(uBloom2, vUv).rgb * 0.4;
  c = mix(c, 0.72 + 0.28 * (1.0 - exp(-(c - 0.72) / 0.28)), step(0.72, c)); // gentle shoulder
  float g = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(g), c, 1.12), 0.0);
  vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.32;
  o = vec4(pow(c, vec3(1.0 / 2.2)) * uFade, 1.0);
}`],
};
SHADERS.terrainDepth = [SHADERS.terrain[0], HEAD + `out vec4 o; void main() { o = vec4(1); }`];
SHADERS.blur[0] = SHADERS.final[0] = SHADERS.bright[0];
