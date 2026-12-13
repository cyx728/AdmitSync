const { test } = require("node:test");
const assert = require("node:assert/strict");

// CSS applies each matrix relative to the shared centre of the 1254px art.
function point(m,x,y) {
  const w=m[3]*x+m[7]*y+m[15];
  assert.ok(w>0);
  return [(m[0]*x+m[4]*y+m[12])/w,(m[1]*x+m[5]*y+m[13])/w];
}

function near([x,y],[a,b]) {
  assert.ok(Math.hypot(x-a,y-b)<1e-7);
}

const corners=[-1.075,1.075]; // full pointer travel plus idle drift

test("the two campuses share a fixed pivot and scale-independent perspective",async()=>{
  const { cameraProjection }=await import("../scripts/architecture.js");
  for(const dx of corners) for(const dy of corners) {
    const camera=cameraProjection(dx,dy,1);
    near(point(camera(0),0,0),[0,0]);
    const depths=[-18,-11,-6,5,6,13,22];
    const centres=depths.map(d=>point(camera(d),0,0));
    for(let i=1;i<centres.length;i++) {
      assert.ok((centres[i][0]-centres[i-1][0])*dx<0);
      assert.ok((centres[i][1]-centres[i-1][1])*dy<0);
    }
    for(const depth of depths) {
      const m=camera(depth);
      assert.ok(m[3]*dx<0 && m[7]*dy<0);
      for(const scale of [390/1254,785/1254,1.5]) {
        const resized=cameraProjection(dx,dy,scale)(depth);
        near(point(resized,285*scale,-410*scale),point(m,285,-410).map(v=>v*scale));
      }
    }
  }
});

test("the US steps stay joined to the column bases while the bottom advances",async()=>{
  const { cameraProjection,rotunda }=await import("../scripts/architecture.js");
  const layers={};
  rotunda((name,depth,x,y,width,height,draw,slope)=>{ layers[name]={depth,y,slope}; });
  assert.deepEqual(layers.gallery.depth,layers.reflections.depth);
  const {portico,stair}=layers;
  const seam=stair.y-627;
  for(const dx of corners) for(const dy of corners) {
    const camera=cameraProjection(dx,dy,1);
    const wall=camera(portico.depth),steps=camera(stair.depth,stair.slope);
    for(const x of [-627,0,627]) {
      near(point(steps,x,seam),point(wall,x,seam));
      assert.ok((point(steps,x,627)[0]-point(wall,x,627)[0])*dx<0);
    }
    for(const x of [-627,627]) {
      const [u,v]=point(steps,x,627);
      assert.ok(Math.abs(u)>627 && v>627);
    }
  }
});

test("the full-width layers cover the viewport even at maximum tilt",async()=>{
  const { cameraProjection }=await import("../scripts/architecture.js");
  const neutral=cameraProjection(0,0,1);
  for(const depth of [-25,-18,-6,13,22]) {
    near(point(neutral(depth),250,-300),point(neutral(0),250,-300));
    for(const dx of corners) for(const dy of corners) {
      const m=cameraProjection(dx,dy,1)(depth);
      for(const x of [-627,627]) for(const y of [-627,627]) {
        const [u,v]=point(m,x,y);
        assert.ok(u*x>627**2 && v*y>627**2);
      }
    }
  }
});
