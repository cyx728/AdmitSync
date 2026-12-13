import { harbour } from "./harbour.js?v=0de2f0fac4c6";
import { cameraProjection, oxford, rotunda } from "./architecture.js?v=c6dad8116649";

// Architecture uses the photographs' shared optical centre. The harbour
// keeps its independent, wide vector coordinate system.
function planes(stage,image,sheet,displayWidth) {
  const w=image?.naturalWidth ?? image?.width ?? 1672,h=image?.naturalHeight ?? image?.height ?? 941;
  const scale=Math.min(1.5,Math.max(1,Math.round(displayWidth)*devicePixelRatio/w));
  const layers=[],pending=new Set();
  function add(element,name,depth,x,y,width,height,slope=0) {
    element.setAttribute("class",name);
    Object.assign(element.style,{left:x/w*100+"%",top:y/h*100+"%",width:width/w*100+"%",height:height/h*100+"%"});
    if(image) element.style.transformOrigin=(w/2-x)/width*100+"% "+(h/2-y)/height*100+"%";
    layers.push({element,depth,name,slope});
  }
  function paint(name,depth,x,y,width,height,draw,slope) {
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil(width*scale);
    canvas.height=Math.ceil(height*scale);
    const ctx=canvas.getContext("2d");
    ctx.scale(canvas.width/width,canvas.height/height);
    ctx.translate(-x,-y);
    ctx.imageSmoothingQuality="high";
    draw(ctx);
    add(canvas,name,depth,x,y,width,height,slope);
  }
  function vector(name,depth,x,y,width,height,art) {
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox",[x,y,width,height].join(" "));
    svg.setAttribute("preserveAspectRatio","none");
    if(typeof art==="function") {
      const use=document.createElementNS(svg.namespaceURI,"use");
      const fallback=()=>{
        if(pending.delete(fallback)) svg.innerHTML=art();
      };
      pending.add(fallback);
      use.addEventListener("load",()=>pending.delete(fallback),{once:true});
      use.addEventListener("error",fallback,{once:true});
      use.setAttribute("href",new URL("../assets/images/home/baked/vh-"+name+".svg#plate",import.meta.url));
      svg.append(use);
    } else svg.innerHTML=art;
    add(svg,name,depth,x,y,width,height);
  }
  if(stage.closest("#uk")) {
    oxford(paint,image,sheet);
    layers.reverse();
  } else if(image) rotunda(paint,image,sheet);
  else harbour(vector,{defer:true});
  stage.replaceChildren(...layers.map(l=>l.element));
  return {layers,pending,width:w,scale:displayWidth/w,architecture:!!image};
}

// drawImage can synchronously decode WebP again even after img.decode().
// Decode the cached response off the rendering path, never request it twice.
async function cachedBitmap(image) {
  if(typeof createImageBitmap==="undefined") return null;
  try {
    const response=await fetch(image.currentSrc,{cache:"only-if-cached",mode:"same-origin"});
    if(response.ok) return await createImageBitmap(await response.blob());
  } catch {
    // Private browsing and disabled caches can make this unavailable.
  }
  return null;
}

async function campusLayers(image,sheet) {
  image.loading="eager";
  if(sheet) sheet.loading="eager";
  // The source remains visible during decoding. If the atlas is unavailable,
  // rebuild from the source photograph with the original canvas algorithm.
  await image.decode();
  const height=image.closest("#us") ? 1072 : 3762;
  const valid=sheet?.complete && sheet.naturalWidth===1254 && sheet.naturalHeight===height;
  return Promise.all([cachedBitmap(image),valid ? cachedBitmap(sheet) : null]);
}

export function startParallax(reduced,viewport) {
  const visible=new Set();
  const scenes=new Map();
  const widths=new WeakMap();
  // On a direct jump, or if an SVG is still in flight, draw just the
  // missing planes from the same source before the next visible frame.
  function finish(stage) {
    const scene=scenes.get(stage);
    if(scene && visible.has(stage)) for(const draw of scene.pending) draw();
  }
  let x=0,y=0,tx=0,ty=0,frame=0,last=0,time=0;
  function draw(now) {
    frame=0;
    if(!visible.size || document.hidden) return;
    const dt=last ? Math.min(80,now-last)/1000 : 1/60;
    const quiet=reduced.matches;
    if(!quiet) frame=requestAnimationFrame(draw);
    // Idle drift needs only 30 fps. Follow input at the display refresh rate.
    if(!quiet && last && dt<.032 && Math.abs(x-tx)+Math.abs(y-ty)<.003) return;
    last=now;
    const follow=1-Math.exp(-dt*5.6);
    x=quiet ? 0 : x+(tx-x)*follow;
    y=quiet ? 0 : y+(ty-y)*follow;
    if(!quiet) time+=dt;
    const t=quiet ? 0 : time;
    for(const stage of visible) {
      const scene=scenes.get(stage);
      if(!scene?.scale) continue;
      const {layers,scale}=scene;
      const wind=x+.072*Math.sin(t*.37);
      const lift=y+.074*Math.sin(t*.51);
      const project=scene.architecture && cameraProjection(wind,lift,scale);
      for(const {element,depth,name,slope} of layers) {
        if(project) {
          element.style.transform="matrix3d("+project(depth,slope).join(",")+")";
          continue;
        }
        let dx=-wind*depth,dy=-lift*depth*.38,roll=0;
        if(name.startsWith("swell")) {
          dx+=26*Math.sin(t*.37+depth);
          dy+=1.8*Math.sin(t*.77+depth);
        } else if(name==="junk") {
          dx+=9*Math.sin(t*.28);
          dy=dy*.52+3.2*Math.sin(t*1.07);
          roll=.86*Math.sin(t*.91);
        }
        element.style.transform="translate3d("+dx*scale+"px,"+dy*scale+"px,0) rotate("+roll+"deg)";
      }
    }
  }
  function wake() {
    if(frame || !visible.size || document.hidden) return;
    last=0;
    frame=requestAnimationFrame(draw);
  }
  const resize=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries) {
      widths.set(target,contentRect.width);
      const scene=scenes.get(target);
      if(scene) scene.scale=contentRect.width/scene.width;
    }
    wake();
  });
  const prepare=new IntersectionObserver(entries=>{
    for(const {target:stage,isIntersecting,boundingClientRect} of entries) {
      if(!isIntersecting) continue;
      prepare.unobserve(stage);
      const image=stage.querySelector("img:not(.depth-atlas)");
      const ready=image ? campusLayers(image,stage.querySelector(".depth-atlas")) : Promise.resolve([]);
      ready.then(([source,sheet])=>{
        // Avoid forcing layout while inserting a stack of new canvases.
        try {
          scenes.set(stage,planes(stage,source || image,sheet,widths.get(stage) ?? boundingClientRect.width));
          finish(stage);
        } finally {
          source?.close();
          sheet?.close();
        }
        wake();
      }).catch(error=>console.warn("Could not prepare parallax",error));
    }
  },{rootMargin:"550px 0px"});
  const exposure=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if(isIntersecting) {
        visible.add(target);
        finish(target);
      }
      else visible.delete(target);
      target.classList.toggle("playing",isIntersecting);
    }
    wake();
  },viewport);
  for(const stage of document.querySelectorAll(".depth-scene")) {
    resize.observe(stage);
    prepare.observe(stage);
    exposure.observe(stage);
  }
  reduced.addEventListener("change",wake);
  document.addEventListener("visibilitychange",wake);
  return (a,b)=>{tx=a;ty=b;};
}
