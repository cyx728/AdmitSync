import { photoTexture } from "./photo-texture.js?v=911293a993b6";
import * as T from "../assets/vendor/three/three.module.min.js";

// Keep the canvas fixed for the flight path. Sample the photograph at
// different depths inside it, with a little overscan for the closest trees.
const fragmentShader=`
  uniform sampler2D photo;
  uniform vec2 look;
  uniform float aspect;
  varying vec2 screen;
  void main() {
    vec2 p = vec2(screen.x,1.-screen.y);
    float portrait = 1.-smoothstep(.65,1.35,aspect);
    float top = .155*portrait;
    float width = min(1.,aspect/(1.5*(1.-top)));
    float height = min(1.,1.5*(1.-top)/aspect);
    vec2 uv = vec2(p.x*width+(1.-width)*.91,(p.y-top)*height/(1.-top));
    uv = uv*vec2(.956,.963)+vec2(.022,.018);

    // An approximate depth field in source coordinates. The tower and
    // facade stay rigid while the tree crowns and lawn travel farther.
    float treeL = length((uv-vec2(.34,.72))/vec2(.15,.38));
    float treeR = length((uv-vec2(.75,.75))/vec2(.16,.35));
    float trees = 1.-smoothstep(.62,1.06,min(treeL,treeR));
    float tower = 1.-smoothstep(.09,.16,abs(uv.x-.795));
    float stone = max(tower,smoothstep(.31,.62,uv.y));
    float depth = .17+.4*stone+.49*trees+.42*smoothstep(.8,1.,uv.y);
    uv += look*vec2(.016,.011)*depth;
    uv += (p-.5)*dot(p-.5,look)*.009;
    vec3 raw = texture2D(photo,vec2(uv.x,1.-uv.y)).rgb;
    // Extend clear sky above the roofline on tall screens.
    vec3 sky = mix(vec3(.05,.23,.44),vec3(.025,.45,.75),smoothstep(0.,top+.1,p.y));
    vec3 rgb = mix(sky,raw,smoothstep(0.,min(.045,top+.001),uv.y));
    gl_FragColor = vec4(rgb,1.);
  }
`;

export function mountPrinceton(canvas,install,reduced) {
  const poster=document.querySelector("#summer img.art");
  const preload=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    preload.disconnect();
    poster.loading="eager";
    // A srcset image reports a density-corrected width, which cannot be
    // used to allocate a texture. Decode its chosen URL at native size.
    photoTexture(poster.currentSrc || poster.src).then(async texture=>{
      // The responsive poster already covers the scene while the page
      // moves. Allocate the WebGL context after the arriving frame.
      if(document.documentElement.hasAttribute("data-chapter-turn")) {
        await new Promise(resolve=>window.addEventListener("admitsync:chapter-settled",resolve,{once:true}));
      }
      prepare(texture);
    }).catch(error=>console.warn("Using static campus photo",error));
  },{rootMargin:"110% 0px"});
  preload.observe(canvas);

  function prepare(texture) {
    const renderer=new T.WebGLRenderer({canvas,alpha:true,powerPreference:"low-power"});
    const photo=texture.image;
    const scene=new T.Scene(),camera=new T.Camera();
    const look=new T.Vector2(),aspect={value:1};
    const material=new T.ShaderMaterial({
      uniforms:{photo:{value:texture},look:{value:look},aspect},
      vertexShader:`
        varying vec2 screen;
        void main() {
          screen=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`,
      fragmentShader
    });
    scene.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
    function render() {
      if(!renderer.getContext().isContextLost()) renderer.render(scene,camera);
    }
    function resize() {
      const {clientWidth:w,clientHeight:h}=canvas;
      if(!w || !h) return;
      aspect.value=w/h;
      const scale=Math.min(devicePixelRatio,(photo.naturalWidth || photo.width)/w,2000/h);
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
      render();
    }
    new ResizeObserver(resize).observe(canvas);
    canvas.addEventListener("webglcontextlost",()=>{ poster.hidden=false; });
    canvas.addEventListener("webglcontextrestored",()=>{ render(); poster.hidden=true; });
    resize();
    poster.hidden=true;
    install({move(x,y) {
      if(reduced.matches) x=y=0;
      if(look.x===x && look.y===y) return;
      look.set(x,y);
      render();
    }});
  }
}
