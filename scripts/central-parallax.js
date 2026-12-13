// Sight lines traced on a 960-unit-wide view of each photograph. The skyline
// is separate from the ridge: the exposed hillside moves behind the roofs.
export const harbourViews = {
  day: {
    file: "Hong_Kong_Island_from_Kowloon_-_DSC00674.JPG", author: "Daderot",
    height:640, shore:498, tower:571, crown:172,
    ridge:[0,303,12,292,35,302,77,311,120,313,205,327,266,333,288,346,340,327,391,329,434,317,500,302,529,290,552,291,597,312,632,333,658,355,705,399,960,435],
    city:[0,323,9,323,10,346,50,346,50,357,60,357,60,390,75,390,79,298,95,287,96,245,98,245,98,284,105,283,106,245,109,245,109,287,114,296,114,356,143,356,143,397,153,397,155,304,189,304,193,308,193,363,203,363,203,389,211,372,230,377,232,385,241,379,241,363,255,341,263,357,263,375,274,361,289,361,290,341,298,341,298,334,314,334,314,348,323,358,336,350,357,353,369,347,379,347,379,393,395,397,407,396,408,373,416,365,441,367,449,373,449,388,468,387,473,365,491,362,524,362,539,367,539,379,547,379,548,220,551,192,555,180,562,173,574,171,584,175,590,190,594,217,598,377,619,377,624,369,633,373,640,352,651,343,665,347,673,360,674,321,681,313,689,311,690,281,694,281,695,311,705,314,712,321,712,350,730,338,760,343,761,372,793,371,807,357,824,370,828,397,840,397,841,395,856,394,856,415,861,390,872,388,872,418,888,418,896,410,922,410,926,428,936,427,936,399,960,398],
    boats:[
      [322,495,325,492,326,485,356,485,364,481,397,481,403,485,424,485,424,494,435,494,433,507,326,508],
      [711,493,719,491,723,482,756,481,756,474,765,475,766,481,781,480,787,471,814,471,824,484,842,490,859,484,860,489,877,488,867,519,718,519],
    ]
  },
  sunset: {
    file:"Hong_Kong,_Part_3_-_HongKong8643.jpg", author:"lumoplank",
    height:640, shore:460, tower:668, crown:109,
    ridge:[0,228,17,240,69,249,116,249,158,256,193,269,248,272,281,288,320,283,355,263,421,269,477,253,539,241,564,230,580,227,583,216,588,229,638,253,679,283,721,313,792,330,960,414],
    city:[0,334,32,334,32,318,61,318,62,366,110,367,110,344,119,344,119,238,134,226,134,181,138,181,138,217,147,217,147,181,150,181,150,225,155,243,155,290,163,289,169,281,200,283,200,248,236,248,240,256,240,310,269,316,269,334,297,342,306,329,340,327,342,275,354,275,358,330,360,399,379,399,383,395,416,394,416,365,430,365,431,349,444,344,454,350,470,344,478,346,478,327,490,320,523,324,524,345,531,343,532,325,535,325,535,342,547,343,547,319,578,316,590,320,611,315,622,322,625,381,637,381,640,264,643,157,647,130,652,117,663,109,679,111,687,117,692,145,696,252,697,358,720,358,725,311,730,301,755,301,756,272,765,259,772,255,777,223,781,256,790,263,797,272,798,305,815,303,827,295,861,296,862,327,881,331,883,322,896,312,914,326,915,358,930,359,934,345,945,345,950,370,960,377]
  },
  night: {
    file:"Hong_Kong,_Part_1_-_HongKong8660.jpg", author:"lumoplank",
    height:568, shore:381, tower:801, crown:110,
    ridge:[0,264,128,267,190,277,245,236,284,232,335,248,371,237,448,248,579,262,677,237,729,221,779,210,875,250,960,244],
    city:[0,303,22,303,22,287,49,287,53,343,65,343,66,319,83,319,83,264,96,261,113,264,113,341,120,341,120,304,139,304,139,294,154,295,156,320,168,320,173,297,188,297,188,273,211,277,216,298,234,299,234,268,258,266,266,272,269,301,304,303,304,285,329,287,331,316,343,316,346,292,369,287,379,289,381,305,409,307,411,236,421,229,421,199,424,199,424,216,429,216,429,199,432,199,432,232,435,240,435,264,462,265,463,239,488,237,493,241,493,287,504,287,508,299,529,299,529,289,572,287,578,333,595,333,595,304,615,302,631,304,633,347,654,347,655,285,678,281,694,285,694,329,710,329,712,277,745,275,756,272,769,274,770,323,778,323,779,157,783,125,789,115,796,110,809,110,818,117,823,144,825,285,835,284,837,307,855,308,857,268,863,259,886,259,889,273,893,272,894,231,902,224,908,220,913,195,918,219,930,228,930,254,960,247]
  }
};

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function harbourFrame(view,w,h,copyBottom,portrait) {
  const {tower,crown,height,shore}=view;
  // Leave room above the masthead for camera travel and below the waterline
  // for the reflections. A portrait screen extends the sky above the shot.
  const scale=portrait ? Math.max(w/912,(h-copyBottom-40)/(height-crown-18)) :
    Math.min(.82*h/(shore-crown),Math.max(w/912,h/(height-34)));
  const left=Math.max(w-936*scale,Math.min(-24*scale,w*(portrait ? .74 : .735)-tower*scale));
  const lower=h/scale-height+16;
  const top=portrait ? lower : Math.max(lower,h*.05/scale-crown,Math.min(-15,h*.13/scale-crown,h*.82/scale-shore));
  return {left,top:top*scale,width:960*scale,height:height*scale,scale};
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

// Fill occluded edges from the same depth band. Downsampling a masked
// image averages only the visible pixels (premultiplied alpha). Upsampling
// from coarse to fine extends that colour behind the skyline without copying
// sharp window edges into the sky. Keep the unoccluded photo at full detail.
function reveal(ctx,edge,source,ridge) {
  const {width,height}=source;
  const pad=ridge ? 4 : 10;
  const safe=edge.map((y,x)=>Math.min(...edge.subarray(Math.max(0,x-pad),x+pad+1))-pad);
  function surface(w,h) {
    const c=document.createElement("canvas");
    c.width=w; c.height=h;
    return c.getContext("2d");
  }
  const mask=surface(width,height);
  const pixels=mask.createImageData(width,height);
  pixels.data.set(source.data);
  for(let x=0;x<width;x++) {
    for(let y=0;y<height;y++) {
      if(y>=safe[x] || (ridge && y<ridge[x]+3)) pixels.data[(y*width+x)*4+3]=0;
    }
  }
  mask.putImageData(pixels,0,0);
  const pyramid=[];
  let last=mask.canvas;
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

function separate(image,view,density) {
  const {height,city,ridge,shore,boats=[]}=view;
  const coast=profile(city), hills=profile(ridge);
  const skyline=coast.map((y,x)=>Math.min(y,hills[x]));
  const sample=document.createElement("canvas");
  sample.width=960; sample.height=height;
  const low=sample.getContext("2d");
  low.drawImage(image,0,0,960,height);
  const pixels=low.getImageData(0,0,960,height);
  const frame=document.createElement("div");
  frame.className="harbour-frame";
  function layer(name,top,bottom,edge,left=0,right=960) {
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil((right-left)*density);
    canvas.height=Math.ceil((bottom-top)*density);
    canvas.className=name;
    Object.assign(canvas.style,{left:left/9.6+"%",top:top/height*100+"%",width:(right-left)/9.6+"%",height:(bottom-top)/height*100+"%"});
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
    ctx.restore();
    return ctx;
  }
  const sky=layer("harbour-sky",0,Math.max(...skyline)+24);
  reveal(sky,skyline,pixels);
  const mountain=layer("harbour-ridge",Math.min(...hills)-1,shore,ridge);
  mountain.save();
  trace(mountain,ridge);
  mountain.lineTo(960,height);mountain.lineTo(0,height);mountain.clip();
  reveal(mountain,coast,pixels,hills);
  mountain.restore();
  const buildings=layer("harbour-city",Math.min(...coast)-1,shore+1,city);
  const sea=layer("harbour-water",shore,height);
  const ferries=boats.map(points=>{
    const xs=points.filter((_,i)=>i%2===0),ys=points.filter((_,i)=>i%2);
    const top=Math.min(...ys),bottom=Math.max(...ys);
    const boat=layer("harbour-boat",top,bottom,null,Math.min(...xs),Math.max(...xs));
    boat.globalCompositeOperation="destination-in";
    trace(boat,points);boat.fill();
    for(const ctx of [buildings,sea]) {
      ctx.save();
      trace(ctx,points);ctx.clip();
      // Continue the pier and the water separately behind the boat.
      ctx.translate(0,2*(ctx===sea ? bottom : top));ctx.scale(1,-1);
      ctx.drawImage(image,0,0,960,height);
      ctx.restore();
    }
    return boat.canvas;
  });
  if(!boats.length) {
    // Attach the occasional warm glint to real bright windows on the skyline.
    const lamps=document.createElement("div");
    lamps.className="harbour-lamps";
    for(let x=26;x<952;x+=19) {
      const start=coast[x]+9;
      for(let y=start+(x*13)%52;y<shore-9;y++) {
        const n=(960*y+x)*4;
        if(pixels.data[n]<204 || pixels.data[n+1]<144) continue;
        const light=document.createElement("i");
        light.style.cssText="left:"+x/9.6+"%;top:"+y/height*100+"%;animation-delay:-"+x%37*.19+"s";
        lamps.append(light);
        break;
      }
    }
    frame.append(lamps);
  }
  const lamps=frame.querySelector(".harbour-lamps");
  return {
    frame,
    move(x,y,t,scale) {
      const shift=(z,bob=0)=>"translate3d("+(-x*z*scale)+"px,"+((-y*.42*z+bob)*scale)+"px,0)";
      sky.canvas.style.transform=shift(-14);
      mountain.canvas.style.transform=shift(-5);
      buildings.canvas.style.transform=shift(4);
      if(lamps) lamps.style.transform=shift(4);
      sea.canvas.style.transform=shift(4)+" skewX("+(-x*.076)+"rad) scaleY("+(1-y*.04+.003*Math.sin(t*.84))+")";
      ferries.forEach((boat,i)=>boat.style.transform=shift(10+2*i,.58*Math.sin(t*1.35+i*3)));
    }
  };
}

export function mountCentral(stage,install) {
  const copy=stage.parentElement.querySelector(".copy");
  const credit=stage.parentElement.querySelector(".harbour-credit");
  const link=credit.querySelector(".photo-source");
  const portrait=matchMedia("(max-aspect-ratio: 23/20)");
  let current,request=0,scale=1,near=false,resizeTimer;
  function layout() {
    if(!current) return;
    const box=stage.getBoundingClientRect();
    const view=harbourViews[current.mode];
    const rect=harbourFrame(view,box.width,box.height,copy.getBoundingClientRect().bottom-box.top,portrait.matches);
    scale=rect.scale;
    const {left,top,width,height}=rect;
    current.frame.classList.toggle("ultrawide",left>-18*scale);
    Object.assign(current.frame.style,{left:left+"px",top:top+"px",width:width+"px",height:height+"px"});
  }
  const observer=new ResizeObserver(layout);
  observer.observe(stage);
  observer.observe(copy);
  portrait.addEventListener("change",layout);
  async function load() {
    const mode=document.documentElement.dataset.time || "day";
    const ticket=++request;
    const view=harbourViews[mode];
    const box=stage.getBoundingClientRect();
    const width=harbourFrame(view,box.width,box.height,copy.getBoundingClientRect().bottom-box.top,portrait.matches).width;
    const large=width*devicePixelRatio>1920;
    if(current?.mode===mode && current.large===large) return;
    const url=new URL("../assets/images/home/central-"+mode,import.meta.url).href;
    const image=new Image();
    image.src=url+(large ? "" : "-1920")+".webp";
    try {
      await image.decode();
    } catch {
      if(ticket!==request) return;
      image.src=url+(large ? "-1920" : "")+".webp";
      await image.decode();
    }
    if(ticket!==request) return;
    let layers;
    try {
      const density=clamp(width*devicePixelRatio*1.18/960,1,Math.min(image.naturalWidth/960,portrait.matches ? 2.5 : 4.5));
      layers=separate(image,view,density);
    } catch(error) {
      // A file:// preview can deny canvas readback. Keep the selected view.
      console.warn("Static harbour",error);
      image.className="harbour-frame";
      layers={frame:image,move(){}};
    }
    current={...layers,mode,large};
    layout();
    stage.replaceChildren(current.frame);
    stage.dataset.view=mode;
    link.href="https://commons.wikimedia.org/wiki/File:"+view.file;
    link.textContent=view.author+" / Wikimedia Commons";
    credit.hidden=false;
    install({move:(x,y,t)=>current.move(x,y,t,scale)});
  }
  function update() {
    if(near) load().catch(error=>console.warn("Could not load Central",error));
  }
  window.addEventListener("admitsync:time",update);
  window.addEventListener("resize",()=>{
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(update,160);
  });
  new IntersectionObserver(entries=>{
    near=entries.at(-1).isIntersecting;
    if(near) update();
    else request++;
  },{rootMargin:"550px 0px"}).observe(stage);
}
