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
  test(`the hero is centered, subsequent docks alternate and every glide is continuous at ${width}px`,async t=>{
    const {landing,chapterPoint}=await import("../scripts/flight.js");
    global.scrollY=0;
    global.innerHeight=height;
    t.after(()=>{delete global.scrollY;delete global.innerHeight;});
    const path=sections.map(id=>landing(scene(id,width,height,compact),compact,compact,0,height,width));
    for(const [i,[x,y,span]] of path.entries()) {
      if(i===0) assert.equal(x,width/2);
      else assert.ok(i%2 ? x>width*.5 : x<width*.5,sections[i]);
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
    for(let i=0;i<=16;i++) {
      const heading=i*Math.PI/16;
      aimPlane(plane,heading,.26,.19);
      const nose=forward.clone().applyQuaternion(plane.quaternion);
      const alignment=(nose.x*Math.cos(heading)+nose.y*Math.sin(heading))/Math.hypot(nose.x,nose.y);
      assert.ok(alignment>.999999);
    }
  }
});

test("reversing the route turns the nose and rebuilds the wake on the first frame",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  const track=flightTrack();
  let pose;
  for(let i=0;i<=30;i++) pose=track(1+i/60,100+6*i,100+2*i,16*i,.4);
  assert.ok(Math.abs(pose.heading-Math.atan2(2,6))<1e-6);
  for(let i=1;i<=20;i++) {
    pose=track(1.5-i/60,280-6*i,160-2*i,480+16*i,.4);
    assert.ok(Math.cos(pose.heading-Math.atan2(2,-6))>.999999);
    assert.equal(pose.points.length,i+1);
    assert.ok(pose.points[0].x>pose.points.at(-1).x);
  }
});

test("a stop retains its incoming course, including vertical and leftward arrivals",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  for(const [dx,dy] of [[1,2],[-1,2],[-1,-2],[1,-2],[0,1],[0,-1]]) {
    const track=flightTrack();
    track(2.9,100,200,0,.7);
    for(let i=1;i<=12;i++) {
      const pose=track(3,100+dx,200+dy,16*i,.7);
      assert.ok(Math.cos(pose.heading-Math.atan2(Math.abs(dy),dx))>.999999);
      assert.equal(pose.opacity,0);
    }
  }
});

test("every nose follows the upper projection of its cubic tangent, even on long frames",async()=>{
  const {flightTrack}=await import("../scripts/flight-heading.js");
  const {chapterPoint}=await import("../scripts/flight.js");
  for(const [i,id] of sections.slice(0,-1).entries()) {
    for(const compact of [true,false]) {
      const a=[i%2 ? 800 : 120,180,70], b=[i%2 ? 120 : 800,480,80];
      const at=u=>chapterPoint(id,a,b,u,52,740,compact);
      const track=flightTrack();
      let previous=0,now=0;
      for(const u of [0,.02,.23,.62,.995,.97,.75,.45,.44,.52,.26,.01]) {
        const sample=at(u);
        const pose=track(i+u,sample.x,sample.h,now+=90,0,false,sample);
        if(u) {
          const step=Math.sign(u-previous)*.00001;
          const before=at(u-step),after=at(u+step);
          const expected=Math.atan2(Math.abs(before.h-after.h),after.x-before.x);
          assert.ok(pose.heading>=0 && pose.heading<=Math.PI);
          assert.ok(Math.cos(pose.heading-expected)>.999999,id);
        }
        previous=u;
      }
    }
  }
});

test("turns through the upper half circle pass through up in both directions",async()=>{
  const {upperHeading,turnHeading}=await import("../scripts/flight-heading.js");
  const {restAngle}=await import("../scripts/flight.js");
  for(const id of sections) assert.ok(restAngle(id)>=0 && restAngle(id)<=Math.PI);
  for(const dy of [-1,1]) {
    assert.equal(upperHeading(0,dy),Math.PI/2);
    assert.equal(upperHeading(1,dy),Math.PI/4);
    assert.equal(upperHeading(-1,dy),3*Math.PI/4);
  }
  for(const from of [0,Math.PI]) {
    const to=Math.PI-from;
    const half=turnHeading(from,to,90);
    assert.equal(half,Math.PI/2);
    assert.equal(turnHeading(half,to,100),to);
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
