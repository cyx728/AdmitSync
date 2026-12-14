"use strict";

const undergraduate = (() => {
  const { node, externalLink } = campusData;
  const cache = new Map();
  let generation = 0;

  function load(file) {
    if (!cache.has(file)) {
      const request = fetch("../data/undergraduate/" + file, { cache: "no-cache" })
        .then(response => {
          if (!response.ok) throw Error(response.status);
          return response.json();
        }).catch(error => {
          cache.delete(file);
          throw error;
        });
      cache.set(file, request);
    }
    return cache.get(file);
  }

  async function setup({ schools, data, form, results, status, t, local, normalize, viewLinks }) {
    const version = ++generation;
    const { region, school, field, detail, program: major, q } = form.elements;
    const fields = { ...data.fields, other: ["其他与跨学科", "Other & interdisciplinary"] };
    let catalog;
    try {
      catalog = await load("index.json");
    } catch {
      status.textContent = t("专业目录加载失败，请刷新重试。", "Could not load programs. Please refresh.");
      return;
    }
    if (generation !== version) return;
    const sources = Object.values(catalog);
    const indexed = sources.filter(item => item.programs?.length).length;
    const withCourses = sources.filter(item => item.count);
    const total = withCourses.reduce((sum, item) => sum + item.count, 0).toLocaleString("en-US");
    const programs = sources.reduce((sum, item) => sum + (item.programs?.length || 0), 0).toLocaleString("en-US");
    document.querySelector("#coverage").textContent = t(
      `${schools.length} 所院校提供官网资料，${indexed} 所列出 ${programs} 个专业、方向与学科。其中 ${withCourses.length} 所可查 ${total} 条本科课程明细，另 ${schools.length - withCourses.length} 所可查课程选录。`,
      `University sources for ${schools.length} institutions. Browse ${programs} programs and subjects at ${indexed} institutions, with ${total} course records at ${withCourses.length}. Selected courses are available at ${schools.length - withCourses.length} more.`);
    document.querySelector("#course-help summary").textContent = t("课程范围与统计方式", "Coverage and counting");
    document.querySelector("#course-help p").textContent = t(
      "2026-12-14 整理，覆盖部分课程。课程选录来自原课程页，未计入分专业明细。按校方培养方案、选课清单或院系目录整理，包含可选课、跨专业课程及本科生可选的高阶课程。按校内课号去重，缺少课号时按原名合并。学科分类供检索使用。课程所属学年、必修与选修、实际开课和先修条件请核对原文。仅有官网链接的项目未计入课程数。",
      "Partial coverage, compiled on 2026-12-14. Selected courses are counted separately. Degree plans and subject listings can include electives, shared courses and advanced options. Records are counted once per institution by code or, without a code, title. Fields are search aids. Check official pages for years, availability, requirements and prerequisites. Link-only programs do not add to course counts.");
    form.classList.add("program-filters");
    for (const select of form.querySelectorAll("select")) {
      select.disabled = ![region, school, field, detail].includes(select);
      select.parentElement.hidden = select.disabled;
    }
    const params = new URLSearchParams(location.search);
    function choices(select, label, pairs, value = params.get(select.name)) {
      select.previousElementSibling.textContent = label;
      select.replaceChildren(new Option(t("全部", "All"), ""));
      for (const [id, name] of pairs) select.add(new Option(local(name), id));
      select.value = value || "";
      if (select.selectedIndex < 0) select.selectedIndex = 0;
    }
    choices(region, t("大学地区", "Region"), Object.entries(data.regions));
    choices(field, t("专业类型", "Field of study"), Object.entries(fields));
    choices(detail, t("收录范围", "Coverage"), [
      ["courses", ["分专业或学科明细", "Program or subject courses"]],
      ["samples", ["仅课程选录", "Selected courses only"]],
      ["links", ["仅官网入口", "Official links only"]],
    ]);
    function schoolChoices(value) {
      const options = schools.filter(s => !region.value || s.region === region.value)
        .map(s => [s.id, s.name]).sort((a, b) => local(a[1]).localeCompare(local(b[1]), document.documentElement.lang));
      choices(school, t("大学", "University"), options, value);
    }
    function programName(name) {
      return name.replace(/^Subject · /, t("学科目录 · ", "Subject · "))
        .replace(/ · Partial list$/, t(" · 部分课表", " · Partial list"));
    }
    function inScope([, tags, , count]) {
      return detail.value !== "samples" && (!field.value || tags.includes(field.value)) &&
        (!detail.value || Boolean(count) === (detail.value === "courses"));
    }
    function programChoices(value) {
      const programs = catalog[school.value]?.programs || [];
      const choicesByProgram = programs.filter(inScope).map(([name, , url, count]) => {
        const label = programName(name) + (count ? " · " + count : "");
        return [url, [label, label]];
      });
      major.disabled = !choicesByProgram.length;
      major.parentElement.hidden = major.disabled;
      choices(major, t("具体专业或学科", "Program or subject"), choicesByProgram, value);
    }
    schoolChoices(params.get("school"));
    programChoices(params.get("program"));
    form.querySelector("button").textContent = t("重置筛选", "Reset");
    q.value = params.get("q") || "";
    form.hidden = false;

    function programRow(s, program, records, matching) {
      const [name, , source, count, index] = program;
      const item = node("li", "program-row");
      const header = node("div", "program-title");
      const link = externalLink(source, t("校方原文 ↗", "Official page ↗"));
      if (!count) {
        header.append(node("span", "", programName(name)), link);
        item.append(header);
        return item;
      }
      const toggle = node("button", "program-toggle");
      toggle.type = "button";
      toggle.append(node("span", "", programName(name)), node("small", "", matching && matching.length !== count
        ? t(`${matching.length} / ${count} 门`, `${matching.length} of ${count} courses`)
        : t(`${count} 门`, `${count} courses`)));
      header.append(toggle, link);
      const body = node("div", "program-body");
      body.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.onclick = async () => {
        body.hidden = !body.hidden;
        toggle.setAttribute("aria-expanded", String(!body.hidden));
        if (body.hidden || body.querySelector("ol")) return;
        body.textContent = t("正在读取课程…", "Loading courses…");
        try {
          const table = records || await load(s.id + ".json?v=" + catalog[s.id].version);
          const ids = matching || table.links[index];
          const list = node("ol");
          let shown = 0;
          const more = node("button", "course-more");
          function next() {
            for (const id of ids.slice(shown, shown + 60)) {
              const [code, title] = table.courses[id];
              const row = node("li");
              row.append(node("strong", "", code || "—"), node("span", "", title));
              list.append(row);
              shown++;
            }
            more.hidden = shown === ids.length;
            more.textContent = t(`继续查看（${shown} / ${ids.length}）`, `More courses (${shown} of ${ids.length})`);
          }
          more.onclick = next;
          next();
          body.replaceChildren(list, more);
        } catch {
          body.textContent = t("明细读取失败，请重试或查看校方原文。", "Could not load details. Retry or open the official page.");
        }
      };
      item.append(header, body);
      if (matching || major.value) toggle.click();
      return item;
    }

    function group({ s, items, table, samples }) {
      const section = node("section", "course-group");
      const head = node("header");
      const title = node("h2", "", local(s.name));
      title.append(node("small", "", local(data.regions[s.region])));
      const heading = node("div");
      heading.append(title);
      if (items.length) {
        const scope = catalog[s.id].mixed ? t("专业与学科目录", "Programs and subject listings")
          : catalog[s.id].subjects ? t("按学科或院系整理", "Subject or department listings")
          : t("按专业或方向整理", "Program or track listings");
        const n = items.filter(([program]) => program[3]).length;
        heading.append(node("small", "", scope + t(` · ${items.length} 项，${n} 项有明细`, ` · ${n} of ${items.length} with courses`)));
      }
      const links = node("div", "course-links");
      const source = catalog[s.id]?.source;
      if (source) links.append(externalLink(source, t("校方专业资料 ↗", "University guide ↗")));
      const original = node("a", "", t("课程与 AP →", "Courses & AP →"));
      original.href = "?school=" + s.id;
      links.append(original);
      head.append(heading, links);
      section.append(head);
      if (samples.length) {
        const list = node("ul");
        const courses = samples.map(entry => [entry.code || "", entry.name[1]]);
        const name = t("课程选录 · 未核对专业归属", "Selected courses · Program affiliation unverified");
        const program = [name, [], s.courseSource || s.catalog || s.source, courses.length, 0];
        const records = { courses, links: [courses.map((_, i) => i)] };
        list.append(programRow(s, program, records, school.value || q.value ? records.links[0] : null));
        section.append(list);
      }
      if (!items.length && !samples.length) {
        const info = node("p", "program-empty", t("尚未整理分专业课表。", "Program details are not yet indexed. "));
        if (!source) info.append(externalLink(s.catalog || s.courseSource || s.source, t("查看已有校方资料 ↗", "Available university source ↗")));
        section.append(info);
        return section;
      }
      if (!items.length) return section;
      const list = node("ul");
      const more = node("button", "course-more");
      let shown = 0;
      function next() {
        const batch = items.slice(shown, shown + (school.value ? 30 : 4));
        for (const [program, matching] of batch) list.append(programRow(s, program, table, matching));
        shown += batch.length;
        more.hidden = shown === items.length;
        more.textContent = t(`更多专业与学科（${shown} / ${items.length}）`, `More programs (${shown} of ${items.length})`);
      }
      more.onclick = next;
      next();
      section.append(list, more);
      return section;
    }

    let revision = 0;
    async function render() {
      const ticket = ++revision;
      const url = new URL(location.pathname, location.href);
      url.searchParams.set("view", "programs");
      for (const [key, value] of new FormData(form)) if (value) url.searchParams.set(key, value);
      history.replaceState(null, "", url);
      viewLinks();
      q.placeholder = school.value ? t("搜索专业、课程原名或课号", "Search programs, course titles or codes")
        : t("搜索大学或专业，选择大学后可搜课号", "Search universities or programs. Select a university for course search.");
      q.setAttribute("aria-label", q.placeholder);
      const words = q.value.split(/\s+/).map(normalize).filter(Boolean);
      const groups = [];
      let detailCount = 0, totalCount = 0, sampleCount = 0, failed = false;
      let table;
      const selected = catalog[school.value];
      if (words.length && selected?.count && (!detail.value || detail.value === "courses")) {
        status.textContent = t("正在查找课程…", "Searching courses…");
        try {
          table = await load(school.value + ".json?v=" + selected.version);
        } catch {
          failed = true;
        }
        if (version !== generation || ticket !== revision) return;
      }
      for (const s of schools) {
        if (region.value && region.value !== s.region || school.value && school.value !== s.id) continue;
        const listings = catalog[s.id]?.programs || [];
        const terms = [s.id, ...s.name, ...(s.aliases || [])].map(normalize);
        const query = words.filter(w => !terms.some(term => term.includes(w)));
        const items = [];
        for (const program of listings) {
          const [name, tags, source, count, index] = program;
          if (!inScope(program) || major.value && major.value !== source) continue;
          let matching;
          if (query.length) {
            const title = normalize(name);
            const rest = query.filter(word => !title.includes(word) &&
              !tags.some(tag => normalize(fields[tag][0]).includes(word)));
            if (rest.length) {
              if (!count || !table) continue;
              matching = table.links[index].filter(id => {
                const course = normalize(table.courses[id].join(" "));
                return rest.every(word => course.includes(word));
              });
              if (!matching.length) continue;
            }
          }
          items.push([program, matching]);
          if (count) detailCount++;
        }
        const showSamples = !catalog[s.id].count && !major.value && (!detail.value || detail.value === "samples");
        const samples = showSamples ? s.entries.filter(entry => !entry.ap && entry.name &&
          (!field.value || field.value === entry.field) &&
          (!query.length || school.value && query.every(word => entry.search.some(term => term.includes(word))))) : [];
        sampleCount += samples.length;
        const guide = !listings.length && !field.value && !query.length && detail.value === "links";
        if (items.length || samples.length || guide) groups.push({ s, items, table, samples });
        totalCount += items.length;
      }
      groups.sort((a, b) => Number(Boolean(b.items[0]?.[0][3])) - Number(Boolean(a.items[0]?.[0][3])) ||
        Number(!a.items.length) - Number(!b.items.length));
      const sampleLabel = sampleCount ? t(` · ${sampleCount} 门课程选录`, ` · ${sampleCount} selected courses`) : "";
      status.textContent = failed ? t("课表读取失败，当前仅搜索专业名称。", "Course search unavailable. Showing program matches.")
        : groups.length && !totalCount ? t(`${groups.length} 所院校`, `${groups.length} ${groups.length === 1 ? "institution" : "institutions"}`) + sampleLabel
        : groups.length ? t(`${groups.length} 所院校 · ${totalCount} 个专业与学科 · ${detailCount} 个有课程明细`,
          `${groups.length} ${groups.length === 1 ? "institution" : "institutions"} · ${totalCount} programs and subjects · ${detailCount} with courses`) + sampleLabel
          : t("未找到匹配的目录记录，可放宽筛选条件。", "No matching programs. Try broader filters.");
      results.replaceChildren();
      const more = node("button", "more-schools");
      let shown = 0;
      function next() {
        more.remove();
        const batch = groups.slice(shown, shown + 12);
        for (const item of batch) results.append(group(item));
        shown += batch.length;
        if (shown < groups.length) {
          more.textContent = t(`查看更多院校（${shown} / ${groups.length}）`, `More institutions (${shown} of ${groups.length})`);
          results.append(more);
        }
      }
      more.onclick = next;
      next();
    }
    form.oninput = event => {
      if (event.target === region) schoolChoices(school.value);
      if ([school, region, field, detail].includes(event.target)) programChoices(major.value);
      render();
    };
    form.onreset = event => {
      event.preventDefault();
      region.value = field.value = detail.value = q.value = "";
      schoolChoices("");
      programChoices("");
      render();
    };
    render();
  }

  return { setup };
})();
