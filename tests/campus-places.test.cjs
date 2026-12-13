"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { universities } = require("../data/university-map.json");
const { radius, schools } = require("../data/campus-places.json");
const regions = require("../data/campus-regions.json");
const layout = require("../assets/images/home/crest-layout.json");
const outcomes = require("../data/university-outcomes.json");

test("campus data and badge atlas are keyed to the full map catalog", () => {
  const ids = universities.map(p => p.id).sort();
  for (const table of [schools, regions, layout, outcomes.institutions]) {
    assert.deepEqual(Object.keys(table).sort(), ids);
  }
  for (const [x, y, r] of Object.values(layout)) {
    assert.ok(r > 0 && x >= r && y >= r && x + r <= 3840 && y + r <= 2160);
  }
});

test("POIs have coordinates within the declared radius and are sorted by distance", () => {
  const rad = Math.PI / 180;
  const categories = new Set();
  for (const { id, coordinates } of universities) {
    const [lat, lon] = coordinates;
    assert.ok(Object.keys(schools[id]).length > 0, id);
    for (const [category, rows] of Object.entries(schools[id])) {
      categories.add(category);
      let previous = 0;
      const names = new Set();
      for (const p of rows) {
        assert.ok(p.name.trim() && !names.has(p.name), id);
        names.add(p.name);
        const h = Math.sin((lat - p.lat) * rad / 2) ** 2
          + Math.cos(lat * rad) * Math.cos(p.lat * rad) * Math.sin((lon - p.lon) * rad / 2) ** 2;
        const distance = 12742000 * Math.asin(Math.sqrt(h));
        assert.ok(Math.abs(distance - p.m) < 1 && p.m >= previous && p.m <= radius, id);
        if (p.ref) assert.match(p.ref, /^(node|way|relation)\/\d+$/);
        if (p.allDay) {
          assert.equal(category, "store");
          assert.ok(p.ref, "24/7 status requires a traceable OSM object");
        }
        previous = p.m;
      }
    }
  }
  assert.deepEqual([...categories].sort(), ["food", "hospital", "mall", "office", "pharmacy", "sport", "stage", "store", "transit"]);
});

test("regional indicators include the source scope and reference year", () => {
  for (const [key, r] of Object.entries(regions)) {
    assert.ok(r.iso && r.region && r.hdi > 0 && r.hdi <= 1, key);
    assert.ok(r.score || r.safety, key);
    for (const [metric, max] of [["score", 10], ["employment", 100]]) {
      if (!r[metric]) continue;
      const [n, year, region] = r[metric];
      assert.ok(n >= 0 && n <= max && year >= 2000 && year <= 2026 && region, key);
    }
    if (r.safety) {
      const [source, year, value, area] = r.safety;
      assert.ok(["US", "ONS", "HK", "WB"].includes(source) && year >= 2000 && value >= 0 && area, key);
    }
  }
});
