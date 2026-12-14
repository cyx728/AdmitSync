import { chapterMs, turnProgress } from "./flight-timing.js?v=fc7a7928e41d";

// Only wheel-driven chapter changes need custom timing. Leave touch, keyboard,
// hash navigation and scrolling within taller chapters to the browser.
(() => {
  const root = document.documentElement;
  const mast = document.querySelector(".mast");
  const scenes = [...document.querySelectorAll(".scene")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const threshold = 48;
  let frame = 0;
  let direction = 0;
  let lastWheel = 0;
  let distance = 0;

  function stop() {
    distance = 0;
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    direction = 0;
    root.style.removeProperty("scroll-snap-type");
    root.removeAttribute("data-chapter-turn");
    window.dispatchEvent(new Event("admitsync:chapter-settled"));
  }

  function turn(to) {
    if (frame) cancelAnimationFrame(frame);
    const from = scrollY;
    const span = Math.min(1, Math.abs(to - from) / (innerHeight - mast.offsetHeight));
    const earth = document.getElementById("other").getBoundingClientRect().top + from - mast.offsetHeight;
    const leaving = Math.abs(earth-from)<1;
    const entering = Math.abs(earth-to)<1;
    const duration = leaving ? 2090 : entering ? 1730 : chapterMs;
    const time = duration * Math.sqrt(span);
    const start = performance.now();
    direction = Math.sign(to - from);
    root.setAttribute("data-chapter-turn", "");
    // Mandatory CSS snapping would pull each intermediate frame back to a stop.
    root.style.scrollSnapType = "none";
    function step(now) {
      // Keep the plane and chapter on one clock even if a frame is late.
      const t = Math.max(0, Math.min(1, (now - start) / time));
      // Gentle take-off and landing without rushing through the middle.
      const progress = turnProgress(t,leaving,entering);
      const position = from + (to - from) * progress;
      window.scrollTo({ top: position, behavior: "instant" });
      // Native scroll offsets round to device pixels. Pass the full precision
      // through to the orbit, where a single pixel spans several degrees.
      window.dispatchEvent(new CustomEvent("admitsync:chapter-frame", { detail: { position, now } }));
      if (t < 1) frame = requestAnimationFrame(step);
      else stop();
    }
    frame = requestAnimationFrame(step);
  }

  function onWheel(event) {
    if (reduced.matches || event.defaultPrevented || !event.cancelable ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    if (event.target.closest?.(".site-search, .mast[data-compact] #main-nav, select, textarea, [contenteditable]")) return;
    const pins = event.target.closest?.(".pinned-countdowns");
    if (pins && pins.scrollHeight > pins.clientHeight) return;

    const sign = Math.sign(event.deltaY);
    const top = mast.offsetHeight;
    const viewport = innerHeight - top;
    if (viewport <= 0) return;
    const fresh = event.timeStamp - lastWheel > 160;
    lastWheel = event.timeStamp;
    if (fresh || Math.sign(distance) !== sign) distance = 0;
    if (direction === sign) {
      event.preventDefault();
      return;
    }

    const boxes = scenes.map(scene => scene.getBoundingClientRect());
    if (boxes.some(box => sign > 0
      ? box.top <= top + 1 && box.bottom > innerHeight + 1
      : box.bottom >= innerHeight - 1 && box.top < top - 1)) return;
    const next = sign > 0
      ? boxes.find(box => box.top > top + 1)
      : boxes.reverse().find(box => box.bottom < innerHeight - 1);
    if (!next) {
      if (frame) stop();
      return;
    }

    event.preventDefault();
    // Accumulate small trackpad deltas, without queuing extra chapter turns.
    distance += event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? viewport : 1);
    if (Math.abs(distance) < threshold) return;
    distance = 0;
    turn(scrollY + (sign > 0 ? next.top - top : next.bottom - innerHeight));
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  for (const type of ["pointerdown", "keydown", "resize", "pagehide", "hashchange"]) {
    window.addEventListener(type, stop, { passive: true });
  }
  reduced.addEventListener("change", stop);
  document.addEventListener("visibilitychange", stop);
})();
