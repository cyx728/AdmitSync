"use strict";

const admitSync = (() => {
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
      aboutPurpose: "AdmitSync 汇集面向国际申请者的本科和夏校信息，把申请、放榜和活动日期放在同一条时间线上，方便核对和比较。",
      aboutSources: "平台从美国夏校开始收录。项目条目附有可查证来源，便于回到承办方页面核实申请要求和日期。",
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
      timelineControls: "点按 ▸ 展开项目介绍，点按带 ↗ 的项目名称打开申请页。",
      timelineHelp: "悬停或点按可查看出处，时间节点同时显示时间差。Flag 标记保存在本浏览器。",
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
      aboutPurpose: "AdmitSync brings together undergraduate and summer program information for international applicants. Compare application windows, decision dates, and program dates on one timeline.",
      aboutSources: "The platform starts with U.S. summer programs. Program entries link to sources where you can check the organizer’s requirements and dates.",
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
      timelineControls: "Select ▸ to expand program details. Select a program name with ↗ to open its application page.",
      timelineHelp: "Hover or tap to see the source. Timeline points also show the time difference. Flags are saved in this browser.",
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
    });
  });

  const linkLanguage = new URLSearchParams(location.search).get("lang");
  applyLanguage(supportedLanguage(linkLanguage) || supportedLanguage(readPreference(languageKey)) || defaultLanguage);

  return { readPreference, writePreference, translate };
})();
