import { makeRoute, restAngle } from "./flight-route.js?v=4ec350b0027c";
import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel, lightAircraft } from "./dioramas.js?v=486e21045b61";
import { flightWake } from "./flight-wake.js?v=74a87b762993";
import { aimPlane, foldAngle, glidePitch } from "./flight-heading.js?v=46eb5de4c5e9";
import { orbitGate, orbitPhase } from "./orbit.js?v=aefb3bb135dc";
import { followScroll, orbitWindow } from "./flight-timing.js?v=fc7a7928e41d";

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;

// Project the sky canvas, including the object-fit crop, into document pixels.
function skyFrame(image,portrait) {
  if(!image) return null;
  const [cy,span,w,h]=portrait ? [224,166,202,358.93] : [241.5,257,640,360.19];
  const box=image.getBoundingClientRect(),css=getComputedStyle(image);
  const v=parseFloat(css.objectPosition.split(" ")[1])/100;
  let sx=box.width/w,sy=box.height/h;
  if(css.objectFit==="cover") sx=sy=Math.max(sx,sy);
  if(css.objectFit==="contain") sx=sy=Math.min(sx,sy);
  return {sx,sy,cy,span,portrait,left:box.left+(box.width-w*sx)/2,
    top:box.top+scrollY+(box.height-h*sy)*v};
}

// The sky and the glider use separate cameras. Place the sky's original
// vapour tubes under the moving fold, without translating the clouds.
export function fitSkyWake(group,frame,dock,rotation) {
  if(!frame || !dock) {
    group.scale.set(1,1,1);
    group.position.set(0,0,0);
    return;
  }
  const {sx,sy,span,portrait,left,top}=frame;
  const [x,y,size]=dock;
  const tail=group.position.set(-.34,portrait ? -.12 : -.054,-.04).applyQuaternion(rotation);
  const ax=(x+tail.x*size-left)/sx,ay=(y-tail.y*size-top)/sy;
  // Preserve the loop on phones and extend the desktop plume to the left edge.
  const [tx,ty]=portrait ? [54,262] : [228,262];
  group.scale.set(portrait ? size/(span*sx) : ax/tx,size/(span*sy),1);
  group.position.set(ax-tx*group.scale.x,ty*group.scale.y-ay,0);
}

// All landings use the section below the fixed mast. Leave room for
// photo credits, navigation dots and the introductory text on phones.
export function landing(section,compact,portrait,top,height,width,sky) {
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
  const frame=sky ?? skyFrame(section.querySelector("canvas.art"),portrait);
  if(!frame) return [width*.5,top+height*.67,width*.4];
  const pinned=section.querySelector(".pinned-countdowns:not([hidden])");
  if(pinned) {
    const above=Math.max(copy.bottom,pinned.getBoundingClientRect().bottom)+scrollY;
    const below=section.querySelector(".next").getBoundingClientRect().top+scrollY;
    const gap=Math.max(1,below-above);
    const pad=Math.min(16,gap*.09);
    // Include the wingtips at the extremes of mouse and device steering.
    const half=portrait ? .33 : .29;
    const size=Math.min(width*(compact ? .78 : .38),height*.76,(gap-2*pad)/(2*half));
    const margin=size*half+pad;
    return [width*.5,clamp(top+height*.69,above+margin,below-margin),size];
  }
  const size=Math.min(frame.span*frame.sx,width*.87,height*.78);
  const py=frame.top+frame.cy*frame.sy;
  const minimum=copy.bottom+scrollY+size*.21+9;
  return [width*.5,clamp(py,minimum,top+height-size*.23),size];
}

export function startFlight() {
  // Keep the aircraft buffer intact between low-frequency idle updates.
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  const planeCanvas=renderer.domElement;
  const overlay=document.createElement("div");
  overlay.className="journey";
  overlay.setAttribute("aria-hidden","true");
  overlay.append(planeCanvas);
  document.body.append(overlay);
  const scenes=[...document.querySelectorAll(".scene")];
  const earth=scenes.findIndex(s=>s.id==="other");
  let globe,globeBox,gate;
  let sky,skyWake,pinned;
  let previous=0,direction=1,leg=-1,travel=1;
  const followPage=followScroll();
  const mist=flightWake();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
  const portrait=matchMedia("(max-aspect-ratio:4/5)");
  const camera=new T.OrthographicCamera(-.64,.64,.64,-.64,.1,10);
  camera.position.z=3;
  const scene=new T.Scene();
  scene.add(mist.ribbon);
  const crossing=new T.OrthographicCamera(0,1,0,-1,1,4096);
  crossing.position.z=1024;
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
    crossing.right=width;
    crossing.bottom=-height;
    crossing.updateProjectionMatrix();
    top=document.querySelector(".mast").offsetHeight;
    const rects=scenes.map(s=>s.getBoundingClientRect());
    stops=rects.map(b=>b.top+scrollY-top);
    if(globe) {
      const box=globe.image.getBoundingClientRect();
      globeBox={left:box.left,top:box.top+scrollY-stops[earth],width:box.width};
    }
    sky=skyFrame(scenes[0].querySelector("canvas.art"),portrait.matches);
    pinned=!!scenes[0].querySelector(".pinned-countdowns:not([hidden])");
    path=scenes.map((s,i)=>landing(s,compact.matches,portrait.matches,stops[i]+top,rects[i].height,width,sky));
    // Measure individual lines once per layout. Empty space in a wide
    // copy column should not cut a gap between the mist and the aircraft.
    bounds=[];
    const range=document.createRange();
    for(const s of scenes) {
      for(const element of s.querySelectorAll(".copy h1,.copy h2,.copy p,.actions a,.actions button")) {
        range.selectNodeContents(element);
        for(const b of range.getClientRects()) {
          if(b.width && b.height) bounds.push([b.left-5,b.right+5,b.top+scrollY-4,b.bottom+scrollY+4]);
        }
      }
    }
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

  // Fade the whole plume before it reaches the moving copy, including
  // when scrolling faster than the aircraft. The wing stays unobscured.
  function clearance(point,scroll) {
    const x=point.x,y=scroll-point.y;
    let distance=18;
    for(const [left,right,start,end] of bounds) {
      if(y<start-distance || y>end+distance) continue;
      distance=Math.min(distance,Math.max(left-x,x-right,start-y,y-end));
      if(distance<=0) return 0;
    }
    return T.MathUtils.smoothstep(distance,0,18);
  }

  function render(now,position) {
    frame=0;
    clearTimeout(idleTimer);
    if(document.hidden || renderer.getContext().isContextLost()) return;
    const relayout=dirty;
    if(relayout) layout();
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
    let x,h,span,heading,pitch=0,roll=0,route,progress;
    if(atRest) {
      [x,h,span]=path[dock];
      h-=stops[dock];
      heading=dock===0 ? foldAngle(plane) : restAngle(scenes[dock].id);
    } else {
      progress=travel>0 ? t : 1-t;
      const joins=gate && (leaving || to===earth);
      if(joins) progress=clamp((progress-(leaving ? orbitWindow : 0))/(1-orbitWindow));
      route=routes.get(travel*(i+1));
      const sample=route(progress);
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
    if(skyWake && (relayout || (pinned && p<.2))) {
      // The sky scrolls with its section while the flight overlay stays fixed.
      fitSkyWake(skyWake.group,sky,pinned ? [x,h+y,span] : null,plane.quaternion);
      if(quiet) skyWake.redraw();
    }
    const period=document.documentElement.dataset.time;
    const tint=id=>period!=="night" && (id==="map" || id==="about") ? .67 : 0;
    const light=lightAircraft(plane,period,mix(tint(scenes[i].id),tint(scenes[i+1].id),ease(t)));
    const ready=!orbiting && (p!==0 || !!scenes[0].querySelector("canvas.art"));
    overlay.classList.toggle("cruising",!quiet && dock>0 && atRest);
    planeCanvas.style.visibility=ready?"visible":"hidden";
    if(!ready) {
      mist.clear();
      return;
    }
    if(!atRest && !quiet) {
      // Share the aircraft's WebGL context. Keep one bounded viewport
      // buffer throughout a glide, even as the model changes size.
      const ratio=Math.min(2,Math.max(1.25,devicePixelRatio),Math.sqrt(2000000/(width*height)));
      const w=Math.round(width*ratio),hpx=Math.round(height*ratio);
      if(planeCanvas.width!==w || planeCanvas.height!==hpx) renderer.setSize(w,hpx,false);
      planeCanvas.style.transform="scale("+width/w+","+height/hpx+")";
      plane.position.set(x,-h,0);
      plane.scale.setScalar(span);
      mist.draw(plane,now,route,progress,reverse ? -1 : 1,pitch,point=>clearance(point,y));
      renderer.render(scene,crossing);
      previousPose="";
      if(mist.ribbon.visible) wake();
      return;
    }
    // Docked aircraft only need a small transparent surface.
    mist.clear();
    plane.position.set(0,0,0);
    plane.scale.setScalar(1);
    const side=span*1.28;
    const resolution=side*devicePixelRatio;
    const pixels=resolution>768 ? 1536 : resolution>384 ? 768 : resolution>192 ? 384 : 192;
    if(planeCanvas.width!==pixels || planeCanvas.height!==pixels) renderer.setSize(pixels,pixels,false);
    planeCanvas.style.transform="translate3d("+(x-side/2)+"px,"+(h-side/2)+"px,0) scale("+side/pixels+")";
    const key=[plane.id,plane.rotation.x,plane.rotation.y,plane.rotation.z,planeCanvas.width,light.r,light.g,light.b].join("/");
    if(previousPose!==key) {
      renderer.render(scene,camera);
      previousPose=key;
    }
    if(!quiet) {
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
  addEventListener("admitsync:countdowns",resize);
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
  function skyFade() {
    // On return let the cross-page plume recede before the sky takes over.
    return pinned ? 1-ease(clamp(previous/(direction>0 ? .18 : .085))) : null;
  }
  function observeSky(image,group,redraw) {
    skyWake={group,redraw};
    observe(image);
  }
  function observeOrbit(image,shareDepth,curve) {
    globe={image,shareDepth,curve};
    observe(image);
  }
  return {steer,observe,observeSky,observeOrbit,skyFade};
}
