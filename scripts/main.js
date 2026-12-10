"use strict";

const admitSync = (() => {
  const umamiWebsiteId = "19d031b3-4f67-4fec-a6a4-0bfa95752f71";
  const analyticsEnabled = Boolean(umamiWebsiteId)
    && location.origin === "https://cyx728.github.io"
    && location.pathname.startsWith("/AdmitSync/")
    && navigator.doNotTrack !== "1"
    && navigator.globalPrivacyControl !== true;

  const translations = {
    "zh-CN": {
      navigation: "主导航",
      language: "语言",
      home: "主页",
      undergraduate: "美国本科",
      undergraduateTitle: "美国本科 | AdmitSync",
      undergraduateStatus: "美国本科申请时间线正在开发中。",
      inDevelopment: "开发中",
      summer: "美国夏校",
      summerTitle: "美国夏校 | AdmitSync",
      summerIntro: "美国夏校通常在秋冬开放申请，春季公布录取结果，暑期开展活动。选项目时，可先核对年级、先修课和国际生适用的截止日。",
      about: "关于",
      aboutTitle: "关于 | AdmitSync",
      aboutHeading: "关于 AdmitSync",
      aboutPurpose: "AdmitSync 面向国际申请者整理本科和夏校信息，把各项目的关键日期放在同一条时间线上，方便比较日程、发现时间冲突并核对申请要求。",
      aboutTimelineHeading: "申请时间线",
      aboutTimeline: "美国夏校板块收录 60 个 2027 年项目，可对照申请、放榜与活动日期。表头支持筛选和排序，展开项目行可阅读双语介绍，点击项目名称可前往官方申请入口。美国本科板块正在开发中。",
      aboutComparison: "每个时间节点显示项目本地时间、浏览器本地时间和距离该时刻的时间差。感兴趣的项目可以用 Flag 标记，标记保存在当前浏览器。",
      aboutSourcesHeading: "数据与出处",
      aboutSources: "日期和项目说明来自主办方公布的材料。时间线保留原始日期精度，并在浮窗里提供出处。基于资料整理得出的项目分类或申请难度会标注为推断。",
      aboutProject: "AdmitSync 是可直接托管在 GitHub Pages 的静态站点。项目数据以 JSON 保存，与页面和应用脚本一起维护。",
      aboutAnalyticsHeading: "访问统计",
      aboutAnalytics: "正式站点使用 Umami Cloud 统计页面访问和关键操作。点击事件使用项目编号等固定字段，统计脚本不使用 Cookie。",
      aboutAnalyticsPrivacy: "Umami 隐私政策",
      aboutRepositoryLink: "查看项目仓库",
      aboutContributorsHeading: "贡献者",
      aboutContributorsLoading: "正在读取 GitHub 贡献者名单…",
      aboutContributorsSnapshot: "暂时无法连接 GitHub，当前显示最近核验的名单。",
      aboutContributorsEmpty: "GitHub 暂无可显示的贡献者账号。",
      aboutContributorsError: "暂时无法读取名单，可以到 GitHub 查看贡献记录。",
      aboutContributorsLink: "查看 GitHub 贡献记录",
      login: "登录",
      loginTitle: "登录 | AdmitSync",
      loginStatus: "AdmitSync 当前开放浏览，标记保存在此浏览器中。",
      seasonTimeline: "申请时间线",
      application: "申请",
      decision: "放榜",
      session: "活动",
      approximate: "月份或约略日期",
      today: "今天",
      index: "序号",
      program: "项目名称",
      organizer: "承办组织",
      format: "项目类型",
      subject: "学科类型",
      difficulty: "申请难度",
      timeline: "时间线",
      timelineControls: "点按 ▸ 展开项目介绍，点按带 ↗ 的项目名称打开申请页。表头的筛选键可筛选和排序。",
      timelineHelp: "悬停或点按可查看出处，时间节点同时显示时间差。Flag 标记保存在本浏览器。",
      filterLabels: "要显示的标签",
      selectAllLabels: "全选",
      selectNoLabels: "全不选",
      sortLabel: "排序",
      sortDefault: "恢复目录顺序",
      sortKeep: "保留当前排序",
      sortAscending: "A–Z（中文按拼音）",
      sortDescending: "Z–A（中文按拼音）",
      sortSubjectAscending: "按主学科 A–Z",
      sortSubjectDescending: "按主学科 Z–A",
      sortDifficultyAscending: "难度从低到高",
      sortDifficultyDescending: "难度从高到低",
      filterCancel: "取消",
      filterApply: "应用",
      filterReset: "重置筛选",
      filterEmpty: "没有符合筛选条件的项目。可调整表头筛选。",
      noScript: "请启用 JavaScript 查看项目和时间线。",
      catalogLoading: "正在读取夏校数据…",
      catalogError: "夏校数据读取失败，请刷新页面重试。",
      catalogFileError: "请通过 GitHub Pages 或本地静态服务器打开此页面，以读取夏校数据。",
      closeSource: "关闭来源详情",
    },
    "en-US": {
      navigation: "Primary navigation",
      language: "Language",
      home: "Home",
      undergraduate: "U.S. Undergraduate",
      undergraduateTitle: "U.S. Undergraduate | AdmitSync",
      undergraduateStatus: "The U.S. undergraduate application timeline is in development.",
      inDevelopment: "In development",
      summer: "U.S. Summer Programs",
      summerTitle: "U.S. Summer Programs | AdmitSync",
      summerIntro: "U.S. summer programs typically open applications in fall or winter, release decisions in spring, and hold sessions in summer. Check grade eligibility, coursework requirements, and the deadline for international applicants.",
      about: "About",
      aboutTitle: "About | AdmitSync",
      aboutHeading: "About AdmitSync",
      aboutPurpose: "AdmitSync organizes undergraduate and summer program information for international applicants. Its timelines make it easier to compare schedules, spot conflicts, and check requirements with organizers.",
      aboutTimelineHeading: "Application timelines",
      aboutTimeline: "The U.S. summer program section lists 60 programs for 2027. Compare application, decision and session dates, and use the column filters to narrow the list. Expand a row for bilingual program details or select the program name to visit its application portal. The U.S. undergraduate section is in development.",
      aboutComparison: "Each timeline point shows the program’s local time, the browser’s local time, and how far away the event is. Use Flag to mark programs of interest. Flags are stored in the current browser.",
      aboutSourcesHeading: "Data and sources",
      aboutSources: "Dates and program descriptions come from materials published by the organizers. Timeline points preserve the precision of the published date and link to their sources. Program categories and selectivity ratings inferred from those materials are marked as such.",
      aboutProject: "AdmitSync is a static site that can be hosted directly on GitHub Pages. Program data lives in JSON alongside the pages and scripts.",
      aboutAnalyticsHeading: "Site analytics",
      aboutAnalytics: "The public site uses Umami Cloud to count page views and selected interactions. Click events use fixed fields such as program IDs. The tracker does not use cookies.",
      aboutAnalyticsPrivacy: "Umami privacy policy",
      aboutRepositoryLink: "View the project repository",
      aboutContributorsHeading: "Contributors",
      aboutContributorsLoading: "Loading GitHub contributors…",
      aboutContributorsSnapshot: "GitHub is temporarily unavailable. The most recently verified list is shown.",
      aboutContributorsEmpty: "GitHub has no contributor accounts to display yet.",
      aboutContributorsError: "The list could not be loaded. You can check the contribution history on GitHub.",
      aboutContributorsLink: "View contribution history on GitHub",
      login: "Log in",
      loginTitle: "Log in | AdmitSync",
      loginStatus: "AdmitSync is open to browse. Flags are stored in this browser.",
      seasonTimeline: "application timeline",
      application: "Applications",
      decision: "Decisions",
      session: "Sessions",
      approximate: "Month or approximate date",
      today: "Today",
      index: "No.",
      program: "Program",
      organizer: "Organizer",
      format: "Type",
      subject: "Subject",
      difficulty: "Difficulty",
      timeline: "Timeline",
      timelineControls: "Select ▸ to expand program details. Select a program name with ↗ to open its application page. Use the column filters to filter and sort programs.",
      timelineHelp: "Hover or tap to see the source. Timeline points also show the time difference. Flags are saved in this browser.",
      filterLabels: "Labels to show",
      selectAllLabels: "Select all",
      selectNoLabels: "Deselect all",
      sortLabel: "Sort",
      sortDefault: "Restore catalog order",
      sortKeep: "Keep current order",
      sortAscending: "A–Z",
      sortDescending: "Z–A",
      sortSubjectAscending: "Primary subject A–Z",
      sortSubjectDescending: "Primary subject Z–A",
      sortDifficultyAscending: "Difficulty: low to high",
      sortDifficultyDescending: "Difficulty: high to low",
      filterCancel: "Cancel",
      filterApply: "Apply",
      filterReset: "Reset filters",
      filterEmpty: "No programs match. Adjust the column filters to see more programs.",
      noScript: "Enable JavaScript to view programs and the timeline.",
      catalogLoading: "Loading summer program data…",
      catalogError: "The summer program data could not be loaded. Reload the page to try again.",
      catalogFileError: "Open this page through GitHub Pages or a local static server to load the summer program data.",
      closeSource: "Close source details",
    },
  };

  const languageKey = "admitsync:language";
  const defaultLanguage = "zh-CN";
  const siteLinks = Array.from(document.querySelectorAll("[data-site-link]"), (link) => ({
    link,
    href: link.getAttribute("href"),
  }));

  function loadAnalytics() {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cloud.umami.is/script.js";
    script.dataset.websiteId = umamiWebsiteId;
    script.dataset.excludeSearch = "true";
    script.dataset.excludeHash = "true";
    document.head.append(script);
  }

  async function track(name, data) {
    if (!analyticsEnabled) return;
    try {
      await window.umami?.track(name, data);
    } catch {
      // Analytics failures must not affect site interactions.
    }
  }

  function trackLink(link, name, data) {
    if (!analyticsEnabled) return;
    link.addEventListener("click", () => track(name, data));
    link.addEventListener("auxclick", (event) => {
      if (event.button === 1) track(name, data);
    });
  }

  function readPreference(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writePreference(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // The page can still be used when the browser blocks storage.
    }
  }

  function supportedLanguage(language) {
    return language && Object.hasOwn(translations, language) ? language : null;
  }

  function translate(key) {
    return translations[document.documentElement.lang][key];
  }

  function applyLanguage(language) {
    const labels = translations[language];
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = labels[node.dataset.i18n];
    });
    document.querySelectorAll("[data-i18n-label]").forEach((node) => {
      node.setAttribute("aria-label", labels[node.dataset.i18nLabel]);
    });
    document.querySelectorAll("[data-language]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
    });

    // Separate local HTML files can have separate storage in some browsers.
    for (const { link, href } of siteLinks) {
      link.setAttribute("href", location.protocol === "file:" ? `${href}?lang=${language}` : href);
    }
    window.dispatchEvent(new CustomEvent("admitsync:language", { detail: language }));
  }

  document.querySelectorAll("[data-language]").forEach((button) => {
    button.addEventListener("click", () => {
      const language = button.dataset.language;
      const changed = document.documentElement.lang !== language;
      writePreference(languageKey, language);
      if (location.protocol === "file:") {
        const url = new URL(location.href);
        url.searchParams.set("lang", language);
        // Some browsers restrict history changes on file URLs.
        try {
          history.replaceState(null, "", url);
        } catch {
          // The link parameters still carry the choice between pages.
        }
      }
      applyLanguage(language);
      if (changed) track("language-change", { language });
    });
  });

  const linkLanguage = new URLSearchParams(location.search).get("lang");
  applyLanguage(supportedLanguage(linkLanguage) || supportedLanguage(readPreference(languageKey)) || defaultLanguage);

  if (analyticsEnabled) {
    loadAnalytics();
    for (const { link, href } of siteLinks) {
      trackLink(link, "site-navigation-click", {
        destination: new URL(href, location.href).pathname,
        entry: link.classList.contains("tool-entry") ? "home-card" : "header",
      });
    }
  }

  return { readPreference, writePreference, translate, track, trackLink };
})();
