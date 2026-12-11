"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const catalog = require("../data/us-undergraduate.json");
const policies = require("../data/us-early-policies.json");
const { buildPlans, pairIssues } = require("../scripts/us-simulation.js");

const plans = buildPlans(catalog);
function entry(key, outcome = "pending") {
  const [school, round] = key.split("/");
  const plan = plans.get(school)?.get(round);
  assert.ok(plan, key);
  return { plan, outcome };
}

function checkPair(a, b, expected, aOutcome, bOutcome) {
  const first = entry(a, aOutcome), second = entry(b, bOutcome);
  for (const [left, right] of [[first, second], [second, first]]) {
    const issues = pairIssues(policies, left, right);
    const state = issues.some(item => !item.condition) ? "blocked" : issues.length ? "conditional" : "allowed";
    assert.equal(state, expected, `${a} (${first.outcome}) + ${b} (${second.outcome})`);
    for (const item of issues) assert.ok(item.sources.length && item.sources.every(url => new URL(url).protocol === "https:"));
  }
}

test("the simulator covers every listed initial application plan, including undated rolling admission", () => {
  assert.equal(policies.entryYear, catalog.year);
  for (const program of catalog.programs) {
    const expected = program.fields.rounds.summary["en-US"].replace(" (eligible programs)", "")
      .toLowerCase().split(" / ").map(round => round.replaceAll(" ", "-"));
    // MSU reviews its RD applications on a rolling basis.
    if (program.id === "msu") expected.splice(expected.indexOf("rolling"), 1);
    assert.deepEqual([...plans.get(program.id).keys()].sort(), expected.sort(), program.id);
  }
  for (const [school, policy] of Object.entries(policies.schools)) {
    assert.ok(plans.get(school).has(policy.round), school);
    assert.ok(policy.note["zh-CN"] && policy.note["en-US"] && policy.sources.length);
  }
  assert.ok(entry("uchicago/ed0").plan.eligibility);
  assert.ok(entry("georgia-tech/ea-1").plan.eligibility);
  assert.ok(entry("georgia-tech/ea-2").plan.eligibility);
  assert.equal(entry("pitt/rolling").plan.notice, undefined);
});

test("one initial application per school, including rounds with identical deadlines", () => {
  checkPair("hopkins/ed-ii", "hopkins/rd", "blocked");
  checkPair("stanford/rea", "stanford/rd", "blocked", "denied");
  checkPair("berkeley/uc", "ucla/uc", "allowed");
  checkPair("mit/ea", "georgetown/ea", "allowed");
  checkPair("penn/ed", "mit/ea", "allowed");
  checkPair("penn/ed", "pitt/rolling", "allowed");
  checkPair("hopkins/rd", "penn/ed", "allowed");
});

test("one pending binding application, release applies only while the next round is open", () => {
  for (const first of ["penn/ed", "uchicago/ed0", "bowdoin/ed-i", "michigan/ed"]) {
    checkPair(first, "hopkins/ed-ii", "blocked");
    checkPair(first, "hopkins/ed-ii", "allowed", "deferred");
    checkPair(first, "hopkins/ed-ii", "allowed", "denied");
    checkPair(first, "ucla/uc", "blocked", "admitted");
  }
  checkPair("penn/ed", "cornell/ed", "blocked", "denied");
  checkPair("uchicago/ed0", "cornell/ed", "allowed", "denied");
  checkPair("uchicago/ed0", "stanford/rea", "allowed", "denied");
  checkPair("hopkins/ed-ii", "bowdoin/ed-ii", "blocked");
});

test("public nonbinding EA, public binding ED, private EA and same-day school deadlines", () => {
  for (const restriction of ["harvard/rea", "stanford/rea", "caltech/rea", "princeton/scea", "yale/scea"]) {
    checkPair(restriction, "michigan/ea", "allowed");
    checkPair(restriction, "michigan/ed", "blocked");
    checkPair(restriction, "mit/ea", "blocked");
    checkPair(restriction, "mit/ra", "allowed");
    checkPair(restriction, "williams/ed", "blocked");
  }
  checkPair("stanford/rea", "harvard/rea", "blocked");
  checkPair("georgetown/ea", "michigan/ed", "blocked");
});

test("ED II eligibility after a restrictive early result is school-specific", () => {
  const ed2 = "hopkins/ed-ii";
  for (const school of ["georgetown/ea", "stanford/rea", "caltech/rea"]) {
    checkPair(school, ed2, "blocked");
    checkPair(school, ed2, "blocked", "admitted");
    checkPair(school, ed2, "allowed", "deferred");
  }
  checkPair("harvard/rea", ed2, "blocked");
  for (const outcome of ["admitted", "deferred", "denied"]) checkPair("harvard/rea", ed2, "allowed", outcome);
  checkPair("princeton/scea", ed2, "blocked", "deferred");
  checkPair("princeton/scea", ed2, "allowed", "released");
  checkPair("stanford/rea", "mit/ea", "blocked", "deferred");
  checkPair("harvard/rea", "mit/ea", "blocked", "denied");
});

test("Yale uses notification after January 1, regardless of the filing deadline", () => {
  for (const other of ["richmond/ea", "usc/ea", "hopkins/ed-ii", "rochester/priority"]) {
    checkPair("yale/scea", other, "allowed");
  }
  for (const other of ["washu/ea", "georgetown/ea", "macalester/ea", "uchicago/ea"]) {
    checkPair("yale/scea", other, "blocked");
  }
  const onNewYear = entry("richmond/ea");
  onNewYear.plan = { ...onNewYear.plan, notice: { first: "2027-01-01", last: "2027-01-01" } };
  assert.equal(pairIssues(policies, entry("yale/scea"), onNewYear)[0].code, "privateEarly");
});

test("required scholarships, optional scholarship deadlines and priority notification", () => {
  for (const school of ["harvard/rea", "stanford/rea", "caltech/rea"]) {
    checkPair(school, "usc/ea", "conditional");
    checkPair(school, "usc/ed", "blocked");
    checkPair(school, "washu/ea", "blocked");
    checkPair(school, "richmond/ea", "blocked");
  }
  checkPair("princeton/scea", "usc/ea", "blocked");
  checkPair("georgetown/ea", "usc/ea", "allowed");
  checkPair("harvard/rea", "rochester/priority", "blocked");
  checkPair("stanford/rea", "rochester/priority", "blocked");
  checkPair("princeton/scea", "rochester/priority", "conditional");
  checkPair("caltech/rea", "rochester/priority", "allowed");
  checkPair("georgetown/ea", "rochester/priority", "allowed");
});

test("every pending pair has the same result in either selection order", () => {
  const entries = [...plans.values()].flatMap(school => [...school.values()].map(plan => ({ plan, outcome: "pending" })));
  const result = (a, b) => pairIssues(policies, a, b).map(item => [item.code, item.condition ?? null]).sort();
  for (const [i, a] of entries.entries()) {
    for (const b of entries.slice(i + 1)) assert.deepEqual(result(a, b), result(b, a), a.plan.key + " / " + b.plan.key);
  }
});
