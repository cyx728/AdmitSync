// Composite in a fixed back-to-front order. An opaque bottom scene keeps
// the sky extension covered. Retargeting starts at the actual mixed frame.
export function sceneBlend(from,target,progress) {
  const eased=progress*progress*(3-2*progress);
  let sum=0;
  return from.map((value,i)=>{
    const weight=value*(1-eased)+(i===target ? eased : 0);
    sum+=weight;
    return {weight,opacity:weight ? weight/sum : 0};
  });
}

// Decode ahead, but leave the main thread free while the page turns.
async function beforePaint(isCurrent) {
  if(!isCurrent() && document.documentElement.hasAttribute("data-chapter-turn")) {
    await new Promise(resolve=>window.addEventListener("admitsync:chapter-settled",()=>{
      requestAnimationFrame(()=>setTimeout(resolve,0));
    },{once:true}));
  }
  if(!isCurrent()) await new Promise(resolve=>{
    if(window.requestIdleCallback) window.requestIdleCallback(resolve,{timeout:600});
    else setTimeout(resolve,50);
  });
}

// All three chapters keep their own prepared layers. Images finished out
// of order never supersede the latest time selection, even on first load.
export function mountViews(stage,install,reduced,{views,fit,build,panelClass,onChange}) {
  const copy=stage.closest(".scene").querySelector(".copy");
  const portrait=matchMedia("(max-aspect-ratio: 23/20)");
  const scenes=Object.entries(views).map(([mode,view])=>{
    const panel=document.createElement("div");
    panel.className="time-view "+panelClass;
    panel.dataset.period=mode;
    panel.hidden=true;
    stage.append(panel);
    return {mode,view,panel,weight:0};
  });
  const selected=()=>scenes.find(s=>s.mode===document.documentElement.dataset.time) || scenes[0];
  let near=false,warmed=false,active,animation=0;
  let pose=[0,0,0];
  // Download all periods, but do not decode hidden photographs
  // into layers while another chapter is on screen. The first available
  // view (including a fallback) and explicit time changes never wait.
  const waiting=new Map();
  // A brief stop between wheel gestures is not a good time to start
  // decoding two more large photos. Explicit theme changes bypass this.
  let warmAt=0;
  window.addEventListener("admitsync:chapter-settled",()=>{warmAt=performance.now()+650;});
  const canWarm=()=>stage.classList.contains("playing") &&
    (reduced.matches || performance.now()>=warmAt) &&
    !document.documentElement.hasAttribute("data-chapter-turn");
  function resume(scene) {
    const ready=waiting.get(scene);
    if(!ready) return;
    waiting.delete(scene);
    ready();
  }
  async function paintWhenNeeded(scene,current) {
    await beforePaint(current);
    while(active && !current() && !canWarm()) {
      await new Promise(resolve=>waiting.set(scene,resolve));
      if(!current()) await beforePaint(current);
    }
  }

  function rectangle(scene) {
    const box=stage.getBoundingClientRect();
    return fit(scene.view,box.width,box.height,copy.getBoundingClientRect().bottom-box.top,portrait.matches);
  }
  function layout() {
    for(const scene of scenes) {
      if(!scene.frame) continue;
      const {left,top,width,height,scale,camera}=rectangle(scene);
      scene.camera=camera;
      scene.frame.classList.toggle("ultrawide",left>-18*scale);
      Object.assign(scene.frame.style,{left:left+"px",top:top+"px",width:width+"px",height:height+"px"});
    }
  }
  const observer=new ResizeObserver(layout);
  observer.observe(stage);
  observer.observe(copy);
  portrait.addEventListener("change",layout);
  install({move(x,y,t) {
    pose=[x,y,t];
    if(waiting.size && canWarm()) for(const scene of waiting.keys()) resume(scene);
    for(const scene of scenes) {
      if(!scene.panel.hidden) scene.move(x,y,t,scene.camera);
    }
  }});

  function show(target) {
    cancelAnimationFrame(animation);
    const from=scenes.map(s=>s.weight);
    const start=performance.now();
    function fade(now) {
      const animate=active && !document.hidden && !reduced.matches && stage.classList.contains("playing");
      const progress=animate ? Math.max(0,Math.min(1,(now-start)/950)) : 1;
      const blend=sceneBlend(from,scenes.indexOf(target),progress);
      let dominant=target;
      for(const [i,scene] of scenes.entries()) {
        const {weight,opacity}=blend[i];
        scene.weight=weight;
        if(weight && scene.panel.hidden) scene.move(...pose,scene.camera);
        scene.panel.hidden=!weight;
        scene.panel.style.opacity=opacity;
      }
      for(const scene of scenes) if(scene.weight>dominant.weight) dominant=scene;
      if(stage.dataset.view!==dominant.mode) {
        stage.dataset.view=dominant.mode;
        onChange?.(dominant.view);
      }
      animation=progress<1 ? requestAnimationFrame(fade) : 0;
    }
    fade(start);
    active=target;
  }

  async function prepare(scene) {
    const panel=scene.panel;
    const width=rectangle(scene).width*devicePixelRatio;
    const current=()=>scene===selected();
    Object.assign(scene,await build(scene,width,portrait.matches,current,()=>paintWhenNeeded(scene,current)));
    panel.append(scene.frame);
    layout();
    if(selected()===scene || (!active && selected().failed)) show(scene);
  }
  function load(scene) {
    if(scene.frame || scene.loading) return;
    scene.loading=true;
    prepare(scene).catch(error=>{
      console.warn("Could not load view",error);
      scene.failed=true;
      const fallback=scenes.find(s=>s.frame);
      if(!active && fallback) show(fallback);
    }).finally(()=>{
      scene.loading=false;
      // Let the requested photograph take the bandwidth and first paint.
      // A change of time still calls load immediately, even during decode.
      // Warm both alternatives after success or failure for fast revisits.
      if(!warmed) {
        warmed=true;
        for(const other of scenes) if(other!==scene) load(other);
      }
    });
  }
  function update() {
    const target=selected();
    resume(target);
    if(target.frame) {
      if(target!==active) show(target);
    } else if(near) load(target);
  }
  window.addEventListener("admitsync:time",update);
  new IntersectionObserver(entries=>{
    near=entries.at(-1).isIntersecting;
    if(!near) return;
    update();
  },{rootMargin:"100% 0px"}).observe(stage);
}
