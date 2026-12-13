import * as T from "../assets/vendor/three/three.module.min.js";

import { width, height, rx, ry, cx, cy, tilt, bearing, direction, makeAtlas, rotatingSurface } from "./earth-atlas.js?v=c3bc5623ef5b";

const pi=Math.PI;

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

function raster(bytes,format) {
  const map=new T.DataTexture(bytes,width,height,format);
  map.wrapS=T.RepeatWrapping;
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// The comparison page below deliberately retains the old frontal projection.
// For a rotating sphere neither the studio lighting nor the old orbit can be
// printed on the surface. Pack the coastline, relief and fibres in one atlas.
function loadInputs() {
  return Promise.all([landMask(),paperReference().catch(()=>null)]);
}

export async function rotatingEarth() {
  const {pixels,position,normal,uv,index}=await rotatingSurface(loadInputs);
  const atlas=raster(pixels,T.RGBAFormat);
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
  const grid=new T.BufferGeometry();
  grid.setIndex(new T.BufferAttribute(index,1));
  grid.setAttribute("position",new T.BufferAttribute(position,3));
  grid.setAttribute("normal",new T.BufferAttribute(normal,3));
  grid.setAttribute("uv",new T.BufferAttribute(uv,2));
  const sphere=new T.Mesh(grid,paper);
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
  const [land,source]=await loadInputs();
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
