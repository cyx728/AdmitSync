const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const source = readFileSync(require.resolve("../scripts/sync-model.js"), "utf8");
const model = vm.runInNewContext(source + "\nflynModel");
const plain = value => JSON.parse(JSON.stringify(value));
const flags = "undergraduate-flags";
const pins = "pinned-countdowns";

test("first use unions guest and cloud, keeps all pins and honours existing scalar preferences", () => {
  const local = {
    [flags]: ["oxford", "mit", "mit"], [pins]: [1, 2, 3, 4, 5].map(id => ({ id })),
    language: "zh-CN", "applicant-status": "international",
  };
  const cloud = { [flags]: ["mit", "stanford"], [pins]: [5, 6, 7].map(id => ({ id })), language: "en-US" };
  const next = model.merge({}, local, cloud, true);
  assert.deepEqual(plain(next[flags]), ["mit", "stanford", "oxford"]);
  assert.equal(next[pins].length, 7);
  assert.equal(next.language, "en-US");
  assert.deepEqual(plain(model.counts(next)), { universities: 3, summer: 0, countdowns: 7, preferences: 2, filters: 0, total: 12 });
  assert.deepEqual(plain(model.merge(next, next, next)), plain(next));
});

test("offline removals and remote additions commute without resurrecting deleted entries", () => {
  const initial = { [flags]: ["mit", "stanford"], [pins]: [{ id: "a" }] };
  const here = { [flags]: ["stanford", "princeton"], [pins]: [{ id: "a" }, { id: "b" }] };
  const there = { [flags]: ["mit", "yale"] };
  for (const [a, b] of [[here, there], [there, here]]) {
    const merged = model.merge(initial, a, b);
    assert.deepEqual(plain(merged[flags]).sort(), ["princeton", "yale"]);
    assert.deepEqual(plain(merged[pins]), [{ id: "b" }]);
  }
});

test("guest re-import only claims new items and excludes non-application state", () => {
  const guest = { [flags]: ["mit"], language: "en-US", wordmarks: ["x"] };
  assert.deepEqual(plain(model.importGuest(guest, guest, {})), {});
  const next = model.importGuest(guest, { ...guest, [flags]: ["mit", "brown"] }, { [flags]: ["yale"] });
  assert.deepEqual(plain(next), { [flags]: ["yale", "brown"] });
});

test("column choices, sorting, ranking, resets and expired time preferences merge independently", () => {
  const key = "summer-filters";
  const initial = { [key]: { selections: { flag: ["yes"] }, geographicRegion: "" } };
  const here = { [key]: { selections: { flag: ["yes"], difficulty: [] }, geographicRegion: "" } };
  const there = { [key]: { selections: {}, ranking: { mode: "qs", subjects: [] }, geographicRegion: "" } };
  const next = model.merge(initial, here, there);
  assert.deepEqual(plain(next[key]), { selections: { difficulty: [] }, ranking: there[key].ranking, geographicRegion: "" });
  assert.equal(model.counts(next).filters, 1);
  assert.deepEqual(plain(model.merge(next, {}, next)), {});
  assert.deepEqual(plain(model.merge({}, { daylight: { period: "night", until: 1 } }, {})), {});
});
