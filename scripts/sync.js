"use strict";

window.flynSync = (() => {
  const model = flynModel;
  const prefix = "admitsync:";
  const ownerKey = "flyn:sync:owner";
  const importedKey = "flyn:sync:imported";
  const keyFor = id => "flyn:sync:v1:" + id;
  let owner, timer, running, queued = false, status = "local", lastSync;
  const empty = () => ({ revision: null, base: {}, local: {} });
  let state = empty();

  function load(id) {
    return JSON.parse(localStorage.getItem(keyFor(id))) ?? empty();
  }

  function guestData() {
    const data = {};
    for (const key of model.keys) {
      const raw = localStorage.getItem(prefix + key);
      if (raw === null) continue;
      try {
        const value = model.decode(key, raw);
        if (model.flagKeys.includes(key) && !Array.isArray(value)) continue;
        if (key === model.pins && !Array.isArray(value)) continue;
        if (key === "language" && !["zh-CN", "en-US"].includes(value)) continue;
        if (key === "applicant-status" && !["all", "international", "us"].includes(value)) continue;
        Object.assign(data, model.merge({}, { [key]: value }, {}));
      } catch { /* Preserve unreadable legacy values in the original guest store. */ }
    }
    return data;
  }

  function announce(next) {
    status = next;
    window.dispatchEvent(new Event("flyn:sync"));
  }

  function refresh(oldData, newData) {
    for (const key of model.keys) {
      if (!model.same(oldData[key], newData[key])) {
        window.dispatchEvent(new StorageEvent("storage", { key: prefix + key,
          oldValue: model.encode(key, oldData[key]), newValue: model.encode(key, newData[key]) }));
      }
    }
  }

  // An authenticated device keeps its own durable working copy during a
  // network failure. A confirmed logout switches back to the guest keys.
  function activate(id) {
    const guest = guestData();
    const before = owner ? state.local : guest;
    const next = id ? load(id) : empty();
    if (id && !owner) {
      const previous = JSON.parse(localStorage.getItem(importedKey)) || {};
      next.local = model.importGuest(previous, guest, next.local);
      localStorage.setItem(keyFor(id), JSON.stringify(next));
      localStorage.setItem(importedKey, JSON.stringify(guest));
    }
    if (id) localStorage.setItem(ownerKey, id);
    else localStorage.removeItem(ownerKey);
    owner = id;
    state = next;
    lastSync = null;
    refresh(before, id ? next.local : guest);
  }

  try {
    owner = localStorage.getItem(ownerKey);
    if (owner) state = load(owner);
  } catch {
    owner = null;
  }

  function read(key) {
    const name = key.slice(prefix.length);
    return owner && model.keys.includes(name)
      ? model.encode(name, state.local[name]) : localStorage.getItem(key);
  }

  function write(key, value) {
    const name = key.slice(prefix.length);
    if (!owner || !model.keys.includes(name)) {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      return;
    }
    if (localStorage.getItem(ownerKey) !== owner) throw new Error("account_changed");
    const current = load(owner);
    const local = { ...current.local };
    if (value === null) delete local[name];
    else local[name] = model.decode(name, value);
    const next = { ...current, local: model.merge({}, local, {}) };
    try {
      localStorage.setItem(keyFor(owner), JSON.stringify(next));
      state = next;
    } catch (error) {
      announce("storage");
      throw error;
    }
    announce("pending");
    schedule(250);
  }

  const authenticated = id => id && id === owner && id === flynAuth.user?.id && localStorage.getItem(ownerKey) === id;

  function schedule(delay) {
    clearTimeout(timer);
    if (owner && !document.hidden) timer = setTimeout(sync, delay);
  }

  function apply(id, next) {
    const before = state.local;
    localStorage.setItem(keyFor(id), JSON.stringify(next));
    state = next;
    refresh(before, state.local);
  }

  async function exchange(id) {
    // Read the saved state again after each await. Edits made while a request
    // was in flight (including in another tab) must remain pending.
    for (let attempt = 0; attempt < 5 && authenticated(id); attempt++) {
      const version = load(id).revision;
      const result = await flynAuth.syncRequest(version);
      if (!authenticated(id)) return;
      if (result.userId !== id) throw new Error("account_changed");
      const current = load(id);
      if (current.revision !== version) continue;
      if (result.data) {
        // A navigation can cancel the response after the server committed.
        // Use the submitted snapshot as the base when it was accepted.
        const accepted = current.sent && result.revision === version + 1 && model.same(current.sent, result.data);
        const merged = model.merge(accepted ? current.sent : current.base, current.local, result.data, version === null);
        apply(id, { revision: result.revision, base: result.data, local: merged });
      }
      const saved = load(id);
      if (model.same(saved.local, saved.base)) return true;
      try {
        localStorage.setItem(keyFor(id), JSON.stringify({ ...saved, sent: saved.local }));
        const reply = await flynAuth.syncRequest(null, { userId: id, revision: saved.revision, data: saved.local });
        if (!authenticated(id)) return;
        if (reply.userId !== id) throw new Error("account_changed");
        const latest = load(id);
        if (latest.revision !== saved.revision) continue;
        apply(id, { revision: reply.revision, base: reply.data, local: latest.local });
        if (model.same(latest.local, reply.data)) return true;
      } catch (error) {
        if (error.message !== "sync_conflict") throw error;
      }
    }
    return false;
  }

  async function sync() {
    clearTimeout(timer);
    if (running) {
      queued = true;
      return running;
    }
    const id = owner;
    if (!id || id !== flynAuth.user?.id) return;
    announce("syncing");
    running = exchange(id).then(done => {
      if (owner !== id || !flynAuth.user) return;
      if (done) lastSync = Date.now();
      announce(done ? "synced" : "pending");
    }).catch(error => {
      if (id !== owner) return;
      announce(error.name === "QuotaExceededError" ? "storage" : "pending");
      if (["authentication_required", "account_changed"].includes(error.message)) flynAuth.probe();
    }).finally(() => {
      running = null;
      schedule(queued ? 150 : 15000);
      queued = false;
    });
    return running;
  }

  window.addEventListener("flyn:auth", () => {
    if (!flynAuth.available()) {
      clearTimeout(timer);
      announce("local");
      return;
    }
    const id = flynAuth.user?.id ?? null;
    try {
      if (owner !== id) activate(id);
      if (id) sync();
      else announce("local");
    } catch {
      announce("storage");
    }
  });

  window.addEventListener("storage", event => {
    if (event.key === ownerKey || event.key === null) {
      const id = localStorage.getItem(ownerKey);
      const before = owner ? state.local : guestData();
      owner = id;
      state = id ? load(id) : empty();
      refresh(before, id ? state.local : guestData());
      flynAuth.probe();
    } else if (owner && event.key === keyFor(owner)) {
      const before = state.local;
      state = load(owner);
      refresh(before, state.local);
      const pending = !model.same(state.local, state.base);
      announce(pending ? "pending" : "synced");
      if (pending) schedule(500);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(timer);
    else schedule(100);
  });
  window.addEventListener("online", () => schedule(100));
  // Changes can arrive during an upload. Queue a fresh read rather than
  // replacing any pending edits with the other device's snapshot.
  window.addEventListener("flyn:change", () => schedule(60));
  window.addEventListener("pageshow", event => { if (event.persisted) schedule(100); });

  return {
    read, write, sync,
    get active() { return Boolean(owner); },
    get status() { return status; },
    get lastSync() { return lastSync; },
    get data() { return owner ? state.local : {}; },
  };
})();
