const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { createHash } = require("node:crypto");
const { join } = require("node:path");
const { schools, fields } = require("../data/university-courses.json");
const { institutions } = require("../data/university-outcomes.json");
const index = require("../data/undergraduate/index.json");
const folder = join(__dirname, "../data/undergraduate");

function official(id, url) {
  const { hostname, protocol } = new URL(url);
  assert.equal(protocol, "https:");
  const domain = new URL(institutions[id].homepage).hostname.replace(/^(?:www|en|new|twin-cities)\./, "");
  if (id === "washu" && hostname === "bulletin.wustl.edu") return;
  assert.ok(hostname === domain || hostname.endsWith("." + domain), id + " " + url);
}

test("programs point to university sources and distinguish links from lists", () => {
  const eligible = new Set(schools.filter(s => !s.graduate).map(s => s.id));
  assert.deepEqual(new Set(Object.keys(index)), eligible);
  for (const [id, school] of Object.entries(index)) {
    assert.ok(eligible.has(id), id);
    if (school.source) official(id, school.source);
    assert.ok(school.source || school.programs?.length, id);
    const seen = new Set();
    for (const [name, tags, url, count, position] of school.programs || []) {
      assert.ok(name.trim() && !name.includes("�"), id);
      assert.ok(tags.length && tags.every(key => key === "other" || fields[key]), name);
      official(id, url);
      assert.ok(!seen.has(url), url);
      seen.add(url);
      assert.ok(Number.isInteger(count) && count >= 0);
      if (!count) assert.equal(position, null);
      else assert.ok(school.count && Number.isInteger(position) && position >= 0, name);
    }
  }
});

test("each university file matches its index, with no orphaned or duplicate course references", () => {
  const files = ["index.json"];
  for (const [id, school] of Object.entries(index)) {
    if (!school.count) continue;
    const file = id + ".json";
    files.push(file);
    const raw = readFileSync(join(folder, file));
    assert.equal(createHash("sha256").update(raw).digest("hex").slice(0, 12), school.version, id);
    const { courses, links } = JSON.parse(raw);
    assert.equal(courses.length, school.count, id);
    const keys = new Set();
    for (const [code, title] of courses) {
      assert.ok(typeof code === "string" && title.trim() && !title.includes("�"), id);
      assert.ok(!/^(?:and|or|fall|spring|fall & spring|course title)$/i.test(title), id + " " + title);
      assert.ok(!/\bGraduate Pedagogy\b/.test(title), title);
      const key = code.replace(/\s/g, "").toUpperCase() || title.toLowerCase();
      assert.ok(!keys.has(key), id + " " + key);
      keys.add(key);
    }
    const used = new Set(), programs = new Set();
    for (const [name, , , count, position] of school.programs) {
      if (!count) continue;
      assert.ok(!programs.has(position));
      programs.add(position);
      const ids = links[position];
      assert.equal(ids.length, count, name);
      assert.equal(new Set(ids).size, count, name);
      for (const course of ids) {
        assert.ok(Number.isInteger(course) && courses[course], name);
        used.add(course);
      }
    }
    assert.equal(used.size, courses.length, id);
    assert.equal(programs.size, links.length, id);
  }
  assert.deepEqual(readdirSync(folder).filter(f => f.endsWith(".json")).sort(), files.sort());
});

test("programs retain course associations across different official catalog formats", () => {
  for (const [id, program, code, title] of [
    ["mit", "Computer Science and Engineering (Course 6-3)", "6.1010", "Fundamentals of Programming"],
    ["hkust", "BEng in Computer Science", "COMP 1023", "Introduction to Python Programming"],
    ["usyd", "Data Science · Table A (2026)", "DATA1001", "Foundations of Data Science"],
    ["mcgill", "Major Mathematics (BSc)", "MATH 133", "Linear Algebra and Geometry"],
  ]) {
    const { courses, links } = require(join(folder, id + ".json"));
    const position = index[id].programs.find(p => p[0] === program)[4];
    assert.ok(links[position].some(i => courses[i][0] === code && courses[i][1] === title), program);
  }
  assert.equal(index.mit.programs.length, 55);
  assert.ok(index.mit.programs.every(p => p[3] > 0));
});
