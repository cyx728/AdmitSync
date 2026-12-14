"use strict";

const admitCountdowns = (() => {
  const storageKey = "admitsync:pinned-countdowns";
  const changeEvent = "admitsync:countdowns";
  const limit = 5;
  const pad = (part) => String(part).padStart(2, "0");
  let sessionPins;

  function read() {
    if (sessionPins) return sessionPins;
    try {
      const saved = JSON.parse(admitSync.readPreference(storageKey));
      if (Array.isArray(saved)) {
        const unique = new Map();
        for (const pin of saved) {
          if (typeof pin?.id === "string" && Number.isFinite(pin.timestamp) &&
              typeof pin.title?.["zh-CN"] === "string" && typeof pin.title?.["en-US"] === "string") {
            unique.set(pin.id, pin);
          }
        }
        // Two devices can each have five pins. Keep all of them after a merge.
        return [...unique.values()];
      }
    } catch {
      // Local storage may be unavailable for this page.
    }
    return [];
  }

  function save(pins) {
    try {
      if (window.flynSync) window.flynSync.write(storageKey, JSON.stringify(pins));
      else localStorage.setItem(storageKey, JSON.stringify(pins));
      sessionPins = undefined;
    } catch {
      sessionPins = pins;
    }
    window.dispatchEvent(new Event(changeEvent));
  }

  function remove(id) {
    save(read().filter((pin) => pin.id !== id));
  }

  function toggle(pin) {
    const pins = read();
    if (pins.some(({ id }) => id === pin.id)) {
      save(pins.filter(({ id }) => id !== pin.id));
    } else if (pins.length < limit) {
      save([...pins, pin]);
    }
  }

  function subscribe(listener) {
    window.addEventListener(changeEvent, listener);
    window.addEventListener("storage", (event) => {
      if (event.key === storageKey || event.key === null) listener();
    });
  }

  const panel = document.querySelector("[data-pinned-countdowns]");
  if (panel) {
    const heading = panel.querySelector("h2");
    const list = panel.querySelector("ul");
    const isChinese = () => document.documentElement.lang === "zh-CN";
    let clocks = [];
    let timer;

    function updateClocks() {
      const now = Date.now();
      for (const { pin, direction, value } of clocks) {
        const remaining = pin.timestamp - now;
        const difference = Math.abs(remaining);
        const seconds = remaining >= 0 ? Math.ceil(remaining / 1_000) : Math.floor(-remaining / 1_000);
        const days = Math.floor(seconds / 86_400);
        const hours = Math.floor(seconds / 3_600) % 24;
        const minutes = Math.floor(seconds / 60) % 60;
        direction.textContent = remaining < 0 ? (isChinese() ? "已过去" : "Elapsed") : (isChinese() ? "还有" : "Remaining");
        value.textContent = `${pad(days)} d ${pad(hours)} h ${pad(minutes)} m ${pad(seconds % 60)} s`;
        value.dataset.urgency = difference < 3 * 86_400_000 ? "red" : difference < 7 * 86_400_000 ? "yellow" : "normal";
      }
    }

    function render() {
      const pins = read();
      heading.textContent = isChinese() ? "固定倒计时" : "Pinned countdowns";
      clocks = pins.map((pin) => {
        const item = document.createElement("li");
        const content = document.createElement("div");
        const title = document.createElement("p");
        title.className = "pinned-countdown-title";
        title.textContent = pin.title[document.documentElement.lang];
        const reading = document.createElement("p");
        reading.className = "pinned-countdown-reading";
        const direction = document.createElement("span");
        const value = document.createElement("span");
        value.className = "pinned-countdown-value";
        reading.append(direction, value);
        content.append(title, reading);
        if (pin.precision !== "exact") {
          const note = document.createElement("p");
          note.className = "pinned-countdown-note";
          note.textContent = pin.precision === "month"
            ? (isChinese() ? "按图示日期零时估算" : "Estimated at midnight on the chart date")
            : (isChinese() ? "按当地日期零时估算" : "Estimated at midnight on the local date");
          content.append(note);
        }

        const button = document.createElement("button");
        button.type = "button";
        button.className = "pinned-countdown-remove";
        button.textContent = "×";
        button.setAttribute("aria-label", isChinese() ? `取消固定 ${title.textContent}` : `Unpin ${title.textContent}`);
        button.addEventListener("click", () => {
          const position = [...list.children].indexOf(item);
          remove(pin.id);
          const buttons = list.querySelectorAll("button");
          const next = buttons[Math.min(position, buttons.length - 1)];
          (next ?? document.getElementById("home-title")).focus();
        });
        item.append(content, button);
        return { pin, item, direction, value };
      });

      list.replaceChildren(...clocks.map(({ item }) => item));
      panel.hidden = clocks.length === 0;
      clearInterval(timer);
      if (clocks.length) {
        updateClocks();
        timer = setInterval(updateClocks, 1_000);
      }
    }

    subscribe(render);
    window.addEventListener("admitsync:language", render);
    render();
  }

  return { limit, read, toggle, remove, subscribe };
})();
