"use strict";

(() => {
  const panels = [...document.querySelectorAll("[data-home-region]")];
  const views = new Map();
  const t = (key) => admitSync.translate(key);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let data;

  function updatePanel(panel, id) {
    panel.dataset.selectedSchool = id;
    const school = data?.universities.find((entry) => entry.id === id);
    for (const button of panel.querySelectorAll("[data-select-school]")) {
      button.setAttribute("aria-pressed", String(button.dataset.selectSchool === id));
      button.textContent = admitSync.schoolName(button.dataset.selectSchool);
    }
    const params = new URLSearchParams({ school: id, lang: document.documentElement.lang });
    panel.querySelector("[data-home-timeline]").href = `pages/university-timeline.html?${params}`;
    panel.querySelector("[data-home-full-map]").href = `pages/university-map.html?${params}`;
    panel.querySelector("[data-home-location]").textContent = school?.location[document.documentElement.lang] ?? "";
    const view = views.get(panel);
    if (view && school) {
      view.map.setView(school.coordinates, 7, { animate: !reduced.matches });
      for (const [schoolId, marker] of view.markers) {
        marker.bindTooltip(admitSync.schoolName(schoolId));
        marker.getElement()?.setAttribute("aria-label", admitSync.schoolName(schoolId));
      }
    }
  }

  async function mount(panel) {
    if (views.has(panel)) return;
    views.set(panel, null);
    const status = panel.querySelector("[data-map-status]");
    try {
      const response = await (data ? Promise.resolve(null) : fetch("data/university-map.json"));
      if (response && !response.ok) throw new Error("School map could not load");
      if (response) data = await response.json();
      if (!window.L) throw new Error("Map library unavailable");
      const schools = panel.dataset.schools.split(",").map((id) => data.universities.find((s) => s.id === id)).filter(Boolean);
      const map = L.map(panel.querySelector("[data-home-map]"), {
        zoomAnimation: !reduced.matches, fadeAnimation: !reduced.matches,
        markerZoomAnimation: !reduced.matches, inertia: !reduced.matches,
        scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomControl: true,
      });
      reduced.addEventListener("change", () => { map.options.inertia = !reduced.matches; });
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);
      tiles.on("tileerror", () => {
        status.dataset.error = "homeMapTiles";
        status.textContent = t("homeMapTiles");
        status.hidden = false;
      });
      tiles.on("tileload", () => { status.hidden = true; });
      const markers = new Map();
      for (const school of schools) {
        const marker = L.marker(school.coordinates, {
          icon: L.divIcon({ className: "", html: '<span class="home-marker"></span>', iconSize: [15,15] }),
        }).addTo(map).bindTooltip(admitSync.schoolName(school.id));
        marker.on("click", () => updatePanel(panel, school.id));
        markers.set(school.id, marker);
      }
      views.set(panel, { map, markers });
      updatePanel(panel, panel.dataset.selectedSchool);
      if (panel.dataset.homeRegion === "world") map.fitBounds(schools.map((school) => school.coordinates), { padding: [30,30], animate: !reduced.matches });
      translateMap(panel);
    } catch {
      status.dataset.error = "homeMapUnavailable";
      status.textContent = t("homeMapUnavailable");
      status.hidden = false;
    }
  }

  function translateMap(panel) {
    const view = views.get(panel);
    if (!view) return;
    const controls = view.map.getContainer().querySelectorAll(".leaflet-control-zoom a");
    ["homeMapZoomIn", "homeMapZoomOut"].forEach((key, index) => {
      controls[index].title = t(key);
      controls[index].setAttribute("aria-label", t(key));
    });
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        mount(entry.target);
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: "160px" });
  for (const panel of panels) {
    updatePanel(panel, panel.dataset.schools.split(",")[0]);
    for (const button of panel.querySelectorAll("[data-select-school]")) {
      button.addEventListener("click", () => updatePanel(panel, button.dataset.selectSchool));
    }
    observer.observe(panel);
  }
  window.addEventListener("admitsync:language", () => {
    for (const panel of panels) {
      updatePanel(panel, panel.dataset.selectedSchool);
      translateMap(panel);
      const status = panel.querySelector("[data-map-status]");
      if (status.dataset.error) status.textContent = t(status.dataset.error);
    }
  });
})();
