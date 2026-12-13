const { test } = require("node:test");
const assert = require("node:assert/strict");
const orbit = import("../scripts/orbit.js");

test("the closed flight path returns to the page glider on the same heading", async () => {
  const {orbitPath} = await orbit;
  const path = orbitPath();
  const start = path.getPointAt(0);
  assert.deepEqual(start.toArray(),[307.5-176,174-54,6]);
  assert.ok(start.distanceTo(path.getPointAt(1)) < 1e-6);
  assert.ok(path.getTangentAt(0).dot(path.getTangentAt(1)) > .999);
  let front = false, back = false, turns = 0;
  let previous = start;
  for(let i=1;i<=500;i++) {
    const p = path.getPointAt(i/500);
    assert.ok(p.length()>150, "stay above the raised paper surface");
    if (Math.hypot(p.x,p.y)<100) {
      front ||= p.z>0;
      back ||= p.z<0;
    }
    turns += Math.atan2(previous.x*p.z-previous.z*p.x,previous.x*p.x+previous.z*p.z);
    previous = p;
  }
  assert.ok(front && back);
  assert.ok(Math.abs(Math.abs(turns)-2*Math.PI)<1e-6);
});

test("only the first visit starts a lap, then the Earth and wake keep moving", async () => {
  const {orbitMotion,lapSeconds} = await orbit;
  const advance = orbitMotion();
  assert.equal(advance(1,false,false).progress,0);
  assert.equal(advance(lapSeconds/2,true,false).progress,.5);
  const end = advance(lapSeconds/2,true,false);
  assert.equal(end.progress,1);
  advance(1,false,false);
  const again = advance(1,true,false);
  assert.equal(again.progress,1);
  assert.ok(again.seconds>end.seconds);
  assert.deepEqual(advance(10,true,true),again);
});

test("reduced motion skips the lap and leaving mid-orbit releases the glider", async () => {
  const {orbitMotion} = await orbit;
  const quiet = orbitMotion();
  assert.deepEqual(quiet(4,true,true),{seconds:0,progress:1});
  assert.equal(quiet(1,true,false).progress,1);
  const interrupted = orbitMotion();
  assert.ok(interrupted(1,true,false).progress<1);
  interrupted(0,false,false);
  assert.equal(interrupted(0,true,false).progress,1);
});
