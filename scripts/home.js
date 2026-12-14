"use strict";

(() => {
  const copy = {
    introLead: ["全球本科与夏校申请，一条时间线看清。", "One timeline for university and summer applications."],
    explore: ["开始探索", "Explore"],
    usNote: ["2027 秋季入学 · 80 所院校", "Fall 2027 · 80 institutions"],
    photoLayers: ["裁切分层", "Cropped & layered"],
    usLead: ["提前申请还是常规申请？对照各校的截止日、放榜日和录取答复期限，排好申请顺序。", "Early or regular? Compare application deadlines, decision dates and reply deadlines across schools."],
    hkNote: ["2027 秋季入学 · 8 所院校", "Fall 2027 · 8 institutions"],
    hkLead: ["用国际学历直申香港，先看首轮截止日，\n再查推荐信和补件期限。", "Applying with international qualifications? Check first-round deadlines, references and supporting documents."],
    ukNote: ["2027 秋季入学 · 50 所院校", "Fall 2027 · 50 institutions"],
    ukLead: ["从 UCAS 递交到录取答复，按课程确认申请批次，给入学考试和面试留足时间。", "Check which UCAS deadline applies to your course and leave time for tests and interviews."],
    other: ["其他海外本科", "More destinations"],
    otherNote: ["8 个地区 · 68 所院校", "8 regions · 68 institutions"],
    otherLead: ["从新加坡到加拿大，按地区查找学校，比较不同入学季的申请窗口、专业排名和毕业收入。", "From Singapore to Canada, explore application windows, subject rankings and graduate earnings by region."],
    timeline: ["查看申请时间线", "View timeline"],
    preview: ["预览院校", "Preview campus"],
    nassau: ["普林斯顿大学拿骚楼", "Princeton · Nassau Hall"],
    photoParallax: ["裁切与视差", "Crop & parallax"],
    summerNote: ["185 个项目", "185 programs"],
    summerLead: ["选一门想深入的学科，看看哪些课程、实验室和工作坊适合你的暑假。", "Choose a subject and find a course, lab or workshop that fits your summer."],
    summerCta: ["探索夏校项目", "Explore programs"],
    flags: ["标记对比", "Flagged"],
    flagTitle: ["把心仪的学校，放在一起看。", "Your shortlist, side by side."],
    flagLead: ["点亮院校或项目旁的小旗，就能在同一条时间轴上检查日程冲突。", "Flag schools and programs to see where their dates overlap."],
    flagCta: ["查看我的标记", "Compare flagged items"],
    example: ["2027 秋季入学 · 申请截止日示例", "Fall 2027 · Sample application deadlines"],
    october: ["UCAS 十月批", "UCAS October"],
    priority: ["首轮申请", "First round"],
    regular: ["常规申请", "Regular Action"],
    mapTitle: ["校园周边，有什么？", "Beyond the campus."],
    mapLead: ["探索 231 所院校周边的交通、生活设施与就业方向，了解所在地区。", "Explore transport, local services and career paths around 231 campuses."],
    openMap: ["打开院校地图", "Open map"],
    schoolTimeline: ["查看该校时间线", "School timeline"],
    unavailable: ["地图预览暂时无法加载，仍可查看该校时间线。", "The map preview is unavailable. You can still open the school timeline."],
    zoomIn: ["放大", "Zoom in"],
    zoomOut: ["缩小", "Zoom out"],
    sources: ["申请日期和项目说明来自各校公开资料。点开时间节点，即可查阅原始出处。", "Dates and program details come from the institutions. Select a timeline event to check the original source."],
    privacy: ["网站由 GitHub Pages 托管，使用 Umami 统计访问量，不使用统计 Cookie。", "Hosted on GitHub Pages. Umami measures site visits without analytics cookies."],
    project: ["项目与贡献者", "Project and contributors"],
    top: ["返回顶部 ↑", "Back to top ↑"],
    chapters: ["页面章节", "Page sections"],
  };
  const names = {
    mit: ["麻省理工学院 (MIT)", "Massachusetts Institute of Technology (MIT)"],
    cambridge: ["剑桥大学", "University of Cambridge"],
    oxford: ["牛津大学", "University of Oxford"],
    hku: ["香港大学 (HKU)", "The University of Hong Kong (HKU)"],
    nus: ["新加坡国立大学 (NUS)", "National University of Singapore (NUS)"],
  };
  const local = (pair) => pair[document.documentElement.lang === "en-US" ? 1 : 0];
  const chapters = document.querySelector(".chapters");
  const scenes = [...document.querySelectorAll(".scene")];
  const steps = scenes.map((scene) => {
    const step = document.createElement("a");
    step.href = "#" + scene.id;
    chapters.append(step);
    return step;
  });

  const campusButtons = document.querySelectorAll(".campuses button");
  const preview = document.getElementById("preview-map");
  const status = document.getElementById("map-status");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let selected = "mit";
  let map;
  // Only these four campuses are selectable on the homepage. The test
  // checks this small projection against the full map catalogue.
  const coordinates = {
    mit: [42.3597, -71.0919],
    hku: [22.28417, 114.13778],
    cambridge: [52.20528, 0.11722],
    nus: [1.2967, 103.7764],
  };
  let marker;

  function select(id) {
    selected = id;
    for (const button of campusButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.name === id));
    }
    const params = new URLSearchParams({ school: id, lang: document.documentElement.lang });
    document.getElementById("campus-link").href = "pages/university-timeline.html?" + params;
    document.getElementById("full-map").href = "pages/university-map.html?" + params;
    if (!map) return;
    const centre = coordinates[id];
    if (!centre) { status.hidden = false; return; }
    map.setView(centre, 13, { animate: false });
    marker?.remove();
    marker = L.circleMarker(centre, {
      radius: 9, color: "white", weight: 3, fillColor: "#0066d6", fillOpacity: 1,
    }).addTo(map);
    marker.bindTooltip(local(names[id]), { permanent: true, direction: "top", offset: [0, -12] });
  }
  function translateMap() {
    preview.querySelectorAll(".leaflet-control-zoom a").forEach((button, i) => {
      button.title = local(i ? copy.zoomOut : copy.zoomIn);
      button.setAttribute("aria-label", button.title);
    });
    marker?.setTooltipContent(local(names[selected]));
    status.textContent = local(copy.unavailable);
  }
  async function loadMap() {
    try {
      await import("../assets/vendor/leaflet/leaflet.js");
      map = L.map(preview, {
        dragging: !L.Browser.mobile, scrollWheelZoom: false, zoomAnimation: !reduced.matches,
        inertia: !reduced.matches, fadeAnimation: false,
      });
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      });
      let loaded = 0;
      tiles.on("loading", () => { loaded = 0; });
      tiles.on("tileload", () => { loaded++; status.hidden = true; });
      tiles.on("load", () => { status.hidden = loaded > 0 || !!preview.querySelector(".leaflet-tile-loaded"); });
      tiles.addTo(map);
      // A translation can change the available map height without a viewport resize.
      new ResizeObserver(() => map.invalidateSize({ animate: false })).observe(preview);
      select(selected);
      translateMap();
    } catch {
      status.hidden = false;
    }
  }
  for (const button of campusButtons) button.addEventListener("click", () => select(button.dataset.name));
  document.querySelectorAll("[data-campus]").forEach((link) => {
    link.addEventListener("click", () => select(link.dataset.campus));
  });

  function translate() {
    document.querySelectorAll("[data-home]").forEach((el) => { el.textContent = local(copy[el.dataset.home]); });
    document.querySelectorAll("[data-name]").forEach((el) => { el.textContent = local(names[el.dataset.name]); });
    document.querySelector(".campuses").setAttribute("aria-label", local(copy.preview));
    chapters.setAttribute("aria-label", local(copy.chapters));
    steps.forEach((step, index) => {
      const heading = scenes[index].querySelector("h1, h2");
      const logo = heading.querySelector("img");
      step.setAttribute("aria-label", [heading.textContent.trim(), logo?.alt].filter(Boolean).join(" "));
    });
    translateMap();
    const pages = new URL('pages/', location.href);
    document.querySelectorAll('a[href]').forEach((link) => {
      const url = new URL(link.href);
      if (!url.pathname.startsWith(pages.pathname) || url.origin !== location.origin) return;
      url.searchParams.set("lang", document.documentElement.lang);
      link.href = url.href;
    });
  }
  window.addEventListener("admitsync:language", translate);
  select(selected);
  translate();

  // Cache the chapter colours and boundaries. A sticky translucent header
  // would otherwise show the previous chapter even at a perfect snap.
  const mast = document.querySelector(".mast");
  let active, bottoms, papers, viewport;
  function readPapers() {
    papers = scenes.map(scene => {
      const hex = getComputedStyle(scene).getPropertyValue("--paper").trim();
      return /^#[0-9a-f]{6}$/i.test(hex)
        ? hex.slice(1).match(/../g).map(pair => parseInt(pair, 16))
        : [245, 246, 249];
    });
  }
  function syncChapter() {
    const bottom = scrollY + innerHeight;
    const next = bottoms.findIndex(y => y >= bottom - .5);
    const i = next < 0 ? scenes.length - 1 : next;
    // Start blending only when the next chapter actually enters the viewport.
    const t = i ? Math.max(0, Math.min(1, (bottom - bottoms[i - 1]) / viewport)) : 1;
    const from = papers[Math.max(0, i - 1)];
    const rgb = papers[i].map((channel, k) => Math.round(from[k] + (channel - from[k]) * t));
    mast.style.setProperty("--nav-paper", "rgb(" + rgb.join(",") + ")");
    const [r, g, b] = rgb.map(n => n <= 10 ? n / 3294.6 : ((n / 255 + .055) / 1.055) ** 2.4);
    mast.toggleAttribute("data-night", .2126 * r + .7152 * g + .0722 * b < .18);

    const target = scenes[t < .5 ? i - 1 : i];
    if (active === target) return;
    active = target;
    const period = document.documentElement.dataset.time;
    chapters.classList.toggle("light", target.classList.contains("night") || period === "night" ||
      (target.id === "intro" && period === "sunset"));
    steps.forEach((step, j) => {
      if (scenes[j] === target) step.setAttribute("aria-current", "location");
      else step.removeAttribute("aria-current");
    });
  }
  function measureChapters() {
    viewport = Math.max(1, innerHeight - mast.offsetHeight);
    bottoms = scenes.map(scene => scene.getBoundingClientRect().bottom + scrollY);
    readPapers();
    syncChapter();
  }
  measureChapters();
  window.addEventListener("admitsync:time", () => {
    active = null;
    readPapers();
    syncChapter();
  });
  const layout = new ResizeObserver(measureChapters);
  for (const scene of scenes) layout.observe(scene);
  layout.observe(mast);
  window.addEventListener("scroll", syncChapter, { passive: true });

  if ("IntersectionObserver" in window) {
    // Prepare the preview one chapter ahead. Keep tile layout and the
    // first marker paint out of the middle of a wheel-driven glide.
    const warmMap = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      warmMap.disconnect();
      if (document.documentElement.hasAttribute("data-chapter-turn")) {
        window.addEventListener("admitsync:chapter-settled", loadMap, { once: true });
      } else loadMap();
    }, { rootMargin: "125% 0px" });
    warmMap.observe(preview);
    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (target.id==="about") target.classList.toggle("floating",isIntersecting);
        if (!isIntersecting) continue;
        target.classList.add("in-view");
        if(target.id!=="about") reveal.unobserve(target);
      }
    }, { threshold: .08 });
    scenes.forEach((scene) => reveal.observe(scene));
  } else {
    loadMap();
  }
})();
