import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel, lightAircraft } from "./dioramas.js?v=486e21045b61";
import { rotatingEarth, earthView } from "./satellite-earth.js?v=4603cca9f495";

import { aimPlane, rightBearing } from "./flight-heading.js?v=378617d3c179";
import { flightSpeed } from "./flight-timing.js?v=1a20d00a5045";

const tau=2*Math.PI;
export const lapSeconds=3.6/flightSpeed;
export const rotationSeconds=48;

// Project the front-centre dock onto the spin axis. The resulting circle
// is perpendicular to that axis and tangent to the downhill heading at rest.
export function orbitPath(earth) {
  const axis=new T.Vector3(0,1,0).applyQuaternion(earth.quaternion);
  const dock=new T.Vector3(0,0,161);
  const centre=axis.clone().multiplyScalar(dock.dot(axis));
  const start=dock.clone().sub(centre);
  if(start.lengthSq()<1e-10) {
    centre.set(0,0,0);
    start.set(161,0,0);
  }
  const quarter=new T.Vector3().crossVectors(axis,start);
  return {
    length:tau*start.length(),
    getPointAt(u,target=new T.Vector3()) {
      const angle=(u%1)*tau;
      return target.copy(centre).addScaledVector(start,Math.cos(angle)).addScaledVector(quarter,Math.sin(angle));
    },
    getTangentAt(u,target=new T.Vector3()) {
      const angle=(u%1)*tau;
      return target.copy(quarter).multiplyScalar(Math.cos(angle)).addScaledVector(start,-Math.sin(angle)).normalize();
    },
  };
}

// Retain depth through the far side of the orbit while keeping the
// projected nose visible and right-facing, even at the two limbs.
export function orbitPilot(mobile) {
  const plane=flightModel(mobile);
  const pose=plane.userData.pose={heading:0,roll:0,pitch:0};
  function aim(tangent,roll=0,bearing=0,settle=0,tilt=0) {
    const slope=rightBearing(tangent.x,-tangent.y);
    pose.heading=T.MathUtils.lerp(slope,bearing,settle);
    pose.roll=roll;
    pose.pitch=T.MathUtils.clamp(-Math.asin(T.MathUtils.clamp(tangent.z,-1,1))+tilt,-1.18,1.18);
    aimPlane(plane,pose.heading,roll,pose.pitch);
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
    const start=progress-.405*plane.scale.x/curve.length;
    for(let i=0;i<=segments;i++) {
      const age=i/segments,u=start-age*.59;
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
  return (dt,active,quiet,departing=false)=>{
    if(!quiet) seconds+=dt;
    if(!active) lap=0;
    else if(quiet) lap=1;
    else if(!departing) lap=Math.min(1,lap+dt/lapSeconds);
    // Take off as the page moves and ease to rest at the end of the lap.
    const progress=lap*(.5+lap*(2-1.5*lap));
    return {seconds,progress};
  };
}

async function compose() {
  const earth=await rotatingEarth();
  const globe=earthView(earth,rotationSeconds);
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-176,184,174,-186,1,1200);
  camera.position.z=650;
  const curve=orbitPath(earth),wake=vapour(curve);
  const pilots=[orbitPilot(false),orbitPilot(true)];
  const planes=pilots.map(pilot=>pilot.plane);
  scene.add(softShadow(),earth,wake.ribbon,...planes);
  const motion=orbitMotion();
  const tangent=new T.Vector3();
  let pitch=0,yaw=0,rest=0;
  function animate(dt,active,shared,mobile,quiet,tx,ty,departing,bearing) {
    const {seconds,progress}=motion(dt,active,quiet,departing);
    globe.update(dt,quiet,tx,ty,document.documentElement.dataset.time);
    planes[0].visible=shared && !mobile;
    planes[1].visible=shared && mobile;
    wake.ribbon.visible=shared;
    // Preserve the exact launch pose for the cross-page glider, even
    // when scrolling interrupts the entry lap. Earth keeps rotating.
    if(departing) return;
    const {plane,aim}=pilots[Number(mobile)];
    curve.getPointAt(progress,plane.position);
    curve.getTangentAt(progress,tangent);
    // Ease onto the title before touchdown, then allow gentle banking.
    rest=progress===1 ? Math.min(.45,rest+dt) : 0;
    const idle=T.MathUtils.smoothstep(rest,0,.45);
    const follow=quiet ? 1 : 1-Math.exp(-dt*6);
    pitch+=follow*((quiet?0:ty)-pitch);
    yaw+=follow*((quiet?0:tx)-yaw);
    const t=quiet?0:seconds;
    aim(tangent,.19*Math.sin(progress*tau)+.10*pitch+.014*Math.sin(t*1.21),
      bearing,T.MathUtils.smoothstep(progress,.87,1),idle*(.17*yaw+.013*Math.sin(t*.73)));
    plane.position.y+=quiet ? 0 : idle*1.5*Math.sin(t*1.32);
    plane.scale.setScalar(57*(1+plane.position.z*.00062));
    if(shared) wake.update(progress,t,plane);
  }
  return {scene,camera,animate,planes,globe,resetLap:()=>motion(0,false,false)};
}

// Keep a live depth buffer for the Earth. It cannot share the renderer that
// captures the static posters and disposes their geometry immediately.
export function mountOrbit(section,flight,reduced,viewport,fallback) {
  let view,renderer,slot,notifyFlight,frame=0,last=0,visible=false,shared=!flight,departing=false,tx=0,ty=0,bearing=0;
  const mobile=matchMedia("(max-aspect-ratio:4/5)");
  function draw(now) {
    frame=0;
    if(!renderer || !visible || document.hidden || renderer.getContext().isContextLost()) return;
    const quiet=reduced.matches;
    if(!quiet) frame=requestAnimationFrame(draw);
    if(last && now-last<1000/30-1) return;
    const dt=last?Math.min(.12,(now-last)/1000):0;
    last=now;
    view.animate(dt,true,shared,mobile.matches,quiet,tx,ty,departing,bearing);
    lightAircraft(view.planes[Number(mobile.matches)],document.documentElement.dataset.time);
    renderer.render(view.scene,view.camera);
    if(!shared && !departing) notifyFlight?.();
  }
  function resume() {
    cancelAnimationFrame(frame);
    last=0;
    draw(performance.now());
  }
  function shareDepth(value,leaving,angle) {
    if(shared===value && departing===leaving && bearing===angle) return;
    bearing=angle;
    departing=leaving;
    shared=value;
    if(!visible && !departing) view.resetLap();
    resume();
  }
  async function load() {
    view=await compose();
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
    // Upload the atlas and compile the shaders before the first visible
    // frame. A tiny render warms both pilots without advancing the lap.
    if(!visible) {
      renderer.setSize(32,32,false);
      renderer.render(view.scene,view.camera);
    }
    const canvas=renderer.domElement;
    slot=document.createElement("div");
    slot.className="art globe-slot";
    canvas.tabIndex=0;
    function label() {
      canvas.title=document.documentElement.lang==="en-US"
        ? "Drag or use arrow keys to rotate Earth. Double-click or press Home to reset."
        : "拖动地球或用方向键旋转，双击或按 Home 键复位";
      canvas.setAttribute("aria-label",canvas.title);
    }
    label();
    window.addEventListener("admitsync:language",label);
    view.globe.bind(canvas,()=>{ if(reduced.matches) resume(); });
    canvas.className="orbit-globe";
    slot.append(canvas);
    section.querySelector("template").after(slot);
    const resize=new ResizeObserver(()=>{
      const pixels=T.MathUtils.clamp(Math.round(slot.clientWidth*Math.max(1.35,devicePixelRatio)),512,1280);
      if(canvas.width!==pixels) renderer.setSize(pixels,pixels,false);
      resume();
    });
    resize.observe(slot);
    canvas.addEventListener("webglcontextlost",resume);
    canvas.addEventListener("webglcontextrestored",resume);
    document.addEventListener("visibilitychange",resume);
    window.addEventListener("admitsync:time",()=>{ if(reduced.matches) resume(); });
    reduced.addEventListener("change",resume);
    mobile.addEventListener("change",resume);
    notifyFlight=flight?.observeOrbit(slot,shareDepth,view.planes);
    resume();
  }
  const preload=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    preload.disconnect();
    load().catch(error=>{
      console.warn("Live Earth unavailable",error);
      cancelAnimationFrame(frame);
      section.querySelector(".globe-slot")?.remove();
      renderer?.dispose();
      renderer=null;
      fallback(section);
    });
  },{rootMargin:"110% 0px"});
  preload.observe(section);
  new IntersectionObserver(entries=>{
    for(const entry of entries) {
      visible=entry.isIntersecting;
      if(!visible && !departing) view?.resetLap();
    }
    resume();
  },viewport).observe(section);
  return (x,y)=>{tx=x;ty=y;};
}
