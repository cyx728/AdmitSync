const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { profiles, intakes, prioritySchools, regionalReports, highSchools, majorGroups } = require("../data/admission-cases.json");
const map = require("../data/university-map.json");
const programs = ["us", "uk", "hk", "overseas"].flatMap(region =>
  require("../data/" + region + "-undergraduate.json").programs);
const schools = new Set(map.universities.filter(s => s.catalog).map(s => s.id));

function translated(text) {
  assert.match(text["zh-CN"], /\p{Script=Han}/u);
  assert.match(text["en-US"], /[a-z]/i);
  assert.doesNotMatch(text["en-US"], /\p{Script=Han}/u);
}

test("case records have traceable school offers and bilingual summaries", () => {
  assert.deepEqual(intakes, [2027, 2026, 2025, 2024]);
  assert.equal(new Set(profiles.map(p => p.id)).size, profiles.length);
  const records = new Set();
  const sources = new Set();
  for (const p of profiles) {
    assert.ok(intakes.includes(p.year), p.id);
    assert.match(p.origin, /^(US|BJ|SH|SZ|CN|HK|MO|TW|SG|GB|CA|AU|CH|GR|AE|UN)$/);
    assert.ok(["agency", "school", "media", "self"].includes(p.sourceType));
    assert.ok(p.publisher && p.offers.length);
    translated(p.focus);
    translated(p.summary);
    if (p.honors) translated(p.honors);
    if (p.application) translated(p.application);
    for (const field of [p.tests, p.grades, p.coursework]) {
      if (typeof field === "object") translated(field);
      if (field) assert.doesNotMatch(JSON.stringify(field), /19\d\d-\d\d-|00:00:00/);
    }
    for (const field of [p.activities, p.research, p.courseworkLabel]) {
      if (field) translated(field);
    }
    for (const ref of p.references || []) {
      translated(ref.label);
      if (ref.sourceType) assert.ok(["agency", "school", "media", "self"].includes(ref.sourceType));
      assert.equal(new URL(ref.url).protocol, "https:");
    }
    if (p.essay) {
      assert.equal(p.sourceType, "school");
      assert.ok(p.application && p.offers.length === 1);
      assert.ok(new URL(p.offers[0].sources[0]).hostname.endsWith(".edu"));
    }
    if (typeof p.academics === "object") translated(p.academics);
    assert.doesNotMatch(JSON.stringify(p.academics ?? ""), /19\d\d-\d\d-|00:00:00/);
    const fingerprint = JSON.stringify([p.year, p.origin, p.summary]);
    assert.ok(!records.has(fingerprint), p.id);
    records.add(fingerprint);
    assert.equal(new Set(p.offers.map(o => o.school)).size, p.offers.length, p.id);
    for (const offer of p.offers) {
      assert.ok(schools.has(offer.school), offer.school);
      if (offer.subjects) translated(offer.subjects);
      if (offer.route) translated(offer.route);
      assert.ok(offer.sources.length);
      for (const href of offer.sources) {
        const url = new URL(href);
        assert.equal(url.protocol, "https:");
        // The agency publishes both individual files and multi-student bulletins.
        if (url.hostname === "www.middlebury.cn") {
          assert.match(url.pathname, /^\/(benkeliuxueluquanli|luqujiebao)\/\d+\.html$/);
          let key = href;
          if (url.pathname.startsWith("/luqujiebao/")) {
            assert.ok(Number.isInteger(offer.sourceEntry) && offer.sourceEntry > 0);
            key += "#" + offer.sourceEntry;
          }
          assert.ok(!sources.has(key), key);
          sources.add(key);
        }
      }
    }
  }
});

test("Shanghai schools are searchable and NEW identifies only sourced Fall 2027 early offers", () => {
  for (const id of ["shsid", "pinghe"]) {
    for (const year of [2025, 2026]) {
      assert.ok(profiles.some(p => p.origin === "SH" && p.highSchool === id && p.year === year));
    }
  }
  assert.ok(profiles.some(p => p.offers.some(o => o.newEarly)));
  for (const p of profiles) {
    for (const offer of p.offers.filter(o => o.newEarly)) {
      assert.equal(p.year, 2027);
      assert.ok(offer.round || offer.route, p.id);
      assert.ok(offer.sources.length);
    }
  }
});

test("Beijing interviews supplement existing profiles without inflating applicant counts", () => {
  const chemistry = profiles.filter(p => p.references?.some(ref => ref.url.endsWith("/6tavF4Xg_BMX5StmXDXBFQ")));
  assert.equal(chemistry.length, 1);
  const [p] = chemistry;
  assert.equal(p.highSchool, "101id");
  assert.equal(p.curriculum, "IB");
  assert.equal(p.tests, undefined);
  assert.match(p.grades["zh-CN"], /43\/45/);
  assert.ok(p.offers.some(o => o.school === "berkeley"));
  const pomona = profiles.find(p => p.id === "palm-101-2026");
  assert.ok(pomona.application && pomona.activities && pomona.tests && pomona.research);
  assert.ok(!pomona.essay);
  for (const year of [2025, 2026]) {
    for (const id of ["101id", "icc", "sdsz"]) {
      assert.ok(profiles.some(p => p.highSchool === id && p.year === year && p.research));
    }
  }
});

test("school labels and curriculum are independent of scores and reported graduation years", () => {
  const programs = new Set(["AP", "IB", "OSSD", "A-Level", "DSE", "VCE", "HSC", "Baccalauréat", "Matura", "CEGEP"]);
  for (const p of profiles) {
    if (p.highSchool) {
      const school = highSchools[p.highSchool];
      assert.ok(school, p.id);
      translated(school.label);
      translated(school.name);
      assert.ok(Array.isArray(school.aliases));
    }
    if (p.curriculum) assert.ok(programs.has(p.curriculum), p.id);
    if (p.classYear) assert.equal(p.classYear, p.year + 4, p.id);
  }
  for (const id of ["101id", "sdsz", "icc", "bnds"]) {
    assert.ok(profiles.some(p => p.origin === "BJ" && p.highSchool === id), id);
  }
  for (const curriculum of programs) assert.ok(profiles.some(p => p.curriculum === curriculum));
});

test("case majors are bilingual, distinct and scoped to an offer or the applicant's field", () => {
  const keys = new Set();
  const used = new Set();
  for (const { label, majors } of majorGroups) {
    translated(label);
    for (const [key, name] of Object.entries(majors)) {
      assert.ok(key && key !== "unknown" && !keys.has(key), key);
      translated(name);
      keys.add(key);
    }
  }
  for (const p of profiles) {
    if (p.essay) assert.ok(!p.majorIds, p.id);
    for (const record of [p, ...p.offers]) {
      if (!record.majorIds) continue;
      assert.ok(record.majorIds.length && new Set(record.majorIds).size === record.majorIds.length, p.id);
      if (record !== p) assert.ok(record.subjects && !p.majorIds, p.id);
      for (const key of record.majorIds) {
        assert.ok(keys.has(key), p.id + " " + key);
        used.add(key);
      }
    }
  }
  assert.deepEqual(used, keys);
  const { offers } = profiles.find(p => p.id === "md-23771");
  assert.deepEqual(offers.find(o => o.school === "purdue").majorIds, ["ai"]);
  assert.deepEqual(offers.find(o => o.school === "uci").majorIds, ["cs"]);
});

test("HKDSE records are filterable without promoting individual courses to curricula", () => {
  for (const id of ["hk52-1", "hk33-1"]) {
    const p = profiles.find(p => p.id === id);
    assert.match(p.academics, /HKDSE/);
    assert.equal(p.curriculum, "DSE");
  }
  assert.equal(profiles.find(p => p.id === "palm-101-2026").curriculum, undefined);
});

test("each listed QS and US News national top 20 school has three distinct applicants", () => {
  const rank = value => Number(value?.replace(/^=/, "")) || Infinity;
  const boards = {
    qs2027: p => p.rankSource.startsWith("qs") ? rank(p.rank) : Infinity,
    usNewsNational2027: p => p.usNews?.category === "national" ? rank(p.usNews.rank) : Infinity,
  };
  for (const [key, score] of Object.entries(boards)) {
    const ids = programs.filter(p => score(p) <= 20).sort((a, b) => score(a) - score(b)).map(p => p.id);
    assert.deepEqual(prioritySchools[key], ids);
    for (const id of ids) {
      const rows = profiles.filter(p => p.offers.some(o => o.school === id));
      assert.ok(rows.length >= 3, id);
    }
  }
});

test("intakes and applicant areas stay represented separately from aggregate reports", () => {
  for (const year of intakes) assert.ok(profiles.some(p => p.year === year));
  for (const origin of ["US", "BJ", "SH", "SZ", "CN", "HK", "TW"]) {
    assert.ok(profiles.some(p => p.origin === origin), origin);
  }
  for (const report of regionalReports) {
    if (report.highSchool) assert.ok(highSchools[report.highSchool]);
    assert.ok(intakes.includes(report.year));
    translated(report.summary);
    assert.equal(new URL(report.url).protocol, "https:");
    if (report.countsByHighSchool) {
      assert.ok(schools.has(report.school) && report.round);
      for (const [id, count] of Object.entries(report.countsByHighSchool)) {
        assert.ok(highSchools[id] && Number.isInteger(count) && count > 0);
      }
      for (const [id, count] of Object.entries(report.alternateCounts || {})) {
        assert.ok(report.countsByHighSchool[id] && Number.isInteger(count) && count > 0);
        assert.notEqual(count, report.countsByHighSchool[id]);
      }
      for (const ref of report.references) {
        translated(ref.label);
        assert.equal(new URL(ref.url).protocol, "https:");
      }
    }
    // A roundup can also describe a student, but anonymous scores cannot establish a school.
    for (const p of profiles.filter(p => p.offers.some(o => o.sources.includes(report.url)))) {
      assert.ok(report.countsByHighSchool && p.tests && !p.highSchool);
    }
  }
});

test("Fall 2027 Beijing and Shanghai figures do not generate student profiles or inferred rounds", () => {
  const counts = city => regionalReports.find(r => r.year === 2027 && r.origin === city && r.school === "uchicago").countsByHighSchool;
  assert.equal(counts("BJ")["101id"], 2);
  assert.equal(counts("BJ").sdsz, 3);
  assert.equal(counts("SH").pinghe, 3);
  const student = profiles.find(p => p.id === "early27-bj-ib-emory");
  assert.equal(student.origin, "BJ");
  assert.equal(student.curriculum, "IB");
  assert.equal(student.tests, "SAT 1460");
  assert.match(student.grades["zh-CN"], /预估 36\/42/);
  assert.equal(student.highSchool, undefined);
  assert.equal(student.offers[0].newEarly, true);
  for (const p of profiles.filter(p => p.id.startsWith("md27-"))) {
    assert.equal(p.highSchool, undefined);
    assert.ok(p.offers.every(o => !o.newEarly && !o.round && o.route["en-US"].includes("unspecified")));
  }
});

test("all site headers lead to the case page", () => {
  const root = path.resolve(__dirname, "..");
  const pages = fs.readdirSync(path.join(root, "pages")).filter(file => file.endsWith(".html"));
  for (const file of ["index.html", ...pages.map(f => "pages/" + f)]) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    const links = html.match(/<a [^>]*data-i18n="navCases"[^>]*>/g);
    assert.equal(links?.length, 1, file);
    assert.ok(links[0].includes('href="' + (file === "index.html" ? "pages/" : "") + 'admission-cases.html"'));
    assert.equal(links[0].includes("aria-current"), file.endsWith("admission-cases.html"));
  }
});
