const pi=Math.PI;
export const width=2048,height=1024;
export const rx=128.5,ry=132,cx=176,cy=174;
export const tilt=12*pi/180, bearing=83*pi/180;
const sinTilt=Math.sin(tilt), cosTilt=Math.cos(tilt);

export function direction(target,u,v) {
  const lon=(u-.5)*2*pi-bearing,lat=(.5-v)*pi;
  const a=Math.sin(lat),b=Math.cos(lat)*Math.cos(lon);
  target.x=Math.sin(lon)*Math.cos(lat);
  target.y=a*cosTilt-b*sinTilt;
  target.z=a*sinTilt+b*cosTilt;
}

function clamp(x,lo,hi) { return Math.max(lo,Math.min(x,hi)); }
function smoothstep(x,lo,hi) {
  const t=clamp((x-lo)/(hi-lo),0,1);
  return t*t*(3-2*t);
}

// A clean patch of the original white paper supplies fibres for coasts that
// face away from the poster. Remove the broad lighting before repeating it.
function paperGrain(source) {
  const grain=new Float32Array(128*128);
  if(!source) return grain;
  const {pixels,n}=source;
  for(let y=0;y<128;y++) for(let x=0;x<128;x++) {
    const k=4*(Math.round((y+291)*n/1254)*n+Math.round((x+575)*n/1254));
    const soft=(pixels[k-24]+pixels[k+24]+pixels[k-24*n]+pixels[k+24*n])*.25;
    grain[y*128+x]=.17*Math.tanh((pixels[k]-soft)/7);
  }
  return grain;
}

// Trace the step in the folded paper above India in the reference frame.
// The shelf falls away sharply on its southern edge and slopes into Tibet.
const fold=[[128,130],[139,131],[153,138],[157,141],[163,142],[168,149],
  [176,153],[183,155],[192,153],[197,151],[204,157],[215,166]];
function foldedRidge(x,y) {
  if(x<128 || x>215 || y<92 || y>173) return 0;
  let j=1;
  while(fold[j][0]<x) j++;
  const [a,b]=fold[j-1],[c,d]=fold[j];
  const south=b+(x-a)*(d-b)/(c-a)+.48*Math.sin(2.3*x)+.24*Math.sin(4.7*x);
  const rise=south-y;
  const margin=smoothstep(x,128,155)*(1-smoothstep(x,194,215));
  return margin*smoothstep(rise,-1.25,.55)*Math.exp(-Math.max(0,rise)/12);
}

export async function makeAtlas(land,source,random,wrap=false) {
  const relief=new Uint8Array(width*height);
  // Each longitude is shared by every row. Keep the intermediates in
  // double precision so the printed texture lands on the same source pixel.
  const east=new Float64Array(width),front=new Float64Array(width);
  for(let i=0;i<width;i++) {
    const lon=((i+.5)/width-.5)*2*pi-bearing;
    east[i]=Math.sin(lon);
    front[i]=Math.cos(lon);
  }
  let sinLat,cosLat;
  // Match the raised lip of the cut paper to the visible coastline. Recover
  // local fibres from luminance differences, not the broad lighting gradient.
  const {pixels,n}=source ?? {};
  const texture=wrap && paperGrain(source);
  for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
    // Yield between strips so the cross-page glider keeps responding while
    // the next chapter prepares its two million height samples.
    if(wrap && typeof document!=="undefined" && !i && j && j%32===0) {
      if(globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(!i) {
      const lat=(.5-(j+.5)/height)*pi;
      sinLat=Math.sin(lat);
      cosLat=Math.cos(lat);
    }
    const k=j*width+i,b=cosLat*front[i];
    const x=cx+rx*(east[i]*cosLat),y=cy-ry*(sinLat*cosTilt-b*sinTilt);
    const z=sinLat*sinTilt+b*cosTilt;
    const grain=random()-.5;
    let shore=land[k*4+3]/255, fibre=grain*.13;
    let weight=0,print=0;
    if(source && z>.02) {
      const a=4*(Math.floor(y*n/360)*n+Math.floor(x*n/360));
      const red=pixels[a],blue=pixels[a+2];
      // The original trail sweeps up on the eastern side of the sphere.
      const dx=x-52;
      const trail=232-.059*dx-.00112*dx*dx-.000001*dx**3;
      const onRibbon=Math.abs(y-trail)<7 && red>114;
      weight=smoothstep(z,.03,.19);
      if(!onRibbon) {
        const paper=smoothstep(red-blue*.35,58,95);
        // The live globe uses the same coastline source on both sides.
        // Only transfer surface texture from the original print.
        if(!wrap) shore+=weight*(paper-shore);
        const local=(pixels[a-8]+pixels[a+8]+pixels[a-8*n]+pixels[a+8*n])*.25;
        fibre+=clamp((red-local)/90,-.25,.25)*weight*(wrap ? .45*paper*shore : 1);
        if(wrap && paper>.8 && shore>.8) {
          // Keep the creases' larger scale contrast, excluding ocean pixels.
          const l=pixels[a-48],r=pixels[a+48],t=pixels[a-48*n],b=pixels[a+48*n];
          if(Math.min(l,r,t,b)>165) {
            const blurred=(l+r+t+b)*.25;
            print=clamp((red-blurred)/44,-.52,.34)*weight;
          }
        }
      }
    }
    let himalaya=Math.exp(-(((x-184)/32)**2+((y-128)/9)**2))*Math.max(0,z);
    if(wrap) {
      // Mix two differently oriented patches to avoid a mirrored tile grid.
      const pulp=.65*texture[(j&127)*128+(i&127)]+
        .35*texture[((i+j)&127)*128+((j-i)&127)];
      const crease=z>0 ? foldedRidge(x,y) : 0;
      himalaya=.38*himalaya+.86*crease;
      fibre=shore*(.65*fibre+.18*pulp+.16*print);
      land[4*k]=land[4*k+3];
      land[4*k+2]=128+112*pulp+86*print+38*grain;
      land[4*k+3]=128+120*fibre;
    }
    relief[k]=clamp(12+shore*(117+93*himalaya)+fibre*71,0,255);
  }
  return relief;
}

// Match the live sphere's vertex order, UV seam and polar caps. Write the
// final GPU buffers directly so the worker can transfer them without copying.
export function earthGrid() {
  const columns=512,rows=256,stride=columns+1,radius=128.5;
  const count=stride*(rows+1);
  const position=new Float32Array(3*count),normal=new Float32Array(3*count);
  const uv=new Float32Array(2*count),index=new Uint32Array(6*columns*(rows-1));
  const xs=new Float64Array(stride),zs=new Float64Array(stride);
  for(let i=0;i<=columns;i++) {
    const angle=i/columns*(2*pi);
    xs[i]=-radius*Math.cos(angle);
    zs[i]=radius*Math.sin(angle);
  }
  let p=0;
  for(let j=0;j<=rows;j++) {
    const v=j/rows,span=Math.sin(v*pi),y=radius*Math.cos(v*pi);
    const shift=j===0 ? .5/columns : j===rows ? -.5/columns : 0;
    for(let i=0;i<=columns;i++) {
      const k=j*stride+i,x=xs[i]*span,z=zs[i]*span;
      const inverse=1/Math.sqrt(x*x+y*y+z*z);
      position[3*k]=x; position[3*k+1]=y; position[3*k+2]=z;
      normal[3*k]=x*inverse; normal[3*k+1]=y*inverse; normal[3*k+2]=z*inverse;
      uv[2*k]=i/columns+shift; uv[2*k+1]=1-v;
      if(j===rows || i===columns) continue;
      if(j>0) {
        index[p++]=k+1; index[p++]=k; index[p++]=k+stride+1;
      }
      if(j<rows-1) {
        index[p++]=k; index[p++]=k+stride; index[p++]=k+stride+1;
      }
    }
  }
  return {position,normal,uv,index};
}

async function generateAtlas(land,source) {
  let seed=34273;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const heights=await makeAtlas(land,source,random,true);
  for(let i=0;i<heights.length;i++) land[4*i+1]=heights[i];
  return {pixels:new Uint8Array(land.buffer),...earthGrid()};
}

// Use the same versioned module and deterministic generator on both threads.
// Decode on the page so the canvas colour and coastline rasterization match.
if(typeof DedicatedWorkerGlobalScope!=="undefined" && self instanceof DedicatedWorkerGlobalScope) {
  self.onmessage=async ({data})=>{
    try {
      const surface=await generateAtlas(data.land,data.source);
      self.postMessage(surface,Object.values(surface).map(view=>view.buffer));
    } catch {
      self.postMessage(null);
    }
  };
}

export async function rotatingSurface(loadInputs) {
  const [land,reference]=await loadInputs();
  const source=reference && {n:reference.n,pixels:reference.pixels};
  if(typeof Worker==="undefined") return generateAtlas(land,source);
  let worker;
  try {
    worker=new Worker(import.meta.url,{type:"module",name:"Flyn globe atlas"});
    const atlas=await new Promise((resolve,reject)=>{
      worker.onmessage=event=>resolve(event.data);
      worker.onerror=worker.onmessageerror=reject;
      worker.postMessage({land,source},source?[land.buffer,source.pixels.buffer]:[land.buffer]);
    });
    if(atlas) return atlas;
  } catch {
    // Older browsers and restricted contexts may disallow module workers.
  } finally {
    worker?.terminate();
  }
  if(land.byteLength) return generateAtlas(land,source);
  // The worker took ownership of the buffers before it failed.
  return generateAtlas(...await loadInputs());
}
