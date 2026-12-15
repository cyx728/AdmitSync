// Runs before the stylesheets so a visit to another page keeps the same sky.
(() => {
  "use strict";
  const key = "admitsync:daylight";
  const periods = ["day", "sunset", "night"];
  const hours = [6, 17, 19];
  const root = document.documentElement;
  let timer, group, preference;

  function read() {
    try { return JSON.parse(window.flynSync ? window.flynSync.read(key) : localStorage.getItem(key)); }
    catch { return preference; }
  }

  function save(value) {
    preference = value;
    try {
      if (window.flynSync) window.flynSync.write(key, value ? JSON.stringify(value) : null);
      else if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch { /* The selection still works in this document. */ }
  }

  function schedule(now) {
    const next = hours.findIndex(hour => hour > now.getHours());
    const end = new Date(now);
    end.setHours(next < 0 ? hours[0] + 24 : hours[next], 0, 0, 0);
    return { period: periods[next <= 0 ? 2 : next - 1], until: +end };
  }

  function sync() {
    const now = new Date();
    const { period, until } = schedule(now);
    // A synced selection can originate in another timezone. Respect its
    // absolute expiry instead of clearing it for all devices on arrival.
    const invalidTime = window.flynSync?.active ? !(preference?.until > +now) : preference?.until !== until;
    if (preference && (!periods.includes(preference.period) || invalidTime)) save(null);
    const nextChange = preference?.until ?? until;
    const current = preference?.period || period;
    if (root.dataset.time !== current) {
      root.dataset.time = current;
      window.dispatchEvent(new CustomEvent("admitsync:time", { detail: current }));
    }
    if (group) {
      const en = root.lang.startsWith("en");
      const names = en ? ["Day", "Sunset", "Night"] : ["白天", "夕阳", "黑夜"];
      const hour = new Date(nextChange).toTimeString().slice(0, 5);
      const status = preference ? (en ? "Automatic at " : "恢复自动 ") + hour : (en ? "Automatic" : "自动");
      group.setAttribute("aria-label", (en ? "Time of day, " : "时段，") + status);
      group.querySelectorAll("input").forEach((input, i) => {
        input.checked = input.value === current;
        input.setAttribute("aria-label", names[i]);
      });
    }
    clearTimeout(timer);
    timer = setTimeout(sync, Math.min(60000, nextChange - now + 20));
  }

  function restore() {
    preference = read();
    sync();
  }
  restore();
  window.addEventListener("pageshow", restore);
  window.addEventListener("storage", event => {
    if (!event.key || event.key === key) restore();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) restore(); });
  window.addEventListener("admitsync:language", sync);
  // Build the header as soon as parsing ends, before deferred page modules
  // and their dependencies can delay DOMContentLoaded.
  function mountTools() {
    restore();
    if (group) return;
    const locale = document.querySelector(".mast .locale");
    const tools = document.createElement("div");
    tools.className = "mast-tools";
    group = document.createElement("div");
    group.className = "daylight";
    group.setAttribute("role", "radiogroup");
    const icons = [
      '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
      '<path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3.5 7.5l2 2m13 0 2-2"/>',
      '<path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/><path d="M17.5 3v5M15 5.5h5"/>'
    ];
    group.innerHTML = periods.map((period, i) =>
      '<label><input type="radio" name="daylight" value="' + period + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[i] + '</svg></label>'
    ).join("");
    // Native radio navigation can scroll a sticky header into the previous
    // chapter's snap point. Move focus without moving the document.
    group.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const radios = group.querySelectorAll("input");
      const next = radios[(periods.indexOf(event.target.value) + step + radios.length) % radios.length];
      next.focus({ preventScroll: true });
      next.click();
    });
    group.addEventListener("change", event => {
      save({ period: event.target.value, until: schedule(new Date()).until });
      sync();
    });
    locale.before(tools);
    tools.append(group, locale);
    sync();
  }
  document.addEventListener("readystatechange", mountTools, { once: true });
  document.addEventListener("DOMContentLoaded", mountTools, { once: true });
})();
