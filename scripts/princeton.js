import { photoTexture } from "./photo-texture.js?v=911293a993b6";
import * as T from "../assets/vendor/three/three.module.min.js";

// Trunk positions and the base of the building in each original photograph.
// All three have the Nassau Hall cupola close to the horizontal centre.
export const nassauViews={
  day:{
    author:"Ajay Suresh",license:"by/4.0",
    source:"https://commons.wikimedia.org/wiki/File:Nassau_Hall_-_Princeton_University_(55144981395).jpg",
    depth:[.06,.935,.81],sizes:[1600,3200]
  },
  sunset:{
    author:"Karen Green",license:"by-sa/2.0",
    source:"https://www.flickr.com/photos/klg19/6378484405/",
    depth:[.205,.745,.84],sizes:[1024]
  },
  night:{
    author:"Anthony Cuffari",license:"by/2.0",
    source:"https://commons.wikimedia.org/wiki/File:Princeton_University_-_Nassau_Hall_(28319503622).jpg",
    depth:[.355,.735,.69],sizes:[1600,3200]
  }
};

export function nassauPhoto(mode,width) {
  const sizes=nassauViews[mode].sizes;
  const size=sizes.find(n=>n>=width) || sizes.at(-1);
  return "assets/images/home/nassau-"+mode+(mode==="sunset" ? ".jpg" : "-"+size+".webp");
}

// The canvas stays fixed for flight.js. Only the sampling coordinates move.
// Keep the tower rigid while the tree trunks and foreground travel farther.
const fragmentShader=`
  uniform sampler2D photo;
  uniform vec2 look, crop;
  uniform vec3 landmarks;
  varying vec2 screen;
  void main() {
    vec2 p = vec2(screen.x,1.-screen.y);
    vec2 uv = (p-.5)*crop+vec2(.5,.35+.15*crop.y);
    vec2 trees = abs(uv.xx-landmarks.xy);
    float trunks = 1.-smoothstep(.025,.155,min(trees.x,trees.y));
    float lawn = smoothstep(landmarks.z-.04,1.,uv.y);
    float depth = .38+.58*max(trunks,lawn);
    uv += crop*(look*vec2(.018,.013)*depth + (p-.5)*dot(p-.5,look)*.009);
    gl_FragColor = texture2D(photo,vec2(uv.x,1.-uv.y));
  }
`;

function makeViewer(canvas,install,reduced) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,powerPreference:"low-power"});
  const scene=new T.Scene(),camera=new T.Camera();
  const look=new T.Vector2(),crop=new T.Vector2(),landmarks=new T.Vector3();
  const photo={value:null};
  const material=new T.ShaderMaterial({
    uniforms:{photo,look:{value:look},crop:{value:crop},landmarks:{value:landmarks}},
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
    if(photo.value && !renderer.getContext().isContextLost()) renderer.render(scene,camera);
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w || !h || !photo.value) return;
    const {width,height}=photo.value.image;
    const ratio=(w/h)/(width/height);
    crop.set(.95*Math.min(1,ratio),.96*Math.min(1,1/ratio));
    const scale=Math.min(devicePixelRatio,width/w,2000/h);
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener("webglcontextrestored",render);
  install({move(x,y) {
    if(reduced.matches) x=y=0;
    if(look.x===x && look.y===y) return;
    look.set(x,y);
    render();
  }});
  return (texture,view)=>{
    photo.value?.dispose();
    photo.value=texture;
    landmarks.fromArray(view.depth);
    resize();
  };
}

export function mountPrinceton(canvas,install,reduced) {
  const section=canvas.closest("#summer");
  const poster=section.querySelector("img.campus-photo");
  const source=section.querySelector(".photo-source");
  const license=section.querySelector(".photo-license");
  let viewer,revision=0,near=false,requested="",fade;
  async function update() {
    if(!near) return;
    const mode=document.documentElement.dataset.time || "day";
    const view=nassauViews[mode];
    const url=nassauPhoto(mode,canvas.clientWidth*devicePixelRatio);
    if(url===requested) return;
    requested=url;
    const ticket=++revision;

    // Decode the selected photo first. A late download must never replace
    // a more recent choice, including its licence and attribution.
    const image=new Image();
    image.src=url;
    try { await image.decode(); }
    catch(error) {
      if(ticket===revision) requested="";
      console.warn("Cannot load Nassau Hall photograph",error);
      return;
    }
    if(ticket!==revision) return;
    fade?.cancel();
    fade=null;
    const previous=poster.getAttribute("src");
    poster.src=url;
    source.href=view.source;
    source.querySelector(".photographer").textContent=view.author;
    section.querySelector(".harbour-credit").hidden=false;
    license.href="https://creativecommons.org/licenses/"+view.license+"/";
    license.textContent="CC "+view.license.replace("/"," ").toUpperCase();
    canvas.dataset.view=mode;
    if(previous && viewer && !reduced.matches && canvas.classList.contains("playing")) {
      // Crossfade the last rendered frame over the new photograph.
      fade=canvas.animate([{opacity:1},{opacity:0}],{duration:380,fill:"forwards"});
    } else canvas.style.visibility="hidden";

    try {
      const texture=await photoTexture(url);
      if(ticket!==revision) { texture.dispose(); return; }
      if(document.documentElement.hasAttribute("data-chapter-turn")) {
        await new Promise(resolve=>window.addEventListener("admitsync:chapter-settled",resolve,{once:true}));
      }
      if(fade) await fade.finished.catch(()=>{});
      if(ticket!==revision) { texture.dispose(); return; }
      viewer ??= makeViewer(canvas,install,reduced);
      viewer(texture,view);
      fade?.cancel();
      fade=null;
      canvas.style.visibility="";
    } catch(error) {
      if(ticket===revision) canvas.style.visibility="hidden";
      console.warn("Using static Nassau Hall photograph",error);
    }
  }
  window.addEventListener("admitsync:time",update);
  new IntersectionObserver(entries=>{
    near=entries.at(-1).isIntersecting;
    if(near) update();
  },{rootMargin:"110% 0px"}).observe(canvas);
}
