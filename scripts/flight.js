import * as T from "../assets/vendor/three/three.module.min.js";
import { glider, clouds, campus, harbour, globe, summer, pin, medallions, featherEdge } from "./models.js";

const scenes = [...document.querySelectorAll(".scene")];
const canvas = document.getElementById("world");
const trail = document.querySelectorAll("#flight-path path");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width:800px), (max-aspect-ratio:1/1)");
const clamp = (n, min=0, max=1) => Math.min(max,Math.max(min,n));
const mix = (a,b,t) => a+(b-a)*t;
const ease = t => t*t*(3-2*t);
const palette = [
  ["#edf6ff","#65b1fc"], ["#020e36","#244783"], ["#e4ddff","#afa0ea"],
  ["#fff6eb","#ffdaa2"], ["#eaf5ff","#bddaff"], ["#fff0dd","#ffad80"],
  ["#0c0d16","#262955"], ["#f9fbff","#e5eeff"], ["#fbf5e7","#fbf5e7"],
];

// Each keyframe gives the plane's landing position, span and heading.
const desktop = [[.505,.687,.35,-.24],[.84,.16,.088,-.31],[.24,.555,.088,-.22],
  [.158,.146,.086,-.24],[.865,.24,.081,-.45],[.164,.637,.085,-.28],
  [.84,.32,.074,-.38],[.16,.245,.074,-.16],[.84,.29,.07,-.32]];
const phone = [[.49,.666,.75,-.22],[.74,.55,.147,-.3],[.225,.62,.155,-.3],
  [.21,.55,.144,-.19],[.82,.618,.14,-.24],[.72,.59,.15,-.21],
  [.857,.095,.113,-.32],[.12,.065,.106,-.3],[.83,.318,.131,-.27]];

function start() {
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:"low-power" });
  renderer.autoClear = false;
  const camera = new T.PerspectiveCamera(35,1,.2,80);
  camera.position.z = 15;
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xf9fcff,0x95afea,1.57));
  const key = new T.DirectionalLight(0xfff8ed,2.23);
  key.position.set(-4,7,4);
  scene.add(key);
  const rim = new T.DirectionalLight(0xb9deff,1.05);
  rim.position.set(4,3,-2);
  scene.add(rim);
  const plane = glider();
  const sets = [];
  const crestImage=document.querySelector(".crests");
  let boat;
  const builders = [clouds,campus,g=>{boat=harbour(g);},g=>campus(g,true),g=>globe(g,wake),summer,g=>pin(g,true),g=>pin(g,false),
    g=>medallions(g,crestImage,wake).catch(()=>{ /* Keep the HTML poster. */ })];
  function model(i) {
    if (!sets[i]) {
      const group=new T.Group();
      builders[i](group);
      sets[i]=group;
    }
    return sets[i];
  }

  let width, height, top, stops, copies, bounds, raf=0, last=0;
  const sky = document.querySelector(".journey");
  const colors = palette.map(pair=>pair.map(c=>new T.Color(c)));
  const shade = new T.Color();
  function resize() {
    width=innerWidth; height=innerHeight;
    top=document.querySelector(".mast").offsetHeight;
    stops=scenes.map(s=>s.offsetTop-top);
    bounds=scenes.map(s=>{
      const el=s.querySelector(".copy");
      return { left:el.offsetLeft-12, right:el.offsetLeft+el.offsetWidth+12,
        top:el.offsetTop+s.offsetTop-10, bottom:el.offsetTop+s.offsetTop+el.offsetHeight+10 };
    });
    copies=bounds.map((box,i)=>box.bottom-10-scenes[i].offsetTop);
    renderer.setPixelRatio(Math.min(devicePixelRatio,compact.matches?1.4:1.65,Math.sqrt(2800000/(width*height))));
    renderer.setSize(width,height,false);
    wake();
  }

  // Off-axis perspective keeps each diorama centered in its own part of the page.
  function draw(group,x,y,unit) {
    camera.setViewOffset(width,height,width/2-x,height/2-y,width,height);
    group.scale.setScalar(30*Math.tan(35*Math.PI/360)*unit/height);
    scene.add(group);
    renderer.clearDepth();
    renderer.render(scene,camera);
    scene.remove(group);
  }

  function landscape(i,p,t,offset,h) {
    const small=compact.matches;
    if(small && (i===6 || i===7)) return;
    const g=model(i);
    const a=reduce.matches?0:p;
    const drift=Math.sin(t*.9);
    const room=h-copies[i];
    let x=.5, y=.7, unit=1;
    g.rotation.set(.08,-.12+a*.33,0);
    switch(i) {
      case 0:
        x=.5; y=.995;
        unit=Math.max(width/10.5,h/9);
        g.rotation.set(.09,.03*drift,0);
        break;
      case 1:
      case 3:
        x=small?.5:i===1?.78:.225;
        y=small?1-room*.385/h:i===1?.61:.615;
        unit=Math.min(width*(small?.144:.066),(small?room:h)/(i===1?6.2:7.4));
        g.rotation.set(.105+a*.07,(i===1?-.25:.24)+a*.41+.024*drift,0);
        break;
      case 2:
        y=small?.825:.795;
        unit=Math.min(Math.max(width/11.5,h/8.9),room/4.65);
        g.rotation.set(.166,.022+ .1*a,0);
        boat.position.set(.15+.34*Math.sin(t*.49)+a*2.6,-.46+.022*Math.sin(t*1.9),1.71);
        boat.rotation.z=.02*Math.sin(t*1.66);
        break;
      case 4:
        x=small?.5:.752;
        y=small?1-room*.5/h:.52;
        unit=Math.min(width*(small?.155:.083),(small?room:h)/5.9);
        g.rotation.set(.21,-1.53+a*1.7+.22*Math.sin(t*.42),-.12);
        break;
      case 5:
        y=.743;
        unit=Math.min(width*(small?.137:.098),room/5.25);
        g.rotation.set(.28+.11*a,-.18+.39*a+.055*drift,0);
        break;
      case 8:
        y=(crestImage.offsetTop+crestImage.offsetHeight/2)/h;
        unit=crestImage.offsetWidth/3840;
        g.rotation.set(.045+.23*a,.035*drift,0);
        g.children.forEach((layer,index)=>{
          const rise=ease(clamp(1+a*1.4+index*.035));
          layer.position.set(0,-(1-rise)*310+Math.sin(t+index*.72)*23,(3-index)*26);
          layer.scale.setScalar(.92+.08*rise);
          for (const part of layer.children) part.material.opacity=rise;
        });
        break;
      case 6:
      case 7:
        x=i===6?.14:.88; y=.22;
        unit=Math.min(width*.035,h*.053);
        g.rotation.set(.19,-.3+.48*a+.12*drift,-.1);
    }
    const float = i===4||i>5 ? drift*unit*.05 : 0;
    draw(g,width*x,offset+y*h+float+(i===2?-a*.105:a*Math.abs(a)*.11)*h,unit);
  }

  function frame(now) {
    raf=0;
    if (renderer.getContext().isContextLost()) return;
    const y=Math.max(0,scrollY);
    let i=0;
    while (i<8 && stops[i+1]<=y) i++;
    const next=Math.min(i+1,8);
    const t=reduce.matches?0:now/1000;
    const f=i===next?0:clamp((y-stops[i])/(stops[next]-stops[i]));
    const blend=ease(clamp((f-.12)/.76));
    const color=k=>shade.copy(colors[i][k]).lerp(colors[next][k],blend).getStyle();
    sky.style.backgroundImage="linear-gradient(168deg,"+color(0)+" 7%,"+color(1)+" 91%)";
    renderer.clear();
    // Feather the departing architecture at the chapter boundary, while
    // rendering the glider above that boundary in a separate depth pass.
    for (let j=Math.max(0,i-1);j<=next;j++) {
      const offset=stops[j]+top-y;
      const h=scenes[j].offsetHeight;
      if (offset>=height || offset+h<=top+1) continue;
      const progress=clamp((y-stops[j])/h,-1,1);
      renderer.setScissorTest(true);
      renderer.setScissor(0,height-offset-h,width,h);
      const edge=height-offset-h;
      featherEdge(edge,reduce.matches ? 0 : Math.min(128,Math.max(0,edge)),renderer.getPixelRatio());
      landscape(j,progress,t,offset,h);
      renderer.setScissorTest(false);
      scenes[j].style.setProperty("--phase",reduce.matches?0:progress.toFixed(3));
    }
    // Sample a single continuous route. Every dash is a position the glider
    // actually passes, in document coordinates, so reversing scroll retraces it.
    const frames=compact.matches?phone:desktop;
    const route=(position)=>{
      const k=clamp(Math.floor(position),0,7);
      const u=position-k;
      const a=frames[k], b=frames[k+1];
      const leg=stops[k+1]-stops[k];
      const dx=Math.min(width*.19,leg*.33);
      const depth=(height-top);
      const anchor=(n,index)=>{
        const resting=top+depth*n[1];
        if (!compact.matches || index===0 || index>=6) return resting;
        return Math.max(resting,top+copies[index]+36);
      };
      if (position<0) return [
        width*a[0]+position*width*.84,
        anchor(a,0)+Math.sin(-position*10)*depth*.082,
      ];
      // Cubic Hermite arcs have matching arrival and departure tangents.
      const wave=u*(1-u)*(1-2*u);
      return [
        width*mix(a[0],b[0],ease(u))+3*dx*wave,
        mix(stops[k]+anchor(a,k),stops[k+1]+anchor(b,k+1),ease(u))-dx*.83*wave,
      ];
    };
    const progress=i+f;
    const [x,worldY]=route(progress);
    const arc=Math.sin(Math.PI*f);
    const bob=Math.sin(t*1.28)*mix(5,2,clamp(progress));
    const yy=worldY-y+bob;
    const spanAt=k=>Math.min(frames[k][2]*width,(height-top)*(k===0?.64:.21));
    const size=ease(clamp(i===0?f*2.55:f));
    let span=mix(spanAt(i),spanAt(next),size)*(1-.12*arc);
    if (i===0 && !document.querySelector(".pinned-countdowns").hidden) span*=mix(.32,1,size);
    const [px,py]=route(Math.max(0,progress-.004));
    const [nx,ny]=route(Math.min(progress+.004,8));
    const angle=Math.atan2(ny-py,nx-px);
    const tilt=angle+(.27+mix(frames[i][3],frames[next][3],ease(f)))*(1-arc);
    const turn=clamp((.13-(nx-px)/width*155)*2.5);
    let path="", pen="M";
    const length=mix(.69,compact.matches?.31:.42,clamp(progress));
    for(let n=0;n<=42;n++) {
      const [tx,ty]=route(progress-length*(1-n/42));
      if (bounds.some(b=>tx>b.left && tx<b.right && ty>b.top && ty<b.bottom)) {
        pen="M";
        continue;
      }
      path+=pen+tx.toFixed(1)+" "+(ty-y+bob).toFixed(1);
      pen="L";
    }
    for (const line of trail) line.setAttribute("d",path);
    trail[0].parentElement.style.opacity=String(.91-.4*arc);
    plane.rotation.set(.51+.22*arc+.045*Math.cos(t*1.1),-.25+.51*turn,-tilt+.034*Math.sin(t),"ZXY");
    draw(plane,x,yy,span/5.06);
    document.body.classList.add("has-flight");
    if (!reduce.matches && !document.hidden) raf=requestAnimationFrame(tick);
  }
  function tick(now) {
    if (now-last<(compact.matches?32:24)) { raf=requestAnimationFrame(tick); return; }
    last=now; frame(now);
  }
  function wake() {
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(frame);
  }
  addEventListener("resize",resize);
  const observer=new ResizeObserver(resize);
  scenes.forEach(s=>{
    observer.observe(s);
    observer.observe(s.querySelector(".copy"));
  });
  observer.observe(crestImage);
  addEventListener("scroll",wake,{passive:true});
  reduce.addEventListener("change",wake);
  document.addEventListener("visibilitychange",wake);
  canvas.addEventListener("webglcontextlost",()=>{
    cancelAnimationFrame(raf);
    document.body.classList.remove("has-flight");
  });
  canvas.addEventListener("webglcontextrestored",resize);
  resize();
}

if (canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"})) start();
