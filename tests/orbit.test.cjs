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

test("the circle stays perpendicular to the Earth's spin axis for a full turn", async () => {
  const {orbitPath} = await orbit;
  const T = await three;
  const earth = await spinningEarth();
  const path = orbitPath(earth);
  const start = path.getPointAt(0);
  const centre=start.clone().lerp(path.getPointAt(.5),.5);
  assert.ok(start.z>150 && Math.hypot(start.x,start.y)<1e-6);
  assert.ok(start.distanceTo(path.getPointAt(1)) < 1e-6);
  assert.ok(path.getTangentAt(0).dot(path.getTangentAt(1)) > .999);
  let front = false, back = false, turns = 0;
  let previous = start.clone().sub(centre);
  for(let i=1;i<=500;i++) {
    const u = i/500, p = path.getPointAt(u);
    assert.ok(Math.abs(p.length()-start.length())<1e-6);
    const tangent = path.getTangentAt(u);
    assert.ok(Math.abs(tangent.dot(p))<1e-6);
    assert.ok(tangent.dot(path.getPointAt(u+.0001).sub(path.getPointAt(u-.0001)).normalize())>.999999);
    const projected = Math.hypot(p.x,p.y);
    earth.rotation.y+=2*Math.PI/500;
    const axis = new T.Vector3(0,1,0).applyQuaternion(earth.quaternion);
    const radial=p.clone().sub(centre);
    assert.ok(Math.abs(axis.dot(radial))<1e-6);
    assert.ok(Math.abs(radial.length()*2*Math.PI-path.length)<1e-6);
    assert.ok(Math.abs(axis.dot(tangent))<1e-6);
    assert.ok(orbitPath(earth).getPointAt(u).distanceTo(p)<1e-6);
    if (projected<128) {
      front ||= p.z>0;
      back ||= p.z<0;
    }
    turns += previous.angleTo(radial);
    previous = radial;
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
      assert.ok(Math.abs(point.dot(axis)-path.getPointAt(0).dot(axis))<1e-6);
      assert.ok(point.length()>150);
      assert.ok(axis.clone().cross(point).normalize().dot(path.getTangentAt(u))>.999999);
    }
  }
});

test("the centre dock keeps the downward heading on arrival and departure", async () => {
  const {orbitPath} = await orbit;
  const path=orbitPath(await spinningEarth());
  for(let i=-12;i<=12;i++) {
    const direction=path.getTangentAt(1+i/100);
    assert.ok(direction.x>0 && direction.y<0);
  }
  const dock=path.getPointAt(1);
  assert.equal(dock.x,0);
  assert.equal(dock.y,0);
  assert.ok(dock.z>150);
});

test("both gliders point along the flight path even when banking", async () => {
  const {orbitPath,orbitPilot} = await orbit;
  const path = orbitPath(await spinningEarth());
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

test("the exit lap advances with the page and ends before the summer landing", async () => {
  const {globeDeparture,departureLap}=await import("../scripts/flight.js");
  const {orbitMotion,lapSeconds}=await orbit;
  for(const end of [.26,.36,.56]) {
    const departure=globeDeparture(), advance=orbitMotion();
    assert.equal(departure(280,700,true),null);
    assert.equal(departure(0,700,true),null);
    advance(lapSeconds,true,false);
    let last=1;
    for(let offset=2;offset<699;offset++) {
      const fraction=departure(offset,700,true);
      assert.equal(fraction,offset/700);
      const lap=departureLap(fraction,end);
      const p=advance(.01,true,false,lap).progress;
      if(fraction<end) assert.ok(p>last && p<2);
      else assert.equal(p,2);
      last=p;
    }
    assert.equal(departure(700,700,true),null);
  }
});

test("upward scroll, reduced motion and direct jumps bypass the extra lap", async () => {
  const {globeDeparture}=await import("../scripts/flight.js");
  const step=globeDeparture();
  for(const [offset,enabled] of [[-50,true],[240,false],[700,true],[1400,true]]) {
    step(0,700,true);
    assert.equal(step(offset,700,enabled),null);
    assert.equal(step(300,700,true),null);
  }
});

test("stopping or reversing a drag tracks its position without a timer", async () => {
  const {globeDeparture,departureLap}=await import("../scripts/flight.js");
  const read=globeDeparture();
  read(0,800,true);
  const at=offset=>departureLap(read(offset,800,true),.5);
  const first=at(60);
  assert.ok(first>0 && first<1);
  assert.equal(at(60),first);
  assert.equal(at(540),1);
  assert.equal(at(60),first);
  assert.equal(read(0,800,true),null);
  assert.equal(at(60),first);
  assert.equal(read(-60,800,true),null);
});

test("the flight renderer cannot intercept input or move the document", () => {
  const source=require("node:fs").readFileSync(require.resolve("../scripts/flight.js"),"utf8");
  assert.doesNotMatch(source,/\b(?:preventDefault|scrollTo|scrollBy|scrollIntoView)\s*\(/);
  assert.doesNotMatch(source,/addEventListener\(["'](?:wheel|touchmove|keydown)["']/);
});

test("a departure during entry starts at the current position and travels exactly one more turn", async () => {
  const {orbitMotion}=await orbit;
  const motion=orbitMotion();
  const before=motion(1.2,true,false).progress;
  assert.equal(motion(.1,true,false,0).progress,before);
  assert.equal(motion(.9,true,false,.5).progress,before+.5);
  assert.equal(motion(.9,true,false,1).progress,before+1);
  assert.equal(motion(0,false,false).progress,0);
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
