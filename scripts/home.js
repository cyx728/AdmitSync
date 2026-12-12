"use strict";

(() => {
  const copy = {
    navUs: ["美国本科", "U.S. Colleges"],
    navHk: ["香港本科", "Hong Kong"],
    navUk: ["英国本科", "UK"],
    navOther: ["其他海外本科", "Other regions"],
    navSummer: ["美国夏校", "U.S. Summer"],
    introLead: ["全球本科与夏校申请，一条时间线看清。", "One timeline for university and summer applications."],
    explore: ["开始探索", "Explore"],
    usNote: ["2027 秋季入学 · 80 所院校", "Fall 2027 · 80 institutions"],
    usLead: ["提前申请还是常规申请？对照各校的截止日、放榜日和录取答复期限，排好申请顺序。", "Early or regular? Compare application deadlines, decision dates and reply deadlines across schools."],
    hkNote: ["2027 秋季入学 · 8 所院校", "Fall 2027 · 8 institutions"],
    hkLead: ["用国际学历直申香港，先看首轮截止日，再查推荐信和补件期限。", "Applying with international qualifications? Check first-round deadlines, references and supporting documents."],
    ukNote: ["2027 秋季入学 · 50 所院校", "Fall 2027 · 50 institutions"],
    ukLead: ["从 UCAS 递交到录取答复，按课程确认申请批次，给入学考试和面试留足时间。", "Check which UCAS deadline applies to your course and leave time for tests and interviews."],
    other: ["其他海外本科", "More destinations"],
    otherNote: ["8 个地区 · 68 所院校", "8 regions · 68 institutions"],
    otherLead: ["从新加坡到加拿大，按地区查找学校，比较不同入学季的申请窗口、专业排名和毕业收入。", "From Singapore to Canada, explore application windows, subject rankings and graduate earnings by region."],
    timeline: ["查看申请时间线", "View timeline"],
    preview: ["预览院校", "Preview campus"],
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
    mapLead: ["在 231 所院校中找到你的目的地，查看校区周边的城市和国际机场。", "Explore 231 schools and find nearby cities and international airports."],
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
    oxford: ["牛津大学", "University of Oxford"],
    hku: ["香港大学 (HKU)", "The University of Hong Kong (HKU)"],
    nus: ["新加坡国立大学 (NUS)", "National University of Singapore (NUS)"],
  };
  const local = (pair) => pair[document.documentElement.lang === "en-US" ? 1 : 0];
  const menu = document.querySelector(".menu");
  const mast = document.querySelector(".mast");
  const closeMenu = () => menu.setAttribute("aria-expanded", "false");
  menu.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
    if (menu.getAttribute("aria-expanded") === "true") mast.querySelector("nav a").focus();
  });
  document.addEventListener("click", (event) => {
    if (!mast.contains(event.target) || event.target.closest("a")) closeMenu();
  });
  mast.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !mast.contains(event.relatedTarget)) closeMenu();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menu.focus();
    }
  });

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
  let points;
  let marker;

  function select(id) {
    selected = id;
    for (const button of campusButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.name === id));
    }
    const params = new URLSearchParams({ school: id, lang: document.documentElement.lang });
    document.getElementById("campus-link").href = "pages/university-timeline.html?" + params;
    document.getElementById("full-map").href = "pages/university-map.html?" + params;
    if (!map || !points) return;
    const school = points.find((point) => point.id === id);
    if (!school) { status.hidden = false; return; }
    map.setView(school.coordinates, 13, { animate: false });
    marker?.remove();
    marker = L.circleMarker(school.coordinates, {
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
      const response = await fetch("data/university-map.json");
      if (!response.ok || !window.L) throw new Error("Map unavailable");
      points = (await response.json()).universities;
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
    steps.forEach((step, index) => step.setAttribute("aria-label", scenes[index].querySelector("h1, h2").textContent));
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

  // Native snap handles scrolling. Observe the middle of the viewport for navigation only.
  if ("IntersectionObserver" in window) {
    const current = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        steps.forEach((step, i) => {
          if (scenes[i] === target) step.setAttribute("aria-current", "location");
          else step.removeAttribute("aria-current");
        });
        chapters.classList.toggle("light", target.classList.contains("night"));
      }
    }, { rootMargin: "-49% 0px -49%" });
    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("in-view");
        if (target.id === "map") loadMap();
        reveal.unobserve(target);
      }
    }, { threshold: .08 });
    scenes.forEach((scene) => { current.observe(scene); reveal.observe(scene); });
  } else {
    loadMap();
  }
})();
