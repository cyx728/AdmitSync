"use strict";

(() => {
  const { getMap, getCatalog, local, node, externalLink } = campusData;
  const copy = {
    "zh-CN": {
      mapLabel: "院校交互地图", searchLabel: "搜索院校", suggestions: "匹配院校",
      placeholder: "搜索院校名称，例如 MIT", search: "搜索", school: "院校", airport: "国际机场",
      airports: "国际机场", cities: "主要城市", legend: "地图图例", overview: "总览",
      noResults: "没有找到匹配院校。试试中文校名、英文校名或缩写。",
      searchPrompt: "输入一所院校的名称或缩写。", closeNearby: "关闭附近信息",
      radius: (km) => `直线距离 ${km} 公里以内`, distance: (km) => `${km} 公里`,
      noAirports: "此范围内暂无收录的国际机场。", noCities: "此范围内暂无收录的主要城市。",
      nearby: "周边信息", photoMissing: "暂时无法显示校园照片。", photo: "校园照片",
      closePopup: "关闭地点详情", tileError: "底图暂时无法加载，仍可搜索并查看院校点位。",
      loading: "正在读取院校与机场点位…", loadError: "点位暂时无法加载，请刷新页面重试。",
      mapError: "地图组件暂时无法打开，请刷新页面重试。",
      fileError: "请通过 Flyn 飞临 网站或本地预览服务器打开地图。",
      selected: (name) => `已将地图居中到${name}，附近信息已更新。`,
      world: "查看所有院校和机场", zoomIn: "放大地图", zoomOut: "缩小地图",
    },
    "en-US": {
      mapLabel: "Interactive school map", searchLabel: "Search for a school", suggestions: "Matching schools",
      placeholder: "Search school names, e.g. MIT", search: "Search", school: "School", airport: "Intl. airport",
      airports: "International airports", cities: "Major cities", legend: "Map legend", overview: "Overview",
      noResults: "No matching school. Try its Chinese or English name or an abbreviation.",
      searchPrompt: "Enter a school name or abbreviation.", closeNearby: "Close nearby information",
      radius: (km) => `Within ${km} km, straight-line`, distance: (km) => `${km} km`,
      noAirports: "No international airports are listed within this radius.", noCities: "No major cities are listed within this radius.",
      nearby: "Nearby information", photoMissing: "The campus photo is unavailable.", photo: "Campus photo",
      closePopup: "Close location details", tileError: "The basemap could not load. You can still search and view locations.",
      loading: "Loading schools and airports…", loadError: "Locations could not load. Reload the page to try again.",
      mapError: "The map could not open. Reload the page to try again.",
      fileError: "Open the map through Flyn 飞临 or the local preview server.",
      selected: (name) => `Map centered on ${name}. Nearby information is available.`,
      world: "View all schools and airports", zoomIn: "Zoom in", zoomOut: "Zoom out",
    },
  };
  const glyph = {
    school: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Zm5 4v4c2.8 2.5 7.2 2.5 10 0v-4l-5 2.5L7 13Zm13-2v6h1.5v-6.7L20 11Z"/></svg>',
    airport: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-7.5-5V4.5a1.5 1.5 0 0 0-3 0V9L3 14v2l7.5-2.25V18L8 20v1.5l4-1 4 1V20l-2.5-2v-4.25L21 16Z"/></svg>',
  };
  const mapElement = document.querySelector("#campus-map");
  const form = document.querySelector("#school-search");
  const query = document.querySelector("#school-query");
  const suggestions = document.querySelector("#school-suggestions");
  const status = document.querySelector("#school-search-status");
  const compactPopup = document.querySelector("#map-compact-popup");
  const nearby = document.querySelector("#school-nearby");
  const nearbyTitle = document.querySelector("#nearby-title");
  const nearbyLocation = document.querySelector("#nearby-location");
  const nearbyContent = document.querySelector("#nearby-content");
  const overviewButton = document.querySelector("#map-overview");
  const tileStatus = document.querySelector("#map-tile-status");
  const toText = (key, ...args) => {
    const value = copy[document.documentElement.lang][key];
    return typeof value === "function" ? value(...args) : value;
  };
  const displayName = (point) => document.documentElement.lang === "zh-CN" ? point.names.zh : point.names.en;
  const nativeLanguage = (point) => point.nativeLanguage ?? "en";
  const markerList = [];
  const markersBySchool = new Map();
  let selected;
  let data;
  let map;
  let zoomControl;
  let radiusLayer;
  let placePin;
  let placeGroup;
  let bounds;
  let searchIndex = [];
  let matches = [];
  let activeMatch = -1;
  let announcement;
  let statusKey;
  let layoutFrame;
  let openPoint;
  const handset = window.matchMedia("(max-width: 760px)");

  function translateControls() {
    for (const el of document.querySelectorAll("[data-map-text]")) el.textContent = toText(el.dataset.mapText);
    for (const el of document.querySelectorAll("[data-map-label]")) el.setAttribute("aria-label", toText(el.dataset.mapLabel));
    query.placeholder = toText("placeholder");
    overviewButton.title = toText("world");
    if (statusKey) setStatus(statusKey);
    if (announcement && selected) announceSelection(selected);
    if (zoomControl) {
      const buttons = zoomControl.getContainer().querySelectorAll("a");
      ["zoomIn", "zoomOut"].forEach((key, i) => {
        buttons[i].title = toText(key);
        buttons[i].setAttribute("aria-label", toText(key));
      });
    }
  }

  function setStatus(key) {
    statusKey = key;
    status.classList.remove("map-visually-hidden");
    status.hidden = !key;
    status.textContent = key ? toText(key) : "";
  }

  function announceSelection(point) {
    statusKey = undefined;
    announcement = true;
    status.hidden = false;
    status.classList.add("map-visually-hidden");
    status.textContent = toText("selected", displayName(point));
  }

  function normalized(text) {
    return text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  }

  function findSchools(value) {
    const term = normalized(value);
    if (!term) return [];
    return searchIndex.map(({ point, terms }) => {
      let score = Infinity;
      for (const name of terms) {
        if (name === term) score = 0;
        else if (name.startsWith(term)) score = Math.min(score, 1);
        else if (name.includes(term)) score = Math.min(score, 2);
      }
      return { point, score };
    }).filter(({ score }) => Number.isFinite(score))
      .sort((a, b) => a.score - b.score || displayName(a.point).localeCompare(displayName(b.point), document.documentElement.lang))
      .slice(0, 8).map(({ point }) => point);
  }

  function closeSuggestions() {
    suggestions.hidden = true;
    query.setAttribute("aria-expanded", "false");
    query.removeAttribute("aria-activedescendant");
    activeMatch = -1;
  }

  function renderSuggestions() {
    matches = findSchools(query.value);
    activeMatch = -1;
    query.removeAttribute("aria-activedescendant");
    suggestions.replaceChildren(...matches.map((point, index) => {
      const item = node("li", "map-suggestion");
      item.id = `school-suggestion-${index}`;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", "false");
      item.append(node("strong", null, displayName(point)), node("small", null, local(point.location)));
      item.addEventListener("pointerdown", (event) => event.preventDefault());
      item.addEventListener("click", () => selectSchool(point));
      return item;
    }));
    suggestions.hidden = !matches.length;
    query.setAttribute("aria-expanded", String(matches.length > 0));
  }

  function highlightSuggestion(index) {
    activeMatch = index;
    for (const [itemIndex, item] of Array.from(suggestions.children).entries()) {
      item.setAttribute("aria-selected", String(index === itemIndex));
    }
    const item = suggestions.children[index];
    query.setAttribute("aria-activedescendant", item.id);
    item.scrollIntoView({ block: "nearest" });
  }

  function labelFor(point) {
    const label = node("span", "map-pin-label-text");
    const zh = node("strong", null, point.names.zh);
    zh.lang = "zh-CN";
    const en = node("span", null, point.names.en);
    en.lang = "en";
    const native = node("small", null, point.names.local);
    native.lang = nativeLanguage(point);
    label.append(zh, en, native);
    if (point.iata) label.append(node("span", "map-pin-codes", `${point.iata} / ${point.icao}`));
    return label;
  }

  function photoPlaceholder() {
    return node("p", "map-photo-fallback", toText("photoMissing"));
  }

  function photoContent(point, photo) {
    if (!photo?.src) return photoPlaceholder();
    const figure = node("figure", "map-photo");
    const image = node("img");
    image.alt = local(photo.caption) || `${toText("photo")} · ${displayName(point)}`;
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => figure.replaceWith(photoPlaceholder()), { once: true });
    const credit = node("figcaption", "map-photo-credit");
    credit.append(externalLink(photo.page, photo.credit || toText("photo")));
    if (photo.license) {
      credit.append(" · ");
      credit.append(photo.licenseUrl ? externalLink(photo.licenseUrl, photo.license) : photo.license);
    }
    figure.append(image, credit);
    image.src = photo.src;
    return figure;
  }

  function popupFor(point, kind) {
    const popup = node("article", `map-popup map-popup-${kind}`);
    const heading = node("div", "map-popup-heading");
    const close = node("button", "map-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", toText("closePopup"));
    close.addEventListener("click", closeDetails);
    heading.append(node("h2", null, displayName(point)), close);
    popup.append(heading, node("p", "map-popup-alt", document.documentElement.lang === "zh-CN" ? point.names.en : point.names.zh));
    const locationLine = node("p", "map-popup-location", local(point.location));
    locationLine.append(" · ", neighborhood.mapsLink(point, displayName(point)));
    popup.append(locationLine);
    if (kind === "airport") {
      popup.append(node("p", "map-popup-codes", `IATA ${point.iata} · ICAO ${point.icao}`));
      return popup;
    }
    const media = node("div", "map-popup-media");
    const description = node("p", "map-popup-description", local(point.description));
    const link = node("button", "map-primary map-neighborhood", toText("nearby"));
    link.type = "button";
    link.addEventListener("click", () => {
      selectSchool(point, "places");
      nearbyContent.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    });
    popup.append(link, media, description);
    if (point.photo) media.append(photoContent(point, point.photo));
    else if (point.catalogId) {
      media.classList.add("is-loading");
      // All catalog photos retain the credits attached to the original profile.
      getCatalog(point.catalog).then(({ programs }) => {
        const profile = programs.find((program) => program.id === point.catalogId)?.intro?.profile;
        media.classList.remove("is-loading");
        media.replaceChildren(photoContent(point, profile?.photo));
        if (profile?.paragraphs?.[0]) description.textContent = local(profile.paragraphs[0]);
        refreshPopup(point, popup);
      }).catch(() => {
        media.classList.remove("is-loading");
        media.replaceChildren(photoPlaceholder());
        refreshPopup(point, popup);
      });
    } else media.append(photoPlaceholder());
    media.addEventListener("load", () => refreshPopup(point, popup), true);
    media.addEventListener("error", () => queueMicrotask(() => refreshPopup(point, popup)), true);
    return popup;
  }

  function refreshPopup(point, content) {
    if (openPoint?.point === point && openPoint.content === content) openPoint.popup?.update();
  }

  function closeDetails() {
    const popup = openPoint?.popup;
    openPoint = undefined;
    if (popup) map.closePopup(popup);
    compactPopup.hidden = true;
    compactPopup.replaceChildren();
    mapElement.classList.remove("has-campus-popup");
  }

  function openDetails(point, kind, position) {
    closeDetails();
    const content = popupFor(point, kind);
    openPoint = { point, kind, content };
    if (handset.matches) {
      compactPopup.replaceChildren(content);
      compactPopup.hidden = false;
      mapElement.classList.add("has-campus-popup");
      return;
    }
    const popup = L.popup({
      maxWidth: 310,
      minWidth: 185,
      maxHeight: Math.max(130, Math.min(370, mapElement.clientHeight - 110)),
      closeButton: false,
      autoPanPaddingTopLeft: [12, 82],
      autoPanPaddingBottomRight: [12, 24],
      offset: [0, -16],
    });
    openPoint.popup = popup;
    popup.setLatLng(position).setContent(content).openOn(map);
  }

  function addMarker(point, kind) {
    const marker = L.marker(point.coordinates, {
      icon: L.divIcon({ className: `map-pin map-pin-${kind}`, html: glyph[kind], iconSize: [32, 32], iconAnchor: [16, 16] }),
      riseOnHover: true,
    }).addTo(map);
    const codes = point.iata ? ` · ${point.iata} / ${point.icao}` : "";
    marker.getElement().setAttribute("aria-label", `${toText(kind)} · ${point.names.zh} / ${point.names.en}${codes}`);
    marker.bindTooltip(labelFor(point), { permanent: true, direction: "top", offset: [0, -19], opacity: 1, className: `map-pin-label map-label-${kind}` });
    const entry = { marker, point, kind };
    marker.on("click", () => openDetails(point, kind, marker.getLatLng()));
    markerList.push(entry);
    if (kind === "school") markersBySchool.set(point.id, marker);
  }

  function arrangeLabels() {
    const size = map.getSize();
    mapElement.classList.toggle("is-overview", map.getZoom() < 7);
    const placed = [];
    const candidates = [[0, 0], [-28, 12], [28, 12], [-52, 18], [52, 18], [0, 37], [-46, 50], [46, 50], [-78, 44], [78, 44], [0, 72], [-58, 84], [58, 84], [-108, 61], [108, 61], [0, 105]];
    const order = selected ? [...markerList].sort((a, b) => Number(b.point === selected) - Number(a.point === selected)) : markerList;
    for (const { marker } of order) {
      const anchor = map.latLngToContainerPoint(marker.getLatLng());
      if (anchor.x < 0 || anchor.x > size.x || anchor.y < 0 || anchor.y > size.y) continue;
      const tooltip = marker.getTooltip();
      const el = tooltip.getElement();
      const width = el.offsetWidth + 4;
      const height = el.offsetHeight + 3;
      let best;
      for (const [dx, dy] of candidates) {
        const x = anchor.x + dx - width / 2;
        const y = anchor.y - 19 - dy - height;
        const outside = Math.max(0, -x) + Math.max(0, x + width - size.x) + Math.max(0, -y);
        let score = outside * 70 + (Math.abs(dx) + dy) * 6;
        for (const prev of placed) {
          const overlapX = Math.max(0, Math.min(x + width, prev.x + prev.width) - Math.max(x, prev.x));
          const overlapY = Math.max(0, Math.min(y + height, prev.y + prev.height) - Math.max(y, prev.y));
          score += overlapX * overlapY * 8;
        }
        if (!best || score < best.score) best = { x, y, width, height, dx, dy, score };
      }
      placed.push(best);
      tooltip.options.offset = L.point(best.dx, -19 - best.dy);
      el.style.setProperty("--leader-length", `${Math.hypot(best.dx, best.dy + 4)}px`);
      el.style.setProperty("--leader-angle", `${Math.atan2(best.dx, best.dy + 4)}rad`);
      tooltip.update();
    }
  }

  function scheduleLabels() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(arrangeLabels);
  }

  function withinRadius(points, center) {
    return points.map((point) => ({ point, km: map.distance(center, point.coordinates) / 1000 }))
      .filter(({ km }) => km <= data.radiusKm)
      .sort((a, b) => a.km - b.km);
  }

  function nearbySection(key, items, emptyKey) {
    const section = node("section", "map-nearby-group");
    section.append(node("h3", null, `${toText(key)} · ${items.length}`));
    if (!items.length) {
      section.append(node("p", "map-nearby-empty", toText(emptyKey)));
      return section;
    }
    const list = node("ul");
    for (const { point, km } of items) {
      const item = node("li");
      const names = node("div", "map-nearby-name");
      const alt = document.documentElement.lang === "zh-CN" ? point.names.en : point.names.zh;
      const main = node("strong", null, displayName(point));
      if (point.iata) main.append(node("span", "map-airport-code", `${point.iata} / ${point.icao}`));
      names.append(main, node("small", null, alt));
      const distance = toText("distance", new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 }).format(km));
      item.append(names, neighborhood.distanceLink(point, displayName(point), distance));
      list.append(item);
    }
    section.append(list);
    return section;
  }

  function showGroup(points, label, radius) {
    placePin?.remove();
    placeGroup?.remove();
    const localView = points !== null;
    radiusLayer.setRadius(localView ? (radius ?? 2500) : data.radiusKm * 1000);
    if (!selected) return;
    map.setView(selected.coordinates, localView ? 13 : 11, { animate: false });
    if (handset.matches) {
      map.panBy([0, Math.max(0, nearby.offsetHeight / 2 - 34)], { animate: false });
    }
    if (!points?.length) return;
    placeGroup = L.layerGroup().addTo(map);
    for (const place of points) {
      const name = label(place);
      L.circleMarker([place.lat, place.lon], {
        radius: 7, weight: 2, fillOpacity: 1, color: "#fff", fillColor: "#c4492f",
      }).bindTooltip(node("strong", null, name), { direction: "top", offset: [0, -8] })
        .on("click", () => locatePlace(place, name)).addTo(placeGroup);
    }
  }

  function locatePlace(place, name) {
    closeDetails();
    placePin?.remove();
    const center = [place.lat, place.lon];
    placePin = L.circleMarker(center, {
      radius: 9, weight: 3, fillOpacity: 1, color: "#fff", fillColor: "#c4492f",
    }).addTo(map);
    const link = neighborhood.mapsLink(place, name, name);
    L.DomEvent.disableClickPropagation(link);
    placePin.bindTooltip(link, {
      permanent: true, interactive: true, direction: "top", offset: [0, -12], className: "poi-label",
    });
    map.setView(center, 16, { animate: false });
    const shift = handset.matches ? [0, nearby.offsetHeight / 2 - 26] : [nearby.offsetWidth / 2, 0];
    map.panBy(shift, { animate: false });
  }

  function renderNearby(initial) {
    nearbyTitle.textContent = displayName(selected);
    nearbyLocation.replaceChildren(local(selected.location), " · ", neighborhood.mapsLink(selected, displayName(selected)));
    const airports = withinRadius(data.airports, selected.coordinates);
    const cities = withinRadius(data.cities, selected.coordinates);
    const travel = [
      node("p", "poi-muted", toText("radius", data.radiusKm)),
      nearbySection("airports", airports, "noAirports"),
      nearbySection("cities", cities, "noCities"),
    ];
    nearby.hidden = false;
    neighborhood.render(nearbyContent, selected, travel, locatePlace, showGroup, initial);
  }

  function clearSelection() {
    if (selected) {
      const marker = markersBySchool.get(selected.id);
      marker.getElement().classList.remove("is-selected");
      marker.getTooltip().getElement().classList.remove("is-selected");
      marker.setZIndexOffset(0);
    }
    placePin?.remove();
    placeGroup?.remove();
    radiusLayer?.remove();
    radiusLayer = undefined;
    selected = undefined;
    nearby.hidden = true;
    announcement = false;
    setStatus();
    scheduleLabels();
  }

  function selectSchool(point, initial = "travel") {
    clearSelection();
    selected = point;
    query.value = displayName(point);
    closeSuggestions();
    query.blur();
    closeDetails();
    const marker = markersBySchool.get(point.id);
    marker.setZIndexOffset(1000);
    marker.getElement().classList.add("is-selected");
    marker.getTooltip().getElement().classList.add("is-selected");
    radiusLayer = L.circle(point.coordinates, { radius: data.radiusKm * 1000, color: "#234463", weight: 1.5, opacity: 0.6, fillOpacity: 0.035, dashArray: "5 7", interactive: false }).addTo(map);
    renderNearby(initial);
    announceSelection(point);
    scheduleLabels();
  }

  function initialView() {
    // Start at a readable scale around the Cambridge campuses.
    map.setView([42.29, -71.19], 9, { animate: false });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const match = (!suggestions.hidden && matches[activeMatch]) || findSchools(query.value)[0];
    if (match) selectSchool(match);
    else {
      closeSuggestions();
      announcement = false;
      setStatus(query.value.trim() ? "noResults" : "searchPrompt");
    }
  });
  query.addEventListener("input", () => {
    announcement = false;
    setStatus();
    if (query.value.trim()) renderSuggestions();
    else closeSuggestions();
  });
  query.addEventListener("focus", () => { if (query.value.trim() && query.value !== (selected && displayName(selected))) renderSuggestions(); });
  query.addEventListener("blur", closeSuggestions);
  query.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !suggestions.hidden) {
      event.preventDefault();
      event.stopPropagation();
      closeSuggestions();
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (suggestions.hidden) renderSuggestions();
    if (!matches.length) return;
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const index = activeMatch === -1 ? (direction === 1 ? 0 : matches.length - 1) : (activeMatch + direction + matches.length) % matches.length;
    highlightSuggestion(index);
  });
  document.querySelector("#nearby-close").addEventListener("click", () => {
    clearSelection();
    form.querySelector("button").focus();
  });
  overviewButton.addEventListener("click", () => {
    clearSelection();
    query.value = "";
    closeSuggestions();
    closeDetails();
    map.fitBounds(bounds, { paddingTopLeft: [18, 89], paddingBottomRight: [18, 35], animate: false });
  });
  window.addEventListener("admitsync:language", () => {
    translateControls();
    if (!suggestions.hidden) renderSuggestions();
    if (selected) {
      query.value = displayName(selected);
      renderNearby();
    }
    if (openPoint) {
      const { point, kind, popup } = openPoint;
      openPoint.content = popupFor(point, kind);
      if (popup) popup.setContent(openPoint.content);
      else compactPopup.replaceChildren(openPoint.content);
    }
  });
  handset.addEventListener("change", closeDetails);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openPoint && !event.defaultPrevented) closeDetails();
  });

  async function start() {
    translateControls();
    if (!window.L) { setStatus("mapError"); return; }
    if (location.protocol === "file:") { setStatus("fileError"); return; }
    setStatus("loading");
    map = L.map(mapElement, { minZoom: 2, maxZoom: 19, zoomControl: false, worldCopyJump: true, preferCanvas: true, fadeAnimation: false });
    map.on("click", closeDetails);
    map.on("popupclose", ({ popup }) => { if (openPoint?.popup === popup) openPoint = undefined; });
    zoomControl = L.control.zoom({ position: "bottomright" }).addTo(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com/" aria-label="Leaflet">Leaflet</a>');
    const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    let loadedTiles = 0;
    tiles.on("loading", () => { loadedTiles = 0; });
    tiles.on("tileload", () => { loadedTiles += 1; tileStatus.hidden = true; });
    tiles.on("load", () => { if (!loadedTiles && !mapElement.querySelector(".leaflet-tile-loaded")) tileStatus.hidden = false; });
    tiles.addTo(map);
    initialView();
    translateControls();
    try {
      data = await getMap();
      if (!data.universities?.length || !Array.isArray(data.airports) || !Array.isArray(data.cities)) throw new Error("Invalid campus map data");
      searchIndex = data.universities.map((point) => ({ point, terms: [...Object.values(point.names), ...(point.aliases ?? [])].map(normalized) }));
      for (const point of data.universities) addMarker(point, "school");
      for (const point of data.airports) addMarker(point, "airport");
      bounds = L.latLngBounds(markerList.map(({ marker }) => marker.getLatLng()));
      map.on("moveend zoomend resize", scheduleLabels);
      document.fonts.ready.then(scheduleLabels);
      query.disabled = false;
      form.querySelector("button").disabled = false;
      overviewButton.disabled = false;
      setStatus();
      const schoolId = new URLSearchParams(location.search).get("school");
      const school = data.universities.find((point) => point.id === schoolId);
      if (school) selectSchool(school);
      else scheduleLabels();
    } catch (error) {
      console.error(error);
      setStatus("loadError");
    }
  }

  start();
})();
