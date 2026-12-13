import * as T from "../assets/vendor/three/three.module.min.js";
import { buildDiorama } from "./dioramas.js?v=71e2796b9fd5";
import { pin, medallions } from "./models.js";

// One shared WebGL context. Copy each still at native resolution, then free
// the buffers. Scrolling and resizing do not require a continuous render loop.
function mount(renderer) {
  const cache = new WeakMap();
  const nearby = new Set();
  const compact = matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");

  async function render(section) {
    const poster = section.querySelector("picture.art, img.art, img.crests");
    const image = poster?.querySelector("img") ?? poster;
    const id = section.id;
    if (!image && compact.matches) return;
    if (image) await image.decode();
    const source = image?.currentSrc ?? id;
    const previous = cache.get(section);
    if (previous?.source === source || !nearby.has(section)) return;
    let scene, camera;
    const still = document.createElement("canvas");
    still.setAttribute("aria-hidden","true");
    still.className = poster?.className ?? "marker";
    if (id === "about") {
      scene = new T.Scene();
      camera = new T.OrthographicCamera(-1920,1920,1080,-1080,1,1000);
      camera.position.z = 500;
      await medallions(scene,image,()=>{});
      scene.add(new T.AmbientLight(0xffffff,2));
    } else if (!image) {
      scene = new T.Scene();
      camera = new T.OrthographicCamera(-2.6,2.6,2.6,-2.6,1,30);
      camera.position.z = 10;
      const marker = new T.Group();
      pin(marker,id==="flags");
      marker.rotation.set(.19,-.3,-.1);
      const key = new T.DirectionalLight(0xfff8ed,2.23);
      key.position.set(-4,7,4);
      scene.add(marker,key,new T.HemisphereLight(0xf9fcff,0x95afea,1.57));
    } else {
      ({scene,camera} = buildDiorama(image));
    }
    // The crest sheet is shown at up to 950 CSS pixels; retain 2x detail.
    const width = id==="about" ? 1920 : (image?.naturalWidth ?? 512);
    const height = id==="about" ? 1080 : (image?.naturalHeight ?? 512);
    try {
      if (renderer.getContext().isContextLost() || !nearby.has(section)) return;
      renderer.setSize(width,height,false);
      renderer.render(scene,camera);
      if (renderer.getContext().isContextLost()) return;
      still.width=width;
      still.height=height;
      still.getContext("2d").drawImage(renderer.domElement,0,0);
      still.dataset.triangles = renderer.info.render.triangles;
      if (previous) previous.still.replaceWith(still);
      else if (poster) poster.after(still);
      else section.prepend(still);
      if (poster) poster.dataset.poster = "";
      cache.set(section,{source,still});
    } finally {
      const resources = new Set();
      scene.traverse(part=>{
        if (!part.isMesh) return;
        resources.add(part.geometry);
        resources.add(part.material);
        if (part.material.map) resources.add(part.material.map);
        if (part.isInstancedMesh) resources.add(part);
      });
      for (const resource of resources) resource.dispose();
      renderer.renderLists.dispose();
      renderer.setSize(1,1,false);
    }
  }

  function show(section) {
    render(section).catch(error=>console.warn("Using original artwork",section.id,error));
  }
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (entry.isIntersecting) {
        nearby.add(entry.target);
        show(entry.target);
      } else {
        nearby.delete(entry.target);
      }
    }
  },{rootMargin:"350px 0px"});
  for (const section of document.querySelectorAll(".scene")) observer.observe(section);
  const intro = document.getElementById("intro");
  intro.querySelector("img").addEventListener("load",()=>show(intro));
  compact.addEventListener("change",()=>nearby.forEach(show));
  renderer.domElement.addEventListener("webglcontextrestored",()=>nearby.forEach(show));
}

const canvas = document.createElement("canvas");
const context = canvas.getContext("webgl2",{alpha:true,powerPreference:"low-power"});
if (context) mount(new T.WebGLRenderer({canvas,context,alpha:true}));
