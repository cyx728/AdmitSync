// The two illustrations are registered in their original pixel coordinates.
// Paint only each layer's occupied rectangle, once. Motion uses the compositor.
function planes(stage,image) {
  const w=image.naturalWidth,h=image.naturalHeight;
  const scale=Math.min(2,Math.max(1,stage.clientWidth*devicePixelRatio/w));
  const layers=[];
  function paint(name,depth,x,y,width,height,draw) {
    const canvas=document.createElement("canvas");
    canvas.className=name;
    canvas.width=Math.ceil(width*scale);
    canvas.height=Math.ceil(height*scale);
    Object.assign(canvas.style,{left:x/w*100+"%",top:y/h*100+"%",width:width/w*100+"%",height:height/h*100+"%"});
    const ctx=canvas.getContext("2d");
    ctx.scale(canvas.width/width,canvas.height/height);
    ctx.translate(-x,-y);
    ctx.imageSmoothingQuality="high";
    draw(ctx);
    layers.push({canvas,depth});
  }
  function cut(ctx,outline) {
    ctx.save();
    ctx.clip(new Path2D(outline));
    ctx.drawImage(image,0,0);
    ctx.restore();
  }
  if(stage.parentElement.id==="us") rotunda(paint,cut,image);
  else harbour(paint,cut,image);
  stage.replaceChildren(...layers.map(l=>l.canvas));
  return layers;
}

function rotunda(paint,cut,image) {
  // The sky is independent of the photograph so there is only one aircraft.
  paint("stars",-14,0,0,1254,520,c=>{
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
  paint("dome",-7,194,98,868,322,c=>{
    // Extend the base under the cornice, including at maximum tilt.
    c.translate(0,-5);
    c.scale(1,1.045);
    cut(c,"M202 394 Q201 331 297 272 C460 56 786 55 954 272 Q1042 318 1050 394Z");
  });
  const bays=[[152,103],[287,250],[422,398],[557,548],[694,706],[831,858],[968,1011],[1102,1158]];
  paint("hall",1,0,424,1254,712,c=>{
    cut(c,"M0 506H51V495H70V485H79L84 448L79 434H1175L1170 448L1175 485H1187V495H1206V506H1254V1136H0Z");
    // Extend a narrow band of wall behind each edge. Shear the sampling
    // along the shaft's taper to keep the horizontal window bars level.
    for(const [top,foot] of bays) {
      for(const side of [-1,1]) {
        const extend=(y,h,a,b=a)=>{
          const dx=side*27;
          c.save();
          c.clip(new Path2D(`M${a} ${y}h${-dx}L${b-dx} ${y+h}h${dx}Z`));
          const slope=(b-a)/h;
          c.transform(-5,0,6*slope,1,6*(a-slope*y),0);
          c.drawImage(image,0,0);
          c.restore();
        };
        extend(550,40,top+side*46);
        extend(589,441,top+side*31,foot+side*42);
        extend(1029,32,foot+side*52);
        extend(1060,34,foot+side*61);
      }
    }
  });
  paint("reflections",1,325,700,604,205,c=>{
    // A soft reflection in the recessed glass stops at each muntin.
    for(const [x,y,cols,rows] of [[353,708,2,3],[477,808,2,3],[594,708,3,3],[594,808,3,3],[740,708,2,3],[862,808,2,3]]) {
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
  paint("portico",9,0,378,1254,732,c=>{
    let outline="M97 430H115V416H140L138 382H1116L1114 416H1140V423L1159 426L1119 484V516H1132V549H123V516H134V484Z";
    for(const [a,b] of bays) {
      outline+="M"+(a-27)+" 547h54v5q22 4 12 29q-3 7 -13 5"+
        "L"+(b+38)+" 1030q10 6 10 29h10v44h-116v-44h10q0 -20 10 -29"+
        "L"+(a-26)+" 586q-20 2 -15 -18q2 -12 14 -16Z";
    }
    cut(c,outline);
  });
  paint("stair",13,0,1090,1254,164,c=>cut(c,"M0 1093H1254V1254H0Z"));
}

function harbour(paint,cut,image) {
  // Further ridges fade into the light behind the towers.
  paint("hills",-16,0,566,1672,310,c=>{
    for(let i=0;i<3;i++) {
      c.fillStyle=["#c7aae252","#b69bdb61","#a285ce52"][i];
      c.beginPath();
      c.moveTo(0,875);
      for(let x=0;x<=1672;x+=4) {
        const a=x+i*106;
        const crest=23*Math.cos(a*.012)+9*Math.sin(a*.033)+3*Math.sin(a*.079)+1.6*Math.sin(a*.32);
        c.lineTo(x,659+i*28+crest-44*Math.exp(-(((x-936)/320)**2)));
      }
      c.lineTo(1672,875);
      c.fill();
    }
  });
  paint("city",-4,0,454,1672,423,c=>{
    // Continue the western waterfront behind the sails, joining both
    // mountain silhouettes behind the tall IFC tower.
    c.save();
    c.translate(1672,0);
    c.scale(-1.32,1);
    cut(c,"M0 745L124 717L224 697L331 655L382 669V870H0Z");
    c.restore();
    cut(c,`M0 745L124 717L224 697L331 655L385 669V643L409 621V573H413V606H427V569H431V624
      L446 645V683L479 684V650H524L535 655V703L618 680L684 649L711 642L747 625L793 621
      L866 656L968 683L1047 683L1104 670V563L1108 515Q1111 465 1137 469Q1165 464 1170 517
      L1175 691V870H0Z`);
    c.drawImage(image,1295,666,47,98,1295,754,47,111);
    cut(c,"M1295 658L1315 636L1318 612L1321 636L1342 659V765H1295Z");
  });
  // Folded paper wave fronts overlap. Sample only water, never the hull.
  for(let i=0;i<4;i++) {
    const y=864+i*19;
    paint("swell swell-"+i,3+i*5,-85,y-14,1842,115,c=>{
      const ridge=new Path2D();
      ridge.moveTo(-86,y+104);
      for(let x=-86;x<=1760;x+=2) {
        const u=x*.022+i*2.7;
        ridge.lineTo(x,y+(i?Math.sin(u)*7+Math.sin(u*.57)*4:0));
      }
      ridge.lineTo(1760,y+104);
      ridge.closePath();
      c.clip(ridge);
      c.drawImage(image,i*59,869+i*6,1000,50,-86,y-14,1846,116);
      const wash=c.createLinearGradient(0,y-10,0,y+28);
      wash.addColorStop(0,"#fff1f377");
      wash.addColorStop(1,"#6b479644");
      c.fillStyle=wash;
      c.fillRect(-86,y-14,1846,116);
      c.strokeStyle="#fff2f8cc";
      c.lineWidth=1.35;
      c.stroke(ridge);
    });
  }
  paint("junk",27,1200,682,403,260,c=>{
    const shadow=c.createRadialGradient(1400,917,4,1400,917,180);
    shadow.addColorStop(0,"#3e214bcc");
    shadow.addColorStop(1,"#63358200");
    c.save();
    c.translate(0,917);
    c.scale(1,.085);
    c.translate(0,-917);
    c.fillStyle=shadow;
    c.fillRect(1210,735,380,364);
    c.restore();
    cut(c,`M1234 872L1260 877V864L1235 860L1244 825L1253 818L1259 796V765H1264V792
      L1299 773Q1301 785 1319 810L1326 870L1264 865V878L1335 890L1345 879H1360V865L1345 858
      L1365 849V845L1332 842L1352 761L1365 750V693H1371V746L1434 708Q1441 728 1463 746
      L1477 779L1487 813L1491 849L1372 846V849L1472 851L1501 864L1494 866V884L1519 876
      V856L1506 855L1515 831L1519 813V779H1523V809L1547 792L1561 811L1575 858L1523 856
      V875L1555 869L1519 916L1419 919L1264 918Z`);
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
    last=now;
    const quiet=reduced.matches;
    const follow=1-Math.exp(-dt*5.6);
    x=quiet ? 0 : x+(tx-x)*follow;
    y=quiet ? 0 : y+(ty-y)*follow;
    if(!quiet) time+=dt;
    const t=quiet ? 0 : time;
    for(const stage of visible) {
      const scene=scenes.get(stage);
      if(!scene) continue;
      const {layers,scale}=scene;
      const wind=x+.16*Math.sin(t*.37);
      const lift=y+.14*Math.sin(t*.51);
      for(const {canvas,depth} of layers) {
        let dx=-wind*depth,dy=-lift*depth*.46,roll=0;
        if(canvas.classList.contains("swell")) {
          dx+=26*Math.sin(t*.37+depth);
          dy+=1.8*Math.sin(t*.77+depth);
        } else if(canvas.className==="junk") {
          dx+=9*Math.sin(t*.28);
          dy=dy*.64+3.2*Math.sin(t*1.07);
          roll=.86*Math.sin(t*.91);
        }
        canvas.style.transform="translate3d("+dx*scale+"px,"+dy*scale+"px,0) rotate("+roll+"deg)";
      }
    }
    if(!quiet) frame=requestAnimationFrame(draw);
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
      image.loading="eager";
      image.decode().then(()=>{
        scenes.set(stage,{layers:planes(stage,image),width:image.naturalWidth,scale:stage.clientWidth/image.naturalWidth});
        resize.observe(stage);
        wake();
      }).catch(error=>console.warn("Using static artwork",error));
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
