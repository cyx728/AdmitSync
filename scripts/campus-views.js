import { photoCutter, attach, loadPhoto, asImage } from "./photo-layers.js?v=4811a262872c";
import { mountViews } from "./time-views.js?v=efdd61c901af";
import { surface, profile, refineContour, loadFills, fillTexture, reveal } from "./photo-edges.js?v=a648ed6cde12";

// The six photographs have different lenses and standpoints. Each trace
// uses the actual plate, normalized to 960 units wide, with no sky swaps.
export const courts={
  us:{
    day:{
      asset:"mit-day",file:"Massachusetts Institute of Technology (MIT) (54960815718).jpg",author:"Ajay Suresh",license:"by/4.0",
      height:540,axis:460,crown:133,foot:438,paving:450,
      edge:[0,0,229,0,241,41,225,85,226,146,211,187,205,212,215,235,226,249,231,246,231,227,310,227,310,223,335,223,333,212,340,204,348,201,348,188,354,179,373,168,395,158,414,151,427,143,443,136,455,133,471,134,488,138,501,144,513,152,525,156,548,165,567,177,574,190,574,201,586,210,587,223,611,223,611,227,654,227,664,145,690,87,728,48,704,0,960,0],
      pivot:[321,601,223,3.4],bays:[369.5,390.5,408,431.5,447,473.5,488.5,512.5,529.5,552],row:[312,399]
    },
    sunset:{
      asset:"mit-sunset",file:"Great dome of MIT, Feb 2021 (2) (cropped).jpg",author:"Peacearth",license:"by-sa/4.0",
      height:550,axis:479,crown:167,foot:366,paving:379,
      edge:[0,0,257,0,281,42,320,105,355,147,364,186,353,217,345,238,387,238,388,236,396,236,395,219,406,211,406,202,421,190,448,175,467,167,489,167,508,174,536,190,550,201,550,211,563,219,560,236,570,236,570,238,599,238,586,199,619,151,672,105,698,77,808,0,960,0],
      pivot:[382,574,236,2.6],bays:[423.5,437,447,462,470.5,487,496,511.5,520.5,534.5],row:[292.5,346]
    },
    night:{
      asset:"mit-night",file:"MIT, MA, USA - panoramio.jpg",author:"René Schwietzke",license:"by-sa/3.0",
      height:540,axis:486,crown:180,foot:385,paving:393,
      edge:[0,0,194,0,246,56,302,90,344,143,366,168,376,211,377,249,402,250,401,233,412,223,412,215,431,203,449,194,470,182,483,180,498,181,516,189,536,201,556,212,558,223,571,232,569,249,591,250,600,207,651,151,694,89,781,48,870,17,954,0,960,0],
      pivot:[393,583,250,2.6],bays:[431.5,445,455,470.5,478.5,495,504,519.5,529,544.5],row:[306,372]
    }
  },
  uk:{
    day:{
      asset:"kings-day",file:"Cambridge 14000 12.jpg",author:"FrDr",license:"by-sa/4.0",
      height:640,axis:304,crown:193,foot:555,paving:599,
      edge:[0,398,19,398,22,375,43,376,45,400,58,400,59,371,64,369,65,358,82,359,82,395,87,395,88,375,101,377,101,397,104,397,105,369,121,369,118,400,151,403,155,382,166,382,166,401,173,401,174,374,181,371,186,359,194,355,203,317,211,351,223,311,232,352,230,410,252,410,258,346,270,302,275,294,287,285,292,275,294,264,295,225,302,210,308,191,312,211,317,227,314,263,319,284,334,300,338,340,334,387,341,380,359,387,364,351,371,326,380,318,391,354,403,307,414,352,414,379,422,375,453,409,458,370,469,342,478,374,477,422,500,422,500,401,511,401,511,420,525,414,532,420,538,420,544,356,553,326,560,359,560,419,646,399,645,337,653,302,664,336,664,400,768,392,768,310,778,277,790,314,794,391,816,383,829,391,849,381,861,389,889,373,900,383,916,381,918,357,921,381,960,375],
      pivot:[247,346,373,4.2]
    },
    sunset:{
      asset:"kings-sunset",file:"King's College, Cambridge - geograph.org.uk - 4369767.jpg",author:"Hugh Chevallier",license:"by-sa/2.0",
      height:520,axis:202,crown:14,foot:492,paving:516,
      edge:[0,225,17,191,35,143,48,204,45,239,59,239,65,201,90,143,101,198,94,297,105,297,108,260,128,198,137,264,142,271,145,194,151,174,161,146,188,130,195,100,198,67,201,53,208,42,215,12,218,35,227,58,227,70,223,106,230,137,240,142,248,155,254,184,250,233,273,232,273,205,296,135,310,198,309,261,327,260,347,190,361,251,360,279,371,268,400,293,428,292,431,235,441,210,452,247,452,273,458,270,463,247,469,267,475,347,487,347,512,343,519,348,544,342,553,349,568,349,568,284,579,250,588,284,592,347,614,343,624,348,652,342,661,348,683,342,691,347,709,347,711,282,719,246,728,281,735,347,757,347,755,216,766,186,783,222,789,272,795,224,799,223,804,266,810,240,812,208,819,236,825,253,826,190,838,220,843,230,845,168,857,216,864,213,867,142,884,196,891,189,896,110,915,164,921,153,926,75,946,151,960,123],
      pivot:[138,263,230,4]
    },
    night:{
      asset:"kings-night",file:"Filming Carols from King's (8384392489).jpg",author:"James Petts",license:"by-sa/2.0",
      height:691,axis:255,crown:7,foot:502,paving:685,
      edge:[0,269,16,265,28,285,31,279,40,278,40,302,52,301,60,265,75,264,84,300,100,302,102,249,117,188,133,242,149,182,162,248,162,319,175,312,183,298,186,257,200,255,202,294,209,170,218,150,235,135,240,108,241,60,248,44,251,20,255,7,259,24,260,43,269,63,268,106,279,141,299,159,306,235,308,297,319,302,337,274,350,288,351,240,365,176,380,235,402,166,419,243,420,285,448,242,467,290,469,274,485,273,496,304,501,243,503,219,511,237,517,242,522,224,531,249,534,342,546,339,547,314,556,314,556,336,562,335,563,307,579,306,579,329,590,326,591,313,603,312,603,329,630,320,632,234,640,202,650,242,655,319,698,314,721,317,761,303,764,220,778,176,792,213,795,307,818,295,829,304,836,301,836,287,848,287,848,300,856,292,865,301,868,298,868,284,886,284,890,296,922,296,926,188,942,148,956,193,960,191],
      pivot:[196,316,274,4.7]
    }
  }
};

export function courtFrame(view,w,h,copyBottom,portrait) {
  const mit=!!view.bays;
  const gap=portrait ? Math.min(w*.16,62) : h*(mit ? .14 : .10);
  const topLine=portrait ? Math.min(h*.76,copyBottom+gap) : gap;
  const floor=mit ? h*(portrait ? .90 : .825) : h*.955;
  const scale=(floor-topLine)/(view.foot-view.crown);
  // The dusk plate has very little space to the left of the gatehouse.
  // Use its limit for all three shots, allowing for camera travel.
  const gateLimit=(floor-topLine)*(courts.uk.sunset.axis-18)/(courts.uk.sunset.foot-courts.uk.sunset.crown);
  const x=mit ? w*(portrait ? .5 : .678) : Math.min(w*(portrait ? .5 : .27),gateLimit);
  const left=x-view.axis*scale,top=topLine-view.crown*scale;
  return {left,top,width:960*scale,height:view.height*scale,scale,camera:scale};
}

function part(parent,cls) {
  const el=document.createElement("div");
  el.className=cls;
  if(parent) parent.append(el);
  return el;
}

// Extend the edges underneath the caption and beyond the screen in portrait.
// The centre always uses the original plate at native aspect. Only the
// defocused perimeter is sampled outside it, never the landmark itself.
function perimeter(low,view) {
  const {height}=view;
  const pad=960;
  const ctx=surface((960+pad*2)/4,Math.ceil((height+2*pad)/4));
  const w=ctx.canvas.width,h=ctx.canvas.height;
  const x=pad/4,y=pad/4,ph=height/4;
  ctx.drawImage(low,0,0,960,height,x,y,240,ph);
  ctx.drawImage(low,0,0,3,height,0,y,x+1,ph);
  ctx.drawImage(low,957,0,3,height,x+239,y,w-x-239,ph);
  // Sample above the highest stonework, excluding any lightning rod.
  ctx.drawImage(ctx.canvas,0,y,w,1,0,0,w,y+1);
  ctx.drawImage(ctx.canvas,0,y+ph-1,w,1,0,y+ph-1,w,h-y-ph+1);
  return {canvas:ctx.canvas,name:"court-bleed",style:{
    left:-pad/9.6+"%",width:(960+2*pad)/9.6+"%",top:-pad/height*100+"%",height:(height+2*pad)/height*100+"%"
  }};
}

// Colour limits measured separately on each daylight plate. A value below
// zero identifies open sky, including the gaps between fine branches.
function solid(asset,r,g,b) {
  switch(asset) {
    case "kings-day": return Math.max((76-b+r)/38,(176-b)/30);
    case "kings-sunset": return Math.max((164-r)/56,(80-g)/37);
    case "mit-day": return Math.max((33-b+r)/18,(176-b)/30);
    case "mit-sunset": return Math.max((70-b+r)/45,(173-b)/48);
  }
}

// Reject mixed pixels along the edge of a branch or a lit pinnacle.
// Otherwise a blurred copy of that edge travels with the sky on a tilt.
function skySampler(asset,{width,data},inner) {
  const free=new Uint8Array(width*Math.max(...inner));
  for(let x=0;x<width;x++) {
    for(let y=0;y<inner[x]-2;y++) {
      const p=y*width+x,i=4*p;
      free[p]=solid(asset,data[i],data[i+1],data[i+2])<0;
    }
  }
  return (x,y)=>{
    if(x<3 || x>=width-3 || y<3 || y>=inner[x]-3) return false;
    const p=y*width+x;
    for(let j=p-3*width;j<=p+3*width;j+=width) {
      if(!free[j-3] || !free[j-2] || !free[j-1] || !free[j] || !free[j+1] || !free[j+2] || !free[j+3]) return false;
    }
    return true;
  };
}

// Compare the uncut plate with the clean sky at native canvas resolution.
// Only key the narrow band along the surveyed perimeter. Deep window
// recesses, stone and reflections inside the building must stay opaque.
function roofMatte(ctx,cut,pixels,view,texture) {
  const {width,height}=ctx.canvas;
  const {a:sx,d:sy}=ctx.getTransform();
  const [left,right]=view.pivot;
  const night=view.asset.endsWith("-night");
  const radius=x=>view.bays && (x<left-5 || x>right+5) ? 16 : 6;
  const band=(x,r)=>cut.subarray(Math.max(0,x-r),x+r+1);
  const outer=cut.map((y,x)=>{
    // Avoid isolated slivers between the canopy and the dome. In the
    // long exposure a horizontal light streak actually joins the two.
    const fringe=view.bays && (x<left+16 || x>right-16) ? 16 : 6;
    const top=Math.min(...band(x,fringe))-fringe;
    if(view.asset==="mit-night" && x>=556 && x<=605) return Math.min(top,205);
    return top;
  });
  const inner=cut.map((y,x)=>{
    const limit=Math.max(...band(x,radius(x)))+radius(x);
    // A vertical skyline can pass through the same crown several times.
    // Keep looking for blue through to the base of each tree canopy.
    if(!night && view.bays && (x<left || x>right)) return Math.max(limit,266);
    if(view.asset==="kings-sunset") return Math.max(limit,366);
    if(view.asset==="kings-day") return Math.max(limit,430);
    return limit;
  });
  const plate=ctx.getImageData(0,0,width,height);
  // Never interpolate through the MIT canopies. Even a small twig
  // surrounded by blue contributes a dark spot to a downsampled image.
  const sample=night || view.bays ? null : skySampler(view.asset,pixels,inner);
  reveal(ctx,outer,pixels,null,{sky:true,sample,texture});
  const sky=night && ctx.getImageData(0,0,width,height).data;
  const rgba=plate.data;
  for(let u=0;u<width;u++) {
    const x=Math.floor(u/sx);
    const lo=Math.max(0,Math.floor(outer[x]*sy));
    const hi=Math.min(height,Math.ceil(inner[x]*sy));
    for(let v=0;v<lo;v++) rgba[(v*width+u)*4+3]=0;
    for(let v=lo;v<hi;v++) {
      const i=(v*width+u)*4;
      const detail=night
        ? (Math.max(Math.abs(rgba[i]-sky[i]),Math.abs(rgba[i+1]-sky[i+1]),Math.abs(rgba[i+2]-sky[i+2]))-5)/10
        : solid(view.asset,rgba[i],rgba[i+1],rgba[i+2]);
      const feather=lo===0 ? 1 : Math.min(1,(v-lo+1)/(2*sy));
      const interior=night ? Math.max(1-(hi-v)/(3*sy),(v/sy-cut[x]-1)/3) : 1-(hi-v)/(3*sy);
      rgba[i+3]=255*feather*Math.max(interior,Math.min(1,detail));
    }
  }
  const mask=surface(width,height);
  mask.putImageData(plate,0,0);
  return mask.canvas;
}

const separate=photoCutter(import.meta.url,(image,atlas,{view,mode,density})=>{
  density=Math.min(density,(image.naturalWidth || image.width)/960);
  const texture=fillTexture(atlas,view.bays ? "mit" : "kings",mode,view.height);
  const {height,paving,edge,pivot}=view;
  const low=surface(960,height);
  low.drawImage(image,0,0,960,height);
  const pixels=low.getImageData(0,0,960,height);
  const roof=refineContour(edge,pixels);
  const cut=profile(roof);
  const [left,right,hinge,travel]=pivot;
  const layers=[perimeter(low.canvas,view)];
  function paint(name,x,y,w,h,draw) {
    const ctx=surface(Math.ceil(w*density),Math.ceil(h*density));
    layers.push({canvas:ctx.canvas,name,style:{
      left:x/9.6+"%",top:y/height*100+"%",width:w/9.6+"%",height:h/height*100+"%"
    }});
    ctx.scale(ctx.canvas.width/w,ctx.canvas.height/h);
    ctx.translate(-x,-y);
    ctx.imageSmoothingQuality="high";
    draw(ctx);
    return ctx;
  }
  const photo=ctx=>ctx.drawImage(image,0,0,960,height);
  const skyHeight=Math.max(Math.max(...cut)+22,view.bays ? 280 : 0);
  const apron=paint("court-sky",0,0,960,skyHeight,photo);
  const mask=roofMatte(apron,cut,pixels,view,texture);
  const architecture=ctx=>{
    photo(ctx);
    ctx.globalCompositeOperation="destination-in";
    // Limit the matte to the sky strip, leaving the lower facade intact.
    ctx.beginPath();
    ctx.rect(0,0,960,skyHeight-2);
    ctx.save();
    ctx.clip();
    ctx.drawImage(mask,0,0,960,skyHeight);
    ctx.restore();
    ctx.globalCompositeOperation="source-over";
  };
  const walls=paint("court-front",0,0,960,paving+2,architecture);
  // Make the spire or dome pivot at the first unbroken course of masonry.
  const top=Math.max(0,view.crown-22);
  paint("court-landmark",left,top,right-left,hinge-top+1,architecture);
  // The night light trail crosses the right-hand joint. Keep two units
  // beneath the moving half, covering its travel at the height of the line.
  const overlap=view.asset==="mit-night" ? 2 : 0;
  walls.clearRect(left,top,right-left-overlap,hinge-top);
  for(let i=0;i<(view.bays?.length || 0);i+=2) {
    const l=view.bays[i],w=view.bays[i+1]-l;
    const [y,end]=view.row;
    // One unit of genuine overscan on each side. Stretching just the
    // visible glass would break the continuity of the horizontal bars.
    paint("court-window",l-1,y-1,w+2,end-y+2,photo);
    const pane=layers.at(-1);
    pane.opening={left:l/9.6+"%",top:y/height*100+"%",width:w/9.6+"%",height:(end-y)/height*100+"%"};
    pane.style={left:-100/w+"%",width:100+200/w+"%",top:-100/(end-y)+"%",height:100+200/(end-y)+"%"};
  }
  paint("court-paving",0,paving,960,height-paving,photo);
  return {layers,relief:travel/(hinge-top)};
});

function assemble({layers,relief},view) {
  const frame=part(null,"court-frame");
  attach(frame,layers[0]);
  const focus=part(frame,"court-focus");
  const sky=attach(focus,layers[1]);
  const stone=part(focus,"court-stone");
  stone.style.transformOrigin="50% "+view.paving/view.height*100+"%";
  attach(stone,layers[2]);
  const tower=attach(stone,layers[3]);
  const glass=layers.slice(4,-1).map(layer=>{
    const slot=part(stone,"court-opening");
    Object.assign(slot.style,layer.opening);
    return attach(slot,layer);
  });
  return motion(frame,sky,stone,attach(focus,layers.at(-1)),tower,relief,glass);
}

function motion(frame,sky,stone,ground,tower,relief,glass) {
  return {
    frame,
    move(x,y,t,scale) {
      const shift=(a,b)=>"translate3d("+a*scale+"px,"+b*scale+"px,0)";
      frame.style.transform=shift(-x*4,-y*2);
      sky.style.transform=shift(10*x+2.2*Math.sin(t*.21),y*4);
      stone.style.transform="skewX("+(-.009*x)+"rad) scaleY("+(1-y*.005)+")";
      tower.style.transform="skewX("+(x*relief)+"rad) scaleY("+(1+y*.006)+")";
      ground.style.transform="skewX("+(-.061*x)+"rad) scaleY("+(1-.026*y)+")";
      for(const pane of glass) pane.style.transform=shift(x*.36,y*.6);
    }
  };
}

async function build({view,mode},width,portrait,isCurrent,beforePaint) {
  const url=new URL("../assets/images/home/courts/"+view.asset+".webp",import.meta.url);
  const [atlas,image]=await Promise.all([loadFills(),loadPhoto(url,isCurrent() ? "high" : "low")]);
  await beforePaint();
  try {
    const density=Math.min(portrait ? 2 : 2.6,Math.max(1,width/960));
    return assemble(await separate(image,atlas,{view,mode,density}),view);
  } catch(error) {
    // Some file:// previews block pixel readback. Keep the actual photo.
    console.warn("Static campus",error);
    const frame=await asImage(image);
    frame.className="court-frame";
    return {frame,move(){}};
  }
}

export function mountCourt(stage,install,reduced) {
  const caption=stage.parentElement.querySelector(".harbour-credit");
  const [photo,rights]=caption.querySelectorAll("a");
  mountViews(stage,install,reduced,{
    views:courts[stage.parentElement.id],panelClass:"court-view",fit:courtFrame,build,
    onChange(view) {
      photo.href="https://commons.wikimedia.org/wiki/File:"+view.file.replaceAll(" ","_");
      photo.textContent=view.author+" / Wikimedia Commons";
      photo.title=view.file;
      rights.href="https://creativecommons.org/licenses/"+view.license+"/";
      rights.textContent="CC "+view.license.replace("/"," ").toUpperCase();
      caption.hidden=false;
    }
  });
}
