import * as T from "../assets/vendor/three/three.module.min.js";
import { centralGeometry, lens } from "./central-model.js?v=31f416214132";

const {width,height,horizon,focal}=lens;
const near=45,far=focal*6;
const clamp=T.MathUtils.clamp;
// Reserve the near edge for vertical camera travel and wave displacement.
const lastRipple=984;

// Off-axis projection keeps all the verticals parallel. Crop the original
// gate, rather than stretching the IFC crown out of a phone or a wide screen.
export function harbourGate(w,h,copyBottom=0,wide=w/h>1.15) {
  const aspect=w/h;
  if(wide) {
    const span=Math.max(837,1490/aspect);
    return [23,Math.min(116-.06*span,777-.805*span,lastRipple-span),1490,span];
  }
  // Keep a margin below the last visible ripple, even at maximum tilt.
  // Extend the gate above the sky if translated text needs more space.
  const summit=clamp(copyBottom/h+.055,.32,.67);
  const span=Math.max(700/aspect,Math.min(661/(.84-summit),(lastRipple-116)/(1-summit)));
  const view=Math.min(1490,span*aspect);
  return [clamp(1124-view*.76,23,1513-view),Math.min(777-.84*span,lastRipple-span),view,span];
}

function cameraForPhoto() {
  return new T.PerspectiveCamera(360/Math.PI*Math.atan(height/(2*focal)),width/height,near,far);
}
export function frameCamera(camera,[left,top,w,h],dx=0,dy=0) {
  // Translate the eye along the quay and keep the mid-distance offices
  // nearly stationary. The relative travel comes from actual vertex depth.
  camera.position.set(dx,dy,0);
  camera.rotation.set(0,0,0);
  camera.setViewOffset(width,height,left-dx/1.38,top+height/2-horizon+dy/1.38,w,h);
  camera.updateMatrixWorld();
}

const vertex=`
  varying vec3 source;
  uniform float time;
  void main(){
    source=position;
    vec3 p=position;
    #ifdef WATER
      float wave=sin(.11*p.x+.04*p.z+time*1.22)-sin(.11*p.x+.04*p.z);
      p.y+=.047*wave+.024*(cos(.17*p.z-time*1.7)-cos(.17*p.z));
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`;

const fragment=`
  varying vec3 source;
  uniform sampler2D photograph,depthMap;
  uniform vec2 viewport,clipRange,travel;
  uniform float time,horizon,focal;

  // Depth was recorded once from the calibrated eye. When a facade, a
  // roof or a boat moves off a texel, do not project its old outline on
  // the newly exposed part of the hill, water or sky behind it.
  float rangeAt(vec2 px){
    vec2 uv=px/viewport;
    float z=texture2D(depthMap,vec2(uv.x,1.-uv.y)).x;
    return clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,z);
  }
  vec2 reveal(vec2 px,float d){
    float z=rangeAt(px);
    #ifdef WATER
      float edge=.11;
    #else
      float edge=.032;
    #endif
    vec2 dir=normalize(travel+vec2(.0001,-.0002));
    float limit=d*(1.-edge);
    #if defined(SKY) || defined(HILL)
      // Cover the antialiased fringe just outside the traced roof edge.
      float margin=min(length(travel)*.56,3.);
      if(z>limit && rangeAt(px-dir*margin)>limit) return px;
    #else
      if(z>limit) return px;
    #endif
    #if defined(WATER) || defined(CITY)
      // Extend the adjacent strip of open water horizontally, retaining
      // the frequency of ripples and pier lights behind the ferries.
      if(z<focal*.6 && px.y>750.) {
        vec2 bounds=px.x<450. ? vec2(151.,319.) : px.x<900. ? vec2(662.,741.) : vec2(1122.,1240.);
        float side=px.x<.5*(bounds.x+bounds.y) ? bounds.x : bounds.y;
        return vec2(2.*side-px.x,px.y);
      }
    #endif
    for(int i=1;i<=12;i++){
      vec2 probe=px+dir*(float(i)*1.35);
      if(rangeAt(probe)>=limit) return probe+dir*3.8;
    }
    return px;
  }
  float hash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  void main(){
    // Perspective-correct local position reprojects the source ray on
    // each individual surface, including the non-planar roofs and sea.
    float distanceToEye=-source.z;
    vec2 pixel=vec2(.5*viewport.x,horizon)+vec2(source.x,-source.y)*focal/distanceToEye;
    vec2 px=reveal(pixel,distanceToEye);
    #ifdef WATER
      float t=smoothstep(774.,1010.,px.y);
      float a=px.x*.055+px.y*.74;
      float b=px.x*.11-px.y*1.33;
      px+=vec2((sin(a+time*1.18)-sin(a))*.88,(sin(b-time*1.63)-sin(b))*.47)*(.23+.77*t);
    #endif
    vec2 uv=px/viewport;
    // Use the original ray derivatives so edges of repaired areas
    // cannot select an unrelated, blurry mip level.
    vec3 col=textureGrad(photograph,uv,dFdx(pixel)/viewport,dFdy(pixel)/viewport).rgb;
    #ifdef SKY
      // The portrait gate opens above the top row. Extend only sky,
      // softening the cloud detail into deep blue at higher elevations.
      if(px.y<0.) {
        float v=clamp(-px.y/500.,0.,1.);
        col=mix(texture2D(photograph,vec2(uv.x,-uv.y*.38),v*5.).rgb,
          mix(vec3(.20,.34,.54),vec3(.04,.145,.29),uv.x),smoothstep(0.,.93,v));
      }
    #endif
    #ifdef CITY
      vec2 cell=floor(px/vec2(4.,5.));
      float seed=hash(cell);
      float phase=seed*39.;
      float light=smoothstep(.48,.91,max(col.r,col.g))*smoothstep(.47,.9,hash(cell.yx+7.4));
      col+=vec3(1.,.84,.56)*light*.15*(sin(phase+time*(.42+seed)) - sin(phase));
    #endif
    #ifdef WATER
      float sparkle=sin(time*1.48+a+b)-sin(a+b);
      col+=.054*sparkle*smoothstep(.19,.68,col.r);
    #endif
    gl_FragColor=vec4(col,1.);
  }`;

// The texture is already encoded for the display. The fragment shader
// samples it once in that same space, with no tone mapping or relighting.
export function createHarbour(renderer,image) {
  const scene=new T.Scene(),camera=cameraForPhoto();
  const photo=new T.Texture(image);
  photo.flipY=false;
  photo.wrapS=photo.wrapT=T.MirroredRepeatWrapping;
  photo.needsUpdate=true;
  const coverage=new T.WebGLRenderTarget(width,height,{
    depthTexture:new T.DepthTexture(width,height),minFilter:T.NearestFilter,magFilter:T.NearestFilter,
  });
  const travel=new T.Vector2();
  const uniforms={
    photograph:{value:photo},depthMap:{value:coverage.depthTexture},time:{value:0},travel:{value:travel},
    viewport:{value:new T.Vector2(width,height)},clipRange:{value:new T.Vector2(near,far)},
    horizon:{value:horizon},focal:{value:focal},
  };
  const materials=new Map(),boats=[];
  for(const geometry of centralGeometry()) {
    const kind=geometry.userData.kind;
    if(!materials.has(kind)) materials.set(kind,new T.ShaderMaterial({
      uniforms,defines:{[kind.toUpperCase()]:1},side:T.DoubleSide,
      vertexShader:vertex,fragmentShader:fragment,
    }));
    const mesh=new T.Mesh(geometry,materials.get(kind));
    mesh.name=geometry.name;
    // Reject hidden hillside and sky fragments before sampling the depth
    // atlas. This is particularly useful on high-density mobile displays.
    mesh.renderOrder=-scene.children.length;
    if(kind==="boat") boats.push(mesh);
    scene.add(mesh);
  }
  const sky=scene.getObjectByName("Sky");
  const plain=new T.MeshStandardMaterial({color:0xe3e8ec,roughness:.86,side:T.DoubleSide});
  const sun=new T.DirectionalLight(0xffedcf,2.25);
  sun.position.set(-3,4,2);
  scene.add(sun,new T.HemisphereLight(0xdbedf9,0xb4bac6,1.34));
  const original=[0,0,width,height];
  function calibrate() {
    frameCamera(camera,original);
    for(const boat of boats) boat.position.set(0,0,0);
    const prior=renderer.getRenderTarget();
    const depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});
    scene.overrideMaterial=depth;
    sky.visible=true;
    renderer.setRenderTarget(coverage);
    renderer.render(scene,camera);
    renderer.setRenderTarget(prior);
    scene.overrideMaterial=null;
    depth.dispose();
  }
  calibrate();

  function render(gate=original,x=0,y=0,time=0,clay=false,overview=false) {
    const dx=x*8,dy=-y*1.8;
    frameCamera(camera,gate,dx,dy);
    travel.set(dx,-dy);
    uniforms.time.value=time;
    for(const [i,boat] of boats.entries()) {
      const k=boat.geometry.userData.depth;
      const phase=i*2.18;
      boat.position.set(k*2.1*(Math.sin(time*.38+phase)-Math.sin(phase)),k*.67*Math.sin(time*(1+i*.13)),0);
    }
    scene.overrideMaterial=clay?plain:null;
    scene.background=clay?new T.Color(0x7a91ae):null;
    sky.visible=!clay;
    if(overview) {
      camera.clearViewOffset();
      camera.position.set(1280,1650,900);
      camera.lookAt(0,145,-focal*1.27);
    }
    renderer.render(scene,camera);
  }
  function dispose() {
    for(const mesh of scene.children) mesh.geometry?.dispose();
    for(const material of materials.values()) material.dispose();
    coverage.dispose();
    plain.dispose();
    photo.dispose();
  }
  return {scene,camera,render,calibrate,dispose};
}

export function mountHarbour(stage,image,reduced,viewport,input) {
  const renderer=new T.WebGLRenderer({powerPreference:"low-power",alpha:false});
  const canvas=renderer.domElement,gl=renderer.getContext();
  const model=createHarbour(renderer,image);
  const copy=stage.closest("#hk").querySelector(".copy");
  let visible=false,dirty=true,gate,frame=0,last=0,time=0,x=0,y=0,fence;
  function resize() {
    const box=stage.getBoundingClientRect();
    const text=copy.getBoundingClientRect();
    gate=harbourGate(box.width,box.height,text.bottom-box.top,text.right<box.width*.56);
    const ratio=Math.min(devicePixelRatio,2,Math.sqrt(2350000/(box.width*box.height)));
    renderer.setSize(Math.round(box.width*ratio),Math.round(box.height*ratio),false);
    dirty=false;
  }
  function draw(now) {
    if(!visible || document.hidden || gl.isContextLost()) return;
    const quiet=reduced.matches;
    if(!quiet) frame=requestAnimationFrame(draw);
    if(!quiet && last && now-last<32) return;
    if(fence) {
      if(!quiet && gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence=null;
    }
    if(dirty) resize();
    const dt=last?Math.min(.1,(now-last)/1000):0;
    last=now;
    const [tx,ty]=input(),follow=1-Math.exp(-dt*6);
    x=quiet ? 0 : x+(tx-x)*follow;
    y=quiet ? 0 : y+(ty-y)*follow;
    if(!quiet) time+=dt;
    model.render(gate,x,y,quiet?0:time);
    if(!canvas.isConnected) stage.append(canvas);
    image.hidden=true;
    if(!quiet) fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  }
  function resume() {
    cancelAnimationFrame(frame);
    last=0;
    if(visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  const resizeObserver=new ResizeObserver(()=>{
    dirty=true;
    if(visible && reduced.matches) {
      cancelAnimationFrame(frame);
      draw(performance.now());
    } else resume();
  });
  resizeObserver.observe(stage);
  resizeObserver.observe(copy);
  new IntersectionObserver(entries=>{
    // Rotation and scroll snap can enqueue a leave and re-entry together.
    // Only the last observation describes the frame we are about to draw.
    visible=entries.at(-1).isIntersecting;
    stage.classList.toggle("playing",visible);
    resume();
  },viewport).observe(stage);
  canvas.addEventListener("webglcontextlost",()=>{
    image.hidden=false;
    canvas.hidden=true;
    fence=null;
    cancelAnimationFrame(frame);
  });
  canvas.addEventListener("webglcontextrestored",()=>{
    model.calibrate();
    canvas.hidden=false;
    resume();
  });
  document.addEventListener("visibilitychange",resume);
  reduced.addEventListener("change",resume);
}
