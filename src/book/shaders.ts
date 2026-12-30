/** GLSL for the book. One program draws every material, a second the desk shadow. */

const CAMERA = /* glsl */ `
uniform vec3 uTarget;
uniform vec2 uTilt;    // sine, cosine
uniform float uDist;
uniform vec2 uScale;
uniform vec3 uYaw;     // pivot x, sine, cosine

vec2 turn(vec2 v) {
  return vec2(uYaw.z * v.x - uYaw.y * v.y, uYaw.y * v.x + uYaw.z * v.y);
}

vec4 toScreen(vec3 p) {
  vec3 d = p - uTarget;
  float depth = uDist - d.y * uTilt.x - d.z * uTilt.y;
  float near = uDist - 2.6;
  float far = uDist + 2.6;
  float z = depth * (far + near) / (far - near) - 2.0 * far * near / (far - near);
  return vec4(d.x * uScale.x, (d.z * uTilt.x - d.y * uTilt.y) * uScale.y, z, depth);
}
`;

export const BOOK_VERTEX = `#version 300 es
precision highp float;
in vec3 aPos;
in vec3 aNormal;
in vec2 aUv;
in float aShade;
${CAMERA}
out vec3 vNormal;
out vec2 vUv;
out float vShade;
out vec3 vView;

void main() {
  vec3 p = aPos;
  p.xy = vec2(uYaw.x, 0.0) + turn(p.xy - vec2(uYaw.x, 0.0));
  vNormal = vec3(turn(aNormal.xy), aNormal.z);
  vView = uTarget + uDist * vec3(0.0, uTilt.x, uTilt.y) - p;
  vUv = aUv;
  vShade = aShade;
  gl_Position = toScreen(p);
}
`;

export const BOOK_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

in vec3 vNormal;
in vec2 vUv;
in float vShade;
in vec3 vView;

uniform int uMode;
uniform sampler2D uFront;
uniform sampler2D uBack;
uniform sampler2D uMask;
uniform sampler2D uSun;
uniform sampler2D uLinen;
uniform vec3 uColor;
uniform vec3 uLight;
uniform vec4 uSunBox;  // x, y, size, canvas height, in CSS pixels
uniform float uDpr;
uniform float uCount;
uniform float uGlint;
uniform vec2 uCover;   // cover width and height

out vec4 outColor;

float lambert(vec3 n) {
  return (0.6 + 0.55 * max(dot(n, uLight), 0.0)) / (0.6 + 0.55 * uLight.z);
}

float hash(float n) {
  return fract(sin(n * 91.345) * 47453.5453);
}

// The window light and leaf shade of the desk photograph fall on the book too.
vec3 sunlight(vec3 c) {
  vec2 css = vec2(gl_FragCoord.x / uDpr, uSunBox.w - gl_FragCoord.y / uDpr);
  vec3 s = texture(uSun, (css - uSunBox.xy) / uSunBox.z).rgb;
  return mix(2.0 * c * s, 1.0 - 2.0 * (1.0 - c) * (1.0 - s), step(0.5, c));
}

vec3 cloth(vec3 base, vec2 at) {
  vec4 weave = texture(uLinen, at);
  return mix(base, weave.rgb, weave.a);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 c;

  if (uMode == 0) {
    // Paper, printed on both sides.
    bool front = gl_FrontFacing;
    if (!front) n = -n;
    vec2 here = front ? vUv : vec2(1.0 - vUv.x, vUv.y);
    vec2 there = vec2(1.0 - here.x, here.y);
    vec3 face = front ? texture(uFront, here).rgb : texture(uBack, here).rgb;
    float behind = front ? texture(uBack, there).g : texture(uFront, there).g;
    // Thin paper lets a ghost of the other side through.
    face *= 1.0 - 0.055 * clamp(1.0 - behind / 0.86, 0.0, 1.0);
    float t = vUv.x;
    float gutter = 1.0 - 0.4 * exp(-t / 0.028) - 0.07 * exp(-t / 0.17);
    c = face * lambert(n) * gutter * vShade;
    c += vec3(0.07, 0.06, 0.04) * smoothstep(0.985, 1.0, t);

  } else if (uMode == 1) {
    // The cover: stamped cloth outside, endpaper inside.
    vec2 p = vUv * uCover;
    float r = 0.03;
    vec2 q = vec2(p.x - (uCover.x - r), abs(p.y - uCover.y * 0.5) - (uCover.y * 0.5 - r));
    if (q.x > 0.0 && q.y > 0.0 && length(q) > r) discard;
    if (gl_FrontFacing) {
      vec3 v = normalize(vView);
      float foil = texture(uMask, vUv).a;
      float shine = pow(max(dot(reflect(-uLight, n), v), 0.0), 20.0);
      float band = exp(-pow((vUv.x + vUv.y * 0.45 - uGlint) / 0.1, 2.0));
      c = texture(uFront, vUv).rgb * lambert(n) * vShade;
      c += vec3(1.0, 0.84, 0.5) * foil * (shine * 0.3 + band * 0.55);
      c += vec3(1.0, 0.95, 0.85) * shine * 0.025;
    } else {
      n = -n;
      float edge = min(min(vUv.x, 1.0 - vUv.x) * uCover.x, min(vUv.y, 1.0 - vUv.y) * uCover.y);
      vec3 paper = vec3(0.85, 0.76, 0.58) * (0.97 + 0.03 * hash(floor(vUv.y * 90.0)));
      c = (edge < 0.04 ? cloth(uColor, vUv * 5.0) : paper) * lambert(n) * vShade;
    }

  } else if (uMode == 2) {
    // The cut edges of the pages, one fine line per gathering.
    float s = vUv.y * uCount;
    float w = fwidth(s);
    float gap = min(fract(s), 1.0 - fract(s));
    float line = 1.0 - smoothstep(0.17 - w * 0.5, 0.17 + w * 0.5, gap);
    line = mix(line, 0.34, clamp((w - 0.45) * 2.0, 0.0, 1.0));
    vec3 paper = uColor * (0.93 + 0.1 * hash(floor(s)));
    c = mix(paper, paper * 0.6, line);
    c *= 0.8 + 0.2 * smoothstep(0.0, 0.5, vUv.y);
    c *= (0.965 + 0.035 * hash(floor(vUv.x * 260.0))) * vShade;

  } else if (uMode == 3) {
    c = cloth(uColor, vUv * 6.0) * lambert(n) * vShade;

  } else if (uMode == 4) {
    // Satin ribbon.
    c = uColor * (0.72 + 0.55 * sin(vUv.x * 3.14159)) * vShade;

  } else {
    // Striped headband.
    c = fract(vUv.x * uCount) < 0.5 ? uColor : vec3(0.93, 0.87, 0.72);
    c *= 0.82 + 0.22 * sin(vUv.y * 3.14159);
  }

  outColor = vec4(sunlight(clamp(c, 0.0, 1.0)), 1.0);
}
`;

export const SHADOW_VERTEX = `#version 300 es
precision highp float;
in vec3 aPos;
${CAMERA}
out vec2 vBook;

void main() {
  vBook = aPos.xy;
  vec3 p = aPos;
  p.xy = vec2(uYaw.x, 0.0) + turn(p.xy - vec2(uYaw.x, 0.0));
  gl_Position = toScreen(p);
}
`;

export const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vBook;
uniform vec4 uBox;  // min x, max x, min y, max y
out vec4 outColor;

float soft(vec2 p, float blur) {
  vec2 centre = vec2(uBox.x + uBox.y, uBox.z + uBox.w) * 0.5;
  vec2 half_ = vec2(uBox.y - uBox.x, uBox.w - uBox.z) * 0.5;
  vec2 d = abs(p - centre) - half_ + blur;
  float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - blur;
  return 1.0 - smoothstep(-blur, blur, dist);
}

void main() {
  float wide = soft(vBook - vec2(0.08, 0.11), 0.18);
  float tight = soft(vBook - vec2(0.016, 0.022), 0.032);
  float a = wide * 0.46 + tight * 0.44;
  outColor = vec4(vec3(0.07, 0.03, 0.01) * a, a);
}
`;
