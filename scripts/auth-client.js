"use strict";

const flynAuth = (() => {
  const root = new URL("../", document.currentScript.src);
  const html = document.documentElement;
  const loopback = ["127.0.0.1", "localhost"].includes(location.hostname);
  const local = loopback && location.protocol === "http:";
  // A Pages preview cannot host a dynamic API. Never probe a visitor's
  // loopback address from a public site or accept endpoints from the URL.
  const hosted = location.protocol === "https:" && !location.hostname.endsWith(".github.io");
  const enabled = local || hosted;
  const bundled = document.querySelector('meta[name="flyn-local-api"][content="same-origin"]');
  const base = new URL("/api/v1/", local && !bundled ? "http://" + location.hostname + ":8787" : root);
  const link = document.createElement("a");
  link.className = "account-link";
  link.hidden = true;
  const avatar = document.createElement("img");
  avatar.alt = "";
  const menu = document.createElement("div");
  menu.className = "account-menu";
  const card = document.createElement("div");
  card.className = "account-peek";
  card.hidden = true;
  card.id = "account-peek";
  card.innerHTML = '<div class="peek-paper"><a class="peek-profile"><img alt=""><span><strong></strong><small></small></span><b aria-hidden="true">›</b></a>' +
    '<div class="peek-counts"></div><button class="peek-logout" type="button"></button><small role="alert" hidden></small></div>';
  menu.append(link, card);
  const signOut = card.querySelector("button");
  const logoutError = card.querySelector("[role=alert]");
  link.setAttribute("aria-controls",card.id);
  const copy = (zh,en) => html.lang.startsWith("en") ? en : zh;
  function summary() {
    if (!user || card.hidden) return;
    const counts = flynModel.counts(window.flynSync?.data || {});
    card.querySelector("strong").textContent = user.username;
    card.querySelector("small").textContent = copy("我的申请 · 共 " + counts.total + " 项", "My applications · " + counts.total + " saved");
    card.querySelector("img").src = user.avatar;
    card.querySelector("a").href = link.href;
    signOut.textContent = copy("退出登录","Log out");
    card.querySelector(".peek-counts").replaceChildren(...[
      [copy("院校","Schools"),counts.universities], [copy("夏校","Summer"),counts.summer],
      [copy("倒计时","Timers"),counts.countdowns], [copy("偏好与筛选","Settings"),counts.preferences+counts.filters],
    ].map(([name,value])=>{
      const cell = document.createElement("span"), number = document.createElement("b");
      number.textContent = value;
      cell.append(number,name);
      return cell;
    }));
  }
  function expand(open) {
    card.hidden = !user || !open;
    link.setAttribute("aria-expanded",String(!card.hidden));
    if (!card.hidden) summary();
    else {
      card.querySelector("strong").textContent = "";
      card.querySelector("small").textContent = "";
      card.querySelector("img").removeAttribute("src");
      card.querySelector(".peek-counts").replaceChildren();
      logoutError.hidden = true;
    }
  }
  menu.onpointerenter = e => { if (e.pointerType === "mouse") expand(true); };
  menu.onpointerleave = () => { if (!menu.contains(document.activeElement)) expand(false); };
  menu.onfocusin = () => expand(true);
  menu.onfocusout = e => { if (!menu.contains(e.relatedTarget)) expand(false); };
  menu.onkeydown = e => {
    if (e.key === "Escape") { link.focus(); expand(false); }
    if (e.key === "ArrowDown" && user) { e.preventDefault(); expand(true); card.querySelector("a").focus(); }
  };
  signOut.onclick = async () => {
    if (signOut.disabled || !user) return;
    const id = user.id;
    signOut.disabled = true;
    try {
      if (["pending","syncing"].includes(window.flynSync?.status)) await window.flynSync.sync();
      if (user?.id !== id) return;
      await submit("logout",{});
      location.replace(new URL("pages/verification.html",root));
    } catch {
      logoutError.textContent = copy("退出失败，请检查网络后重试。","Could not log out. Check your connection.");
      logoutError.hidden = false;
    } finally { signOut.disabled = false; }
  };
  window.addEventListener("flyn:sync",summary);
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>';
  let environment = "pending", user = null, pending, timer, revision = 0, failures = 0;
  let features = {};
  let events, watching;

  function paint() {
    const en = html.lang.startsWith("en");
    const label = user ? (en ? "My applications · " : "我的申请 · ") + user.username : admitSync.translate("login");
    link.href = new URL(user ? "pages/flags.html" : "pages/verification.html", root);
    const nav = document.querySelector('#main-nav [data-i18n="navFlags"]');
    if (nav) nav.hidden = Boolean(user);
    link.title = user ? "" : label;
    link.setAttribute("aria-label", label);
    link.hidden = !showEntry();
    menu.hidden = link.hidden;
    if (user) avatar.src = user.avatar;
    else avatar.removeAttribute("src");
    link.replaceChildren(user ? avatar : icon);
    if (!user) expand(false);
    else summary();
  }

  function available() {
    return environment === "test" || environment === "production";
  }

  // The sign-in route must stay reachable while an HTTPS session is being
  // checked. Forms, session data and admin controls still require a valid API.
  function showEntry() {
    return hosted || available();
  }

  function stopWatching() {
    events?.close();
    events = watching = null;
  }

  function watch() {
    const id = available() && features.syncEvents && window.EventSource && !document.hidden && user?.id;
    if (id && id === watching) return;
    stopWatching();
    if (!id) return;
    watching = id;
    const source = new EventSource(new URL("sync/events", base), { withCredentials: true });
    events = source;
    source.onmessage = event => {
      if (source !== events || id !== user?.id) return;
      if (event.data === "session") {
        stopWatching();
        probe();
        return;
      }
      window.dispatchEvent(new CustomEvent("flyn:change", { detail: event.data }));
    };
    // EventSource reconnects after network failures. A closed stream (e.g.
    // an expired session) falls back to the normal authenticated sync loop.
    source.onerror = () => {
      if (source === events && source.readyState === EventSource.CLOSED) stopWatching();
    };
  }

  function update(mode, profile, capabilities = features) {
    if (mode === environment && user && profile?.id === user.id &&
        profile.profileRevision < user.profileRevision) profile = user;
    const changed = mode !== environment || JSON.stringify(user) !== JSON.stringify(profile) ||
      JSON.stringify(capabilities) !== JSON.stringify(features);
    if (!changed) return;
    features = capabilities;
    environment = mode;
    html.dataset.backend = mode;
    user = profile;
    watch();
    paint();
    window.dispatchEvent(new Event("flyn:auth"));
  }

  // Device-wide email cooldown comes from the server, including on reload.
  // Per-address and SMS cooldowns stay on their respective forms.
  let emailUntil = 0;
  async function request(path, body) {
    const controller = new AbortController();
    const discovery = path === "health" || path === "me" || path.startsWith("me?");
    const timeout = setTimeout(() => controller.abort(), path === "auth/code" ? 30000 : body || discovery ? 15000 : 3000);
    try {
      const response = await fetch(new URL(path, base), {
        ...(discovery && { priority: "high" }),
        ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
        credentials: "include", cache: "no-store", redirect: "error", signal: controller.signal,
      });
      const data = await response.json();
      const wait = path === "auth/code" && body?.channel === "email" && response.ok
        ? data.retryAfter : data.emailRetryAfter;
      if (Number.isFinite(wait) && wait > 0) emailUntil = Math.max(emailUntil, Date.now() + wait * 1000);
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
        let state;
        const known = user;
        if (environment === health.environment && Number.isSafeInteger(known?.profileRevision)) {
          state = await request("me?profileRevision=" + known.profileRevision);
          if (state.userId === known.id) state = { user: { ...known, invitations: state.invitations } };
        }
        // Another tab may have signed into an account at the same revision.
        if (!state || state.userId) state = await request("me");
        if (state.user !== null && !state.user?.id) throw new Error("unavailable");
        failures = 0;
        if (revision === starting) update(health.environment, state.user, health.features ?? {});
      } catch {
        failures = Math.min(failures + 1, 5);
        if (revision === starting) update("offline", null);
      } finally {
        pending = null;
        const retry = local ? 8000 : Math.min(30000, 1000 * 2 ** failures);
        if (!document.hidden) timer = setTimeout(probe, available() ? 30000 : retry);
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

  // This script is deferred. Start before the heavier page modules finish,
  // but let flynAuth be assigned before the first auth event can fire.
  document.querySelector(".mast-tools")?.append(menu);
  html.dataset.backend = environment;
  paint();
  queueMicrotask(probe);
  document.addEventListener("visibilitychange", () => {
    watch();
    if (document.hidden) clearTimeout(timer);
    else probe();
  });
  window.addEventListener("pagehide", stopWatching);
  window.addEventListener("pageshow", event => { if (event.persisted) { watch(); probe(); } });
  window.addEventListener("online", probe);
  window.addEventListener("admitsync:language", paint);
  async function syncRequest(version, payload) {
    if (!user || !available()) throw new Error("authentication_required");
    if (payload) return request("sync", payload);
    const current = user;
    const query = new URLSearchParams();
    if (version !== null) query.set("since", version);
    if (Number.isSafeInteger(current.profileRevision)) query.set("profileRevision", current.profileRevision);
    const result = await request("sync" + (query.size ? "?" + query : ""));
    if (current === user && current.id === result.userId) {
      if (result.profile?.id === current.id) update(environment, result.profile);
      else if (Number.isInteger(result.invitations) && result.invitations !== current.invitations) {
        update(environment, { ...user, invitations: result.invitations });
      }
    }
    return result;
  }
  return { available, showEntry, probe, submit, syncRequest,
    get emailUntil() { return emailUntil; },
    get adminUrl() { return user?.role === "admin" ? new URL("admin/", base).href : null; },
    friends: payload => request("friends", payload),
    get phoneRegistration() { return features.phoneRegistration === true && features.phoneOtp === true; },
    get phoneOtp() { return features.phoneOtp !== false; },
    consoleCode(channel) { return environment === "test" && (channel === "phone" || !features.emailDelivery || features.emailDelivery === "console"); },
    get coverUrl() { return user?.coverVersion ? new URL("me/cover?v=" + encodeURIComponent(user.coverVersion), base).href : null; },
    get user() { return user; }, get environment() { return environment; } };
})();
