// Starter: a minimal shader to copy when trying something new.
// Preview it with ?bg=starter on any page, e.g. /index.html?bg=starter
//
// Declare only the uniforms you use; the full list is in shaders/README.md.

uniform float uTime;        // seconds
uniform vec2  uResolution;  // canvas size in pixels
uniform vec2  uMouse;       // 0–1, (0,0) = bottom-left
uniform vec3  uPaper;       // page background colour
uniform vec3  uAccent;      // accent colour
uniform float uDark;        // 0 light mode, 1 dark mode

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;

  // Distance from the mouse, corrected for the screen's aspect ratio.
  vec2 d = (uv - uMouse) * vec2(uResolution.x / uResolution.y, 1.0);
  float ring = 0.5 + 0.5 * sin(length(d) * 30.0 - uTime * 2.0);

  // Keep it quiet: blend only a little of the accent into the paper colour,
  // and a little less in dark mode. The page text has to stay readable.
  float strength = mix(0.18, 0.12, uDark) * ring * smoothstep(0.9, 0.0, length(d));
  vec3 col = mix(uPaper, uAccent, strength);

  gl_FragColor = vec4(col, 1.0);
}
