import { startFlight } from "./flight.js?v=a82c4acdeffa";
import * as T from "../assets/vendor/three/three.module.min.js";
import { buildDiorama, disposeScene } from "./dioramas.js?v=486e21045b61";
import { startParallax } from "./parallax.js?v=1d6af9fd37b8";
import { tiltControl } from "./tilt.js?v=0dbd20244c4c";
import { mountOrbit } from "./orbit.js?v=aefb3bb135dc";

const portrait=matchMedia("(max-aspect-ratio: 4/5)");
const skyKey=()=>portrait.matches ? "plane-mobile" : "plane";
// Ignore the fixed mast and the shared edge of two snapped sections.
const viewport={rootMargin:"-"+(document.querySelector(".mast").offsetHeight+2)+"px 0px -2px"};

function fallback(section) {
  const template=section.querySelector("template.fallback");
  if(!template || section.querySelector(".art,.crests")) return;
  template.after(template.content.cloneNode(true));
  if(section.id==="other") {
    const poster=section.querySelector("img.art");
    const relight=()=>{ poster.src="assets/images/home/globe-"+(document.documentElement.dataset.time || "day")+".webp"; };
    relight();
    window.addEventListener("admitsync:time",relight);
  }
}

function liveSky(section,flight) {
  const mobileSky=matchMedia("(max-width:800px), (max-aspect-ratio:1/1), (pointer:coarse) and (max-height:550px)");
  const driftSpeed=.2125; // Half the previous effective wind rate of .425.
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const targetLight=new T.Vector2();
  function relight() {
    const mode=document.documentElement.dataset.time;
    targetLight.set(Number(mode==="sunset"),Number(mode==="night"));
    if(reduced.matches) resume();
  }
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
  const canvas=renderer.domElement;
  canvas.className="art";
  canvas.setAttribute("aria-hidden","true");
  const gl=renderer.getContext();
  function prepare(scene,camera) {
    if(!gl.isContextLost() && renderer.extensions.has("KHR_parallel_shader_compile")) {
      renderer.compile(scene,camera);
    }
  }
  let fence;
  let visible=false, current, frame, last=0, elapsed=0, evolution=0, revision=0;

  function draw(now) {
    if (!current) return;
    const {scene,camera}=current;
    scene.userData.duskLight.value.lerp(targetLight,last && !reduced.matches ? 1-Math.exp(-(now-last)/140) : 1);
    // Keep wind and wake independent of cloud growth, even on rotation.
    if(last) {
      const dt=Math.min(now-last,500)/1000;
      elapsed+=dt;
      evolution+=dt*(mobileSky.matches ? .3 : .5);
    }
    const time=reduced.matches ? 0 : elapsed;
    scene.userData.cloudTime.value=reduced.matches ? 0 : evolution;
    scene.userData.driftTime.value=time*driftSpeed;
    scene.userData.wakeTime.value=time;
    scene.userData.wakeFade.value=flight?.skyFade() ?? 1-Math.min(1,scrollY/(innerHeight*.22));
    renderer.render(scene,camera);
    if(!last) canvas.dataset.triangles=renderer.info.render.triangles;
    if(!reduced.matches) fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    last=now;
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    // Leave at most one cloud frame in flight, particularly on software WebGL.
    if(now-last<1000/30-1) return;
    if(fence) {
      if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence=null;
    }
    draw(now);
  }
  function resume() {
    cancelAnimationFrame(frame);
    if(fence) gl.deleteSync(fence);
    fence=null;
    last=0;
    if(!current || document.hidden || !visible || renderer.getContext().isContextLost()) return;
    draw(performance.now());
    if(!reduced.matches) frame=requestAnimationFrame(tick);
  }
  async function load() {
    const ticket=++revision;
    const model=await buildDiorama(skyKey(),{includePlane:!flight,prepare});
    if(ticket!==revision) return disposeScene(model.scene);
    if(current) disposeScene(current.scene);
    current=model;
    renderer.setSize(model.pixelsX,model.pixelsY,false);
    if(!canvas.isConnected) {
      section.querySelector("picture.art")?.remove();
      section.querySelector("template").after(canvas);
    }
    flight?.observeSky(canvas,model.scene.getObjectByName("Vapour trail"),resume);
    resume();
  }
  function refresh() {
    load().catch(error=>{
      console.warn("Cloud scene unavailable",error);
      cancelAnimationFrame(frame);
      canvas.remove();
      fallback(section);
    });
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    resume();
  },viewport).observe(section);
  document.addEventListener("visibilitychange",resume);
  renderer.domElement.addEventListener("webglcontextlost",()=>{
    cancelAnimationFrame(frame);
    fence=null;
  });
  renderer.domElement.addEventListener("webglcontextrestored",resume);
  reduced.addEventListener("change",resume);
  window.addEventListener("admitsync:time",relight);
  relight();
  portrait.addEventListener("change",refresh);
  refresh();
}


// These fixed views are exported by scripts/bake-home.cjs. Keep the
// flight overlay live and let each ring drift on its original CSS timeline.
async function bakedCanvas(name) {
  const url="assets/images/home/baked/"+name+".webp";
  // Canvas and img use different downsampling filters at small sizes.
  const canvas=document.createElement("canvas");
  if(typeof createImageBitmap==="function" && location.protocol!=="file:") {
    try {
      const image=await new T.ImageBitmapLoader().loadAsync(url);
      canvas.width=image.width;
      canvas.height=image.height;
      canvas.getContext("2d").drawImage(image,0,0);
      image.close();
      return canvas;
    } catch { /* Use the native image decoder below. */ }
  }
  const image=new Image();
  image.src=url;
  await image.decode();
  canvas.width=image.naturalWidth;
  canvas.height=image.naturalHeight;
  canvas.getContext("2d").drawImage(image,0,0);
  return canvas;
}

function mountStills(flight) {
  const compact=matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
  async function show(section) {
    const id=section.id;
    if(id==="about") {
      const rings=document.createElement("div");
      rings.className="crests";
      rings.append(...await Promise.all([1,2,3,4].map(i=>bakedCanvas("crests-"+i))));
      section.querySelector(".crest-frame").append(rings);
      return;
    }
    const canvas=await bakedCanvas(id);
    canvas.className="marker";
    canvas.setAttribute("aria-hidden","true");
    section.prepend(canvas);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target:section,isIntersecting} of entries) {
      if(!isIntersecting) continue;
      observer.unobserve(section);
      show(section).catch(error=>{
        console.warn("Baked scene unavailable",section.id,error);
        fallback(section);
      });
    }
  },{rootMargin:"550px 0px"});
  flight?.observe(document.querySelector("#summer .art"));
  observer.observe(document.getElementById("about"));
  function watchMarkers() {
    if(compact.matches) return;
    compact.removeEventListener("change",watchMarkers);
    for(const id of ["flags","map"]) observer.observe(document.getElementById(id));
  }
  compact.addEventListener("change",watchMarkers);
  watchMarkers();
}

const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const pan=startParallax(reduced,viewport);
let flight,steerOrbit;
function steer(x,y,pointer) {
  pan(x,y);
  steerOrbit?.(x,y,pointer);
  flight?.steer(x,y);
}
function reset() { steer(0,0); }
tiltControl(reduced,steer,viewport);
addEventListener("pointermove",e=>{
  if(reduced.matches || e.pointerType==="touch") return;
  steer(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1,e);
},{passive:true});
document.documentElement.addEventListener("pointerleave",reset);
addEventListener("blur",reset);
reduced.addEventListener("change",reset);

try { flight=startFlight(); }
catch(error) { console.warn("Using fixed paper planes",error); }
const intro=document.getElementById("intro");
try {
  liveSky(intro,flight);
  mountStills(flight);
  steerOrbit=mountOrbit(document.getElementById("other"),flight,reduced,viewport,fallback);
} catch(error) {
  console.warn("WebGL unavailable",error);
  document.querySelectorAll(".scene").forEach(fallback);
}
