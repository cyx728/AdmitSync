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

test("both gliders keep a right-facing nose through the full orbit and settle on the title", async () => {
  const {orbitPath,orbitPilot} = await orbit;
  const path = orbitPath(await spinningEarth());
  for(const mobile of [false,true]) {
    const {plane,aim} = orbitPilot(mobile);
    const keel = plane.getObjectByName("Keel").geometry.attributes.position;
    const nose = plane.position.clone().fromBufferAttribute(keel,1);
    const forward = nose.sub(plane.position.clone().fromBufferAttribute(keel,0)).normalize();
    for(let i=0;i<=128;i++) {
      const tangent = path.getTangentAt(i/128);
      const bearing=1.25;
      aim(tangent,.19*Math.sin(2*Math.PI*i/128),bearing,i===128 ? 1 : 0);
      const nose=forward.clone().applyQuaternion(plane.quaternion);
      assert.ok(nose.x>0);
      if(i===128) assert.ok(Math.abs(Math.atan2(nose.y,nose.x)-bearing)<1e-6);
      else assert.ok(nose.y*tangent.y>=-1e-9);
    }
  }
});

test("a quick page turn starts a direct 85% speed glide with no wait or extra orbit", async () => {
  const {globeDeparture}=await import("../scripts/flight.js");
  const step=globeDeparture();
  assert.equal(step(280,700,true,0),null);
  assert.equal(step(0,700,true,5),null);
  const {chapterMs}=await import("../scripts/flight-timing.js");
  for(let t=0;t<chapterMs;t+=50) {
    assert.deepEqual(step(700,700,true,10+t),{fly:t/chapterMs,moving:true});
  }
  assert.equal(step(700,700,true,11+chapterMs),null);
  assert.equal(step(700,700,true,8000),null);
});

test("reversing, jumping past summer or reducing motion cancels the departure", async () => {
  const {globeDeparture}=await import("../scripts/flight.js");
  const step=globeDeparture();
  for(const [offset,enabled] of [[-50,true],[240,false],[600,true],[1400,true]]) {
    step(0,700,true,0);
    assert.equal(step(700,700,true,10).fly,0);
    assert.equal(step(offset,700,enabled,50),null);
    assert.equal(step(300,700,true,60),null);
  }
});

test("a partial drag starts the glide, pauses in place and resumes without jumping", async () => {
  const {globeDeparture}=await import("../scripts/flight.js");
  const read=globeDeparture();
  read(0,800,true,0);
  assert.equal(read(80,800,true,10).fly,0);
  assert.ok(read(80,800,true,30).fly>0);
  assert.ok(read(80,800,true,100).moving);
  for(let t=270;t<6000;t+=100) assert.deepEqual(read(80,800,true,t),{fly:.1,moving:false});
  const resumed=read(800,800,true,6110);
  assert.ok(resumed.moving && resumed.fly>.1 && resumed.fly<.25);
  assert.equal(read(0,800,true,6150),null);
  assert.equal(read(800,800,true,6200).fly,0);
  assert.ok(read(800,800,true,50000).fly<.15);
});

test("the descent goes straight from the live aircraft to the summer dock without a detour", async () => {
  const {descentPoint}=await import("../scripts/flight.js");
  for(const [start,end] of [
    [[859,383],[354,426]], [[190,585],[56,635]], [[120,240],[230,310]],
  ]) {
    assert.deepEqual(descentPoint(start,end,0),start);
    assert.deepEqual(descentPoint(start,end,1),end);
    let [x,y]=start;
    for(let i=1;i<=100;i++) {
      const [u,v]=descentPoint(start,end,i/100);
      assert.ok(v>y && v<=end[1]);
      assert.ok(Math.abs(u-end[0])<Math.abs(x-end[0]));
      x=u;
      y=v;
    }
  }
});

test("the flight renderer cannot intercept input or move the document", () => {
  const source=require("node:fs").readFileSync(require.resolve("../scripts/flight.js"),"utf8");
  assert.doesNotMatch(source,/floatGlobe|overlay\.(?:prepend|append)\(globe\)/);
  assert.doesNotMatch(source,/\b(?:preventDefault|scrollTo|scrollBy|scrollIntoView)\s*\(/);
  assert.doesNotMatch(source,/addEventListener\(["'](?:wheel|touchmove|keydown)["']/);
});

test("leaving midway through entry freezes the launch pose while Earth keeps spinning", async () => {
  const {orbitMotion}=await orbit;
  const motion=orbitMotion();
  const before=motion(1.2,true,false);
  assert.ok(before.progress>0 && before.progress<1);
  for(let i=0;i<12;i++) {
    const frame=motion(.1,true,false,true);
    assert.equal(frame.progress,before.progress);
    assert.ok(frame.seconds>before.seconds);
  }
  assert.equal(motion(0,false,false).progress,0);
});

test("each visit starts exactly one lap without resetting the Earth or wake clock", async () => {
  const {orbitMotion,lapSeconds} = await orbit;
  const advance = orbitMotion();
  assert.equal(advance(1,false,false).progress,0);
  assert.equal(lapSeconds,3.6/.85);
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

test("satellite lighting follows the site clock without rotating in reduced motion", async () => {
  const {earthView}=await import("../scripts/satellite-earth.js");
  const T=await three;
  const sphere=await spinningEarth();
  const light=new T.Vector2(),drift={value:0};
  sphere.material={uniforms:{light:{value:light},drift}};
  const globe=earthView(sphere,48);
  const start=sphere.rotation.clone();
  for(const [mode,weights] of [["day",[0,0]],["sunset",[1,0]],["night",[0,1]]]) {
    globe.update(1,true,1,1,mode);
    assert.deepEqual(light.toArray(),weights);
    assert.ok(sphere.rotation.equals(start));
    assert.equal(drift.value,0);
  }
  globe.update(.1,false,0,0,"sunset");
  assert.ok(light.x>0 && light.y>0 && Math.abs(light.x+light.y-1)<1e-8);
  assert.ok(Math.abs(sphere.rotation.y-start.y-.1*2*Math.PI/48)<1e-8);
});

test("manual globe inspection works with motion disabled and leaves the flight dock fixed", async () => {
  const {earthView}=await import("../scripts/satellite-earth.js");
  const {orbitPath}=await orbit;
  const T=await three;
  const sphere=await spinningEarth();
  sphere.material={uniforms:{light:{value:new T.Vector2()},drift:{value:0}}};
  const start=sphere.rotation.clone(),curve=orbitPath(sphere);
  const dock=curve.getPointAt(0),side=curve.getPointAt(.25);
  const globe=earthView(sphere,48);
  const canvas=new EventTarget();
  canvas.clientWidth=480;
  canvas.setPointerCapture=()=>{};
  globe.bind(canvas,()=>globe.update(0,true,0,0,"day"));
  const send=(event,props={})=>canvas.dispatchEvent(Object.assign(new Event(event),props));
  send("pointerdown",{pointerId:4,isPrimary:true,button:0,clientX:50,clientY:50});
  send("pointermove",{pointerId:4,clientX:160,clientY:310});
  send("lostpointercapture",{pointerId:4});
  assert.ok(sphere.rotation.y>start.y);
  assert.equal(sphere.rotation.x,Math.PI/2);
  assert.ok(curve.getPointAt(0).equals(dock));
  assert.ok(curve.getPointAt(.25).equals(side));
  send("dblclick");
  assert.ok(sphere.rotation.equals(start));
  send("keydown",{key:"ArrowLeft"});
  assert.ok(sphere.rotation.y<start.y);
  send("keydown",{key:"Home"});
  assert.ok(sphere.rotation.equals(start));
});
