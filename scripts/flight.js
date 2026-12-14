import { makeRoute, restAngle } from "./flight-route.js?v=a0eebfefc278";
import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel, lightAircraft } from "./dioramas.js?v=486e21045b61";
import { flightTrack, aimPlane, foldAngle, glidePitch } from "./flight-heading.js?v=c7bea76d2909";
import { orbitGate, orbitPhase } from "./orbit.js?v=56c6534dea56";
import { followScroll, orbitWindow } from "./flight-timing.js?v=fc7a7928e41d";

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;

// All landings use the section below the fixed mast. Leave room for
// photo credits, navigation dots and the introductory text on phones.
export function landing(section,compact,portrait,top,height,width) {
  const {id}=section;
  const copy=section.querySelector(".copy").getBoundingClientRect();
  if(id!=="intro") {
    const stacked=copy.width>width*.60;
    const size=Math.min(104,width*(compact ? .132 : .066),height*.145);
    const dock=(x,y,span=size)=>[width*x,top+height*y,span];
    const side=compact ? .81 : .835;
    const high=top+height*.118;
    const below=copy.bottom+scrollY+size*.52+12;
    switch(id) {
      case "us":
        return [width*(stacked ? .815 : .797),stacked ? Math.min(top+height*.68,below) : high,size];
      case "hk": return dock(side,.865);
      case "uk": {
        const above=copy.top+scrollY-size*.56-12;
        const y=stacked ? Math.max(top+size*.66,Math.min(high,above)) : Math.min(high,above);
        return [width*(width<=360 ? .845 : side),Math.max(top+size*.63,y),size];
      }
      case "other": return dock(compact ? .5 : .735,compact ? .68 : .49);
      case "summer": return [width*.15,Math.min(top+height*.87,Math.max(below,top+height*.78)),size];
      case "flags": case "map": {
        const x=id==="flags" ? .855 : .145;
        const span=Math.min(size,height*.105);
        return [width*x,top+Math.max(span*.63,Math.min(height*.125,copy.top+scrollY-top-span*.49-6)),span];
      }
      case "about": {
        const span=Math.min(size,height*.096,86);
        return [width*.5,top+height-span*.48-10,span];
      }
    }
  }
  // Original sky crop and model proportions. Keep the whole wingspan in
  // view on portrait displays, where it nearly fills the available width.
  const image=section.querySelector("canvas.art");
  if(!image) return [width*.5,top+height*.67,width*.4];
  const [cy,span,w,h]=portrait ? [224,166,202,358.93] : [241.5,257,640,360.19];
  const box=image.getBoundingClientRect(),css=getComputedStyle(image);
  const v=parseFloat(css.objectPosition.split(" ")[1])/100;
  let sx=box.width/w,sy=box.height/h;
  if(css.objectFit==="cover") sx=sy=Math.max(sx,sy);
  if(css.objectFit==="contain") sx=sy=Math.min(sx,sy);
  const pinned=section.querySelector(".pinned-countdowns:not([hidden])");
  const size=pinned ? Math.min(115,width*.24) : Math.min(span*sx,width*.87,height*.78);
  if(pinned) return [width*.26,top+height-44,size];
  const px=width*.5;
  const py=box.top+scrollY+(box.height-h*sy)*v+cy*sy;
  const minimum=copy.bottom+scrollY+size*.21+9;
  return [px,clamp(py,minimum,top+height-size*.23),size];
}

export function startFlight() {
  // Keep the aircraft buffer intact between low-frequency idle updates.
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  const planeCanvas=renderer.domElement;
  const overlay=document.createElement("div");
  overlay.className="journey";
  overlay.setAttribute("aria-hidden","true");
  overlay.innerHTML='<svg id="flight-path" width="100%" height="100%"><path/><path/></svg>';
  overlay.append(planeCanvas);
  document.body.append(overlay);
  const trail=overlay.querySelector("svg");
  const scenes=[...document.querySelectorAll(".scene")];
  const earth=scenes.findIndex(s=>s.id==="other");
  let globe,globeBox,gate;
  let previous=0,direction=1,leg=-1,travel=1;
  const followPage=followScroll();
  const track=flightTrack();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
  const portrait=matchMedia("(max-aspect-ratio:4/5)");
  const camera=new T.OrthographicCamera(-.64,.64,.64,-.64,.1,10);
  camera.position.z=3;
  const scene=new T.Scene();
  const models=[];
  const routes=new Map();
  function currentPlane() {
    const key=Number(portrait.matches);
    if(!models[key]) {
      models[key]=flightModel(portrait.matches);
      scene.add(models[key]);
    }
    if(models[1-key]) models[1-key].visible=false;
    models[key].visible=true;
    return models[key];
  }
  // Queue the active material while the sky and its texture are prepared.
  currentPlane();
  if(renderer.extensions.has("KHR_parallel_shader_compile")) renderer.compile(scene,camera);
  let stops=[],path=[],bounds=[],width,height,top;
  let frame=0,last=0,dirty=true,tx=0,ty=0,mx=0,my=0;
  let previousPose="",idleTimer,flightTime=0;
  function layout() {
    dirty=false;
    width=document.documentElement.clientWidth;
    height=innerHeight;
    top=document.querySelector(".mast").offsetHeight;
    const rects=scenes.map(s=>s.getBoundingClientRect());
    stops=rects.map(b=>b.top+scrollY-top);
    if(globe) {
      const box=globe.image.getBoundingClientRect();
      globeBox={left:box.left,top:box.top+scrollY-stops[earth],width:box.width};
    }
    path=scenes.map((s,i)=>landing(s,compact.matches,portrait.matches,stops[i]+top,rects[i].height,width));
    bounds=scenes.map(s=>{
      const b=s.querySelector(".copy").getBoundingClientRect();
      return [b.left-12,b.right+12,b.top+scrollY-8,b.bottom+scrollY+8];
    });
    const hero=foldAngle(currentPlane());
    gate=globe && orbitGate(globeBox,globe.curve);
    routes.clear();
    const points=path.map(([x,y,w],i)=>[x,y-stops[i],w]);
    for(let i=0;i<points.length-1;i++) {
      for(const dir of [1,-1]) {
        const start=i+(dir<0 ? 1 : 0),end=start+dir;
        const point=j=>{
          if(j!==earth || !gate) return points[j];
          // The globe stays in its section. Meet its limb where it is on
          // screen at the exact scroll offset of the handoff.
          const [x,y,w]=gate.dock;
          const delta=(stops[earth]-stops[j===start ? end : start])*orbitWindow;
          return [x,y+delta,w];
        };
        routes.set(dir*(i+1),makeRoute(scenes[start].id,scenes[end].id,
          point(start),point(end),width,top,height-top,hero,gate));
      }
    }
  }

  function drawTrail(points,y,opacity) {
    if(points.length<2 || opacity<.01) {
      trail.style.opacity="0";
      return;
    }
    trail.style.opacity=String(opacity);
    let d="",pen="M";
    for(const {x,h} of points) {
      // The wake records actual screen positions. Clip against the copy
      // where it is now, including when the page has overtaken the plane.
      if(bounds.some(([l,r,a,b],i)=>{
        const pad=i===2 || r-l>width*.64 ? 9 : 0;
        return x>l+pad && x<r-pad && h+y>a && h+y<b;
      })) {
        pen="M";
        continue;
      }
      d+=pen+x.toFixed(1)+" "+h.toFixed(1);
      pen="L";
    }
    for(const line of trail.children) line.setAttribute("d",d);
  }

  function render(now,position) {
    frame=0;
    clearTimeout(idleTimer);
    if(document.hidden || renderer.getContext().isContextLost()) return;
    const resized=dirty && (width!==document.documentElement.clientWidth || height!==innerHeight);
    if(dirty) layout();
    const y=Math.max(0,position ?? scrollY);
    const quiet=reduced.matches,turning=document.documentElement.hasAttribute("data-chapter-turn");
    let index=0;
    while(index<stops.length-1 && stops[index+1]<=y) index++;
    let target=index===stops.length-1 ? index : index+clamp((y-stops[index])/(stops[index+1]-stops[index]));
    // Fractional CSS heights can leave a snapped page half a pixel away.
    if(position===undefined && Math.abs(y-stops[Math.round(target)])<1) target=Math.round(target);
    const closeToEarth=globe && (Math.abs(target-earth)<1 || Math.abs(previous-earth)<1);
    const p=followPage(quiet ? Math.round(target) : target,now,quiet || turning || closeToEarth);
    if(!quiet && p!==target) wake();
    const dock=Math.round(p),atRest=p===dock;
    const i=Math.min(Math.floor(p),path.length-2),t=p-i;
    const step=Math.sign(p-previous);
    if(!atRest && (leg!==i || Number.isInteger(previous))) {
      travel=step || 1;
      leg=i;
    }
    if(step) direction=step;
    previous=p;
    const reverse=direction!==travel;
    const from=travel>0 ? i : i+1,to=travel>0 ? i+1 : i;
    const distance=Math.abs(p-earth);
    const orbiting=gate && distance<=orbitWindow;
    const leaving=from===earth;
    const phase=orbiting ? orbitPhase(distance,leaving) : null;
    globe?.shareDepth(phase,reverse && !atRest);
    const plane=currentPlane();
    let x,h,span,heading,pitch=0,roll=0;
    if(atRest) {
      [x,h,span]=path[dock];
      h-=stops[dock];
      heading=dock===0 ? foldAngle(plane) : restAngle(scenes[dock].id);
    } else {
      let progress=travel>0 ? t : 1-t;
      const joins=gate && (leaving || to===earth);
      if(joins) progress=clamp((progress-(leaving ? orbitWindow : 0))/(1-orbitWindow));
      const sample=routes.get(travel*(i+1))(progress);
      ({x,h,span}=sample);
      const sign=reverse ? -1 : 1;
      heading=Math.atan2(-sign*sample.dh,sign*sample.dx);
      const arc=Math.sin(Math.PI*progress);
      roll=.24*arc*direction;
      pitch=glidePitch(heading,arc);
      if(joins) {
        const fade=1-ease(clamp((distance-orbitWindow)/.11));
        const {tangent}=gate;
        pitch=mix(pitch,-Math.asin(tangent.z)*sign,fade);
        roll=mix(roll,-.19,fade);
      }
    }
    const points=track(p,x,h,now,quiet || orbiting || resized || atRest);
    const dt=last ? clamp(now-last,0,80) : 16;
    last=now;
    const follow=1-Math.exp(-dt/145);
    mx+=follow*(tx-mx);
    my+=follow*(ty-my);
    if(!quiet && atRest && !orbiting) {
      flightTime+=dt/1000;
      const drift=Math.PI/180;
      roll=.10*my+drift*.55*Math.sin(flightTime*.93);
      pitch=.17*mx+drift*.35*Math.sin(flightTime*.76);
      const steer=.054*mx-.127*my+drift*.42*Math.sin(flightTime*1.19);
      if(dock===0) {
        // Preserve the original untrimmed hero model and its ZXY steering.
        plane.rotation.set(roll,pitch,steer,"ZXY");
      } else {
        const side=Math.sign(Math.cos(heading));
        aimPlane(plane,heading+side*steer*.54,roll,pitch);
      }
    } else aimPlane(plane,heading,roll,pitch);
    const period=document.documentElement.dataset.time;
    const tint=id=>period!=="night" && (id==="map" || id==="about") ? .67 : 0;
    const light=lightAircraft(plane,period,mix(tint(scenes[i].id),tint(scenes[i+1].id),ease(t)));
    const side=span*1.28;
    // CSS handles continuous changes in size. Avoid reallocating the
    // multisampled WebGL buffer on every few frames of the first dive.
    const resolution=side*devicePixelRatio;
    const pixels=resolution>768 ? 1536 : resolution>384 ? 768 : resolution>192 ? 384 : 192;
    const ready=!orbiting && (p!==0 || !!scenes[0].querySelector("canvas.art"));
    if(ready && planeCanvas.width!==pixels) renderer.setSize(pixels,pixels,false);
    planeCanvas.style.transform="translate3d("+(x-side/2)+"px,"+(h-side/2)+"px,0) scale("+side/pixels+")";
    overlay.classList.toggle("cruising",!quiet && dock>0 && atRest);
    planeCanvas.style.visibility=ready?"visible":"hidden";
    drawTrail(points,y,quiet || orbiting ? 0 : .9*clamp(Math.abs(p-dock)/.06));
    const key=[plane.id,plane.rotation.x,plane.rotation.y,plane.rotation.z,planeCanvas.width,light.r,light.g,light.b].join("/");
    if(ready && previousPose!==key) {
      renderer.render(scene,camera);
      previousPose=key;
    }
    if(!quiet && atRest && ready) {
      if(Math.abs(mx-tx)+Math.abs(my-ty)>.001) wake();
      else idleTimer=setTimeout(wake,dock ? 60 : 32);
    }
  }

  function wake() {
    if(!frame && !document.hidden && !document.documentElement.hasAttribute("data-chapter-turn")) {
      frame=requestAnimationFrame(render);
    }
  }
  function resize() { dirty=true;wake(); }
  function steer(x,y) {
    if(Math.abs(tx-x)+Math.abs(ty-y)<.002) return;
    tx=x;
    ty=y;
    wake();
  }
  addEventListener("admitsync:chapter-frame",({detail})=>{
    cancelAnimationFrame(frame);
    render(detail.now,detail.position);
  });
  addEventListener("admitsync:chapter-settled",wake);
  addEventListener("scroll",wake,{passive:true});
  addEventListener("resize",resize);
  addEventListener("admitsync:time",wake);
  addEventListener("admitsync:language",resize);
  document.fonts.ready.then(resize);
  reduced.addEventListener("change",wake);
  document.addEventListener("visibilitychange",wake);
  const observer=new ResizeObserver(resize);
  for(const section of scenes) {
    observer.observe(section);
    observer.observe(section.querySelector(".copy"));
  }
  const countdowns=document.querySelector(".pinned-countdowns");
  if(countdowns) observer.observe(countdowns);
  planeCanvas.addEventListener("webglcontextlost",()=>{overlay.hidden=true;});
  planeCanvas.addEventListener("webglcontextrestored",()=>{overlay.hidden=false;previousPose="";resize();});
  resize();
  function observe(image) { observer.observe(image);resize(); }
  function observeOrbit(image,shareDepth,curve) {
    globe={image,shareDepth,curve};
    observe(image);
  }
  return {steer,observe,observeOrbit};
}
