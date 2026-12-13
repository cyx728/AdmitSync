const { test } = require("node:test");
const assert = require("node:assert/strict");
const orbit = import("../scripts/orbit.js");

test("a single tilted circle returns to the same dock on the same heading", async () => {
  const {orbitPath} = await orbit;
  const path = orbitPath();
  const start = path.getPointAt(0);
  assert.deepEqual(start.toArray(),[291-176,174-69,6]);
  assert.ok(start.distanceTo(path.getPointAt(1)) < 1e-6);
  assert.ok(path.getTangentAt(0).dot(path.getTangentAt(1)) > .999);
  let front = false, back = false, turns = 0;
  let previous = start;
  for(let i=1;i<=500;i++) {
    const u = i/500, p = path.getPointAt(u);
    assert.ok(Math.abs(p.length()-start.length())<1e-6);
    const tangent = path.getTangentAt(u);
    assert.ok(Math.abs(tangent.dot(p))<1e-6);
    assert.ok(tangent.dot(path.getPointAt(u+.0001).sub(path.getPointAt(u-.0001)).normalize())>.999999);
    const projected = Math.hypot(p.x,p.y);
    assert.ok(projected>start.length()*.78);
    if (projected<128) {
      front ||= p.z>0;
      back ||= p.z<0;
    }
    turns += Math.atan2(previous.x*p.y-previous.y*p.x,previous.x*p.x+previous.y*p.y);
    previous = p;
  }
  assert.ok(front && back);
  assert.ok(Math.abs(Math.abs(turns)-2*Math.PI)<1e-6);
});

test("both gliders point along the flight path even when banking", async () => {
  const {orbitPath,orbitPilot} = await orbit;
  const path = orbitPath();
  for(const mobile of [false,true]) {
    const {plane,aim} = orbitPilot(mobile);
    const keel = plane.getObjectByName("Keel").geometry.attributes.position;
    const nose = plane.position.clone().fromBufferAttribute(keel,1);
    const forward = nose.sub(plane.position.clone().fromBufferAttribute(keel,0)).normalize();
    for(let i=0;i<=128;i++) {
      const tangent = path.getTangentAt(i/128);
      aim(tangent,.19*Math.sin(2*Math.PI*i/128));
      assert.ok(forward.clone().applyQuaternion(plane.quaternion).dot(tangent)>.999999);
    }
  }
});

test("each visit starts exactly one lap without resetting the Earth or wake clock", async () => {
  const {orbitMotion,lapSeconds} = await orbit;
  const advance = orbitMotion();
  assert.equal(advance(1,false,false).progress,0);
  assert.equal(advance(lapSeconds/2,true,false).progress,.5);
  const end = advance(lapSeconds/2,true,false);
  assert.equal(end.progress,1);
  assert.equal(advance(lapSeconds*2,true,false).progress,1);
  for(let i=0;i<3;i++) {
    assert.equal(advance(0,false,false).progress,0);
    assert.equal(advance(0,true,false).progress,0);
    const again = advance(lapSeconds/2,true,false);
    assert.equal(again.progress,.5);
    assert.ok(again.seconds>end.seconds);
    assert.equal(advance(lapSeconds,true,false).progress,1);
  }
});

test("reduced motion skips the lap and leaving mid-orbit releases the glider", async () => {
  const {orbitMotion} = await orbit;
  const quiet = orbitMotion();
  assert.deepEqual(quiet(4,true,true),{seconds:0,progress:1});
  assert.equal(quiet(1,true,false).progress,1);
  const interrupted = orbitMotion();
  assert.ok(interrupted(1,true,false).progress<1);
  interrupted(0,false,false);
  assert.equal(interrupted(0,true,false).progress,0);
  assert.ok(interrupted(1,true,false).progress>0);
});
