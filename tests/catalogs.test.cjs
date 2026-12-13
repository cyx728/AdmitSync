const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = name => require(`../data/${name}.json`);
const catalogs = Object.fromEntries(["us", "uk", "hk", "overseas"].map(key => [key, load(key + "-undergraduate")]));
const summer = [load("us-summer"), load("us-summer-supplement")];
const summerIds = new Set(summer.flatMap(d => d.programs.map(p => p.id)));

function checkPoint(point) {
  assert.match(point.date, /^\d{4}-\d{2}(-\d{2})?$/);
  const date = point.date.length === 7 ? point.date + "-01" : point.date;
  assert.equal(new Date(date).toISOString().slice(0, 10), date);
  if (point.time) assert.match(point.time, /^([01]\d|2[0-3]):[0-5]\d$/);
}

function checkReferences(obj, sources, label) {
  if (!obj || typeof obj !== "object") return;
  for (const [key, value] of Object.entries(obj)) {
    if (["applySource", "applicationSource", "rankSource", "sources", "additionalSources"].includes(key)) {
      for (const ref of [value].flat()) {
        if (typeof ref === "string") assert.ok(sources[ref]?.url, label + ": " + ref);
      }
    }
    checkReferences(value, sources, label);
  }
}

test("catalog IDs, citations, calendar dates, time zones and interval boundaries", () => {
  assert.equal(summerIds.size, summer.flatMap(d => d.programs).length);
  for (const data of [...Object.values(catalogs), ...summer]) {
    assert.equal(new Set(data.programs.map(p => p.id)).size, data.programs.length);
    for (const source of Object.values(data.sources)) assert.equal(new URL(source.url).protocol, "https:");
    for (const p of data.programs) {
      checkReferences(p, data.sources, p.id);
      for (const event of p.timeline) {
        assert.ok(event.sources.length, p.id);
        const points = [event.start, ...(event.milestones ?? []), event.end].filter(Boolean);
        for (const point of points) {
          checkPoint(point);
          const zone = point.timeZone ?? event.timeZone ?? p.timeZone ?? data.timeZone;
          if (zone && zone !== "applicant") new Intl.DateTimeFormat("en", { timeZone: zone });
          for (const key of point.periods ?? []) assert.ok(data.periods[key], p.id + ": " + key);
        }
        if (event.end) {
          const last = event.end.date.length === 7 ? event.end.date + "-31" : event.end.date;
          for (const point of points) assert.ok(event.start.date <= (point.date.length === 7 ? point.date + "-31" : point.date) && point.date <= last, p.id);
        }
      }
    }
  }
});

test("school and summer homepages are separate from application links", () => {
  const { institutions, summerHosts } = load("university-outcomes");
  for (const school of load("university-map").universities) {
    const home = new URL(institutions[school.id].homepage);
    assert.equal(home.protocol, "https:", school.id);
    assert.notEqual(home.href, new URL(school.admissions?.url ?? school.admissionsUrl).href, school.id);
  }
  for (const catalog of summer) {
    for (const program of catalog.programs) {
      const home = new URL(program.homepage ?? institutions[summerHosts[program.id]]?.homepage);
      assert.equal(home.protocol, "https:", program.id);
      assert.notEqual(home.href, new URL(catalog.sources[program.applySource].url).href, program.id);
    }
  }
});

test("map, admissions, summer hosts and outcomes resolve to the same institutions", () => {
  const map = load("university-map");
  const outcomes = load("university-outcomes");
  assert.deepEqual(map.universities.map(u => u.id).sort(), Object.keys(outcomes.institutions).sort());
  for (const point of [...map.universities, ...map.airports, ...map.cities]) {
    const [lat, lon] = point.coordinates;
    assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90);
    assert.ok(Number.isFinite(lon) && Math.abs(lon) <= 180);
  }
  for (const u of map.universities) {
    if (!u.catalog) continue;
    const data = catalogs[u.catalog];
    const p = data.programs.find(p => p.id === u.catalogId);
    assert.equal(u.admissionsUrl, data.sources[p.applySource].url, u.id);
  }
  for (const [id, host] of Object.entries(outcomes.summerHosts)) {
    assert.ok(summerIds.has(id) && outcomes.institutions[host], id);
  }
  for (const [id, school] of Object.entries(outcomes.institutions)) {
    for (const key of Object.keys(school.subjectRanks ?? {})) assert.ok(outcomes.subjects[key], id + ": " + key);
    for (const item of [school.salary, school.employment]) {
      if (item?.source) assert.ok(outcomes.sources[item.source], id + ": " + item.source);
    }
  }
});
