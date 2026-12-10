"use strict";

(() => {
  const catalogName = document.body.dataset.catalog ?? "summer";
  const undergraduate = catalogName === "undergraduate";
  const catalogUrl = `../data/us-${catalogName}.json`;
  const flagKey = `admitsync:${catalogName}-flags`;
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
  };
  const day = 86_400_000;
  const hour = 3_600_000;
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
  const filterDialog = document.getElementById("column-filter-dialog");
  const filterForm = filterDialog.querySelector("form");
  const filterOptions = filterForm.querySelector("[data-filter-options]");
  const filterOrder = filterForm.elements.namedItem("order");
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
  const flags = readFlags();
  const filters = new Map();

  let catalog;
  let domain;
  let months;
  let openSource;
  let hideTimer;
  let filterField;
  let sorting;
  let subjectColors;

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
  const fieldNames = filterControls.map(({ field }) => field).filter((field) => field !== "program" && field !== "flag");
  const fieldLabels = new Map(filterControls.map(({ field, label }) => [field, label]));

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
    if (field === "flag") return [flags.has(program.id) ? flagLabels.flagged : flagLabels.unflagged];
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
    admitSync.writePreference(filterSettingsKey, JSON.stringify({ selections, sorting }));
  }

  function restoreFilterSettings() {
    let saved;
    try {
      saved = JSON.parse(admitSync.readPreference(filterSettingsKey));
    } catch {
      return;
    }
    if (!saved) return;

    for (const { field } of filterControls) {
      const stored = saved.selections?.[field];
      if (!Array.isArray(stored)) continue;
      const entries = filterEntries(field);
      const selected = new Set(stored.filter((key) => entries.has(key)));
      // An empty selection is intentional only when the saved list was empty.
      if (selected.size < entries.size && (selected.size || !stored.length)) filters.set(field, selected);
    }

    const order = saved.sorting;
    if (order && order.field !== "flag" && filterControls.some(({ field }) => field === order.field) &&
        ["ascending", "descending"].includes(order.order)) {
      sorting = order;
    }
  }

  function filterTree(entries, field) {
    const root = new Map();
    for (const [key, text] of entries) {
      let siblings = root;
      const path = field === "subject" ? text.split(/:\s+|\s+\/\s+/) : [text];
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
      disclosure.setAttribute("aria-expanded", "true");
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
      children.append(...filterTreeOptions(node.children, selected));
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
  }

  function showSortOptions(field) {
    filterOrder.closest("label").hidden = field === "flag";
    if (field === "flag") return;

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

  function openColumnFilter(field) {
    filterField = field;
    filterDialog.classList.toggle("subject-filter", field === "subject");
    hidePopover();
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
    filterOptions.scrollTop = 0;
    filterDialog.querySelector("h2").textContent = field === "flag" ? "Flag" : admitSync.translate(fieldLabels.get(field));
    showSortOptions(field);
    filterDialog.showModal();
  }

  function applyColumnFilter(event) {
    event.preventDefault();
    const selected = new Set(new FormData(filterForm).getAll("label"));
    if (selected.size === filterOptions.querySelectorAll('input[name="label"]').length) filters.delete(filterField);
    else filters.set(filterField, selected);

    if (filterField !== "flag") {
      const order = filterOrder.value;
      if (order === "default") sorting = undefined;
      if (order === "ascending" || order === "descending") sorting = { field: filterField, order };
    }
    saveFilterSettings();
    filterDialog.close();
    renderProgramRows();
    if (!undergraduate) admitSync.track("summer-filter-apply", {
      field: filterField,
      filtered: filters.has(filterField),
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

  function matchingPrograms() {
    const activeFilters = [...filters];
    const programs = catalog.programs.filter((program) => activeFilters.every(([field, selected]) =>
      filterLabels(program, field).some((label) => selected.has(filterLabelKey(label)))));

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
    }
    return programs;
  }

  function renderFilterControls() {
    compactFilters.hidden = !compactLayout.matches;
    resetFilters.disabled = !filters.size && !sorting;
    for (const { field, header, button, label: labelKey } of filterControls) {
      const container = compactLayout.matches ? compactFilters : header;
      if (button.parentElement !== container) container.append(button);
      const order = sorting?.field === field ? sorting.order : undefined;
      const label = field === "flag" ? message("Flag 状态筛选", "Filter by flag status") : message(
        `${admitSync.translate(labelKey)}筛选和排序`,
        `Filter and sort by ${admitSync.translate(labelKey)}`,
      );
      button.setAttribute("aria-label", label);
      button.toggleAttribute("data-active", filters.has(field) || Boolean(order));
      if (order) header.setAttribute("aria-sort", order);
      else header.removeAttribute("aria-sort");
    }
  }

  function sourceLink(sourceId, label, { programId, application = false } = {}) {
    const source = catalog.sources[sourceId];
    const link = element("a", "", label ?? local(source.label));
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const data = programId ? { sourceId, programId } : { sourceId };
    if (!undergraduate) admitSync.trackLink(link, application ? "summer-application-click" : "summer-source-click", data);
    return link;
  }

  function readFlags() {
    try {
      const saved = JSON.parse(admitSync.readPreference(flagKey));
      return new Set(Array.isArray(saved) ? saved : []);
    } catch {
      return new Set();
    }
  }

  function makeFlag(program, name) {
    const button = element("button", "flag-button");
    button.type = "button";
    button.setAttribute("aria-label", message(`标记 ${name}`, `Flag ${name}`));

    function updateFlag() {
      const flagged = flags.has(program.id);
      button.setAttribute("aria-pressed", String(flagged));
      button.textContent = flagged ? "⚑" : "⚐";
    }

    button.addEventListener("click", () => {
      if (!flags.delete(program.id)) flags.add(program.id);
      admitSync.writePreference(flagKey, JSON.stringify([...flags]));
      if (!undergraduate) admitSync.track("summer-flag-change", { programId: program.id, flagged: flags.has(program.id) });
      if (filters.has("flag")) {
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
    const last = new Date(Math.max(...dates.map((bounds) => bounds.end)));
    return {
      start: Math.min(...dates.map((bounds) => bounds.start)),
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
    const options = monthOnly ? { year: "numeric", month: "long" } : { dateStyle: "medium" };
    return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(timestamp);
  }

  function formatDate(iso, locale = language()) {
    const bounds = dateBounds(iso);
    return calendarDate(bounds.start, !bounds.exact, "UTC", locale);
  }

  function timestampInZone(date, time, timeZone) {
    const wallTime = Date.parse(`${date}T${time}Z`);
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hourCycle: "h23",
    });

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
      const label = showYear ? message(`${undergraduate ? shortYear : year}年${month}`, `${month} ’${shortYear}`) : month;
      const column = element("col");
      const share = (percent(segment.end) - percent(segment.start)) / 100;
      const gutters = Number(index === 0) + Number(index === months.length - 1);
      column.style.width = `calc(var(--timeline-width) * ${share} + var(--track-gutter) * ${gutters})`;
      monthColumns.append(column);

      const heading = element("th", "month-heading", label);
      heading.scope = "col";
      heading.setAttribute("aria-label", calendarDate(segment.month, true));
      axis.append(heading);
    });
  }

  function syncTodayMarker() {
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
      if (undergraduate) return label + message("（约略时间，按图示日期零时计算）", " (approximate, using the chart date at midnight)");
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
    const provenance = info.provenance === "inferred"
      ? message("推断", "Inferred")
      : message("直接写明", "Stated by the organizer");
    const programId = button.closest("[data-program]")?.dataset.program;
    popoverProvenance.replaceChildren(message("来源：", "Sources: "));
    info.sources.forEach((id, index) => {
      if (index > 0) popoverProvenance.append(message("、", ", "));
      popoverProvenance.append(sourceLink(id, undefined, { programId }));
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
    const field = program.fields[fieldName];
    const summary = local(field.summary);
    const title = admitSync.translate(fieldLabels.get(fieldName));
    const labeled = fieldName !== "organizer" && fieldName !== "schoolType";
    const cell = compact ? element("div", "compact-field") : element("td", labeled ? "field-label-cell" : "");
    if (compact) cell.append(element("span", "compact-field-label", title));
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

  function timelinePoint(program, event, point, position, boundary) {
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
    const publishedZone = point.timeZone ?? event.timeZone ?? catalog.timeZone ?? "America/New_York";
    const applicantTime = publishedZone === "applicant";
    const timeZone = applicantTime ? Intl.DateTimeFormat().resolvedOptions().timeZone : publishedZone;
    const timestamp = timestampInZone(referenceDate, point.time ?? "00:00", timeZone);
    const precision = approximate ? "month" : point.time ? "exact" : "day";
    const pinId = JSON.stringify([catalogName, program.id, event.kind, nodeTitle("en-US"), referenceDate, point.time, publishedZone]);
    const marker = element("button", `timeline-point ${event.kind}`);
    marker.style.left = `${percent(position)}%`;
    marker.setAttribute("aria-label", title);
    marker.classList.toggle("is-approximate", approximate);
    return bindSourceButton(marker, {
      title,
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

  function renderEvent(program, event, lane) {
    const title = local(event.title);
    const first = dateBounds(event.start.date);
    if (!event.end) {
      const position = event.start.anchorDay === undefined
        ? (first.start + first.end) / 2
        : first.start + (event.start.anchorDay - 1) * day;
      lane.append(timelinePoint(program, event, event.start, position));
      return;
    }

    const last = dateBounds(event.end.date);
    const endPosition = event.end.anchor === "month-center" ? (last.start + last.end) / 2 : last.end;
    const period = dateSpan(pointDate(event.start), pointDate(event.end));
    const windowTitle = timelineTitle(local(program.name), title, period);
    const windowButton = element("button", `timeline-window ${event.kind}`);
    windowButton.style.left = `${percent(first.start)}%`;
    windowButton.style.width = `${percent(endPosition) - percent(first.start)}%`;
    windowButton.setAttribute("aria-label", windowTitle);
    windowButton.classList.toggle("is-approximate", !first.exact || !last.exact);
    let caption = local(event.caption ?? event.title);
    if (compactLayout.matches && event.kind === "application") caption = message("申请", "Apply");
    if (compactLayout.matches && event.kind === "decision") caption = message("放榜", "Dec.");
    windowButton.append(element("span", "bar-caption", caption));
    lane.append(bindSourceButton(windowButton, {
      title: windowTitle,
      description: local(event.description),
      provenance: event.provenance,
      sources: event.sources,
    }));
    lane.append(timelinePoint(program, event, event.start, first.start, "start"));

    for (const point of event.milestones ?? []) {
      const bounds = dateBounds(point.date);
      const marker = timelinePoint(program, event, point, (bounds.start + bounds.end) / 2);
      marker.classList.add("is-milestone");
      lane.append(marker);
    }
    lane.append(timelinePoint(program, event, event.end, endPosition, "end"));
  }

  function timelineCell(program) {
    const cell = element("td", "timeline-cell");
    cell.colSpan = months.length;
    const track = element("div", "timeline-track");
    appendMonthRules(track);
    const today = element("span", "today-rule");
    today.setAttribute("aria-hidden", "true");
    track.append(today);

    const laneCount = Math.max(...program.timeline.map((event) => event.lane ?? 0)) + 1;
    if (laneCount === 2) track.classList.add("has-two-lanes");
    for (let index = 0; index < laneCount; index += 1) {
      const lane = element("div", "timeline-lane");
      program.timeline.filter((event) => (event.lane ?? 0) === index).forEach((event) => renderEvent(program, event, lane));
      track.append(lane);
    }
    cell.append(track);
    return cell;
  }

  function officialExcerpt(intro) {
    const quote = element("blockquote", "detail-excerpt", local(intro.excerpt));
    quote.cite = catalog.sources[intro.source].url;
    return quote;
  }

  function detailSources(program) {
    const { intro, tracks } = program;
    const context = { programId: program.id };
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
    citations.append(message("申请资料见 ", "Application details from "), sourceLink(intro.applicationSource, undefined, context));
    for (const id of intro.additionalSources ?? []) {
      citations.append(message("、", ", "), sourceLink(id, undefined, context));
    }
    return citations;
  }

  function trackDetails(track) {
    const section = element("section", "track-intro");
    section.append(
      element("h4", "", local(track.name)),
      officialExcerpt(track.intro),
      element("p", "detail-application", local(track.intro.application)),
    );
    return section;
  }

  function tableColumnCount() {
    return months.length + (compactLayout.matches ? 0 : fieldNames.length + 3);
  }

  function detailsRow(program, expanded) {
    const { intro } = program;
    const row = element("tr", "program-details");
    row.id = `details-${program.id}`;
    row.hidden = !expanded;
    const cell = element("td");
    cell.colSpan = tableColumnCount();
    const content = element("div", "detail-content");
    const preparation = element("p", "detail-application", local(intro.application));
    content.append(
      element("h3", "", local(program.fullName)),
      element("p", "", local(intro.overview)),
    );
    if (intro.excerpt) content.append(officialExcerpt(intro));
    if (undergraduate) {
      const schedule = element("ul", "detail-application");
      schedule.setAttribute("aria-label", admitSync.translate("timeline"));
      for (const event of program.timeline) {
        const start = pointDate(event.start);
        const date = event.end ? dateSpan(start, pointDate(event.end)) : start;
        schedule.append(element("li", "", `${local(event.title)} · ${date}`));
      }
      content.append(schedule);
    }
    content.append(preparation);
    if (program.tracks) {
      const tracks = element("div", "detail-tracks");
      tracks.append(...program.tracks.map(trackDetails));
      content.append(tracks);
    }
    content.append(detailSources(program));
    cell.append(content);
    row.append(cell);
    return row;
  }

  function rankCell(program, index, compact) {
    const cell = compact ? element("span", "compact-program-index") : element("td", "index-cell");
    if (!undergraduate) {
      cell.textContent = index + 1;
      return cell;
    }
    const authority = program.rankSource === "us-news" ? "U.S. News" : "QS";
    cell.append(element("small", "", authority), element("br"), program.rank);
    return cell;
  }

  function programRows(program, index) {
    const name = local(program.name);
    const row = element("tr", "program-row");
    row.dataset.program = program.id;
    const details = detailsRow(program, expandedPrograms.has(program.id));
    const identity = element("div", "program-identity");
    const disclosure = element("button", "program-disclosure");
    disclosure.type = "button";
    disclosure.setAttribute("aria-label", undergraduate
      ? message(`${name} 申请详情`, `${name} admissions details`)
      : message(`${name} 项目介绍`, `${name} program details`));
    disclosure.setAttribute("aria-controls", details.id);
    disclosure.setAttribute("aria-expanded", String(!details.hidden));
    disclosure.addEventListener("click", () => {
      details.hidden = !details.hidden;
      disclosure.setAttribute("aria-expanded", String(!details.hidden));
      if (details.hidden) expandedPrograms.delete(program.id);
      else {
        expandedPrograms.add(program.id);
        if (!undergraduate) admitSync.track("summer-program-expand", { programId: program.id });
      }
    });
    const fullName = typeof program.fullName === "string" ? program.fullName : program.fullName["en-US"];
    const acronym = ` (${name})`;
    const englishName = fullName.endsWith(acronym) ? fullName.slice(0, -acronym.length) : fullName;
    const fullNameSuffix = undergraduate && englishName === name ? "" : ` (${englishName})`;
    const displayName = name + fullNameSuffix;
    const application = sourceLink(program.applySource ?? program.intro.applicationSource, "", {
      programId: program.id,
      application: true,
    });
    const nameText = element("span", "program-name-text");
    nameText.append(
      element("span", "program-short-name", name),
      element("span", "program-full-name", fullNameSuffix),
    );
    application.className = "program-name";
    application.title = displayName;
    application.setAttribute("aria-label", message(`${displayName} 申请入口（新标签页）`, `${displayName} application portal (opens in a new tab)`));
    const external = element("span", "program-external-arrow", "↗");
    external.setAttribute("aria-hidden", "true");
    application.append(nameText, external);
    identity.append(disclosure, application);

    const flag = makeFlag(program, name);
    const timeline = timelineCell(program);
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
    hidePopover();
    renderFilterControls();
    const rows = matchingPrograms().flatMap(programRows);
    if (!rows.length) {
      const row = element("tr");
      const cell = element("td", "filter-empty", admitSync.translate(undergraduate ? "universityFilterEmpty" : "filterEmpty"));
      cell.colSpan = tableColumnCount();
      row.append(cell);
      rows.push(row);
    }
    tableBody.replaceChildren(...rows);
    syncTodayMarker();
  }

  function render() {
    comparison.classList.toggle("is-compact", compactLayout.matches);
    comparison.querySelector("[data-season]").textContent = catalog.year;
    comparison.querySelector("[data-date-range]").textContent = dateSpan(calendarDate(domain.start), calendarDate(domain.end));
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
    const labelKey = undergraduate ? `university${key[0].toUpperCase()}${key.slice(1)}` : key;
    status.dataset.i18n = labelKey;
    status.textContent = admitSync.translate(labelKey);
    status.hidden = false;
  }

  async function load() {
    if (location.protocol === "file:") {
      setStatus("catalogFileError");
      return;
    }

    setStatus("catalogLoading");
    try {
      const response = await fetch(catalogUrl, { cache: "no-cache" });
      if (!response.ok) throw new Error(`Catalog request returned ${response.status}`);
      catalog = await response.json();
      subjectColors = fieldNames.includes("subject") ? subjectPalette(catalog.programs) : new Map();
      domain = timelineDomain(catalog.programs);
      months = monthSegments(domain);
      restoreFilterSettings();
      render();
    } catch (error) {
      console.error(error);
      setStatus("catalogError");
      return;
    }

    status.hidden = true;
    notes.hidden = false;
    comparison.hidden = false;
    compactLayout.addEventListener("change", render);
    window.addEventListener("admitsync:language", render);
    window.addEventListener("focus", syncTodayMarker);
    window.setInterval(syncTodayMarker, 60_000);
  }

  filterForm.addEventListener("submit", applyColumnFilter);
  resetFilters.addEventListener("click", () => {
    filters.clear();
    sorting = undefined;
    saveFilterSettings();
    renderProgramRows();
    if (!undergraduate) admitSync.track("summer-filter-reset");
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

  load();
})();
