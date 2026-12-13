import * as T from "../assets/vendor/three/three.module.min.js";

function texture(data,nx,ny,nz,format) {
  const map=new T.Data3DTexture(data,nx,ny,nz);
  map.format=format;
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Voxelize the cumulus lobes in world space. R holds optical density, G holds
// incident light integrated along a slanted path from the top of the bank.
function densityField(width,height,puffs) {
  const nx=Math.round(width*.66),ny=104,nz=96;
  const grid=new Uint8Array(nx*ny*nz*2);
  const sx=nx/width,sy=ny/(height*.48),sz=nz/300;
  for(const [x,y,z,r] of puffs) {
    const cx=x*sx,cy=(height-y)*sy,cz=(300+z)*sz;
    const rx=sx*r,ry=sy*r*.84,rz=sz*r*1.32;
    for(let k=Math.max(0,Math.floor(cz-rz));k<=Math.min(nz-1,cz+rz);k++) {
      const dz=((k-cz)/rz)**2;
      for(let j=Math.max(0,Math.floor(cy-ry));j<=Math.min(ny-1,cy+ry);j++) {
        const yz=dz+((j-cy)/ry)**2;
        if(yz>1) continue;
        for(let i=Math.max(0,Math.floor(cx-rx));i<=Math.min(nx-1,cx+rx);i++) {
          const d=1-yz-((i-cx)/rx)**2;
          const index=2*(i+nx*(j+k*ny));
          grid[index]=Math.max(grid[index],Math.min(255,d*410));
        }
      }
    }
  }
  const stride=nx*2;
  for(let k=0;k<nz;k++) {
    for(let j=ny-1;j>=0;j--) for(let i=0;i<nx;i++) {
      const p=2*i+stride*(j+k*ny);
      const up=p+stride;
      const above=j===ny-1 ? 255 : .55*grid[up+1]+.45*grid[up+(i>0?-1:1)];
      grid[p+1]=Math.max(0,above*(1-grid[p]*.00081));
    }
  }
  return texture(grid,nx,ny,nz,T.RGFormat);
}

export async function cloudVolume(s,puffs) {
  const {width:w,height:h}=s;
  const field=densityField(w,h,puffs);
  const noise=texture(Uint8Array.from({length:64**3},()=>255*s.random()),64,64,64,T.RedFormat);
  noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;
  const size=new T.Vector3(w,h*.48,300);
  // The lower edge of the artwork supplies optical detail for the cloud
  // banks only. It never replaces ray integration or the sky above them.
  const detail={value:0};
  let lightMap=null;
  try {
    lightMap=await new T.TextureLoader().loadAsync(new URL("../assets/images/home/"+s.key+".webp",import.meta.url).href);
    lightMap.colorSpace=T.SRGBColorSpace;
    detail.value=1;
    s.scene.userData.detail=detail;
  } catch {
    // Full procedural lighting if the optional detail texture is missing.
  }
  const material=new T.ShaderMaterial({
    defines:{PORTRAIT:s.key==="plane-mobile"?1:0},
    transparent:true,depthWrite:false,
    uniforms:{cloudDetail:detail,lightMap:{value:lightMap},field:{value:field},noiseMap:{value:noise},size:{value:size},time:{value:0}},
    vertexShader:`
      varying vec3 entry;
      varying vec3 ray;
      uniform vec3 size;
      void main(){
        entry=position/size+.5;
        ray=-vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z)/size;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      precision highp sampler3D;
      uniform sampler3D field,noiseMap;
      uniform vec3 size;
      uniform float time,cloudDetail;
      uniform sampler2D lightMap;
      varying vec3 entry;
      varying vec3 ray;
      float turbulence(vec3 p){
        return texture(noiseMap,p).r*.55+texture(noiseMap,p*2.21).r*.29+
               texture(noiseMap,p*4.63).r*.16-.5;
      }
      void main(){
        float jitter=.35+.3*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        vec3 origin=entry;
        vec3 wind=vec3(-time*1.65,time*.25,time*.17);
        vec3 warp=vec3(8.*sin(time*.18+entry.x*5.),2.*cos(time*.21+entry.x*21.),0.);
        vec4 sum=vec4(0.);
        vec2 uv=entry.xy*vec2(1.,.48);
        // Slow advection with a small shear near the top of the cloud bank.
        vec2 flow=vec2(5.*sin(time*.19+uv.y*4.)-5.*sin(uv.y*4.),
                      1.3*(sin(time*.29+uv.x*14.)-sin(uv.x*14.)));
        vec2 coord=uv+flow*vec2(1.,.48)/size.xy;
        #if PORTRAIT
          float cap=.253+.066*smoothstep(.41,.79,coord.x);
        #else
          float cap=.198+.172*smoothstep(.65,.94,coord.x)+.128*(1.-smoothstep(.0,.22,coord.x));
        #endif
        if(cloudDetail>.99 && coord.y>cap+.014) discard;
        float weight=cloudDetail;
        vec3 albedo=texture2D(lightMap,coord).rgb;
        float attenuation=mix(1.,smoothstep(.0,.092,albedo.r),weight);
        attenuation*=1.-cloudDetail*smoothstep(cap-.02,cap+.014,coord.y);
        // Front-to-back transmittance, early exit through dense cloud cores.
        for(int i=0;i<56;i++){
          vec3 q=origin+ray*(float(i)+jitter)*5.5;
          if(q.z<0.||q.x<0.||q.x>1.||sum.a>.994) break;
          vec3 world=q*size;
          vec3 drift=warp+vec3(5.*sin(q.z*11.+time*.29),0.,0.);
          q.xy+=drift.xy/size.xy;
          float curl=texture(noiseMap,(world+wind)/980.).r-.5;
          q.xy+=vec2(.006,.038)*curl;
          vec2 sampleRG=texture(field,q).rg;
          if(sampleRG.r<.002) continue;
          vec3 p=(world+wind)/730.;
          float billow=turbulence(p);
          float wisps=turbulence(p*3.45+billow*.014+wind*.001);
          float density=max(.0,sampleRG.r+billow*.9+wisps*.44-.09)*attenuation;
          float opacity=1.-exp(-density*1.48);
          float sun=clamp(sampleRG.g-.42*billow-.26*wisps+.21*curl,0.,1.);
          float rim=pow(sun,5.)*(1.-density*.4);
          vec3 shade=mix(vec3(.06,.24,.58),vec3(.57,.75,1.),sun);
          vec3 radiance=mix(shade,vec3(1.16,1.13,1.09),smoothstep(.33,.93,sun))+rim*.28;
          radiance=mix(radiance,vec3(.84,.91,1.),.38*pow(1.-q.z,2.));
          radiance=mix(radiance,albedo*(.89+sun*.16+wisps*.13),weight*.92);
          sum+=vec4(radiance,1.)*opacity*(1.-sum.a);
        }
        if(sum.a<.002) discard;
        gl_FragColor=vec4(sum.rgb/sum.a,sum.a);
        #include <colorspace_fragment>
      }`
  });
  const volume=s.add("Sunlit cloud volume",new T.BoxGeometry(...size.toArray()),w/2,h*.76,-150,material);
  volume.castShadow=volume.receiveShadow=false;
  volume.renderOrder=-1;
  material.addEventListener("dispose",()=>{field.dispose();noise.dispose();lightMap?.dispose();});
  s.scene.userData.cloudTime=material.uniforms.time;
}
