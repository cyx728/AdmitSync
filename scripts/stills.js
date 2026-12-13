import { startFlight } from "./flight.js?v=6f24b8016418";
import * as T from "../assets/vendor/three/three.module.min.js";
import { buildDiorama, disposeScene } from "./dioramas.js?v=0ca9f98e8970";
import { pin, medallions } from "./models.js";
import { startParallax } from "./parallax.js?v=0e41de408765";
import { tiltControl } from "./tilt.js?v=2554c5e3c490";
import { mountOrbit } from "./orbit.js?v=1b1339adc65f";

const scenes={intro:"plane",uk:"britain",summer:"summer"};
const portrait=matchMedia("(max-aspect-ratio: 4/5)");
const sceneKey=id=>id==="intro" && portrait.matches ? "plane-mobile" : scenes[id];
// Ignore the fixed mast and the shared edge of two snapped sections.
const viewport={rootMargin:"-"+(document.querySelector(".mast").offsetHeight+2)+"px 0px -2px"};

function fallback(section) {
  const template=section.querySelector("template.fallback");
  if(template && !section.querySelector(".art")) template.after(template.content.cloneNode(true));
}

function liveSky(section,flight) {
  const mobileSky=matchMedia("(max-width:800px), (max-aspect-ratio:1/1), (pointer:coarse) and (max-height:550px)");
  const driftSpeed=.2125; // Half the previous effective wind rate of .425.
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
  const canvas=renderer.domElement;
  canvas.className="art";
  canvas.setAttribute("aria-hidden","true");
  const gl=renderer.getContext();
  let fence;
  let visible=false, current, frame, last=0, elapsed=0, evolution=0, revision=0;

  function draw(now) {
    if (!current) return;
    const {scene,camera}=current;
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
    scene.userData.wakeFade.value=1-Math.min(1,scrollY/(innerHeight*.22));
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
    const model=await buildDiorama(sceneKey("intro"),{includePlane:!flight});
    if(ticket!==revision) return disposeScene(model.scene);
    if(current) disposeScene(current.scene);
    current=model;
    renderer.setSize(model.pixelsX,model.pixelsY,false);
    if(!canvas.isConnected) {
      section.querySelector("picture.art")?.remove();
      section.querySelector("template").after(canvas);
    }
    flight?.observe(canvas);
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
  portrait.addEventListener("change",refresh);
  refresh();
}


// The static sections share a separate context and release geometry after rendering.
function mount(renderer,flight) {
  const cache = new WeakMap();
  const nearby = new Set();
  const compact = matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");

  async function render(section) {
    const id=section.id;
    const image=section.querySelector("img.crests");
    const model=sceneKey(id);
    if (!model && !image && compact.matches) return;
    if (image) await image.decode();
    const source=model ?? id;
    const previous = cache.get(section);
    if (previous?.source === source || !nearby.has(section)) return;
    let scene, camera;
    let width=image?1920:512, height=image?1080:512;
    const still = document.createElement(image?"div":"canvas");
    still.setAttribute("aria-hidden","true");
    still.className = model ? "art" : image?.className ?? "marker";
    if (id === "about") {
      scene = new T.Scene();
      camera = new T.OrthographicCamera(-1920,1920,1080,-1080,1,1000);
      camera.position.z = 500;
      await medallions(scene,image,()=>{});
      scene.add(new T.AmbientLight(0xffffff,2));
    } else if (!model) {
      scene = new T.Scene();
      camera = new T.OrthographicCamera(-2.6,2.6,2.6,-2.6,1,30);
      camera.position.z = 10;
      const marker = new T.Group();
      pin(marker,id==="flags");
      marker.rotation.set(.19,-.3,-.1);
      const key = new T.DirectionalLight(0xfff8ed,2.23);
      key.position.set(-4,7,4);
      scene.add(marker,key,new T.HemisphereLight(0xf9fcff,0x95afea,1.57));
    } else {
      ({scene,camera,pixelsX:width,pixelsY:height}=await buildDiorama(model,{includePlane:!flight}));
    }
    try {
      if (model && model!==sceneKey(id)) return;
      if (cache.get(section)?.source===source) return;
      if (renderer.getContext().isContextLost() || !nearby.has(section)) return;
      renderer.setSize(width,height,false);
      function capture(canvas) {
        renderer.render(scene,camera);
        canvas.width=width;
        canvas.height=height;
        canvas.getContext("2d").drawImage(renderer.domElement,0,0);
        canvas.dataset.triangles=renderer.info.render.triangles;
      }
      if(image) {
        // Render the four original concentric rings once. Their independent
        // compositor transforms let the logos float without a WebGL draw loop.
        const rings=scene.children.filter(o=>o.isGroup);
        for(const ring of rings) {
          for(const other of rings) other.visible=other===ring;
          const layer=document.createElement("canvas");
          capture(layer);
          still.append(layer);
        }
      } else capture(still);
      if (renderer.getContext().isContextLost()) return;
      const poster=image ?? section.querySelector("picture.art,img.art");
      const existing=cache.get(section);
      if (existing) existing.still.replaceWith(still);
      else if (poster) poster.after(still);
      else if (model) section.querySelector("template.fallback").after(still);
      else section.prepend(still);
      if (poster) poster.dataset.poster = "";
      if(model) flight?.observe(still);
      cache.set(section,{source,still});
    } finally {
      disposeScene(scene);
      renderer.renderLists.dispose();
      renderer.setSize(1,1,false);
    }
  }

  function show(section) {
    render(section).catch(error=>{
      console.warn("Scene unavailable",section.id,error);
      fallback(section);
    });
  }
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (entry.isIntersecting) {
        nearby.add(entry.target);
        show(entry.target);
      } else {
        nearby.delete(entry.target);
      }
    }
  },{rootMargin:"350px 0px"});
  for (const section of document.querySelectorAll(".scene:not(#intro,#us,#hk,#other)")) observer.observe(section);
  const intro = document.getElementById("intro");
  try { liveSky(intro,flight); } catch { fallback(intro); }
  compact.addEventListener("change",()=>nearby.forEach(show));
  renderer.domElement.addEventListener("webglcontextrestored",()=>nearby.forEach(show));
}

const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const pan=startParallax(reduced,viewport);
let flight,steerOrbit;
function steer(x,y) {
  pan(x,y);
  steerOrbit?.(x,y);
  if(scrollY<innerHeight*.65) flight?.steer(x,y);
}
function reset() { steer(0,0); }
tiltControl(reduced,steer,viewport);
addEventListener("pointermove",e=>{
  if(reduced.matches || e.pointerType==="touch") return;
  steer(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1);
},{passive:true});
document.documentElement.addEventListener("pointerleave",reset);
addEventListener("blur",reset);
reduced.addEventListener("change",reset);

try {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  try { flight=startFlight(); }
  catch(error) { console.warn("Using fixed paper planes",error); }
  mount(renderer,flight);
  steerOrbit=mountOrbit(document.getElementById("other"),flight,reduced,viewport,fallback);
} catch(error) {
  console.warn("WebGL unavailable",error);
  document.querySelectorAll(".scene").forEach(fallback);
}
