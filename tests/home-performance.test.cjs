const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = file => fs.readFileSync(path.resolve(__dirname, "..", file), "utf8");

test("worker globe matches every vertex and triangle in the full Three.js sphere", async () => {
  const { earthGrid } = await import("../scripts/earth-atlas.js");
  const { SphereGeometry } = await import("../assets/vendor/three/three.module.min.js");
  const expected = new SphereGeometry(128.5, 512, 256);
  const actual = earthGrid();
  for (const key of ["position", "normal", "uv", "index"]) {
    const original = key === "index" ? expected.index.array : expected.attributes[key].array;
    assert.equal(actual[key].constructor, original.constructor);
    assert.ok(Buffer.from(actual[key].buffer).equals(Buffer.from(original.buffer)), key);
  }
});

test("homepage loads one diorama revision and leaves the map library off the initial path", () => {
  const html = read("index.html");
  const diorama = /dioramas\.js\?v=[0-9a-f]+/;
  const preload = html.match(diorama)[0];
  for (const script of ["stills", "flight", "orbit"]) {
    assert.equal(read("scripts/" + script + ".js").match(diorama)[0], preload);
  }
  assert.doesNotMatch(html, /<script[^>]*leaflet\.js/);
});

test("homepage preview coordinates agree with every selectable campus in the map catalogue", () => {
  const html = read("index.html");
  const ids = new Set(Array.from(html.matchAll(/(?:data-campus|<button data-name)="([^"]+)"/g), match => match[1]));
  const data = JSON.parse(read("data/university-map.json")).universities;
  const js = read("scripts/home.js");
  const points = Array.from(js.match(/const coordinates = \{([^}]+)\}/)[1]
    .matchAll(/(\w+): (\[[^\]]+\])/g), match => [match[1], JSON.parse(match[2])]);
  assert.deepEqual(new Set(points.map(([id]) => id)), ids);
  for (const [id, centre] of points) {
    assert.deepEqual(centre, data.find(item => item.id === id).coordinates, id);
  }
});

test("load the selected photo first, honour a switch in flight and warm all three once", async t => {
  const { mountViews } = await import("../scripts/time-views.js");
  const events = new EventTarget();
  let notify, motion, playing = false;
  const box = { width: 960, height: 540, bottom: 540, top: 0 };
  const element = () => ({
    dataset: {}, style: {}, append() {}, classList: { toggle() {}, contains: () => playing },
    getBoundingClientRect: () => box,
  });
  const stage = { ...element(), closest: () => ({ querySelector: element }) };
  const root = { hasAttribute: () => false, dataset: { time: "sunset" } };
  const globals = {
    window: Object.assign(events, { requestIdleCallback: setImmediate }), document: { documentElement: root, createElement: element },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    devicePixelRatio: 1, cancelAnimationFrame() {},
    ResizeObserver: class { observe() {} },
    IntersectionObserver: class { constructor(callback) { notify = callback; } observe() {} },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
    globalThis[key] = value;
  }
  const calls = [], painted = [], pending = {};
  mountViews(stage, view => { motion = view; }, { matches: true }, {
    views: { day: {}, sunset: {}, night: {} }, fit: () => box,
    async build({ mode }, width, portrait, current, beforePaint) {
      calls.push(mode);
      await new Promise(resolve => { pending[mode] = resolve; });
      await beforePaint();
      painted.push(mode);
      return { frame: element(), move() {} };
    },
  });
  const enter = () => notify([{ isIntersecting: true }]);
  enter();
  assert.deepEqual(calls, ["sunset"]);
  root.dataset.time = "night";
  events.dispatchEvent(new Event("admitsync:time"));
  assert.deepEqual(calls, ["sunset", "night"]);
  pending.night();
  await new Promise(setImmediate);
  assert.equal(stage.dataset.view, "night");
  pending.sunset();
  pending.day();
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  assert.deepEqual(painted, ["night"]);
  root.dataset.time = "day";
  events.dispatchEvent(new Event("admitsync:time"));
  await new Promise(setImmediate);
  assert.equal(stage.dataset.view, "day");
  assert.deepEqual(painted, ["night", "day"]);
  playing = true;
  motion.move(0, 0, 0);
  await new Promise(setImmediate);
  await new Promise(setImmediate);
  assert.deepEqual(painted, ["night", "day", "sunset"]);
  enter();
  assert.equal(stage.dataset.view, "day");
  assert.deepEqual(calls, ["sunset", "night", "day"]);
});

test("photo workers receive compressed data without decoding on the scrolling page", async t => {
  const {photoCutter}=await import("../scripts/photo-layers.js");
  const image=new Blob(["photo"]),atlas=new Blob(["fills"]);
  const bitmap={width:120,height:70};
  let installed,terminated=false;
  const globals={
    Worker:class {
      postMessage(message) {
        assert.equal(message.image,image);
        assert.equal(message.atlas,atlas);
        this.onmessage({data:{layers:[{canvas:bitmap}]}});
      }
      terminate() {terminated=true;}
    },
    OffscreenCanvas:class {},
    createImageBitmap() {assert.fail("decode must happen in the worker");},
    document:{createElement:()=>({getContext:()=>({transferFromImageBitmap:b=>installed=b})})},
  };
  for(const [key,value] of Object.entries(globals)) {
    const previous=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
    globalThis[key]=value;
  }
  const cut=photoCutter("photo-worker.js",()=>assert.fail("unexpected fallback"));
  const {layers}=await cut(image,atlas,{});
  assert.equal(installed,bitmap);
  assert.equal(layers[0].canvas.width,120);
  assert.equal(layers[0].canvas.height,70);
  assert.ok(terminated);
});
