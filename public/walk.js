// Shared by Next and the offline preview. Only draw when the view changes.
window.mountCorridor = function mountCorridor(root) {
  const stage = root.querySelector(".corridor-stage");
  const canvas = stage.querySelector("canvas");
  const enter = stage.querySelector(".corridor-enter");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  let frame = 0, last = 0, progress = -1, measure = true;
  let tx = 0, ty = 0, x = 0, y = 0;

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function refresh() {
    measure = true;
    schedule();
  }
  function stop() {
    cancelAnimationFrame(frame);
    events.abort();
  }
  function fallback() {
    stop();
    root.removeAttribute("data-rendered");
    root.removeAttribute("data-through");
    root.setAttribute("data-static", "");
    stage.style.removeProperty("--cue");
    enter.style.removeProperty("pointer-events");
  }
  function paint(now) {
    frame = 0;
    if (document.hidden) return;
    if (measure) {
      measure = false;
      const { top, height } = root.getBoundingClientRect();
      const travel = height - stage.offsetHeight;
      progress = reduce.matches || travel <= 0 ? 0 : Math.min(1, Math.max(0, -top / travel));
      root.toggleAttribute("data-through", progress >= .995);
      if (progress >= .995) return;
      const p = Math.min(1, Math.max(0, (progress - .79) / .18));
      stage.style.setProperty("--daylight", 1 - p*p*(3-2*p));
      stage.style.setProperty("--cue", Math.max(0, 1 - progress * 5));
      enter.style.pointerEvents = progress >= .2 ? "none" : "auto";
    }
    const blend = 1 - Math.exp(-Math.min(now - last, 50) / 100);
    last = now;
    x += (tx - x) * blend;
    y += (ty - y) * blend;
    try {
      if (!window.drawCorridor(canvas, progress, x, y)) return fallback();
    } catch (error) {
      console.warn("Displaying the static corridor.", error);
      return fallback();
    }
    root.toggleAttribute("data-rendered", true);
    if (Math.abs(tx - x) + Math.abs(ty - y) > .003) schedule();
  }
  function resetPointer() {
    tx = ty = 0;
    if (progress < .995 && !reduce.matches) schedule();
  }
  root.removeAttribute("data-static");
  window.addEventListener("scroll", () => {
    if (!reduce.matches && (progress < .995 || window.scrollY <= root.offsetHeight)) refresh();
  }, options);
  window.addEventListener("resize", refresh, options);
  window.addEventListener("pageshow", refresh, options);
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || progress >= .995 || reduce.matches) return;
    tx = 2 * event.clientX / innerWidth - 1;
    ty = 2 * event.clientY / innerHeight - 1;
    schedule();
  }, options);
  document.documentElement.addEventListener("pointerleave", resetPointer, options);
  document.addEventListener("visibilitychange", refresh, options);
  reduce.addEventListener("change", () => {
    x = y = tx = ty = 0;
    refresh();
  }, options);
  canvas.addEventListener("webglcontextlost", fallback, options);
  refresh();
  return stop;
};
