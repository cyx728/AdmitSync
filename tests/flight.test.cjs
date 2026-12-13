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
