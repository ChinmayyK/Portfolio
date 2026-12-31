import { createCloth, type Cloth } from "./cloth";
import { drawPrint } from "./print";
import * as GLSL from "./shaders";

type Words = { name: string; role: string; place: string };

/** Hangs the cloth over `slot` and draws it on `canvas`, which covers the whole section. Throws without WebGL 2. */
export function hangCloth(section: HTMLElement, slot: HTMLElement, canvas: HTMLCanvasElement, words: Words, onLost: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true })!;
  if (!gl) throw new Error("no WebGL 2");
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  function program(vs: string, fs: string) {
    const pr = gl.createProgram()!;
    for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) ?? "link");
    const at = new Map<string, WebGLUniformLocation | null>();
    return { pr, u: (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(pr, name)); return at.get(name)!; } };
  }
  const shadow = program(GLSL.SHADOW_VS, GLSL.SHADOW_FS), blur = program(GLSL.QUAD_VS, GLSL.BLUR_FS);
  const wall = program(GLSL.QUAD_VS, GLSL.WALL_FS), sheet = program(GLSL.CLOTH_VS, GLSL.CLOTH_FS), nail = program(GLSL.NAIL_VS, GLSL.NAIL_FS);

  const mesh = gl.createVertexArray(), empty = gl.createVertexArray();
  const buffers = [3, 3, 2, 1].map((size, k) => {
    const b = gl.createBuffer(); gl.bindVertexArray(mesh); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, size, gl.FLOAT, false, 0, 0);
    return b;
  });
  const indices = gl.createBuffer();

  const texture = (filter: number) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const print = texture(gl.LINEAR_MIPMAP_LINEAR), depth = texture(gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const soft = [0, 1, 2].map(() => ({ tex: texture(gl.LINEAR), fb: gl.createFramebuffer() }));
  const fine = gl.getExtension("EXT_texture_filter_anisotropic");

  let cloth: Cloth, w = 0, h = 0, cx = 0, cy = 0, sw = 0, sh = 0, dpr = 1, mapW = 0, mapH = 0;
  let raf = 0, visible = true, last = 0, owed = 0, dead = false;
  let sharp = 2, slow = 0, frames = 0; // pixel ratio limit, lowered on devices that can't keep up

  function layout() {
    const box = section.getBoundingClientRect(), s = slot.getBoundingClientRect();
    if (dead || !s.width || !s.height) return;
    const ratio = Math.min(devicePixelRatio || 1, sharp);
    const same = Math.abs(s.width - sw) < 1 && Math.abs(s.height - sh) < 1;
    w = box.width; h = box.height; dpr = ratio;
    cx = s.left - box.left + s.width / 2 - w / 2; cy = h / 2 - (s.top - box.top + s.height / 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);

    // the light's view of the cloth: a depth map for folds, an outline to blur into the wall's shadow
    mapW = Math.min(2048, Math.round(w * 1.25)); mapH = Math.min(2048, Math.round(h * 1.25));
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, mapW, mapH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    soft.forEach(({ tex, fb }, k) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, k ? mapW >> 2 : mapW, k ? mapH >> 2 : mapH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (!k) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    });

    if (!same) {
      sw = s.width; sh = s.height;
      const nails = Math.max(3, Math.min(6, Math.round(sw / 235)));
      cloth = createCloth(sw, sh, nails);
      // it settles into its folds while it fades in; with reduced motion it is already at rest
      for (let i = 0; i < (still.matches ? 90 : 12); i++) cloth.step(still.matches);
      gl.bindVertexArray(mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[2]); gl.bufferData(gl.ARRAY_BUFFER, cloth.uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cloth.index, gl.STATIC_DRAW);
      const max = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
      const art = drawPrint({ w: sw, h: sh, scale: Math.min(2.5, max / Math.max(sw, sh)), ...words, font: getComputedStyle(section).fontFamily, nails: cloth.nails.map((m) => m.i / cloth.cols) });
      gl.bindTexture(gl.TEXTURE_2D, print);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    draw();
    wake();
  }

  function bindProgram(pr: ReturnType<typeof program>) {
    gl.useProgram(pr.pr);
    gl.uniform2f(pr.u("uView"), w, h); gl.uniform2f(pr.u("uCenter"), cx, cy); gl.uniform1f(pr.u("uDepth"), 1700);
  }
  const bind = (unit: number, tex: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };

  function draw() {
    if (dead || !cloth) return;
    cloth.shape();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(mesh);
    ([[0, cloth.p], [1, cloth.normal], [3, cloth.fold]] as const).forEach(([k, data]) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffers[k]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); });
    const count = cloth.index.length;

    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    bind(0, print); bind(1, print);
    gl.bindFramebuffer(gl.FRAMEBUFFER, soft[0].fb); gl.viewport(0, 0, mapW, mapH);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bindProgram(shadow); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); gl.viewport(0, 0, mapW >> 2, mapH >> 2);
    bindProgram(blur); gl.uniform1i(blur.u("uTex"), 0);
    for (const [from, to, x, y] of [[0, 1, 1, 0], [1, 2, 0, 1]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, soft[to].fb); bind(0, soft[from].tex);
      gl.uniform2f(blur.u("uStep"), (x * 3) / w, (y * 3) / h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bindProgram(wall); bind(0, soft[2].tex); gl.uniform1i(wall.u("uTex"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(mesh);
    bindProgram(sheet); bind(0, print); bind(1, depth);
    gl.uniform1i(sheet.u("uPrint"), 0); gl.uniform1i(sheet.u("uDepthMap"), 1); gl.uniform2f(sheet.u("uSize"), sw, sh);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty); bindProgram(nail); gl.uniform1f(nail.u("uR"), 5);
    for (const m of cloth.nails) {
      const x = Math.max(-sw / 2 + 10, Math.min(sw / 2 - 10, m.x));
      gl.uniform3f(nail.u("uAt"), x, m.y - 10, 8); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  function frame(now: number) {
    raf = 0;
    if (dead || !visible) return;
    if (last) {
      frames++; if (now - last > 24 && now - last < 250) slow++;
      if (frames === 60) {
        if (slow > 30 && dpr > 1) { sharp = Math.max(1, dpr - 0.5); layout(); }
        frames = slow = 0;
      }
    }
    owed = Math.min(owed + (last ? now - last : 16.7), 34); last = now;
    let moved = false;
    while (owed >= 16.6) { cloth.step(still.matches); cloth.strain(); owed -= 16.667; moved = true; }
    if (moved) draw();
    // with reduced motion it only moves while it is being held, or settling afterwards
    if (still.matches && !cloth.grab.on && now > restAt) return;
    raf = requestAnimationFrame(frame);
  }
  let restAt = 0;
  function wake() { if (!raf && visible && !dead && cloth) { last = 0; raf = requestAnimationFrame(frame); } }

  // ── the pointer: moving stirs the air, pressing takes hold ──
  const at = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    return { x: e.clientX - b.left - w / 2 - cx, y: h / 2 - (e.clientY - b.top) - cy };
  };
  function nearest(x: number, y: number) {
    let k = -1, best = 26 * 26;
    for (let i = 0; i < cloth.n; i++) {
      const s = 1700 / (1700 - cloth.p[i * 3 + 2]); // where the camera sees it
      const dx = (cloth.p[i * 3] + cx) * s - cx - x, dy = (cloth.p[i * 3 + 1] + cy) * s - cy - y, d = dx * dx + dy * dy;
      if (d < best) { best = d; k = i; }
    }
    return k;
  }
  let seen: { x: number; y: number; t: number } | null = null;
  function move(e: PointerEvent) {
    if (!cloth) return;
    const { x, y } = at(e), t = e.timeStamp, g = cloth.grab;
    if (g.on) { g.x = x; g.y = y; }
    else if (e.pointerType === "mouse" && !still.matches) {
      if (seen && t > seen.t) {
        const dt = Math.max(8, t - seen.t) / 1000, lim = (v: number) => Math.max(-2600, Math.min(2600, v));
        Object.assign(cloth.wind, { x, y, vx: lim((x - seen.x) / dt), vy: lim((y - seen.y) / dt) });
      }
      canvas.style.cursor = e.target === canvas && nearest(x, y) >= 0 ? "grab" : "";
    }
    seen = { x, y, t };
  }
  function down(e: PointerEvent) {
    if (!cloth || e.button) return;
    const { x, y } = at(e), k = nearest(x, y);
    if (k < 0) return;
    Object.assign(cloth.grab, { on: true, k, x, y, z: Math.max(cloth.p[k * 3 + 2], 0) + sh * 0.12 });
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing";
    wake();
  }
  function up() {
    if (!cloth?.grab.on) return;
    cloth.grab.on = false; canvas.style.cursor = ""; restAt = performance.now() + 4000; seen = null;
  }

  const lost = (e: Event) => { e.preventDefault(); stop(); onLost(); };
  const seer = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
  // while a window is being dragged wider the picture stretches with it; the cloth is re-cut once it stops
  let cut = 0;
  const sizer = new ResizeObserver(() => { clearTimeout(cut); cut = window.setTimeout(layout, 110); });
  const events: [string, EventListener][] = [["pointerdown", down as EventListener], ["pointerup", up], ["pointercancel", up], ["lostpointercapture", up], ["webglcontextlost", lost]];
  events.forEach(([n, f]) => canvas.addEventListener(n, f));
  section.addEventListener("pointermove", move);
  still.addEventListener("change", wake);
  seer.observe(section); sizer.observe(section); sizer.observe(slot);

  function stop() {
    if (dead) return;
    dead = true; clearTimeout(cut); cancelAnimationFrame(raf); seer.disconnect(); sizer.disconnect();
    events.forEach(([n, f]) => canvas.removeEventListener(n, f));
    section.removeEventListener("pointermove", move); still.removeEventListener("change", wake);
  }
  layout();
  return stop;
}
