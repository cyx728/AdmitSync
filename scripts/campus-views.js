import { mountViews } from "./time-views.js?v=1f17cdbd4875";
import { surface, profile, refineContour, reveal, outlineMask } from "./photo-edges.js?v=1d49e7b939c1";

// The six photographs have different lenses and standpoints. Each trace
// uses the actual plate, normalized to 960 units wide, with no sky swaps.
export const courts={
  us:{
    day:{
      asset:"mit-day",file:"Massachusetts Institute of Technology (MIT) (54960815718).jpg",author:"Ajay Suresh",license:"by/4.0",
      height:540,axis:460,crown:133,foot:438,
      edge:[0,0,229,0,241,41,225,85,226,146,211,187,214,227,310,227,310,223,335,223,333,212,340,204,348,201,348,188,354,179,373,168,395,158,435,137,453,133,471,134,490,139,525,156,548,165,567,177,574,190,574,201,586,210,587,223,611,223,611,227,654,227,664,145,690,87,728,48,704,0,960,0],
      pivot:[321,601,223,3.4],bays:[370,390,410,431,451,473,490,512,532,550],row:[312,400]
    },
    sunset:{
      asset:"mit-sunset",file:"Great dome of MIT, Feb 2021 (2) (cropped).jpg",author:"Peacearth",license:"by-sa/4.0",
      height:550,axis:479,crown:167,foot:366,
      edge:[0,0,257,0,281,42,320,105,355,147,364,186,351,238,387,238,388,236,396,236,395,219,406,211,406,202,421,190,448,175,467,167,489,167,508,174,536,190,550,201,550,211,563,219,560,236,570,236,570,238,599,238,586,199,619,151,672,105,698,77,808,0,960,0],
      pivot:[382,574,236,2.6],bays:[424,435,449,459,473,484,499,510,523,534],row:[294,347]
    },
    night:{
      asset:"mit-night",file:"MIT, MA, USA - panoramio.jpg",author:"René Schwietzke",license:"by-sa/3.0",
      height:540,axis:486,crown:180,foot:385,
      edge:[0,0,194,0,246,56,302,90,344,143,366,168,371,222,368,250,402,250,401,233,412,223,412,215,431,203,449,194,470,182,483,180,498,181,516,189,536,201,556,212,558,223,571,232,569,249,591,250,600,207,651,151,694,89,781,48,870,17,954,0,960,0],
      pivot:[393,583,250,2.6],bays:[432,445,456,470,480,494,504,519,530,545],row:[306,375]
    }
  },
  uk:{
    day:{
      asset:"kings-day",file:"Cambridge 14000 12.jpg",author:"FrDr",license:"by-sa/4.0",
      height:640,axis:304,crown:193,foot:555,
      edge:[0,396,22,398,23,375,44,376,46,400,62,400,65,358,82,359,82,395,100,395,105,369,119,369,118,400,151,400,155,377,183,377,186,361,196,351,203,317,211,351,223,311,232,352,230,410,252,410,258,346,270,302,276,296,290,281,295,258,296,225,308,193,317,227,314,263,319,284,334,300,338,340,334,387,344,381,359,389,364,351,371,326,380,318,391,354,403,307,414,352,414,379,422,375,453,409,458,370,469,342,478,374,477,422,538,422,544,356,553,326,560,359,560,419,646,399,645,337,653,302,664,336,664,400,768,392,768,310,778,277,790,314,794,391,960,375],
      pivot:[254,344,378,4.2]
    },
    sunset:{
      asset:"kings-sunset",file:"King's College, Cambridge - geograph.org.uk - 4369767.jpg",author:"Hugh Chevallier",license:"by-sa/2.0",
      height:520,axis:202,crown:14,foot:492,
      edge:[0,225,17,191,35,143,48,204,45,239,59,239,65,201,90,143,101,198,94,297,105,297,108,260,128,198,137,264,143,271,149,184,161,146,188,130,195,100,199,55,215,14,228,62,223,106,230,137,248,151,254,184,250,233,273,232,273,205,296,135,310,198,309,261,327,260,347,190,361,251,360,279,371,268,400,293,428,292,431,235,441,210,452,247,464,250,475,347,568,349,568,284,579,250,588,284,592,347,709,347,711,282,719,246,728,281,735,347,757,347,755,216,766,186,783,222,794,229,806,224,824,190,841,229,845,168,857,213,867,142,884,196,896,110,915,164,926,75,949,133,960,123],
      pivot:[145,254,230,4]
    },
    night:{
      asset:"kings-night",file:"Filming Carols from King's (8384392489).jpg",author:"James Petts",license:"by-sa/2.0",
      height:691,axis:255,crown:10,foot:502,
      edge:[0,270,16,266,30,308,51,302,60,265,75,264,84,300,100,302,102,249,117,188,133,242,149,182,162,248,162,319,178,312,190,286,203,300,209,170,218,150,235,135,240,108,241,60,254,23,266,62,268,106,279,141,299,159,306,235,308,297,319,302,337,274,350,288,351,240,365,176,380,235,402,166,419,243,420,285,448,242,468,290,482,281,496,304,502,219,524,226,534,342,583,330,630,320,632,234,640,202,650,242,655,319,698,314,721,317,761,303,764,220,778,176,792,213,795,307,890,296,922,296,926,188,942,148,956,193,960,191],
      pivot:[202,310,279,4.7]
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
function perimeter(parent,low,view) {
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
  ctx.canvas.className="court-bleed";
  Object.assign(ctx.canvas.style,{left:-pad/9.6+"%",width:(960+2*pad)/9.6+"%",top:-pad/height*100+"%",height:(height+2*pad)/height*100+"%"});
  parent.append(ctx.canvas);
}

function separate(view,image,density) {
  const {height,foot,edge,pivot}=view;
  const frame=part(null,"court-frame");
  const low=surface(960,height);
  low.drawImage(image,0,0,960,height);
  const pixels=low.getImageData(0,0,960,height);
  const roof=refineContour(edge,pixels);
  const cut=profile(roof);
  const [left,right,hinge,travel]=pivot;
  const padding=x=>view.bays && (x<left-5 || x>right+5) ? 19 : 7;
  const mask=outlineMask(cut,height,padding);
  perimeter(frame,low.canvas,view);
  const focus=part(frame,"court-focus");
  function paint(parent,name,x,y,w,h,draw) {
    const ctx=surface(Math.ceil(w*density),Math.ceil(h*density));
    ctx.canvas.className=name;
    Object.assign(ctx.canvas.style,{left:x/9.6+"%",top:y/height*100+"%",width:w/9.6+"%",height:h/height*100+"%"});
    ctx.scale(ctx.canvas.width/w,ctx.canvas.height/h);
    ctx.translate(-x,-y);
    ctx.imageSmoothingQuality="high";
    draw(ctx);
    parent.append(ctx.canvas);
    return ctx;
  }
  const photo=ctx=>ctx.drawImage(image,0,0,960,height);
  const apron=paint(focus,"court-sky",0,0,960,Math.max(...cut)+22,ctx=>{
    photo(ctx);
    const skyEdge=cut.map((y,x)=>{
      const r=padding(x);
      return Math.min(...cut.subarray(Math.max(0,x-r),x+r+1))-r;
    });
    reveal(ctx,skyEdge,pixels);
  });
  const stone=part(focus,"court-stone");
  const architecture=ctx=>{
    photo(ctx);
    ctx.globalCompositeOperation="destination-in";
    ctx.drawImage(mask,0,0);
    ctx.globalCompositeOperation="source-over";
  };
  const walls=paint(stone,"court-front",0,0,960,foot+2,architecture);
  // Make the spire or dome pivot at the first unbroken course of masonry.
  const top=Math.max(0,view.crown-22);
  const tower=paint(stone,"court-landmark",left,top,right-left,hinge-top+1,architecture);
  walls.clearRect(left,top,right-left,hinge-top);
  const glass=[];
  for(let i=0;i<(view.bays?.length || 0);i+=2) {
    const l=view.bays[i],w=view.bays[i+1]-l;
    const [y,end]=view.row;
    const slot=part(stone,"court-opening");
    Object.assign(slot.style,{left:l/9.6+"%",top:y/height*100+"%",width:w/9.6+"%",height:(end-y)/height*100+"%"});
    const pane=paint(slot,"court-window",l,y,w,end-y,photo);
    Object.assign(pane.canvas.style,{left:"-4%",width:"108%",top:"-2%",height:"104%"});
    glass.push(pane.canvas);
  }
  const ground=paint(focus,"court-paving",0,foot,960,height-foot,photo);
  stone.style.transformOrigin="50% "+foot/height*100+"%";
  return motion(frame,apron.canvas,stone,ground.canvas,tower.canvas,travel/(hinge-top),glass);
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

async function build({view},width,portrait,isCurrent,beforePaint) {
  const image=new Image();
  image.fetchPriority=isCurrent() ? "high" : "low";
  image.src=new URL("../assets/images/home/courts/"+view.asset+".webp",import.meta.url).href;
  await image.decode();
  await beforePaint();
  try {
    return separate(view,image,Math.min(image.naturalWidth/960,portrait ? 2 : 2.6,Math.max(1,width/960)));
  } catch(error) {
    // Some file:// previews block pixel readback. Keep the actual photo.
    console.warn("Static campus",error);
    image.className="court-frame";
    return {frame:image,move(){}};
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
