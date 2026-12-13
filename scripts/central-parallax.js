import { harbourWater } from "./harbour-water.js?v=94b77feea911";

// Sight lines traced on a 960-unit-wide view of each photograph. The skyline
// is separate from the ridge: the exposed hillside moves behind the roofs.
export const harbourViews = {
  day: {
    file: "Hong_Kong_Island_from_Kowloon_-_DSC00674.JPG", author: "Daderot",
    height:640, shore:498, tower:571, crown:172,
    towers:[[75,114,353,2.4],[153,193,360,1.4],[547,598,375,5.3],[673,712,348,2.7],[712,761,370,1.4]],
    quay:[0,475,26,475,34,471,62,471,65,480,103,481,126,477,170,477,179,486,228,484,251,480,282,481,282,490,325,484,402,484,406,473,454,472,476,475,477,484,522,478,572,478,586,481,642,477,672,485,703,484,713,461,790,461,798,482,889,480,896,467,932,466,948,479,960,479],
    ridge:[0,303,12,292,35,302,77,311,120,313,205,327,266,333,288,346,340,327,391,329,434,317,500,302,529,290,552,291,597,312,632,333,658,355,705,399,960,435],
    city:[0,323,9,323,10,346,50,346,50,357,60,357,60,390,75,390,79,298,95,287,96,245,98,245,98,284,105,283,106,245,109,245,109,287,114,296,114,356,143,356,143,397,153,397,155,304,189,304,193,308,193,363,203,363,203,389,211,372,230,377,232,385,241,379,241,363,255,341,263,357,263,375,274,361,289,361,290,341,298,341,298,334,314,334,314,348,323,358,336,350,357,353,369,347,379,347,379,393,395,397,407,396,408,373,416,365,441,367,449,373,449,388,468,387,473,365,491,362,524,362,539,367,539,379,547,379,548,220,551,192,555,180,562,173,574,171,584,175,590,190,594,217,598,377,619,377,624,369,633,373,640,352,651,343,665,347,673,360,674,321,681,313,689,311,690,281,694,281,695,311,705,314,712,321,712,350,730,338,760,343,761,372,793,371,807,357,824,370,828,397,840,397,841,395,856,394,856,415,861,390,872,388,872,418,888,418,896,410,922,410,926,428,936,427,936,399,960,398],
    boats:[
      [322,495,327,494,327,486,344,484,355,485,364,482,378,482,380,486,390,486,400,488,425,488,425,493,433,494,431,501,424,506,345,506,326,503],
      [713,501,720,499,722,485,731,484,730,472,733,472,734,484,765,484,765,464,767,464,767,484,784,484,785,473,814,471,815,476,807,477,810,485,823,484,821,429,832,438,827,441,833,451,824,450,825,483,833,482,834,489,850,490,874,490,875,496,869,499,864,517,797,518,724,516,718,513],
    ]
  },
  sunset: {
    file:"Hong_Kong,_Part_3_-_HongKong8643.jpg", author:"lumoplank",
    height:640, shore:460, tower:668, crown:109,
    towers:[[119,155,288,2.7],[200,240,281,1.4],[637,697,357,5.7],[755,798,300,2.8],[881,915,330,1.2]],
    quay:[0,444,27,442,28,423,57,423,58,441,111,441,118,431,140,431,140,441,180,437,219,440,270,445,308,439,350,440,365,439,397,439,408,445,476,445,486,434,524,434,524,418,527,410,534,402,543,397,551,396,560,397,569,402,576,411,579,420,579,438,597,438,598,433,621,432,625,441,641,439,693,440,706,436,763,439,795,434,796,421,851,423,858,440,884,443,923,445,960,442],
    ridge:[0,228,17,240,69,249,116,249,158,256,193,269,248,272,281,288,320,283,355,263,421,269,477,253,539,241,564,230,580,227,583,216,588,229,638,253,679,283,721,313,792,330,960,414],
    city:[0,334,32,334,32,318,61,318,62,366,110,367,110,344,119,344,119,238,134,226,134,181,138,181,138,217,147,217,147,181,150,181,150,225,155,243,155,290,163,289,169,281,200,283,200,248,236,248,240,256,240,310,269,316,269,334,297,342,306,329,340,327,342,275,354,275,358,330,360,399,379,399,383,395,416,394,416,365,430,365,431,349,444,344,454,350,470,344,478,346,478,327,490,320,523,324,524,345,531,343,532,325,535,325,535,342,547,343,547,319,578,316,590,320,611,315,622,322,625,381,637,381,640,264,643,157,647,130,652,117,663,109,679,111,687,117,692,145,696,252,697,358,720,358,725,311,730,301,755,301,756,272,765,259,772,255,777,223,781,256,790,263,797,272,798,305,815,303,827,295,861,296,862,327,881,331,883,322,896,312,914,326,915,358,930,359,934,345,945,345,950,370,960,377]
  },
  night: {
    file:"Hong_Kong,_Part_1_-_HongKong8660.jpg", author:"lumoplank",
    height:568, shore:381, tower:801, crown:110,
    towers:[[409,435,263,1.8],[462,493,264,1.2],[778,825,284,4.2],[893,930,252,2.4]],
    quay:[0,368,15,368,22,358,44,358,46,369,109,370,140,368,188,370,218,369,220,360,235,360,237,369,264,367,300,368,330,369,365,369,406,368,429,366,478,366,502,369,561,369,566,364,578,364,583,369,652,370,661,362,673,362,673,351,676,342,683,335,690,332,699,332,707,335,714,342,717,351,717,367,746,367,763,363,804,363,841,364,891,361,903,354,960,354],
    ridge:[0,264,128,267,190,277,245,236,284,232,335,248,371,237,448,248,579,262,677,237,729,221,779,210,875,250,960,244],
    city:[0,303,22,303,22,287,49,287,53,343,65,343,66,319,83,319,83,264,96,261,113,264,113,341,120,341,120,304,139,304,139,294,154,295,156,320,168,320,173,297,188,297,188,273,211,277,216,298,234,299,234,268,258,266,266,272,269,301,304,303,304,285,329,287,331,316,343,316,346,292,369,287,379,289,381,305,409,307,411,236,421,229,421,199,424,199,424,216,429,216,429,199,432,199,432,232,435,240,435,264,462,265,463,239,488,237,493,241,493,287,504,287,508,299,529,299,529,289,572,287,578,333,595,333,595,304,615,302,631,304,633,347,654,347,655,285,678,281,694,285,694,329,710,329,712,277,745,275,756,272,769,274,770,323,778,323,779,157,783,125,789,115,796,110,809,110,818,117,823,144,825,285,835,284,837,307,855,308,857,268,863,259,886,259,889,273,893,272,894,231,902,224,908,220,913,195,918,219,930,228,930,254,960,247]
  }
};

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// Use Two IFC as a common vertical ruler. The day photo has less water
// below its quay. Give just the water surface enough room to cover the
// sunset crop, keeping every building at the original aspect ratio.
function projection(view) {
  const ref=harbourViews.sunset;
  const zoom=(ref.shore-ref.crown)/(view.shore-view.crown);
  const extent=Math.max(view.height,view.shore+(ref.height-ref.shore)/zoom);
  return {zoom,extent};
}

export function harbourFrame(view,w,h,copyBottom,portrait) {
  const {crown,height,shore}=harbourViews.sunset;
  // Frame sunset once in screen coordinates. Register all other waterlines
  // to that same ordinate, including during a tilt or interrupted fade.
  const camera=portrait ? Math.max(w/912,(h-copyBottom-40)/(height-crown-18)) :
    Math.min(.82*h/(shore-crown),Math.max(w/912,h/(height-34)));
  const lower=h-(height-shore-16)*camera;
  const towerHeight=(shore-crown)*camera;
  const horizon=portrait ? lower : Math.max(lower,h*.05+towerHeight,
    Math.min((shore-15)*camera,h*.13+towerHeight,h*.82));
  const {zoom,extent}=projection(view);
  const scale=camera*zoom;
  const left=Math.max(w-936*scale,Math.min(-24*scale,w*(portrait ? .74 : .735)-view.tower*scale));
  const top=horizon-view.shore*scale;
  return {left,top,width:960*scale,height:extent*scale,scale,camera};
}

// Return the upper boundary of a filled silhouette, including vertical walls.
function profile(points) {
  const edge=new Int16Array(960);
  for(let i=2;i<points.length;i+=2) {
    const x=points[i-2], y=points[i-1], end=points[i];
    for(let j=x;j<end;j++) edge[j]=Math.floor(y+(points[i+1]-y)*(j-x)/(end-x));
  }
  return edge;
}

function surface(w,h) {
  const c=document.createElement("canvas");
  c.width=w; c.height=h;
  return c.getContext("2d");
}

// Fill occluded edges from the same depth band. Downsampling a masked
// image averages only the visible pixels (premultiplied alpha). Upsampling
// from coarse to fine extends that colour behind the skyline without copying
// sharp window edges into the sky. Keep the unoccluded photo at full detail.
function repair(source) {
  const {width,height}=source;
  const pyramid=[];
  let last=source;
  while(last.width>8) {
    const level=surface(Math.ceil(last.width/2),Math.ceil(last.height/2));
    level.drawImage(last,0,0,level.canvas.width,level.canvas.height);
    last=level.canvas;
    pyramid.push(last);
  }
  const coat=surface(width,height);
  for(const level of pyramid.reverse()) coat.drawImage(level,0,0,width,height);
  // Alpha here is the amount of known colour, not actual transparency.
  // Opaque repairs prevent the original tower from bleeding through.
  const opaque=coat.getImageData(0,0,width,height);
  for(let i=3;i<opaque.data.length;i+=4) opaque.data[i]=255;
  coat.putImageData(opaque,0,0);
  return coat;
}

function reveal(ctx,edge,source,ridge) {
  const {width,height}=source;
  const pad=ridge ? 4 : 10;
  const safe=edge.map((y,x)=>Math.min(...edge.subarray(Math.max(0,x-pad),x+pad+1))-pad);
  const mask=surface(width,height);
  const pixels=mask.createImageData(width,height);
  pixels.data.set(source.data);
  for(let x=0;x<width;x++) {
    for(let y=0;y<height;y++) {
      if(y>=safe[x] || (ridge && y<ridge[x]+3)) pixels.data[(y*width+x)*4+3]=0;
    }
  }
  mask.putImageData(pixels,0,0);
  const coat=repair(mask.canvas);
  // Feather the thin transition to the original, preserving beams and clouds.
  coat.globalCompositeOperation="destination-in";
  coat.fillStyle="white";
  coat.filter="blur(2px)";
  coat.beginPath();
  for(let x=0;x<width;x++) coat.lineTo(x,safe[x]+pad*.48);
  coat.lineTo(width,height);coat.lineTo(0,height);coat.fill();
  ctx.drawImage(coat.canvas,0,0);
}

function trace(ctx,points) {
  ctx.beginPath();
  for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
}

// Replace a narrow margin too. Otherwise the old hull's antialiased edge
// reappears as a second bow when the ferry moves across the pier.
function coverHull(ctx,points,patch,fill) {
  ctx.save();
  trace(ctx,points);
  ctx.closePath();
  ctx.strokeStyle=ctx.createPattern(patch,"no-repeat");
  ctx.lineJoin="round";
  ctx.lineWidth=3;
  ctx.stroke();
  ctx.clip();
  fill();
  ctx.restore();
}

// Each [left, right, foot, travel] reuses the same roof trace as the city.
// Pivot the exposed portion about its first contact with adjacent roofs.
// This keeps the seam at street level still, even at full camera travel.
function separate(image,view,density,water) {
  const {height,city,ridge,quay,shore,boats=[]}=view;
  const {extent}=projection(view);
  const coast=profile(city), hills=profile(ridge);
  const skyline=coast.map((y,x)=>Math.min(y,hills[x]));
  const low=surface(960,height);
  low.drawImage(image,0,0,960,height);
  const pixels=low.getImageData(0,0,960,height);
  // A single repair for both the foreground pier and the streets behind
  // the masts. Leave out the hulls and their antialiased outlines.
  low.globalCompositeOperation="destination-out";
  low.lineWidth=5;
  low.lineJoin="round";
  for(const points of boats) {
    trace(low,points);low.closePath();low.fill();low.stroke();
  }
  const clean=boats.length && repair(low.canvas);
  const frame=document.createElement("div");
  frame.className="harbour-frame";
  function layer(name,top,bottom,edge,left=0,right=960) {
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil((right-left)*density);
    canvas.height=Math.ceil((bottom-top)*density);
    canvas.className=name;
    Object.assign(canvas.style,{left:left/9.6+"%",top:top/extent*100+"%",width:(right-left)/9.6+"%",height:(bottom-top)/extent*100+"%"});
    frame.append(canvas);
    const ctx=canvas.getContext("2d");
    ctx.scale(canvas.width/(right-left),canvas.height/(bottom-top));
    ctx.translate(-left,-top);
    ctx.save();
    if(edge) {
      trace(ctx,edge);
      ctx.lineTo(960,height);ctx.lineTo(0,height);
      ctx.clip();
    }
    ctx.drawImage(image,0,0,960,height);
    if(edge && bottom>=shore) {
      for(const points of boats) {
        coverHull(ctx,points,clean.canvas,()=>ctx.drawImage(clean.canvas,0,0));
      }
    }
    ctx.restore();
    return ctx;
  }
  const sky=layer("harbour-sky",0,Math.max(...skyline)+24);
  reveal(sky,skyline,pixels);
  const mountain=layer("harbour-ridge",Math.min(...hills)-4,shore);
  mountain.save();
  reveal(mountain,coast,pixels,hills);
  mountain.globalCompositeOperation="destination-in";
  mountain.filter="blur("+1.4*density+"px)";
  trace(mountain,ridge);
  mountain.lineTo(960,height);mountain.lineTo(0,height);mountain.fill();
  mountain.restore();

  const district=document.createElement("div");
  district.className="harbour-district";
  district.style.transformOrigin="50% "+shore/extent*100+"%";
  frame.append(district);
  const buildings=layer("harbour-city",Math.min(...coast)-1,shore+1,city);
  district.append(buildings.canvas);
  const towers=view.towers.map(([left,right,foot,travel])=>{
    const top=Math.min(...coast.subarray(left,right))-2;
    const tower=layer("harbour-tower",top,foot+1,city,left,right);
    district.append(tower.canvas);
    // Clear to the hinge, keeping one unit of overlap for subpixel sampling.
    buildings.clearRect(left,top,right-left,foot-top);
    return {canvas:tower.canvas,angle:travel/(foot-top)};
  });

  // Extend the street colours just behind the traced piers and wheel.
  // Limit the repair to the occluded side to preserve the lit facades.
  const front=profile(quay);
  buildings.save();
  trace(buildings,quay);
  buildings.lineTo(960,height);buildings.lineTo(0,height);buildings.clip();
  reveal(buildings,front,pixels,coast);
  buildings.restore();
  const pier=layer("harbour-quay",Math.min(...front)-1,shore+2,quay);
  const sea=layer("harbour-water",shore,height);
  const waterline=document.createElement("div");
  waterline.className="harbour-surface";
  waterline.style.top=sea.canvas.style.top;
  frame.append(waterline);
  sea.canvas.removeAttribute("style");
  waterline.append(sea.canvas);
  const ferries=boats.map(points=>{
    const xs=points.filter((_,i)=>i%2===0),ys=points.filter((_,i)=>i%2);
    const top=Math.min(...ys),bottom=Math.max(...ys);
    const left=Math.min(...xs),right=Math.max(...xs);
    const boat=layer("harbour-boat",top,bottom,null,left,right);
    boat.globalCompositeOperation="destination-in";
    trace(boat,points);boat.fill();
    // Sample only water below the hull for the moving reflection.
    const sx=image.naturalWidth/960,sy=image.naturalHeight/height;
    coverHull(sea,points,clean.canvas,()=>{
      sea.drawImage(image,left*sx,(bottom+1)*sy,(right-left)*sx,(bottom-shore)*sy,
        left,shore,right-left,bottom-shore);
    });
    return boat.canvas;
  });
  const ripple=water(sea.canvas);
  if(!boats.length) {
    // Attach the occasional warm glint to real bright windows on the skyline.
    const lamps=document.createElement("div");
    lamps.className="harbour-lamps";
    for(let x=26;x<952;x+=19) {
      const tower=view.towers.find(([l,r])=>l<=x && x<=r);
      const start=Math.max(coast[x],tower?.[2] || 0)+9;
      for(let y=start+(x*13)%52;y<front[x]-3;y++) {
        const n=(960*y+x)*4;
        if(pixels.data[n]<204 || pixels.data[n+1]<144) continue;
        const light=document.createElement("i");
        light.style.cssText="left:"+x/9.6+"%;top:"+y/extent*100+"%;animation-delay:-"+x%37*.19+"s";
        lamps.append(light);
        break;
      }
    }
    district.append(lamps);
  }
  return motion(frame,sky.canvas,mountain.canvas,district,towers,pier.canvas,waterline,ripple,ferries);
}

// Keep the animation independent of the large original and repair buffers.
function motion(frame,sky,mountain,district,towers,pier,waterline,ripple,ferries) {
  return {
    frame,
    move(x,y,t,scale) {
      const shift=(z,bob=0)=>"translate3d("+(-x*z*scale)+"px,"+((-y*.42*z+bob)*scale)+"px,0)";
      sky.style.transform=shift(-15);
      mountain.style.transform=shift(-5);
      // Windows travel with their facades. The pier and the first row of
      // water share an anchor, then the current fans out towards the viewer.
      district.style.transform=shift(4.5)+" skewX("+(-x*.011)+"rad) scaleY("+(1-y*.005)+")";
      pier.style.transform=shift(8);
      for(const {canvas,angle} of towers) {
        canvas.style.transform="skewX("+x*angle+"rad) scaleY("+(1+y*angle*.4)+")";
      }
      waterline.style.transform=shift(8)+" skewX("+(-x*.063)+"rad) scaleY("+(1-y*.034)+")";
      ripple(t);
      ferries.forEach((boat,i)=>{
        const bob=t ? .55*Math.sin(t*1.47+i*2.9) : 0;
        boat.style.transform=shift(12+i*3,bob)+" rotate("+bob*.008+"rad)";
      });
    }
  };
}

// Composite in a fixed back-to-front order. An opaque bottom scene keeps
// the sky extension covered. Retargeting starts at the actual mixed frame.
export function harbourBlend(from,target,progress) {
  const eased=progress*progress*(3-2*progress);
  let sum=0;
  return from.map((value,i)=>{
    const weight=value*(1-eased)+(i===target ? eased : 0);
    sum+=weight;
    return {weight,opacity:weight ? weight/sum : 0};
  });
}

export function mountCentral(stage,install,reduced) {
  const copy=stage.parentElement.querySelector(".copy");
  const credit=stage.parentElement.querySelector(".harbour-credit");
  const link=credit.querySelector(".photo-source");
  const portrait=matchMedia("(max-aspect-ratio: 23/20)");
  const water=harbourWater();
  const scenes=Object.entries(harbourViews).map(([mode,view])=>{
    const panel=document.createElement("div");
    panel.className="harbour-view";
    panel.dataset.period=mode;
    panel.hidden=true;
    stage.append(panel);
    return {mode,view,panel,weight:0};
  });
  const selected=()=>scenes.find(s=>s.mode===document.documentElement.dataset.time) || scenes[0];
  let near=false,active,animation=0;
  let pose=[0,0,0];

  function rectangle(scene) {
    const box=stage.getBoundingClientRect();
    return harbourFrame(scene.view,box.width,box.height,copy.getBoundingClientRect().bottom-box.top,portrait.matches);
  }
  function layout() {
    for(const scene of scenes) {
      if(!scene.frame) continue;
      const {left,top,width,height,scale,camera}=rectangle(scene);
      scene.camera=camera;
      scene.frame.classList.toggle("ultrawide",left>-18*scale);
      Object.assign(scene.frame.style,{left:left+"px",top:top+"px",width:width+"px",height:height+"px"});
    }
  }
  const observer=new ResizeObserver(layout);
  observer.observe(stage);
  observer.observe(copy);
  portrait.addEventListener("change",layout);
  install({move(x,y,t) {
    pose=[x,y,t];
    for(const scene of scenes) {
      if(!scene.panel.hidden) scene.move(x,y,t,scene.camera);
    }
  }});

  function show(target) {
    cancelAnimationFrame(animation);
    const from=scenes.map(s=>s.weight);
    const start=performance.now();
    function fade(now) {
      const animate=active && !document.hidden && !reduced.matches && stage.classList.contains("playing");
      const progress=animate ? clamp((now-start)/950,0,1) : 1;
      const blend=harbourBlend(from,scenes.indexOf(target),progress);
      let dominant=target;
      for(const [i,scene] of scenes.entries()) {
        const {weight,opacity}=blend[i];
        scene.weight=weight;
        if(weight && scene.panel.hidden) scene.move(...pose,scene.camera);
        scene.panel.hidden=!weight;
        scene.panel.style.opacity=opacity;
      }
      for(const scene of scenes) if(scene.weight>dominant.weight) dominant=scene;
      if(stage.dataset.view!==dominant.mode) {
        stage.dataset.view=dominant.mode;
        link.href="https://commons.wikimedia.org/wiki/File:"+dominant.view.file;
        link.textContent=dominant.view.author+" / Wikimedia Commons";
        credit.hidden=false;
      }
      animation=progress<1 ? requestAnimationFrame(fade) : 0;
    }
    fade(start);
    active=target;
  }

  async function prepare(scene) {
    const {view,mode,panel}=scene;
    const width=rectangle(scene).width*devicePixelRatio;
    const large=width>1920;
    const url=new URL("../assets/images/home/central-"+mode,import.meta.url).href;
    const image=new Image();
    image.fetchPriority=scene===selected() ? "high" : "low";
    image.src=url+(large ? "" : "-1920")+".webp";
    try {
      await image.decode();
    } catch {
      image.src=url+(large ? "-1920" : "")+".webp";
      await image.decode();
    }
    // Decode ahead, but keep offscreen canvas work out of a chapter transition.
    if (document.documentElement.hasAttribute("data-chapter-turn") && !stage.classList.contains("playing")) {
      await new Promise(resolve => window.addEventListener("admitsync:chapter-settled", () => {
        requestAnimationFrame(() => setTimeout(resolve, 0));
      }, { once: true }));
    }
    // Yield for input and first paint before preparing the other two shots.
    if(scene!==selected()) await new Promise(resolve=>{
      if(window.requestIdleCallback) window.requestIdleCallback(resolve,{timeout:600});
      else setTimeout(resolve,50);
    });
    try {
      const density=clamp(width*1.12/960,1,Math.min(image.naturalWidth/960,portrait.matches ? 2.5 : 3.5));
      Object.assign(scene,separate(image,view,density,water));
    } catch(error) {
      // A file:// preview can deny canvas readback. Keep the selected view.
      console.warn("Static harbour",error);
      image.className="harbour-frame";
      Object.assign(scene,{frame:image,move(){}});
    }
    panel.append(scene.frame);
    layout();
    if(selected()===scene || (!active && selected().failed)) show(scene);
  }
  function load(scene) {
    if(scene.frame || scene.loading) return;
    scene.loading=true;
    prepare(scene).catch(error=>{
      console.warn("Could not load Central",error);
      scene.failed=true;
      const fallback=scenes.find(s=>s.frame);
      if(!active && fallback) show(fallback);
    }).finally(()=>{scene.loading=false;});
  }
  function update() {
    const target=selected();
    if(target.frame) {
      if(target!==active) show(target);
    } else if(near) load(target);
  }
  window.addEventListener("admitsync:time",update);
  new IntersectionObserver(entries=>{
    near=entries.at(-1).isIntersecting;
    if(!near) return;
    update();
    for(const scene of scenes) load(scene);
  },{rootMargin:"550px 0px"}).observe(stage);
}
