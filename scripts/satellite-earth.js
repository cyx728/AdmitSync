import { photoTexture } from "./photo-texture.js?v=911293a993b6";
import * as T from "../assets/vendor/three/three.module.min.js";
import { tilt, bearing, rx } from "./earth-atlas.js?v=c3bc5623ef5b";

const cloudRadius=1.014;
const daylight=`
  uniform vec2 light;
  vec3 sunDirection() {
    return vec3(-.42,.44,.91)*(1.-light.x-light.y)
         + vec3(-.92,.34,-.07)*light.x + vec3(-.22,.19,-.96)*light.y;
  }
`;

const vertexShader=`
  ${daylight}
  varying vec2 coords;
  varying vec3 facing;
  varying vec2 shadowUV;
  void main() {
    coords = uv;
    facing = normalMatrix * normal;
    #ifndef CLOUD_LAYER
      // Trace from the ground toward the sun to find the cloud overhead.
      // Keep the longitude continuous on triangles crossing the date line.
      vec3 sun = normalize(sunDirection() * mat3(modelViewMatrix));
      float d = max(0.,dot(sun,normal));
      float distanceToCloud = sqrt(d*d + ${cloudRadius*cloudRadius-1.}) - d;
      vec3 hit = normalize(normal + distanceToCloud*sun);
      float u = .5 - atan(hit.z,hit.x)/6.2831853;
      shadowUV = vec2(u + floor(uv.x-u+.5), .5 + asin(clamp(hit.y,-1.,1.))/3.14159265);
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

// Both concentric spheres share illumination, geographic UVs and the
// same cloud clock. The viewing ray samples them at different radii.
const fragmentShader=`
  ${daylight}
  varying vec2 coords;
  varying vec2 shadowUV;
  varying vec3 facing;
  uniform sampler2D land, cities, clouds;
  uniform float drift;
  void main() {
    vec3 n = normalize(facing);
    float dusk = light.x, night = light.y;
    float angle = dot(n,sunDirection());
    float day = smoothstep(-.14,.16,angle);
    float gold = dusk*(1.-smoothstep(0.,.38,abs(angle-.055)));
    float limb = pow(1.-clamp(n.z,0.,1.),2.25);
    vec2 wind = vec2(drift,0.);
    vec3 air = mix(vec3(.32,.68,1.),vec3(1.,.53,.25),gold);
    vec3 exposure = (.54+.58*sqrt(max(0.,angle)))*mix(vec3(1.),vec3(1.38,.82,.6),dusk);
    #ifdef CLOUD_LAYER
      float cover = smoothstep(.045,.94,texture2D(clouds,coords-wind).r);
      vec3 lit = mix(vec3(.19,.27,.43),exposure,day) + gold*vec3(.58,.23,.07);
      float opacity = cover*mix(.39,.95,day);
      gl_FragColor = vec4(mix(lit,air,limb*.76),opacity*(1.-.72*limb));
    #else
      float shadow = texture2D(clouds,shadowUV-wind).r;
      vec3 ground = texture2D(land,coords).rgb;
      vec3 ocean = vec3(.035,.16,.31)*(1.-smoothstep(.05,.26,ground.r));
      vec3 lit = (ground*1.28+ocean)*(1.-.29*shadow)*exposure;
      vec3 bulbs = texture2D(cities,coords).rgb;
      vec3 glow = textureLod(cities,coords,3.).rgb;
      vec3 dark = bulbs*vec3(1.46,1.22,1.14) + vec3(.015,.043,.105);
      dark += max(glow-.10,0.)*vec3(1.,.56,.17);
      vec3 color = mix(dark,lit,day) + gold*vec3(.27,.10,.028);
      gl_FragColor = vec4(mix(color,air,limb*(.86-.34*night)),1.);
    #endif
  }
`;

export async function rotatingEarth() {
  const maps=await Promise.all(["day","night","clouds"].map(async name=>{
    const url=new URL("../assets/images/home/earth-"+name+".webp",import.meta.url);
    const texture=await photoTexture(url.href);
    texture.wrapS=T.RepeatWrapping;
    return {value:texture};
  }));
  const uniforms={land:maps[0],cities:maps[1],clouds:maps[2],
    light:{value:new T.Vector2()},drift:{value:0}};
  const geometry=new T.SphereGeometry(rx,192,128);
  const sphere=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}));
  const clouds=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,defines:{CLOUD_LAYER:1},transparent:true,depthWrite:false
  }));
  clouds.scale.setScalar(cloudRadius);
  sphere.add(clouds);
  sphere.rotation.set(tilt,-Math.PI/2-bearing,-23.44*Math.PI/180,"ZXY");
  return sphere;
}

const holdSeconds=5, resumeSeconds=.9;
const dragLimit=.84, edgeAngle=Math.asin(dragLimit);
const edgeSlope=1/Math.sqrt(1-dragLimit*dragLimit);

// Convert orthographic distance to longitude. Continue along the tangent
// near the limb so a captured pointer can travel beyond the disc smoothly.
function longitude(u) {
  if(Math.abs(u)<=dragLimit) return Math.asin(u);
  return Math.sign(u)*(edgeAngle+(Math.abs(u)-dragLimit)*edgeSlope);
}

export function earthView(sphere,period) {
  const base=sphere.rotation.clone();
  const {light,drift}=sphere.material.uniforms;
  const target=new T.Vector2();
  // The local Y rotation is applied first in ZXY order. Its projected
  // positive tangent points right and down in browser coordinates.
  const eastX=Math.cos(base.z),eastY=-Math.sin(base.z);
  const east=(x,y)=>x*eastX+y*eastY;
  const speed=2*Math.PI/period;
  let spin=0,hover=0,velocity=0,pause=0,drag=null,first=true,following=false;
  function update(dt,quiet,tx,ty,mode) {
    target.set(Number(mode==="sunset"),Number(mode==="night"));
    light.value.lerp(target,first || quiet ? 1 : 1-Math.exp(-dt*6));
    first=false;
    if(quiet) {
      velocity=hover=0;
    } else {
      drift.value=(drift.value+dt*.00075)%1;
      if(!drag) {
        const decay=Math.exp(-dt*6);
        spin+=velocity*(1-decay)/6;
        velocity*=decay;
        pause=Math.max(0,pause-dt);
        const idle=1-T.MathUtils.smoothstep(pause,0,resumeSeconds);
        spin+=speed*dt*idle;
        const offset=idle*.39*Math.tanh(east(tx,ty))-hover;
        following=Math.abs(offset)>.001;
        hover+=offset*(1-Math.exp(-dt*9));
      }
    }
    sphere.rotation.y=base.y+spin+hover;
  }

  function bind(canvas,redraw,frame) {
    function nudge(delta) {
      spin+=hover+delta;
      hover=velocity=0;
      pause=holdSeconds+resumeSeconds;
      redraw();
    }
    function reset() {
      spin=hover=0;
      nudge(0);
    }
    canvas.addEventListener("pointerdown",event=>{
      if(!event.isPrimary || event.button!==0 || drag) return;
      const box=canvas.getBoundingClientRect();
      const unit=box.width/frame.width;
      const x=((event.clientX-box.left)/unit-frame.x)/rx;
      const y=((event.clientY-box.top)/unit-frame.y)/rx;
      const r2=x*x+y*y;
      if(r2>1) return;
      // A latitude circle gets smaller near a pole. Limit the gain there.
      const north=x*eastY-y*eastX;
      const front=Math.sqrt(1-r2)*Math.cos(base.x)-north*Math.sin(base.x);
      const radius=Math.max(.58,Math.hypot(east(x,y),front));
      canvas.setPointerCapture(event.pointerId);
      spin+=hover;
      hover=velocity=0;
      drag={id:event.pointerId,start:spin,x:event.clientX,y:event.clientY,
        u:east(x,y)/radius,scale:unit*rx*radius,time:event.timeStamp};
    });
    canvas.addEventListener("pointermove",event=>{
      if(!drag || event.pointerId!==drag.id) return;
      const travel=east(event.clientX-drag.x,event.clientY-drag.y)/drag.scale;
      const next=drag.start+longitude(drag.u+travel)-longitude(drag.u);
      const dt=Math.max(.004,(event.timeStamp-drag.time)/1000);
      const rate=T.MathUtils.clamp((next-spin)/dt,-2.6,2.6);
      velocity+=(rate-velocity)*(1-Math.exp(-dt*25));
      spin=next;
      drag.time=event.timeStamp;
      redraw();
    });
    function release(event) {
      if(!drag || event.pointerId!==drag.id) return;
      // The browser may take over a vertical swipe to scroll the page.
      if(event.type==="pointercancel") spin=drag.start;
      if(event.type!=="pointerup" || event.timeStamp-drag.time>85) velocity=0;
      drag=null;
      pause=holdSeconds+resumeSeconds;
      redraw();
    }
    for(const type of ["pointerup","pointercancel","lostpointercapture"]) canvas.addEventListener(type,release);
    canvas.addEventListener("dblclick",reset);
    canvas.addEventListener("keydown",event=>{
      const arrows={ArrowLeft:-.27,ArrowRight:.27,ArrowUp:-.09,ArrowDown:.09};
      if(event.key==="Home") reset();
      else if(Object.hasOwn(arrows,event.key)) nudge(arrows[event.key]);
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
  }
  return {update,bind,
    get dragging(){return !!drag;},
    get interactive(){return !!drag || following || Math.abs(velocity)>.035;}
  };
}
