const { test } = require("node:test");
const assert = require("node:assert/strict");
const orbit = import("../scripts/orbit.js");
const three = import("../assets/vendor/three/three.module.min.js");

async function spinningEarth() {
  const T = await three;
  const earth = new T.Object3D();
  earth.rotation.set(12*Math.PI/180,1.3,-23.44*Math.PI/180,"ZXY");
  return earth;
}

test("the circle stays in the equatorial plane throughout a full rotation", async () => {
  const {orbitPath} = await orbit;
  const T = await three;
  const earth = await spinningEarth();
  const path = orbitPath(earth);
  const start = path.getPointAt(0);
  assert.ok(start.z>0 && start.x<0);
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
    earth.rotation.y+=2*Math.PI/500;
    const axis = new T.Vector3(0,1,0).applyQuaternion(earth.quaternion);
    assert.ok(Math.abs(axis.dot(p))<1e-6);
    assert.ok(Math.abs(axis.dot(tangent))<1e-6);
    assert.ok(orbitPath(earth).getPointAt(u).distanceTo(p)<1e-6);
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

test("the path follows the model axis even when the globe tilt changes", async () => {
  const {orbitPath} = await orbit;
  const T = await three;
  const earth = await spinningEarth();
  for(const tilt of [0,.65,Math.PI/2]) {
    earth.rotation.x=tilt;
    const path = orbitPath(earth);
    const axis = new T.Vector3(0,1,0).applyQuaternion(earth.quaternion);
    for(const u of [0,.25,.5,.75]) {
      const point = path.getPointAt(u);
      assert.ok(Math.abs(point.dot(axis))<1e-6);
      assert.ok(point.length()>150);
      assert.ok(axis.clone().cross(point).normalize().dot(path.getTangentAt(u))>.999999);
    }
  }
});

test("one equatorial lap glides smoothly to the projected centre in front of the globe", async () => {
  const {orbitPath,flightPath} = await orbit;
  const earth=await spinningEarth();
  const circle=orbitPath(earth), path=flightPath(earth);
  const {lapEnd}=path;
  assert.ok(lapEnd>0 && lapEnd<1);
  for(let i=-60;i<=100;i++) {
    const u=i/100;
    assert.ok(path.getPointAt(u*lapEnd).distanceTo(circle.getPointAt(u))<1e-6);
  }
  assert.ok(path.getTangentAt(lapEnd).dot(path.getTangentAt(lapEnd+.00001))>.99999);
  for(let i=0;i<=100;i++) {
    const p=path.getPointAt(lapEnd+(1-lapEnd)*i/100);
    assert.ok(p.length()>150);
  }
  const dock=path.getPointAt(1);
  assert.equal(dock.x,0);
  assert.equal(dock.y,0);
  assert.ok(dock.z>150);
});

test("both gliders point along the flight path even when banking", async () => {
  const {flightPath,orbitPilot} = await orbit;
  const path = flightPath(await spinningEarth());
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
  const firstFrame = advance(1/60,true,false);
  assert.ok(firstFrame.progress>.001);
  const halfway = advance(lapSeconds/2-1/60,true,false);
  assert.ok(halfway.progress>.5 && halfway.progress<.6);
  const end = advance(lapSeconds/2,true,false);
  assert.equal(end.progress,1);
  assert.equal(advance(lapSeconds*2,true,false).progress,1);
  for(let i=0;i<3;i++) {
    assert.equal(advance(0,false,false).progress,0);
    assert.equal(advance(0,true,false).progress,0);
    const again = advance(lapSeconds/2,true,false);
    assert.ok(Math.abs(again.progress-halfway.progress)<1e-6);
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
