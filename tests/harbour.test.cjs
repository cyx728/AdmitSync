const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function draw() {
  const { harbour } = await import("../scripts/harbour.js");
  const layers = [];
  harbour((name,depth,x,y,width,height,svg) => {
    layers.push({name,depth,x,y,width,height,svg});
  });
  return layers;
}

test("harbour geometry is deterministic and all SVG paints resolve locally", async () => {
  const layers = await draw();
  assert.deepEqual(layers,await draw());
  const art = layers.map(layer => layer.svg).join("");
  assert.doesNotMatch(art, /<image|href=|NaN|Infinity|undefined/);
  const ids = Array.from(art.matchAll(/id="([^"]+)"/g), match => match[1]);
  const paints = new Set(ids);
  assert.equal(paints.size,ids.length);
  for (const [,id] of art.matchAll(/url\(#([^)]+)\)/g)) assert.ok(paints.has(id),id);
});

test("harbour layers run from distant hills to the junk with room for travel", async () => {
  const layers = await draw();
  assert.equal(layers[0].name,"hills");
  assert.equal(layers.at(-1).name,"junk");
  assert.equal(layers.filter(l => l.name.startsWith("swell")).length,6);
  for (const [i,layer] of layers.entries()) {
    if (i) assert.ok(layer.depth > layers[i-1].depth);
    if (layer.name === "junk") continue;
    // At the narrowest art scale the full viewport spans 1672 / .73 units.
    const overhang = (1672 / .73 - 1672) / 2;
    const margin = overhang + Math.abs(layer.depth)*1.072 + (layer.name.startsWith("swell") ? 26 : 0);
    assert.ok(layer.x <= -margin && layer.x+layer.width >= 1672+margin,layer.name);
  }
});

test("the skyline has independently timed window lights", async () => {
  const city = (await draw()).find(layer => layer.name === "city");
  const lights = [...city.svg.matchAll(/class="harbour-lamps" style="--period:(\d+)ms;--offset:-(\d+)ms"/g)];
  assert.ok(new Set(lights.map(match => match[1])).size >= 10);
  assert.ok(new Set(lights.map(match => match[2])).size >= 10);
  for (const [,period,offset] of lights) {
    assert.ok(Number(period) >= 5000 && Number(offset) < Number(period));
  }
});

test("baked harbour plates preserve the inline art, depth order and local paints", async () => {
  const { harbour, harbourArtwork } = await import("../scripts/harbour.js");
  const original = await draw();
  const plates = [];
  let i = 0;
  harbour((name,depth,x,y,width,height,art) => {
    const deferred = typeof art === "function";
    const svg = deferred ? art() : art;
    assert.deepEqual({name,depth,x,y,width,height,svg},original[i++]);
    if (!deferred) return;
    plates.push(name);
    const file = path.join(__dirname, "../assets/images/home/baked", "vh-"+name+".svg");
    const baked = fs.readFileSync(file,"utf8").replaceAll("\r\n","\n");
    assert.equal(baked,harbourArtwork(name,x,y,width,height,svg),"Rebuild vh-"+name+".svg");
    assert.match(baked,/<g id="plate">/);
    assert.doesNotMatch(baked,/harbour-lamps|<image|href=|<script/);
    for (const [,id] of baked.matchAll(/url\(#([^)]+)\)/g)) {
      assert.ok(baked.includes('id="'+id+'"'),name+" lacks "+id);
    }
  },{defer:true});
  assert.deepEqual(plates,["hills","peak","district","midrise","quay"]);
  assert.equal(i,13);
});
