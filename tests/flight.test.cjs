const { test } = require("node:test");
const assert = require("node:assert/strict");

// Positions in document coordinates relative to the start of the US section.
// Each copy rectangle includes the same padding as the dashed flight path.
const layouts = [
  { width:1440, seam:844, us:[89,673,261,583], hk:[379,1060,908,1189],
    start:[1357,150,82], end:[324,1265,120] },
  { width:390, seam:792, us:[11,379,68,297], hk:[11,379,868,1097],
    start:[105,330,51], end:[60,1160,60] },
  { width:320, seam:628, us:[7,313,40,306], hk:[10,310,678,976],
    start:[86,333,42], end:[50,1030,50] },
];

for(const {width,seam,us,hk,start,end} of layouts) {
  test(`US to Hong Kong path stays clear of copy at ${width}px`,async()=>{
    const { harbourRoute }=await import("../scripts/flight.js");
    const route=harbourRoute(start,end,us,hk,width,seam);
    assert.deepEqual(route.at(0),start.slice(0,2));
    assert.deepEqual(route.at(1).map(Math.round),end.slice(0,2));
    let previous=start;
    for(let i=1;i<=500;i++) {
      const [x,y]=route.at(i/500);
      assert.ok(x>0 && x<width && y>0 && y<2*seam);
      assert.ok(Math.hypot(x-previous[0],y-previous[1])<.016*Math.max(seam,width));
      for(const [left,right,top,bottom] of [us,hk]) {
        assert.ok(x<=left+12 || x>=right-12 || y<=top+8 || y>=bottom-8);
      }
      previous=[x,y];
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

test("a wheel turn carries the glider off the globe without a second delay",async()=>{
  const {globeDeparture}=await import("../scripts/flight.js");
  const glide=globeDeparture();
  const {chapterMs}=await import("../scripts/flight-timing.js");
  glide(0,800,true,0,true);
  assert.deepEqual(glide(400,800,true,chapterMs/2,true),{fly:.5,moving:false});
  assert.equal(glide(800,800,true,chapterMs,true),null);
});

test("a narrow path clears stacked copy and returns to its original dock",async()=>{
  const {passCopy}=await import("../scripts/flight.js");
  for(const width of [320,390,768]) {
    const blocks=[{top:100,bottom:350,clearance:42}];
    for(let y=100;y<=350;y+=5) {
      const [x,h,bank]=passCopy(width*.38,y,width,blocks);
      assert.ok(x>0 && x<width*.06);
      assert.equal(h,y);
      assert.equal(bank,1);
    }
    assert.deepEqual(passCopy(98,392,width,blocks),[98,392,0]);
  }
});

test("chapter curves vary in both axes and preserve each landing in either direction",async()=>{
  const {chapterPoint}=await import("../scripts/flight.js");
  for(const [id,x1,y1,x2,y2,bow] of [
    ["intro",.345,.68,.105,.15,.05625],["hk",.072,.68,.115,.265,.19875],
    ["summer",.185,.6,.067,.455,-.10875],["flags",.067,.455,.17,.23,.20625],
    ["map",.17,.23,.115,.55,-.1725],
  ]) {
    const a=[x1,y1],b=[x2,1+y2];
    assert.deepEqual(chapterPoint(id,a,b,0,1,1),a);
    assert.deepEqual(chapterPoint(id,a,b,1,1,1),b);
    const [x,y]=chapterPoint(id,a,b,.5,1,1);
    assert.ok(Math.abs(y-.5-(y1+y2)/2-bow)<1e-9);
    if(id==="intro") assert.ok(x<.33);
    if(id==="hk") assert.ok(x>.45 && x<.52 && y-.5>.5);
    for(let i=0;i<=100;i++) {
      const u=i/100,[px,py]=chapterPoint(id,a,b,u,1,1);
      assert.ok(px>.05 && px<.95 && py-u>.06 && py-u<.94);
    }
  }
});

test("stacked UK copy has a right-hand corridor",async()=>{
  const {passCopy}=await import("../scripts/flight.js");
  const blocks=[{top:100,bottom:350,clearance:42,right:true}];
  assert.ok(passCopy(180,200,400,blocks)[0]>400*.94);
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

test("both approaches settle on the same title and always face right",async()=>{
  const {flightTrack,rightBearing}=await import("../scripts/flight-heading.js");
  for(const [dx,dy] of [[103,246],[140,-345],[598,100],[188,-384],[42,0]]) {
    const bearing=rightBearing(dx,dy);
    assert.ok(Math.abs(bearing-Math.atan2(-dy,dx))<1e-9);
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
