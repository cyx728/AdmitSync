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

for(const [width,height,compact] of [[1440,844,false],[390,792,true],[320,628,true]]) {
  test(`all nine docks alternate and every glide is continuous at ${width}px`,async t=>{
    const {landing,chapterPoint}=await import("../scripts/flight.js");
    global.scrollY=0;
    global.innerHeight=height;
    t.after(()=>{delete global.scrollY;delete global.innerHeight;});
    const path=sections.map(id=>landing(scene(id,width,height,compact),compact,compact,0,height,width));
    for(const [i,[x,y,span]] of path.entries()) {
      assert.ok(i%2 ? x>width*.5 : x<width*.5,sections[i]);
      assert.ok(x>0 && x<width && y>0 && y<height && span>0);
      if(i===0) continue;
      const a=path[i-1],b=path[i];
      const at=u=>chapterPoint(sections[i-1],a,b,u,0,height,compact);
      const start=at(0),end=at(1);
      assert.deepEqual([start.x,start.h,start.span],a);
      assert.ok(Math.hypot(end.x-x,end.h-y,end.span-span)<1e-8);
      let previous=start;
      for(let j=1;j<=200;j++) {
        const point=at(j/200);
        assert.ok((point.x-previous.x)*(x-a[0])>0);
        assert.ok(Math.hypot(point.x-previous.x,point.h-previous.h)<.016*Math.max(width,height));
        assert.ok(point.h>0 && point.h<height);
        previous=point;
      }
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

test("reversal rebuilds the wake behind the plane and turns without a snap",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  const track=flightTrack();
  let pose;
  for(let i=0;i<=30;i++) pose=track(1+i/60,100+6*i,100+2*i,16*i,.4);
  assert.ok(Math.abs(pose.heading-Math.atan2(-2,6))<1e-6);
  for(let i=1;i<=20;i++) {
    const prev=pose.heading;
    pose=track(1.5-i/60,280-6*i,160-2*i,480+16*i,.4);
    assert.ok(Math.abs(pose.heading-prev)<.31);
    assert.equal(pose.points.length,i+1);
    assert.ok(pose.points[0].x>pose.points.at(-1).x);
  }
  assert.ok(Math.cos(pose.heading-Math.atan2(2,6))>.999999);
});

test("both approaches settle at the same natural angle without locking onto copy",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  const {restAngle}=await import("../scripts/flight.js");
  for(const id of sections.slice(1)) {
    const bearing=restAngle(id);
    assert.ok(Math.abs(bearing)<Math.PI/6);
    for(const direction of [-1,1]) {
      const track=flightTrack();
      let pose;
      for(let i=0;i<=85;i++) {
        const gap=Math.max(0,60-i);
        pose=track(4-direction*gap/60,300-gap*direction,200+gap*5,16*i,bearing);
        assert.ok(Math.cos(pose.heading)>0);
      }
      assert.ok(Math.abs(pose.heading-bearing)<1e-6);
      assert.equal(pose.opacity,0);
      assert.equal(pose.steering,false);
    }
  }
});

test("vertical climbs, leftward dives and rapid reversals keep a right-facing nose",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  const track=flightTrack();
  for(let i=0;i<200;i++) {
    const pose=track(2+.47*Math.sin(i/20),400-Math.floor(i/30),300+90*Math.cos(i/10),i*16,.7);
    assert.ok(Math.cos(pose.heading)>.2);
    if(i===20) assert.ok(pose.opacity>0 && pose.points.length>2);
  }
});
