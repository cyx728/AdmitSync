"use strict";

(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!("IntersectionObserver" in window)) return;

  // Observe sections and individual events, never the catalog's hundreds of rows.
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reduced.matches || target.matches(":focus-within")) delete target.dataset.enter;
      else target.dataset.enter = "visible";
    }
  });

  function watch(node) {
    observer.observe(node);
    node.dataset.enter = "pending";
  }

  const sections = [
    ".landing-section:not(.landing-hero) .landing-copy > *",
    ".home-map-panel", ".map-section-heading > :last-child", ".summer-visual",
    ".home-photo-credit", ".home-plan", ".home-about header > *",
    ".home-about-grid > section", ".home-footer",
    ".comparison-header", ".timeline-notes",
    ".campus-timeline-links", "#campus-timeline-profile",
  ];
  document.querySelectorAll(sections.join(",")).forEach(watch);

  // Timeline entries arrive asynchronously. Only watch direct children of this list.
  const events = document.querySelector(".campus-timeline-events");
  if (events) {
    events.querySelectorAll(".campus-timeline-event").forEach(watch);
    const changes = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.removedNodes) if (node.nodeType === 1) observer.unobserve(node);
        for (const node of record.addedNodes) if (node.nodeType === 1) watch(node);
      }
    });
    changes.observe(events, { childList: true });
  }

  // Pending items remain readable via the media query, even during a live preference change.
  reduced.addEventListener("change", () => {
    document.querySelectorAll('[data-enter="visible"]').forEach((node) => delete node.dataset.enter);
  });
})();
