"use strict";

const flynAuth = (() => {
  const root = new URL("../", document.currentScript.src);
  const html = document.documentElement;
  const loopback = ["127.0.0.1", "localhost"].includes(location.hostname);
  const local = loopback && location.protocol === "http:";
  // A Pages preview cannot host a dynamic API. Never probe a visitor's
  // loopback address from a public site or accept endpoints from the URL.
  const enabled = local || (location.protocol === "https:" && !location.hostname.endsWith(".github.io"));
  const bundled = document.querySelector('meta[name="flyn-local-api"][content="same-origin"]');
  const base = new URL("/api/v1/", local && !bundled ? "http://" + location.hostname + ":8787" : root);
  const link = document.createElement("a");
  link.className = "account-link";
  link.hidden = true;
  const avatar = document.createElement("img");
  avatar.alt = "";
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>';
  let environment = "pending", user = null, pending, timer, revision = 0;
  let features = {};

  function paint() {
    const en = html.lang.startsWith("en");
    const label = user ? (en ? "My applications · " : "我的申请 · ") + user.username : admitSync.translate("login");
    link.href = new URL(user ? "pages/flags.html" : "pages/verification.html", root);
    const nav = document.querySelector('#main-nav [data-i18n="navFlags"]');
    if (nav) nav.hidden = Boolean(user);
    link.title = label;
    link.setAttribute("aria-label", label);
    link.hidden = !available();
    if (user) avatar.src = user.avatar;
    else avatar.removeAttribute("src");
    link.replaceChildren(user ? avatar : icon);
  }

  function available() {
    return environment === "test" || environment === "production";
  }

  function update(mode, profile, capabilities = features) {
    const changed = mode !== environment || JSON.stringify(user) !== JSON.stringify(profile) ||
      JSON.stringify(capabilities) !== JSON.stringify(features);
    features = capabilities;
    environment = mode;
    html.dataset.backend = mode;
    user = profile;
    if (!changed) return;
    paint();
    window.dispatchEvent(new Event("flyn:auth"));
  }

  async function request(path, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), path === "auth/code" ? 30000 : body ? 15000 : 3000);
    try {
      const response = await fetch(new URL(path, base), {
        ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
        credentials: "include", cache: "no-store", redirect: "error", signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw Object.assign(new Error(data.error), { retryAfter: data.retryAfter });
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function probe() {
    if (!enabled) return update("offline", null);
    if (pending) return pending;
    clearTimeout(timer);
    const starting = revision;
    pending = (async () => {
      try {
        const health = await request("health");
        if (health.service !== "flyn" || health.version !== 1 ||
            !["production", "test"].includes(health.environment) ||
            (!local && health.environment === "test")) throw new Error("unavailable");
        const state = await request("me");
        if (state.user !== null && !state.user?.id) throw new Error("unavailable");
        if (revision === starting) update(health.environment, state.user, health.features ?? {});
      } catch {
        if (revision === starting) update("offline", null);
      } finally {
        pending = null;
        if (!document.hidden) timer = setTimeout(probe, available() ? 30000 : local ? 8000 : 60000);
      }
    })();
    return pending;
  }

  async function submit(action, body) {
    if (!available()) throw new Error("unavailable");
    try {
      const data = await request("auth/" + action, body);
      if (action !== "code") {
        revision++;
        update(environment, data.user ?? null);
      }
      return data;
    } catch (error) {
      if (error instanceof TypeError || error.name === "AbortError" || error instanceof SyntaxError) {
        probe();
        throw new Error("unavailable");
      }
      throw error;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector(".mast-tools")?.append(link);
    paint();
    probe();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(timer);
    else probe();
  });
  window.addEventListener("pageshow", event => { if (event.persisted) probe(); });
  window.addEventListener("online", probe);
  window.addEventListener("admitsync:language", paint);
  function syncRequest(revision, payload) {
    if (!user || !available()) throw new Error("authentication_required");
    return request(revision === null ? "sync" : "sync?since=" + revision, payload);
  }
  return { available, probe, submit, syncRequest,
    friends: payload => request("friends", payload),
    get phoneRegistration() { return features.phoneRegistration === true && features.phoneOtp === true; },
    get phoneOtp() { return features.phoneOtp !== false; },
    consoleCode(channel) { return environment === "test" && (channel === "phone" || !features.emailDelivery || features.emailDelivery === "console"); },
    get coverUrl() { return user?.coverVersion ? new URL("me/cover?v=" + encodeURIComponent(user.coverVersion), base).href : null; },
    get user() { return user; }, get environment() { return environment; } };
})();
