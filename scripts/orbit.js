import * as T from "../assets/vendor/three/three.module.min.js";
import { flightModel } from "./dioramas.js?v=0ca9f98e8970";
import { rotatingEarth } from "./globe.js?v=09728ce04663";

const tau=2*Math.PI;
export const lapSeconds=5.4;
export const rotationSeconds=48;

// Coordinates relative to the centre of the globe, positive Z towards the
// viewer. Close the spline at the cross-page glider's resting position.
export function orbitPath() {
  const points=[
    [131.5,120,6],[146,95,-32],[119,38,-110],[64,5,-151],
    [0,-14,-172],[-88,-25,-141],[-134,-26,-81],[-149,-44,0],
    [-132,-59,82],[-68,-55,151],[0,-29,172],[66,5,154],
    [110,47,114],[109,97,66],
  ];
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),true);
  curve.arcLengthDivisions=800;
  return curve;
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
    const start=(1+progress-.023)%1;
    for(let i=0;i<=segments;i++) {
      const age=i/segments,u=(1+start-age*.59)%1;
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
  let seconds=0,lap=0,entered=false;
  return (dt,docked,quiet)=>{
    if(!quiet) seconds+=dt;
    if(docked) entered=true;
    if(entered) lap=quiet || !docked ? 1 : Math.min(1,lap+dt/lapSeconds);
    return {seconds,progress:lap*lap*(3-2*lap)};
  };
}

async function compose() {
  const earth=await rotatingEarth();
  const initialSpin=earth.rotation.y;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-176,184,174,-186,1,1200);
  camera.position.z=650;
  const curve=orbitPath(),wake=vapour(curve);
  const planes=[flightModel(false),flightModel(true)];
  scene.add(softShadow(),earth,wake.ribbon,...planes);
  const motion=orbitMotion();
  const tangent=new T.Vector3();
  let pitch=0,yaw=0;
  function animate(dt,docked,mobile,quiet,tx,ty) {
    const {seconds,progress}=motion(dt,docked,quiet);
    earth.rotation.y=initialSpin+seconds*tau/rotationSeconds;
    planes[0].visible=docked && !mobile;
    planes[1].visible=docked && mobile;
    const plane=planes[Number(mobile)];
    curve.getPointAt(progress,plane.position);
    curve.getTangentAt(progress,tangent);
    const bank=T.MathUtils.smoothstep(progress,0,.056)*(1-T.MathUtils.smoothstep(progress,.93,1));
    const follow=quiet ? 1 : 1-Math.exp(-dt*6);
    pitch+=follow*((quiet?0:ty)-pitch);
    yaw+=follow*((quiet?0:tx)-yaw);
    const t=quiet?0:seconds;
    const heading=Math.atan2(tangent.y,tangent.x)-.37;
    plane.rotation.set(
      -.36*bank*tangent.z+.10*pitch+.014*Math.sin(t*1.21),
      .25*bank*Math.sin(progress*tau)+.17*yaw+.013*Math.sin(t*.73),
      heading*bank+.054*yaw-.127*pitch+.009*Math.sin(t*1.19),"ZXY"
    );
    plane.position.y+=quiet ? 0 : 1.5*Math.sin(t*1.32);
    plane.scale.setScalar(57*(1+bank*plane.position.z*.00062));
    wake.update(progress,t,plane);
  }
  return {scene,camera,animate};
}

// Keep a live depth buffer for the Earth. It cannot share the renderer that
// captures the static posters and disposes their geometry immediately.
export function mountOrbit(section,flight,reduced,viewport,fallback) {
  let view,renderer,frame=0,last=0,visible=false,docked=false,tx=0,ty=0;
  const mobile=matchMedia("(max-aspect-ratio:4/5)");
  function draw(now) {
    frame=0;
    if(!renderer || !visible || document.hidden || renderer.getContext().isContextLost()) return;
    const quiet=reduced.matches;
    if(!quiet) frame=requestAnimationFrame(draw);
    if(last && now-last<1000/30-1) return;
    const dt=last?Math.min(.12,(now-last)/1000):0;
    last=now;
    view.animate(dt,docked,mobile.matches,quiet,tx,ty);
    renderer.render(view.scene,view.camera);
  }
  function resume() {
    cancelAnimationFrame(frame);
    last=0;
    draw(performance.now());
  }
  function dock(value) {
    if(docked===value) return;
    docked=value;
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
    if(flight) flight.observeOrbit(canvas,dock);
    else docked=true;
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
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    resume();
  },viewport).observe(section);
  return (x,y)=>{tx=x;ty=y;};
}
