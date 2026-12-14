const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const script = new vm.Script(fs.readFileSync(path.join(__dirname, "../scripts/wordmark.js"), "utf8"));
const folder = path.join(__dirname, "../assets/images/wordmarks");
const assets = fs.readdirSync(folder).filter(file => file.endsWith(".svg"));

function visit(localStorage, load = true) {
  let heading = "Flyn";
  script.runInNewContext({
    localStorage,
    document: { getElementById: () => ({ replaceChildren(image) { heading = image; } }) },
    Image: class {
      set src(url) {
        this.url = url;
        if (load) this.onload();
      }
    },
  });
  return heading;
}

test("each round uses every standalone SVG once, without consecutive repeats", () => {
  const history = new Map();
  const storage = { getItem: key => history.get(key), setItem: (key, value) => history.set(key, value) };
  let last;
  assert.ok(assets.length > 1);
  for (let round = 0; round < 3; round++) {
    const shown = new Set();
    for (const _ of assets) {
      const image = visit(storage);
      assert.equal(image.alt, "Flyn");
      assert.notEqual(image.url, last);
      shown.add(image.url);
      last = image.url;
    }
    assert.deepEqual(shown, new Set(assets.map(file => "assets/images/wordmarks/" + file)));
  }
  for (const file of assets) {
    const svg = fs.readFileSync(path.join(folder, file), "utf8");
    assert.match(svg, /viewBox="0 0 1280 640"/);
    assert.match(svg, /<path /);
    assert.doesNotMatch(svg, /<text|<image|href=|<script|font-family/);
  }
});

test("storage is optional and a failed image leaves the original title intact", () => {
  const blocked = () => { throw new Error("storage disabled"); };
  const storage = { getItem: blocked, setItem: blocked };
  assert.equal(visit(storage).alt, "Flyn");
  assert.equal(visit(storage, false), "Flyn");
});
