"use strict";

(() => {
  const scriptUrl = document.currentScript.src;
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

  function showContributors(contributors) {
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
    showStatus(profiles.size > 0 ? null : "aboutContributorsEmpty");
  }

  async function contributorSnapshot() {
    const response = await fetch(new URL("../data/contributors.json", scriptUrl), { cache: "no-cache" });
    if (!response.ok) throw new Error(`Contributor data returned ${response.status}`);
    const profiles = await response.json();
    if (!Array.isArray(profiles)) throw new Error("Contributor data must be an array");
    return profiles.filter((profile) => profile && typeof profile === "object");
  }

  async function load() {
    try {
      showContributors(await contributorSnapshot());
    } catch {
      showStatus("aboutContributorsError");
    }
  }

  load();
})();
