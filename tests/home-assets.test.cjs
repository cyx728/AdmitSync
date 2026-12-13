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

test("campus scenes pair a lazy source with its matching restoration atlas", () => {
  const html = read("index.html").toString();
  for (const [id, name] of [["us", "america"], ["uk", "britain"]]) {
    const section = html.split('<section id="' + id + '"')[1].split("</section>")[0];
    const images = section.match(/<img\b[^>]+>/g);
    assert.ok(images.some(tag => tag.includes("/" + name + '.webp"')));
    const atlas = images.find(tag => tag.includes('class="depth-atlas"'));
    assert.ok(atlas.includes("baked/" + name + '-depth.webp"'));
    assert.ok(atlas.includes('loading="lazy"'));
  }
});
