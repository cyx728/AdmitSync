const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const read = file => fs.readFileSync(path.join(__dirname, "..", file));

test("home and sign-in share versioned font subsets, with WOFF2 first", () => {
  for (const page of ["index.html", "pages/verification.html"]) {
    assert.match(read(page).toString(), /css\/entry-fonts\.css\?v=/);
    assert.match(read(page).toString(), /<html [^>]*class="entry-page"/);
  }
  assert.match(read("css/style.css").toString(), /html\.entry-page\s*\{[^}]*"PuHuiTi Home"/);
  for (const name of ["400", "500", "700", "pins"]) {
    const css = read(name === "pins" ? "css/home.css" : "css/entry-fonts.css").toString();
    const stem = "assets/fonts/home-" + name;
    const preferred = css.indexOf(stem + ".woff2?");
    const fallback = css.indexOf(stem + ".woff?");
    assert.ok(preferred >= 0 && fallback > preferred && fallback < css.indexOf("}", preferred));
    for (const [ext, signature] of [["woff2", "wOF2"], ["woff", "wOFF"]]) {
      const font = read(stem + "." + ext);
      const hash = createHash("sha256").update(font).digest("hex").slice(0, 12);
      assert.ok(css.includes(stem + "." + ext + "?v=" + hash));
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

test("edge textures stay inside their own photo and omit the synthetic horizon", async () => {
  const { textureRegion, fillTexture } = await import("../scripts/photo-edges.js");
  const image = read("assets/images/home/edge-fills.webp");
  const pos = image.indexOf("VP8 ") + 14;
  assert.equal(image.toString("ascii", 8, 12), "WEBP");
  assert.ok(pos >= 14);
  const atlas = { naturalWidth: image.readUInt16LE(pos), naturalHeight: image.readUInt16LE(pos + 2) };
  const w = atlas.naturalWidth / 3, h = atlas.naturalHeight / 3;
  assert.ok(w >= 500 && h >= 300);
  for (const [row, place] of ["mit", "kings", "central"].entries()) {
    for (const [col, mode] of ["day", "sunset", "night"].entries()) {
      const [x, y, width, height] = textureRegion(atlas, place, mode);
      assert.ok(x > col*w && x + width < (col+1)*w && width > .95*w);
      assert.ok(y > row*h && y + height < (row+1)*h && height > .35*h);
      if (place !== "central") continue;
      const [left, top, span, depth] = textureRegion(atlas, place, mode, true);
      assert.equal(left, x);
      assert.equal(span, width);
      assert.ok(y + height < 2.45*h && top > 2.65*h && top + depth < 3*h);
    }
  }
  assert.equal(fillTexture(null, "mit", "day", 540), null);
});

test("the six campus crops protect surveyed masonry, windows and street furniture", async () => {
  const { courts } = await import("../scripts/campus-views.js");
  const { profile } = await import("../scripts/photo-edges.js");
  const day = profile(courts.uk.day.edge), night = profile(courts.uk.night.edge);
  // Chimneys and the finial previously landed in the sky layer.
  assert.ok(day[505] <= 401 && day[505] < day[495] - 14);
  assert.ok(night[193] <= 257 && night[571] <= 307 && night[255] <= 8);
  assert.ok(courts.uk.night.paving > 675);
  for (const group of Object.values(courts)) {
    for (const view of Object.values(group)) {
      const [left, right, hinge, travel] = view.pivot;
      assert.ok(view.foot < view.paving && view.paving + 2 < view.height);
      assert.ok(left + travel < view.axis && right - travel > view.axis);
      assert.ok(view.crown < hinge && hinge < view.foot);
      if (!view.bays) continue;
      assert.equal(view.bays.length, 10);
      assert.ok(view.row[0] > hinge && view.row[1] < view.foot);
      for (let i = 1; i < view.bays.length; i++) assert.ok(view.bays[i] > view.bays[i-1] + 2);
    }
  }
});

test("boat openings and rigging stay on their hull, with the wheel above the quay", async () => {
  const { harbourViews } = await import("../scripts/central-parallax.js");
  const { profile } = await import("../scripts/photo-edges.js");
  const { day, sunset, night } = harbourViews;
  assert.equal(day.boats.length, 2);
  for (const { hull, holes, details = [] } of day.boats) {
    const xs = hull.filter((_, i) => i % 2 === 0);
    const ys = hull.filter((_, i) => i % 2);
    assert.ok(Math.min(...ys) < day.shore && Math.max(...ys) > day.shore);
    for (const outline of [...holes, ...details]) {
      assert.ok(outline.length >= 6 && outline.length % 2 === 0);
      for (let i = 0; i < outline.length; i += 2) {
        assert.ok(outline[i] >= Math.min(...xs) && outline[i] <= Math.max(...xs));
        assert.ok(outline[i+1] > 0 && outline[i+1] < Math.max(...ys));
      }
    }
  }
  for (const view of [sunset, night]) {
    const [x, y, rx, ry] = view.wheel;
    const deck = profile(view.quay)[Math.round(x)];
    assert.ok(y < deck && deck < y+ry && y+ry < view.shore);
    assert.ok(x-rx > 0 && x+rx < 960);
  }
});

test("Nassau Hall uses three separate licensed exposures without a time filter", async () => {
  const { nassauPhoto, nassauViews } = await import("../scripts/princeton.js");
  const { createHash } = require("node:crypto");
  const sources = new Set(), images = new Set();
  const credits = read("assets/images/README.md").toString();
  const html = read("index.html").toString().split('<section id="summer"')[1].split("</section>")[0];
  assert.match(html, /<div class="art depth-scene"/);
  assert.match(html, /class="photo-source"/);
  assert.match(html, /class="photo-license"/);
  assert.doesNotMatch(read("css/home.css").toString(), /#summer[^{}]*\{[^}]*\bfilter:/);
  assert.deepEqual(Object.keys(nassauViews), ["day","sunset","night"]);
  for (const [mode,view] of Object.entries(nassauViews)) {
    assert.match(view.license, /^by(-sa)?\/[234]\.0$/);
    assert.ok(credits.includes(view.author) && credits.includes(view.source));
    assert.ok(credits.includes("https://creativecommons.org/licenses/" + view.license + "/"));
    sources.add(view.source);
    for (const width of [390, 1440, 2880]) {
      const path = nassauPhoto(mode,width);
      const image = read(path);
      assert.equal(image.toString("ascii",8,12), "WEBP");
      const start = image.indexOf("VP8 ") + 14;
      const w = image.readUInt16LE(start), h = image.readUInt16LE(start+2);
      assert.equal(w, width > 1600 ? 3200 : 1600);
      assert.ok(Math.abs(h * 960 / w - (view.height - (view.canopy || 0))) < 1);
      if (width === 1440) images.add(createHash("sha256").update(image).digest("hex"));
    }
  }
  assert.equal(sources.size,3);
  assert.equal(images.size,3);
});

test("Nassau Hall holds the gable centre, roof peak and baseline at all screen sizes", async () => {
  const { nassauViews, nassauFrame } = await import("../scripts/princeton.js");
  for (const [w,h,copy] of [[1440,804,394],[1920,784,351],[390,464,-26],[320,412,66],[768,920,300]]) {
    const portrait = w/h <= 23/20;
    const anchors = Object.values(nassauViews).map(view => {
      const frame = nassauFrame(view,w,h,copy,portrait);
      const x = frame.left + view.axis*frame.scale;
      const peak = frame.top + view.roof*frame.scale;
      const lawn = frame.top + view.foot*frame.scale;
      assert.ok(x > 0 && x < w && peak > 0 && lawn < h);
      if (portrait) assert.ok(peak > copy);
      assert.ok(frame.top + frame.height >= h);
      assert.ok(frame.left + frame.width >= w);
      return [x,peak,lawn].map(Math.round);
    });
    assert.deepEqual(anchors[0],anchors[1]);
    assert.deepEqual(anchors[1],anchors[2]);
  }
});
