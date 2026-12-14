import { photoCutter, attach, loadPhoto, asImage } from "./photo-layers.js?v=4811a262872c";
import { profile, surface, repair, refineContour, loadFills, fillTexture, reveal, trace, outlineMask } from "./photo-edges.js?v=a648ed6cde12";
import { mountViews, sceneBlend as harbourBlend } from "./time-views.js?v=efdd61c901af";
export { harbourBlend };
import { harbourWater } from "./harbour-water.js?v=94b77feea911";

// Sight lines traced on a 960-unit-wide view of each photograph. The skyline
// is separate from the ridge: the exposed hillside moves behind the roofs.
export const harbourViews = {
  day: {
    file: "Hong_Kong_Island_from_Kowloon_-_DSC00674.JPG", author: "Daderot",
    height:640, shore:498, tower:571, crown:172,
    towers:[[75,114,351,2.4],[153,193,357,1.4],[547,598,374,5.3],[673,712,348,2.7],[712,761,369,1.4]],
    quay:[0,475,26,475,34,471,62,471,65,480,103,481,126,477,170,477,179,486,228,484,251,480,282,481,282,490,325,484,402,484,406,473,454,472,476,475,477,484,522,478,572,478,586,481,642,477,672,485,703,484,713,461,790,461,798,482,889,480,896,467,932,466,948,479,960,479],
    ridge:[0,303,12,292,35,302,77,311,113,312,118,311,120,312,124,311,136,312,205,327,266,333,275,334,283,336,296,338,306,348,327,332,340,327,391,329,434,317,500,302,526,291,538,291,545,290,552,291,597,312,632,333,658,355,705,399,960,435],
    city:[0,323,9,323,10,346,50,346,50,357,60,357,60,390,75,390,78,298,95,286,96,245,98,245,98,276,106,276,107,245,108,245,108,287,114,300,114,356,143,356,143,397,153,397,155,304,188,304,193,309,193,363,203,363,203,389,211,372,230,377,232,385,241,379,241,362,246,359,251,351,255,345,260,351,263,360,263,375,267,364,273,364,274,361,285,361,285,372,294,372,294,344,298,344,298,334,302,334,304,330,305,334,310,334,310,336,314,336,314,350,321,350,323,357,335,351,335,342,336,342,336,351,357,353,358,346,359,346,359,353,369,347,379,347,379,393,395,397,407,396,408,373,415,365,418,365,441,367,448,374,449,388,468,387,473,365,491,362,524,362,539,367,539,379,547,379,548,220,551,192,555,180,562,173,568,171,575,171,580,173,585,177,590,190,593,213,596,285,598,377,619,377,624,369,633,373,640,352,648,346,651,344,661,347,665,351,667,357,668,363,673,367,674,324,680,320,680,315,689,312,689,307,690,295,691,281,692,281,693,295,694,310,703,313,704,318,710,321,711,324,712,350,725,347,726,342,732,342,733,338,739,339,741,342,760,343,761,372,788,375,789,393,793,393,793,371,807,357,824,370,828,397,835,397,835,394,839,394,840,400,847,399,847,402,856,402,856,414,858,392,862,391,863,388,868,388,870,392,872,392,872,410,879,410,879,417,893,418,898,415,907,415,907,413,916,413,916,415,922,415,922,429,936,427,936,399,947,399,947,392,960,391],
    // Hull, open deck and rigging have different boundaries. The thin
    // outlines share the boat's transform without taking the pier along.
    boats:[
      {
        hull:[326,500,328,499,328,486,337,484,344,483.7,347,486,356,486,359,487,376,487,377,484,384,484,384,487,406,487,409,488,411,486,413,486,413,488,431,487,431,501,427,503,415,505,396,505.6,360,505.4,327,504.7],
        holes:[[329,495,334,495,334,498,329,498],[335,495,340,495,340,499,335,498]]
      },
      {
        hull:[714,502.6,719,501,721,492,723,490,727,489,727,485,730,484.5,781,484.5,789,478,787,478,786,476,805,474,809,472,811,474,816,474,815,476,811,477,814,479,813.5,485,823,485,826,486,826,489,827,498,830,497,831,491,833,490.5,834,495,855,493.5,856,492,860,492.5,861,490,863,490,864,492,867,491,875,492,875,494,873,499,869,499,866,509,864,516.5,837,516.5,795,517,756,516.5,726,515,720,513,716,508],
        holes:[
          [788,492,795,492,796,501,789,501],
          [797,491,803,491,804,500,797,500],
          [805,491,812,491,813,500,806,500],
          [814,490.5,818,490,819,500,815,500],
          [819,490,825,490,826,497,820,498]
        ],
        details:[
          [727.5,464,728.2,464,730,486,729,486],[728,465,730,466,730,469,728,469],
          [744.6,472,749,473.5,747.6,480.8,745,480,745,485,744.5,485],
          [752,469,754,471,755,479,752,479,752,485,751.5,485],
          [766.5,462,767.5,462,768.5,485,767.5,485],[767,472,770,473,770,480,768,480],
          [775,469,779,471,781,478,777,479,776.5,484,776,484],
          [783,471,786,472,785,480,784,479],[789,470,792,472,793,475,790,475],
          [802,464,803,464,808,473,805,474],
          [822,430,823,430,822,489,821.4,489],
          [823,431,825,438,830,444,830,448,832,450,822.4,449],
          [823,430,834,440,833,441,823,432],
          [852,450,853,451,857,496,856,496],[852.4,450,859,453,860,460,853,459]
        ]
      }
    ]
  },
  sunset: {
    file:"Hong_Kong,_Part_3_-_HongKong8643.jpg", author:"lumoplank",
    height:640, shore:460, tower:668, crown:109,
    wheel:[551.4,424.7,27,27.8],
    towers:[[119,155,287,2.7],[200,240,279,1.4],[637,697,357,5.7],[755,798,299,2.8],[881,915,325,1.2]],
    quay:[0,444,27,442,28,423,57,423,58,441,111,441,118,431,140,431,140,441,180,437,219,440,270,445,308,439,350,440,365,439,397,439,408,445,476,445,486,434,535,434,541,439,564,439,574,438,597,438,598,433,621,432,625,441,641,439,693,440,706,436,763,439,795,434,796,421,851,423,858,440,884,443,923,445,960,442],
    ridge:[0,228,17,240,69,249,116,249,158,256,193,269,248,272,277,286,290,287,304,283,312,278,319,278,338,271,355,263,421,269,477,253,539,241,564,230,580,227,583,216,588,229,638,253,679,283,721,313,792,330,960,414],
    city:[0,334,32,334,32,318,61,318,62,366,110,367,110,344,119,344,119,239,135,226,135,181,138,181,138,216,147,216,147,181,150,181,150,226,155,243,155,290,163,289,164,284,170,281,200,283,200,248,236,248,240,256,240,305,252,308,261,308,268,317,270,333,279,336,297,341,306,329,340,327,341,325,351,325,351,330,358,330,360,399,379,399,383,395,416,394,416,365,430,365,431,349,444,344,454,350,470,344,478,346,478,327,490,320,523,324,524,345,531,343,532,325,535,325,535,342,547,343,547,319,578,316,590,320,611,315,622,322,625,381,637,381,640,264,642,177,645,145,648,129,652,117,660,111,665,109,678,111,686,117,689,129,692,145,695,181,696,252,697,358,720,358,725,311,730,301,755,301,757,274,764,269,764,264,769,261,774,258,775,245,777,225,779,245,780,258,789,263,790,267,797,272,798,305,815,303,827,295,861,296,862,327,881,331,883,322,896,312,914,326,915,358,930,359,934,345,945,345,950,370,960,377]
  },
  night: {
    file:"Hong_Kong,_Part_1_-_HongKong8660.jpg", author:"lumoplank",
    height:568, shore:381, tower:801, crown:110,
    wheel:[695.4,354.2,21.5,21.3],
    towers:[[409,435,262,1.8],[462,493,263,1.2],[778,825,284,4.2],[893,930,249,2.4]],
    quay:[0,368,15,368,22,358,44,358,46,369,109,370,140,368,188,370,218,369,220,360,235,360,237,369,264,367,300,368,330,369,365,369,406,368,429,366,478,366,502,369,561,369,566,364,578,364,583,369,652,370,661,362,680,362,687,367,715,367,746,367,763,363,804,363,841,364,891,361,903,354,960,354],
    ridge:[0,264,128,267,190,277,245,236,284,232,335,248,371,237,448,248,579,262,677,237,729,221,779,210,875,250,960,244],
    city:[0,303,22,303,22,287,49,287,53,343,65,343,66,319,83,319,83,264,96,261,113,264,113,341,120,341,120,304,139,304,139,294,154,295,156,320,168,320,173,297,188,297,188,273,211,277,216,298,234,299,234,268,258,266,266,272,269,301,304,303,304,285,329,287,331,316,343,316,346,292,369,287,379,289,381,305,409,307,411,236,421,229,421,199,423,199,423,221,429,221,429,199,431,199,431,230,435,240,435,264,462,265,463,239,488,237,493,241,493,287,504,287,508,299,529,299,529,289,572,287,578,333,595,333,595,304,615,302,631,304,633,347,654,347,655,285,678,281,694,285,694,329,710,329,712,277,745,275,756,272,769,274,770,323,778,323,779,157,782,127,785,120,790,114,796,110,809,110,815,114,818,118,821,131,823,144,825,285,835,284,837,307,855,308,857,268,863,259,886,259,889,273,893,272,894,232,900,226,908,220,911,203,913,195,916,207,918,219,930,228,930,254,960,247]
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

function contour(points) {
  const path=new Path2D();
  path.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) path.lineTo(points[i],points[i+1]);
  path.closePath();
  return path;
}

function ferryMask({hull,holes,details=[]}) {
  const boundaries=[hull,...details];
  const points=boundaries.flat();
  const xs=points.filter((_,i)=>i%2===0),ys=points.filter((_,i)=>i%2);
  const path=new Path2D();
  for(const part of boundaries) path.addPath(contour(part));
  return {
    path,openings:holes.map(contour),
    top:Math.floor(Math.min(...ys))-1,bottom:Math.ceil(Math.max(...ys))+1,
    left:Math.floor(Math.min(...xs))-1,right:Math.ceil(Math.max(...xs))+1
  };
}

// Replace a narrow margin too. Otherwise the old hull's antialiased edge
// reappears as a second bow when the ferry moves across the pier.
function coverHull(ctx,path,patch,fill) {
  ctx.save();
  ctx.strokeStyle=ctx.createPattern(patch,"no-repeat");
  ctx.lineJoin="round";
  ctx.lineWidth=2;
  ctx.stroke(path);
  ctx.clip(path);
  fill();
  ctx.restore();
}

// The rim overhangs the deck. Keep its actual ellipse separate from the
// one-height-per-column pier trace, including the two lower quadrants.
function wheelSilhouette(front,[cx,cy,rx,ry]) {
  const rim=new Path2D();
  rim.ellipse(cx,cy,rx,ry,0,0,2*Math.PI);
  // Allow for the long-exposure glow when cleaning the facade behind it.
  for(let x=Math.ceil(cx-rx-1);x<=cx+rx+1;x++) {
    const t=(x-cx)/(rx+1);
    front[x]=Math.min(front[x],Math.floor(cy-(ry+1)*Math.sqrt(Math.max(0,1-t*t))));
  }
  return rim;
}

// Each [left, right, foot, travel] reuses the same roof trace as the city.
// Pivot the exposed portion about its first contact with adjacent roofs.
// This keeps the seam at street level still, even at full camera travel.
const separate=photoCutter(import.meta.url,(image,atlas,{mode,density})=>{
  density=Math.min(density,(image.naturalWidth || image.width)/960);
  const view=harbourViews[mode];
  const {height,shore,boats=[]}=view;
  const {extent}=projection(view);
  const low=surface(960,height);
  low.drawImage(image,0,0,960,height);
  const pixels=low.getImageData(0,0,960,height);
  const city=refineContour(view.city,pixels);
  const coast=profile(city);
  const ridge=refineContour(view.ridge,pixels,coast);
  const hills=profile(ridge);
  const quay=refineContour(view.quay,pixels);
  // Exclude the tower's light bloom, the aerials and small hillside houses
  // from the sky samples. Otherwise their ghosts move away from the ridge.
  const skyline=coast.map((y,x)=>{
    const halo=Math.abs(x-view.tower)<40 && y<view.crown+45 ? 13 : 5;
    return Math.min(y-halo,hills[x]-11);
  });
  // A single repair for both the foreground pier and the streets behind
  // the masts. Leave out the hulls and their antialiased outlines.
  low.globalCompositeOperation="destination-out";
  const masks=boats.map(ferryMask);
  low.lineWidth=3;
  low.lineJoin="round";
  for(const {path} of masks) {
    low.fill(path);low.stroke(path);
  }
  const clean=boats.length && repair(low.canvas);
  if(clean) {
    low.globalCompositeOperation="destination-over";
    low.drawImage(clean.canvas,0,0);
    pixels.data.set(low.getImageData(0,0,960,height).data);
  }
  const layers=[];
  function layer(name,top,bottom,edge,left=0,right=960) {
    const ctx=surface(Math.ceil((right-left)*density),Math.ceil((bottom-top)*density));
    const {canvas}=ctx;
    layers.push({canvas,name,style:{
      left:left/9.6+"%",top:top/extent*100+"%",width:(right-left)/9.6+"%",height:(bottom-top)/extent*100+"%"
    }});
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
      for(const {path} of masks) {
        coverHull(ctx,path,clean.canvas,()=>ctx.drawImage(clean.canvas,0,0));
      }
    }
    ctx.restore();
    return ctx;
  }
  const sky=layer("harbour-sky",0,Math.max(...skyline)+36);
  reveal(sky,skyline,pixels,null,{sky:true,texture:fillTexture(atlas,"central",mode,height)});
  const mountain=layer("harbour-ridge",Math.min(...hills)-19,shore);
  mountain.save();
  reveal(mountain,coast,pixels,hills,{texture:fillTexture(atlas,"central",mode,height,hills)});
  mountain.globalCompositeOperation="destination-in";
  // A skyline hidden behind a facade has no strip of real sky to carry.
  // Cut there at the inferred slope itself, avoiding rectangular steps.
  const margin=x=>{
    // The exposed right slope is bare. A padded cut here would move a
    // triangular patch of cloud with the hill behind Two IFC.
    if(mode!=="night" && x>=view.tower) return 0;
    let radius=8;
    for(let i=Math.max(0,x-12);i<=Math.min(959,x+12);i++) {
      if(coast[i]<=hills[i]+3) radius=Math.min(radius,Math.max(0,Math.abs(i-x)-4));
    }
    return radius;
  };
  mountain.drawImage(outlineMask(hills,height,margin),0,0);
  mountain.restore();

  const buildings=layer("harbour-city",Math.min(...coast)-1,shore+1,city);
  const angles=view.towers.map(([left,right,foot,travel])=>{
    const top=Math.min(...coast.subarray(left,right))-2;
    layer("harbour-tower",top,foot+1,city,left,right);
    // Clear to the hinge, keeping one unit of overlap for subpixel sampling.
    buildings.clearRect(left,top,right-left,foot-top);
    return travel/(foot-top);
  });

  // Extend the street colours behind the quay, including a narrow margin
  // for the original antialiased edge when the pier moves sideways.
  const front=profile(quay);
  const rim=view.wheel && wheelSilhouette(front,view.wheel);
  reveal(buildings,front,pixels,coast);
  const pier=layer("harbour-quay",Math.min(...front)-1,shore+2,quay);
  if(rim) {
    pier.save();
    pier.clip(rim);
    pier.drawImage(image,0,0,960,height);
    pier.restore();
  }
  const sea=layer("harbour-water",shore,height);
  masks.forEach(({path,openings,top,bottom,left,right})=>{
    const boat=layer("harbour-boat",top,bottom,null,left,right);
    boat.globalCompositeOperation="destination-in";
    boat.fill(path);
    boat.globalCompositeOperation="destination-out";
    for(const hole of openings) boat.fill(hole);
    // Sample only water below the hull for the moving reflection.
    const sx=(image.naturalWidth || image.width)/960,sy=(image.naturalHeight || image.height)/height;
    coverHull(sea,path,clean.canvas,()=>{
      sea.drawImage(image,left*sx,(bottom+1)*sy,(right-left)*sx,(bottom-shore)*sy,
        left,shore,right-left,bottom-shore);
    });
  });
  const lights=[];
  if(!boats.length) {
    // Attach the occasional warm glint to real bright windows on the skyline.
    for(let x=26;x<952;x+=19) {
      const tower=view.towers.find(([l,r])=>l<=x && x<=r);
      const start=Math.max(coast[x],tower?.[2] || 0)+9;
      for(let y=start+(x*13)%52;y<front[x]-3;y++) {
        const n=(960*y+x)*4;
        if(pixels.data[n]<204 || pixels.data[n+1]<144) continue;
        lights.push([x,y]);
        break;
      }
    }
  }
  return {layers,angles,lights,extent};
});

function assemble({layers,angles,lights,extent},view,water) {
  const frame=document.createElement("div");
  frame.className="harbour-frame";
  const sky=attach(frame,layers[0]),mountain=attach(frame,layers[1]);
  const district=document.createElement("div");
  district.className="harbour-district";
  district.style.transformOrigin="50% "+view.shore/extent*100+"%";
  frame.append(district);
  attach(district,layers[2]);
  const towers=angles.map((angle,i)=>({canvas:attach(district,layers[3+i]),angle}));
  if(lights.length) {
    const lamps=document.createElement("div");
    lamps.className="harbour-lamps";
    for(const [x,y] of lights) {
      const light=document.createElement("i");
      light.style.cssText="left:"+x/9.6+"%;top:"+y/extent*100+"%;animation-delay:-"+x%37*.19+"s";
      lamps.append(light);
    }
    district.append(lamps);
  }
  const [pier,sea,...boats]=layers.slice(3+angles.length);
  attach(frame,pier);
  const waterline=document.createElement("div");
  waterline.className="harbour-surface";
  waterline.style.top=sea.style.top;
  frame.append(waterline);
  sea.style={};
  const ripple=water(attach(waterline,sea));
  const ferries=boats.map(layer=>attach(frame,layer));
  return motion(frame,sky,mountain,district,towers,pier.canvas,waterline,ripple,ferries,view===harbourViews.night);
}

// Keep the animation independent of the large original and repair buffers.
function motion(frame,sky,mountain,district,towers,pier,waterline,ripple,ferries,night) {
  return {
    frame,
    move(x,y,t,scale) {
      const shift=(z,bob=0)=>"translate3d("+(-x*z*scale)+"px,"+((-y*.42*z+bob)*scale)+"px,0)";
      // The night exposure has a searchlight crossing the ridgeline.
      sky.style.transform=shift(night ? -5 : -15);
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

export function mountCentral(stage,install,reduced) {
  const credit=stage.parentElement.querySelector(".harbour-credit");
  const link=credit.querySelector(".photo-source");
  const water=harbourWater();
  async function build(scene,width,portrait,isCurrent,beforePaint) {
    const {view,mode}=scene;
    const fills=loadFills();
    const large=width>1920;
    const url=new URL("../assets/images/home/central-"+mode,import.meta.url).href;
    const priority=isCurrent() ? "high" : "low";
    const image=await loadPhoto(url+(large ? "" : "-1920")+".webp",priority)
      .catch(()=>loadPhoto(url+(large ? "-1920" : "")+".webp",priority));
    const [atlas]=await Promise.all([fills,beforePaint()]);
    try {
      const density=clamp(width*1.12/960,1,portrait ? 2.5 : 3.5);
      return assemble(await separate(image,atlas,{mode,density}),view,water);
    } catch(error) {
      // A file:// preview can deny canvas readback. Keep the selected view.
      console.warn("Static harbour",error);
      const frame=await asImage(image);
      frame.className="harbour-frame";
      return {frame,move(){}};
    }
  }
  mountViews(stage,install,reduced,{
    views:harbourViews,fit:harbourFrame,build,panelClass:"harbour-view",
    onChange(view) {
      link.href="https://commons.wikimedia.org/wiki/File:"+view.file;
      link.textContent=view.author+" / Wikimedia Commons";
      credit.hidden=false;
    }
  });
}
