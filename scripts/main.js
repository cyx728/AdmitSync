"use strict";

const admitSync = (() => {
  const umamiWebsiteId = "19d031b3-4f67-4fec-a6a4-0bfa95752f71";
  const analyticsEnabled = Boolean(umamiWebsiteId)
    && location.origin === "https://cyx728.github.io"
    && location.pathname.startsWith("/AdmitSync/")
    && navigator.doNotTrack !== "1"
    && navigator.globalPrivacyControl !== true;

  const translations = admitSyncLanguages;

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
    return ["zh-CN", "en-US"].includes(language) ? language : null;
  }

  function translate(key, language = document.documentElement.lang) {
    return translations[language][key];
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

    for (const { link, href } of siteLinks) {
      const url = new URL(href, location.href);
      url.searchParams.set("lang", language);
      link.setAttribute("href", url.href);
    }
    document.querySelectorAll("[data-i18n-meta]").forEach((node) => {
      node.content = labels[node.dataset.i18nMeta];
    });
    document.querySelectorAll("[data-school-name]").forEach((node) => {
      node.textContent = schoolName(node.dataset.schoolName);
    });
    window.dispatchEvent(new CustomEvent("admitsync:language", { detail: language }));
  }

  document.querySelectorAll("[data-language]").forEach((button) => {
    button.addEventListener("click", () => {
      const language = button.dataset.language;
      const changed = document.documentElement.lang !== language;
      writePreference(languageKey, language);
      if (location.protocol === "file:" || new URLSearchParams(location.search).has("lang")) {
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

  function schoolName(id, fallback, language = document.documentElement.lang) {
    const record = admitSyncUniversities[id];
    if (!record) return typeof fallback === "string" ? fallback : fallback?.[language] ?? "";
    return record[language] + (record.abbreviation ? ` (${record.abbreviation})` : "");
  }

  window.addEventListener("storage", (event) => {
    if (event.key === languageKey && supportedLanguage(event.newValue)) applyLanguage(event.newValue);
  });
  window.addEventListener("pageshow", (event) => {
    const saved = supportedLanguage(readPreference(languageKey));
    if (event.persisted && saved) applyLanguage(saved);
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

  return { readPreference, writePreference, translate, schoolName, track, trackLink };
})();
