"use strict";

(() => {
  const { catalogs, getMap, getCatalog, local, node, externalLink } = campusData;
  const copy = admitSyncLanguages.campusTimeline;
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
    const name = admitSync.schoolName(school.id, { "zh-CN": school.names.zh, "en-US": school.names.en });
    heading.textContent = `${name} · ${t().title}`;
    document.title = `${name} · ${t().title} | AdmitSync`;
    const scope = school.catalog === "overseas" ? local(program?.intake)
      : program ? t().year(catalog.year) : local(school.admissions?.scope);
    meta.textContent = [local(school.location), scope].filter(Boolean).join(" · ");
    const source = catalog?.sources[program?.applySource];
    const official = school.admissions?.url ?? source?.url ?? school.admissionsUrl;
    links.replaceChildren();
    if (official) links.append(externalLink(official, t().official));
    if (program) {
      const { file, label } = catalogs[school.catalog];
      links.append(externalLink(`${file}.html`, t().catalog(admitSync.translate(label))));
    }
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
