import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel, lightAircraft } from "./dioramas.js?v=486e21045b61";
import { flightTrack, aimPlane, foldAngle } from "./flight-heading.js?v=a5b8507e85c0";
import { followScroll } from "./flight-timing.js?v=1a20d00a5045";

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;

// Each dock owns its side, height and resting angle. Reversing or skipping
// chapters therefore needs no direction flag or alternating counter.
const docks={
  intro: [.32,.67,0], us:[.79,.125,15], hk:[.145,.685,-11],
  uk:[.735,.15,9], other:[.235,.83,-21], summer:[.81,.285,21],
  flags:[.085,.455,-16], map:[.86,.165,12], about:[.115,.56,-7],
};
export const restAngle=id=>docks[id][2]*Math.PI/180;

export function landing(section,compact,portrait,top,height,width) {
  const {id}=section;
  const copy=section.querySelector(".copy").getBoundingClientRect();
  const [x,y]=docks[id];
  if(id==="us" || id==="uk" || id==="hk" || id==="summer" || id==="other") {
    const stacked=copy.width>width*.6;
    const span=Math.min(109,width*(stacked ? .134 : .066),height*.175);
    if(stacked) {
      const [px,py]={us:[.78,.385],hk:[.16,.56],uk:[.68,.51],other:[.16,.455],summer:[.79,.555]}[id];
      const low=copy.bottom+scrollY+span*.6+12;
      return [width*px,Math.min(top+height-span*.65,Math.max(low,top+height*py)),span];
    }
    if(id==="uk") {
      const space=copy.top+scrollY-top;
      if(space<span*1.25+16) {
        const edge=width-copy.right;
        return [width-edge*.52,top+height*.19,Math.min(span,edge*.75)];
      }
      return [width*x,top+Math.min(height*y,space-span*.6-10),span];
    }
    if(id==="other" || id==="hk") {
      const low=copy.bottom+scrollY+span*.65+14;
      if(low>top+height-span*.55) {
        return [copy.left*.5,top+height*y,Math.min(span,copy.left*.73)];
      }
      return [width*x,Math.max(low,top+height*y),span];
    }
    return [width*x,top+height*y,span];
  }
  if(id!=="intro") {
    if(compact || innerHeight<=540) {
      const size=Math.min(width*.115,52,copy.width*.17);
      const eyebrow=section.querySelector(".eyebrow");
      const py=copy.top+scrollY+(eyebrow ? eyebrow.offsetHeight*.5 : -size*.4-8);
      const px=x<.5 ? copy.left+size*.68 : Math.max(copy.right-size*.68,width*.7);
      return [px,Math.max(top+size*.45,py),size];
    }
    if(id==="map") {
      // Stay to the left of the pin illustration, above the map controls.
      const marker=section.querySelector(".marker");
      const limit=marker?.getBoundingClientRect().left || width*.82;
      const size=Math.min(width*.059,height*.095,90);
      return [Math.min(width*x,limit-size*.65),top+height*y,size];
    }
    const content=section.querySelector(".schedule, .crest-frame");
    const margin=Math.min(content.getBoundingClientRect().left,copy.left);
    const size=Math.min(width*.072,103,margin*.72);
    return [Math.min(width*x,margin*.53),top+height*y,size];
  }

  // Original sky crop and model proportions. Keep the whole wingspan in
  // view on portrait displays, where it nearly fills the available width.
  const image=section.querySelector("canvas.art");
  if(!image) return [width*x,top+height*y,width*.4];
  const [cy,span,w,h]=portrait ? [224,166,202,358.93] : [241.5,257,640,360.19];
  const box=image.getBoundingClientRect(),css=getComputedStyle(image);
  const v=parseFloat(css.objectPosition.split(" ")[1])/100;
  let sx=box.width/w,sy=box.height/h;
  if(css.objectFit==="cover") sx=sy=Math.max(sx,sy);
  if(css.objectFit==="contain") sx=sy=Math.min(sx,sy);
  const pinned=section.querySelector(".pinned-countdowns:not([hidden])");
  const size=pinned ? Math.min(115,width*.24) : Math.min(span*sx,width*.87,height*.78);
  if(pinned) return [width*.26,top+height-44,size];
  const px=Math.max(size*.53,width*x);
  const py=box.top+scrollY+(box.height-h*sy)*v+cy*sy;
  const minimum=copy.bottom+scrollY+size*.21+9;
  return [px,clamp(py,minimum,top+height-size*.23),size];
}

// Control points for the leg *leaving* each scene. The same geometry is
// sampled backwards on pull-up, including a reversal halfway through.
const turns={
  intro:[.22,.58,.76,.28], us:[.1,.24,.85,.995],
  hk:[.25,.88,.41,.09], uk:[.55,.89,.08,.78],
  other:[.08,.77,.51,.12], summer:[.38,.72,.81,.9],
  flags:[.26,.94,.17,.055], map:[.16,.73,.32,.96],
};
export function chapterPoint(id,a,b,u,top,height,compact=false) {
  const v=1-u;
  const [first,second,rise,dip]=turns[id];
  const along=u*u*u+3*u*v*(first*v+second*u);
  const x=mix(a[0],b[0],along);
  // Travel below the stacked action buttons on narrow screens.
  const floor=compact ? .59 : 0;
  const c1=top+height*Math.max(floor,rise),c2=top+height*Math.max(floor,dip);
  const h=a[1]*v*v*v+3*u*v*(c1*v+c2*u)+b[1]*u*u*u;
  const growth=ease(clamp(id==="intro" ? u*2.6 : u));
  const span=mix(a[2],b[2],growth)*(1-.12*Math.sin(Math.PI*u));
  return {x,h,span};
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
  const followPage=followScroll();
  const track=flightTrack();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
  const portrait=matchMedia("(max-aspect-ratio:4/5)");
  const camera=new T.OrthographicCamera(-.64,.64,.64,-.64,.1,10);
  camera.position.z=3;
  const scene=new T.Scene();
  const models=[];
  const heroRotation=new T.Euler(),heroPose=new T.Quaternion();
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
    path=scenes.map((s,i)=>landing(s,compact.matches,portrait.matches,stops[i]+top,rects[i].height,width));
    for(const [i,point] of path.entries()) point[1]-=stops[i];
    bounds=scenes.map(s=>{
      const b=s.querySelector(".copy").getBoundingClientRect();
      return [b.left-12,b.right+12,b.top+scrollY-8,b.bottom+scrollY+8];
    });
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

  function render(now) {
    frame=0;
    clearTimeout(idleTimer);
    if(document.hidden || renderer.getContext().isContextLost()) return;
    const resized=dirty && (width!==document.documentElement.clientWidth || height!==innerHeight);
    if(dirty) layout();
    const y=Math.max(0,scrollY);
    const quiet=reduced.matches,turning=document.documentElement.hasAttribute("data-chapter-turn");
    let index=0;
    while(index<stops.length-1 && stops[index+1]<=y) index++;
    let target=index===stops.length-1 ? index : index+clamp((y-stops[index])/(stops[index+1]-stops[index]));
    // Fractional CSS heights can leave a snapped page half a pixel away.
    if(Math.abs(y-stops[Math.round(target)])<1) target=Math.round(target);
    const p=followPage(quiet ? Math.round(target) : target,now,quiet || turning);
    if(!quiet && p!==target) wake();
    const i=Math.min(Math.floor(p),path.length-2),t=p-i,dock=Math.round(p);
    const {x,h,span}=chapterPoint(scenes[i].id,path[i],path[i+1],t,top,height-top,compact.matches);
    const arc=Math.sin(Math.PI*t);
    const plane=currentPlane();
    const dt=last?Math.min(now-last,80):16;
    last=now;
    const follow=1-Math.exp(-dt/145);
    mx+=follow*(tx-mx);
    my+=follow*(ty-my);
    const hero=1-ease(clamp(p*3));
    const aim=quiet ? 0 : hero;
    const bearing=dock===0 ? foldAngle(plane) : restAngle(scenes[dock].id);
    const pose=track(p,x,h,now,bearing,quiet || resized);
    if(pose.steering && !quiet) wake();
    if(aim) flightTime+=dt/1000;
    const drift=aim*Math.PI/180;
    const roll=.27*arc+.10*aim*my+drift*.55*Math.sin(flightTime*.93);
    const pitch=.22*arc+.17*aim*mx+drift*.35*Math.sin(flightTime*.76);
    aimPlane(plane,pose.heading,roll,pitch);
    if(hero) {
      // The original hero uses the untrimmed paper model and ZXY controls.
      const z=aim*(.054*mx-.127*my)+drift*.42*Math.sin(flightTime*1.19);
      heroRotation.set(roll,pitch,z,"ZXY");
      plane.quaternion.slerp(heroPose.setFromEuler(heroRotation),hero);
    }
    // Keep the fold legible against the pale globe, map and crest panels.
    const period=document.documentElement.dataset.time;
    const tint=id=>id==="summer" ? 1 :
      period!=="night" && (id==="other" || id==="map" || id==="about") ? .67 : 0;
    const light=lightAircraft(plane,period,mix(tint(scenes[i].id),tint(scenes[i+1].id),ease(t)));
    const side=span*1.28;
    // CSS handles continuous changes in size. Avoid reallocating the
    // multisampled WebGL buffer on every few frames of the first dive.
    const resolution=side*devicePixelRatio;
    const pixels=resolution>768 ? 1536 : resolution>384 ? 768 : resolution>192 ? 384 : 192;
    const ready=!hero || !!scenes[0].querySelector("canvas.art");
    if(ready && planeCanvas.width!==pixels) renderer.setSize(pixels,pixels,false);
    planeCanvas.style.transform="translate3d("+(x-side/2)+"px,"+(h-side/2)+"px,0) scale("+side/pixels+")";
    overlay.classList.toggle("cruising",!quiet && dock>0 && Math.abs(p-dock)<.004);
    planeCanvas.style.visibility=ready?"visible":"hidden";
    drawTrail(pose.points,y,quiet ? 0 : pose.opacity*(.78+.18*arc));
    const key=[plane.id,plane.rotation.x,plane.rotation.y,plane.rotation.z,planeCanvas.width,light.r,light.g,light.b].join("/");
    if(ready && previousPose!==key) {
      renderer.render(scene,camera);
      previousPose=key;
    }
    if(aim && ready) {
      if(Math.abs(mx-tx)+Math.abs(my-ty)>.001) wake();
      else idleTimer=setTimeout(wake,32);
    }
  }

  function wake() {
    if(!frame && !document.hidden) frame=requestAnimationFrame(render);
  }
  function resize() { dirty=true;wake(); }
  function steer(x,y) {
    if(Math.abs(tx-x)+Math.abs(ty-y)<.002) return;
    tx=x;
    ty=y;
    wake();
  }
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
  return {steer,observe};
}
