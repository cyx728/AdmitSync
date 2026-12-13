import * as T from "../assets/vendor/three/three.module.min.js";

const pi=Math.PI;
const width=2048,height=1024;
const rx=128.5,ry=132,cx=176,cy=174;
const tilt=12*pi/180, bearing=83*pi/180;
const sinTilt=Math.sin(tilt), cosTilt=Math.cos(tilt);

// A full, dateline-wrapped equirectangular atlas. Coastlines also provide the
// land mask for parts hidden by the paper trail or beyond the visible limb.
async function landMask() {
  const response=await fetch(new URL("../assets/images/home/land.json",import.meta.url));
  if(!response.ok) throw new Error("Missing coastlines");
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");
  for(const ring of await response.json()) {
    ctx.beginPath();
    for(const [lon,lat] of ring) ctx.lineTo((lon/360+.5)*width,(.5-lat/180)*height);
    ctx.closePath();
    ctx.fill();
  }
  return ctx.getImageData(0,0,width,height).data;
}

async function paperReference() {
  const image=new Image();
  image.src=new URL("../assets/images/home/earth.webp",import.meta.url).href;
  await image.decode();
  const canvas=document.createElement("canvas");
  const n=canvas.width=canvas.height=image.naturalWidth;
  const ctx=canvas.getContext("2d");
  ctx.drawImage(image,0,0);
  return {image,n,pixels:ctx.getImageData(0,0,n,n).data};
}

function direction(target,u,v) {
  const lon=(u-.5)*2*pi-bearing,lat=(.5-v)*pi;
  const a=Math.sin(lat),b=Math.cos(lat)*Math.cos(lon);
  return target.set(Math.sin(lon)*Math.cos(lat),a*cosTilt-b*sinTilt,a*sinTilt+b*cosTilt);
}

function raster(bytes,format) {
  const map=new T.DataTexture(bytes,width,height,format);
  map.wrapS=T.RepeatWrapping;
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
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
  const margin=T.MathUtils.smoothstep(x,128,155)*(1-T.MathUtils.smoothstep(x,194,215));
  return margin*T.MathUtils.smoothstep(rise,-1.25,.55)*Math.exp(-Math.max(0,rise)/12);
}

async function makeAtlas(land,source,random,wrap=false) {
  const relief=new Uint8Array(width*height);
  const axis=new T.Vector3();
  // Match the raised lip of the cut paper to the visible coastline. Recover
  // local fibres from luminance differences, not the broad lighting gradient.
  const {pixels,n}=source ?? {};
  const texture=wrap && paperGrain(source);
  for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
    // Yield between strips so the cross-page glider keeps responding while
    // the next chapter prepares its two million height samples.
    if(wrap && !i && j && j%32===0) {
      if(globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(resolve=>setTimeout(resolve,0));
    }
    const u=(i+.5)/width,v=(j+.5)/height,k=j*width+i;
    direction(axis,u,v);
    const x=cx+rx*axis.x,y=cy-ry*axis.y;
    const grain=random()-.5;
    let shore=land[k*4+3]/255, fibre=grain*.13;
    let weight=0,print=0;
    if(source && axis.z>.02) {
      const a=4*(Math.floor(y*n/360)*n+Math.floor(x*n/360));
      const red=pixels[a],blue=pixels[a+2];
      // The original trail sweeps up on the eastern side of the sphere.
      const dx=x-52;
      const trail=232-.059*dx-.00112*dx*dx-.000001*dx**3;
      const onRibbon=Math.abs(y-trail)<7 && red>114;
      weight=T.MathUtils.smoothstep(axis.z,.03,.19);
      if(!onRibbon) {
        const paper=T.MathUtils.smoothstep(red-blue*.35,58,95);
        // The live globe uses the same coastline source on both sides.
        // Only transfer surface texture from the original print.
        if(!wrap) shore+=weight*(paper-shore);
        const local=(pixels[a-8]+pixels[a+8]+pixels[a-8*n]+pixels[a+8*n])*.25;
        fibre+=T.MathUtils.clamp((red-local)/90,-.25,.25)*weight*(wrap ? .45*paper*shore : 1);
        if(wrap && paper>.8 && shore>.8) {
          // Keep the creases' larger scale contrast, excluding ocean pixels.
          const l=pixels[a-48],r=pixels[a+48],t=pixels[a-48*n],b=pixels[a+48*n];
          if(Math.min(l,r,t,b)>165) {
            const blurred=(l+r+t+b)*.25;
            print=T.MathUtils.clamp((red-blurred)/44,-.52,.34)*weight;
          }
        }
      }
    }
    let himalaya=Math.exp(-(((x-184)/32)**2+((y-128)/9)**2))*Math.max(0,axis.z);
    if(wrap) {
      // Mix two differently oriented patches to avoid a mirrored tile grid.
      const pulp=.65*texture[(j&127)*128+(i&127)]+
        .35*texture[((i+j)&127)*128+((j-i)&127)];
      const crease=axis.z>0 ? foldedRidge(x,y) : 0;
      himalaya=.38*himalaya+.86*crease;
      fibre=shore*(.65*fibre+.18*pulp+.16*print);
      land[4*k]=land[4*k+3];
      land[4*k+2]=128+112*pulp+86*print+38*grain;
      land[4*k+3]=128+120*fibre;
    }
    relief[k]=T.MathUtils.clamp(12+shore*(117+93*himalaya)+fibre*71,0,255);
  }
  return relief;
}

// The comparison page below deliberately retains the old frontal projection.
// For a rotating sphere neither the studio lighting nor the old orbit can be
// printed on the surface. Pack the coastline, relief and fibres in one atlas.
export async function rotatingEarth() {
  const [land,source]=await Promise.all([landMask(),paperReference().catch(()=>null)]);
  let seed=34273;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const heights=await makeAtlas(land,source,random,true);
  for(let i=0;i<heights.length;i++) land[4*i+1]=heights[i];
  const atlas=raster(new Uint8Array(land.buffer),T.RGBAFormat);
  atlas.generateMipmaps=true;
  atlas.minFilter=T.LinearMipmapLinearFilter;
  const paper=new T.ShaderMaterial({
    uniforms:{atlas:{value:atlas}},
    vertexShader:`
      uniform sampler2D atlas;
      varying vec2 st;
      varying vec3 n,east;
      void main(){
        st=vec2(uv.x,1.-uv.y);
        // Both copies of the seam and all vertices of a pole share a radius.
        // A vertex spans four atlas texels. Integrate the footprint instead
        // of turning individual fibres into spikes along the silhouette.
        float height=textureLod(atlas,st,2.).g;
        if(abs(normal.y)>.99999) height=normal.y>0. ? .047 : .506;
        n=normalMatrix*normal;
        // Keep the original .024 model units per height level on all sides.
        vec3 p=position+normal*(height*255.-12.)*.024;
        east=normalMatrix*vec3(normal.z,0.,-normal.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 st;
      varying vec3 n,east;
      void main(){
        vec3 N=normalize(n);
        vec3 E=normalize(east+vec3(1.e-6,0.,0.));
        vec3 S=cross(E,N);
        vec3 L=normalize(vec3(.66,.79,.52));
        vec4 tex=texture2D(atlas,st);
        float land=smoothstep(.15,.86,tex.r);
        vec2 stepUV=vec2(1./2048.,1./1024.);
        vec2 slope=vec2(texture2D(atlas,st+vec2(stepUV.x,0.)).g-texture2D(atlas,st-vec2(stepUV.x,0.)).g,
          texture2D(atlas,st+vec2(0.,stepUV.y)).g-texture2D(atlas,st-vec2(0.,stepUV.y)).g);
        vec3 normal=normalize(N-(E*slope.x+S*slope.y)*2.65);
        vec2 ray=vec2(dot(E,L),dot(S,L))*stepUV;
        float edge=texture2D(atlas,st+ray*2.).r*.62+texture2D(atlas,st+ray*5.).r*.38;
        float facing=clamp(N.z,0.,1.);
        float light=dot(normal,L);
        float rim=pow(1.-facing,2.6);
        float diffuse=smoothstep(-.65,1.,light);
        vec3 sea=mix(vec3(.012,.058,.27),vec3(.075,.32,.83),diffuse);
        sea+=vec3(.16,.24,.3)*rim;
        sea*=1.-.56*edge;
        float ridgeShadow=max(0.,texture2D(atlas,st+ray*6.).g-tex.g-.055);
        float creases=(tex.b-.5)*.235+(tex.a-.5)*.15;
        vec3 sheet=mix(vec3(.595,.63,.74),vec3(.978,.964,.961),diffuse);
        sheet+=.035*rim+.12*max(0.,tex.g-.5)+creases-.49*ridgeShadow;
        vec3 color=mix(sea,sheet,land);
        color+=(tex.b-.5)*.058;
        gl_FragColor=vec4(color,1.);
      }
    `
  });
  paper.addEventListener("dispose",()=>atlas.dispose());
  const sphere=new T.Mesh(new T.SphereGeometry(128.5,512,256),paper);
  sphere.name="Spinning paper Earth";
  // The north pole leans to the right, with the camera 12 degrees above the
  // equator. Only the final, local Y rotation changes with time.
  sphere.rotation.set(tilt,-pi/2-bearing,-23.44*pi/180,"ZXY");
  return sphere;
}

// Displace a closed ellipsoid along its radius. Duplicate seam vertices share
// the same height and normal, including the two singularities at the poles.
function shell(heights) {
  const w=720,h=360;
  const g=new T.PlaneGeometry(1,1,w,h);
  const {position,uv}=g.attributes;
  const colors=[],p=new T.Vector3();
  const blue=new T.Color(0x0738ac),white=new T.Color(0xfffaf5);
  for(let j=0;j<=h;j++) for(let i=0;i<=w;i++) {
    const k=j*(w+1)+i,u=i/w,v=j/h;
    const col=j===0 || j===h ? 0 : (Math.round(u*width)%width);
    const row=Math.min(height-1,Math.round(v*height));
    const depth=heights[col+row*width];
    direction(p,u,v);
    const lift=(depth-12)*.024*T.MathUtils.smoothstep(Math.abs(p.z),0,.48);
    // Extrude towards the lens on the printed hemisphere, then blend back
    // into radial relief around the meridian opposite the illustration.
    const radial=1-T.MathUtils.smoothstep(p.z,-.3,.01);
    position.setXYZ(k,(rx+radial*lift)*p.x,(ry+radial*lift)*p.y,
      rx*p.z+lift*(1-radial+radial*p.z));
    uv.setXY(k,u,v);
    const shade=T.MathUtils.smoothstep(depth,37,102);
    colors.push(blue.r+(white.r-blue.r)*shade,blue.g+(white.g-blue.g)*shade,blue.b+(white.b-blue.b)*shade);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const normal=g.attributes.normal;
  for(let j=0;j<=h;j++) {
    const a=j*(w+1);
    p.fromBufferAttribute(normal,a).add(new T.Vector3().fromBufferAttribute(normal,a+w)).normalize();
    for(const k of [a,a+w]) normal.setXYZ(k,p.x,p.y,p.z);
  }
  return g;
}

export async function globe(s) {
  const [land,source]=await Promise.all([landMask(),paperReference().catch(()=>null)]);
  const relief=await makeAtlas(land,source,s.random);
  const bumpMap=raster(relief,T.RedFormat);
  const map=new T.Texture(source?.image);
  if(source) map.needsUpdate=true;
  map.colorSpace=T.SRGBColorSpace;
  const detail={value:source?1:0};
  s.scene.userData.detail=detail;
  const material=new T.MeshStandardMaterial({vertexColors:true,bumpMap,bumpScale:.48,roughness:.93,map});
  material.onBeforeCompile=shader=>{
    shader.uniforms.printWeight=detail;
    shader.vertexShader="varying vec3 globePoint;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      globePoint=position;
    `);
    shader.fragmentShader="uniform float printWeight;\nvarying vec3 globePoint;\n"+shader.fragmentShader
      .replace("#include <map_fragment>",`
        vec2 coord=(globePoint.xy+vec2(176.,186.))/360.;
        vec4 paper=texture2D(map,coord);
        paper.a=smoothstep(0.,14.,globePoint.z);
      `)
      .replace("#include <opaque_fragment>",`
        vec3 finish=paper.rgb*(.965+.052*clamp(outgoingLight,0.,1.));
        outgoingLight=mix(outgoingLight,finish,printWeight*paper.a*.982);
        #include <opaque_fragment>
      `);
  };
  material.addEventListener("dispose",()=>bumpMap.dispose());
  s.add("Paper globe",shell(relief),cx,cy,0,material);
}
