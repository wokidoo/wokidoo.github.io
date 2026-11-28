// Aurora: soft colour blobs that drift, follow the mouse a little, and slide
// as the page scrolls. A shader version of the CSS glow, using the same
// colours and strength from theme/settings.scss.

uniform float uTime;
uniform vec2  uResolution;
uniform vec2  uMouse;
uniform float uScroll;
uniform float uDark;
uniform vec3  uPaper;
uniform vec4  uGlow1;
uniform vec4  uGlow2;
uniform vec4  uGlow3;
uniform vec4  uGlow4;

// Soft round falloff: 1 at the centre, ~0 at `radius` and beyond.
float blob(vec2 p, vec2 centre, float radius) {
  vec2 d = p - centre;
  return exp(-dot(d, d) / (radius * radius));
}

// Cheap per-pixel noise, used as film grain to hide gradient banding.
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;       // 0–1 across the screen
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y);             // square units, so blobs stay round

  float t = uTime * 0.06;
  vec2 mouse = (uMouse - 0.5) * 0.12;             // small parallax push
  p.y -= uScroll * 0.12;                          // blobs slide up as you scroll

  // Gentle wobble so the blob edges never look perfectly circular.
  p += 0.04 * vec2(sin(p.y * 3.0 + t * 2.0), cos(p.x * 2.5 - t * 1.6));

  vec2 c1 = vec2(0.10 * aspect + 0.10 * sin(t * 1.1), 0.95 + 0.06 * cos(t * 0.9)) - mouse;
  vec2 c2 = vec2(0.85 * aspect + 0.08 * cos(t * 0.8), 0.90 + 0.08 * sin(t * 1.3)) - mouse * 1.6;
  vec2 c3 = vec2(0.90 * aspect + 0.10 * sin(t * 0.7), 0.05 + 0.10 * cos(t * 1.2)) - mouse * 0.8;
  vec2 c4 = vec2(0.05 * aspect + 0.08 * cos(t * 1.4), 0.25 + 0.10 * sin(t * 0.6)) - mouse * 1.3;

  vec3 col = uPaper;
  col = mix(col, uGlow1.rgb, uGlow1.a * blob(p, c1, 0.60));
  col = mix(col, uGlow2.rgb, uGlow2.a * blob(p, c2, 0.45));
  col = mix(col, uGlow3.rgb, uGlow3.a * blob(p, c3, 0.60));
  col = mix(col, uGlow4.rgb, uGlow4.a * blob(p, c4, 0.50));

  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0 * 3.0;
  gl_FragColor = vec4(col, 1.0);
}
