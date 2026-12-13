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

function makeAtlas(land,source,random) {
  const relief=new Uint8Array(width*height);
  const axis=new T.Vector3();
  // Match the raised lip of the cut paper to the visible coastline. Recover
  // local fibres from luminance differences, not the broad lighting gradient.
  const {pixels,n}=source ?? {};
  for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
    const u=(i+.5)/width,v=(j+.5)/height,k=j*width+i;
    direction(axis,u,v);
    const x=cx+rx*axis.x,y=cy-ry*axis.y;
    const grain=random()-.5;
    let shore=land[k*4+3]/255, fibre=grain*.13;
    let weight=0;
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
        shore+=weight*(paper-shore);
        const local=(pixels[a-8]+pixels[a+8]+pixels[a-8*n]+pixels[a+8*n])*.25;
        fibre+=T.MathUtils.clamp((red-local)/90,-.25,.25)*weight;
      }
    }
    const himalaya=Math.exp(-(((x-184)/32)**2+((y-128)/9)**2))*Math.max(0,axis.z);
    relief[k]=T.MathUtils.clamp(12+shore*(117+93*himalaya)+fibre*71,0,255);
  }
  return relief;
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
  const relief=makeAtlas(land,source,s.random);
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
