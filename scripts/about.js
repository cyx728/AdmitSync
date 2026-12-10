"use strict";

(() => {
  const endpoint = "https://api.github.com/repos/cyx728/AdmitSync/stats/contributors";
  const list = document.querySelector("[data-contributors]");
  const status = document.querySelector("[data-contributor-status]");

  function showStatus(key) {
    status.hidden = !key;
    if (key) {
      status.dataset.i18n = key;
      status.textContent = admitSync.translate(key);
    }
  }

  function displayName(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function contributorCard({ login, avatar_url, html_url, name }) {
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

    const identity = document.createElement("span");
    identity.className = "contributor-identity";
    const alias = displayName(name);
    if (alias && alias.toLowerCase() !== login.toLowerCase()) {
      const title = document.createElement("strong");
      title.textContent = alias;
      const username = document.createElement("span");
      username.className = "contributor-login";
      username.textContent = `(${login})`;
      identity.append(title, username);
    } else {
      identity.textContent = login;
    }
    link.append(avatar, identity);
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
    try {
      for (const delay of [0, 1_000, 2_000]) {
        if (delay) await new Promise((resolve) => window.setTimeout(resolve, delay));

        const response = await fetch(endpoint, {
          headers: { Accept: "application/vnd.github+json" },
          credentials: "omit",
          signal: controller.signal,
        });
        // GitHub returns 202 while it computes statistics for the default branch.
        if (response.status === 202) continue;
        if (response.status === 204) return [];
        if (!response.ok) throw new Error(`GitHub contributors request returned ${response.status}`);

        const activity = await response.json();
        if (!Array.isArray(activity)) throw new Error("GitHub contributor statistics must be an array");
        return activity
          .filter((entry) => entry?.author && entry.total > 0)
          .sort((a, b) => b.total - a.total)
          .map(({ author }) => author);
      }
      throw new Error("GitHub contributor statistics are still being computed");
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function contributorSnapshot() {
    const response = await fetch("../data/contributors.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Contributor snapshot returned ${response.status}`);
    const profiles = await response.json();
    if (!Array.isArray(profiles)) throw new Error("Contributor snapshot must be an array");
    return profiles.filter((profile) => profile && typeof profile === "object");
  }

  async function withDisplayNames(contributors, snapshot) {
    const knownNames = new Map(snapshot.map(({ login, name }) => [login, displayName(name)]));
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3_000);
    try {
      return await Promise.all(contributors.map(async (contributor) => {
        const { login } = contributor;
        const name = displayName(contributor.name) || knownNames.get(login);
        if (name) return { ...contributor, name };
        if (typeof login !== "string" || !/^[a-z0-9-]+$/i.test(login)) return contributor;

        try {
          const response = await fetch(`https://api.github.com/users/${login}`, {
            headers: { Accept: "application/vnd.github+json" },
            credentials: "omit",
            signal: controller.signal,
          });
          if (!response.ok) return contributor;
          const profile = await response.json();
          return { ...contributor, name: displayName(profile.name) };
        } catch {
          return contributor;
        }
      }));
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function load() {
    const saved = contributorSnapshot().catch(() => null);
    try {
      const contributors = await githubContributors();
      showContributors(await withDisplayNames(contributors, (await saved) ?? []));
    } catch {
      const snapshot = await saved;
      if (snapshot) showContributors(snapshot, "aboutContributorsSnapshot");
      else showStatus("aboutContributorsError");
    }
  }

  load();
})();
