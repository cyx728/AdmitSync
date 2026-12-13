import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel } from "./dioramas.js?v=15d95a58098a";

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;

// Resting points for chapters without an aircraft in the illustration.
const anchors={
  flags:[.84,.31,.074], map:[.16,.245,.074], about:[.84,.29,.07],
};
const smallAnchors={
  flags:[.86,.095,.115], map:[.12,.08,.108], about:[.84,.285,.13],
};
// Model-space aircraft centres and spans. Convert through the actual CSS
// object-fit crop so the glider arrives at the orbit and the vapour trail.
const artwork={
  intro:[321.5,241.5,257,640,360.19], portrait:[107,224,166,202,358.93],
  other:[176,174,57,360,360], summer:[202.5,204,85,660,371.45],
};

function landing(section,compact,portrait,top,height,width) {
  const {id}=section;
  if(id==="us" || id==="uk" || id==="hk") {
    const art=section.querySelector(".depth-scene").getBoundingClientRect();
    const copy=section.querySelector(".copy").getBoundingClientRect();
    if(id==="us" || id==="uk") {
      const span=Math.min(106,width*(compact ? .152 : .057),art.width*.15);
      const x=art.left+art.width*(id==="us" ? .864 : .765);
      const y=art.top+scrollY+art.height*(id==="us" ? .105 : .21);
      return [Math.min(width-span*.82,x),Math.max(y,top+span*.75),span];
    }
    const portraitHarbour=width<=innerHeight;
    const span=Math.min(132,width*(portraitHarbour ? .17 : .083),(art.bottom-copy.bottom)*.25);
    const skyline=art.bottom+scrollY-art.height*(portraitHarbour ? .5 : .4);
    const y=Math.max((copy.bottom+scrollY+skyline)/2,copy.bottom+scrollY+span*.43+16);
    // Leave room for the IFC spire when a short portrait screen crops the harbour.
    const tower=art.left+art.width*.68;
    const bank=art.left+art.width*.25;
    const x=portraitHarbour ? clamp(tower+span*1.14,width*.39,width*.61) : Math.min(width*.225,bank-span*.73);
    return [x,y,span];
  }
  const image=section.querySelector(id==="other" ? ".art" : "canvas.art");
  const point=artwork[id==="intro" && portrait?"portrait":id];
  if(!image || !point) {
    const [x,y,span]=(compact?smallAnchors:anchors)[id] ?? [.5,.67,.08];
    const copy=section.querySelector(".copy").getBoundingClientRect();
    // In narrow or two-column layouts, the space below the copy belongs
    // to the map controls or schedule. Rest beside the eyebrow instead.
    if(section.classList.contains("feature") && (compact || innerHeight<=540)) {
      const size=Math.min(width*span,52,copy.width*.17);
      const eyebrow=section.querySelector(".eyebrow");
      if(eyebrow) {
        const line=eyebrow.getBoundingClientRect();
        const px=id==="map" ? copy.left+size*.72 : copy.right-size*.72;
        return [px,copy.top+scrollY+line.height*.5,size];
      }
      const crest=section.querySelector(".crest-frame").getBoundingClientRect();
      const py=Math.min(crest.top,copy.top)+scrollY-size*.32-6;
      return [width*.88,Math.max(top+size*.4,py),size];
    }
    const size=span*width;
    let py=top+height*y;
    // Place the plane in open space when the heading or translation wraps.
    if(width*x+size/2>copy.left && width*x-size/2<copy.right) {
      const before=copy.top+scrollY-size*.32-12;
      const after=copy.bottom+scrollY+size*.32+12;
      if(py>before && py<after) py=before>top+size*.3 ? before : after;
    }
    return [width*x,py,size];
  }
  const [x,y,span,w,h]=point;
  const box=image.getBoundingClientRect(),css=getComputedStyle(image);
  if(id==="other") return [box.left+x*box.width/w,box.top+scrollY+y*box.height/h,span*box.width/w];
  const [u,v]=css.objectPosition.split(" ").map(t=>parseFloat(t)/100);
  let sx=box.width/w,sy=box.height/h;
  if(css.objectFit==="cover") sx=sy=Math.max(sx,sy);
  if(css.objectFit==="contain") sx=sy=Math.min(sx,sy);
  const pinned=section.querySelector(".pinned-countdowns:not([hidden])");
  const size=pinned ? Math.min(115,width*.24) : Math.min(Math.max(span*sx,id==="intro"?0:width*.057),width*.87,height*.78);
  const left=box.left+(box.width-w*sx)*u;
  const rightMargin=id==="intro"?0:26;
  const px=clamp(left+x*sx,size*.53,width-size*.53-rightMargin);
  const py=box.top+scrollY+(box.height-h*sy)*v+y*sy;
  const text=section.querySelector(".copy").getBoundingClientRect();
  if(pinned) return [width*.74,top+height-44,size];
  const aboveCopy=px+size*.5>text.left && px-size*.5<text.right;
  const minimum=aboveCopy ? text.bottom+scrollY+size*.21+9 : top+size*.23;
  return [px,clamp(py,minimum,top+height-size*.23),size];
}

// An S turn in document space. Descend on the right of the US copy,
// cross under it, then follow the free left margin past the HK heading.
export function harbourRoute(a,b,us,hk,width,seam) {
  const gutter=Math.min(width*.12,(hk[0]+12)*.54);
  const radius=Math.min(width*.066,Math.max(0,(hk[0]-gutter)*.52));
  const crossY=(Math.max(us[3],a[1])+seam)*.5;
  const bend=[width*.62,crossY];
  const entry=[gutter+radius,hk[2]];
  const exit=[gutter+radius*.45,hk[3]];
  const handle=(exit[1]-entry[1])*.32;
  const curve=(p,q,r,s,t)=>{
    const v=1-t;
    return [0,1].map(i=>v*v*v*p[i]+3*v*v*t*q[i]+3*v*t*t*r[i]+t*t*t*s[i]);
  };
  return {
    span:Math.min(a[2],gutter*1.65),
    at(t) {
      if(t<.36) return curve(a,[width*.975,mix(a[1],crossY,.51)],
        [width*.8,crossY-(seam-crossY)*.26],bend,t/.36);
      if(t<.64) return curve(bend,[width*.44,crossY+(seam-crossY)*.26],
        [entry[0]+radius*1.4,entry[1]-handle],entry,(t-.36)/.28);
      if(t<.84) return curve(entry,[gutter-radius*.4,entry[1]+handle],
        [gutter-radius*.24,exit[1]-handle],exit,(t-.64)/.2);
      const rise=Math.max(0,b[1]-exit[1]);
      const turn=Math.min(rise,handle*.62);
      return curve(exit,[exit[0]+radius*.69*turn/handle,exit[1]+turn],
        [mix(gutter,b[0],.6),b[1]+rise*.26],b,(t-.84)/.16);
    },
  };
}

const turnMs=4200, descentMs=1200;

// Scroll only starts or cancels the animation. A single-frame jump to
// summer must leave just as much time for a full lap as a slow swipe.
export function globeDeparture() {
  let armed=false,previous=null,elapsed=0,descent=0,furthest=0;
  return (offset,gap,enabled,now)=>{
    if(!enabled || offset<=1 || offset>gap+4 || offset<furthest-48) {
      armed=enabled && Math.abs(offset)<=1;
      previous=null;
      elapsed=descent=furthest=0;
    }
    if(!armed || offset<=1) return null;
    furthest=Math.max(furthest,offset);
    // Don't skip an entire side of the globe after a suspended frame.
    const dt=previous===null ? 0 : clamp(now-previous,0,160);
    previous=now;
    if(elapsed<turnMs) elapsed=Math.min(turnMs,elapsed+dt);
    else if(descent || offset>=gap*.95) descent+=dt;
    if(descent>=descentMs) {
      armed=false;
      return null;
    }
    return {lap:elapsed/turnMs,settle:ease(clamp(elapsed/650)),fly:descent/descentMs};
  };
}

// Fit the live globe beside the summer copy or, in portrait, below its
// buttons. The centre of the aircraft orbit is slightly off the art centre.
export function summerGlobe(width,height,top,right,bottom,landingY) {
  const room=width-right;
  if(width>height) {
    const side=Math.min(Math.max(room-12,width*.21),(height-top)*.55);
    return [width-Math.max(room/2,side/2+6),top+side*.5+10,side];
  }
  const side=Math.min(width*.7,Math.max(width*.39,(landingY-bottom)*.94),Math.max(88,height-bottom-12));
  return [width*.53,Math.min(bottom+side*.5+4,height-side*.5-4),side];
}

function descentPath(start,end,width) {
  const [x,y]=start,[u,v]=end;
  const bend=Math.min(width-x,(v-y)*.75)*.78;
  return t=>{
    const s=1-clamp(t),a=1-s;
    return [x+(u-x)*a*a*(3-2*a)+3*s*s*a*bend,
      y+(v-y)*(1-s*s*(1+1.15*a))];
  };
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
  const earthIndex=scenes.findIndex(section=>section.id==="other");
  const departure=globeDeparture();
  let handOff,orbitPlanes,globe,home;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
  const portrait=matchMedia("(max-aspect-ratio:4/5)");
  const camera=new T.OrthographicCamera(-.64,.64,.64,-.64,.1,10);
  camera.position.z=3;
  const scene=new T.Scene();
  const models=[flightModel(false),flightModel(true)];
  scene.add(...models);
  let stops=[],path=[],bounds=[],width,height,top,crossing,launch,perch;
  let frame=0,last=0,dirty=true,tx=0,ty=0,mx=0,my=0;
  let previousPose="",idleTimer,flightTime=0;
  const white=new T.Color(0xffffff),blue=new T.Color(0x275db7);
  function layout() {
    dirty=false;
    width=document.documentElement.clientWidth;
    height=innerHeight;
    top=document.querySelector(".mast").offsetHeight;
    const rects=scenes.map(s=>s.getBoundingClientRect());
    stops=rects.map(b=>b.top+scrollY-top);
    path=scenes.map((s,i)=>landing(s,compact.matches,portrait.matches,stops[i]+top,rects[i].height,width));
    bounds=scenes.map(s=>{
      const b=s.querySelector(".copy").getBoundingClientRect();
      return [b.left-12,b.right+12,b.top+scrollY-8,b.bottom+scrollY+8];
    });
    crossing=harbourRoute(path[1],path[2],bounds[1],bounds[2],width,stops[2]+top);
    const summer=earthIndex+1;
    const [cx,cy,span]=path[earthIndex],scale=span/artwork.other[2];
    launch=[cx+4*scale,cy+6*scale-stops[earthIndex],360*scale];
    perch=summerGlobe(width,height,top,bounds[summer][1],
      bounds[summer][3]-stops[summer],path[summer][1]-stops[summer]);
    models[0].visible=!portrait.matches;
    models[1].visible=portrait.matches;
  }

  // The Earth anchor is the centre of the illustration. Follow the live
  // glider in its local coordinates instead of aiming at a fixed dock.
  // From below, the glider comes into view sooner than from above.
  const approach=p=>T.MathUtils.smoothstep(Math.abs(p-earthIndex),
    p<earthIndex ? .11 : .42,1);
  function route(p) {
    if(p>=1 && p<=2) return crossing.at(p-1);
    const i=clamp(Math.floor(p),0,path.length-2),u=clamp(p-i);
    const a=path[i],b=path[i+1];
    const wave=u*(1-u)*(1-2*u);
    const dx=Math.min(width*.19,(stops[i+1]-stops[i])*.33);
    const blend=approach(p);
    if(orbitPlanes && blend<1) {
      const [cx,cy,span]=path[earthIndex],scale=span/artwork.other[2];
      const pos=orbitPlanes[Number(portrait.matches)].position;
      const from=p<earthIndex ? a : b;
      const bend=dx*blend*(1-blend);
      return [mix(cx+pos.x*scale,from[0],blend)+bend,mix(cy-pos.y*scale,from[1],blend)];
    }
    return [mix(a[0],b[0],ease(u))+3*dx*wave,mix(a[1],b[1],ease(u))-.83*dx*wave];
  }

  function drawTrail(p,y,opacity,sample=route) {
    const show=p>.035 && opacity>.01;
    trail.style.opacity=show?String(opacity):"0";
    if(!show) return;
    let d="",pen="M";
    const length=Math.min(p,compact.matches ? .31 : .42);
    for(let j=0;j<=40;j++) {
      const [x,h]=sample(p-length*(1-j/40));
      if(bounds.some(([l,r,a,b],i)=>{
        const pad=i===2 ? 9 : 0;
        return x>l+pad && x<r-pad && h>a && h<b;
      })) {
        pen="M";
        continue;
      }
      d+=pen+x.toFixed(1)+" "+(h-y).toFixed(1);
      pen="L";
    }
    for(const line of trail.children) line.setAttribute("d",d);
  }

  // Reuse the live depth buffer in the non-interactive flight layer. Its
  // original slot stays in the document for layout and resize measurements.
  function floatGlobe(exit) {
    if(!exit) {
      if(globe?.parentNode===overlay) {
        home.append(globe);
        globe.style.removeProperty("transform");
        globe.style.removeProperty("opacity");
      }
      return;
    }
    if(globe.parentNode!==overlay) overlay.prepend(globe);
    const [x,y,side]=launch.map((n,i)=>mix(n,perch[i],exit.settle));
    globe.style.transform="translate3d("+(x-side/2)+"px,"+(y-side/2)+"px,0) scale("+side/globe.width+")";
    globe.style.opacity=1-ease(clamp(exit.fly/.45));
  }

  function render(now) {
    frame=0;
    clearTimeout(idleTimer);
    if(document.hidden || renderer.getContext().isContextLost()) return;
    if(dirty) layout();
    const y=Math.max(0,scrollY);
    const anchor=stops[earthIndex],gap=stops[earthIndex+1]-anchor;
    const exit=departure(y-anchor,gap,!!handOff && !reduced.matches,now);
    if(exit) {
      handOff(exit.fly===0,exit.lap,exit.settle===1 ? perch[2] : null);
      floatGlobe(exit);
      if(exit.lap<1 || exit.fly>0 || y-anchor>=gap*.95) wake();
      if(!exit.fly) {
        planeCanvas.style.visibility="hidden";
        trail.style.opacity="0";
        return;
      }
    } else floatGlobe(null);
    let i=0;
    while(i<stops.length-1 && stops[i+1]<=y) i++;
    if(exit) i=earthIndex;
    const next=Math.min(i+1,path.length-1);
    const f=exit ? exit.fly : i===next?0:clamp((y-stops[i])/(stops[next]-stops[i]));
    const p=i+f, quiet=reduced.matches, arc=quiet?0:Math.sin(Math.PI*f);
    const blend=exit ? ease(f) : approach(quiet?Math.round(p):p);
    const orbit=blend===0;
    if(!exit) handOff?.(orbit,null);
    let sample=route;
    if(exit) {
      const pos=orbitPlanes[Number(portrait.matches)].position;
      const [cx,cy,side]=perch,scale=side/360;
      const start=[cx+(pos.x-4)*scale,cy+y-(pos.y+6)*scale];
      const glide=descentPath(start,path[next],width);
      sample=t=>glide(t-earthIndex);
    }
    const [x,worldY]=sample(quiet?Math.round(p):p);
    const size=ease(clamp(quiet?Math.round(f):i===0?f*1.8:f));
    let span=mix(path[i][2],path[next][2],size)*(1-.12*arc);
    if(i===1 && !quiet) {
      const tuck=ease(clamp((f-.38)/.21))*ease(clamp((.99-f)/.15));
      span=mix(span,crossing.span,tuck);
    }
    const plane=models[Number(portrait.matches)];
    const [px,py]=sample(p-.005),[nx,ny]=sample(p+.005);
    const heading=Math.atan2(ny-py,nx-px);
    const dt=last?Math.min(now-last,80):16;
    last=now;
    const follow=1-Math.exp(-dt/145);
    mx+=follow*(tx-mx);
    my+=follow*(ty-my);
    const aim=quiet?0:1-ease(clamp(p*2.8));
    const turn=exit ? ease(clamp((1-f)/.28)) : ease(clamp(arc*1.45));
    // Keep the current steering pose as the centre of three slow oscillations.
    // Accumulating visible time avoids a sudden change after switching tabs.
    if(aim) flightTime+=dt/1000;
    const drift=aim*Math.PI/180;
    // Bank around the fuselage and gently aim the nose, without translating
    // the aircraft toward the pointer. Screen y and model y are opposite.
    const z=-(heading+.36)*turn+aim*(.054*mx-.127*my)+drift*.42*Math.sin(flightTime*1.19);
    plane.rotation.set(
      .27*arc+.10*aim*my+drift*.55*Math.sin(flightTime*.93),
      .22*arc+.17*aim*mx+drift*.35*Math.sin(flightTime*.76),
      z,"ZXY"
    );
    if(orbitPlanes && blend<1) {
      const pilot=orbitPlanes[Number(portrait.matches)];
      plane.quaternion.slerp(pilot.quaternion,1-(exit ? ease(clamp(f/.25)) : blend));
      const scale=exit ? perch[2]/360 : path[earthIndex][2]/artwork.other[2];
      span=mix(pilot.scale.x*scale,span,blend);
    }
    plane.children[0].material.color.copy(white).lerp(blue,1-ease(clamp(Math.abs(p-5)*1.75)));

    const side=span*1.28;
    // Quantize the buffer size. Large, CSS-downscaled WebGL buffers otherwise
    // alias badly on the small resting aircraft in the later chapters.
    const pixels=clamp(Math.ceil(side*devicePixelRatio/64)*64,64,1536);
    if(planeCanvas.width!==pixels) renderer.setSize(pixels,pixels,false);
    planeCanvas.style.transform="translate3d("+(x-side/2)+"px,"+(worldY-y-side/2)+"px,0) scale("+side/pixels+")";
    overlay.classList.toggle("cruising",p>.72);
    const ready=!orbit && (scenes[i].id!=="intro" || !!scenes[i].querySelector("canvas.art"));
    planeCanvas.style.visibility=ready?"visible":"hidden";
    drawTrail(p,y,quiet?0:Math.min(1,p*3)*(.63-.22*arc)*blend,sample);
    const pose=[plane.id,plane.rotation.x,plane.rotation.y,plane.rotation.z,planeCanvas.width,plane.children[0].material.color.b].join("/");
    if(previousPose!==pose) {
      renderer.render(scene,camera);
      previousPose=pose;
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
  function observeOrbit(image,shareDepth,planes) {
    home=image;
    globe=image.firstElementChild;
    handOff=shareDepth;
    orbitPlanes=planes;
    observe(image);
    return wake;
  }
  return {steer,observe,observeOrbit};
}
