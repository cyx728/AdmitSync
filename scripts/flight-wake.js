import * as T from "../assets/vendor/three/three.module.min.js";

// The orbit and cross-page flight share one material definition and the same
// widening, camera-facing strip. Leave depth testing on for the globe.
export function vapourRibbon() {
  const segments=160;
  const geometry=new T.PlaneGeometry(1,1,segments,1);
  const positions=geometry.attributes.position;
  positions.setUsage(T.DynamicDrawUsage);
  const visibility=new T.BufferAttribute(new Float32Array(positions.count).fill(1),1);
  visibility.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("visibility",visibility);
  const time={value:0},opacity={value:1};
  const material=new T.ShaderMaterial({
    uniforms:{time,opacity},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute float visibility;
      varying float coverage;
      varying vec2 st;
      void main(){
        st=uv;
        coverage=visibility;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float coverage;
      uniform float time,opacity;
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
        gl_FragColor=vec4(tint,coverage*opacity*fade*(glow+shade));
      }`
  });
  material.forceSinglePass=true;
  const ribbon=new T.Mesh(geometry,material);
  ribbon.frustumCulled=false;
  ribbon.name="Evolving vapour trail";
  const centres=Array.from({length:segments+1},()=>new T.Vector3());
  const tail=new T.Vector3();
  function update(plane,seconds,sample,scale=1,alpha=1,mask=null) {
    time.value=seconds;
    opacity.value=alpha;
    // Start just inside the centre fold. The paper hides the joint as
    // either wing banks toward the viewer.
    tail.set(-.34,-.03,-.04).applyQuaternion(plane.quaternion)
      .multiplyScalar(plane.scale.x).add(plane.position);
    for(let i=0;i<=segments;i++) {
      const age=i/segments,centre=centres[i];
      sample(centre,age);
      centre.lerp(tail,1-T.MathUtils.smoothstep(age,0,.12));
      if(mask) {
        const coverage=mask(centre);
        visibility.setX(i,coverage);
        visibility.setX(i+segments+1,coverage);
      }
    }
    if(mask) visibility.needsUpdate=true;
    // Derive the width after attaching the wake to the moving tail so its
    // first few segments stay perpendicular through a bank or tilt.
    for(let i=0;i<=segments;i++) {
      const centre=centres[i],ahead=centres[Math.max(0,i-1)],behind=centres[Math.min(i+1,segments)];
      const dx=ahead.x-behind.x,dy=ahead.y-behind.y;
      const radius=scale*(4.8+i/segments*14)/Math.max(.001,Math.hypot(dx,dy));
      positions.setXYZ(i,centre.x-dy*radius,centre.y+dx*radius,centre.z);
      positions.setXYZ(i+segments+1,centre.x+dy*radius,centre.y-dx*radius,centre.z);
    }
    positions.needsUpdate=true;
  }
  return {ribbon,update};
}

// Trace the travelled part of the arc by distance, independent of frame rate.
// Screen coordinates are in CSS pixels, with the camera looking down -Z.
export function flightWake() {
  const {ribbon,update}=vapourRibbon();
  ribbon.position.z=-1000;
  ribbon.visible=false;
  let route,origin,previous,direction,lastMove;
  function clear() {
    ribbon.visible=false;
    route=null;
  }
  function draw(plane,now,path,progress,sign,pitch,mask) {
    if(path!==route) {
      origin=sign>0 ? 0 : 1;
      route=path;
      lastMove=now;
    } else if(sign!==direction) {
      // On reversal, only leave vapour on the newly travelled section.
      origin=previous;
    }
    if(progress!==previous) lastMove=now;
    previous=progress;
    direction=sign;
    const span=plane.scale.x;
    const lead=.405*span*Math.cos(pitch);
    const travelled=Math.abs(progress-origin)*path.arcLength-lead;
    const length=Math.min(travelled,path.arcLength*.72,span*7);
    const remaining=sign>0 ? 1-progress : progress;
    const fade=T.MathUtils.smoothstep(length,0,Math.min(56,span))*
      T.MathUtils.smoothstep(remaining,0,.085)*(1-T.MathUtils.smoothstep(now-lastMove,180,620));
    ribbon.visible=fade>.001;
    if(!ribbon.visible) return;
    const scale=T.MathUtils.clamp(span/57,.92,2.65);
    update(plane,now/1000,(point,age)=>{
      const u=progress-sign*(lead+age*length)/path.arcLength;
      const {x,h}=path(u);
      point.set(x,-h,0);
    },scale,fade,mask);
  }
  return {ribbon,draw,clear};
}
