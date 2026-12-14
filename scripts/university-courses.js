"use strict";

(() => {
  const { getMap, node, externalLink } = campusData;
  const form = document.querySelector("#course-filters");
  const status = document.querySelector("#course-status");
  const results = document.querySelector("#course-results");
  const controls = form.elements;
  const kinds = {
    credit: ["可抵课程学分", "Course credit"],
    elective: ["仅选修或院系学分", "Elective or departmental credit"],
    placement: ["仅分班", "Placement only"],
    waiver: ["仅免修", "Exemption only"],
    none: ["不给学分", "No credit"],
    unknown: ["未核实", "Unverified"],
  };
  const labels = {
    region: ["大学地区", "Region"], school: ["大学", "University"], field: ["专业类型", "Field of study"],
    kind: ["AP 抵学分", "AP credit"], ap: ["AP 科目", "AP exam"], score: ["AP 成绩", "AP score"],
  };
  const local = pair => pair[document.documentElement.lang === "zh-CN" ? 0 : 1];
  const t = (zh, en) => local([zh, en]);
  const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  let data, schools;
  const expanded = new Set();

  function indexSchools(universities) {
    const directory = new Map(universities.map(u => [u.id, u]));
    return data.schools.map(school => {
      const { names, aliases = [] } = directory.get(school.id);
      const terms = [school.id, ...Object.values(names), ...aliases, ...data.regions[school.region]];
      const entries = school.entries.map(entry => {
        const exams = (entry.ap || []).map(key => data.exams[key]);
        const field = entry.field || exams[0].field;
        const kind = entry.kind || (school.noApCredit ? "none" : "unknown");
        const search = [...terms, ...data.fields[field], entry.code, ...(entry.name || []), ...(entry.note || []),
          ...exams.flatMap(exam => exam.name.map(name => "AP " + name)), ...(entry.ap || [])].filter(Boolean)
          .map(normalize);
        return { ...entry, field, kind, search, exams };
      });
      return { ...school, entries, name: [names.zh, names.en] };
    });
  }

  function options(key, choices, selected) {
    const select = controls[key];
    select.previousElementSibling.textContent = local(labels[key]);
    select.replaceChildren(new Option(t("全部", "All"), ""));
    for (const [value, name] of Object.entries(choices)) select.add(new Option(local(name), value));
    select.value = Object.hasOwn(choices, selected) ? selected : "";
  }

  function schoolOptions(selected) {
    const region = controls.region.value;
    options("school", Object.fromEntries(schools.filter(s => !region || region === s.region)
      .map(s => [s.id, s.name]).sort((a, b) => local(a[1]).localeCompare(local(b[1]), document.documentElement.lang))), selected);
  }

  function setup() {
    document.title = t("大学课程", "University Courses") + " | Flyn 飞临";
    if (!schools) {
      status.textContent = location.protocol === "file:"
        ? t("请通过本地服务器或 GitHub Pages 查看课程。", "Open via a local server or GitHub Pages.")
        : t("课程加载失败，请刷新重试。", "Unable to load courses. Please refresh to retry.");
      return;
    }
    const count = schools.length;
    const regions = Object.keys(data.regions).length;
    document.querySelector("#coverage").textContent = t(
      `精选 ${regions} 个国家和地区、${count} 所大学的本科课程与 AP 抵学分规则。按成绩查询可抵的课程和学分。`,
      `Selected undergraduate courses and AP policies at ${count} universities across ${regions} regions. Filter by score to compare credit.`);
    document.querySelector("#course-help summary").textContent = t("如何解读学分？", "How to interpret credit");
    document.querySelector("#course-help p").textContent = t(
      `核对日期 ${data.checked}。每条为一门课程或一个 AP 成绩档的规则，同一学校可能有多种方案，学分不能直接相加。列出多门 AP 时须各科都达标。分班、免修不计学分。“未核实”表示只收录了课程，不能据此判断是否可抵。请按入学年份和专业核对校方原文，另查子分、学分上限和先修要求。`,
      `Checked ${data.checked}. Each row is a course or a rule for a score band. Alternatives may overlap. Do not sum credits. Each listed exam must qualify. Placement and exemptions alone earn no credit. Unverified means only the course was checked. Check official sources for entry year, major, subscores, limits and prerequisites.`);
    const params = new URLSearchParams(location.search);
    controls.q.placeholder = t("搜索学校、课程名或代码，如 MIT、微积分、CSE 121", "Search universities, courses or codes, e.g. MIT, Calculus, CSE 121");
    controls.q.setAttribute("aria-label", controls.q.placeholder);
    controls.q.value = params.get("q") || "";
    form.querySelector("button").textContent = t("重置筛选", "Reset");
    options("region", data.regions, params.get("region"));
    schoolOptions(params.get("school"));
    options("field", data.fields, params.get("field"));
    options("kind", { eligible: ["可获学分（含选修）", "Any credit"], ...kinds }, params.get("kind"));
    options("ap", Object.fromEntries(Object.entries(data.exams).map(([id, exam]) => [id, exam.name])), params.get("ap"));
    options("score", Object.fromEntries([1, 2, 3, 4, 5].map(n => [n, [n + " 分", String(n)]])), params.get("score"));
    form.hidden = false;
    render();
  }

  function row(entry, school) {
    const item = node("li", "course-row");
    const course = node("div");
    course.append(node("strong", "", entry.code || local(entry.name || data.fields[entry.field])));
    if (entry.code && entry.name) course.append(node("span", "", local(entry.name)));
    if (entry.note) course.append(node("span", "", local(entry.note)));
    if (entry.name && local(entry.name) !== entry.name[1]) course.append(node("small", "", entry.name[1]));
    if (entry.code || entry.name) course.append(node("small", "", local(data.fields[entry.field])));
    const exam = node("div", "course-exam");
    if (entry.ap) {
      exam.append(node("span", "", entry.exams.map(e => "AP " + local(e.name)).join(" + ")));
      const range = [...new Set([entry.scores[0], entry.scores.at(-1)])].join("–");
      exam.append(node("b", "", (entry.ap.length > 1 ? t("各 ", "Each ") : "") + range + t(" 分", range === "1" ? " point" : " points")));
    } else {
      exam.textContent = t("本科课程", "Undergraduate course");
    }
    const award = node("div", "course-award");
    const granted = ["credit", "elective"].includes(entry.kind);
    award.append(node("span", granted ? "awarded" : "", local(kinds[entry.kind])));
    if (granted) {
      const unit = school.unit === "units" ? t("单位", "units") : t("学分", "credits");
      award.append(node("strong", "", entry.credits ? entry.credits + " " + unit : t("学分数见官网", "See policy for amount")));
    }
    item.append(course, exam, award);
    return item;
  }

  function group(school, matches, showAll) {
    const section = node("section", "course-group");
    const header = node("header");
    const heading = node("div");
    const title = node("h2", "", local(school.name));
    title.append(node("small", "", local(data.regions[school.region])));
    heading.append(title, node("small", "", local(school.scope)));
    const links = node("div", "course-links");
    const ap = school.entries.some(e => e.ap);
    links.append(externalLink(school.source, ap ? t("官方 AP 政策 ↗", "AP policy ↗") : t("官方课程目录 ↗", "Course catalog ↗")));
    if (school.catalog) links.append(externalLink(school.catalog, t("课程目录 ↗", "Course catalog ↗")));
    if (school.policy) links.append(externalLink(school.policy, t("学分政策 ↗", "Credit policy ↗")));
    for (const url of new Set(matches.map(e => e.source).filter(Boolean))) {
      links.append(externalLink(url, t("院系说明 ↗", "Department ↗")));
    }
    header.append(heading, links);
    const list = node("ul");
    const more = node("button", "course-more");
    const limit = 4;
    function update() {
      const open = showAll || expanded.has(school.id);
      list.replaceChildren(...(open ? matches : matches.slice(0, limit)).map(e => row(e, school)));
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? t("收起", "Show less") : t(`查看全部 ${matches.length} 条`, `Show all ${matches.length} entries`);
    }
    more.onclick = () => {
      if (expanded.has(school.id)) expanded.delete(school.id);
      else expanded.add(school.id);
      update();
      if (!expanded.has(school.id)) section.scrollIntoView({ block: "start" });
    };
    update();
    section.append(header, list);
    if (!showAll && matches.length > limit) section.append(more);
    return section;
  }

  function render() {
    const filters = Object.fromEntries(new FormData(form));
    const { region, school, field, ap, kind, score, q } = filters;
    const words = q.split(/\s+/).map(normalize).filter(Boolean);
    const groups = [];
    let total = 0;
    for (const s of schools) {
      if (region && region !== s.region || school && school !== s.id) continue;
      const entries = s.entries.filter(e =>
        (!field || field === e.field) && (!ap || e.ap?.includes(ap)) &&
        (!score || e.scores?.includes(Number(score))) &&
        (!kind || (kind === "eligible" ? ["credit", "elective"].includes(e.kind) : kind === e.kind)) &&
        words.every(word => e.search.some(term => term.includes(word))));
      if (entries.length) groups.push([s, entries]);
      total += entries.length;
    }
    const count = groups.length;
    status.textContent = count ? t(`${count} 所大学 · ${total} 条课程与规则`, `${count} ${count === 1 ? "university" : "universities"} · ${total} ${total === 1 ? "entry" : "entries"}`)
      : t("没有匹配的记录。请放宽条件或重置筛选。", "No matching entries. Broaden your search or reset the filters.");
    results.replaceChildren(...groups.map(([s, entries]) => group(s, entries, count === 1)));
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(filters)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.replaceState(null, "", url);
  }

  form.oninput = event => {
    if (event.target === controls.region) schoolOptions(controls.school.value);
    expanded.clear();
    render();
  };
  form.onreset = event => {
    event.preventDefault();
    for (const input of form.querySelectorAll("select, input")) input.value = "";
    schoolOptions("");
    expanded.clear();
    render();
  };
  form.onsubmit = event => event.preventDefault();
  Promise.all([getMap(), fetch("../data/university-courses.json", { cache: "no-cache" }).then(response => {
    if (!response.ok) throw Error(response.status);
    return response.json();
  })]).then(([map, catalog]) => {
    data = catalog;
    schools = indexSchools(map.universities);
  }).catch(error => console.error(error)).finally(() => {
    setup();
    window.addEventListener("admitsync:language", setup);
  });
})();
