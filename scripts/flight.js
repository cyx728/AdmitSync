import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel, lightAircraft } from "./dioramas.js?v=486e21045b61";
import { flightTrack, aimPlane, rightBearing } from "./flight-heading.js?v=378617d3c179";
import { followScroll } from "./flight-timing.js?v=1a20d00a5045";

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;

// Resting points for chapters without an aircraft in the illustration.
const anchors={
  flags:[.067,.455,.067], map:[.17,.23,.074], about:[.115,.55,.07],
};
const smallAnchors={
  flags:[.12,.095,.115], map:[.12,.08,.108], about:[.16,.285,.13],
};
// Model-space aircraft centres and spans. Convert through the actual CSS
// object-fit crop so the glider arrives at the orbit and the vapour trail.
const artwork={
  intro:[321.5,241.5,257,640,360.19], portrait:[107,224,166,202,358.93],
  other:[176,174,57,360,360], summer:[202.5,204,85,660,371.45],
};

// Measure the letters, not the full-width heading block. Use layout Y so
// the short entrance translation never changes the final bearing.
function titlePoint(section) {
  const title=section.querySelector(".copy h1, .copy h2");
  const range=document.createRange();
  range.selectNodeContents(title);
  const line=[...range.getClientRects()].reduce((a,b)=>a && a.width>b.width ? a : b,null);
  const box=title.getBoundingClientRect();
  const target=line || box;
  const copy=section.querySelector(".copy").getBoundingClientRect();
  const stacked=copy.width>innerWidth*.6;
  const fraction=section.id==="other" && stacked ? .9 :
    section.id==="intro" && innerWidth<innerHeight ? .69 : .5;
  return [target.left+target.width*fraction,
    copy.top+scrollY+title.offsetTop+(target.top-box.top)+target.height/2];
}

function landing(section,compact,portrait,top,height,width) {
  const {id}=section;
  if(id==="us" || id==="uk" || id==="hk") {
    const art=section.querySelector(".depth-scene").getBoundingClientRect();
    const copy=section.querySelector(".copy").getBoundingClientRect();
    if(id==="us" || id==="uk") {
      const stacked=copy.width>width*.6;
      const span=Math.min(102,width*(stacked ? .132 : .058),Math.max(0,art.height-copy.height)*.29);
      const us=id==="us";
      if(us && !stacked && copy.top+scrollY-top<span*1.4+12) {
        return [copy.left*.5,top+height*.20,Math.min(span,copy.left*.75)];
      }
      const x=width*(us ? (stacked ? .27 : .105) : (stacked ? .34 : .115));
      const y=stacked ? copy.bottom+scrollY+span*.61+9 :
        us ? Math.min(top+height*.15,copy.top+scrollY-span*.62-10) : top+height*.265;
      return [x,Math.max(y,top+span*.75),span];
    }
    const wide=copy.right<width*.56;
    const span=Math.min(109,width*(wide ? .062 : .155),Math.max(0,art.bottom-copy.bottom)*.26);
    const y=copy.bottom+scrollY+span*.73+22;
    return [width*(wide ? .072 : .155),Math.min(top+height-span*.6,y+(wide ? height*.1 : 0)),span];
  }
  const image=section.querySelector(id==="other" || id==="summer" ? ".art" : "canvas.art");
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
        const px=copy.left+size*(id==="map" ? .72 : .52);
        return [px,copy.top+scrollY+line.height*.5,size];
      }
      const crest=section.querySelector(".crest-frame").getBoundingClientRect();
      const py=Math.min(crest.top,copy.top)+scrollY-size*.32-6;
      return [copy.left+size*.65,Math.max(top+size*.4,py),size];
    }
    if(id==="flags") {
      const schedule=section.querySelector(".schedule").getBoundingClientRect();
      const size=Math.min(width*span,schedule.left*.74);
      return [Math.min(width*x,schedule.left*.5),top+height*y,size];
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
  const text=section.querySelector(".copy").getBoundingClientRect();
  const pinned=section.querySelector(".pinned-countdowns:not([hidden])");
  const size=pinned ? Math.min(94,width*.21) : id==="intro" ?
    Math.min(span*sx,width*.62,height*.47,Math.max(40,(top+height-text.bottom-scrollY-32)*.86)) :
    Math.min(Math.max(span*sx,width*.057),width*.4,height*.45);
  const left=box.left+(box.width-w*sx)*u;
  const px=clamp(left+x*sx,size*.53,width*(id==="intro" ? .345 : .185));
  const py=box.top+scrollY+(box.height-h*sy)*v+y*sy;
  if(pinned) return [width*.16,top+height-size*.56-5,size];
  const aboveCopy=px+size*.5>text.left && px-size*.5<text.right;
  const clearance=id==="summer" ? 30 : 10;
  const minimum=aboveCopy ? text.bottom+scrollY+size*.52+clearance : top+size*.5;
  return [px,clamp(py,minimum,top+height-size*.53-8),size];
}

// Both desktop titles sit on the left. Bank around them and sweep
// across the clear band between the two blocks of text.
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
  if(hk[1]<width*.58) {
    const lane=a[1]>=us[2] ? a[0] : Math.max(width*.021,Math.min(us[0],hk[0])*.54);
    const from=us[3],to=hk[2],bow=.12;
    const rate=(to-from)*(1+2*Math.PI*bow)/.42;
    // Reserve 42% of the leg for the sweep, even with tall translated
    // copy. Match the vertical velocity at both ends of the clear band.
    const out=[lane,from],into=[lane,to];
    return {
      span:Math.min(a[2],b[2],lane*1.55),
      at(t) {
        if(t<.29) {
          const y=curve(a,[lane,mix(a[1],from,.4)],[lane,from-rate*.29/3],out,t/.29)[1];
          return [mix(a[0],lane,ease(clamp((y-a[1])/Math.max(1,us[2]-a[1])))),y];
        }
        if(t>.71) {
          const y=curve(into,[lane,to+rate*.29/3],[lane,mix(to,b[1],.6)],b,(t-.71)/.29)[1];
          return [mix(lane,b[0],ease(clamp((y-hk[3])/Math.max(1,b[1]-hk[3])))),y];
        }
        const u=(t-.29)/.42;
        return [lane+width*.30*Math.sin(Math.PI*u)**2,mix(from,to,u+bow*Math.sin(2*Math.PI*u))];
      },
    };
  }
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

// Start gliding on the first scroll frame. A quick page turn cannot skip
// the glide, and a paused drag cannot land on a page still below the fold.
export function globeDeparture() {
  const glide=followScroll();
  let armed=false,furthest=0;
  return (offset,gap,enabled,now,turning=false)=>{
    if(!enabled || offset<=1 || offset>gap+4 || offset<furthest-1) {
      armed=enabled && Math.abs(offset)<=1;
      glide(0,now,true);
      furthest=0;
    }
    if(!armed || offset<=1) return null;
    furthest=Math.max(furthest,offset);
    const limit=furthest>=gap-1 ? 1 : furthest/gap;
    const fly=glide(limit,now,turning);
    if(fly===1) {
      armed=false;
      return null;
    }
    return {fly,moving:fly<limit};
  };
}

// Both endpoints are in viewport coordinates. Drop first, then ease
// sideways to the summer illustration without overshooting either end.
export function descentPoint(start,end,progress) {
  const t=clamp(progress);
  return [mix(start[0],end[0],ease(t)),mix(start[1],end[1],t*(2-t))];
}

// On stacked layouts, bank into the margin before the heading and
// unfold again in the space between the buttons and the landing point.
export function passCopy(x,y,width,blocks) {
  for(const {top,bottom,clearance,right} of blocks) {
    const enter=clamp((y-top+width*.46)/(width*.46));
    const leave=clamp((bottom+clearance-y)/clearance);
    const bank=ease(Math.min(enter,leave));
    if(bank>0) return [mix(x,width*(right ? .954 : .046),bank),y,bank];
  }
  return [x,y,0];
}

// Horizontal control points in viewport widths. The other two values
// offset each vertical handle from the direct course in viewport heights.
// The intro banks left, the skyline dives, then the last three legs climb,
// sweep low and finally rise over the crest heading.
const turns={
  intro:[.12,.36,.03,.12], hk:[.78,.43,.45,.08],
  summer:[.33,.78,-.24,-.05], flags:[.73,.18,.12,.43], map:[.29,.86,-.04,-.42],
};
export function chapterPoint(id,a,b,u,width,gap) {
  const [first,second,lift,drop]=turns[id] || [.32,.68,.12,.12];
  const v=1-u;
  const x=a[0]*v*v*v+3*width*u*v*(first*v+second*u)+b[0]*u*u*u;
  const y=mix(a[1],b[1],u)+3*u*v*gap*(lift*v+drop*u);
  return [x,y];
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
  const departure=globeDeparture(),followPage=followScroll();
  const track=flightTrack();
  let direct=false;
  let handOff,orbitPlanes;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const compact=matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
  const portrait=matchMedia("(max-aspect-ratio:4/5)");
  const camera=new T.OrthographicCamera(-.64,.64,.64,-.64,.1,10);
  camera.position.z=3;
  const scene=new T.Scene();
  const models=[];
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
  let stops=[],path=[],bounds=[],blocks=[],width,height,top,crossing,launch;
  let frame=0,last=0,dirty=true,tx=0,ty=0,mx=0,my=0;
  let previousPose="",idleTimer,flightTime=0,bearings=[];
  function layout() {
    dirty=false;
    width=document.documentElement.clientWidth;
    height=innerHeight;
    top=document.querySelector(".mast").offsetHeight;
    const rects=scenes.map(s=>s.getBoundingClientRect());
    stops=rects.map(b=>b.top+scrollY-top);
    path=scenes.map((s,i)=>landing(s,compact.matches,portrait.matches,stops[i]+top,rects[i].height,width));
    bearings=scenes.map((section,i)=>{
      const [x,y]=titlePoint(section);
      const dock=path[i];
      if(i!==earthIndex) {
        const margin=Math.max(width*.065,Math.abs(y-dock[1])*.24);
        dock[0]=Math.min(dock[0],Math.max(dock[2]*.55,x-margin));
      }
      return rightBearing(x-dock[0],y-dock[1]);
    });
    bounds=scenes.map(s=>{
      const b=s.querySelector(".copy").getBoundingClientRect();
      return [b.left-12,b.right+12,b.top+scrollY-8,b.bottom+scrollY+8];
    });
    blocks=[];
    for(const id of ["us","uk","other","summer"]) {
      const i=scenes.findIndex(section=>section.id===id);
      const [left,right,start,end]=bounds[i];
      if(right-left>width*.64 && path[i][1]>end) {
        blocks.push({top:start,bottom:end,right:id==="uk" || id==="other",clearance:Math.min(width*.42,path[i][1]-end)});
      }
    }
    crossing=harbourRoute(path[1],path[2],bounds[1],bounds[2],width,stops[2]+top);
    const [cx,cy,span]=path[earthIndex];
    launch=[cx,cy-stops[earthIndex],span/artwork.other[2]];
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
    const gap=stops[i+1]-stops[i];
    const blend=approach(p);
    if(orbitPlanes && blend<1) {
      const [cx,cy,span]=path[earthIndex],scale=span/artwork.other[2];
      const pos=orbitPlanes[Number(portrait.matches)].position;
      const from=p<earthIndex ? a : b;
      const bend=(p<earthIndex ? -.44 : .38)*width*blend*(1-blend);
      return [mix(cx+pos.x*scale,from[0],blend)+bend,mix(cy-pos.y*scale,from[1],blend)];
    }
    return chapterPoint(scenes[i].id,a,b,u,width,gap);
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
    const anchor=stops[earthIndex],gap=stops[earthIndex+1]-anchor;
    const quiet=reduced.matches,turning=document.documentElement.hasAttribute("data-chapter-turn");
    const exit=departure(y-anchor,gap,!!handOff && !quiet,now,turning);
    let index=0;
    while(index<stops.length-1 && stops[index+1]<=y) index++;
    const target=index===stops.length-1 ? index : index+clamp((y-stops[index])/(stops[index+1]-stops[index]));
    // Wheel turns already have a clock. Native scrolling can outrun the
    // glider, so keep it in the viewport while it catches up to the page.
    const p=followPage(exit ? earthIndex+exit.fly : target,now,quiet || turning || !!exit);
    if(exit ? exit.moving : p!==target) wake();
    const i=Math.floor(p),next=Math.min(i+1,path.length-1),f=p-i;
    const arc=quiet?0:Math.sin(Math.PI*f);
    // Retrace an interrupted departure from the same live orbit pose
    // instead of jumping across to the normal summer-to-globe approach.
    direct=!!exit || (direct && !quiet && i===earthIndex && f>0);
    const blend=direct ? ease(f) : approach(quiet?Math.round(p):p);
    const orbit=!direct && blend===0;
    handOff?.(orbit,direct,bearings[earthIndex]);
    const shift=p===target ? 0 : y-mix(stops[i],stops[next],f);
    let curve=route;
    if(direct) {
      const [cx,cy,scale]=launch;
      const pos=orbitPlanes[Number(portrait.matches)].position;
      const start=[cx+pos.x*scale,cy-pos.y*scale];
      const end=[path[next][0],path[next][1]-stops[next]];
      curve=t=>{
        const u=clamp(t-earthIndex);
        const [x,h]=descentPoint(start,end,u);
        return [x,h+anchor+gap*u];
      };
    }
    function sample(t) {
      const [x,h]=curve(t);
      return passCopy(x,h+shift,width,blocks);
    }
    const [x,worldY,bank]=sample(quiet?Math.round(p):p);
    const size=ease(clamp(quiet?Math.round(f):i===0?f*1.8:f));
    let span=mix(path[i][2],path[next][2],size)*(1-.12*arc);
    if(i===1 && !quiet) {
      const tuck=ease(clamp(f/.08))*ease(clamp((1-f)/.085));
      span=mix(span,crossing.span,tuck);
    }
    const plane=currentPlane();
    const dt=last?Math.min(now-last,80):16;
    last=now;
    const follow=1-Math.exp(-dt/145);
    mx+=follow*(tx-mx);
    my+=follow*(ty-my);
    const aim=quiet?0:1-ease(clamp(p*2.8));
    const dock=Math.round(p);
    const pose=track(p,x,worldY-y,now,bearings[dock],quiet || orbit || resized);
    if(pose.steering && !quiet && !orbit) wake();
    if(aim) flightTime+=dt/1000;
    const drift=aim*Math.PI/180;
    let roll=.27*arc+.10*aim*my+drift*.55*Math.sin(flightTime*.93);
    let pitch=.22*arc+.17*aim*mx+drift*.35*Math.sin(flightTime*.76);
    let heading=pose.heading;
    if(orbitPlanes && blend<1) {
      const pilot=orbitPlanes[Number(portrait.matches)];
      // Blend each axis separately. Quaternion interpolation can swing
      // the projected nose left when a steep orbit meets a shallow glide.
      const t=ease(clamp(blend/.19));
      if(pilot.userData.pose) {
        const pose=pilot.userData.pose;
        heading=mix(pose.heading,heading,t);
        roll=mix(pose.roll,roll,t);
        pitch=mix(pose.pitch,pitch,t);
      }
      span=mix(pilot.scale.x*launch[2],span,blend);
    }
    aimPlane(plane,heading,roll,pitch);
    const light=lightAircraft(plane,document.documentElement.dataset.time,1-ease(clamp(Math.abs(p-5)*1.75)));

    span=mix(span,Math.min(span,width*.078),bank);
    const side=span*1.28;
    // CSS handles continuous changes in size. Avoid reallocating the
    // multisampled WebGL buffer on every few frames of the first dive.
    const resolution=side*devicePixelRatio;
    const pixels=resolution>768 ? 1536 : resolution>384 ? 768 : resolution>192 ? 384 : 192;
    const ready=!orbit && (scenes[i].id!=="intro" || !!scenes[i].querySelector("canvas.art"));
    if(ready && planeCanvas.width!==pixels) renderer.setSize(pixels,pixels,false);
    planeCanvas.style.transform="translate3d("+(x-side/2)+"px,"+(worldY-y-side/2)+"px,0) scale("+side/pixels+")";
    overlay.classList.toggle("cruising",!quiet && !orbit && dock>0 && Math.abs(p-dock)<.004);
    planeCanvas.style.visibility=ready?"visible":"hidden";
    drawTrail(pose.points,y,quiet || orbit ? 0 : pose.opacity*(.78+.18*arc));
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
    observer.observe(section.querySelector(".copy h1, .copy h2"));
  }
  const countdowns=document.querySelector(".pinned-countdowns");
  if(countdowns) observer.observe(countdowns);
  planeCanvas.addEventListener("webglcontextlost",()=>{overlay.hidden=true;});
  planeCanvas.addEventListener("webglcontextrestored",()=>{overlay.hidden=false;previousPose="";resize();});
  resize();
  function observe(image) { observer.observe(image);resize(); }
  function observeOrbit(image,shareDepth,planes) {
    handOff=shareDepth;
    orbitPlanes=planes;
    observe(image);
    return wake;
  }
  return {steer,observe,observeOrbit};
}
