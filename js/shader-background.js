// ============================================================================
//  Shader background (three.js)
//
//  Draws a full-screen fragment shader behind the page. The shader itself
//  lives in shaders/<name>.frag; this file only sets up three.js, feeds the
//  shader its uniforms, and handles resize, theme switching, reduced motion,
//  and falling back to the CSS glow if anything goes wrong.
//
//  Try another shader without editing anything: add ?bg=<name> to the URL,
//  e.g. /index.html?bg=starter loads shaders/starter.frag.
//
//  Uniforms available to every shader (see shaders/README.md):
//    uTime        seconds since start (frozen for reduced-motion visitors)
//    uResolution  canvas size in pixels
//    uMouse       pointer position, 0–1, (0,0) bottom-left, smoothed
//    uScroll      how many screen-heights the page is scrolled
//    uDark        0.0 in light mode, 1.0 in dark mode
//    uPaper, uInk, uAccent            theme colours (vec3, sRGB)
//    uGlow1 … uGlow4                  glow colours (vec4: rgb + strength)
// ============================================================================

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.min.js";

// --- Settings -----------------------------------------------------------------
const CONFIG = {
  shader: "fluid",   // default file in shaders/, without .frag
  resolution: 0.5,    // render scale; soft backgrounds look fine at 0.5 and cost ¼
  mouseEase: 0.04,    // 0–1; lower = the shader follows the mouse more lazily
  speed: 1.0,         // multiplies uTime
};

const SHADER_DIR = "/shaders/";

// --- Helpers ------------------------------------------------------------------

// Theme colours come from the CSS variables in theme/site.scss, so the
// shader follows settings.scss and the light/dark toggle. Returned as sRGB
// floats (not THREE.Color, which would convert them to linear).
const probe = document.createElement("span");
function cssColor(variable) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  probe.style.color = "";
  probe.style.color = value || "transparent";
  document.body.appendChild(probe);
  const parts = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
  probe.remove();
  const [r, g, b, a = 1] = parts;
  return new THREE.Vector4(r / 255, g / 255, b / 255, a);
}

const isDark = () => document.body.classList.contains("quarto-dark");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function fallBack(reason, detail) {
  console.warn("[shader-background] " + reason + " Using the CSS glow instead.", detail || "");
  document.documentElement.classList.remove("has-shader-background");
  document.getElementById("shader-background")?.remove();
}

// --- Setup --------------------------------------------------------------------

async function start() {
  const name = new URLSearchParams(location.search).get("bg") || CONFIG.shader;
  if (!/^[\w-]+$/.test(name)) return fallBack(`Bad shader name "${name}".`);

  let fragmentShader;
  try {
    const response = await fetch(`${SHADER_DIR}${name}.frag`);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    fragmentShader = await response.text();
  } catch (error) {
    return fallBack(`Couldn't load shaders/${name}.frag.`, error);
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
  } catch (error) {
    return fallBack("WebGL isn't available.", error);
  }

  let failed = false;
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    failed = true;
    const log = gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program);
    fallBack(`shaders/${name}.frag failed to compile:\n${log}`);
  };

  const canvas = renderer.domElement;
  canvas.id = "shader-background";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2() },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uScroll: { value: 0 },
    uDark: { value: 0 },
    uPaper: { value: new THREE.Vector3() },
    uInk: { value: new THREE.Vector3() },
    uAccent: { value: new THREE.Vector3() },
    uGlow1: { value: new THREE.Vector4() },
    uGlow2: { value: new THREE.Vector4() },
    uGlow3: { value: new THREE.Vector4() },
    uGlow4: { value: new THREE.Vector4() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  const camera = new THREE.Camera(); // unused by the vertex shader, but render() wants one

  // --- Inputs -----------------------------------------------------------------

  function readTheme() {
    uniforms.uDark.value = isDark() ? 1 : 0;
    const set = (uniform, variable) => {
      const c = cssColor(variable);
      if (uniform.value.isVector4) uniform.value.copy(c);
      else uniform.value.set(c.x, c.y, c.z);
    };
    set(uniforms.uPaper, "--paper");
    set(uniforms.uInk, "--ink");
    set(uniforms.uAccent, "--accent");
    set(uniforms.uGlow1, "--glow-1");
    set(uniforms.uGlow2, "--glow-2");
    set(uniforms.uGlow3, "--glow-3");
    set(uniforms.uGlow4, "--glow-4");
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * CONFIG.resolution;
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.getDrawingBufferSize(uniforms.uResolution.value);
  }

  const mouseTarget = new THREE.Vector2(0.5, 0.5);
  window.addEventListener("pointermove", (event) => {
    mouseTarget.set(event.clientX / window.innerWidth, 1 - event.clientY / window.innerHeight);
  }, { passive: true });

  window.addEventListener("resize", () => { resize(); if (!animating()) draw(); });
  window.addEventListener("scroll", () => { if (!animating()) draw(); }, { passive: true });

  // Quarto's light/dark toggle swaps a class on <body> and flips the `rel`
  // of its theme <link>s. The browser applies a re-enabled stylesheet
  // asynchronously (sometimes after a network fetch), so one read on the
  // next frame often sees the old palette. Instead, re-read the theme every
  // frame for a short window, and again whenever a theme stylesheet loads.
  let themeFrames = 0;
  function refreshTheme() {
    const already = themeFrames > 0;
    themeFrames = 45; // ~0.75 s at 60 fps
    if (already) return;
    const tick = () => {
      readTheme();
      if (!animating()) draw();
      if (--themeFrames > 0) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const themeLinks = document.querySelectorAll("link.quarto-color-scheme, link.quarto-color-scheme-extra");
  themeLinks.forEach((link) => link.addEventListener("load", refreshTheme));
  const themeObserver = new MutationObserver(refreshTheme);
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  themeLinks.forEach((link) => themeObserver.observe(link, { attributes: true, attributeFilter: ["rel"] }));

  // --- Loop -------------------------------------------------------------------

  const timer = new THREE.Timer();
  const animating = () => !reducedMotion.matches;

  function draw() {
    if (failed) return;
    uniforms.uScroll.value = window.scrollY / window.innerHeight;
    renderer.render(scene, camera);
  }

  function frame(timestamp) {
    if (failed) return;
    timer.update(timestamp);
    if (animating()) {
      uniforms.uTime.value += timer.getDelta() * CONFIG.speed;
      uniforms.uMouse.value.lerp(mouseTarget, CONFIG.mouseEase);
      draw();
    }
    requestAnimationFrame(frame); // pauses by itself while the tab is hidden
  }

  readTheme();
  resize();
  draw();
  if (failed) return;

  // First frame is on screen: swap out the CSS glow and fade the canvas in.
  document.documentElement.classList.add("has-shader-background");
  requestAnimationFrame(frame);
}

start();
