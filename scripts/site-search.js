"use strict";

(() => {
  const root = new URL("../", document.currentScript.src);
  const mast = document.querySelector(".mast");
  const brand = mast.querySelector(".brand");
  const group = document.createElement("div");
  group.className = "mast-start";
  brand.before(group);
  const search = document.createElement("div");
  search.className = "site-search";
  search.setAttribute("role", "search");
  search.innerHTML = '<div class="site-query">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>' +
    '<input type="search" role="combobox" autocomplete="off" spellcheck="false" aria-autocomplete="list" ' +
    'aria-expanded="false" aria-controls="site-results" aria-keyshortcuts="Control+k Meta+k">' +
    '<button type="button" hidden>×</button></div>' +
    '<div class="site-panel" hidden><div role="status"></div><div id="site-results" role="listbox"></div></div>';
  group.append(brand, search);
  const input = search.querySelector("input");
  const closeButton = search.querySelector("button");
  const panel = search.querySelector(".site-panel");
  const status = panel.querySelector('[role="status"]');
  const list = panel.querySelector("#site-results");
  const message = (zh, en) => document.documentElement.lang === "zh-CN" ? zh : en;
  const local = value => typeof value === "string" ? value : value[document.documentElement.lang];
  const normalize = value => value.normalize("NFKD").toLowerCase()
    .replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "");
  const terms = values => values.flatMap(value => typeof value === "string" ? value : Object.values(value))
    .map(label => label.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim());
  const labels = key => [admitSync.translate(key, "zh-CN"), admitSync.translate(key, "en-US")];
  const pages = ["navUs", "navHk", "navUk", "navOther", "navSummer", "navCourses", "navFlags", "navCases", "campusMap", "community", "about", "home"];
  const regions = { us: "navUs", hk: "navHk", uk: "navUk", overseas: "navOther" };
  const paths = { home: "index.html", login: "pages/verification.html", about: "pages/about.html" };
  for (const link of mast.querySelectorAll("#main-nav a")) {
    if (!link.hash) paths[link.dataset.i18n] = link.href;
  }
  const pageTags = {
    home: ["首页", "flyn", "飞临"],
    community: ["联系我们", "支持我们", "微信", "公众号", "收款码", "contact", "support", "wechat", "flyn public outlook com"],
    navCourses: ["大学学分", "ap", "ap credit", "课程兑换", "大学课程", "university courses", "抵学分"],
    navCases: ["真实录取案例", "申请材料", "admission profiles", "college results"],
  };
  const entries = pages.map(key => ({
    title: () => admitSync.translate(key), path: paths[key],
    names: terms(labels(key)),
    tags: pageTags[key] || [],
  }));

  function quickLinks() {
    if (!flynAuth.showEntry()) return entries;
    if (flynAuth.user) return entries.map((item, index) => pages[index] !== "navFlags" ? item : {
      ...item, title: () => message("我的申请", "My applications"),
      names: [...item.names, ...terms(["我的申请", "My applications", "账号设置", "My account"])],
    });
    return entries.concat({
      title: () => admitSync.translate("login"),
      path: paths.login, names: terms([...labels("login"), "我的账号", "my account", "注册", "sign up", "重置密码", "reset password"]),
      tags: ["login", "register"],
    });
  }

  function schoolEntries({ universities }) {
    return universities.map(({ id, names, aliases = [], location, catalog }) => ({
      title: () => message(names.zh, names.en),
      detail: () => message(names.en, names.zh) + " · " + local(location),
      type: () => catalog ? admitSync.translate(regions[catalog]) : message("院校", "University"),
      names: terms([id, names, ...aliases]), tags: terms([location, ...(catalog ? labels(regions[catalog]) : [])]),
      path: "pages/university-timeline.html", params: { school: id },
    }));
  }

  function summerEntries({ programs }) {
    return programs.map(({ id, name, fullName, fields, searchTerms = [], tracks = [] }) => ({
      title: () => local(admitSync.summerName(name)),
      summerName: name,
      detail: () => local(name) === local(fullName) ? local(fields.organizer.summary) : local(fullName),
      type: () => admitSync.translate("navSummer"),
      names: terms([id, name, fullName, ...searchTerms]),
      tags: terms([...labels("navSummer"), "夏校", ...tracks.map(track => track.name),
        ...Object.values(fields).flatMap(field => [field.summary, ...field.tags])]),
      path: paths.navSummer, params: { program: id },
    }));
  }

  function subjectEntries({ subjects, institutions }, { universities }) {
    const available = new Map();
    for (const { catalog, catalogId } of universities) {
      const record = institutions[catalogId];
      if (!catalog || !record) continue;
      for (const code of [...Object.keys(record.subjectRanks ?? {}), ...(record.featuredSubjects ?? []),
        ...(record.otherRanks ?? []).map(rank => rank.subject)]) {
        if (!available.has(code)) available.set(code, new Set());
        available.get(code).add(regions[catalog]);
      }
    }
    return Object.entries(subjects).flatMap(([code, { name, aliases = [] }]) =>
      Array.from(available.get(code) ?? [], key => ({
        title: () => local(name), detail: () => admitSync.translate(key),
        type: () => message("专业排名", "Subject rankings"),
        names: terms([name, ...aliases]), tags: terms([...labels(key), "专业排名", "subject rankings"]),
        path: paths[key], params: { subject: code },
      })));
  }

  // Keep the homepage light. Reuse successful requests when retrying a partial load.
  const requests = new Map();
  function data(file) {
    if (!requests.has(file)) {
      const request = fetch(new URL("data/" + file + ".json", root)).then(response => {
        if (!response.ok) throw Error(file);
        return response.json();
      }).catch(error => {
        requests.delete(file);
        throw error;
      });
      requests.set(file, request);
    }
    return requests.get(file);
  }

  let loading = false;
  let ready = false;
  let catalog = [];
  async function load() {
    if (ready || loading || location.protocol === "file:") return;
    loading = true;
    const schools = data("university-map");
    const results = await Promise.allSettled([
      schools.then(schoolEntries),
      ...["us-summer", "us-summer-supplement"].map(file => data(file).then(summerEntries)),
      Promise.all([data("university-outcomes"), schools]).then(args => subjectEntries(...args)),
    ]);
    catalog = results.flatMap(result => result.value ?? []);
    ready = results.every(result => result.status === "fulfilled");
    loading = false;
    if (!panel.hidden) render();
  }

  function matches(query) {
    const words = query.split(/\s+/u).map(normalize).filter(Boolean);
    if (!words.length) return [];
    const full = words.join("");
    // Short acronyms like RSI should not match the middle of "university".
    const contains = (term, word) => /^[a-z]{1,3}$/.test(word)
      ? term.startsWith(word) || term.includes(" " + word)
      : term.replaceAll(" ", "").includes(word);
    return quickLinks().concat(catalog).map(item => {
      const score = item.names.some(name => name.replaceAll(" ", "") === full) ? 0
        : item.names.some(name => name.replaceAll(" ", "").startsWith(full)) ? 1
        : item.names.some(name => contains(name, full)) ? 2
        : words.every(word => item.names.some(name => contains(name, word)) || item.tags.some(tag => contains(tag, word))) ? 3 : 4;
      return { item, score };
    }).filter(hit => hit.score < 4).sort((a, b) => a.score - b.score).map(hit => hit.item);
  }

  let active = -1;
  function select(index) {
    list.children[active]?.setAttribute("aria-selected", "false");
    active = index;
    const option = list.children[index];
    if (!option) {
      input.removeAttribute("aria-activedescendant");
      return;
    }
    option.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", option.id);
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }

  function option(item, index) {
    const link = document.createElement("a");
    const url = new URL(item.path, root);
    for (const [key, value] of Object.entries(item.params ?? {})) url.searchParams.set(key, value);
    url.searchParams.set("lang", document.documentElement.lang);
    link.href = url;
    link.id = "site-result-" + index;
    link.tabIndex = -1;
    link.setAttribute("role", "option");
    link.setAttribute("aria-selected", "false");
    const title = document.createElement("strong");
    title.textContent = item.title();
    if (item.summerName) admitSync.styleSummerName(title, item.summerName);
    const type = document.createElement("span");
    type.textContent = item.type?.() ?? message("页面", "Page");
    link.append(title, type);
    if (item.detail) {
      const detail = document.createElement("small");
      detail.textContent = item.detail();
      link.append(detail);
    }
    return link;
  }

  function render() {
    const query = input.value.trim();
    const items = query ? matches(query) : quickLinks();
    status.textContent = !query ? message("快速访问", "Quick links")
      : loading ? message("正在搜索…", "Searching…")
      : !ready ? message("部分数据未加载，重新打开搜索可重试", "Some data is unavailable. Reopen search to retry.")
      : items.length ? message(items.length + " 个结果", items.length + " results")
      : message("未找到结果，试试其他名称或缩写", "No results. Try another name or abbreviation.");
    list.replaceChildren(...items.map(option));
    list.scrollTop = 0;
    select(query && items.length ? 0 : -1);
  }

  function translate() {
    const label = message("全站搜索", "Search");
    input.placeholder = label;
    input.setAttribute("aria-label", message("搜索院校、夏校、专业和页面", "Search universities, summer programs, subjects and pages"));
    list.setAttribute("aria-label", message("搜索结果", "Search results"));
    closeButton.setAttribute("aria-label", message("关闭搜索", "Close search"));
  }

  function open() {
    if (!panel.hidden) return;
    if (mast.querySelector(".menu").getAttribute("aria-expanded") === "true") mast.querySelector(".menu").click();
    panel.hidden = closeButton.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.placeholder = input.getAttribute("aria-label");
    load();
    render();
  }

  function close() {
    panel.hidden = closeButton.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    input.value = "";
    translate();
  }

  translate();
  input.addEventListener("focus", open);
  input.addEventListener("click", open);
  input.addEventListener("input", render);
  input.addEventListener("keydown", event => {
    if (event.isComposing) return;
    const count = list.children.length;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      input.blur();
    } else if (count && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      select(event.key === "ArrowDown" ? (active + 1) % count : active <= 0 ? count - 1 : active - 1);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      list.children[active].click();
    }
  });
  list.addEventListener("mousedown", event => event.preventDefault());
  list.addEventListener("click", close);
  closeButton.addEventListener("click", close);
  search.addEventListener("focusout", event => {
    if (!search.contains(event.relatedTarget)) close();
  });
  document.addEventListener("pointerdown", event => {
    if (!panel.hidden && !search.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (event.isComposing || event.defaultPrevented || document.querySelector("dialog[open]")) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      input.focus({ preventScroll: true });
      input.select();
    }
  });
  window.addEventListener("admitsync:language", close);
  window.addEventListener("flyn:auth", () => { if (!panel.hidden) render(); });
  window.addEventListener("pageshow", event => { if (event.persisted) close(); });
})();
