const { test } = require("node:test");
const assert = require("node:assert/strict");

const sections=["intro","us","hk","uk","other","summer","flags","map","about"];

function scene(id,width,height,compact) {
  const centered=compact || ["intro","flags","map","about"].includes(id);
  const left=width*(centered ? .09 : id==="uk" ? .59 : .07);
  const w=width*(centered ? .82 : .34);
  const box={width:w,left,right:left+w,top:height*.25,bottom:height*.58};
  const copy={getBoundingClientRect:()=>box,offsetHeight:20};
  return {id,querySelector:selector=>selector==="canvas.art" || selector===".marker" ? null : copy};
}

for(const [width,height,compact] of [[1440,844,false],[390,792,true],[320,628,true],[844,334,false]]) {
  test(`docks, nose angles and both directions of every glide at ${width}px`,async t=>{
    const {landing}=await import("../scripts/flight.js");
    const {makeRoute,restAngle}=await import("../scripts/flight-route.js");
    global.scrollY=0;
    t.after(()=>delete global.scrollY);
    const path=sections.map(id=>landing(scene(id,width,height,compact),compact,compact,0,height,width));
    const headings=[14,8,172,8,-23.44,172,8,172,8];
    const zones=[[.5,.67],[.8,compact?.65:.12],[.82,.865],[.82,.118],null,
      [.15,.78],[.855,.125],[.145,.125],[.5,.93]];
    for(const [i,[x,y,span]] of path.entries()) {
      const id=sections[i];
      assert.ok(x>0 && x<width && y>0 && y<height && span>0);
      assert.ok(Math.abs(restAngle(id)*180/Math.PI-headings[i])<1e-6,id);
      if(zones[i]) {
        assert.ok(Math.abs(x/width-zones[i][0])<.03,id);
        assert.ok(Math.abs(y/height-zones[i][1])<.06,id);
      }
    }
    for(let i=0;i<sections.length-1;i++) for(const direction of [1,-1]) {
      const a=direction>0 ? i : i+1,b=a+direction;
      const from=sections[a],to=sections[b],name=from+" to "+to;
      const at=makeRoute(from,to,path[a],path[b],width,0,height,restAngle("intro"));
      const start=at(0),end=at(1);
      for(const [point,id,index] of [[start,from,a],[end,to,b]]) {
        const [x,y,size]=path[index];
        assert.ok(Math.hypot(point.x-x,point.h-y,point.span-size)<1e-7,name);
        assert.ok(Math.cos(Math.atan2(-point.dh,point.dx)-restAngle(id))>.999999,name);
      }
      let previous=start,short=Infinity,long=0;
      for(let j=1;j<=400;j++) {
        const u=j/400,point=at(u);
        const step=Math.hypot(point.x-previous.x,point.h-previous.h);
        short=Math.min(short,step);
        long=Math.max(long,step);
        assert.ok(point.h>0 && point.h<height && point.x>0 && point.x<width,name);
        const before=at(u-.00001),after=at(u+.00001);
        const course=Math.atan2(before.h-after.h,after.x-before.x);
        assert.ok(Math.cos(Math.atan2(-point.dh,point.dx)-course)>.99999,name);
        previous=point;
      }
      assert.ok(long/short<1.12,name+" unequal steps "+long/short);
    }
  });
}

test("native glides run at 85% speed and can reverse or skip chapters", async () => {
  const {followScroll,chapterMs}=await import("../scripts/flight-timing.js");
  assert.equal(chapterMs,1200/.85);
  const glide=followScroll();
  assert.equal(glide(2,0),2);
  for(let t=100;t<=1400;t+=100) {
    assert.ok(Math.abs(glide(3,t)-(2+t/chapterMs))<1e-9);
  }
  assert.equal(glide(3,chapterMs+1),3);
  assert.ok(glide(2,1500)<3);
  assert.equal(glide(3,1600),3);
  assert.equal(glide(7,1700),7);
  assert.equal(glide(6,1800,true),6);
});

test("the hero keeps its original unrotated model at rest in both layouts",async()=>{
  const {aimPlane,foldAngle}=await import("../scripts/flight-heading.js");
  const {flightModel}=await import("../scripts/dioramas.js");
  for(const portrait of [false,true]) {
    const plane=flightModel(portrait);
    const original=plane.quaternion.clone();
    aimPlane(plane,foldAngle(plane),0,0);
    assert.ok(plane.quaternion.angleTo(original)<1e-7);
  }
});

test("both paper folds point along the actual course even while banking",async()=>{
  const {aimPlane}=await import("../scripts/flight-heading.js");
  const {flightModel}=await import("../scripts/dioramas.js");
  for(const portrait of [false,true]) {
    const plane=flightModel(portrait);
    const fold=plane.getObjectByName("Keel").geometry.attributes.position;
    const forward=plane.position.clone().fromBufferAttribute(fold,1)
      .sub(plane.position.clone().fromBufferAttribute(fold,0));
    for(let i=-16;i<=16;i++) {
      const heading=i*Math.PI/16;
      aimPlane(plane,heading,.26,.19);
      const nose=forward.clone().applyQuaternion(plane.quaternion);
      const alignment=(nose.x*Math.cos(heading)+nose.y*Math.sin(heading))/Math.hypot(nose.x,nose.y);
      assert.ok(alignment>.999999);
    }
  }
});

test("both wing panels stay uppermost through dives, turns, steering and the 3D orbit",async()=>{
  const {aimPlane,glidePitch}=await import("../scripts/flight-heading.js");
  const {flightModel}=await import("../scripts/dioramas.js");
  const {orbitPath,orbitPilot}=await import("../scripts/orbit.js");
  const T=await import("../assets/vendor/three/three.module.min.js");
  const earth=new T.Group();
  earth.rotation.set(12*Math.PI/180,0,-23.44*Math.PI/180,"ZXY");
  const orbit=orbitPath(earth);
  for(const mobile of [false,true]) {
    const plane=flightModel(mobile),pilot=orbitPilot(mobile);
    // Use the actual double-sided triangles, choosing the upper side at rest.
    const normals=[];
    for(const name of ["Far wing","Near wing"]) {
      const {attributes,index}=plane.getObjectByName(name).geometry;
      const vertex=i=>new T.Vector3().fromBufferAttribute(attributes.position,index.getX(i));
      for(let i=0;i<index.count;i+=3) {
        const a=vertex(i);
        const n=vertex(i+1).sub(a).cross(vertex(i+2).sub(a)).normalize();
        normals.push(n.y<0 ? n.negate() : n);
      }
    }
    const check=model=>{
      for(const n of normals) assert.ok(n.clone().applyQuaternion(model.quaternion).y>0);
    };
    for(let i=0;i<=360;i++) {
      const angle=i*Math.PI/180;
      for(const sign of [-1,1]) {
        for(const arc of [0,.5,1]) {
          aimPlane(plane,angle,sign*.24*arc,glidePitch(angle,arc));
          check(plane);
        }
        pilot.aim(orbit.getTangentAt(i/360).multiplyScalar(sign),.19*Math.sin(angle*2));
        check(pilot.plane);
      }
    }
    for(const x of [-1,1]) for(const y of [-1,1]) {
      const steer=.054*x-.127*y;
      plane.rotation.set(.10*y,.17*x,steer,"ZXY");
      check(plane);
      for(const heading of [.14,Math.PI-.14]) {
        aimPlane(plane,heading+steer*.54,.10*y,.17*x);
        check(plane);
      }
      pilot.aim(orbit.getTangentAt(0),.10*y,.17*x,steer);
      check(pilot.plane);
    }
  }
});

test("reversals rebuild the wake immediately and stops clear it",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  const track=flightTrack();
  for(let i=0;i<=30;i++) track(1+i/60,100+6*i,100+2*i,16*i);
  for(let i=1;i<=20;i++) {
    const points=track(1.5-i/60,280-6*i,160-2*i,480+16*i);
    assert.equal(points.length,i+1);
    assert.ok(points[0].x>points.at(-1).x && points[0].h>points.at(-1).h);
  }
  assert.deepEqual(track(1,100,100,900,true),[]);
  assert.deepEqual(track(5,180,210,920),[]);
});

test("wheel turns accelerate, brake and always progress in the requested direction",async()=>{
  const {turnProgress}=await import("../scripts/flight-timing.js");
  for(const mode of [[false,false],[true,false],[false,true]]) {
    const at=t=>turnProgress(t,...mode);
    assert.equal(at(0),0);
    assert.equal(at(1),1);
    for(let i=1;i<=500;i++) assert.ok(at(i/500)>at((i-1)/500));
    assert.ok(at(.001)<.00001 && 1-at(.999)<.00001);
  }
});

test("the large hero stays centered with the actual canvas in both layouts",async t=>{
  const {landing}=await import("../scripts/flight.js");
  global.scrollY=0;
  global.getComputedStyle=()=>({objectPosition:"50% 47%",objectFit:"cover"});
  t.after(()=>{delete global.scrollY;delete global.getComputedStyle;});
  for(const [width,height,portrait] of [[1360,764,false],[390,792,true]]) {
    const image={getBoundingClientRect:()=>({top:56,width,height})};
    const copy={getBoundingClientRect:()=>({bottom:300})};
    const intro={id:"intro",querySelector:s=>s==="canvas.art"?image:s===".copy"?copy:null};
    const [x,y,size]=landing(intro,portrait,portrait,56,height,width);
    assert.equal(x,width/2);
    assert.ok(y-0.21*size>300 && y+0.23*size<=height+56);
    assert.ok(size>width*.35 && size<=width*.87);
  }
});
