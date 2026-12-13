import * as T from "../assets/vendor/three/three.module.min.js";
import { createHarbour } from "../scripts/victoria.js?v=dcd337bbe8cf";
import { buildDiorama, disposeScene } from "../scripts/dioramas.js?v=35ffd2ddcf8d";

// Luminance SSIM, Gaussian window (11x11, sigma 1.5), valid pixels only.
// Compute the five local moments with a separable filter and an 11-row ring.
function similarity(a,b,w,h) {
  const weights = Array.from({length:11},(_,i)=>Math.exp(-((i-5)**2)/4.5));
  const sum = weights.reduce((a,b)=>a+b);
  const kernel = weights.map(v=>v/sum);
  const rows = Array.from({length:11},()=>new Float64Array(w*5));
  const luminance = (p,i)=>(.299*p[i]+.587*p[i+1]+.114*p[i+2])*p[i+3]/255;
  const line = new Float64Array(w*5);
  let score=0;
  for(let y=0;y<h;y++) {
    const row = rows[y%11];
    row.fill(0);
    for(let x=0;x<w;x++) {
      const i=(y*w+x)*4, j=x*5;
      const u=luminance(a,i), v=luminance(b,i);
      line[j]=u; line[j+1]=v; line[j+2]=u*u; line[j+3]=v*v; line[j+4]=u*v;
    }
    for(let k=0;k<11;k++) {
      for(let j=0;j<(w-10)*5;j++) row[j]+=kernel[k]*line[j+k*5];
    }
    if(y<10) continue;
    for(let j=0;j<(w-10)*5;j+=5) {
      let u=0,v=0,uu=0,vv=0,uv=0;
      for(let k=0;k<11;k++) {
        const r=rows[(y-10+k)%11], t=kernel[k];
        u+=t*r[j]; v+=t*r[j+1]; uu+=t*r[j+2]; vv+=t*r[j+3]; uv+=t*r[j+4];
      }
      score+=(2*u*v+6.5025)*(2*(uv-u*v)+58.5225)/
        ((u*u+v*v+6.5025)*(uu+vv-u*u-v*v+58.5225));
    }
  }
  return 100*score/((w-10)*(h-10));
}

const reference=document.querySelector("#reference");
const canvas=document.querySelector("canvas");
const output=document.querySelector("output");
const color=document.querySelector("#color"), clay=document.querySelector("#clay");
const names={plane:"纸飞机","plane-mobile":"纸飞机竖版",britain:"英国",earth:"地球",summer:"夏校",central:"维港中环"};
const highlight = new T.MeshStandardMaterial({color:0xeeeae1,roughness:.78,side:T.DoubleSide});
const plainButton=document.querySelector("#plain");
const overview=document.querySelector("#overview");
const back=document.querySelector("#back");
const yaw=document.querySelector("#yaw");
let renderer, current, version=0;
function display(plain) {
  const {scene}=current;
  if(current.key==="central") {
    const wide=overview.getAttribute("aria-pressed")==="true";
    const clayView=wide || plain;
    current.render(undefined,yaw.valueAsNumber/100,0,0,clayView,wide);
    document.querySelector("#angle").textContent=yaw.value+"%";
    document.querySelector("#caption").textContent=wide ? "三维街区俯视图" : clayView ? "中环白模" : "实景投影";
    color.setAttribute("aria-pressed",String(!clayView));
    clay.setAttribute("aria-pressed",String(clayView));
    return;
  }
  const clouds=scene.getObjectByName("Cloud bank");
  if(clouds) clouds.visible=!plain;
  plainButton.hidden=!scene.userData.detail;
  if(scene.userData.detail) {
    const enabled=plainButton.getAttribute("aria-pressed")!=="true";
    scene.userData.detail.value=enabled ? 1 : 0;
  }
  current.scene.overrideMaterial=plain?highlight:null;
  current.scene.fog=plain ? new T.Fog(0x8293ae,780,1420) : null;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const {camera,cx,cy}=current;
  const t=yaw.valueAsNumber*Math.PI/180;
  const wide=overview.getAttribute("aria-pressed")==="true";
  const elevation=wide ? .78 : 0;
  const y=wide ? -268 : cy;
  camera.zoom=wide ? .454 : 1;
  camera.far=2500;
  camera.updateProjectionMatrix();
  camera.position.set(cx+1000*Math.sin(t)*Math.cos(elevation),y+1000*Math.sin(elevation),1000*Math.cos(t)*Math.cos(elevation));
  camera.lookAt(cx,y,0);
  scene.getObjectByName("Sky").visible=!wide && Math.abs(yaw.valueAsNumber)<60;
  if(current.key==="earth") scene.background=new T.Color(0xc8def4);
  document.querySelector("#angle").textContent=yaw.value+"°";
  renderer.render(current.scene,current.camera);
  color.setAttribute("aria-pressed",String(!plain && plainButton.getAttribute("aria-pressed")!=="true"));
  clay.setAttribute("aria-pressed",String(plain));
  const mode=plain?"白模":scene.userData.detail?.value===0?"无局部贴图":"模型材质";
  document.querySelector("#caption").textContent=mode+" / "+(wide?"鸟瞰 ": "")+yaw.value+"°";
}
async function select(key) {
  const ticket=++version;
  output.textContent="正在比对…";
  for (const button of document.querySelectorAll("[data-key]")) {
    button.setAttribute("aria-pressed",String(button.dataset.key===key));
  }
  const central=key==="central";
  reference.src="../assets/images/home/"+key+(central?".png":".webp");
  await reference.decode();
  if (ticket!==version) return;
  renderer ??= new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  const w=reference.naturalWidth,h=reference.naturalHeight;
  renderer.setSize(w,h,false);
  const next=central ? createHarbour(renderer,reference) : await buildDiorama(key);
  if(ticket!==version) {
    if(next.dispose) next.dispose();
    else disposeScene(next.scene);
    return;
  }
  if(current?.dispose) current.dispose();
  else if(current) disposeScene(current.scene);
  current=next;
  current.key=key;
  overview.hidden=!central && key!=="britain";
  plainButton.hidden=central;
  back.hidden=key!=="earth";
  overview.setAttribute("aria-pressed","false");
  yaw.max=central ? "100" : key==="earth" || key==="britain" ? "180" : "20";
  yaw.min="-"+yaw.max;
  if(!central) {
    const {camera}=current;
    const cx=camera.right/2,cy=camera.bottom/2;
    Object.assign(current,{cx,cy});
    Object.assign(camera,{left:-cx,right:cx,top:-cy,bottom:cy});
    camera.updateProjectionMatrix();
  }
  yaw.value="0";
  plainButton.setAttribute("aria-pressed","false");
  display(false);
  const probe=document.createElement("canvas");
  probe.width=w; probe.height=h;
  const ctx=probe.getContext("2d",{willReadFrequently:true});
  function pixels(source) {
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(source,0,0);
    return ctx.getImageData(0,0,w,h).data;
  }
  const score=similarity(pixels(reference),pixels(canvas),w,h);
  output.textContent="初始正面 SSIM  "+score.toFixed(3)+" / 100　"+w+" × "+h+"　"+renderer.info.render.triangles.toLocaleString()+" 个三角形";
}
function choose(key) {
  select(key).catch(e=>{
    if(e.name!=="AbortError") output.textContent="无法完成比对，请检查 WebGL 2 和图片加载状态。";
  });
}
for(const [key,label] of Object.entries(names)) {
  const button=document.createElement("button");
  button.dataset.key=key;
  button.textContent=label;
  button.onclick=()=>{
    history.replaceState(null,"","#"+key);
    choose(key);
  };
  document.querySelector("nav").append(button);
}
color.onclick=()=>{
  plainButton.setAttribute("aria-pressed","false");
  overview.setAttribute("aria-pressed","false");
  if(current) display(false);
};
plainButton.onclick=()=>{
  plainButton.setAttribute("aria-pressed",String(plainButton.getAttribute("aria-pressed")!=="true"));
  if(current) display(false);
};
clay.onclick=()=>current&&display(true);
yaw.oninput=()=>current&&display(!!current.scene.overrideMaterial);
overview.onclick=()=>{
  overview.setAttribute("aria-pressed",String(overview.getAttribute("aria-pressed")!=="true"));
  yaw.oninput();
};
back.onclick=()=>{
  yaw.value="180";
  yaw.oninput();
};
document.querySelector("#center").onclick=()=>{
  overview.setAttribute("aria-pressed","false");
  yaw.value="0";
  yaw.oninput();
};
const initial=location.hash.slice(1);
choose(Object.hasOwn(names,initial)?initial:"plane");
