const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = file => fs.readFileSync(path.join(__dirname, "..", file));

test("homepage subsets ship both webfont formats, with WOFF2 first", () => {
  const css = read("css/home.css").toString();
  for (const name of ["400", "500", "700", "pins"]) {
    const stem = "assets/fonts/home-" + name;
    const preferred = css.indexOf(stem + '.woff2"');
    const fallback = css.indexOf(stem + '.woff"');
    assert.ok(preferred >= 0 && fallback > preferred && fallback < css.indexOf("}", preferred));
    for (const [ext, signature] of [["woff2", "wOF2"], ["woff", "wOFF"]]) {
      const font = read(stem + "." + ext);
      assert.equal(font.toString("ascii", 0, 4), signature);
      assert.equal(font.readUInt32BE(8), font.length);
    }
  }
});

test("baked layers use lossless WebP at the original canvas dimensions", () => {
  function check(name, width, height) {
    const image = read("assets/images/home/baked/" + name + ".webp");
    assert.equal(image.toString("ascii", 8, 16), "WEBPVP8L", name);
    assert.equal(image[20], 0x2f);
    // VP8L stores width - 1 and height - 1 in consecutive 14-bit fields.
    const dimensions = image.readUInt32LE(21);
    assert.equal((dimensions & 0x3fff) + 1, width, name);
    assert.equal(((dimensions >>> 14) & 0x3fff) + 1, height, name);
  }
  check("summer", 1672, 941);
  check("america-depth", 1254, 2 * 536);
  check("britain-depth", 1254, 3 * 1254);
  for (const id of ["flags", "map"]) check(id, 512, 512);
  for (let ring = 1; ring <= 4; ring++) check("crests-" + ring, 1920, 1080);
});

test("each campus has three independent, credited photographs", async () => {
  const { courts } = await import("../scripts/campus-views.js");
  const { createHash } = require("node:crypto");
  const sources = new Set(), images = new Set();
  const html = read("index.html").toString();
  const sizes = {
    "mit-day":[3840,2160], "mit-sunset":[3840,2199], "mit-night":[2048,1151],
    "kings-day":[3840,2560], "kings-sunset":[1200,650], "kings-night":[3477,2501]
  };
  for (const [id, campus] of [["us", "mit"], ["uk", "cambridge"]]) {
    const section = html.split('<section id="' + id + '"')[1].split("</section>")[0];
    assert.match(section, /class="art depth-scene"/);
    assert.match(section, /class="photo-source"/);
    assert.ok(section.includes('data-campus="' + campus + '"'));
    assert.deepEqual(Object.keys(courts[id]), ["day", "sunset", "night"]);
    for (const [mode, view] of Object.entries(courts[id])) {
      const { file, asset, author, license, height, edge } = view;
      assert.equal(asset, (id === "us" ? "mit-" : "kings-") + mode);
      assert.ok(author && file.endsWith(".jpg"));
      assert.match(license, /^by(-sa)?\/[234]\.0$/);
      const image = read("assets/images/home/courts/" + asset + ".webp");
      assert.equal(image.toString("ascii", 8, 12), "WEBP");
      const pos = image.indexOf("VP8 ") + 14;
      const [w, h] = [image.readUInt16LE(pos), image.readUInt16LE(pos + 2)];
      assert.deepEqual([w, h], sizes[asset]);
      assert.ok(Math.abs(h * 960 / w - height) < 1);
      assert.equal(edge[0], 0);
      assert.equal(edge.at(-2), 960);
      sources.add(file);
      images.add(createHash("sha256").update(image).digest("hex"));
    }
  }
  assert.equal(sources.size, 6);
  assert.equal(images.size, 6);
});

test("dome and gate framing stays registered through time changes and rotation", async () => {
  const { courts, courtFrame } = await import("../scripts/campus-views.js");
  for (const [w, h, copy] of [[1440,840,480], [844,334,243], [390,792,264], [320,516,276], [768,970,340]]) {
    const portrait = w / h <= 23 / 20;
    for (const group of Object.values(courts)) {
      const anchors = Object.values(group).map(view => {
        const {left, top, scale} = courtFrame(view, w, h, copy, portrait);
        const x = left + view.axis * scale;
        const crown = top + view.crown * scale, foot = top + view.foot * scale;
        assert.ok(x > 0 && x < w && crown > 0 && foot < h);
        if (portrait) assert.ok(crown > copy);
        if (group === courts.uk) assert.ok(left < -12 * scale);
        return [x, crown, foot].map(Math.round);
      });
      assert.deepEqual(anchors[0], anchors[1]);
      assert.deepEqual(anchors[1], anchors[2]);
    }
  }
});

test("edge fitting preserves occluded ridges, vertical facades and spire corners", async () => {
  const { profile, refineContour } = await import("../scripts/photo-edges.js");
  const width = 960, height = 40;
  const data = new Uint8ClampedArray(width * height * 4);
  data.fill(220, 4 * width * 20);
  const points = [0,18, 100,18, 100,7, 103,3, 106,7, 106,18, 960,18];
  const photo = {width, height, data};
  const aligned = profile(refineContour(points, photo));
  assert.equal(aligned[55], 20);
  assert.equal(aligned[100], 7);
  assert.equal(aligned[103], 3);
  assert.equal(aligned[959], 18);
  const foreground = new Int16Array(width).fill(15);
  assert.deepEqual(profile(refineContour(points, photo, foreground)), profile(points));
});
