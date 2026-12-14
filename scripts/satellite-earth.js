import { photoTexture } from "./photo-texture.js?v=911293a993b6";
import * as T from "../assets/vendor/three/three.module.min.js";
import { tilt, bearing, rx } from "./earth-atlas.js?v=c3bc5623ef5b";

const vertexShader=`
  varying vec2 coords;
  varying vec3 facing;
  void main() {
    coords = uv;
    facing = normalMatrix * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

// The three NASA maps are in geographic coordinates. Work in display space
// here so the night mosaic's tiny city lights survive the twilight blend.
const fragmentShader=`
  varying vec2 coords;
  varying vec3 facing;
  uniform sampler2D land, cities, clouds;
  uniform vec2 light;
  uniform float drift;
  void main() {
    vec3 n = normalize(facing);
    float dusk = light.x, night = light.y;
    vec3 sun = vec3(-.42,.44,.91)*(1.-dusk-night)
             + vec3(-.92,.34,-.07)*dusk + vec3(-.22,.19,-.96)*night;
    float angle = dot(n,sun);
    float daylight = smoothstep(-.14,.16,angle);
    float gold = dusk*(1.-smoothstep(0.,.38,abs(angle-.055)));
    float limb = pow(1.-max(n.z,0.),2.25);

    vec2 sky = coords + vec2(drift,0.);
    float cloud = texture2D(clouds,sky).r;
    float shadow = texture2D(clouds,sky+vec2(-.0012,.002)).r;
    vec3 ground = texture2D(land,coords).rgb;
    vec3 ocean = vec3(.035,.16,.31)*(1.-smoothstep(.05,.26,ground.r));
    vec3 lit = (ground*1.28+ocean)*(1.-.34*shadow);
    lit = mix(lit,vec3(.99,1.,1.),smoothstep(.05,.94,cloud)*.94);
    lit *= (.54+.58*sqrt(max(0.,angle)))*mix(vec3(1.),vec3(1.38,.82,.6),dusk);

    vec3 bulbs = texture2D(cities,coords).rgb;
    vec3 glow = textureLod(cities,coords,3.).rgb;
    vec3 dark = bulbs*vec3(1.46,1.22,1.14) + vec3(.015,.043,.105);
    dark += max(glow-.10,0.)*vec3(1.,.56,.17);
    dark += cloud*vec3(.09,.13,.19);
    vec3 color = mix(dark,lit,daylight);
    color += gold*vec3(.42,.155,.043)*(.65+cloud);
    vec3 air = mix(vec3(.32,.68,1.),vec3(1.,.53,.25),gold);
    color = mix(color,air,limb*(.86-.34*night));
    gl_FragColor = vec4(color,1.);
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
  const surface=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const sphere=new T.Mesh(new T.SphereGeometry(rx,160,96),surface);
  sphere.rotation.set(tilt,-Math.PI/2-bearing,-23.44*Math.PI/180,"ZXY");
  return sphere;
}

// Rotate only the surface. The flight path has already been built from the
// original pole, so inspecting a continent cannot move the glider's dock.
export function earthView(sphere,period) {
  const base=sphere.rotation.clone();
  const {light,drift}=sphere.material.uniforms;
  const target=new T.Vector2();
  let spin=0,yaw=0,pitch=0,x=0,y=0,drag=null,pause=0,first=true;
  function update(dt,quiet,tx,ty,mode) {
    target.set(Number(mode==="sunset"),Number(mode==="night"));
    light.value.lerp(target,first || quiet ? 1 : 1-Math.exp(-dt*6));
    first=false;
    pause=Math.max(0,pause-dt);
    if(!quiet) {
      if(!drag && !pause) spin+=dt*2*Math.PI/period;
      drift.value+=dt*.00075;
    }
    const follow=quiet || drag ? 1 : 1-Math.exp(-dt*9);
    const hover=!quiet && !drag && !pause;
    x+=follow*(yaw+(hover ? tx*.52 : 0)-x);
    y+=follow*(pitch+(hover ? ty*.25 : 0)-y);
    sphere.rotation.y=base.y+spin+x;
    sphere.rotation.x=T.MathUtils.clamp(base.x+y,-Math.PI/2,Math.PI/2);
  }
  function bind(canvas,redraw) {
    function rotate(dx,dy) {
      yaw+=dx;
      pitch=T.MathUtils.clamp(pitch+dy,-Math.PI/2-base.x,Math.PI/2-base.x);
      pause=5;
      redraw();
    }
    function reset() {
      spin=yaw=pitch=0;
      rotate(0,0);
    }
    canvas.addEventListener("pointerdown",event=>{
      if(!event.isPrimary || event.button!==0 || drag) return;
      canvas.setPointerCapture(event.pointerId);
      yaw=x; pitch=y;
      drag=event;
    });
    canvas.addEventListener("pointermove",event=>{
      if(event.pointerId!==drag?.pointerId) return;
      const step=4.5/canvas.clientWidth;
      rotate((event.clientX-drag.clientX)*step,(event.clientY-drag.clientY)*step);
      drag=event;
    });
    canvas.addEventListener("lostpointercapture",event=>{
      if(event.pointerId===drag?.pointerId) { drag=null; pause=5; }
    });
    canvas.addEventListener("dblclick",reset);
    canvas.addEventListener("keydown",event=>{
      const arrows={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]};
      if(event.key==="Home") reset();
      else if(Object.hasOwn(arrows,event.key)) rotate(...arrows[event.key]);
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
  }
  return {update,bind};
}
