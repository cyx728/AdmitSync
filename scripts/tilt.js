import { Euler, Quaternion, Vector3 } from "../assets/vendor/three/three.module.min.js";

const rad=Math.PI/180;
const labels={
  off:["启用陀螺仪","Enable tilt"],
  on:["陀螺仪已开","Tilt on"],
  waiting:["等待感应","Connecting"],
  denied:["未获授权","Not allowed"],
  unavailable:["传感器不可用","Unavailable"],
};

// A touch-capable laptop may expose DeviceOrientationEvent too. Use the
// device family rather than the viewport width or touch support alone.
function mobileDevice() {
  const ua=navigator.userAgent;
  return navigator.userAgentData?.mobile ||
    /Android|iPhone|iPod|iPad|Mobile/i.test(ua) ||
    (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
}

// Compare orientations in the phone's initial coordinate frame. This avoids
// jumps at the beta/gamma wraparound when a phone is held upright.
export function tiltControl(reduced,steer,viewport) {
  const api=window.DeviceOrientationEvent;
  if(!window.isSecureContext || !api || !mobileDevice()) return;
  const button=document.querySelector("#intro .tilt");
  const canRequest=typeof api.requestPermission==="function";
  const angles=new Euler(0,0,0,"ZXY"),attitude=new Quaternion(),normal=new Vector3();
  const visible=new Set();
  let origin=null,enabled=true,granted=false;
  let manual=false;
  let listening=false,state="off",timer,asking=false;

  function label() {
    button.hidden=reduced.matches || !manual;
    button.disabled=asking;
    button.setAttribute("aria-pressed",String(listening && state==="on"));
    button.querySelector("span").textContent=labels[state][document.documentElement.lang==="en-US"?1:0];
  }
  function calibrate() {
    origin=null;
    steer(0,0);
  }
  function response(value) {
    return Math.sign(value)*Math.min(1,Math.max(0,Math.abs(value)-.013)/.30);
  }
  function read({alpha,beta,gamma}) {
    if(!listening || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
    attitude.setFromEuler(angles.set(beta*rad,gamma*rad,(alpha??0)*rad));
    if(!origin) {
      if(!granted) manual=false;
      granted=true;
      origin=attitude.clone().invert();
      clearTimeout(timer);
      state="on";
      label();
    }
    normal.set(0,0,1).applyQuaternion(attitude.premultiply(origin));
    const rotation=(screen.orientation?.angle ?? window.orientation ?? 0)*rad;
    const c=Math.cos(rotation),s=Math.sin(rotation);
    steer(response(c*normal.x-s*normal.y),response(-s*normal.x-c*normal.y));
  }
  function sync() {
    const active=visible.size>0 && enabled && !reduced.matches && !document.hidden;
    if(active!==listening) {
      listening=active;
      calibrate();
      clearTimeout(timer);
      if(active) {
        state="waiting";
        window.addEventListener("deviceorientation",read);
        // Some browsers expose requestPermission() even when usable
        // readings are already available. Probe without asking for access.
        if(canRequest) timer=setTimeout(()=>{
          if(origin || !listening || asking) return;
          if(!granted) {
            state="off";
            manual=true;
            label();
          } else if(manual) {
            enabled=false;
            state="unavailable";
            sync();
          }
        },granted?3500:900);
      } else {
        window.removeEventListener("deviceorientation",read);
      }
    }
    label();
  }
  button.addEventListener("click",async()=>{
    if(asking || !manual) return;
    if(granted) {
      enabled=!enabled;
    } else {
      asking=true;
      enabled=false;
      sync();
      try {
        granted=await api.requestPermission()==="granted";
      } catch {
        granted=false;
      } finally {
        asking=false;
      }
      enabled=granted;
      if(!granted) {
        state="denied";
        label();
        return;
      }
    }
    state=enabled?"waiting":"off";
    sync();
  });
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      if(entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    sync();
  },viewport);
  for(const section of document.querySelectorAll("#intro,#us,#hk,#uk,#other,#summer")) observer.observe(section);
  reduced.addEventListener("change",sync);
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("admitsync:language",label);
  if(screen.orientation?.addEventListener) screen.orientation.addEventListener("change",calibrate);
  else window.addEventListener("orientationchange",calibrate);
}
