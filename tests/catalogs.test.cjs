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
  if (point.anchorDay != null) {
    assert.equal(point.date.length, 7);
    const [year, month] = point.date.split("-").map(Number);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    assert.ok(Number.isInteger(point.anchorDay) && point.anchorDay >= 1 && point.anchorDay <= days);
    assert.ok(point.dateLabel?.["zh-CN"] && point.dateLabel?.["en-US"]);
  }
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

test("named periods have two endpoints per program and contain their milestones", () => {
  function position(point, event) {
    const [year, month, day] = point.date.split("-").map(Number);
    const start = Date.UTC(year, month - 1, day ?? point.anchorDay ?? 1);
    if (day || point.anchorDay || (event.end && point === event.start)) return start;
    const end = Date.UTC(year, month, 0);
    return point === event.end && point.anchor !== "month-center" ? end : (start + end) / 2;
  }
  for (const data of [...Object.values(catalogs), ...summer]) {
    const unused = new Set(Object.keys(data.periods ?? {}));
    for (const program of data.programs) {
      const groups = new Map();
      for (const event of program.timeline) {
        for (const point of [event.start, ...(event.milestones ?? []), event.end].filter(Boolean)) {
          for (const field of ["periods", "withinPeriods"]) {
            for (const key of point[field] ?? []) {
              assert.ok(data.periods?.[key], program.id + ": " + key);
              unused.delete(key);
              if (!groups.has(key)) groups.set(key, { periods: [], withinPeriods: [] });
              groups.get(key)[field].push(position(point, event));
            }
          }
        }
      }
      for (const [key, group] of groups) {
        const label = program.id + ": " + key;
        assert.equal(group.periods.length, 2, label);
        const [first, last] = group.periods.sort((a, b) => a - b);
        assert.ok(first < last, label);
        for (const date of group.withinPeriods) {
          assert.ok(first < date && date < last, label);
        }
      }
    }
    assert.deepEqual([...unused], []);
  }
});

test("Hong Kong and US timeline entries include explicit lanes", () => {
  for (const data of [catalogs.hk, catalogs.us]) {
    for (const program of data.programs) {
      for (const event of program.timeline) {
        assert.ok(Number.isInteger(event.lane) && event.lane >= 0, program.id);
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

test("summer titles stay in the selected language and all difficulty estimates have evidence", () => {
  const levels = new Map([
    ["中低", "Low–moderate"], ["中", "Moderate"], ["中高", "Moderate–high"],
    ["高", "High"], ["极高", "Very high"],
  ]);
  for (const { programs, sources } of summer) {
    for (const p of programs) {
      for (const title of [p.name, p.fullName]) {
        assert.match(title["zh-CN"], /\p{Script=Han}/u, p.id);
        assert.doesNotMatch(title["zh-CN"], /[a-z]/i, p.id);
        assert.match(title["en-US"], /[a-z]/i, p.id);
        assert.doesNotMatch(title["en-US"], /\p{Script=Han}/u, p.id);
      }
      const d = p.fields.difficulty;
      assert.equal(d.provenance, "inferred", p.id);
      assert.ok(levels.has(d.summary["zh-CN"]), p.id);
      assert.equal(levels.get(d.summary["zh-CN"]), d.summary["en-US"], p.id);
      assert.deepEqual(d.tags, [d.summary], p.id);
      assert.ok(d.description["zh-CN"] && d.description["en-US"], p.id);
      assert.ok(d.sources.length && d.sources.every(key => sources[key]?.url), p.id);
      assert.ok(["check", "both", "us", "international"].includes(p.eligibility.group), p.id);
    }
  }
});

test("2027 summer milestones distinguish applicant groups and preserve date precision", () => {
  const programs = new Map(summer.flatMap(d => d.programs.map(p => [p.id, p])));
  const mock = programs.get("rutgers-mock-trial");
  assert.equal(mock.name["zh-CN"], "罗格斯大学模拟法庭");
  assert.equal(mock.name["en-US"], "Rutgers Mock Trial");
  const window = mock.timeline.find(e => e.kind === "application");
  assert.equal(window.end.audience, "us");
  assert.equal(window.end.date, "2027-05-14");
  assert.equal(window.milestones.find(m => m.audience === "international" && m.alternateEnd).date, "2027-04-02");
  const academies = programs.get("rutgers-academies").timeline;
  assert.ok(academies.some(e => e.start.date === "2027-05-14" && e.audience === "us"));
  const institutes = programs.get("stanford-summer-institutes");
  assert.equal(institutes.name["zh-CN"], "斯坦福高中预修暑期学院");
  assert.equal(institutes.timeline.find(e => e.kind === "decision").start.date, "2027-05");
  assert.equal(programs.get("princeton-psjp").eligibility.group, "us");
  const smith = programs.get("smith-precollege").timeline;
  assert.equal(smith.find(e => e.audience === "international").end.date, "2027-04-01");
  assert.equal(smith.find(e => e.audience === "us").end.date, "2027-05-01");
});
