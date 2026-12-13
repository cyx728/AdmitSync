import { takeSkyBitmap } from "./sky-texture.js?v=848ff9756a18";
import * as T from "../assets/vendor/three/three.module.min.js";

// Share the same light weights between the distant sky and the moving bank.
// The original vertex colours and the cloud plate remain the daytime view.
export function skyLighting(scene,shader,width,height) {
  shader.uniforms.duskLight=scene.userData.duskLight;
  shader.uniforms.skySize={value:new T.Vector2(width,height)};
  shader.fragmentShader=`
    uniform vec2 duskLight,skySize;
    float starSeed(vec2 p) { return fract(sin(dot(p,vec2(123.34,456.21)))*43758.54); }
  `+shader.fragmentShader.replace("#include <colorspace_fragment>",`
    #include <colorspace_fragment>
    if(duskLight.x+duskLight.y>0.) {
      vec2 uv=gl_FragCoord.xy/skySize;
      vec2 metric=vec2(skySize.x/skySize.y,1.);
      float h=clamp(uv.y,0.,1.);
      vec2 sun=(uv-vec2(skySize.x<skySize.y ? .864 : .79,.372))*metric;
      float r=length(sun);
      vec3 sunset=mix(vec3(1.,.56,.37),vec3(.94,.56,.59),smoothstep(.25,.55,h));
      sunset=mix(sunset,vec3(.20,.22,.42),smoothstep(.40,.97,h));
      sunset+=vec3(.25,.34,.26)*exp(-r*5.)+vec3(.2,.3,.41)*(1.-smoothstep(.030,.033,r));

      vec3 night=mix(vec3(.22,.36,.59),vec3(.018,.044,.143),smoothstep(.13,.89,h));
      vec2 moon=(uv-vec2(.795,.62))*metric;
      float m=length(moon);
      night+=vec3(.32,.42,.56)*(exp(-m*13.)*.52+exp(-m*48.)*.48);
      night+=vec3(.82,.83,.78)*(1.-smoothstep(.018,.0196,m));
      vec2 grid=gl_FragCoord.xy/23.;
      float seed=starSeed(floor(grid));
      float star=length(fract(grid)-vec2(.15+.7*fract(63.*seed),.15+.7*fract(seed*93.)));
      night+=smoothstep(.86,1.,seed)*smoothstep(.32,.66,h)*(1.-smoothstep(.002,.068,star))*.84;
      gl_FragColor.rgb=gl_FragColor.rgb*(1.-duskLight.x-duskLight.y)+sunset*duskLight.x+night*duskLight.y;
    }
  `);
}

function vapourTrail(s) {
  const mobile=s.key==="plane-mobile";
  const trail=mobile ? [[54,262,67],[19,267,0],[8,260,-25],[14,248,-42],[53,235,-80]] :
    [[-4,226,-82],[47,222,-55],[163,257,10],[228,262,98]];
  const wakeTime={value:0},wakeFade={value:1};
  Object.assign(s.scene.userData,{wakeTime,wakeFade});
  for(let i=0;i<12;i++) {
    const path=trail.map(([x,y,z],j)=>[x,y+(s.random()-.5)*(j===0?10:5),z+i*.3]);
    const mist=new T.ShaderMaterial({
      defines:{PORTRAIT:mobile?1:0},
      transparent:true,depthWrite:false,
      uniforms:{wakeTime,wakeFade,seed:{value:i*2.4},strength:{value:i ? .074 : .38},
        amplitude:{value:mobile ? .55 : 1}},
      vertexShader:`
        uniform float wakeTime,seed,strength,amplitude;
        varying float density;
        void main() {
          // Tube UVs run toward the aircraft. Carry each ripple away from
          // the tail and let the outer filaments disperse as they age.
          float age=1.-uv.x;
          float phase=age*9.-wakeTime*1.65;
          float swell=smoothstep(0.,.72,age);
          float eddy=sin(phase*1.87+seed+.6*sin(phase*.72));
          float loose=amplitude*swell;
          vec3 p=position;
          p.y+=loose*(2.6*sin(phase)+.85*sin(phase*1.43+.7)+1.5*eddy);
          p.x+=loose*.8*cos(phase+seed);
          density=strength*(1.-swell*(.28+.16*sin(phase*2.)+.12*eddy));
          #if PORTRAIT
            // The loop ends inside the portrait crop, in open sky.
            density*=1.-smoothstep(.68,1.,age);
          #endif
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float wakeFade;
        varying float density;
        void main() {
          gl_FragColor=vec4(vec3(1.),density*wakeFade);
        }`
    });
    s.pipe("Vapour trail",path,i?1.1:.65,60,mist);
  }
}

async function cloudTexture(path) {
  const bitmap=await takeSkyBitmap(path.href);
  if(!bitmap) return new T.TextureLoader().loadAsync(path.href);
  const texture=new T.Texture(bitmap);
  texture.needsUpdate=true;
  texture.addEventListener("dispose",()=>bitmap.close());
  return texture;
}

// Advect a high-resolution cloud plate in two dimensions. The upper cutoff
// follows the original folds so the old aircraft never moves with the cloud bank.
export async function cloudBank(s) {
  const path=new URL("../assets/images/home/"+s.key+".webp",import.meta.url);
  const pending=cloudTexture(path);
  vapourTrail(s);
  const plate={value:null};
  const time={value:0},driftTime={value:0},detail={value:1};
  const material=new T.ShaderMaterial({
    defines:{PORTRAIT:s.key==="plane-mobile"?1:0},
    transparent:true,depthWrite:false,
    uniforms:{plate,time,driftTime,detail,duskLight:s.scene.userData.duskLight},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D plate;
      uniform vec2 duskLight;
      uniform float time,driftTime,detail;
      varying vec2 st;
      float noise2(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 v=dot(i,vec2(1.,71.))+vec4(0.,1.,71.,72.);
        vec4 h=fract(sin(v)*4375.545);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)-.5;
      }
      float skyline(float x) {
        #if PORTRAIT
          // Leave the lower fold and the vapour loop above the plate.
          return .245+.081*smoothstep(.52,.79,x);
        #else
          float keel=.067*(1.-smoothstep(.014,.092,abs(x-.368)));
          return .242-keel+.103*(1.-smoothstep(.056,.249,x))+.124*smoothstep(.59,.79,x);
        #endif
      }
      // The two ends of the cloud bank overlap briefly. A soft, irregular
      // join travels with the wind, avoiding mirrored edges or a visible reset.
      vec3 drift(vec2 q,float travel,float seam) {
        const float period=.84;
        vec2 p=vec2(mod(q.x+travel,period),q.y);
        // Explicit LOD avoids a false, very coarse mip at the wrap boundary.
        vec3 incoming=textureLod(plate,p,0.).rgb;
        if(p.x>=.16) return incoming;
        vec3 outgoing=textureLod(plate,p+vec2(period,0.),0.).rgb;
        float blend=smoothstep(.02,.14,p.x+.036*seam);
        return mix(outgoing,incoming,blend);
      }
      void main() {
        vec2 uv=st*vec2(1.,.41);
        if(detail<.01) discard;
        #if PORTRAIT
          vec2 metric=vec2(.565,1.);
          float speed=.055;
        #else
          vec2 metric=vec2(1.777,1.);
          float speed=.036;
        #endif
        float t=time;
        if(uv.y>.38) discard;
        float travel=driftTime*speed;
        float start=smoothstep(0.,.85,t);
        vec2 p=uv*metric;
        // Coherent convection at three scales: lift a bank, curl the edge,
        // then move the fine wisps at the boundary of the sunlit cloud.
        vec2 flow=p+vec2(.022,-.008)*t;
        float rise=noise2(flow*6.);
        float curl=noise2(flow*15.+vec2(.13*t,rise));
        float wisp=noise2(p*44.+vec2(.71,-.28)*t+curl);
        vec2 warp=vec2(.018*curl+.004*wisp,
                       .031*rise+.009*curl+.0025*wisp)*start;
        // Keep the distant skyline near the horizon. The sample-space
        // silhouette strips the original aircraft even during a strong gust.
        vec2 farUV=uv+warp/metric;
        farUV.x+=(.023*sin(.68*driftTime)+.009*sin(1.14*driftTime))/metric.x;
        float cap=skyline(farUV.x);
        float fade=(1.-smoothstep(cap-.032,cap,farUV.y))*(1.-smoothstep(.355,.38,uv.y));
        vec3 cloud=textureLod(plate,farUV,0.).rgb;
        // Suppress the blue margin of the source plate without losing the
        // silver lining or the deeper blue shadows underneath the clouds.
        float rim=smoothstep(.0,.18,cloud.r-.16*cloud.b);
        fade*=mix(1.,rim,smoothstep(.172,.277,uv.y));
        // Pass distinct cloud fronts over the distant layer. The foreground
        // is confined below the lowest part of the source aircraft.
        float border=rise*.035+curl*.017+wisp*.005;
        if(uv.y<.169 && start>0.) {
          float seam=noise2(vec2(uv.y*31.,t*.13));
          vec2 mid=uv+warp*.65/metric;
          mid.y=clamp(mid.y,.0,.165);
          vec3 middle=drift(mid,travel*.46,seam);
          float cover=1.-smoothstep(.093,.167,uv.y+border-.025*middle.r);
          cover*=1.-smoothstep(.147,.169,uv.y);
          cloud=mix(cloud,middle,cover*start);
          vec2 nearUV=uv+vec2(-.008*curl,.007*wisp-.018*rise)/metric;
          nearUV.y=abs(nearUV.y);
          vec3 front=drift(nearUV,travel,-seam);
          float edge=uv.y+.8*border-.041*front.r;
          cloud=mix(cloud,front,(1.-smoothstep(.028,.087,edge))*start);
        }
        // Filtered highlights and cool, moving self-shadow on the lee side.
        float light=start*(.12*rise+.068*curl+.022*wisp);
        cloud*=1.+light*vec3(1.25,1.,.63);
        gl_FragColor=vec4(cloud,fade);
        #include <colorspace_fragment>
        vec3 day=gl_FragColor.rgb;
        float lit=smoothstep(.15,1.,day.r*.72+day.g*.28+light*.54);
        gl_FragColor.a*=1.-duskLight.x*smoothstep(.175,.285,uv.y)*(1.-lit);
        float warmth=exp(-abs(uv.x-.79)*4.);
        vec3 dusk=mix(vec3(.36,.27,.47),vec3(1.,.70,.56),lit)
                    +warmth*lit*vec3(.17,.19,.12);
        vec3 night=mix(vec3(.045,.09,.20),vec3(.34,.48,.72),lit)
                    +warmth*lit*lit*vec3(.12,.14,.15);
        gl_FragColor.rgb=day*(1.-duskLight.x-duskLight.y)+dusk*duskLight.x+night*duskLight.y;
      }`
  });
  const layer=s.add("Cloud bank",new T.PlaneGeometry(s.width,s.height*.41),
    s.width/2,s.height*.795,-260,material);
  layer.renderOrder=-1;
  layer.castShadow=layer.receiveShadow=false;
  // Start linking all three sky programs while the plate is decoding.
  // The sampler uniform can be assigned after linking, before the first draw.
  s.prepare?.(s.scene,s.camera);
  const map=await pending;
  map.colorSpace=T.SRGBColorSpace;
  // All cloud samples explicitly read level zero, including at the seam.
  map.generateMipmaps=false;
  map.minFilter=T.LinearFilter;
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  plate.value=map;
  material.addEventListener("dispose",()=>map.dispose());
  Object.assign(s.scene.userData,{cloudTime:time,driftTime,detail});
}
