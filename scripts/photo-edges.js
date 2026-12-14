import { loadPhoto } from "./photo-layers.js?v=4811a262872c";
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

// Return the upper boundary of a filled silhouette, including vertical walls.
export function profile(points) {
  const edge=new Int16Array(960).fill(32767);
  for(let i=2;i<points.length;i+=2) {
    const x=points[i-2], y=points[i-1], end=points[i];
    for(let j=x;j<end;j++) {
      edge[j]=Math.min(edge[j],Math.floor(y+(points[i+1]-y)*(j-x)/(end-x)));
    }
  }
  return edge;
}

export function surface(w,h) {
  if(typeof document==="undefined") return new OffscreenCanvas(w,h).getContext("2d",{willReadFrequently:true});
  const c=document.createElement("canvas");
  c.width=w; c.height=h;
  return c.getContext("2d");
}

// One small atlas for all nine photographs. It contains no architecture.
// If it is unavailable the same masks work with photo-only interpolation.
let fills;
export function loadFills() {
  if(!fills) {
    fills=loadPhoto(new URL("../assets/images/home/edge-fills.webp?v=58cdb7d046fe",import.meta.url)).catch(()=>null);
  }
  return fills;
}

// Skip the seams of the atlas. For Hong Kong sample only the clear sky
// and the wooded slope, never the generated horizon between them.
export function textureRegion(atlas,location,mode,slope=false) {
  const row=["mit","kings","central"].indexOf(location);
  const col=["day","sunset","night"].indexOf(mode);
  const w=(atlas.naturalWidth || atlas.width)/3,h=(atlas.naturalHeight || atlas.height)/3;
  const start=slope ? .67 : 0;
  const end=location==="central" && !slope ? .43 : 1;
  return [col*w+4,(row+start)*h+4,w-8,h*(end-start)-8];
}

export function fillTexture(atlas,location,mode,height,hills) {
  if(!atlas) return null;
  const ctx=surface(960,height);
  const top=hills ? Math.min(...hills)-2 : 0;
  ctx.drawImage(atlas,...textureRegion(atlas,location,mode,!!hills),0,top,960,height-top);
  return ctx.getImageData(0,0,960,height).data;
}

// Fill occluded edges from the same depth band. Downsampling a masked
// image averages only the visible pixels (premultiplied alpha). Upsampling
// from coarse to fine extends that colour behind the skyline without copying
// sharp window edges into the sky. Keep the unoccluded photo at full detail.
export function repair(source) {
  const {width,height}=source;
  const pyramid=[];
  let last=source;
  while(last.width>1) {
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

// A broad average makes a vertical stain where a tower used to interrupt
// a sunset gradient. Solve the missing sky from its surrounding colours,
// coarse to fine, keeping observed samples fixed at every resolution.
function skyGradient(mask) {
  const {width,height}=mask;
  let solution;
  for(let step=32;step>=2;step/=2) {
    const w=Math.ceil(width/step),h=Math.ceil(height/step);
    const ctx=surface(w,h);
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(mask,0,0,w,h);
    const known=ctx.getImageData(0,0,w,h);
    if(solution) {
      ctx.globalCompositeOperation="destination-over";
      ctx.drawImage(solution,0,0,w,h);
    }
    const pixels=ctx.getImageData(0,0,w,h);
    const rgb=new Float32Array(pixels.data);
    const unknown=[];
    for(let i=0;i<rgb.length;i+=4) {
      if(known.data[i+3]<240) unknown.push(i);
    }
    // Start the coarsest pass with actual nearby sky, particularly for
    // large occlusions at both sides of a court framed by trees.
    if(!solution) {
      const samples=[];
      for(let i=0;i<rgb.length;i+=4) if(known.data[i+3]>=240) samples.push(i);
      for(const i of unknown) {
        if(known.data[i+3]) continue;
        let dist=Infinity,nearest=i;
        for(const j of samples) {
          const dx=(i/4)%w-(j/4)%w,dy=Math.floor(i/4/w)-Math.floor(j/4/w);
          if(dx*dx+dy*dy<dist) { dist=dx*dx+dy*dy; nearest=j; }
        }
        for(let c=0;c<3;c++) rgb[i+c]=rgb[nearest+c];
      }
    }
    for(let pass=0;pass<(solution ? 10 : 42);pass++) {
      for(const i of unknown) {
        const left=i%(4*w) ? i-4 : i,right=(i+4)%(4*w) ? i+4 : i;
        const up=i>=4*w ? i-4*w : i,down=i+4*w<rgb.length ? i+4*w : i;
        for(let c=0;c<3;c++) {
          const mean=(rgb[left+c]+rgb[right+c]+rgb[up+c]+rgb[down+c])*.25;
          rgb[i+c]+=1.45*(mean-rgb[i+c]);
        }
      }
    }
    for(let i=3;i<rgb.length;i+=4) rgb[i]=255;
    pixels.data.set(rgb);
    ctx.putImageData(pixels,0,0);
    solution=ctx.canvas;
  }
  const full=surface(width,height);
  full.drawImage(solution,0,0,width,height);
  return full;
}

// Fit shallow roof runs and the ridge to the nearest strong colour edge.
// Preserve the measured corners, vertical walls and narrow antennae. The
// three-sample smoothing avoids chasing alternating lit and unlit windows.
export function refineContour(points,source,occluder) {
  const {width,data}=source;
  const result=points.slice(0,2);
  function offset(x,y) {
    if(x<0 || x>=width || y<4 || y>=source.height-3 || (occluder && occluder[x]<=y+6)) return 0;
    let best=21,step=0;
    for(let dy=-3;dy<=3;dy++) {
      const i=4*((Math.round(y)+dy)*width+x);
      let contrast=0;
      for(let c=0;c<3;c++) contrast+=Math.abs(data[i+c]-data[i+c-width*4]);
      const score=contrast/3-4*Math.abs(dy);
      if(score>best) {best=score;step=dy;}
    }
    return step;
  }
  for(let i=2;i<points.length;i+=2) {
    const a=points[i-2],b=points[i-1],dx=points[i]-a,dy=points[i+1]-b;
    if(dx>=7 && Math.abs(dy)<dx) {
      const slope=dy/dx;
      for(let x=a+1;x<a+dx;x++) {
        const y=b+(x-a)*slope;
        const diff=(offset(x-1,y-slope)+offset(x,y)*2+offset(x+1,y+slope))*.25;
        result.push(x,y+Math.min(1,(x-a)/3,(a+dx-x)/3)*diff);
      }
    }
    result.push(points[i],points[i+1]);
  }
  return result;
}

// Interpolate the difference from the clean plate, then add the texture
// back inside the cut. This matches the actual exposure at either side
// of a gap without stretching a bright window or a branch into it.
export function reveal(ctx,edge,source,ridge,{sky=false,sample,texture}={}) {
  const {width,height,data}=source;
  const pad=ridge ? 2 : 3;
  const safe=edge.map((y,x)=>Math.min(...edge.subarray(Math.max(0,x-pad),x+pad+1))-pad);
  const mask=surface(width,height);
  const pixels=mask.createImageData(width,height);
  pixels.data.set(data);
  for(let x=0;x<width;x++) {
    const start=ridge ? ridge[x]+2 : 0;
    for(let y=0;y<height;y++) {
      const i=(y*width+x)*4;
      if((y>=safe[x] && !sample?.(x,y)) || y<start) pixels.data[i+3]=0;
      else if(texture) {
        for(let c=0;c<3;c++) pixels.data[i+c]=128+data[i+c]-texture[i+c];
      }
    }
  }
  mask.putImageData(pixels,0,0);
  const coat=sky ? skyGradient(mask.canvas) : repair(mask.canvas);
  const fill=coat.getImageData(0,0,width,height);
  const color=fill.data;
  const range=ridge ? 14 : 26;
  for(let x=0;x<width;x++) {
    const upper=Math.max(...edge.subarray(Math.max(0,x-range),x+range+1))+range;
    for(let y=0;y<height;y++) {
      const i=(y*width+x)*4;
      const inside=y-safe[x];
      if(inside<0) {color[i+3]=0;continue;}
      if(texture) {
        for(let c=0;c<3;c++) color[i+c]+=texture[i+c]-128;
      }
      if(y>upper) continue;
      // Full opacity by the silhouette itself, no blurred band over the
      // original photo. Avoid forcing a seam along a vertical tower wall.
      const depth=Math.min(inside,texture ? pad : range);
      let best=depth,dx=0,dy=-1;
      for(let j=1;j<=best;j++) {
        if(x>=j && safe[x-j]>y) {best=j;dx=-1;dy=0;break;}
        if(x+j<width && safe[x+j]>y) {best=j;dx=1;dy=0;break;}
      }
      color[i+3]=Math.min(255,255*(best+1)/pad);
      if(texture || best>=range) continue;
      const sx=clamp(x+dx*(2*best+1),0,width-1),sy=y+dy*(2*best+1);
      if(sy<1 || sy>=safe[sx] || (ridge && sy<ridge[sx]+2)) continue;
      const j=(sy*width+sx)*4;
      const gain=(1-best/range)*.8;
      for(let c=0;c<3;c++) color[i+c]+=clamp(data[j+c]-color[j+c],-24,24)*gain;
    }
  }
  coat.putImageData(fill,0,0);
  ctx.drawImage(coat.canvas,0,0);
}

export function trace(ctx,points) {
  ctx.beginPath();
  for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
}

// Leave a feathered strip of real sky on intricate stonework and leaves.
// A hard polygon cut would shave off branches and the tips of pinnacles.
export function outlineMask(edge,height,padding) {
  const mask=surface(edge.length,height);
  const pixels=mask.createImageData(edge.length,height);
  for(let x=0;x<edge.length;x++) {
    const radius=padding(x);
    const y0=radius ? Math.min(...edge.subarray(Math.max(0,x-radius),x+radius+1))-radius : edge[x]+1;
    const feather=radius || 2;
    for(let y=Math.max(0,y0-feather);y<height;y++) {
      pixels.data[(y*edge.length+x)*4+3]=255*clamp(1+(y-y0)/feather,0,1);
    }
  }
  mask.putImageData(pixels,0,0);
  return mask.canvas;
}
