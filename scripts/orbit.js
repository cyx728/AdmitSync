import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel } from "./dioramas.js?v=0ca9f98e8970";
import { rotatingEarth } from "./globe.js?v=09728ce04663";

const tau=2*Math.PI;
export const lapSeconds=5.4;
export const rotationSeconds=48;

// Local +Y is the model's spin axis. Enter the circle on the near left,
// leaving room to glide towards the centre once the full lap is complete.
export function orbitPath(earth) {
  const axis=new T.Vector3(0,1,0).applyQuaternion(earth.quaternion);
  const start=new T.Vector3(axis.y,-axis.x,0);
  if(start.lengthSq()<1e-10) start.set(1,0,0);
  start.setLength(161).applyAxisAngle(axis,T.MathUtils.degToRad(-116));
  const quarter=new T.Vector3().crossVectors(axis,start);
  return {
    length:tau*start.length(),
    getPointAt(u,target=new T.Vector3()) {
      const angle=(u%1)*tau;
      return target.copy(start).multiplyScalar(Math.cos(angle)).addScaledVector(quarter,Math.sin(angle));
    },
    getTangentAt(u,target=new T.Vector3()) {
      const angle=(u%1)*tau;
      return target.copy(quarter).multiplyScalar(Math.cos(angle)).addScaledVector(start,-Math.sin(angle)).normalize();
    },
  };
}

// The camera looks down onto the equator. A tangent exit after one full
// revolution brings the glider to the projected centre, above the surface.
export function flightPath(earth) {
  const circle=orbitPath(earth);
  const join=circle.getPointAt(1);
  const centre=new T.Vector3(0,0,join.length());
  const glide=new T.CubicBezierCurve3(join,
    join.clone().addScaledVector(circle.getTangentAt(1),26),
    centre.clone().add(new T.Vector3(-26,-7,0)),centre);
  const length=circle.length+glide.getLength();
  const lapEnd=circle.length/length;
  return {
    length,lapEnd,
    getPointAt(u,target) {
      return u<=lapEnd ? circle.getPointAt(u/lapEnd,target)
        : glide.getPointAt((u-lapEnd)/(1-lapEnd),target);
    },
    getTangentAt(u,target) {
      return u<=lapEnd ? circle.getTangentAt(u/lapEnd,target)
        : glide.getTangentAt((u-lapEnd)/(1-lapEnd),target);
    },
  };
}

// The desktop and portrait models have different fold angles. Rotate their
// actual keel-to-nose vectors onto local +X before yaw, pitch and roll.
export function orbitPilot(mobile) {
  const plane=flightModel(mobile);
  const keel=plane.getObjectByName("Keel").geometry.attributes.position;
  const forward=new T.Vector3().fromBufferAttribute(keel,1)
    .sub(new T.Vector3().fromBufferAttribute(keel,0)).normalize();
  const trim=new T.Quaternion().setFromUnitVectors(forward,new T.Vector3(1,0,0));
  function aim(tangent,roll=0) {
    plane.rotation.set(roll,-Math.atan2(tangent.z,Math.hypot(tangent.x,tangent.y)),
      Math.atan2(tangent.y,tangent.x),"ZYX");
    plane.quaternion.multiply(trim);
  }
  return {plane,aim};
}

function softShadow() {
  const shadow=new T.Mesh(new T.PlaneGeometry(342,57),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        float d=dot(st,st);
        gl_FragColor=vec4(.055,.14,.29,.58*exp(-d*24.));
      }`
  }));
  shadow.position.set(0,-150,-210);
  return shadow;
}

// A camera-facing ribbon follows half of the actual flight curve. Every
// sample has its own depth, so the planet occludes the receding vapour.
function vapour(curve) {
  const segments=160;
  const geometry=new T.PlaneGeometry(1,1,segments,1);
  const positions=geometry.attributes.position;
  positions.setUsage(T.DynamicDrawUsage);
  const time={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float time;
      void main(){
        float age=st.x;
        float phase=age*26.-time*2.05;
        float swell=smoothstep(.0,.8,age);
        float eddy=sin(1.73*phase+.82*sin(.61*phase));
        float y=2.*st.y-1.-swell*(.165*sin(phase)+.081*eddy);
        float core=exp(-y*y*68.)*(1.-.7*swell);
        float mist=(.16+.09*cos(phase*.85))*exp(-y*y*6.);
        float threads=0.;
        for(int i=0;i<8;i++){
          float seed=float(i)*2.4;
          float offset=.39*sin(seed)+.15*cos(phase*1.43+seed)+.045*sin(phase*4.+seed);
          float dy=y-(.16+swell)*offset;
          threads+=(.10+.067*sin(phase+seed))*exp(-dy*dy*360.);
        }
        float fade=(1.-smoothstep(.66,1.,age))*(1.-.12*swell*eddy);
        float glow=min(1.,core+mist+threads);
        float shade=.44*exp(-pow(abs(y+.23),2.)*12.)*(1.-glow)*(.85+.15*eddy);
        vec3 tint=mix(vec3(.26,.42,.72),vec3(1.),glow/(glow+shade+.001));
        gl_FragColor=vec4(tint,fade*(glow+shade));
      }`
  });
  material.forceSinglePass=true;
  const ribbon=new T.Mesh(geometry,material);
  ribbon.frustumCulled=false;
  ribbon.name="Evolving half-orbit wake";
  const centres=Array.from({length:segments+1},()=>new T.Vector3());
  const tail=new T.Vector3();
  function update(progress,seconds,plane) {
    time.value=seconds;
    tail.set(-.405,-.048,0).applyQuaternion(plane.quaternion)
      .multiplyScalar(plane.scale.x).add(plane.position);
    // Negative samples continue around the equator behind the starting
    // point. Wrapping the entire path would include the final glide twice.
    const start=progress-.405*plane.scale.x/curve.length;
    for(let i=0;i<=segments;i++) {
      const age=i/segments,u=start-age*.59*curve.lapEnd;
      curve.getPointAt(u,centres[i]).lerp(tail,1-T.MathUtils.smoothstep(age,0,.12));
    }
    // Derive the width after attaching the wake to the moving tail so its
    // first few segments stay perpendicular through a bank or tilt.
    for(let i=0;i<=segments;i++) {
      const centre=centres[i],ahead=centres[Math.max(0,i-1)],behind=centres[Math.min(i+1,segments)];
      const dx=ahead.x-behind.x,dy=ahead.y-behind.y;
      const radius=(4.8+i/segments*14)/Math.max(.001,Math.hypot(dx,dy));
      positions.setXYZ(i,centre.x-dy*radius,centre.y+dx*radius,centre.z);
      positions.setXYZ(i+segments+1,centre.x+dy*radius,centre.y-dx*radius,centre.z);
    }
    positions.needsUpdate=true;
  }
  return {ribbon,update};
}

export function orbitMotion() {
  let seconds=0,lap=0;
  return (dt,active,quiet)=>{
    if(!quiet) seconds+=dt;
    if(!active) lap=0;
    else lap=quiet ? 1 : Math.min(1,lap+dt/lapSeconds);
    // Take off as the page moves and ease to rest at the end of the lap.
    return {seconds,progress:lap*(.5+lap*(2-1.5*lap))};
  };
}

async function compose() {
  const earth=await rotatingEarth();
  const initialSpin=earth.rotation.y;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-176,184,174,-186,1,1200);
  camera.position.z=650;
  const curve=flightPath(earth),wake=vapour(curve);
  const pilots=[orbitPilot(false),orbitPilot(true)];
  const planes=pilots.map(pilot=>pilot.plane);
  scene.add(softShadow(),earth,wake.ribbon,...planes);
  const motion=orbitMotion();
  const tangent=new T.Vector3();
  let pitch=0,yaw=0,rest=0;
  function animate(dt,active,shared,mobile,quiet,tx,ty) {
    const {seconds,progress}=motion(dt,active,quiet);
    earth.rotation.y=initialSpin+seconds*tau/rotationSeconds;
    planes[0].visible=shared && !mobile;
    planes[1].visible=shared && mobile;
    wake.ribbon.visible=shared;
    const {plane,aim}=pilots[Number(mobile)];
    curve.getPointAt(progress,plane.position);
    curve.getTangentAt(progress,tangent);
    // Keep the nose on the tangent through touchdown. Only then blend
    // in the small pointer-controlled turns and vertical drift.
    rest=progress===1 ? Math.min(.45,rest+dt) : 0;
    const idle=T.MathUtils.smoothstep(rest,0,.45);
    const follow=quiet ? 1 : 1-Math.exp(-dt*6);
    pitch+=follow*((quiet?0:ty)-pitch);
    yaw+=follow*((quiet?0:tx)-yaw);
    const t=quiet?0:seconds;
    aim(tangent,.19*Math.sin(progress*tau)+.10*pitch+.014*Math.sin(t*1.21));
    plane.rotateY(idle*(.17*yaw+.013*Math.sin(t*.73)));
    plane.rotateZ(idle*(.054*yaw-.127*pitch+.009*Math.sin(t*1.19)));
    plane.position.y+=quiet ? 0 : idle*1.5*Math.sin(t*1.32);
    plane.scale.setScalar(57*(1+plane.position.z*.00062));
    wake.update(progress,t,plane);
  }
  return {scene,camera,animate,planes,resetLap:()=>motion(0,false,false)};
}

// Keep a live depth buffer for the Earth. It cannot share the renderer that
// captures the static posters and disposes their geometry immediately.
export function mountOrbit(section,flight,reduced,viewport,fallback) {
  let view,renderer,notifyFlight,frame=0,last=0,visible=false,shared=!flight,tx=0,ty=0;
  const mobile=matchMedia("(max-aspect-ratio:4/5)");
  function draw(now) {
    frame=0;
    if(!renderer || !visible || document.hidden || renderer.getContext().isContextLost()) return;
    const quiet=reduced.matches;
    if(!quiet) frame=requestAnimationFrame(draw);
    if(last && now-last<1000/30-1) return;
    const dt=last?Math.min(.12,(now-last)/1000):0;
    last=now;
    view.animate(dt,visible,shared,mobile.matches,quiet,tx,ty);
    renderer.render(view.scene,view.camera);
    if(!shared) notifyFlight?.();
  }
  function resume() {
    cancelAnimationFrame(frame);
    last=0;
    draw(performance.now());
  }
  // This switch only moves the glider between renderers. Its lap is
  // already running while the incoming chapter is partially visible.
  function shareDepth(value) {
    if(shared===value) return;
    shared=value;
    resume();
  }
  async function load() {
    view=await compose();
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
    const canvas=renderer.domElement;
    canvas.className="art";
    canvas.setAttribute("aria-hidden","true");
    section.querySelector("template").after(canvas);
    const resize=new ResizeObserver(()=>{
      const pixels=T.MathUtils.clamp(Math.round(canvas.clientWidth*Math.max(1.35,devicePixelRatio)),512,1280);
      if(canvas.width!==pixels) renderer.setSize(pixels,pixels,false);
      resume();
    });
    resize.observe(canvas);
    canvas.addEventListener("webglcontextlost",resume);
    canvas.addEventListener("webglcontextrestored",resume);
    document.addEventListener("visibilitychange",resume);
    reduced.addEventListener("change",resume);
    mobile.addEventListener("change",resume);
    notifyFlight=flight?.observeOrbit(canvas,shareDepth,view.planes);
    resume();
  }
  const preload=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    preload.disconnect();
    load().catch(error=>{
      console.warn("Live Earth unavailable",error);
      cancelAnimationFrame(frame);
      renderer?.domElement.remove();
      renderer?.dispose();
      renderer=null;
      fallback(section);
    });
  },{rootMargin:"450px 0px"});
  preload.observe(section);
  new IntersectionObserver(entries=>{
    for(const entry of entries) {
      visible=entry.isIntersecting;
      if(!visible) view?.resetLap();
    }
    resume();
  },viewport).observe(section);
  return (x,y)=>{tx=x;ty=y;};
}
