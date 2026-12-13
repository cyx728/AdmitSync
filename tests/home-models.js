import * as T from "../assets/vendor/three/three.module.min.js";
import { buildDiorama } from "../scripts/dioramas.js";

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
const names={plane:"纸飞机","plane-mobile":"纸飞机竖版",america:"美国",hk:"香港",britain:"英国",earth:"地球",summer:"夏校"};
const highlight = new T.MeshStandardMaterial({color:0xeeeae1,roughness:.78,side:T.DoubleSide});
let renderer, current, version=0;
function display(plain) {
  current.scene.overrideMaterial=plain?highlight:null;
  current.scene.fog=plain ? new T.Fog(0x8293ae,780,1420) : null;
  renderer.shadowMap.enabled=plain;
  renderer.render(current.scene,current.camera);
  color.setAttribute("aria-pressed",String(!plain));
  clay.setAttribute("aria-pressed",String(plain));
  document.querySelector("#caption").textContent=plain?"无纹理白模":"静态 3D 渲染";
}
async function select(key) {
  const ticket=++version;
  output.textContent="正在比对…";
  for (const button of document.querySelectorAll("[data-key]")) {
    button.setAttribute("aria-pressed",String(button.dataset.key===key));
  }
  reference.src="../assets/images/home/"+key+".webp";
  await reference.decode();
  if (ticket!==version) return;
  renderer ??= new T.WebGLRenderer({canvas,alpha:true,preserveDrawingBuffer:true});
  const w=reference.naturalWidth,h=reference.naturalHeight;
  renderer.setSize(w,h,false);
  const resources=new Set();
  current?.scene.traverse(o=>{
    if(o.isMesh) resources.add(o.geometry).add(o.material).add(o.material.map);
    if(o.shadow) o.shadow.dispose();
  });
  for (const resource of resources) resource.dispose();
  current=buildDiorama(reference);
  const keyLight=new T.DirectionalLight(0xffffff,2.3);
  const {right:wScene,bottom}=current.camera;
  const range=Math.max(wScene,-bottom);
  keyLight.position.set(wScene/2-260,bottom/2+460,940);
  keyLight.target.position.set(wScene/2,bottom/2,0);
  keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(2048,2048);
  Object.assign(keyLight.shadow.camera,{left:-range,right:range,top:range,bottom:-range,near:5,far:2000});
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.normalBias=.55;
  current.scene.traverse(o=>{
    if (o.isMesh) {
      o.castShadow=true;
      o.receiveShadow=o.parent.name!=="Sky";
    }
  });
  current.scene.add(keyLight.target);

  current.scene.add(keyLight,new T.HemisphereLight(0xffffff,0x8aa7ce,1.45));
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
  output.textContent="SSIM  "+score.toFixed(3)+" / 100　"+w+" × "+h+"　"+renderer.info.render.triangles.toLocaleString()+" 个三角形";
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
  button.onclick=()=>choose(key);
  document.querySelector("nav").append(button);
}
color.onclick=()=>current&&display(false);
clay.onclick=()=>current&&display(true);
choose("plane");
