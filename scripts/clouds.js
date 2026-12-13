import * as T from "../assets/vendor/three/three.module.min.js";

// Advect a high-resolution cloud plate in two dimensions. The upper cutoff
// follows the original folds so the old aircraft never moves with the cloud bank.
export async function cloudBank(s) {
  const path=new URL("../assets/images/home/"+s.key+".webp",import.meta.url);
  const map=await new T.TextureLoader().loadAsync(path.href);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
  const time={value:0},detail={value:1};
  const material=new T.ShaderMaterial({
    defines:{PORTRAIT:s.key==="plane-mobile"?1:0},
    transparent:true,depthWrite:false,
    uniforms:{plate:{value:map},time,detail},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D plate;
      uniform float time,detail;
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
      void main() {
        vec2 uv=st*vec2(1.,.41);
        if(uv.y>skyline(uv.x)+.034) discard;
        // Distant clouds drift more slowly. Broad swells move the edges while
        // fine turbulence curls the sunlit wisps without blurring their detail.
        float nearBank=1.-smoothstep(.0,.26,uv.y);
        float t=time*.15;
        vec2 p=uv*vec2(13.,10.);
        vec2 shear=vec2(sin(t+p.y*.51)-sin(p.y*.51),cos(t*.78+p.x*.47)-cos(p.x*.47));
        vec2 a=vec2(noise2(p+vec2(t,-t*.31)),noise2(p*1.7+vec2(-t*.3,t*.49)));
        vec2 b=vec2(noise2(p*4.7+vec2(-t,t*.2)),noise2(p*6.3+vec2(t*.7,t*.3)));
        vec2 wind=shear*vec2(.013,.0035)+a*vec2(.011,.005)+b*.0013;
        vec2 q=uv+wind*(.37+nearBank*.92)*smoothstep(0.,.5,t);
        float fade=1.-smoothstep(skyline(q.x)-.028,skyline(q.x),q.y);
        vec3 cloud=texture2D(plate,q).rgb;
        cloud*=1.+.026*a.y+.012*b.x;
        gl_FragColor=vec4(cloud,fade*detail);
        #include <colorspace_fragment>
      }`
  });
  const layer=s.add("Cloud bank",new T.PlaneGeometry(s.width,s.height*.41),
    s.width/2,s.height*.795,-260,material);
  layer.renderOrder=-1;
  layer.castShadow=layer.receiveShadow=false;
  material.addEventListener("dispose",()=>map.dispose());
  Object.assign(s.scene.userData,{cloudTime:time,detail});
}
