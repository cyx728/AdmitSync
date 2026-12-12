"use strict";

const universityOutcomes = (() => {
  const zh = () => document.documentElement.lang === "zh-CN";
  const message = (chinese, english) => zh() ? chinese : english;
  const local = (value) => typeof value === "string" ? value : value[document.documentElement.lang];
  const normalize = (text) => text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const sortRank = (rank) => Number(rank?.match(/\d+/)?.[0] ?? Infinity);
  let request;

  function load() {
    request ??= fetch("../data/university-outcomes.json", { cache: "no-cache" }).then((response) => {
      if (!response.ok) throw new Error(`University outcomes returned ${response.status}`);
      return response.json();
    });
    return request;
  }

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function sourceLink(data, id) {
    const source = data.sources[id];
    const link = node("a", "", local(source.label));
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function salaryLabel(group, value) {
    const amount = new Intl.NumberFormat(document.documentElement.lang, {
      style: "currency", currency: group.currency, currencyDisplay: "code", maximumFractionDigits: 0,
    }).format(value);
    return `${amount} ${group.period === "month" ? message("／月", "/ month") : message("／年", "/ year")}`;
  }

  function compareRankings(first, second) {
    const group = ([, rank, other]) => rank ? Number(Boolean(other)) : 2;
    return group(first) - group(second) || sortRank(first[1]) - sortRank(second[1]) || first[0].localeCompare(second[0]);
  }

  function subjectRanking(data, id, matches, includeOffered = false) {
    const record = data.institutions[id];
    const ranks = Object.entries(record?.subjectRanks ?? {});
    for (const entry of record?.otherRanks ?? []) ranks.push([entry.subject, entry.rank, entry]);
    if (includeOffered) {
      for (const key of record?.featuredSubjects ?? []) {
        if (!ranks.some(([subject]) => subject === key)) ranks.push([key, null]);
      }
    }
    return ranks.filter(([key]) => !matches || matches.has(key)).sort(compareRankings);
  }

  function subjectText(data, [key, rank, other]) {
    const name = local(data.subjects[key].name);
    if (!rank) return `${name} · ${message("暂无排名", "Unranked")}`;
    return other ? `${local(other.scope)} · ${other.publisher} ${rank}` : `${name} · QS ${rank}`;
  }

  function subjectList(data, ranks) {
    const list = node("ul", "outcomes-subjects");
    for (const rank of ranks) {
      const item = node("li", "", subjectText(data, rank));
      if (rank[2]) item.append(" ", sourceLink(data, rank[2].source));
      list.append(item);
    }
    return list;
  }

  function profile(data, id, matches) {
    const section = node("section", "university-outcomes");
    const record = data.institutions[id];
    const ranked = subjectRanking(data, id, matches?.size ? matches : undefined);
    const featured = subjectRanking(data, id, undefined, true)
      .filter(([key], index, ranks) => data.subjects[key].careers && ranks.findIndex(([subject]) => subject === key) === index);
    const first = node("div", "outcomes-block");
    first.append(node("h4", "", message("优势学科与专业排名", "Subject strengths and rankings")));
    if (ranked.length) {
      first.append(subjectList(data, ranked.slice(0, 5)));
      if (ranked.length > 5) {
        const more = node("details", "outcomes-more");
        more.append(node("summary", "", message(`其余 ${ranked.length - 5} 个上榜学科`, `${ranked.length - 5} more ranked subjects`)),
          subjectList(data, ranked.slice(5)));
        first.append(more);
      }
      if (ranked.some((entry) => !entry[2])) {
        const scope = node("p", "outcomes-scope", message("QS 学科排名覆盖不同学位层次，具体本科专业以学校招生目录为准。", "QS subject rankings span degree levels. See the university’s catalogue for available undergraduate majors."));
        scope.append(" ", sourceLink(data, data.subjectSource));
        first.append(scope);
      }
    } else {
      first.append(node("p", "", message("该校在本版 QS 学科榜中没有可显示的排名。", "No subject rank is available in this QS edition.")));
    }
    const offered = record?.featuredSubjects ?? [];
    if (offered.length) {
      const majors = offered.map((key) => local(data.subjects[key].name)).join(message("、", ", "));
      const note = node("p", "", message(`代表性本科专业方向包括 ${majors}。`, `Selected undergraduate fields include ${majors}.`));
      note.append(" ", sourceLink(data, record.featuredSource));
      first.append(note);
    }
    if (record?.strength) {
      const note = node("p", "", local(record.strength.text));
      note.append(" ", sourceLink(data, record.strength.source));
      first.append(note);
    }

    const careers = node("div", "outcomes-block");
    careers.append(node("h4", "", message("就业去向与前景", "Career paths and outlook")));
    if (record?.employment) {
      const result = node("p", "", local(record.employment.text));
      result.append(" ", sourceLink(data, record.employment.source));
      careers.append(result);
    }
    if (featured.length) {
      const paths = node("ul", "outcomes-careers");
      const preferred = matches?.size ? featured.filter(([key]) => matches.has(key)) : featured;
      for (const [key] of (preferred.length ? preferred : featured).slice(0, 3)) {
        const { name, careers: pathsForSubject } = data.subjects[key];
        const line = node("li");
        line.append(node("strong", "", local(name)), " · ", local(pathsForSubject));
        paths.append(line);
      }
      careers.append(node("p", "outcomes-scope", message("常见职业方向示例", "Example career paths")), paths);
    } else if (!record?.employment) {
      careers.append(node("p", "", message("暂无已核实的全校就业去向数据。", "Verified institution-wide career outcomes are unavailable.")));
    }
    const outlook = data.regionSources[record?.region];
    if (outlook) {
      const link = node("p", "outcomes-scope", message("当地职业需求与前景可查阅 ", "For local job demand and outlook, see "));
      link.append(sourceLink(data, outlook));
      careers.append(link);
    }

    const earnings = node("div", "outcomes-block");
    earnings.append(node("h4", "", message("院校毕业收入", "Institution graduate earnings")));
    if (record?.salary) {
      const { group: groupId, value } = record.salary;
      const group = data.salaryGroups[groupId];
      earnings.append(node("p", "outcomes-salary", salaryLabel(group, value)), node("p", "", local(group.metric)));
      if (record.salary.mean) {
        const meanLabel = salaryLabel(group, record.salary.mean);
        earnings.append(node("p", "", message(`平均税前月薪为 ${meanLabel}。`, `Mean gross monthly salary is ${meanLabel}.`)));
      }
      if (record.salary.note) earnings.append(node("p", "", local(record.salary.note)));
      const scope = node("p", "outcomes-scope", local(group.scope));
      scope.append(" ", sourceLink(data, record.salary.source ?? group.source));
      earnings.append(scope);
    } else {
      earnings.append(node("p", "", message("未找到可核实的全校同口径薪资。地区榜仅列有可比数据的院校。", "Comparable institution-wide earnings could not be verified. Regional tables list schools with comparable data.")));
    }
    section.append(first, careers, earnings);
    return section;
  }

  function createFilters(data, onChange, { regions, institutionIds, defaultRegion } = {}) {
    const root = node("section", "outcomes-controls");
    const form = node("div", "outcomes-filter");
    const label = node("label");
    const searchText = node("span");
    const input = node("input");
    input.type = "search";
    input.autocomplete = "off";
    input.setAttribute("list", "ranked-subjects");
    const options = node("datalist");
    options.id = "ranked-subjects";
    const feedback = node("p", "outcomes-scope");
    feedback.setAttribute("role", "status");
    label.append(searchText, input);
    form.append(label, options, feedback);

    const book = node("details", "outcomes-ranking");
    const summary = node("summary");
    const regionLabel = node("label");
    const regionText = node("span");
    const regionSelect = node("select");
    regionSelect.dataset.salaryRegion = "";
    regionLabel.append(regionText, regionSelect);
    const coverage = node("p", "outcomes-scope");
    const missing = node("p", "outcomes-scope");
    const groupLabel = node("label");
    const groupText = node("span");
    const select = node("select");
    select.dataset.salaryMeasure = "";
    const salaryScope = node("p", "outcomes-scope");
    const table = node("table", "outcomes-rank-table");
    groupLabel.append(groupText, select);
    book.append(summary, regionLabel, groupLabel, salaryScope, coverage, table, missing);
    root.append(form, book);

    const choices = Object.entries(data.subjects).map(([key, subject]) => [key,
      [...Object.values(subject.name), ...(subject.aliases ?? [])].map(normalize)]);
    const records = institutionIds
      ? institutionIds.map((id) => data.institutions[id]).filter(Boolean)
      : Object.values(data.institutions);
    const regionIds = regions ?? Object.keys(data.geographicRegions);
    const groups = Object.entries(data.salaryGroups);
    let selectedRegion = regionIds.includes(defaultRegion) ? defaultRegion : regionIds[0];
    let selected;
    let matches;

    function renderMeasures() {
      const available = groups.filter(([, group]) => group.geographicRegion === selectedRegion);
      select.replaceChildren(...available.map(([id, group]) => new Option(local(group.label), id)));
      if (available.some(([id]) => id === selected)) select.value = selected;
      groupLabel.hidden = !available.length;
      renderSalaries();
    }

    function renderSalaries() {
      const group = data.salaryGroups[select.value];
      const inRegion = records.filter((record) => record.geographicRegion === selectedRegion);
      const unavailable = inRegion.filter((record) => !record.salary);
      coverage.textContent = message(
        `该地区收录 ${inRegion.length} 所院校，其中 ${inRegion.length - unavailable.length} 所已收录可核实的收入数据。`,
        `${inRegion.length} institutions in this region; ${inRegion.length - unavailable.length} have verified earnings data.`,
      );
      missing.textContent = unavailable.length ? message(
        `暂无可核实收入数据的院校包括 ${unavailable.map((record) => local(record.name)).join("、")}。`,
        `Verified earnings are unavailable for ${unavailable.map((record) => local(record.name)).join(", ")}.`,
      ) : "";
      table.hidden = !group;
      if (!group) {
        table.replaceChildren();
        salaryScope.textContent = message("该地区暂无可按同一口径排名的院校收入数据。", "Comparable institution earnings data are unavailable for this region.");
        return;
      }
      selected = select.value;
      salaryScope.replaceChildren(local(group.scope), " ", sourceLink(data, group.source));
      const rows = inRegion.filter((record) => record.salary?.group === selected)
        .sort((a, b) => b.salary.value - a.salary.value || local(a.name).localeCompare(local(b.name)));
      const head = node("thead");
      const header = node("tr");
      for (const name of [message("名次", "Place"), message("院校", "Institution"), local(group.metric)]) {
        const col = node("th", "", name);
        col.scope = "col";
        header.append(col);
      }
      head.append(header);
      const body = node("tbody");
      let position = 1;
      rows.forEach((record, index) => {
        if (record.salary.value !== rows[index - 1]?.salary.value) position = index + 1;
        const row = node("tr");
        row.append(node("td", "", String(position)), node("td", "", local(record.salary.label ?? record.name)), node("td", "", salaryLabel(group, record.salary.value)));
        body.append(row);
      });
      table.replaceChildren(head, body);
    }

    function updateSubject() {
      const query = normalize(input.value);
      const exact = query && choices.filter(([, names]) => names.includes(query));
      matches = query ? new Set((exact.length ? exact : choices.filter(([, names]) => names.some((name) => name.includes(query))))
        .map(([key]) => key)) : undefined;
    }

    function updateStatus(count) {
      if (!matches) {
        feedback.textContent = "";
        return;
      }
      const subjects = matches.size === 1 ? "subject" : "subjects";
      const schools = count === 1 ? "institution" : "institutions";
      feedback.textContent = message(`匹配 ${matches.size} 个学科 · ${count} 所院校`, `${matches.size} ${subjects} · ${count} ${schools}`);
    }

    function renderLanguage() {
      searchText.textContent = message("专业排名", "Subject rankings");
      input.placeholder = message("例如：计算机、经济学", "e.g. Computer Science, Economics");
      options.replaceChildren(...Object.values(data.subjects).map(({ name }) => new Option(local(name))));
      summary.textContent = message("地区薪资排名", "Regional earnings rankings");
      regionText.textContent = message("收入地区", "Earnings region");
      groupText.textContent = message("统计口径", "Statistical measure");
      regionSelect.replaceChildren(...regionIds.map((id) => new Option(local(data.geographicRegions[id].name), id)));
      regionSelect.value = selectedRegion;
      renderMeasures();
    }

    function handleInput() {
      updateSubject();
      onChange();
    }

    input.addEventListener("input", (event) => {
      if (!event.isComposing) handleInput();
    });
    input.addEventListener("compositionend", handleInput);
    regionSelect.addEventListener("change", () => {
      selectedRegion = regionSelect.value;
      renderMeasures();
    });
    select.addEventListener("change", renderSalaries);

    return {
      root,
      get matches() { return matches; },
      reset() {
        input.value = "";
        updateSubject();
        selectedRegion = regionIds.includes(defaultRegion) ? defaultRegion : regionIds[0];
        renderLanguage();
      },
      setRegion(id) {
        if (!regionIds.includes(id)) return;
        selectedRegion = id;
        renderLanguage();
      },
      renderLanguage,
      updateStatus,
      ranks(id) { return matches ? subjectRanking(data, id, matches, true) : []; },
    };
  }

  return { load, profile, createFilters, subjectText, compareRankings };
})();
