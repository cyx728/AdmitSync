"use strict";

(() => {
  const { local, node, externalLink, getMap } = campusData;
  const byId = id => document.getElementById(id);
  const txt = (zh, en) => document.documentElement.lang === "zh-CN" ? zh : en;
  const status = byId("case-status");
  const reset = byId("case-reset");
  const list = byId("case-list");
  const query = byId("q");
  const groups = {
    US: ["US"], mainland: ["BJ", "SH", "SZ", "CN"], hmt: ["HK", "MO", "TW"],
    other: ["CA", "SG", "GB", "AU", "AE", "GR", "CH"], UN: ["UN"],
  };
  const origins = {
    US: ["美国", "United States"], mainland: ["中国大陆", "Mainland China"],
    hmt: ["中国港澳台", "Hong Kong, Macao & Taiwan"], other: ["其他地区", "Other regions"],
    UN: ["地区未披露", "Unspecified"], BJ: ["北京", "Beijing"], SH: ["上海", "Shanghai"],
    SZ: ["深圳", "Shenzhen"], CN: ["其它", "Other mainland"], HK: ["香港", "Hong Kong"],
    MO: ["澳门", "Macao"], TW: ["台湾", "Taiwan"], CA: ["加拿大", "Canada"],
    SG: ["新加坡", "Singapore"], GB: ["英国", "United Kingdom"], AU: ["澳大利亚", "Australia"],
    AE: ["阿联酋", "UAE"], GR: ["希腊", "Greece"], CH: ["瑞士", "Switzerland"],
  };
  const types = {
    school: ["学校发布", "School"], agency: ["机构案例", "Agency"],
    self: ["申请者自述", "Self-report"], media: ["媒体报道", "Media"],
  };
  const materials = {
    academics: ["成绩或课程", "Grades or courses"],
    honors: ["竞赛、荣誉或资助", "Competitions, honors or funding"],
    application: ["文书、推荐或面试", "Essays, references or interviews"],
    essay: ["文书全文", "Full essays"],
  };
  const destinations = { us: "navUs", hk: "navHk", uk: "navUk", overseas: "navOther" };
  const schools = new Map();
  const schoolNames = new Map();
  const counts = new Map();
  const searchable = new Map();
  const majors = new Map();
  const curricula = new Map();
  const curriculumKey = value => normalize(value).replaceAll(" ", "");
  const curriculumName = code => code === "DSE" ? "DSE (HKDSE)" : code;
  const parameters = new URLSearchParams(location.search);
  const filters = new URLSearchParams();
  const open = new Set();
  let data;
  let error = false;

  function selection(key) { return filters.get(key) || ""; }
  function set(key, value) {
    if (value) filters.set(key, value);
    else filters.delete(key);
  }
  function name(id) {
    const { zh, en } = schools.get(id).names;
    return txt(zh, en);
  }
  function region(code) {
    return code === "CN" ? txt("中国大陆 · 其它", "Other mainland China") : txt(...origins[code]);
  }
  function normalize(value) {
    return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}*+]+/gu, " ").trim();
  }
  function academicLine(profile) {
    return local(profile.academics) || [local(profile.grades), local(profile.tests)].filter(Boolean).join(" · ")
      || local(profile.coursework);
  }
  function index(profile, highSchool) {
    const values = [profile.publisher, profile.essay, ...origins[profile.origin], ...types[profile.sourceType]];
    const fields = new Set([...(profile.majorIds || []), ...profile.offers.flatMap(o => o.majorIds || [])]);
    for (const id of fields) values.push(...Object.values(majors.get(id)));
    if (highSchool) values.push(...Object.values(highSchool.name), ...Object.values(highSchool.label), ...highSchool.aliases);
    for (const field of [profile.focus, profile.summary, profile.honors, profile.application, profile.academics,
      profile.grades, profile.tests, profile.coursework, profile.research, profile.activities,
      ...(profile.references || []).map(ref => ref.label)]) {
      if (typeof field === "string") values.push(field);
      else if (field) values.push(...Object.values(field));
    }
    for (const { school, round, route, subjects } of profile.offers) {
      const item = schools.get(school);
      values.push(school, ...Object.values(item.names), ...(item.aliases || []), round,
        ...Object.values(route || {}), ...Object.values(subjects || {}));
    }
    const terms = normalize(values.join(" "));
    return terms.split(" ").concat(terms.match(/(?:sat|act|toefl|ielts) \d+/g)?.map(s => s.replace(" ", "")) || []);
  }

  function matchesOrigin(code) {
    const group = selection("region");
    return (!group || groups[group].includes(code)) && (!selection("area") || selection("area") === code);
  }
  function matchesSchool(id) {
    return !selection("dest") || schools.get(id).catalog === selection("dest");
  }
  function matchesOffer(offer, matchedSchools) {
    return matchesSchool(offer.school) &&
      (!selection("school") || selection("school") === offer.school) &&
      (!matchedSchools.size || matchedSchools.has(offer.school));
  }

  function subjectFilters(majorCounts, curriculumCounts) {
    const menu = byId("major");
    menu.previousElementSibling.textContent = txt("专业 / 方向", "Major or field");
    const option = (id, label, totals) => new Option(label + " (" + (totals.get(id) || 0) + ")", id);
    const groups = data.majorGroups.map(({ label, majors }) => {
      const group = document.createElement("optgroup");
      group.label = local(label);
      for (const [id, title] of Object.entries(majors)) group.append(option(id, local(title), majorCounts));
      return group;
    });
    menu.replaceChildren(new Option(txt("全部专业", "All majors"), ""), ...groups,
      option("unknown", txt("未披露方向", "Not disclosed"), majorCounts));
    menu.value = selection("major");
    const codes = [...curricula.values(), "unknown"];
    select("curriculum", txt("高中课程体系", "HS curriculum"), [
      ["", txt("全部体系", "All curricula")],
      ...codes.map(id => {
        const label = id === "unknown" ? txt("未披露", "Not disclosed") : curriculumName(id);
        return [id, label + " (" + (curriculumCounts.get(id) || 0) + ")"];
      }),
    ]);
  }

  function select(id, label, options) {
    const el = byId(id);
    el.previousElementSibling.textContent = label;
    el.replaceChildren(...options.map(([key, text]) => new Option(text, key)));
    el.value = selection(id);
  }
  function tabs(id, key, values, rows) {
    const bar = byId(id);
    bar.hidden = !values.length;
    bar.setAttribute("aria-label", key === "region" ? txt("申请地区", "Applicant region") : txt("细分地区", "Area"));
    const buttons = ["", ...values].map(code => {
      const count = code ? rows.filter(row => key === "region"
        ? groups[code].includes(row.origin) : row.origin === code).length : rows.length;
      const button = node("button", "", code ? txt(...origins[code]) : txt("全部", "All"));
      button.type = "button";
      button.append(node("span", "", String(count)));
      button.dataset.code = code;
      button.setAttribute("aria-pressed", String(selection(key) === code));
      button.onclick = () => {
        set(key, code);
        if (key === "region") set("area", "");
        render();
        bar.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      };
      return button;
    });
    bar.replaceChildren(...buttons);
  }

  function writeUrl() {
    const url = new URL(location.href);
    url.search = filters.toString();
    if (parameters.has("lang")) url.searchParams.set("lang", document.documentElement.lang);
    history.replaceState(null, "", url);
  }

  function shortcuts() {
    const picks = document.querySelector(".case-picks");
    picks.querySelector("summary").textContent = txt("按榜单选校 · 2027 前 20", "Browse the 2027 top 20");
    const content = picks.querySelector("div");
    content.replaceChildren();
    for (const [key, label] of [
      ["qs2027", txt("QS 世界大学 · 站内院校", "QS World · schools in our catalogs")],
      ["usNewsNational2027", txt("U.S. News 美国综合大学", "U.S. News National Universities")],
    ]) {
      const links = node("div", "case-schools");
      for (const id of data.prioritySchools[key]) {
        const link = node("a", "", name(id) + " (" + counts.get(id) + ")");
        const url = new URL(location.pathname, location.href);
        url.searchParams.set("school", id);
        url.searchParams.set("lang", document.documentElement.lang);
        link.href = url.href;
        links.append(link);
      }
      content.append(node("strong", "", label), links);
    }
  }

  function details(profile, offers, highlighted) {
    const body = node("div", "case-body");
    const notes = node("div", "case-notes");
    const highSchool = data.highSchools?.[profile.highSchool];
    const unknown = txt("未披露", "Not disclosed");
    const detailed = profile.grades || profile.tests || profile.coursework || profile.research || profile.activities;
    for (const [title, value] of [
      [txt("高中或就读项目", "High school or program"), local(highSchool?.name)],
      [txt("课程体系", "Curriculum"), profile.curriculum || local(profile.courseworkLabel) || unknown],
      [txt("成绩与课程", "Academics"), local(profile.academics) || (!detailed && unknown)],
      [txt("校内成绩与 GPA", "Grades & GPA"), local(profile.grades)],
      [txt("标化成绩", "Test scores"), local(profile.tests)],
      [txt("课程与选课", "Coursework"), local(profile.coursework)],
      [txt("入学年份依据", "Entry year basis"), profile.classYear && txt(
        "本人资料列为本科 " + profile.classYear + " 届，按四年学制推算入学年份。在读方向可能与申请专业不同。",
        "Estimated from the reported class of " + profile.classYear + " assuming a four-year degree. Current studies may differ from the intended major.")],
      [txt("经历与背景", "Background"), local(profile.summary)],
      [detailed ? txt("竞赛与荣誉", "Competitions & honors") : txt("荣誉与资助", "Honors & funding"), local(profile.honors)],
      [txt("科研与项目", "Research & projects"), local(profile.research)],
      [txt("课外活动", "Activities"), local(profile.activities)],
      [txt("文书与申请过程", "Application notes"), local(profile.application)],
    ]) {
      if (value) notes.append(node("h3", "", title), node("p", "", value));
    }
    if (detailed || profile.year === 2027) {
      const missing = [
        ["grades", "校内成绩", "grades"], ["tests", "标化成绩", "test scores"],
        ["honors", "竞赛", "competitions"], ["research", "科研", "research"],
        ["activities", "课外活动", "activities"], ["application", "文书与申请过程", "application details"],
      ].filter(([key]) => !profile[key]).map(([, zh, en]) => txt(zh, en));
      if (missing.length) notes.append(node("h3", "", txt("来源未披露", "Not reported")),
        node("p", "", missing.join(txt("、", ", "))));
    }
    const results = node("div", "case-offers");
    results.append(node("h3", "", txt("录取院校与出处", "Offers & sources")));
    results.append(node("p", "case-publisher", txt(...types[profile.sourceType]) + " · " + profile.publisher));
    const shared = offers.every(o => o.sources.length === 1 && o.sources[0] === offers[0].sources[0]);
    const citation = (url, n = "") => externalLink(url, txt("原文", "Source") + n + " ↗");
    if (profile.essay) {
      results.append(externalLink(offers[0].sources[0], txt("文书全文 · ", "Full essay · ") + profile.essay + " ↗"));
    } else if (shared) results.append(citation(offers[0].sources[0]));
    for (const offer of offers) {
      const row = node("div", "case-offer");
      if (highlighted.includes(offer)) row.classList.add("is-match");
      const url = new URL("university-timeline.html", location.href);
      url.searchParams.set("school", offer.school);
      url.searchParams.set("lang", document.documentElement.lang);
      const link = externalLink(url.href, name(offer.school));
      markEarlyOffer(link, offer);
      link.title = txt("查看院校时间线", "School timeline");
      row.append(link);
      if (offer.round || offer.route) row.append(node("span", "", offer.round || local(offer.route)));
      if (!shared) offer.sources.forEach((href, i) => row.append(citation(href, offer.sources.length > 1 ? i + 1 : "")));
      if (offer.subjects) row.append(node("small", "", local(offer.subjects)));
      results.append(row);
    }
    if (profile.references?.length) {
      results.append(node("h3", "case-references", txt("补充材料", "Further sources")));
      for (const ref of profile.references) {
        const item = node("p", "");
        item.append(externalLink(ref.url, local(ref.label) + " ↗"));
        results.append(item);
      }
    }
    body.append(notes, results);
    return body;
  }

  function markEarlyOffer(element, offer) {
    if (!offer.newEarly) return;
    const badge = node("sup", "case-new", "NEW");
    badge.title = txt("2027 秋季早申录取", "Fall 2027 early admission");
    badge.setAttribute("aria-label", badge.title);
    element.append(badge);
  }

  function profileRow(profile, matchedSchools, highlighted) {
    const row = node("details", "case-row");
    row.id = "profile-" + profile.id;
    const summary = node("summary", "case-grid");
    const priority = id => {
      if (id === selection("school") || matchedSchools.has(id)) return 0;
      if (!matchesSchool(id)) return 3;
      const { names, aliases = [] } = schools.get(id);
      const key = normalize(query.value);
      if (key && [id, ...Object.values(names), ...aliases].some(s => normalize(s).includes(key))) return 0;
      return Object.values(data.prioritySchools).some(ids => ids.includes(id)) ? 1 : 2;
    };
    const offers = profile.offers.slice().sort((a, b) =>
      Number(highlighted.includes(b)) - Number(highlighted.includes(a)) || priority(a.school) - priority(b.school));
    const place = node("span", "case-place", region(profile.origin));
    const highSchool = data.highSchools?.[profile.highSchool];
    if (highSchool) place.append(node("small", "", local(highSchool.label)));
    place.append(node("small", "", profile.year + " · " + txt(...types[profile.sourceType])));
    const subject = node("span", "case-focus", local(profile.focus));
    if (highlighted.length) {
      subject.append(node("small", "case-match", txt("录取专业 · ", "Offer · ") + local(highlighted[0].subjects)));
    } else if (majors.has(selection("major"))) {
      subject.append(node("small", "case-match", txt("案例方向，未列逐校专业", "Profile field, not a school-specific major")));
    }
    const line = profile.essay ? txt("文书全文 · ", "Essay · ") + profile.essay : academicLine(profile);
    const curriculum = profile.curriculum;
    const parts = curriculum && !line.includes(curriculum) ? [curriculum, line] : [line];
    if (highSchool && !curriculum) parts.unshift(local(profile.courseworkLabel) || txt("体系未披露", "Curriculum not disclosed"));
    subject.append(node("small", "", parts.filter(Boolean).join(" · ") || txt("成绩未披露", "Grades not disclosed")));
    const targets = node("span", "case-targets");
    const visible = highlighted.length ? highlighted : offers;
    for (const offer of visible.slice(0, 2)) {
      const target = node("span", "", name(offer.school));
      markEarlyOffer(target, offer);
      targets.append(target);
    }
    if (visible.length > 2) targets.append(node("small", "", "+" + (visible.length - 2)));
    summary.append(place, subject, targets);
    row.append(summary);
    const expand = () => {
      if (row.open) {
        open.add(profile.id);
        if (row.childElementCount === 1) row.append(details(profile, offers, highlighted));
      } else open.delete(profile.id);
    };
    if (open.has(profile.id)) { row.open = true; expand(); }
    row.ontoggle = expand;
    return row;
  }

  function showSchoolCounts(note, report, term, matchedSchools) {
    if (!matchesOffer(report, matchedSchools)) return;
    if (!term && !selection("year")) return;
    const totals = [];
    for (const [id, count] of Object.entries(report.countsByHighSchool)) {
      const school = data.highSchools[id];
      const names = [...Object.values(school.name), ...Object.values(school.label), ...school.aliases];
      if (term && !matchedSchools.size && !names.some(n => normalize(n) === term)) continue;
      const other = report.alternateCounts?.[id];
      const caveat = other ? txt("（另有报道为 " + other + " 份）", " (also reported as " + other + ")") : "";
      totals.push(local(school.label) + " " + count + txt(" 份", "") + caveat);
    }
    if (!totals.length) return;
    if (!note.querySelector(".case-totals")) {
      note.append(node("strong", "case-totals", txt("部分高中录取汇总 · 不计入个人案例", "Selected school totals · Excluded from profile counts")));
    }
    const block = node("details", "");
    const title = [report.year, region(report.origin), name(report.school), report.round].join(" · ");
    const header = node("summary", "", title);
    header.append(node("span", "", totals.join(txt("、", ", "))));
    block.append(header, node("p", "", local(report.summary)), externalLink(report.url, report.publisher + " ↗"));
    for (const ref of report.references) block.append(" · ", externalLink(ref.url, local(ref.label) + " ↗"));
    note.append(block);
  }

  function render() {
    document.querySelector(".cases h1").textContent = txt("真实录取案例", "Admission profiles");
    if (!data) {
      status.textContent = admitSync.translate(error
        ? location.protocol === "file:" ? "universityCatalogFileError" : "universityCatalogError"
        : "universityCatalogLoading");
      return;
    }
    const { profiles, regionalReports, intakes, checkedOn } = data;
    const full = [...counts.values()].filter(n => n >= 3).length;
    const years = Math.min(...intakes) + "–" + Math.max(...intakes);
    byId("case-intro").textContent = years + txt(
      " 年本科入学 · " + profiles.length + " 位申请者，" + counts.size + " 所院校。其中 " + full + " 所院校收录了至少 3 份案例。",
      " entry · " + profiles.length + " applicants across " + counts.size + " schools. " + full + " schools have at least 3 profiles.");
    const method = document.querySelector(".case-method");
    method.querySelector("summary").textContent = txt("筛选口径与来源说明", "How to read these profiles");
    method.querySelector("p").textContent = txt(
      "NEW 标记 2027 秋季提前录取。展开可查看 ED I、芝大 SSEN 或 QuestBridge 匹配等具体渠道。",
      "NEW marks early offers for fall 2027. Expand a row for the admission route, such as ED I, UChicago SSEN or QuestBridge Match. "
    ) + txt(
      "按申请时就读地归类，缺少学校信息时采用原文明确的申请所在地。年份按本科入学届别，含提前批、附条件录取及学校公布的升学去向。专业筛选优先采用逐校专业。未列逐校专业时按案例中的申请或学习方向归类，文书主题不作专业。课程体系只按明确披露的信息归类，单科选课或考试不能确定体系。两个筛选项的数字为其余条件下的申请人数。每人每校只计一次。同一人的多份录取合并展示。跨来源合并时注明判断依据，学校与机构的材料可在详情中分别查阅。成绩沿用原量表，未披露的项目不推算。本站未独立核验录取信。公开样本有选择偏差，不能据此推算录取率。",
      "Region follows the school attended, or the stated application location when necessary. Entry years include early and conditional offers and school-reported destinations. The major filter uses school-specific subjects when available, otherwise the reported field of interest or study. Essay topics do not count. Individual courses or exams do not establish a curriculum. Both menus count applicants matching the other filters. Each applicant is counted once per school. Where records from different publishers are grouped, the profile explains the match and links to the sources. Scores retain the original scales. Missing details are not estimated. Offer letters have not been independently verified. These selected reports cannot establish admission rates.");
    method.querySelector("a").textContent = txt("下载案例数据", "Download profiles") + " · JSON · " + checkedOn;
    document.querySelector(".case-controls").hidden = false;
    query.previousElementSibling.textContent = txt("搜索案例", "Search profiles");
    query.placeholder = txt("高中、课程、专业、大学或经历", "School, curriculum, major or activity");
    for (const [key, words] of Object.entries(materials)) {
      const box = byId(key);
      box.checked = !!selection(key);
      box.nextElementSibling.textContent = txt(...words);
    }
    select("year", txt("入学年份", "Entry year"), [["", txt("全部年份", "All years")], ...intakes.map(y => [y, y])]);
    select("source", txt("信息来源", "Source"), [["", txt("全部来源", "All sources")],
      ...Object.entries(types).map(([id, words]) => [id, txt(...words)])]);
    select("dest", txt("录取地区", "Destination"), [["", txt("全部地区", "All regions")],
      ...Object.entries(destinations).map(([id, key]) => [id, admitSync.translate(key)])]);
    const options = [...schools.keys()].filter(id => matchesSchool(id) && (counts.has(id) || selection("school") === id));
    select("school", txt("录取院校 · 总案例数", "School · total profiles"), [["", txt("全部院校", "All schools")],
      ...options.map(id => [id, name(id) + " (" + (counts.get(id) || 0) + ")"])]);
    const term = normalize(query.value);
    // An exam or isolated course is not evidence of a full curriculum.
    const words = term.replace(/\ba ?levels?\b/g, "alevel").replace(/\bhk ?dse\b/g, "dse").split(" ").filter(Boolean);
    const matchesWord = (p, word) => {
      if (curricula.has(word)) return p.curriculum === curricula.get(word);
      return searchable.get(p).some(token => /^[a-z]{1,3}$/.test(word) ? token === word : token.includes(word));
    };
    // An exact school name should not include students who only attended its summer programs.
    const matchedSchools = schoolNames.get(term) || new Set();
    const major = selection("major");
    const curriculum = selection("curriculum");
    const majorCounts = new Map();
    const curriculumCounts = new Map();
    const highlights = new Map();
    const increment = (counts, key) => counts.set(key, (counts.get(key) || 0) + 1);
    const rows = profiles.filter(p => {
      if (selection("year") && p.year !== Number(selection("year"))) return false;
      if (selection("source") && selection("source") !== p.sourceType &&
        !p.references?.some(ref => ref.sourceType === selection("source"))) return false;
      if (!Object.keys(materials).every(key => !selection(key) || p[key] ||
        (key === "academics" && (p.curriculum || academicLine(p))))) return false;
      if (!matchedSchools.size && !words.every(word => matchesWord(p, word))) return false;

      // A school and a major must belong to the same offer, not two offers from one applicant.
      const offers = p.offers.filter(o => matchesOffer(o, matchedSchools));
      if (!offers.length) return false;
      const fields = new Set(p.majorIds || offers.flatMap(o => o.majorIds || []));
      if (!fields.size) fields.add("unknown");
      const course = p.curriculum || "unknown";
      const byMajor = !major || fields.has(major);
      const byCourse = !curriculum || curriculum === course;
      // Count applicants once per option, excluding only that menu's own selection.
      if (matchesOrigin(p.origin)) {
        if (byCourse) for (const field of fields) increment(majorCounts, field);
        if (byMajor) increment(curriculumCounts, course);
      }
      if (!byMajor || !byCourse) return false;
      if (majors.has(major) && !p.majorIds) highlights.set(p, offers.filter(o => o.majorIds?.includes(major)));
      return true;
    });
    subjectFilters(majorCounts, curriculumCounts);
    const group = groups[selection("region")] || [];
    tabs("origins", "region", Object.keys(groups), rows);
    tabs("subregions", "area", group.length > 1 ? group : [], rows.filter(p => group.includes(p.origin)));
    const note = byId("regional-note");
    note.replaceChildren();
    for (const report of regionalReports) {
      if (major || curriculum) break;
      if (!matchesOrigin(report.origin) || (selection("year") && report.year !== Number(selection("year")))) continue;
      if (report.countsByHighSchool) {
        if (!["source", ...Object.keys(materials)].some(selection)) showSchoolCounts(note, report, term, matchedSchools);
        continue;
      }
      if (report.highSchool) {
        const school = data.highSchools[report.highSchool];
        const names = [...Object.values(school.name), ...Object.values(school.label), ...school.aliases];
        if (!term || !names.some(name => normalize(name) === term) ||
          ["school", "source", "dest", ...Object.keys(materials)].some(selection)) continue;
      } else if (selection("region") !== "hmt") continue;
      note.append(node("p", "", local(report.summary)), externalLink(report.url, report.publisher + " · " + report.year + " ↗"));
    }
    note.hidden = !note.childElementCount;
    const results = rows.filter(p => matchesOrigin(p.origin));
    status.textContent = results.length ? txt(results.length + " 位申请者 · 展开查看经历与原文", results.length + " applicants · Expand for details and sources")
      : !note.hidden ? txt("目前仅有校级或地区汇总，暂无符合条件的个人案例。", "Only aggregate reports are available for this selection.")
      : txt("没有符合条件的个人案例。请调整筛选条件。", "No individual profiles match. Try a different filter.");
    reset.hidden = !filters.size;
    reset.textContent = txt("清除筛选", "Clear filters");
    const headings = node("div", "case-grid case-head");
    for (const text of [txt("申请地区", "Applying from"), txt("方向与成绩", "Field & scores"), txt("录取院校", "Admitted to")]) {
      headings.append(node("span", "", text));
    }
    list.hidden = !results.length;
    list.replaceChildren(headings, ...results.map(p => profileRow(p, matchedSchools, highlights.get(p) || [])));
    if (location.protocol !== "file:") writeUrl();
  }

  query.oninput = () => { set("q", query.value); render(); };
  for (const key of Object.keys(materials)) {
    byId(key).onchange = event => {
      set(key, event.target.checked ? "1" : "");
      render();
    };
  }
  for (const el of document.querySelectorAll(".case-inputs select")) {
    el.onchange = () => {
      set(el.id, el.value);
      if (el.id === "dest" && selection("school") && !matchesSchool(selection("school"))) set("school", "");
      render();
    };
  }
  reset.onclick = () => {
    for (const key of [...filters.keys()]) filters.delete(key);
    query.value = "";
    render();
    query.focus();
  };
  window.addEventListener("admitsync:language", () => {
    if (data) shortcuts();
    render();
  });
  async function start() {
    try {
      const [map, response] = await Promise.all([getMap(), fetch("../data/admission-cases.json", { cache: "no-cache" })]);
      if (!response.ok) throw Error(response.status);
      const db = await response.json();
      for (const s of map.universities) {
        if (!s.catalog) continue;
        schools.set(s.id, s);
        for (const label of [s.id, ...Object.values(s.names), ...(s.aliases || [])]) {
          const key = normalize(label);
          if (!key) continue;
          if (!schoolNames.has(key)) schoolNames.set(key, new Set());
          schoolNames.get(key).add(s.id);
        }
      }
      for (const group of db.majorGroups) {
        for (const [id, label] of Object.entries(group.majors)) majors.set(id, label);
      }
      const codes = new Set(db.profiles.map(p => p.curriculum).filter(Boolean));
      for (const code of ["AP", "IB", "A-Level", "DSE", "OSSD", ...[...codes].sort()]) {
        if (codes.has(code)) curricula.set(curriculumKey(code), code);
      }
      for (const p of db.profiles) {
        searchable.set(p, index(p, db.highSchools?.[p.highSchool]));
        for (const { school } of p.offers) counts.set(school, (counts.get(school) || 0) + 1);
      }
      db.profiles.sort((a, b) => b.year - a.year);
      const valid = (key, keys) => { if (keys.includes(parameters.get(key))) set(key, parameters.get(key)); };
      valid("region", Object.keys(groups));
      valid("area", groups[selection("region")] || []);
      valid("dest", Object.keys(destinations));
      valid("school", [...schools.keys()].filter(matchesSchool));
      valid("source", Object.keys(types));
      valid("major", [...majors.keys(), "unknown"]);
      valid("curriculum", [...curricula.values(), "unknown"]);
      valid("year", db.intakes.map(String));
      for (const key of Object.keys(materials)) valid(key, ["1"]);
      query.value = parameters.get("q") || "";
      set("q", query.value);
      data = db;
      shortcuts();
    } catch (e) {
      error = true;
      console.error(e);
    }
    render();
  }
  start();
})();
