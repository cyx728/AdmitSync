const { test } = require("node:test");
const assert = require("node:assert/strict");

// Positions in document coordinates relative to the start of the US section.
// Each copy rectangle includes the same padding as the dashed flight path.
const layouts = [
  { width:1440, seam:844, us:[89,673,261,583], hk:[379,1060,908,1189],
    start:[1357,150,82], end:[324,1265,120] },
  { width:390, seam:792, us:[11,379,68,297], hk:[11,379,868,1097],
    start:[343,437,59], end:[152,1190,66] },
  { width:320, seam:628, us:[7,313,40,306], hk:[10,310,678,976],
    start:[281,331,49], end:[125,1014,54] },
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

test("native scroll glides for 1.2s, reverses in place and skips distant stops", async () => {
  const {followScroll}=await import("../scripts/flight-timing.js");
  const glide=followScroll();
  assert.equal(glide(2,0),2);
  for(let t=100;t<=1200;t+=100) {
    assert.ok(Math.abs(glide(3,t)-(2+t/1200))<1e-9);
  }
  assert.ok(glide(2,1300)<3);
  assert.equal(glide(3,1400),3);
  assert.equal(glide(7,1500),7);
  assert.equal(glide(6,1600,true),6);
});

test("a wheel turn carries the glider off the globe without a second delay",async()=>{
  const {globeDeparture}=await import("../scripts/flight.js");
  const glide=globeDeparture();
  glide(0,800,true,0,true);
  assert.deepEqual(glide(400,800,true,600,true),{fly:.5,moving:false});
  assert.equal(glide(800,800,true,1200,true),null);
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
    ["intro",.5,.68,.8,.17,.13],["hk",.512,.23,.38,.31,.24],
    ["summer",.3,.6,.87,.39,-.16],["flags",.87,.39,.125,.19,.22],
    ["map",.125,.19,.88,.52,-.1],
  ]) {
    const a=[x1,y1],b=[x2,1+y2];
    assert.deepEqual(chapterPoint(id,a,b,0,1,1),a);
    assert.deepEqual(chapterPoint(id,a,b,1,1,1),b);
    const [x,y]=chapterPoint(id,a,b,.5,1,1);
    assert.ok(Math.abs(y-.5-(y1+y2)/2-bow)<1e-9);
    if(id==="hk") assert.ok(x>.68);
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
