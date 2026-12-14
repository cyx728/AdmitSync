"use strict";

(() => {
  const catalogName = document.body.dataset.catalog ?? "summer";
  const catalogEntries = {
    undergraduate: { file: "us-undergraduate", label: "undergraduate" },
    "hk-undergraduate": { file: "hk-undergraduate", label: "hkUndergraduate" },
    "uk-undergraduate": { file: "uk-undergraduate", label: "ukUndergraduate" },
    "overseas-undergraduate": { file: "overseas-undergraduate", label: "overseasUndergraduate" },
    summer: { file: "us-summer", supplement: "us-summer-supplement", label: "summer" },
  };
  const summer = catalogName === "summer";
  const compareFlags = catalogName === "flags";
  let flagGroup = "total";
  const catalogNames = compareFlags ? Object.keys(catalogEntries) : [catalogName];
  const flagCatalogNames = catalogName === "overseas-undergraduate" ? [...catalogNames, "uk-undergraduate"] : catalogNames;
  const flagKey = (name) => `admitsync:${name}-flags`;
  const filterSettingsKey = `admitsync:${catalogName}-filters`;
  const flagLabels = {
    flagged: { "zh-CN": "已标记", "en-US": "Flagged" },
    unflagged: { "zh-CN": "未标记", "en-US": "Unflagged" },
  };
  const formatColors = {
    科研型: "#dbf0e6",
    学术深化型: "#dfeafb",
    大学学分型: "#fae8d5",
    领导力型: "#f6dee8",
    学科强化型: "#e9e0f8",
    创作工坊型: "#f8eec0",
    独立研究: "#d8f0f1",
    团队研究: "#e9f2c9",
  };
  const subjectFamilies = {
    自然科学: [212, 68],
    生命科学: [139, 54],
    数学: [262, 62],
    信息科学: [187, 59],
    社会科学: [24, 74],
    人文: [331, 61],
    艺术: [298, 55],
    工程: [48, 70],
    多学科: [226, 30],
    跨学科: [167, 56],
    商科: [7, 67],
  };
  // Use the catalog IDs, since names and ID prefixes alone do not identify the field.
  const rankSubjectGroups = {
    "F-ART": ["ARC01", "ARC02", "ART01", "CLA01", "ENG07", "HIS01", "HIS02", "LIN01", "MOD01", "MUS01", "PER01", "PHI01", "THE01"],
    "F-ENG": ["COM02", "DAT01", "ENG01", "ENG02", "ENG03", "ENG05", "ENG06", "PET01"],
    "F-LIF": ["AGR01", "ANA01", "BIO01", "DEN01", "MED01", "NUR01", "PHA01", "PSY01", "VET01"],
    "F-NAT": ["CHE01", "EAR01", "ENV01", "GEO01", "GEO02", "GEO03", "MET01", "MAT01", "PHY01"],
    "F-SOC": ["ACC01", "ANT01", "BUS01", "COM01", "DEV01", "ECO01", "EDU01", "HOS01", "LAW01", "LIB01", "MAR01", "POL01", "SOC01", "SOC03", "SPO01", "STA01"],
  };
  const difficultyColors = {
    中低: "#155438",
    中: "#465a21",
    中高: "#754d16",
    高: "#8f3825",
    极高: "#851e2a",
  };
  const difficultyOrder = ["中低", "中", "中高", "高", "极高"];
  const roundColors = {
    EA: "#dfeafb", "EA I": "#dfeafb", "EA II": "#dfeafb", "EA 1": "#dfeafb", "EA 2": "#dfeafb",
    REA: "#e9e0f8", SCEA: "#e9e0f8",
    ED: "#f6dee8", "ED I": "#f6dee8", "ED II": "#f6dee8",
    RD: "#dbf0e6", RA: "#dbf0e6", UC: "#d8f0f1", 滚动: "#fae8d5", 优先: "#f8eec0",
    首轮: "#dfeafb", 提前: "#dfeafb", 提前录取: "#dfeafb", 常规: "#dbf0e6", 延长: "#fae8d5", 延后: "#fae8d5", 最终: "#fae8d5",
    "10月截止": "#dfeafb", "10月部分": "#dfeafb", "1月常规": "#dbf0e6",
  };
  const day = 86_400_000;
  const hour = 3_600_000;
  const unknownStartSpan = 42 * day;
  const calendarFormatters = new Map();
  const clockFormatters = new Map();
  const siteHeader = document.querySelector(".site-header");
  const notes = document.querySelector("[data-timeline-notes]");
  const comparison = document.querySelector("[data-comparison]");
  const status = document.querySelector("[data-catalog-status]");
  const compactLayout = window.matchMedia("(max-width: 950px)");
  const axis = comparison.querySelector("[data-month-axis]");
  const monthColumns = comparison.querySelector("[data-month-columns]");
  const timelineHeading = comparison.querySelector("[data-timeline-heading]");
  const tableBody = comparison.querySelector("[data-programs]");
  const todayLegend = comparison.querySelector("[data-today-legend]");
  const compactFilters = comparison.querySelector("[data-compact-filters]");
  const resetFilters = comparison.querySelector("[data-reset-filters]");
  const searchInput = comparison.querySelector("[data-program-search]");
  const searchStatus = comparison.querySelector("[data-search-status]");
  const applicantKey = "admitsync:applicant-status";
  const applicantOptions = {
    all: "applicantAll",
    us: summer ? "summerDomestic" : "applicantUS",
    international: "applicantInternational",
    ...(summer ? { check: "summerUnverified" } : {}),
  };
  const applicantLabels = {
    both: { "zh-CN": "均可申请", "en-US": "Both" },
    us: { "zh-CN": "限美国身份", "en-US": "U.S. only" },
    international: { "zh-CN": "限国际申请", "en-US": "International only" },
    check: { "zh-CN": "待核对", "en-US": "Verify" },
  };
  const filterDialog = document.getElementById("column-filter-dialog");
  const filterForm = filterDialog.querySelector("form");
  const filterOptions = filterForm.querySelector("[data-filter-options]");
  const filterOrder = filterForm.elements.namedItem("order");
  const filterLegend = filterForm.querySelector(".filter-labels legend");
  const filterSelectionActions = filterForm.querySelector(".filter-labels .filter-actions");
  const filterApply = filterForm.querySelector(".filter-apply");
  const popover = document.getElementById("source-popover");
  const popoverTitle = document.getElementById("source-title");
  const popoverTags = popover.querySelector(".source-tags");
  const popoverCountdown = popover.querySelector(".source-countdown");
  const countdownDirection = popoverCountdown.querySelector(".source-countdown-direction");
  const countdownValue = popoverCountdown.querySelector(".source-countdown-value");
  const countdownReference = popoverCountdown.querySelector(".source-countdown-reference");
  const countdownLocalTime = popoverCountdown.querySelector(".source-countdown-local");
  const countdownPin = popoverCountdown.querySelector(".countdown-pin");
  const countdownPinFeedback = popoverCountdown.querySelector(".countdown-pin-feedback");
  const popoverDescription = popover.querySelector(".source-description");
  const popoverProvenance = popover.querySelector(".source-provenance");
  const expandedPrograms = new Set();
  const flags = new Map(flagCatalogNames.map((name) => [name, readFlags(name)]));
  const loadedCatalogs = new Map();
  const filters = new Map();
  const searchablePrograms = new Map();

  let catalog;
  let domain;
  let markerGap = 0;
  let months;
  let openSource;
  let hideTimer;
  let filterField;
  let applicantStatus = "all";
  let sorting;
  let rankMode = "overall";
  let subjectColors;
  let usRoundPlans;
  let simulation;
  let outcomes;
  let outcomesFilters;
  let geographicRegion = "";
  const geographicControls = comparison.querySelector("[data-geographic-regions]");

  const language = () => document.documentElement.lang;
  const local = (value, locale = language()) => typeof value === "string" ? value : value[locale];
  const message = (zh, en) => language() === "zh-CN" ? zh : en;

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  const filterControls = Array.from(comparison.querySelectorAll("[data-filter-column]"), (header) => {
    const field = header.dataset.filterColumn;
    const button = element("button", "column-filter");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", filterDialog.id);
    button.append(header.firstElementChild);
    button.addEventListener("click", () => openColumnFilter(field));
    header.append(button);
    return { field, header, button, label: button.firstElementChild.dataset.i18n };
  });
  const fieldNames = filterControls.map(({ field }) => field).filter((field) => !["program", "flag", "rank"].includes(field));
  const fieldLabels = new Map(filterControls.map(({ field, label }) => [field, label]));
  const hasApplicantFilter = fieldNames.includes("applicants");
  const canSortField = (field) => !["flag", "applicants", "rank"].includes(field);

  function restoreApplicantStatus() {
    if (!hasApplicantFilter) return;
    const saved = admitSync.readPreference(applicantKey);
    applicantStatus = Object.hasOwn(applicantOptions, saved) ? saved : "all";
  }

  function saveApplicantStatus(value) {
    applicantStatus = value;
    // Reviewing unconfirmed programs is not a change to the shared applicant identity.
    if (value !== "check") admitSync.writePreference(applicantKey, value);
  }

  function applicantGroup(program) {
    return program.eligibility?.group ?? (summer ? "check" : "both");
  }

  function applicantField(program) {
    const eligibility = program.eligibility;
    const group = applicantGroup(program);
    const summary = eligibility?.label ?? applicantLabels[group];
    const descriptions = {
      both: {
        "zh-CN": "美国公民、永久居民和国际申请者均可申请。签证、就读地和其他要求以主办方为准。",
        "en-US": "U.S. citizens, permanent residents, and international applicants can apply. Check the organizer’s visa, school location, and other requirements.",
      },
      us: {
        "zh-CN": "主办方要求具有美国公民或永久居民身份。其他要求见官方申请说明。",
        "en-US": "The organizer requires U.S. citizenship or permanent residency. See the official application information for other requirements.",
      },
      international: {
        "zh-CN": "此条目对应国际申请通道。以主办方公布的身份要求为准。",
        "en-US": "This entry covers the international application route. Check the organizer’s eligibility rules.",
      },
      check: {
        "zh-CN": "国际申请资格尚待核对，请向主办方确认。此项目仅在「全部」中显示。",
        "en-US": "International eligibility still needs verification with the organizer. This program is shown under All.",
      },
    };
    return {
      summary,
      tags: [summary],
      description: eligibility?.description ?? descriptions[group],
      provenance: eligibility && group !== "check" ? "official" : "inferred",
      sources: eligibility?.sources ?? [program.intro.applicationSource],
    };
  }

  function matchesApplicantGroup(group) {
    if (applicantStatus === "check") return group === "check";
    return group === "both" || appliesToApplicant(group);
  }

  function appliesToApplicant(audience) {
    return applicantStatus === "all" || !audience || audience === applicantStatus;
  }

  function applicantTimeline(program) {
    if (applicantStatus === "all" || applicantStatus === "check") return program.timeline;
    return program.timeline.filter((event) => appliesToApplicant(event.audience)).map((event) => {
      if (!event.end) return event;
      const candidates = (event.milestones ?? []).filter((point) => appliesToApplicant(point.audience));
      const end = appliesToApplicant(event.end.audience) ? event.end : candidates.find((point) => point.alternateEnd);
      return { ...event, end, milestones: candidates.filter((point) => point !== end) };
    });
  }

  function summaryLabels(summary) {
    if (typeof summary === "string") return summary.split(" / ");

    const chinese = summary["zh-CN"].split(" / ");
    const english = summary["en-US"].split(" / ");
    return chinese.length === english.length
      ? chinese.map((label, index) => ({ "zh-CN": label, "en-US": english[index] }))
      : [summary];
  }

  function filterLabels(program, field) {
    if (field === "program") return [program.name];
    if (field === "flag") return [flags.get(flagCatalog(program)).has(program.id) ? flagLabels.flagged : flagLabels.unflagged];
    const { summary, tags } = program.fields[field];
    return [...summaryLabels(summary), ...tags];
  }

  function chineseLabel(label) {
    return typeof label === "string" ? label : label["zh-CN"];
  }

  function subjectPalette(programs) {
    const topicsByFamily = new Map();
    for (const program of programs) {
      for (const tag of program.fields.subject.tags) {
        const [family, topic] = chineseLabel(tag).split(": ");
        if (!topicsByFamily.has(family)) topicsByFamily.set(family, new Set());
        if (topic) topicsByFamily.get(family).add(topic);
      }
    }

    const colors = new Map();
    for (const [family, topics] of topicsByFamily) {
      const [hue, saturation] = subjectFamilies[family] ?? [216, 36];
      colors.set(family, `hsl(${hue} ${saturation}% 93%)`);
      const shades = [...topics].sort();
      shades.forEach((topic, index) => {
        const lightness = 89 - 13 * index / Math.max(1, shades.length - 1);
        colors.set(`${family}: ${topic}`, `hsl(${hue} ${saturation}% ${lightness}%)`);
      });
    }
    return colors;
  }

  function fieldPill(className, field, label, text = local(label), details = []) {
    const pill = element("span", className, text);
    const name = chineseLabel(label);
    let background;
    if (field === "format") background = formatColors[name];
    if (field === "difficulty") background = difficultyColors[name];
    if (field === "rounds") background = roundColors[name];
    if (field === "subject") {
      const related = details.map(chineseLabel).find((tag) => tag.endsWith(`: ${name}`) || tag.replace(": ", " ") === name);
      background = subjectColors.get(name) ?? subjectColors.get(related);
    }
    if (background) {
      pill.style.setProperty("--pill-background", background);
      if (field === "difficulty") pill.style.setProperty("--pill-text", "#fff");
    }
    return pill;
  }

  function filterLabelKey(label) {
    const translations = typeof label === "string" ? [label, label] : [label["zh-CN"], label["en-US"]];
    return JSON.stringify(translations);
  }

  function filterEntries(field) {
    const labels = field === "flag" ? Object.values(flagLabels) : catalog.programs.flatMap((program) => filterLabels(program, field));
    return new Map(labels.map((label) => [filterLabelKey(label), local(label)]));
  }

  function saveFilterSettings() {
    const selections = Object.fromEntries([...filters].map(([field, selected]) => [field, [...selected]]));
    const ranking = rankMode === "overall" ? undefined : { mode: rankMode, subjects: [...(outcomesFilters?.matches ?? [])] };
    admitSync.writePreference(filterSettingsKey, JSON.stringify({ selections, sorting, geographicRegion, ranking }));
  }

  function restoreFilterSettings() {
    let saved;
    try {
      saved = JSON.parse(admitSync.readPreference(filterSettingsKey));
    } catch {
      return;
    }
    if (!saved) return;
    if (saved.ranking?.mode === "qs") rankMode = "qs";
    if (saved.ranking?.mode === "subject" && outcomesFilters && Array.isArray(saved.ranking.subjects)) {
      const selected = saved.ranking.subjects.filter(id => Object.hasOwn(outcomes.subjects, id));
      if (selected.length) {
        rankMode = "subject";
        outcomesFilters.setSubjects(selected);
      }
    }
    if (catalog.geographicRegions?.[saved.geographicRegion]) geographicRegion = saved.geographicRegion;

    for (const { field } of filterControls) {
      if (field === "applicants" || field === "rank") continue;
      const stored = saved.selections?.[field];
      if (!Array.isArray(stored)) continue;
      const entries = filterEntries(field);
      const selected = new Set(stored.filter((key) => entries.has(key)));
      // An empty selection is intentional only when the saved list was empty.
      if (selected.size < entries.size && (selected.size || !stored.length)) filters.set(field, selected);
    }

    const order = saved.sorting;
    if (order && canSortField(order.field) && filterControls.some(({ field }) => field === order.field) &&
        ["ascending", "descending"].includes(order.order)) {
      sorting = order;
    }
  }

  function filterTree(entries, field) {
    const root = new Map();
    for (const [key, text] of entries) {
      let siblings = root;
      const path = Array.isArray(text) ? text : field === "subject" ? text.split(/:\s+|\s+\/\s+/) : [text];
      for (const [index, part] of path.entries()) {
        if (!siblings.has(part)) siblings.set(part, { children: new Map(), keys: [] });
        const node = siblings.get(part);
        if (index === path.length - 1) node.keys.push(key);
        siblings = node.children;
      }
    }
    return root;
  }

  function filterCheckbox(key, selected) {
    const checkbox = element("input");
    checkbox.type = "checkbox";
    if (key === undefined) checkbox.dataset.filterGroup = "";
    else {
      checkbox.name = "label";
      checkbox.value = key;
      checkbox.checked = !selected || selected.has(key);
    }
    return checkbox;
  }

  function filterOption(text, key, selected) {
    const option = element("label", "filter-option");
    option.append(filterCheckbox(key, selected), element("span", "", text));
    return option;
  }

  function filterTreeOptions(tree, selected) {
    return [...tree].flatMap(([text, node]) => {
      if (!node.children.size) return node.keys.map((key) => filterOption(text, key, selected));

      const branch = element("div", "filter-branch");
      const heading = element("div", "filter-branch-heading");
      const disclosure = element("button", "filter-disclosure");
      const children = element("div", "filter-children");
      disclosure.type = "button";
      disclosure.setAttribute("aria-label", message(`展开或折叠 ${text}`, `Toggle subcategories for ${text}`));
      children.setAttribute("role", "group");
      children.setAttribute("aria-label", text);
      children.append(...filterTreeOptions(node.children, selected));
      children.hidden = filterField === "rank" && !children.querySelector("input:checked");
      disclosure.setAttribute("aria-expanded", String(!children.hidden));
      disclosure.addEventListener("click", () => {
        children.hidden = !children.hidden;
        disclosure.setAttribute("aria-expanded", String(!children.hidden));
      });
      heading.append(disclosure, filterOption(text));
      for (const key of node.keys) {
        const summary = filterCheckbox(key, selected);
        summary.hidden = true;
        heading.append(summary);
      }
      branch.append(heading, children);
      return [branch];
    });
  }

  function syncFilterGroups() {
    const branches = [...filterOptions.querySelectorAll(".filter-branch")].reverse();
    for (const branch of branches) {
      const [heading, children] = branch.children;
      const input = heading.querySelector("[data-filter-group]");
      const leaves = children.querySelectorAll('input[name="label"]');
      const count = [...leaves].filter((leaf) => leaf.checked).length;
      input.checked = count === leaves.length;
      input.indeterminate = count > 0 && count < leaves.length;
      // Match a branch's own summary when all its subcategories are selected.
      for (const summary of heading.querySelectorAll('input[name="label"]')) summary.checked = input.checked;
    }
    if (filterField === "rank") syncRankOptions();
  }

  function showSortOptions(field) {
    filterOrder.closest("label").hidden = !canSortField(field);
    if (!canSortField(field)) return;

    const choices = [["default", "sortDefault"]];
    if (sorting && sorting.field !== field) choices.unshift(["keep", "sortKeep"]);

    let labels = ["sortAscending", "sortDescending"];
    if (field === "subject") labels = ["sortSubjectAscending", "sortSubjectDescending"];
    if (field === "difficulty") labels = ["sortDifficultyAscending", "sortDifficultyDescending"];
    choices.push(["ascending", labels[0]], ["descending", labels[1]]);

    filterOrder.replaceChildren(...choices.map(([value, key]) => new Option(admitSync.translate(key), value)));
    filterOrder.value = sorting?.field === field ? sorting.order : sorting ? "keep" : "default";
  }

  function difficultyRank(label, direction = 1) {
    const index = difficultyOrder.indexOf(label);
    return index < 0 ? difficultyOrder.length : direction * index;
  }

  function syncRankOptions() {
    const show = filterForm.elements.namedItem("rank-mode").value === "subject";
    filterSelectionActions.hidden = filterOptions.hidden = !show;
    filterApply.disabled = show && !filterOptions.querySelector("input:checked");
  }

  function rankedSubjectTree(selected) {
    const subjects = outcomes?.subjects ?? {};
    const groups = new Map();
    for (const [field, keys] of Object.entries(rankSubjectGroups)) {
      groups.set(field, field);
      for (const key of keys) groups.set(key, field);
    }
    const collator = new Intl.Collator(language());
    const entries = Object.entries(subjects).map(([key, subject]) => {
      const field = groups.get(key);
      const group = subjects[field] ? local(subjects[field].name) : message("其他学科", "Other subjects");
      // Broad-field rankings are searchable in their own right, separate from selecting every child.
      const label = key === field ? message("大类排名", "Broad field ranking") : local(subject.name);
      return [key, [group, label]];
    });
    entries.sort(([keyA, [, a]], [keyB, [, b]]) =>
      Number(selected.has(keyB)) - Number(selected.has(keyA)) ||
      Number(keyB === groups.get(keyB)) - Number(keyA === groups.get(keyA)) ||
      collator.compare(a, b));
    return filterTree(entries, "rank");
  }

  function renderRankOptions() {
    const modeLabel = element("label", "rank-filter-field");
    const mode = element("select");
    mode.name = "rank-mode";
    mode.append(
      new Option(message("总排名（默认顺序）", "Overall rankings (default order)"), "overall"),
      new Option(message("总排名（按 QS 名次）", "Overall rankings (by QS rank)"), "qs"),
    );
    if (outcomesFilters) mode.append(new Option(message("专业排名", "Subject rankings"), "subject"));
    mode.value = rankMode;
    modeLabel.append(element("span", "", message("排名方式", "Ranking mode")), mode);
    filterSelectionActions.before(modeLabel);
    const selected = outcomesFilters?.matches ?? new Set();
    filterOptions.replaceChildren(...filterTreeOptions(rankedSubjectTree(selected), selected));
    mode.addEventListener("change", syncRankOptions);
    syncFilterGroups();
  }

  function openColumnFilter(field) {
    filterField = field;
    filterDialog.classList.toggle("subject-filter", field === "subject");
    hidePopover();
    const byApplicant = field === "applicants";
    const byRank = field === "rank";
    filterDialog.classList.toggle("rank-filter", byRank);
    filterForm.querySelector(".rank-filter-field")?.remove();
    filterOptions.hidden = filterApply.disabled = false;
    filterLegend.hidden = byRank;
    const legend = byApplicant ? "applicantIdentity" : byRank ? "collegeRank" : "filterLabels";
    filterLegend.dataset.i18n = legend;
    filterLegend.textContent = admitSync.translate(legend);
    filterSelectionActions.hidden = byApplicant || byRank;
    if (byApplicant) {
      const options = Object.entries(applicantOptions).map(([value, key]) => {
        const label = element("label", "filter-option");
        const input = element("input");
        input.type = "radio";
        input.name = "applicant";
        input.value = value;
        input.checked = applicantStatus === value;
        label.append(input, element("span", "", admitSync.translate(key)));
        return label;
      });
      filterOptions.replaceChildren(...options);
    } else if (byRank) {
      renderRankOptions();
    } else {
      renderLabelOptions(field);
    }
    filterOptions.scrollTop = 0;
    filterDialog.querySelector("h2").textContent = field === "flag" ? "Flag" : admitSync.translate(fieldLabels.get(field));
    showSortOptions(field);
    filterDialog.showModal();
  }

  function renderLabelOptions(field) {
    const selected = filters.get(field);
    const entries = [...filterEntries(field)];
    const collator = new Intl.Collator(language(), { numeric: true, sensitivity: "base" });
    if (field === "difficulty") {
      entries.sort(([first], [second]) => difficultyRank(JSON.parse(first)[0]) - difficultyRank(JSON.parse(second)[0]));
    } else if (field !== "flag") {
      entries.sort((first, second) => collator.compare(first[1], second[1]));
    }

    filterOptions.replaceChildren(...filterTreeOptions(filterTree(entries, field), selected));
    syncFilterGroups();
  }

  function applyColumnFilter(event) {
    event.preventDefault();
    const form = new FormData(filterForm);
    if (filterField === "applicants") {
      saveApplicantStatus(form.get("applicant") ?? "all");
    } else if (filterField === "rank") {
      const mode = form.get("rank-mode");
      const subjects = mode === "subject" ? form.getAll("label") : [];
      if (mode === "subject" && !subjects.length) return;
      rankMode = mode;
      outcomesFilters?.setSubjects(subjects);
      sorting = undefined;
      saveFilterSettings();
    } else {
      const selected = new Set(form.getAll("label"));
      if (selected.size === filterOptions.querySelectorAll('input[name="label"]').length) filters.delete(filterField);
      else filters.set(filterField, selected);
      if (canSortField(filterField)) {
        const order = filterOrder.value;
        if (order === "default") sorting = undefined;
        if (order === "ascending" || order === "descending") sorting = { field: filterField, order };
      }
      saveFilterSettings();
    }
    filterDialog.close();
    renderProgramRows();
    if (summer) admitSync.track("summer-filter-apply", {
      field: filterField,
      filtered: filterIsActive(filterField),
      order: sorting?.field === filterField ? sorting.order : "default",
    });
  }

  function primarySubject(program) {
    const { summary, tags } = program.fields.subject;
    const label = summaryLabels(summary)[0];
    const name = chineseLabel(label);
    const related = tags.find((tag) => chineseLabel(tag).endsWith(`: ${name}`));
    if (name === "跨学科 STEM") return message("跨学科", "Interdisciplinary");
    return local(related ?? label).split(": ")[0];
  }

  function searchWords(value) {
    return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];
  }

  function programSearchText(program) {
    const labels = [
      program.id, program.name, program.fullName, ...(program.searchTerms ?? []),
      ...(program.tracks ?? []).map((track) => track.name),
      ...Object.values(program.fields).flatMap(({ summary, tags }) => [...summaryLabels(summary), ...tags]),
    ];
    return labels.flatMap((label) => typeof label === "string" ? [label] : Object.values(label))
      .map((label) => searchWords(label).join(""));
  }

  function outcomesId(program) {
    return programCatalog(program) === "summer" ? outcomes?.summerHosts[program.id] : program.id;
  }

  function matchingPrograms() {
    const activeFilters = [...filters];
    const keywords = searchWords(searchInput?.value ?? "");
    const programs = catalog.programs.filter((program) => {
      if (geographicRegion && program.geographicRegion !== geographicRegion) return false;
      if (outcomesFilters?.matches && !outcomesFilters.ranks(outcomesId(program)).length) return false;
      const group = hasApplicantFilter ? applicantGroup(program) : "both";
      if (!matchesApplicantGroup(group)) return false;
      if (!keywords.every((word) => searchablePrograms.get(program.id).some((label) => label.includes(word)))) return false;
      return activeFilters.every(([field, selected]) =>
        filterLabels(program, field).some((label) => selected.has(filterLabelKey(label))));
    });

    if (sorting) {
      const { field, order } = sorting;
      const direction = order === "ascending" ? 1 : -1;
      if (field === "difficulty") {
        const rank = (program) => difficultyRank(chineseLabel(program.fields.difficulty.summary), direction);
        programs.sort((first, second) => rank(first) - rank(second));
      } else {
        const collator = new Intl.Collator(language(), { numeric: true, sensitivity: "base" });
        const value = field === "subject" ? primarySubject
          : (program) => local(field === "program" ? program.name : program.fields[field].summary);
        programs.sort((first, second) => direction * collator.compare(value(first), value(second)));
      }
    } else if (outcomesFilters?.matches) {
      const rank = (program) => outcomesFilters.ranks(outcomesId(program))[0];
      programs.sort((first, second) => universityOutcomes.compareRankings(rank(first), rank(second)));
    } else if (rankMode === "qs") {
      programs.sort((first, second) => universityOutcomes.sortRank(overallQsRank(first)) -
        universityOutcomes.sortRank(overallQsRank(second)));
    }
    return programs;
  }

  function renderGeographicRegions() {
    if (!geographicControls) return;
    geographicControls.setAttribute("aria-label", message("院校地区筛选", "Filter institutions by region"));
    const regions = [["", { name: { "zh-CN": "全部地区", "en-US": "All regions" } }], ...Object.entries(catalog.geographicRegions)];
    geographicControls.replaceChildren(...regions.map(([id, region]) => {
      const count = catalog.programs.filter((program) => !id || program.geographicRegion === id).length;
      const button = element("button", `geographic-chip region-${id || "all"}`, `${local(region.name)} · ${count}`);
      button.type = "button";
      button.dataset.geographicRegion = id;
      button.setAttribute("aria-pressed", String(geographicRegion === id));
      button.addEventListener("click", () => {
        geographicRegion = id;
        outcomesFilters?.setRegion(id);
        saveFilterSettings();
        renderGeographicRegions();
        renderProgramRows();
        geographicControls.querySelector(`[data-geographic-region="${id}"]`).focus({ preventScroll: true });
      });
      return button;
    }));
  }

  function filterIsActive(field) {
    if (field === "rank") return rankMode !== "overall";
    return field === "applicants" ? applicantStatus !== "all" : filters.has(field);
  }

  function renderFilterControls() {
    compactFilters.hidden = !compactLayout.matches;
    if (searchInput) searchInput.placeholder = admitSync.translate("summerSearchHint");
    resetFilters.disabled = !geographicRegion && rankMode === "overall" && !searchInput?.value && !filters.size && !sorting && applicantStatus === "all";
    for (const { field, header, button, label: labelKey } of filterControls) {
      const container = compactLayout.matches ? compactFilters : header;
      if (button.parentElement !== container) container.append(button);
      const order = sorting?.field === field ? sorting.order : !sorting && field === "rank"
        ? { qs: "ascending", subject: "other" }[rankMode] : undefined;
      const name = field === "flag" ? message("Flag 状态", "flag status") : admitSync.translate(labelKey);
      const label = canSortField(field) ? message(`${name}筛选和排序`, `Filter and sort by ${name}`)
        : message(`${name}筛选`, `Filter by ${name}`);
      button.setAttribute("aria-label", label);
      if (field === "rank") {
        button.title = rankMode === "subject" ? outcomesFilters.subject
          : rankMode === "qs" ? message("按 QS 总排名", "Sorted by overall QS rank") : "";
      }
      button.toggleAttribute("data-active", filterIsActive(field) || Boolean(order));
      if (order) header.setAttribute("aria-sort", order);
      else header.removeAttribute("aria-sort");
    }
  }

  function externalLink(url, label) {
    const link = element("a", "", label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function programCatalog(program) {
    return program?.catalogId ?? catalogName;
  }

  function flagCatalog(program) {
    return program.flagCatalog ?? programCatalog(program);
  }

  function programKey(program) {
    return compareFlags ? `${programCatalog(program)}-${program.id}` : program.id;
  }

  function sourceLink(sourceId, label, { program, application = false } = {}) {
    const source = loadedCatalogs.get(programCatalog(program)).sources[sourceId];
    const link = externalLink(source.url, label ?? local(source.label));
    const data = program ? { sourceId, programId: program.id } : { sourceId };
    if (summer) admitSync.trackLink(link, application ? "summer-application-click" : "summer-source-click", data);
    return link;
  }

  function readFlags(name, unavailable = new Set()) {
    try {
      const preference = admitSync.readPreference(flagKey(name));
      if (preference === null) return unavailable;
      const saved = JSON.parse(preference);
      return new Set(Array.isArray(saved) ? saved : []);
    } catch {
      return new Set();
    }
  }

  function makeFlag(program, name) {
    const owner = flagCatalog(program);
    const button = element("button", "flag-button");
    button.type = "button";
    button.setAttribute("aria-label", message(`标记 ${name}`, `Flag ${name}`));

    function updateFlag() {
      const flagged = flags.get(owner).has(program.id);
      button.setAttribute("aria-pressed", String(flagged));
      button.textContent = flagged ? "⚑" : "⚐";
    }

    button.addEventListener("click", () => {
      const key = flagKey(owner);
      const selection = readFlags(owner, flags.get(owner));
      if (!selection.delete(program.id)) selection.add(program.id);
      flags.set(owner, selection);
      admitSync.writePreference(key, JSON.stringify([...selection]));
      if (summer) admitSync.track("summer-flag-change", { programId: program.id, flagged: selection.has(program.id) });
      if (compareFlags) {
        expandedPrograms.delete(programKey(program));
        render();
        const nextFocus = comparison.hidden ? status : tableBody.querySelector(".flag-button") ?? resetFilters;
        nextFocus.focus({ preventScroll: true });
      } else if (filters.has("flag")) {
        renderProgramRows();
        filterControls.find(({ field }) => field === "flag").button.focus({ preventScroll: true });
      } else {
        updateFlag();
      }
    });
    updateFlag();
    return button;
  }

  function dateBounds(iso) {
    const [year, month, date] = iso.split("-").map(Number);
    const start = Date.UTC(year, month - 1, date ?? 1);
    return { start, end: date ? start : Date.UTC(year, month, 0), exact: Boolean(date) };
  }

  function timelineDomain(rows) {
    const dates = rows.flatMap((program) => program.timeline.flatMap((event) => [
      event.start,
      ...(event.end ? [event.end] : []),
      ...(event.milestones ?? []),
    ])).map((point) => dateBounds(point.date));
    if (!dates.length) {
      const year = loadedCatalogs.get(programCatalog(rows[0])).year;
      return { start: Date.UTC(year, 0, 1), end: Date.UTC(year, 7, 31) };
    }
    const unknownStarts = rows.flatMap((program) =>
      timelineItems(program, program.timeline).filter((item) => item.unknownStart).map(windowLeft));
    const last = new Date(Math.max(...dates.map((bounds) => bounds.end)));
    return {
      start: Math.min(...dates.map((bounds) => bounds.start), ...unknownStarts),
      end: Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, 0),
    };
  }

  function monthSegments({ start, end }) {
    const segments = [];
    const current = new Date(start);
    current.setUTCDate(1);
    while (current.getTime() <= end) {
      const month = current.getTime();
      current.setUTCMonth(current.getUTCMonth() + 1);
      segments.push({ month, start: Math.max(start, month), end: Math.min(end, current.getTime()) });
    }
    return segments;
  }

  function percent(timestamp) {
    return (timestamp - domain.start) / Math.max(day, domain.end - domain.start) * 100;
  }

  function calendarDate(timestamp, monthOnly = false, timeZone = "UTC", locale = language()) {
    const key = `${locale}/${timeZone}/${monthOnly}`;
    if (!calendarFormatters.has(key)) {
      const options = monthOnly ? { year: "numeric", month: "long" } : { dateStyle: "medium" };
      calendarFormatters.set(key, new Intl.DateTimeFormat(locale, { ...options, timeZone }));
    }
    return calendarFormatters.get(key).format(timestamp);
  }

  function formatDate(iso, locale = language()) {
    const bounds = dateBounds(iso);
    return calendarDate(bounds.start, !bounds.exact, "UTC", locale);
  }

  function timestampInZone(date, time, timeZone) {
    const wallTime = Date.parse(`${date}T${time}Z`);
    if (!clockFormatters.has(timeZone)) {
      clockFormatters.set(timeZone, new Intl.DateTimeFormat("en-GB", {
        timeZone, year: "numeric", month: "numeric", day: "numeric",
        hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23",
      }));
    }
    const formatter = clockFormatters.get(timeZone);

    function offsetAt(instant) {
      const parts = Object.fromEntries(formatter.formatToParts(instant)
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, Number(part.value)]));
      return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant;
    }

    // Sample both sides of the date to account for daylight-saving transitions.
    const candidates = [wallTime - offsetAt(wallTime - day), wallTime - offsetAt(wallTime + day)];
    candidates.sort((first, second) => first - second);
    return candidates.find((instant) => instant + offsetAt(instant) === wallTime) ?? candidates[1];
  }

  function dateSpan(first, last) {
    return first === last ? first : `${first}${message(" 至 ", " to ")}${last}`;
  }

  function appendMonthRules(parent) {
    for (const segment of months.slice(1)) {
      const rule = element("span", "month-rule");
      rule.style.left = `${percent(segment.start)}%`;
      rule.setAttribute("aria-hidden", "true");
      parent.append(rule);
    }
  }

  function renderMonthAxis() {
    const formatter = new Intl.DateTimeFormat(language(), { month: "short", timeZone: "UTC" });
    axis.replaceChildren();
    monthColumns.replaceChildren();
    timelineHeading.colSpan = months.length;
    months.forEach((segment, index) => {
      const date = new Date(segment.month);
      const month = formatter.format(date);
      const year = date.getUTCFullYear();
      const shortYear = String(year).slice(-2);
      const showYear = !compactLayout.matches && (index === 0 || date.getUTCMonth() === 0);
      const label = showYear ? message(`${summer ? year : shortYear}年${month}`, `${month} ’${shortYear}`) : month;
      const column = element("col");
      const share = (percent(segment.end) - percent(segment.start)) / 100;
      const gutters = Number(index === 0) + Number(index === months.length - 1);
      column.style.width = `calc(var(--timeline-width) * ${share} + var(--track-gutter) * ${gutters})`;
      monthColumns.append(column);

      const heading = element("th", "month-heading");
      heading.append(element("span", "month-caption", label));
      heading.scope = "col";
      heading.setAttribute("aria-label", calendarDate(segment.month, true));
      axis.append(heading);
    });
  }

  function syncTodayMarker() {
    if (!domain || comparison.hidden) return;
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const visible = today >= domain.start && today <= domain.end;
    todayLegend.hidden = !visible;
    tableBody.style.setProperty("--today-position", `${percent(today)}%`);
    tableBody.querySelectorAll(".today-rule").forEach((rule) => { rule.hidden = !visible; });
  }

  function formatZonedTime(timestamp, timeZone) {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "shortOffset",
    });
    const clock = Object.fromEntries(formatter.formatToParts(timestamp)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]));
    const offset = clock.timeZoneName === "GMT" ? "UTC+0" : clock.timeZoneName.replace("GMT", "UTC").replace("−", "-");
    return `${calendarDate(timestamp, false, timeZone)} ${offset} ${clock.hour}:${clock.minute}`;
  }

  function describeCountdownReference({ timestamp, timeZone, precision, applicantTime }) {
    const formatted = formatZonedTime(timestamp, timeZone);
    const label = applicantTime
      ? message(`申请者当地时间 ${formatted}`, `Applicant local time ${formatted}`)
      : message(`项目本地时间 ${formatted}`, `Event local time ${formatted}`);
    if (precision === "month") {
      if (!summer) return label + message("（约略时间，按图示日期零时计算）", " (approximate, using the chart date at midnight)");
      return label + message("（仅公布月份，按图示日期零时计算）", " (month only, using the chart date at midnight)");
    }
    if (precision === "day") {
      return label + message("（仅公布日期，按当地零时计算）", " (date only, using local midnight)");
    }
    return label;
  }

  function refreshCountdown() {
    const reference = openSource?.countdown;
    if (!reference) return;

    const remaining = reference.timestamp - Date.now();
    const difference = Math.abs(remaining);
    const days = String(Math.floor(difference / day)).padStart(2, "0");
    const hours = String(Math.floor((difference % day) / hour)).padStart(2, "0");
    countdownDirection.textContent = remaining < 0 ? message("已过去", "Elapsed") : message("还有", "Remaining");
    countdownValue.textContent = `${days} d ${hours} h`;
    popoverCountdown.dataset.urgency = difference < 3 * day ? "red" : difference < 7 * day ? "yellow" : "normal";
  }

  function refreshCountdownPin() {
    const reference = openSource?.countdown;
    if (!reference) return;
    const pins = admitCountdowns.read();
    const selected = pins.some((pin) => pin.id === reference.pinId);
    const full = !selected && pins.length >= admitCountdowns.limit;
    countdownPin.textContent = selected ? message("取消固定", "Unpin from home") : message("固定到主页", "Pin to home");
    countdownPin.dataset.selected = String(selected);
    countdownPin.disabled = full;
    countdownPinFeedback.hidden = !full;
    countdownPinFeedback.textContent = full ? message(
      `最多可固定 ${admitCountdowns.limit} 个倒计时。取消一个后可继续添加。`,
      `You can pin up to ${admitCountdowns.limit} countdowns. Unpin one to add another.`,
    ) : "";
  }

  function placePopover() {
    if (!openSource) return;
    const rect = openSource.button.getBoundingClientRect();
    const headerBottom = siteHeader.getBoundingClientRect().bottom;
    const left = Math.max(rect.left, 0);
    const right = Math.min(rect.right, innerWidth);
    const top = Math.max(rect.top, headerBottom);
    const bottom = Math.min(rect.bottom, innerHeight);
    if (right <= left || bottom <= top) {
      hidePopover();
      return;
    }

    const margin = 10;
    const gap = 7;
    const topEdge = headerBottom + margin;
    const bottomEdge = innerHeight - margin;
    popover.style.maxHeight = `${bottomEdge - topEdge}px`;
    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    const center = (left + right) / 2;
    const below = bottom + gap;
    const above = top - gap - height;
    const position = below + height <= bottomEdge || top - topEdge < bottomEdge - bottom ? below : above;
    popover.style.left = `${Math.min(Math.max(margin, center - width / 2), innerWidth - margin - width)}px`;
    popover.style.top = `${Math.max(topEdge, Math.min(position, bottomEdge - height))}px`;
  }

  function hidePopover(restoreFocus = false) {
    clearTimeout(hideTimer);
    if (!openSource) return;
    clearInterval(openSource.countdownTimer);
    const button = openSource.button;
    if (restoreFocus) button.focus({ preventScroll: true });
    button.setAttribute("aria-expanded", "false");
    openSource = null;
    popover.hidden = true;
  }

  function showPopover(button, info, pinned = false) {
    clearTimeout(hideTimer);
    if (openSource?.button === button) {
      openSource.pinned ||= pinned;
      return;
    }
    hidePopover();
    openSource = { button, pinned, countdown: info.countdown };
    button.setAttribute("aria-expanded", "true");
    popoverTitle.textContent = info.title;
    popoverTags.replaceChildren(...(info.tags ?? []).map((tag) => fieldPill("source-tag", info.tagField, tag)));
    popoverCountdown.hidden = !info.countdown;
    if (info.countdown) {
      countdownReference.textContent = describeCountdownReference(info.countdown);
      const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const applicantTime = formatZonedTime(info.countdown.timestamp, localZone);
      countdownLocalTime.hidden = info.countdown.applicantTime;
      countdownLocalTime.textContent = `${message("申请者当地时间", "Your local time")} ${applicantTime}`;
      refreshCountdown();
      refreshCountdownPin();
      openSource.countdownTimer = window.setInterval(refreshCountdown, 1_000);
    }
    popoverDescription.hidden = !info.description;
    popoverDescription.textContent = info.description ?? "";
    const provenance = info.grouped
      ? message("按节点日期连接", "Based on the listed milestones")
      : info.provenance === "inferred"
      ? message("推断", "Inferred")
      : message("直接写明", "Stated by the organizer");
    popoverProvenance.replaceChildren(message("来源：", "Sources: "));
    info.sources.forEach((id, index) => {
      if (index > 0) popoverProvenance.append(message("、", ", "));
      popoverProvenance.append(sourceLink(id, undefined, { program: info.program }));
    });
    popoverProvenance.append(message("，", ", "), provenance);
    popover.hidden = false;
    popover.scrollTop = 0;
    placePopover();
  }

  function schedulePopoverHide() {
    clearTimeout(hideTimer);
    if (openSource?.pinned) return;
    hideTimer = window.setTimeout(() => {
      const button = openSource?.button;
      if (button?.matches(":hover, :focus-visible")) return;
      if (popover.matches(":hover, :focus-within")) return;
      hidePopover();
    }, 240);
  }

  function bindSourceButton(button, info) {
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-controls", popover.id);
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && !openSource?.pinned) showPopover(button, info);
    });
    button.addEventListener("pointerleave", schedulePopoverHide);
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) showPopover(button, info);
    });
    button.addEventListener("blur", schedulePopoverHide);
    button.addEventListener("click", (event) => {
      if (openSource?.button === button && openSource.pinned) {
        hidePopover();
        return;
      }
      showPopover(button, info, true);
      if (event.detail === 0 && !popover.hidden) {
        const target = info.countdown && !countdownPin.disabled ? countdownPin : popover.querySelector("a");
        target?.focus({ preventScroll: true });
      }
    });
    return button;
  }

  function accessibleLabel(title, detail) {
    return message(`${title}（${detail}）`, `${title} (${detail})`);
  }

  function fieldCell(program, fieldName, compact = false) {
    const field = fieldName === "applicants" ? applicantField(program) : program.fields[fieldName];
    const summary = local(field.summary);
    const title = admitSync.translate(fieldLabels.get(fieldName));
    const labeled = fieldName !== "organizer" && fieldName !== "schoolType";
    const cell = compact ? element("div", "compact-field") : element("td", labeled ? "field-label-cell" : "");
    if (compact) cell.append(element("span", "compact-field-label", title));
    if (fieldName === "country" && program.geographicRegion) {
      const region = catalog.geographicRegions?.[program.geographicRegion];
      if (region) cell.append(element("span", `geographic-label region-${program.geographicRegion}`, local(region.name)));
    }
    if (fieldName === "catalog") {
      cell.append(element("span", "field-summary", summary));
      return cell;
    }
    const button = element("button", "field-trigger");
    if (labeled) {
      button.classList.add("field-labels");
      const pills = summaryLabels(field.summary).flatMap((label) => local(label).split(" / ").map((text) =>
        fieldPill(`field-label ${fieldName}`, fieldName, label, text, field.tags)));
      button.append(...pills);
    } else {
      button.append(element("span", "field-summary", summary));
    }
    button.setAttribute("aria-label", accessibleLabel(title, summary));
    cell.append(bindSourceButton(button, {
      program,
      title,
      tags: field.tags,
      tagField: fieldName,
      description: local(field.description),
      provenance: field.provenance,
      sources: field.sources,
    }));
    return cell;
  }

  function timelineTitle(programName, eventTitle, date, locale = language()) {
    const separator = locale === "zh-CN" && !/^[A-Za-z]/.test(eventTitle) ? "" : " ";
    return `${programName}${separator}${eventTitle} (${date})`;
  }

  function pointDate(point, locale = language()) {
    return point.dateLabel ? local(point.dateLabel, locale) : formatDate(point.date, locale);
  }

  function timelinePoint(program, mark, fadeFrom) {
    const { event, point, position, boundary } = mark;
    const { exact } = dateBounds(point.date);
    function nodeTitle(locale) {
      if (point.title) return local(point.title, locale);
      const eventTitle = local(event.title, locale);
      return boundary ? intervalBoundary(eventTitle, exact, boundary, locale) : eventTitle;
    }
    const titleIn = (locale) => timelineTitle(local(program.name, locale), nodeTitle(locale), pointDate(point, locale), locale);
    const title = titleIn(language());
    const approximate = !exact || point.approximate === true;
    const referenceDate = exact ? point.date : new Date(position).toISOString().slice(0, 10);
    const owner = programCatalog(program);
    const publishedZone = point.timeZone ?? event.timeZone ?? program.timeZone ?? loadedCatalogs.get(owner).timeZone ?? "America/New_York";
    const applicantTime = publishedZone === "applicant";
    const timeZone = applicantTime ? Intl.DateTimeFormat().resolvedOptions().timeZone : publishedZone;
    const timestamp = timestampInZone(referenceDate, point.time ?? "00:00", timeZone);
    const precision = approximate ? "month" : point.time ? "exact" : "day";
    const pinId = JSON.stringify([owner, program.id, event.kind, nodeTitle("en-US"), referenceDate, point.time, publishedZone]);
    const kind = point.kind ?? event.kind;
    const fading = fadeFrom !== undefined;
    const marker = element("button", fading ? `timeline-window has-unknown-start ${kind}` : `timeline-point ${kind}`);
    const description = local(point.description ?? event.description ?? "");
    if (fading) {
      const left = percent(Math.max(domain.start, fadeFrom));
      marker.style.left = `${left}%`;
      marker.style.width = `${percent(position) - left}%`;
      marker.append(element("span", "bar-caption", local(event.caption ?? event.title)));
    } else {
      marker.style.left = `${percent(position)}%`;
    }
    marker.setAttribute("aria-label", title);
    marker.classList.toggle("is-approximate", approximate);
    return bindSourceButton(marker, {
      program,
      title,
      description: fading ? [description, admitSync.translate("unknownWindowStartDetail")].filter(Boolean).join("\n") : description,
      provenance: point.provenance ?? event.provenance,
      sources: point.sources ?? event.sources,
      countdown: {
        timestamp,
        timeZone,
        precision,
        applicantTime,
        pinId,
        asPin: () => ({ id: pinId, timestamp, precision, title: { "zh-CN": titleIn("zh-CN"), "en-US": titleIn("en-US") } }),
      },
    });
  }

  function intervalBoundary(title, exact, boundary, locale) {
    const start = boundary === "start";
    if (locale === "zh-CN") {
      return exact ? title + (start ? "开始" : "结束") : `${title}（${start ? "起始月份" : "结束月份"}）`;
    }
    return `${title} (${exact ? boundary : start ? "first month" : "last month"})`;
  }

  function timelineMark(event, point, boundary) {
    const bounds = dateBounds(point.date);
    let position = (bounds.start + bounds.end) / 2;
    if (point.anchorDay) position = bounds.start + (point.anchorDay - 1) * day;
    else if (boundary === "start") position = bounds.start;
    else if (boundary === "end" && point.anchor !== "month-center") position = bounds.end;
    return { event, point, boundary, position };
  }

  function markTitle({ event, point, boundary }) {
    if (point.title) return local(point.title);
    const title = local(event.title);
    return boundary ? intervalBoundary(title, dateBounds(point.date).exact, boundary, language()) : title;
  }

  function timelineItems(program, events) {
    // Two visible date points define a period. Interior milestones alone cannot set its bounds.
    const definitions = loadedCatalogs.get(programCatalog(program)).periods ?? {};
    const groups = new Map();
    const items = [];
    const singletons = [];
    for (const event of events) {
      const marks = [timelineMark(event, event.start, event.end ? "start" : undefined)];
      if (event.end) {
        for (const point of event.milestones ?? []) marks.push(timelineMark(event, point));
        marks.push(timelineMark(event, event.end, "end"));
        items.push({ event, marks });
      } else {
        singletons.push(marks[0]);
      }
      for (const mark of marks) {
        for (const field of ["periods", "withinPeriods"]) {
          for (const key of mark.point[field] ?? []) {
            if (!definitions[key]) continue;
            if (!groups.has(key)) groups.set(key, { periods: [], withinPeriods: [] });
            groups.get(key)[field].push(mark);
          }
        }
      }
    }

    const connected = new Set();
    const knownWindowEnds = new Set();
    for (const [key, group] of groups) {
      if (group.periods.length !== 2) continue;
      const [first, last] = group.periods.sort((a, b) => a.position - b.position);
      if (first.position === last.position) continue;
      const inside = group.withinPeriods.filter(mark => first.position < mark.position && mark.position < last.position);
      const marks = [first, ...inside.sort((a, b) => a.position - b.position), last];
      for (const mark of marks) connected.add(mark);
      const sources = [...new Set(marks.flatMap(({ event, point }) => point.sources ?? event.sources))];
      items.push({ event: { ...definitions[key], sources }, marks, grouped: true });
      if (definitions[key].kind === last.event.kind) knownWindowEnds.add(last);
    }
    for (const mark of singletons) {
      const unknownStart = mark.event.unknownStart && !knownWindowEnds.has(mark);
      if (unknownStart || !connected.has(mark)) items.push({ event: mark.event, marks: [mark], unknownStart });
    }
    return items.sort(compareTimelineItems);
  }

  function windowLeft({ marks, unknownStart }) {
    return marks[0].position - (unknownStart ? unknownStartSpan : 0);
  }

  function compareTimelineItems(a, b) {
    return windowLeft(a) - windowLeft(b) || a.marks.at(-1).position - b.marks.at(-1).position;
  }

  function renderWindow(program, { event, marks, grouped }, lane) {
    const first = marks[0], last = marks.at(-1);
    const period = dateSpan(pointDate(first.point), pointDate(last.point));
    const windowTitle = timelineTitle(local(program.name), local(event.title), period);
    const button = element("button", `timeline-window ${event.kind}`);
    const left = percent(Math.max(domain.start, first.position));
    button.style.left = `${left}%`;
    button.style.width = `${percent(last.position) - left}%`;
    button.setAttribute("aria-label", windowTitle);
    button.classList.toggle("is-approximate", [first, last].some(({ point }) =>
      !dateBounds(point.date).exact || point.approximate));
    const firstKind = first.point.kind ?? first.event.kind;
    const lastKind = last.point.kind ?? last.event.kind;
    if (programCatalog(program) !== "summer" && firstKind !== lastKind) {
      button.classList.add("has-phase-transition");
      button.style.setProperty("--phase-start-color", `var(--${firstKind})`);
      button.style.setProperty("--phase-end-color", `var(--${lastKind})`);
    }
    button.append(element("span", "bar-caption", local(event.caption ?? event.title)));
    const labels = grouped ? marks.map(mark => `${markTitle(mark)} · ${pointDate(mark.point)}`) : [];
    lane.append(bindSourceButton(button, {
      program,
      title: windowTitle,
      description: [local(event.description ?? ""), ...labels].filter(Boolean).join("\n"),
      provenance: event.provenance,
      grouped,
      sources: event.sources,
    }));
  }

  function timelineCell(program, items) {
    const cell = element("td", "timeline-cell");
    cell.colSpan = months.length;
    const track = element("div", "timeline-track");
    appendMonthRules(track);
    const today = element("span", "today-rule");
    today.setAttribute("aria-hidden", "true");
    track.append(today);

    const placedMarks = new Set(items.filter(item => item.unknownStart).map(item => item.marks[0]));
    if (programCatalog(program) === "undergraduate" && usRoundPlans && (items.length || program.undatedRounds?.length)) {
      drawUsRoundTracks(program, items, track, placedMarks);
    } else if (items.length) {
      drawTimelineLanes(program, items, track, placedMarks);
    } else {
      const key = programCatalog(program) === "summer" && !program.timeline.length ? "summerDatesPending" : "applicantNoDates";
      const label = program.timelineStatus ? local(program.timelineStatus) : admitSync.translate(key);
      track.append(element("span", "timeline-identity-empty", label));
    }
    cell.append(track);
    return cell;
  }

  function drawUsRoundTracks(program, items, track, placedMarks) {
    const { periods } = loadedCatalogs.get("undergraduate");
    const { rounds, shared } = usSimulation.roundTracks(usRoundPlans.get(program.id), periods, items);
    function draw(group, parent) {
      drawTimelineLanes(program, group.items.sort(compareTimelineItems), parent, placedMarks, mark => group.marks.has(mark));
    }
    function addSupplements(group, parent, plan) {
      if (!group.items.length) return;
      const section = element("div", "round-supplements");
      section.dataset.supplementFor = plan?.round ?? "shared";
      section.classList.toggle("simulation-auxiliary", Boolean(simulation?.active));
      section.setAttribute("role", "group");
      const label = plan
        ? message(`${local(plan.label)} 补充事项`, `${local(plan.label)} supplements`)
        : message("跨轮次事项", "Shared across rounds");
      section.setAttribute("aria-label", label);
      if (!plan) section.append(element("span", "shared-round-label", label));
      draw(group, section);
      parent.append(section);
    }
    for (const { plan, main, supplements } of rounds) {
      const undated = program.undatedRounds?.includes(plan.round);
      if (!main.items.length && !undated && !supplements.items.length) continue;
      const group = element("div", "admission-round-group");
      group.dataset.roundGroup = plan.round;
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", local(plan.label));
      const lane = element("div", "admission-round-track");
      lane.dataset.round = plan.round;
      const badge = element("span", "admission-round-label", local(plan.label));
      const art = element("div", "admission-round-art");
      if (main.items.length) draw(main, art);
      else if (undated) art.append(element("span", "undated-round", message("滚动审理，无统一放榜日", "Rolling review · individual decisions")));
      lane.append(badge, art);
      group.append(lane);
      addSupplements(supplements, group, plan);
      if (simulation?.active && (main.items.length || undated)) group.append(simulation.enableTrack(plan, lane, art, badge));
      track.append(group);
    }
    addSupplements(shared, track);
  }

  function drawTimelineLanes(program, items, track, placedMarks, ownsMark = () => true) {
    const lanes = [];
    for (const item of items) {
      const first = item.marks[0], last = item.marks.at(-1);
      // Keep adjacent phases in the same lane when they share a boundary.
      let row = item.unknownStart ? undefined : lanes.find(row => row.last === first);
      row ??= lanes.find(row => row.last.position + markerGap < windowLeft(item));
      if (!row) {
        row = { element: element("div", "timeline-lane"), last: null };
        lanes.push(row);
        track.append(row.element);
      }
      if (item.unknownStart) {
        row.element.append(timelinePoint(program, first, windowLeft(item)));
      } else {
        if (item.marks.length > 1) renderWindow(program, item, row.element);
        for (const mark of item.marks) {
          if (placedMarks.has(mark) || !ownsMark(mark)) continue;
          placedMarks.add(mark);
          const marker = timelinePoint(program, mark);
          marker.classList.toggle("is-milestone", mark !== first && mark !== last);
          row.element.append(marker);
        }
      }
      row.last = last;
    }
    track.classList.toggle("has-multiple-lanes", lanes.length > 1);
  }

  function officialExcerpt(intro, program) {
    const quote = element("blockquote", "detail-excerpt", local(intro.excerpt));
    quote.cite = loadedCatalogs.get(programCatalog(program)).sources[intro.source].url;
    return quote;
  }

  function profileContent(profile, overview, application, expanded) {
    const layout = element("div", "undergraduate-profile");
    const copy = element("div", "undergraduate-profile-copy");
    copy.append(...overview, ...profile.paragraphs.map((paragraph) => element("p", "", local(paragraph))));
    copy.append(...application);
    layout.append(copy);

    const photo = profile.photo;
    if (photo) {
      const figure = element("figure", "undergraduate-profile-photo");
      const image = element("img");
      image.alt = local(photo.caption);
      image.width = photo.width;
      image.height = photo.height;
      image.loading = "lazy";
      image.decoding = "async";
      image.referrerPolicy = "no-referrer";
      image.dataset.profileSrc = photo.src;
      image.addEventListener("error", () => {
        image.hidden = true;
      });
      if (expanded) image.src = photo.src;

      const caption = element("figcaption", "");
      caption.append(externalLink(photo.page, local(photo.caption)));
      const credit = element("span", "undergraduate-photo-credit");
      if (photo.credit) credit.append(photo.credit, " · ");
      credit.append(externalLink(photo.licenseUrl, local(photo.license)));
      caption.append(credit);
      figure.append(image, caption);
      layout.append(figure);
    }
    return layout;
  }

  function detailSources(program) {
    const { intro, tracks } = program;
    const context = { program };
    const sources = new Map();
    if (intro.excerpt) sources.set(intro.source, undefined);
    for (const track of tracks ?? []) {
      sources.set(track.intro.source, `${local(program.name)} ${local(track.name)}`);
    }

    const citations = element("p", "detail-sources");
    if (sources.size) {
      citations.append(message("中文译自 ", "Official text from "));
      Array.from(sources).forEach(([id, label], index) => {
        if (index > 0) citations.append(message("、", ", "));
        citations.append(sourceLink(id, label, context));
      });
      citations.append(message("。", ". "));
    }
    if (!intro.excerpt && intro.source && intro.source !== intro.applicationSource) {
      citations.append(message("项目介绍参考 ", "Program overview from "), sourceLink(intro.source, undefined, context), message("。", ". "));
    }
    const references = intro.profile?.references ?? [];
    citations.append(references.length
      ? message("校介与申请资料见 ", "School and application sources ")
      : message("申请资料见 ", "Application details from "));
    for (const { url, label } of references) {
      citations.append(externalLink(url, local(label)), message("、", ", "));
    }
    citations.append(sourceLink(intro.applicationSource, undefined, context));
    for (const id of intro.additionalSources ?? []) {
      citations.append(message("、", ", "), sourceLink(id, undefined, context));
    }
    return citations;
  }

  function trackDetails(track, program) {
    const section = element("section", "track-intro");
    section.append(
      element("h4", "", local(track.name)),
      officialExcerpt(track.intro, program),
      element("p", "detail-application", local(track.intro.application)),
    );
    return section;
  }

  function tableColumnCount() {
    return months.length + (compactLayout.matches ? 0 : fieldNames.length + 3);
  }

  function detailsRow(program, expanded, items) {
    const { intro } = program;
    const row = element("tr", "program-details");
    row.id = `details-${programKey(program)}`;
    row.hidden = !expanded;
    const cell = element("td");
    cell.colSpan = tableColumnCount();
    const content = element("div", "detail-content");
    const heading = element("h3", "", local(program.fullName));
    if (programCatalog(program) === "summer") admitSync.styleSummerName(heading, program.name);
    const overview = [
      heading,
      element("p", "", local(intro.overview)),
    ];
    const application = [];
    if (intro.excerpt) application.push(officialExcerpt(intro, program));
    if (items.length) {
      const schedule = element("ul", "detail-application timeline-schedule");
      schedule.setAttribute("aria-label", admitSync.translate("timeline"));
      for (const { event, marks } of items) {
        const first = marks[0], last = marks.at(-1);
        const dates = dateSpan(pointDate(first.point), pointDate(last.point));
        const label = `${local(event.title)} · ${dates}`;
        const entry = element("li");
        if (marks.length === 1) entry.textContent = label;
        else {
          const interval = element("details");
          interval.append(element("summary", "", label));
          const points = element("ul");
          for (const mark of marks) points.append(element("li", "", `${markTitle(mark)} · ${pointDate(mark.point)}`));
          interval.append(points);
          entry.append(interval);
        }
        schedule.append(entry);
      }
      application.push(schedule);
    }
    application.push(element("p", "detail-application", local(intro.application)));
    if (intro.profile) content.append(profileContent(intro.profile, overview, application, expanded));
    else content.append(...overview, ...application);
    if (program.tracks) {
      const tracks = element("div", "detail-tracks");
      tracks.append(...program.tracks.map((track) => trackDetails(track, program)));
      content.append(tracks);
    }
    const profileId = outcomesId(program);
    if (outcomes && profileId) {
      const host = outcomes.institutions[profileId]?.name;
      if (programCatalog(program) === "summer" && host) {
        content.append(element("h4", "outcomes-host", message(`相关院校 · ${local(host)}`, `Associated institution · ${local(host)}`)));
      }
      content.append(universityOutcomes.profile(outcomes, profileId, outcomesFilters?.matches));
    }
    content.append(detailSources(program));
    cell.append(content);
    row.append(cell);
    return row;
  }

  function overallQsRank(program) {
    return program.rankSource === "us-news" ? program.qsRank : program.rank;
  }

  function rankCell(program, index, compact) {
    const cell = compact ? element("span", "compact-program-index") : element("td", "index-cell");
    if (rankMode === "subject") {
      cell.classList.add("ranking-cell", "subject-ranking-cell");
      for (const entry of outcomesFilters.ranks(outcomesId(program)).slice(0, 2)) {
        const [key, rank, other] = entry;
        const line = element("span", "ranking-line");
        const title = universityOutcomes.subjectText(outcomes, entry);
        const url = outcomes.sources[other?.source ?? outcomes.subjectSource]?.url;
        const value = rank && url ? externalLink(url, rank) : element("span", "", rank ?? "—");
        value.title = title;
        value.setAttribute("aria-label", title);
        line.append(element("small", "", local(outcomes.subjects[key].name)), value);
        cell.append(line);
      }
      return cell;
    }

    if (programCatalog(program) === "summer") {
      cell.textContent = compareFlags ? "—" : index + 1;
      return cell;
    }
    const qsRank = overallQsRank(program);
    const qsSource = program.qsRankSource ?? (program.rankSource === "us-news" ? "qs-us" : program.rankSource);
    const rankings = [["QS", qsRank, qsSource, "2027"]];
    if (programCatalog(program) === "undergraduate") {
      const news = program.usNews;
      const category = news?.category === "liberal-arts"
        ? message("文理学院", "National Liberal Arts Colleges")
        : message("综合性大学", "National Universities");
      rankings.push(["U.S. News", news?.rank, news?.source, `2027 · ${category}`]);
    }
    cell.classList.add("ranking-cell");
    for (const [publisher, rank, source, edition] of rankings) {
      const line = element("span", "ranking-line");
      const title = `${publisher} ${edition} · ${rank ?? message("未列榜", "Rank unavailable")}`;
      const value = rank && source ? sourceLink(source, rank, { program }) : element("span", "", rank ?? "—");
      value.title = title;
      value.setAttribute("aria-label", title);
      line.append(element("small", "", publisher), value);
      cell.append(line);
    }
    return cell;
  }

  function programRows(program, index) {
    const name = local(program.name);
    const key = programKey(program);
    const isUndergraduate = programCatalog(program) !== "summer";
    const row = element("tr", "program-row");
    row.dataset.program = program.id;
    row.dataset.catalogId = programCatalog(program);
    const items = timelineItems(program, applicantTimeline(program));
    const details = detailsRow(program, expandedPrograms.has(key), items);
    const identity = element("div", "program-identity");
    const disclosure = element("button", "program-disclosure");
    disclosure.type = "button";
    disclosure.setAttribute("aria-label", isUndergraduate
      ? message(`${name} 申请详情`, `${name} admissions details`)
      : message(`${name} 项目介绍`, `${name} program details`));
    disclosure.setAttribute("aria-controls", details.id);
    disclosure.setAttribute("aria-expanded", String(!details.hidden));
    disclosure.addEventListener("click", () => {
      details.hidden = !details.hidden;
      disclosure.setAttribute("aria-expanded", String(!details.hidden));
      if (details.hidden) expandedPrograms.delete(key);
      else {
        expandedPrograms.add(key);
        const image = details.querySelector("img[data-profile-src]");
        if (image && !image.hasAttribute("src")) image.src = image.dataset.profileSrc;
        if (summer) admitSync.track("summer-program-expand", { programId: program.id });
      }
    });
    const fullName = typeof program.fullName === "string" ? program.fullName : program.fullName["en-US"];
    const acronym = ` (${name})`;
    const englishName = fullName.endsWith(acronym) ? fullName.slice(0, -acronym.length) : fullName;
    const fullNameSuffix = !isUndergraduate || englishName === name ? "" : ` (${englishName})`;
    const displayName = name + fullNameSuffix;
    const homepage = program.homepage ?? outcomes?.institutions[outcomesId(program)]?.homepage;
    const title = homepage ? externalLink(homepage, "") : element("span");
    const application = sourceLink(program.applySource ?? program.intro.applicationSource, message("去申请", "Apply"), {
      program,
      application: true,
    });
    const nameText = element("span", "program-name-text");
    const shortName = element("span", "program-short-name", name);
    if (!isUndergraduate) admitSync.styleSummerName(shortName, program.name);
    nameText.append(shortName, element("span", "program-full-name", fullNameSuffix));
    title.className = "program-name";
    title.title = isUndergraduate ? displayName : local(program.fullName);
    title.append(nameText);
    application.className = "apply-link";
    application.setAttribute("aria-label", message(`${displayName} 申请入口（新标签页）`, `${displayName} application portal (opens in a new tab)`));
    if (homepage) {
      title.setAttribute("aria-label", message(`${displayName} 官网（新标签页）`, `${displayName} homepage (opens in a new tab)`));
      const external = element("span", "program-external-arrow", "↗");
      external.setAttribute("aria-hidden", "true");
      title.append(external);
    }
    identity.append(disclosure, title, application);

    const flag = makeFlag(program, name);
    const timeline = timelineCell(program, items);
    if (compactLayout.matches) {
      row.setAttribute("aria-label", local(program.fullName));
      const summary = element("div", "compact-program");
      const heading = element("div", "compact-program-heading");
      heading.append(rankCell(program, index, true), identity, flag);
      const fields = element("div", "compact-fields");
      fields.append(...fieldNames.map((field) => fieldCell(program, field, true)));
      summary.append(heading, fields);
      timeline.prepend(summary);
      row.append(timeline);
      return [row, details];
    }

    const nameCell = element("th", "program-cell");
    nameCell.scope = "row";
    nameCell.append(identity);
    const flagCell = element("td", "flag-cell");
    flagCell.append(flag);
    row.append(
      rankCell(program, index, false),
      nameCell,
      ...fieldNames.map((field) => fieldCell(program, field)),
      timeline,
      flagCell,
    );
    return [row, details];
  }

  function renderProgramRows() {
    comparison.toggleAttribute("data-subject-rank", rankMode === "subject");
    const gutter = parseFloat(getComputedStyle(timelineHeading).getPropertyValue("--track-gutter")) || 0;
    const trackWidth = Math.max(1, timelineHeading.getBoundingClientRect().width - 2 * gutter);
    markerGap = (domain.end - domain.start) * 18 / trackWidth;
    hidePopover();
    renderFilterControls();
    const matching = matchingPrograms();
    if (searchStatus) searchStatus.textContent = admitSync.translate("summerSearchResults").replace("{count}", matching.length);
    const rows = matching.flatMap(programRows);
    if (!rows.length) {
      const row = element("tr");
      const key = compareFlags ? "flagFilterEmpty"
        : summer ? (searchInput.value.trim() ? "summerSearchEmpty" : "filterEmpty") : "universityFilterEmpty";
      const empty = outcomesFilters?.matches
        ? message("当前学科和筛选条件没有匹配的院校。", "No institutions match this subject and the current filters.")
        : admitSync.translate(key);
      const cell = element("td", "filter-empty", empty);
      cell.colSpan = tableColumnCount();
      row.append(cell);
      rows.push(row);
    }
    tableBody.replaceChildren(...rows);
    simulation?.refresh();
    syncTodayMarker();
  }

  function flaggedPrograms() {
    return catalogNames.flatMap((name) => {
      if ((flagGroup === "universities" && name === "summer") || (flagGroup === "summer" && name !== "summer")) return [];
      const { label } = catalogEntries[name];
      const summary = { "zh-CN": admitSync.translate(label, "zh-CN"), "en-US": admitSync.translate(label, "en-US") };
      return (loadedCatalogs.get(name)?.programs ?? []).filter((program) => !program.flagCatalog && flags.get(name).has(program.id)).map((program) => ({
        ...program,
        catalogId: name,
        fields: {
          catalog: { summary, tags: [] },
          format: program.fields.schoolType ?? program.fields.format,
        },
      }));
    });
  }

  function render() {
    if (compareFlags) {
      catalog.programs = flaggedPrograms();
      if (!catalog.programs.length) {
        hidePopover();
        tableBody.replaceChildren();
        comparison.hidden = true;
        notes.hidden = true;
        setStatus(loadedCatalogs.size === catalogNames.length ? "flagEmpty" : "flagCatalogPartial");
        return;
      }
      domain = timelineDomain(catalog.programs);
      months = monthSegments(domain);
    }
    status.hidden = true;
    if (loadedCatalogs.size < catalogNames.length) setStatus("flagCatalogPartial");
    comparison.hidden = false;
    notes.hidden = false;
    comparison.classList.toggle("is-compact", compactLayout.matches);
    const season = comparison.querySelector("[data-season]");
    if (season) season.textContent = catalog.year;
    comparison.querySelector("[data-date-range]").textContent = dateSpan(calendarDate(domain.start), calendarDate(domain.end));
    renderGeographicRegions();
    outcomesFilters?.renderLanguage();
    renderMonthAxis();
    renderProgramRows();
    notes.querySelector("[data-data-notes]").replaceChildren(...catalog.notes.map((note) => {
      const item = element("li");
      const link = sourceLink(note.source);
      link.textContent = local(note.text);
      item.append(link);
      return item;
    }));
  }

  function setStatus(key) {
    status.dataset.i18n = key;
    status.textContent = admitSync.translate(key);
    status.hidden = false;
  }

  function refreshFlags(names) {
    if (!names.length) return;
    for (const name of names) flags.set(name, readFlags(name));
    if (compareFlags) render();
    else renderProgramRows();
  }

  async function fetchCatalog(file) {
    const response = await fetch(`../data/${file}.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${file} returned ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.programs) || !data.sources || !Array.isArray(data.notes)) throw new Error(`Invalid ${file} catalog`);
    return data;
  }

  async function load() {
    let target, subject;
    const statusKey = (suffix) => compareFlags ? `flagCatalog${suffix}` : summer ? `catalog${suffix}` : `universityCatalog${suffix}`;
    if (location.protocol === "file:") {
      setStatus(statusKey("FileError"));
      return;
    }

    setStatus(statusKey("Loading"));
    const outcomeRequest = universityOutcomes.load().catch((error) => {
      console.error(error);
      return undefined;
    });
    try {
      const requests = catalogNames.map(async (name) => {
        const { file, supplement } = catalogEntries[name];
        const [data, extra] = await Promise.all([fetchCatalog(file), supplement && fetchCatalog(supplement)]);
        if (extra) {
          if (extra.year !== data.year) throw new Error(`Mismatched ${name} catalog years`);
          data.programs.push(...extra.programs);
          Object.assign(data.sources, extra.sources);
          data.notes.push(...extra.notes);
        }
        if (name === "summer") {
          data.programs = data.programs.map(program => ({
            ...program,
            name: admitSync.summerName(program.name),
            fullName: admitSync.summerName(program.fullName, program.name),
          }));
        }
        loadedCatalogs.set(name, data);
      });
      const results = await Promise.allSettled(requests);
      for (const result of results) if (result.status === "rejected") console.error(result.reason);
      if (!loadedCatalogs.size) throw new Error("No catalogs loaded");
      for (const name of flagCatalogNames) flags.set(name, readFlags(name));
      catalog = compareFlags ? { programs: flaggedPrograms(), notes: [] } : loadedCatalogs.get(catalogName);
      if (searchInput) {
        for (const program of catalog.programs) searchablePrograms.set(program.id, programSearchText(program));
      }
      const usCatalog = loadedCatalogs.get("undergraduate");
      if (usCatalog && typeof usSimulation !== "undefined") {
        usRoundPlans = usSimulation.buildPlans(usCatalog);
        if (catalogName === "undergraduate") {
          simulation = usSimulation.create({ catalog, comparison, element, externalLink, local, message, renderProgramRows });
        }
      }
      subjectColors = fieldNames.includes("subject") ? subjectPalette(catalog.programs) : new Map();
      if (!compareFlags) {
        domain = timelineDomain(catalog.programs);
        months = monthSegments(domain);
      }
      outcomes = await outcomeRequest;
      if (outcomes && !summer) {
        outcomesFilters = universityOutcomes.createFilters(outcomes, catalog.geographicRegions ? {
          regions: Object.keys(catalog.geographicRegions),
          institutionIds: catalog.programs.map((program) => program.id),
        } : { defaultRegion: { undergraduate: "us", "hk-undergraduate": "hong-kong", "uk-undergraduate": "uk" }[catalogName] });
        compactFilters.before(outcomesFilters.root);
      }
      restoreApplicantStatus();
      const params = new URLSearchParams(location.search);
      target = summer && catalog.programs.find(program => program.id === params.get("program"));
      const subjectKey = params.get("subject");
      subject = !compareFlags && outcomesFilters && Object.hasOwn(outcomes.subjects, subjectKey)
        && outcomes.subjects[subjectKey];
      // A direct search result may be hidden by saved filters. Leave those preferences intact.
      if (target) {
        expandedPrograms.add(programKey(target));
        const group = applicantGroup(target);
        if (!matchesApplicantGroup(group)) applicantStatus = "all";
      } else if (subject) {
        rankMode = "subject";
        outcomesFilters.setSubjects([subjectKey]);
      } else {
        restoreFilterSettings();
        if (geographicRegion) outcomesFilters?.setRegion(geographicRegion);
      }
      render();
      if (target || subject) {
        const destination = target ? document.getElementById(`details-${programKey(target)}`)?.previousElementSibling : comparison;
        destination?.querySelector(".program-disclosure, .column-filter")?.focus({ preventScroll: true });
        destination?.scrollIntoView({ block: "start" });
      }
    } catch (error) {
      console.error(error);
      comparison.hidden = true;
      notes.hidden = true;
      setStatus(statusKey("Error"));
      return;
    }

    compactLayout.addEventListener("change", render);
    if (compareFlags) window.addEventListener("flyn:flag-group", event => {
      flagGroup = event.detail;
      render();
    });
    window.addEventListener("admitsync:language", render);
    window.addEventListener("storage", ({ key }) => {
      if ((key === filterSettingsKey || key === null) && !target && !subject) {
        filters.clear();
        rankMode = "overall";
        outcomesFilters?.reset();
        sorting = undefined;
        geographicRegion = "";
        restoreFilterSettings();
        if (catalog.geographicRegions) outcomesFilters?.setRegion(geographicRegion);
        render();
      }
      if (hasApplicantFilter && (key === applicantKey || key === null)) {
        restoreApplicantStatus();
        if (target && !matchesApplicantGroup(applicantGroup(target))) applicantStatus = "all";
        if (key === applicantKey) renderProgramRows();
      }
      refreshFlags(flagCatalogNames.filter((name) => key === null || key === flagKey(name)));
    });
    window.addEventListener("pageshow", ({ persisted }) => {
      if (persisted) {
        restoreApplicantStatus();
        refreshFlags(flagCatalogNames);
      }
    });
    window.addEventListener("focus", syncTodayMarker);
    window.setInterval(syncTodayMarker, 60_000);
  }

  filterForm.addEventListener("submit", applyColumnFilter);
  searchInput?.addEventListener("input", (event) => {
    if (!event.isComposing) renderProgramRows();
  });
  searchInput?.addEventListener("compositionend", renderProgramRows);
  resetFilters.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    geographicRegion = "";
    outcomesFilters?.reset();
    rankMode = "overall";
    renderGeographicRegions();
    filters.clear();
    sorting = undefined;
    if (hasApplicantFilter) saveApplicantStatus("all");
    saveFilterSettings();
    renderProgramRows();
    if (summer) admitSync.track("summer-filter-reset");
  });
  filterForm.querySelector("[data-filter-cancel]").addEventListener("click", () => filterDialog.close());
  filterOptions.addEventListener("change", (event) => {
    const input = event.target;
    if (input.hasAttribute("data-filter-group")) {
      const leaves = input.closest(".filter-branch").querySelectorAll('input[name="label"]');
      for (const leaf of leaves) leaf.checked = input.checked;
    }
    syncFilterGroups();
  });
  for (const button of filterForm.querySelectorAll("[data-select-labels]")) {
    button.addEventListener("click", () => {
      for (const checkbox of filterOptions.querySelectorAll('input[name="label"]')) {
        checkbox.checked = button.dataset.selectLabels === "all";
      }
      syncFilterGroups();
    });
  }

  popover.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  popover.addEventListener("pointerleave", schedulePopoverHide);
  popover.addEventListener("focusout", schedulePopoverHide);
  popover.querySelector(".source-close").addEventListener("click", () => hidePopover(true));
  countdownPin.addEventListener("click", () => {
    if (openSource?.countdown) admitCountdowns.toggle(openSource.countdown.asPin());
  });
  admitCountdowns.subscribe(() => {
    refreshCountdownPin();
    if (!popover.hidden) placePopover();
  });
  document.addEventListener("pointerdown", (event) => {
    if (openSource && !popover.contains(event.target) && !openSource.button.contains(event.target)) hidePopover();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openSource) hidePopover(popover.contains(document.activeElement));
  });
  document.addEventListener("scroll", placePopover, true);
  window.addEventListener("resize", placePopover);

  const ready = load();
  // Reuse the comparison page's catalogs instead of downloading them again.
  if (compareFlags) window.flynProgramNames = async selections => {
    await ready;
    return Object.entries(selections).flatMap(([name, ids]) => {
      const programs = loadedCatalogs.get(name)?.programs ?? [];
      const names = new Map(programs.map(program => [program.id, local(program.name)]));
      return ids.map(id => names.get(id) ?? id);
    });
  };
})();
