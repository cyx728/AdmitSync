"use strict";

(() => {
  const endpoint = "https://api.github.com/repos/cyx728/AdmitSync/contributors?per_page=100";
  const list = document.querySelector("[data-contributors]");
  const status = document.querySelector("[data-contributor-status]");

  function showStatus(key) {
    status.hidden = !key;
    if (key) {
      status.dataset.i18n = key;
      status.textContent = admitSync.translate(key);
    }
  }

  function contributorCard({ login, avatar_url, html_url }) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.className = "contributor-profile";
    link.href = html_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const avatar = document.createElement("img");
    avatar.src = avatar_url;
    avatar.alt = "";
    avatar.width = 40;
    avatar.height = 40;
    avatar.loading = "lazy";
    avatar.decoding = "async";
    link.append(avatar, login);
    item.append(link);
    return item;
  }

  function showContributors(contributors, statusKey) {
    const profiles = new Map();
    for (const contributor of contributors) {
      const { login, avatar_url, html_url } = contributor;
      if (typeof login !== "string" || typeof html_url !== "string" || typeof avatar_url !== "string") continue;
      if (!html_url.startsWith("https://github.com/")) continue;
      if (!avatar_url.startsWith("https://avatars.githubusercontent.com/") && !avatar_url.startsWith("https://github.com/")) continue;
      profiles.set(login, contributor);
    }

    list.replaceChildren(...Array.from(profiles.values(), contributorCard));
    list.hidden = profiles.size === 0;
    showStatus(profiles.size > 0 ? statusKey : "aboutContributorsEmpty");
  }

  async function githubContributors() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8_000);
    const contributors = [];
    try {
      let page = endpoint;
      while (page) {
        const response = await fetch(page, {
          headers: { Accept: "application/vnd.github+json" },
          credentials: "omit",
          signal: controller.signal,
        });
        if (response.status === 204) break;
        if (!response.ok) throw new Error(`GitHub contributors request returned ${response.status}`);
        contributors.push(...await response.json());
        const next = response.headers.get("Link")?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
        page = next?.startsWith("https://api.github.com/") ? next : null;
      }
      return contributors;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function load() {
    try {
      showContributors(await githubContributors());
    } catch {
      try {
        const snapshot = await fetch("../data/contributors.json");
        if (!snapshot.ok) throw new Error(`Contributor snapshot returned ${snapshot.status}`);
        showContributors(await snapshot.json(), "aboutContributorsSnapshot");
      } catch {
        showStatus("aboutContributorsError");
      }
    }
  }

  load();
})();
