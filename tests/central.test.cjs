const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const model=import("../scripts/central-model.js");
const graphics=import("../scripts/victoria.js");
const three=import("../assets/vendor/three/three.module.min.js");

test("the Central texture and projection use the same original camera gate",async()=>{
  const {lens:{width,height,horizon,focal}}=await model;
  const bytes=fs.readFileSync(require.resolve("../assets/images/home/central.png"));
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);
  const {frameCamera}=await graphics;
  const T=await three;
  const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(height/(2*focal)),width/height,45,focal*6);
  frameCamera(camera,[0,0,width,height]);
  for(const [x,y,d] of [[1123,116,1.03],[233,835,.23],[1250,346,3.45],[50,1020,.07]]) {
    const v=new T.Vector3((x-width/2)*d,(horizon-y)*d,-d*focal).project(camera);
    assert.ok(Math.abs(width*(1+v.x)/2-x)<.001);
    assert.ok(Math.abs(height*(1-v.y)/2-y)<.001);
  }
});

test("rays hit the landmark, pier, slope, sea and three distinct ferry meshes",async()=>{
  const {centralGeometry,lens:{width,height,focal,horizon}}=await model;
  const T=await three;
  const {frameCamera}=await graphics;
  const camera=new T.PerspectiveCamera(360/Math.PI*Math.atan(height/(2*focal)),width/height,45,focal*6);
  frameCamera(camera,[0,0,width,height]);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const meshes=centralGeometry().map(g=>new T.Mesh(g,material));
  const ray=new T.Raycaster();
  function hit(x,y) {
    ray.setFromCamera(new T.Vector2(2*x/width-1,1-2*y/height),camera);
    return ray.intersectObjects(meshes,false)[0];
  }
  for(const [x,y,name] of [
    [620,120,"Sky"],[1123,124,"Two IFC"],[1125,460,"Two IFC"],[1250,410,"Victoria Peak"],
    [689,451,"Central offices"],[977,765,"Central ferry piers"],[233,813,"Ferry 1"],
    [700,799,"Ferry 2"],[1183,782,"Ferry 3"],[880,926,"Victoria Harbour"],
  ]) assert.equal(hit(x,y).object.geometry.name,name);
  const points=[[234,815],[1183,782],[1125,500],[1250,410]].map(pair=>hit(...pair).point);
  frameCamera(camera,[0,0,width,height],8,0);
  const travel=points.map((p,i)=>(p.project(camera).x+1)*width/2-[234,1183,1125,1250][i]);
  assert.ok(travel[0]<travel[1] && travel[1]<travel[2] && travel[2]<0 && travel[3]>0);
  assert.ok(travel[3]-travel[0]>20);
});

test("mobile crops clear both languages and never stretch the last row of the water",async()=>{
  const {harbourGate}=await graphics;
  for(const [w,h,copy,wide] of [
    [390,792,265,false],[390,792,333,false],[320,516,280,false],[768,972,310,false],
    [1440,844,395,true],[844,334,200,true],[1920,900,320,true],
  ]) {
    const [x,y,width,height]=harbourGate(w,h,copy,wide);
    const crown=(116-y)*h/height;
    assert.ok(x>=0 && x+width<=1536);
    assert.ok(x<1073 && x+width>1178);
    assert.ok(crown>(wide?0:copy));
    assert.ok(y+height<1024 && y+height>850);
  }
});

test("the glider banks down beside MIT and arrives over the lower right of the harbour",async()=>{
  const {makeRoute}=await import("../scripts/flight-route.js");
  for(const [w,h,from,to] of [[1440,844,[1148,100,95],[1202,730,95]],[390,792,[318,302,51],[316,685,51]]]) {
    const at=makeRoute("us","hk",from,to,w,0,h);
    let rightmost=0;
    for(let i=0;i<=500;i++) {
      const {x,h:y,span,dx,dh}=at(i/500);
      assert.ok(x-span*.5>.5*w && x+span*.45<w);
      if(i===0) assert.ok(dx>0 && dh<0);
      if(x>rightmost) rightmost=x;
      if(i===500) assert.ok(x>.8*w && y>.83*h && dx<0 && dh<0);
    }
    assert.ok(rightmost>.932*w);
  }
});
