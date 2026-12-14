const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { schools, exams, fields, regions } = require("../data/university-courses.json");
const { universities } = require("../data/university-map.json");
const { institutions } = require("../data/university-outcomes.json");

function bilingual(value) {
  assert.equal(value.length, 2);
  for (const label of value) assert.ok(label.trim());
}
function official(url, id) {
  const link = new URL(url);
  assert.equal(link.protocol, "https:");
  const domain = new URL(institutions[id].homepage).hostname.replace(/^(?:www|en|college|new|twin-cities)\./, "");
  if (id === "wpi" && link.hostname === "wpi.cleancatalog.net") return;
  assert.ok(link.hostname === domain || link.hostname.endsWith("." + domain), id + " " + url);
}

test("every mapped school has named courses and the same region as the school directory", () => {
  assert.deepEqual(schools.map(s => s.id).sort(), universities.map(s => s.id).sort());
  assert.deepEqual(new Set(schools.map(s => s.region)), new Set(Object.keys(regions)));
  for (const school of schools) {
    const country = institutions[school.id].region;
    assert.equal(school.region, country === "GB" ? "uk" : country.toLowerCase(), school.id);
    const courses = school.entries.filter(e => !e.ap);
    assert.ok(courses.length >= 2, school.id);
    assert.equal(new Set(courses.map(e => e.name[1])).size, courses.length, school.id);
    const rules = school.entries.filter(e => e.ap);
    if (rules.length) assert.ok(school.catalog || school.courseSource, school.id);
    if (school.noApCredit) assert.ok(school.policy, school.id);
    if (school.noApCredit || school.graduate) assert.equal(rules.length, 0);
  }
});

test("course directory uses existing university IDs, academic sources and bilingual labels", () => {
  assert.equal(new Set(schools.map(s => s.id)).size, schools.length);
  for (const name of Object.values({ ...fields, ...regions })) bilingual(name);
  for (const exam of Object.values(exams)) {
    bilingual(exam.name);
    assert.ok(fields[exam.field]);
  }
  for (const school of schools) {
    assert.ok(universities.some(u => u.id === school.id), school.id);
    assert.ok(regions[school.region]);
    official(school.source, school.id);
    for (const url of [school.catalog, school.policy, school.courseSource].filter(Boolean)) official(url, school.id);
    bilingual(school.scope);
    assert.ok(school.entries.length);
    for (const entry of school.entries) {
      if (entry.source) official(entry.source, school.id);
      if (entry.note) bilingual(entry.note);
      if (!entry.ap) {
        bilingual(entry.name);
        assert.ok(fields[entry.field]);
        assert.equal(entry.credits, undefined);
      }
    }
  }
});

test("AP score bands are explicit, contiguous and distinguish credit from placement", () => {
  for (const { id, entries } of schools) {
    const seen = new Set();
    for (const e of entries.filter(row => row.ap)) {
      assert.ok(e.ap.length && e.scores.length);
      for (const key of e.ap) assert.ok(exams[key], key);
      assert.equal(new Set(e.ap.map(key => exams[key].field)).size, 1);
      assert.ok(e.scores[0] >= 1 && e.scores.at(-1) <= 5);
      e.scores.forEach((score, i) => {
        assert.equal(score, e.scores[0] + i);
        const key = [e.ap, score, e.code].join("/");
        assert.ok(!seen.has(key), id + " " + key);
        seen.add(key);
      });
      if (["credit", "elective"].includes(e.kind)) {
        if (e.kind === "credit") assert.ok(e.code);
        assert.ok(e.credits === undefined || e.credits > 0);
      } else {
        assert.ok(["placement", "waiver", "none"].includes(e.kind));
        assert.equal(e.credits, 0);
      }
    }
  }
});

test("the course tab is reachable from every page and only active in the directory", () => {
  for (const file of ["index.html", ...readdirSync("pages").filter(name => name.endsWith(".html")).map(name => "pages/" + name)]) {
    const html = readFileSync(file, "utf8");
    const links = html.match(/<a [^>]*data-i18n="navCourses"[^>]*>大学课程<\/a>/g);
    assert.equal(links?.length, 1, file);
    assert.ok(links[0].includes('href="' + (file === "index.html" ? "pages/" : "") + 'university-courses.html"'));
    assert.equal(links[0].includes('aria-current="page"'), file === "pages/university-courses.html");
  }
});
