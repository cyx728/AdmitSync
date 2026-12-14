import { photoCutter, attach, loadPhoto, asImage } from "./photo-layers.js?v=4811a262872c";
import { surface, repair } from "./photo-edges.js?v=a648ed6cde12";
import { mountViews } from "./time-views.js?v=efdd61c901af";

// Measurements on the three original exposures, normalized to 960 units
// wide. The lawn side and entrance side have different tower sight lines.
export const nassauViews={
  day:{
    asset:"nassau-green-day",author:"Ken Lund",license:"by-sa/2.0",
    source:"https://commons.wikimedia.org/wiki/File:Cannon_Green_and_Nassau_Hall,_Princeton_University.jpg",
    height:655.3,axis:495,roof:280,foot:544,ground:554,
    panes:[[456,408,17,80],[475,408,18,80],[495,408,18,80],[515,408,17,80]],
    trees:[
      [0,0,424,0,415,100,433,211,374,288,323,324,268,393,258,445,262,550,241,550,247,447,232,390,166,356,105,318,0,344],
      [547,0,960,0,960,330,826,317,752,354,710,399,701,453,704,546,680,546,689,480,681,393,653,342,572,297,559,245,537,149]
    ]
  },
  sunset:{
    asset:"nassau-sunset",author:"John Phelan",license:"by-sa/3.0",
    source:"https://commons.wikimedia.org/wiki/File:Nassau_Hall,_Princeton_University,_Princeton_NJ.jpg",
    height:720,axis:477,roof:306,foot:524,ground:533,
    panes:[[446,406,14,67],[462,406,14,67],[478,406,14,67],[494,406,14,67]],
    trees:[
      [0,0,404,0,424,162,434,250,386,304,316,333,275,384,263,425,260,527,242,527,252,410,228,360,162,334,0,363],
      [520,0,960,0,960,356,835,344,715,358,680,407,675,441,684,524,660,524,664,462,646,380,605,326,535,281,513,232]
    ]
  },
  night:{
    asset:"nassau-night",author:"Anthony Cuffari",license:"by/2.0",
    source:"https://commons.wikimedia.org/wiki/File:Princeton_University_-_Nassau_Hall_(28319503622).jpg",
    height:720,canopy:80,axis:484,roof:285,foot:529,ground:539,
    panes:[[475,343,8,35],[485,343,8,35],[438,420,11,23],[519,420,11,23]],
    trees:[
      [0,0,432,0,451,214,407,289,379,343,354,384,353,491,365,536,333,536,342,494,328,401,320,322,197,302,0,396],
      [518,0,960,0,960,377,854,289,767,324,725,397,740,508,775,535,686,535,710,513,685,402,673,307,607,261,553,323,530,321,557,234]
    ]
  }
};

export function nassauPhoto(mode,width) {
  return "assets/images/home/"+nassauViews[mode].asset+"-"+(width>1600 ? 3200 : 1600)+".webp";
}

// Match the central pediment and the wall/grass seam in screen space.
// Leave the photographed proportions intact, including the foreshortening
// of the cupola on the north side. Account for wrapped mobile copy.
export function nassauFrame(view,w,h,copyBottom,portrait) {
  const top=portrait ? Math.min(.65*h,Math.max(.05*h,copyBottom+24)) : .025*h;
  const floor=h*(portrait ? .89 : .865);
  const facade=(floor-top)/2;
  const scale=facade/(view.foot-view.roof);
  // The widest facade belongs to the day shot. Reserve a little travel
  // beyond its right edge on cinema displays, on all three exposures.
  const right=facade*(960-nassauViews.day.axis-30)/(nassauViews.day.foot-nassauViews.day.roof);
  const centre=portrait ? w*.5 : Math.min(w*.76,Math.max(w*.63,w-right));
  return {left:centre-view.axis*scale,top:floor-view.foot*scale,
    width:960*scale,height:view.height*scale,scale,camera:facade/240};
}

function outline(ctx,trees) {
  ctx.beginPath();
  for(const points of trees) {
    ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
  }
}

// Make the moving tree silhouettes and fill only the strips revealed
// behind them. The original pixels stay intact on all visible surfaces.
const separate=photoCutter(import.meta.url,(image,_,{view,density})=>{
  const {height,ground,trees,roof}=view;
  const width=image.naturalWidth || image.width;
  const ratio=Math.min(density,width/960);
  const layers=[];
  // The north view starts lower than the other two. Give only the leafy
  // canopy above the cupola extra headroom, never stretch the architecture.
  function draw(ctx) {
    const pad=view.canopy || 0;
    ctx.drawImage(image,0,pad,960,height-pad);
    if(pad) {
      const band=(image.naturalHeight || image.height)*pad/(height-pad);
      ctx.drawImage(image,0,0,width,band,0,0,960,pad*2);
    }
  }
  const guide=surface(960,Math.ceil(height));
  draw(guide);
  // Carry only the outermost scenery behind the text on wide screens.
  const backdrop=surface(720,Math.ceil(3*height/4));
  const h=height/4;
  backdrop.drawImage(guide.canvas,0,0,960,height,240,h,240,h);
  backdrop.drawImage(guide.canvas,0,0,156,height,0,h,241,h);
  backdrop.drawImage(guide.canvas,804,0,156,height,479,h,241,h);
  backdrop.drawImage(backdrop.canvas,0,h+1,720,1,0,0,720,h+1);
  backdrop.drawImage(backdrop.canvas,0,2*h-2,720,1,0,2*h-1,720,h+2);
  layers.push({name:"court-bleed",canvas:backdrop.canvas,
    style:{left:"-100%",top:"-100%",width:"300%",height:"300%"}});

  function paint(name,left,top,w,h) {
    const ctx=surface(Math.ceil(w*ratio),Math.ceil(h*ratio));
    ctx.scale(ctx.canvas.width/w,ctx.canvas.height/h);
    ctx.translate(-left,-top);
    draw(ctx);
    layers.push({canvas:ctx.canvas,name,style:{
      left:left/9.6+"%",top:top/height*100+"%",width:w/9.6+"%",height:h/height*100+"%"
    }});
    return ctx;
  }

  // Soft edges through the fine branches, with a tighter matte where
  // the trunks meet the wall. Extend the background under the opaque
  // core only, so fine branches don't uncover a hard polygon in the sky.
  const silhouette=surface(960,ground);
  outline(silhouette,trees);
  silhouette.fill();
  const matte=surface(960,ground);
  matte.filter="blur(8px)";
  matte.drawImage(silhouette.canvas,0,0);
  matte.filter="none";
  const edge=matte.getImageData(0,0,960,ground);
  const solid=silhouette.getImageData(0,0,960,ground);
  for(let y=0;y<ground;y++) {
    const trunk=Math.max(0,Math.min(1,(y-roof-30)/90));
    for(let i=y*960*4+3;i<(y+1)*960*4;i+=4) {
      const alpha=(edge.data[i]*(1-trunk)+solid.data[i]*trunk)/255;
      edge.data[i]=255*alpha;
      solid.data[i]=255*alpha**4;
    }
  }
  matte.putImageData(edge,0,0);
  silhouette.putImageData(solid,0,0);
  guide.globalCompositeOperation="destination-out";
  guide.drawImage(silhouette.canvas,0,0);
  const under=repair(guide.canvas);
  for(const [name,y,h] of [["nassau-tower",0,roof+1],["nassau-wall",roof,ground-roof+1]]) {
    const ctx=paint(name,0,y,960,h);
    ctx.globalCompositeOperation="destination-out";
    ctx.drawImage(silhouette.canvas,0,0);
    ctx.globalCompositeOperation="destination-over";
    ctx.drawImage(under.canvas,0,0);
  }
  const treesCtx=paint("nassau-trees",0,0,960,ground);
  treesCtx.globalCompositeOperation="destination-in";
  treesCtx.drawImage(matte.canvas,0,0);
  paint("nassau-lawn",0,ground,960,height-ground);
  for(const [x,y,w,h] of view.panes) {
    paint("nassau-glass",x-1,y-1,w+2,h+2);
    Object.assign(layers.at(-1),{
      opening:{left:x/9.6+"%",top:y/height*100+"%",width:w/9.6+"%",height:h/height*100+"%"},
      style:{left:-100/w+"%",top:-100/h+"%",width:100+200/w+"%",height:100+200/h+"%"}
    });
  }
  return {layers};
});

function part(parent,name) {
  const node=document.createElement("div");
  node.className=name;
  parent?.append(node);
  return node;
}

async function build({mode,view},width,portrait,current,beforePaint) {
  const pixels=Math.ceil(width*1.25);
  const url=nassauPhoto(mode,pixels);
  const image=await loadPhoto(url,current() ? "high" : "low");
  await beforePaint();
  const frame=part(null,"court-frame");
  let layers;
  try {
    const density=Math.max(1,Math.min(3200,pixels)/960);
    ({layers}=await separate(image,null,{view,density}));
  } catch(error) {
    console.warn("Using static Nassau Hall photograph",error);
    frame.append(await asImage(image));
    return {frame,move(){}};
  }
  attach(frame,layers[0]);
  const focus=part(frame,"court-focus");
  const stone=part(focus,"court-stone");
  stone.style.transformOrigin="50% "+view.ground/view.height*100+"%";
  const tower=attach(stone,layers[1]);
  attach(stone,layers[2]);
  const trees=attach(focus,layers[3]);
  const lawn=attach(focus,layers[4]);
  const glass=layers.slice(5).map(layer=>{
    const opening=part(stone,"court-opening");
    Object.assign(opening.style,layer.opening);
    return attach(opening,layer);
  });
  return {frame,move(x,y,t,camera) {
    // Planes hinge at their physical contact lines to avoid floating
    // trunks, open seams below the roof or sliding window frames.
    frame.style.transform="translate3d("+(-5*x*camera)+"px,"+(-3*y*camera)+"px,0)";
    stone.style.transform="skewX("+(-.009*x)+"rad) scaleY("+(1-.006*y)+")";
    tower.style.transform="skewX("+(.016*x)+"rad) scaleY("+(1+.012*y)+")";
    trees.style.transform="skewX("+(.012*x)+"rad) scaleY("+(1+.009*y)+")";
    lawn.style.transform="skewX("+(-.066*x)+"rad) scaleY("+(1-.033*y)+")";
    for(const pane of glass) pane.style.transform="translate3d("+(x*.42*camera)+"px,"+(y*.38*camera)+"px,0)";
  }};
}

export function mountPrinceton(stage,install,reduced) {
  const caption=stage.closest("#summer").querySelector(".harbour-credit");
  const source=caption.querySelector(".photo-source");
  const license=caption.querySelector(".photo-license");
  mountViews(stage,install,reduced,{
    views:nassauViews,panelClass:"nassau-view",fit:nassauFrame,build,
    onChange(view) {
      source.href=view.source;
      source.querySelector(".photographer").textContent=view.author;
      license.href="https://creativecommons.org/licenses/"+view.license+"/";
      license.textContent="CC "+view.license.replace("/"," ").toUpperCase();
      caption.hidden=false;
    }
  });
}
