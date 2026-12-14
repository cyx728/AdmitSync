"use strict";

// Values have the same shapes as the existing admitsync:* keys, without the
// prefix or double JSON encoding. The wordmark rotation is device-local.
const flynModel = (() => {
  const schools = ["undergraduate", "hk-undergraduate", "uk-undergraduate", "overseas-undergraduate"];
  const catalogs = [...schools, "summer"];
  const flagKeys = catalogs.map(name => name + "-flags");
  const filterKeys = [...catalogs, "flags"].map(name => name + "-filters");
  const preferences = ["language", "applicant-status", "daylight"];
  const pins = "pinned-countdowns";
  const keys = [...flagKeys, pins, ...preferences, ...filterKeys];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const simple = key => key === "language" || key === "applicant-status";
  const encode = (key, value) => value == null ? null : simple(key) ? value : JSON.stringify(value);
  const decode = (key, value) => value == null ? undefined : simple(key) ? value : JSON.parse(value);
  const index = items => new Map((items ?? []).map(item => [typeof item === "string" ? item : item.id, item]));

  function collection(base, local, cloud) {
    const result = index(cloud);
    const before = index(base);
    const current = index(local);
    // Only a removal observed on this device can remove a cloud item.
    for (const id of before.keys()) if (!current.has(id)) result.delete(id);
    for (const [id, value] of current) {
      if (!before.has(id) && !result.has(id)) result.set(id, value);
      else if (before.has(id) && !same(value, before.get(id))) result.set(id, value);
    }
    return [...result.values()];
  }

  function choice(base, local, cloud, first) {
    if (first && cloud !== undefined) return cloud;
    return same(base, local) ? cloud : local;
  }

  function filters(base, local, cloud, first) {
    const selections = {};
    const columns = new Set([base, local, cloud].flatMap(row => Object.keys(row?.selections ?? {})));
    for (const column of columns) {
      const [old, here, there] = [base, local, cloud].map(row => row?.selections?.[column]);
      const result = here && there && (first || (old && !same(old, here) && !same(old, there)))
        ? collection(old, here, there) : choice(old, here, there, first);
      if (result !== undefined) selections[column] = result;
    }
    const sorting = choice(base?.sorting, local?.sorting, cloud?.sorting, first);
    const ranking = choice(base?.ranking, local?.ranking, cloud?.ranking, first);
    const region = choice(base?.geographicRegion || undefined, local?.geographicRegion || undefined,
      cloud?.geographicRegion || undefined, first);
    if (!Object.keys(selections).length && !sorting && !ranking && !region) return undefined;
    return { selections, ...(sorting && { sorting }), ...(ranking && { ranking }), geographicRegion: region || "" };
  }

  function merge(base, local, cloud, first = false) {
    const data = {};
    for (const key of keys) {
      if (key === pins || flagKeys.includes(key)) {
        const result = collection(base[key], local[key], cloud[key]);
        if (result.length) data[key] = result;
      } else if (filterKeys.includes(key)) {
        const settings = filters(base[key], local[key], cloud[key], first);
        if (settings) data[key] = settings;
      } else {
        const valid = value => key !== "daylight" || value?.until > Date.now() ? value : undefined;
        const result = choice(valid(base[key]), valid(local[key]), valid(cloud[key]), first);
        if (result !== undefined) data[key] = result;
      }
    }
    return data;
  }

  // Leave the guest's originals untouched. Import additions only once so
  // signing back in cannot resurrect a removed flag or copy it to another user.
  function importGuest(previous, guest, account) {
    const additions = {};
    for (const key of keys) {
      if (same(previous[key], guest[key]) || guest[key] === undefined) continue;
      if (key === pins || flagKeys.includes(key)) {
        const old = index(previous[key]);
        additions[key] = [...index(guest[key])].filter(([id]) => !old.has(id)).map(([, item]) => item);
      } else {
        additions[key] = guest[key];
      }
    }
    return merge({}, additions, account, true);
  }

  function counts(data) {
    const size = key => data[key]?.length ?? 0;
    const values = {
      universities: schools.reduce((n, name) => n + size(name + "-flags"), 0),
      summer: size("summer-flags"), countdowns: size(pins),
      preferences: preferences.filter(key => key in data && (key !== "daylight" || data.daylight.until > Date.now())).length,
      filters: filterKeys.filter(key => data[key] && filters({}, data[key], {}, false)).length,
    };
    return { ...values, total: Object.values(values).reduce((n, value) => n + value, 0) };
  }
  return { keys, catalogs, flagKeys, filterKeys, preferences, pins, encode, decode, same, merge, importGuest, counts };
})();
