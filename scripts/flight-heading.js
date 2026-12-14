const rad=Math.PI/180;
// Arrival bearings in degrees, first from above, then from below.
const rest={
  intro:[14,14], us:[34,151], hk:[-18,48], uk:[163,-136],
  summer:[-157,-112], flags:[53,-158], map:[119,-52], about:[-67,-67],
};
export function dockAngle(id,direction,compact=false) {
  if(compact && id==="summer") return (direction<0 ? -112 : 27)*rad;
  return (rest[id]?.[direction<0 ? 1 : 0] ?? 0)*rad;
}
const delta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// Align the actual fold with the model's local X axis before banking.
// The portrait glider has a different keel angle from the landscape one.
export function aimPlane(plane,heading,roll,pitch) {
  if(plane.userData.trim===undefined) {
    const fold=plane.getObjectByName("Keel").geometry.attributes.position;
    plane.userData.trim=Math.atan2(fold.getY(1)-fold.getY(0),fold.getX(1)-fold.getX(0));
  }
  plane.rotation.set(roll,pitch,heading,"ZYX");
  plane.rotateZ(-plane.userData.trim);
}

// Use the displayed position, not the document tangent. Page translation,
// native scroll catch-up and the live globe can all change the course.
export function flightTrack() {
  const points=[];
  let previous,heading,course,direction=0;
  return (p,x,h,now,id,compact=false,reset=false)=>{
    const here={p,x,h,now};
    const distance=Math.abs(p-Math.round(p));
    const dt=previous ? Math.max(0,Math.min(40,now-previous.now)) : 0;
    if(reset || !previous || Math.abs(p-previous.p)>.5) {
      points.length=0;
      if(!previous || Math.abs(p-previous.p)>.5) direction=0;
      heading=course=dockAngle(id,direction,compact);
    } else {
      const step=p-previous.p;
      const sign=Math.sign(step);
      if(sign && direction && sign!==direction) points.length=0;
      if(sign) direction=sign;
      const dx=x-previous.x,dy=h-previous.h;
      if(Math.hypot(dx,dy)>.05) {
        course=Math.atan2(-dy,dx);
        if(!points.length) points.push(previous);
        points.push(here);
      }
      while(points.length>56 || (points.length && now-points[0].now>650)) points.shift();
    }
    previous=here;
    // Use the shortest turn through ±π, including a mid-flight reversal.
    // Only ease into the chapter pose in the final few percent of a leg.
    const resting=dockAngle(id,direction,compact);
    const arriving=direction*(Math.round(p)-p)>=0;
    const t=arriving ? Math.min(1,distance/.075) : 1;
    const fly=t*t*(3-2*t);
    const target=course+delta(course,resting)*(1-fly);
    const change=delta(heading,target);
    const limit=Math.min(dt,24)*.019;
    heading+=Math.max(-limit,Math.min(limit,change));
    const steering=Math.abs(change)>limit+.0001;
    return {heading,steering,points,opacity:Math.min(1,distance/.045)};
  };
}
