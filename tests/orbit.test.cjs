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

test("both orbital gliders point along the signed 3D tangent throughout a lap", async () => {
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
      const nose=forward.clone().applyQuaternion(plane.quaternion);
      assert.ok(nose.distanceTo(tangent)<1e-6);
    }
  }
});

test("a partial drag off Earth pauses and resumes on the shared clock",async()=>{
  const {followScroll}=await import("../scripts/flight-timing.js");
  const read=followScroll();
  assert.equal(read(4,0),4);
  assert.ok(read(4.1,50)>4);
  for(let t=200;t<6000;t+=100) assert.equal(read(4.1,t),4.1);
  const resumed=read(5,6110);
  assert.ok(resumed>4.1 && resumed<4.25);
  assert.equal(read(4,6150,true),4);
  assert.equal(read(7,6200),7);
});

test("both approaches meet the orbit at the live limb with matching span and tangent",async()=>{
  const {makeRoute}=await import("../scripts/flight-route.js");
  const {orbitWindow}=await import("../scripts/flight-timing.js");
  const {orbitPath,orbitGate,orbitPilot,orbitDock,gate}=await orbit;
  const path=orbitPath(await spinningEarth());
  for(const mobile of [false,true]) {
    const width=mobile ? 390 : 1360;
    const box=mobile ? {left:15,top:340,width:360} : {left:640,top:66,width:720};
    const {plane}=orbitPilot(mobile);
    path.getPointAt(gate,plane.position);
    plane.scale.setScalar(57*(1+plane.position.z*.00062));
    const limb=orbitGate(box,path),tangent=path.getTangentAt(gate);
    for(const [adjacent,adj,sign] of [["uk",[width*.83,125,70],1],["summer",[width*.15,650,70],-1]]) {
      const point=orbitDock({...box,top:box.top+sign*764*orbitWindow},plane);
      const [x,y,span]=limb.dock;
      const shifted=[x,y+sign*764*orbitWindow,span];
      const arrival=makeRoute(adjacent,"other",adj,shifted,width,56,764,0,limb);
      const departure=makeRoute("other",adjacent,shifted,adj,width,56,764,0,limb);
      for(const p of [arrival(1),departure(0)]) {
        assert.ok(Math.hypot(p.x-point[0],p.h-point[1],p.span-point[2])<1e-7);
        assert.ok(Math.cos(Math.atan2(-p.dh,p.dx)-Math.atan2(tangent.y,tangent.x))>.999999);
      }
    }
  }
});

test("every visit covers a quarter on arrival and three quarters on departure",async()=>{
  const {orbitPhase,orbitPath}=await orbit;
  const {orbitWindow}=await import("../scripts/flight-timing.js");
  const path=orbitPath(await spinningEarth());
  for(const leaving of [false,true]) {
    const at=u=>orbitPhase(orbitWindow*(leaving ? u : 1-u),leaving);
    assert.equal(at(0),leaving ? 0 : .75);
    assert.equal(at(1),leaving ? .75 : 1);
    let radians=0;
    for(let i=0;i<180;i++) {
      const start=at(i/180),end=at((i+1)/180);
      assert.ok(end>start);
      radians+=path.getTangentAt(start).angleTo(path.getTangentAt(end));
    }
    assert.ok(Math.abs(radians-(leaving ? 1.5 : .5)*Math.PI)<1e-8);
    const pause=at(.4);
    at(.63);
    assert.equal(at(.4),pause);
    assert.equal(at(0),leaving ? 0 : .75);
  }
});

test("the flight renderer cannot intercept input or move the document", () => {
  const source=require("node:fs").readFileSync(require.resolve("../scripts/flight.js"),"utf8");
  assert.doesNotMatch(source,/floatGlobe|overlay\.(?:prepend|append)\(globe\)/);
  assert.doesNotMatch(source,/\b(?:preventDefault|scrollTo|scrollBy|scrollIntoView)\s*\(/);
  assert.doesNotMatch(source,/addEventListener\(["'](?:wheel|touchmove|keydown)["']/);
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

async function globeFixture(quiet=false) {
  const {earthView}=await import("../scripts/satellite-earth.js");
  const T=await three;
  const sphere=await spinningEarth();
  sphere.material={uniforms:{light:{value:new T.Vector2()},drift:{value:0}}};
  const start=sphere.rotation.clone();
  const pole=()=>new T.Vector3(0,1,0).applyQuaternion(sphere.quaternion);
  const original=pole();
  const globe=earthView(sphere,48);
  const canvas=new EventTarget();
  canvas.getBoundingClientRect=()=>({left:10,top:20,width:720});
  canvas.setPointerCapture=()=>{};
  const update=(dt=0,x=0,y=0)=>globe.update(dt,quiet,x,y,"day");
  globe.bind(canvas,()=>update(),{width:360,x:176,y:174});
  const send=(type,props={},time=0)=>{
    const event=Object.assign(new Event(type),props);
    Object.defineProperty(event,"timeStamp",{value:time});
    canvas.dispatchEvent(event);
  };
  // Coordinates in the equatorial and polar directions, in globe radii.
  const point=(type,east,north,time=0,id=4)=>{
    const c=Math.cos(start.z),s=Math.sin(start.z);
    send(type,{pointerId:id,isPrimary:true,button:0,
      clientX:362+257*(c*east-s*north),clientY:368+257*(-s*east-c*north)},time);
  };
  return {sphere,start,globe,send,point,update,checkPole(){
    assert.ok(pole().distanceTo(original)<1e-12);
  }};
}

test("manual inspection rotates about the same pole and keeps the flight dock fixed", async () => {
  const {orbitPath}=await orbit;
  const {sphere,start,point,send,checkPole,update}=await globeFixture(true);
  const curve=orbitPath(sphere),dock=curve.getPointAt(0),side=curve.getPointAt(.25);
  point("pointerdown",0,0);
  point("pointermove",0,.6,30);
  assert.ok(Math.abs(sphere.rotation.y-start.y)<1e-12);
  point("pointermove",.4,.6,60);
  point("pointerup",.4,.6,70);
  const moved=sphere.rotation.y;
  assert.ok(moved>start.y);
  update(2,1,1);
  assert.equal(sphere.rotation.y,moved);
  checkPole();
  assert.ok(orbitPath(sphere).getPointAt(0).distanceTo(dock)<1e-10);
  assert.ok(orbitPath(sphere).getPointAt(.25).distanceTo(side)<1e-10);
  send("dblclick");
  assert.ok(sphere.rotation.equals(start));
  send("keydown",{key:"ArrowLeft"});
  assert.ok(sphere.rotation.y<start.y);
  send("keydown",{key:"ArrowUp"});
  checkPole();
  send("keydown",{key:"Home"});
  assert.ok(sphere.rotation.equals(start));
});

test("equatorial hover, continuous drag and damped release preserve axial tilt",async()=>{
  const {sphere,start,point,update,checkPole,globe}=await globeFixture();
  update(.1,.9,.4);
  const hovered=sphere.rotation.y;
  assert.ok(hovered>start.y+.1*2*Math.PI/48);
  point("pointerdown",0,0);
  update(.1,-1,-1);
  assert.equal(sphere.rotation.y,hovered);
  point("pointermove",.5,0,40,7);
  assert.equal(sphere.rotation.y,hovered);
  point("pointermove",.5,0,50);
  assert.ok(Math.abs(sphere.rotation.y-hovered-Math.asin(.5/Math.cos(start.x)))<1e-10);
  point("pointermove",4,0,90);
  assert.ok(sphere.rotation.y-hovered>Math.PI*2);
  point("pointerup",4,0,100);
  assert.equal(globe.dragging,false);
  const last=sphere.rotation.y;
  update(.1);
  const coast=sphere.rotation.y-last;
  update(.1);
  assert.ok(coast>0 && sphere.rotation.y-last<2*coast);
  update(4);
  const held=sphere.rotation.y;
  update(.1);
  assert.ok(Math.abs(sphere.rotation.y-held)<1e-6);
  update(1);
  assert.ok(sphere.rotation.y>held);
  checkPole();
});

test("a cancelled touch scroll restores the grabbed longitude and stops inertia",async()=>{
  const {sphere,start,point,globe,update,checkPole}=await globeFixture();
  point("pointerdown",1.2,0);
  assert.equal(globe.dragging,false);
  point("pointerdown",.05,.97);
  point("pointermove",.2,.9,30);
  point("pointercancel",.2,.9,40);
  update(.25);
  assert.ok(sphere.rotation.equals(start));
  checkPole();
});
