# Background shaders

Each `.frag` file here is a full-screen GLSL fragment shader that
`js/shader-background.js` draws behind the site with three.js.

- **Default:** set `CONFIG.shader` at the top of `js/shader-background.js`.
- **Try one without changing the default:** add `?bg=<file name>` to any
  page URL, e.g. `http://localhost:4200/?bg=starter`.
- **New shader:** copy `starter.frag`, rename it, and open `?bg=<new name>`.
  Refresh the browser after saving a shader; `quarto preview` doesn't watch
  this folder.
- **Errors:** a shader that fails to compile logs the GLSL error in the
  browser console (F12), and the page falls back to the CSS glow.
- **Turn it off:** remove `_includes/shader-background.html` from
  `include-after-body` in `_quarto.yml`. The CSS glow comes back.

## Uniforms

Declare the ones you need at the top of the shader.

| Uniform       | Type    | What it is                                              |
|---------------|---------|---------------------------------------------------------|
| `uTime`       | `float` | Seconds since load (frozen if the visitor prefers reduced motion) |
| `uResolution` | `vec2`  | Canvas size in pixels; `gl_FragCoord.xy / uResolution` gives 0–1 |
| `uMouse`      | `vec2`  | Pointer position 0–1, `(0,0)` bottom-left, smoothed     |
| `uScroll`     | `float` | Screen-heights scrolled (0 at the top of the page)      |
| `uDark`       | `float` | 0 in light mode, 1 in dark mode                         |
| `uPaper`      | `vec3`  | Page background colour (`--paper`)                      |
| `uInk`        | `vec3`  | Text colour (`--ink`)                                   |
| `uAccent`     | `vec3`  | Accent colour (`--accent`)                              |
| `uGlow1`–`uGlow4` | `vec4` | Glow colours; `.a` is the strength from `settings.scss` |

Colours are sRGB values straight from the theme, and the shader's output is
shown as-is, so `mix(uPaper, uAccent, 0.2)` looks like what you'd expect.

## Keep it readable

Text sits on top of this. Keep backgrounds low-contrast and close to
`uPaper`; `CONFIG.resolution` (0.5 by default) also keeps them cheap to run.
Speed, mouse smoothing and render scale are at the top of
`js/shader-background.js`.
