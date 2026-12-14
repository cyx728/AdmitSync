import { mountPrinceton } from "./princeton.js?v=fa2f42355265";
import { mountCourt } from "./campus-views.js?v=dc31ba5f67d3";
import { mountCentral } from "./central-parallax.js?v=148c7570ea82";

export function startParallax(reduced,viewport) {
  const visible=new Set();
  const scenes=new Map();
  let x=0,y=0,tx=0,ty=0,frame=0,last=0,time=0;
  function draw(now) {
    frame=0;
    // Hold the last pose while scrolling. In particular, avoid compiling
    // the water shader and uploading textures mid-flight.
    if(!visible.size || document.hidden || document.documentElement.hasAttribute("data-chapter-turn")) return;
    const dt=last ? Math.min(80,now-last)/1000 : 1/60;
    const quiet=reduced.matches;
    if(!quiet) frame=requestAnimationFrame(draw);
    // Idle drift needs only 30 fps. Follow input at the display refresh rate.
    if(!quiet && last && dt<.032 && Math.abs(x-tx)+Math.abs(y-ty)<.003) return;
    last=now;
    const follow=1-Math.exp(-dt*5.6);
    x=quiet ? 0 : x+(tx-x)*follow;
    y=quiet ? 0 : y+(ty-y)*follow;
    if(!quiet) time+=dt;
    const t=quiet ? 0 : time;
    for(const stage of visible) {
      const scene=scenes.get(stage);
      scene?.move(x+.095*Math.sin(t*.35),y+.085*Math.sin(t*.51),t);
    }
  }
  function wake() {
    if(frame || !visible.size || document.hidden) return;
    last=0;
    frame=requestAnimationFrame(draw);
  }
  const exposure=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      if(isIntersecting) visible.add(target);
      else visible.delete(target);
      target.classList.toggle("playing",isIntersecting);
    }
    wake();
  },viewport);
  for(const stage of document.querySelectorAll(".scene .depth-scene")) {
    exposure.observe(stage);
    const mount=stage.closest("#summer") ? mountPrinceton : stage.closest("#hk") ? mountCentral : mountCourt;
    mount(stage,scene=>{ scenes.set(stage,scene); wake(); },reduced);
  }
  window.addEventListener("admitsync:chapter-settled",wake);
  reduced.addEventListener("change",wake);
  document.addEventListener("visibilitychange",wake);
  return (a,b)=>{tx=a;ty=b;};
}
