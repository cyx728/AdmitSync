"use strict";

(() => {
  const { catalogs, getMap, getCatalog, local, node, externalLink } = campusData;
  const copy = {
    "zh-CN": {
      apply: "去申请", closure: "停办公告 ↗",
      title: "申请时间线", back: "← 返回院校地图", official: "学校招生官网 ↗", catalog: (name) => `查看${name}比较表 ↗`,
      year: (year) => `${year} 年秋季本科新生`, missing: "请从地图上的院校弹窗打开时间线。",
      loadError: "暂时读不到申请时间线。请刷新页面重试。", noDates: "当前没有已核实的日期，请到学校招生官网确认。",
      genericDate: "日期由学校确认", loading: "正在读取申请时间线…",
      fileError: "请通过 Flyn 飞临 网站或本地预览服务器打开申请时间线。",
    },
    "en-US": {
      apply: "Apply", closure: "Closure notice ↗",
      title: "Admissions Timeline", back: "← Back to the school map", official: "Official admissions site ↗", catalog: (name) => `View the ${name} comparison ↗`,
      year: (year) => `Fall ${year} first-year admission`, missing: "Open a school’s timeline from its map popup.",
      loadError: "The timeline could not load. Reload the page to try again.", noDates: "Verified dates are unavailable here. Check the school’s admissions site.",
      genericDate: "Check with the school", loading: "Loading admissions timeline…",
      fileError: "Open the timeline through Flyn 飞临 or the local preview server.",
    },
  };
  const params = new URLSearchParams(location.search);
  const back = document.querySelector("#timeline-map-link");
  const heading = document.querySelector("#campus-timeline-heading");
  const meta = document.querySelector("#campus-timeline-meta");
  const status = document.querySelector("#campus-timeline-status");
  const events = document.querySelector("#campus-timeline-events");
  const links = document.querySelector("#campus-timeline-links");
  let school;
  let program;
  let catalog;
  let outcomes;
  const profile = document.querySelector("#campus-timeline-profile");
  let state = "loading";
  const t = () => copy[document.documentElement.lang];

  function dateLabel(point) {
    if (point?.dateLabel) return local(point.dateLabel);
    if (!point?.date) return t().genericDate;
    let date = point.date;
    const options = { timeZone: "UTC", month: "long" };
    if (/^\d{2}-\d{2}$/.test(date)) {
      date = `2000-${date}`;
      options.day = "numeric";
    } else {
      options.year = "numeric";
      if (date.length > 7) options.day = "numeric";
      else date += "-01";
    }
    const formatted = new Intl.DateTimeFormat(document.documentElement.lang, options).format(new Date(`${date}T12:00:00Z`));
    return point.time ? `${formatted} · ${point.time}` : formatted;
  }

  function chronology(point) {
    const date = point?.date ?? "";
    if (/^\d{2}-\d{2}$/.test(date)) return `${Number(date.slice(0, 2)) >= 8 ? 2000 : 2001}-${date}`;
    return date.length === 7 ? `${date}-${String(point.anchorDay ?? 15).padStart(2, "0")}` : date;
  }

  function eventRow(event, sources) {
    const row = node("li", "campus-timeline-event");
    row.dataset.kind = event.kind;
    const title = node("h2", null, local(event.title));
    const date = event.end ? `${dateLabel(event.start)} – ${dateLabel(event.end)}` : dateLabel(event.start);
    row.append(title, node("p", "campus-timeline-event-date", date));
    if (event.description) row.append(node("p", null, local(event.description)));
    const links = (event.sources ?? []).map((id) => sources[id]).filter(Boolean).map((source) => externalLink(source.url, local(source.label)));
    if (links.length) {
      const references = node("div", "campus-timeline-sources");
      references.append(...links);
      row.append(references);
    }
    return row;
  }

  function render() {
    back.textContent = t().back;
    back.href = `university-map.html?${new URLSearchParams({ ...(school ? { school: school.id } : {}), lang: document.documentElement.lang })}`;
    status.hidden = false;
    if (!school) { status.textContent = t()[state]; return; }
    const name = document.documentElement.lang === "zh-CN" ? school.names.zh : school.names.en;
    const homepage = outcomes?.institutions[school.id]?.homepage;
    heading.replaceChildren(homepage ? externalLink(homepage, name) : name, ` · ${t().title}`);
    document.title = `${name} · ${t().title} | Flyn 飞临`;
    const scope = school.catalog === "overseas" ? local(program?.intake)
      : program ? t().year(catalog.year) : local(school.admissions?.scope);
    meta.textContent = [local(school.location), scope].filter(Boolean).join(" · ");
    const source = catalog?.sources[program?.applySource];
    const official = school.admissions?.url ?? source?.url ?? school.admissionsUrl;
    links.replaceChildren();
    if (official) {
      const closed = school.id === "hampshire";
      const link = externalLink(official, closed ? t().closure : t().apply);
      if (!closed) link.className = "apply-link";
      links.append(link);
    }
    if (program) {
      const { file, label } = catalogs[school.catalog];
      links.append(externalLink(`${file}.html`, t().catalog(admitSync.translate(label))));
      links.append(externalLink(`admission-cases.html?school=${school.id}&lang=${document.documentElement.lang}`, admitSync.translate("navCases")));
    }
    links.append(externalLink(`university-courses.html?school=${school.id}&lang=${document.documentElement.lang}`, admitSync.translate("navCourses")));
    const list = program?.timeline ?? school.admissions?.events ?? [];
    const dates = [...list].sort((a, b) => chronology(a.start).localeCompare(chronology(b.start)));
    const sources = program ? catalog.sources : official ? { official: { url: official, label: t().official } } : {};
    events.replaceChildren(...dates.map((event) => eventRow(event, sources)));
    events.hidden = !dates.length;
    const guidance = local(program?.timelineStatus ?? school.admissions?.note);
    if (outcomes) profile.replaceChildren(universityOutcomes.profile(outcomes, program?.id ?? school.id));
    status.textContent = guidance || (!dates.length ? t().noDates : "");
    status.hidden = !status.textContent;
  }

  window.addEventListener("admitsync:language", render);
  async function start() {
    if (location.protocol === "file:") { state = "fileError"; render(); return; }
    render();
    const outcomeRequest = universityOutcomes.load().catch((error) => console.error(error));
    try {
      const data = await getMap();
      school = data.universities.find((school) => school.id === params.get("school"));
      if (!school) state = "missing";
      if (school?.catalogId) {
        try {
          catalog = await getCatalog(school.catalog);
          program = catalog.programs.find((item) => item.id === school.catalogId);
        } catch (error) {
          console.error(error);
        }
      }
    } catch (error) {
      console.error(error);
      state = "loadError";
    }
    outcomes = await outcomeRequest;
    render();
  }

  start();
})();
