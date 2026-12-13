import { harbour } from "./harbour.js?v=269370aa38fd";

// The US layers sample the original plate. The harbour is entirely vector.
// Both use local art coordinates and only move in the compositor.
function planes(stage,image) {
  const w=image?.naturalWidth ?? 1672,h=image?.naturalHeight ?? 941;
  const scale=Math.min(2,Math.max(1,stage.clientWidth*devicePixelRatio/w));
  const layers=[];
  function add(element,name,depth,x,y,width,height) {
    element.setAttribute("class",name);
    Object.assign(element.style,{left:x/w*100+"%",top:y/h*100+"%",width:width/w*100+"%",height:height/h*100+"%"});
    layers.push({element,depth,name});
  }
  function paint(name,depth,x,y,width,height,draw) {
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil(width*scale);
    canvas.height=Math.ceil(height*scale);
    const ctx=canvas.getContext("2d");
    ctx.scale(canvas.width/width,canvas.height/height);
    ctx.translate(-x,-y);
    ctx.imageSmoothingQuality="high";
    draw(ctx);
    add(canvas,name,depth,x,y,width,height);
  }
  function vector(name,depth,x,y,width,height,art) {
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox",[x,y,width,height].join(" "));
    svg.setAttribute("preserveAspectRatio","none");
    svg.innerHTML=art;
    add(svg,name,depth,x,y,width,height);
  }
  function cut(ctx,outline) {
    ctx.save();
    ctx.clip(new Path2D(outline));
    ctx.drawImage(image,0,0);
    ctx.restore();
  }
  if(image) rotunda(paint,cut);
  else harbour(vector);
  stage.replaceChildren(...layers.map(l=>l.element));
  return {layers,width:w,scale:stage.clientWidth/w};
}

function rotunda(paint,cut) {
  // The sky is independent of the photograph so there is only one aircraft.
  paint("stars",-36,0,0,1254,520,c=>{
    for(let i=0;i<105;i++) {
      const x=(i*593.36)%1254,y=(293*i*i+7.13*i)%520;
      const r=i%9===0 ? 1.8 : .65+i%5*.15;
      c.fillStyle=i%4 ? "#ccdeff99" : "#ffffffed";
      c.beginPath();
      c.arc(x,y,r,0,2*Math.PI);
      c.fill();
      if(i%9===0) {
        c.fillRect(x-.45,y-5,1,10);
        c.fillRect(x-4,y-.45,8,1);
      }
    }
  });
  paint("dome",-21,194,98,868,322,c=>{
    // Extend the base under the cornice, including at maximum tilt.
    c.translate(0,-5);
    c.scale(1,1.045);
    cut(c,"M202 394 Q201 331 297 272 C460 56 786 55 954 272 Q1042 318 1050 394Z");
  });
  // Keep the capitals, coffers and the wall behind them registered at
  // extreme tilt. Their narrow occlusions are part of the same photograph.
  paint("portico",16,0,378,1254,738,c=>{
    cut(c,`M0 506H51V495H70V485H79L84 448L79 434H98V430H115V416H140L138 382
      H1116L1114 416H1140V423L1159 426L1156 434H1175L1170 448L1175 485
      H1187V495H1206V506H1254V1116H0Z`);
  });
  paint("reflections",16,325,700,604,205,c=>{
    // A soft reflection in the recessed glass stops at each muntin.
    for(const [x,y,cols,rows] of [[353,708,1,3],[477,808,2,3],[594,708,3,3],[594,808,3,3],[740,708,2,3],[877,808,1,3]]) {
      const light=c.createLinearGradient(x,y,x+65,y+82);
      light.addColorStop(0,"#87bbff08");
      light.addColorStop(.6,"#84baff75");
      light.addColorStop(1,"#a7daff1a");
      c.fillStyle=light;
      for(let col=0;col<cols;col++) {
        for(let row=0;row<rows;row++) c.fillRect(x+col*25,y+row*29,21,23);
      }
    }
  });
  paint("stair",28,-18,1090,1290,164,c=>{
    c.translate(-18,0);
    c.scale(1290/1254,1);
    cut(c,"M0 1093H1254V1254H0Z");
  });
}

export function startParallax(reduced,viewport) {
  const visible=new Set();
  const scenes=new Map();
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
      if(!scene) continue;
      const {layers,scale}=scene;
      const wind=x+.072*Math.sin(t*.37);
      const lift=y+.074*Math.sin(t*.51);
      for(const {element,depth,name} of layers) {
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
      const scene=scenes.get(target);
      scene.scale=contentRect.width/scene.width;
    }
    wake();
  });
  const prepare=new IntersectionObserver(entries=>{
    for(const {target:stage,isIntersecting} of entries) {
      if(!isIntersecting) continue;
      prepare.unobserve(stage);
      const image=stage.querySelector("img");
      if(image) image.loading="eager";
      Promise.resolve(image?.decode()).then(()=>{
        scenes.set(stage,planes(stage,image));
        resize.observe(stage);
        wake();
      }).catch(error=>console.warn("Could not prepare parallax",error));
    }
  },{rootMargin:"550px 0px"});
  const exposure=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if(isIntersecting) visible.add(target);
      else visible.delete(target);
      target.classList.toggle("playing",isIntersecting);
    }
    wake();
  },viewport);
  for(const stage of document.querySelectorAll(".depth-scene")) {
    prepare.observe(stage);
    exposure.observe(stage);
  }
  reduced.addEventListener("change",wake);
  document.addEventListener("visibilitychange",wake);
  return (a,b)=>{tx=a;ty=b;};
}
