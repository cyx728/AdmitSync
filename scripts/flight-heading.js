// Reflect leftward motion into the right half-plane. A small positive
// horizontal component keeps even vertical climbs and dives facing right.
export function rightBearing(dx,dy) {
  return Math.atan2(-dy,Math.max(Math.abs(dx),Math.abs(dy)*.24));
}

// Align the actual fold with the model's local X axis before banking.
// The portrait glider has a different keel angle from the landscape one.
export function foldAngle(plane) {
  if(plane.userData.trim===undefined) {
    const fold=plane.getObjectByName("Keel").geometry.attributes.position;
    plane.userData.trim=Math.atan2(fold.getY(1)-fold.getY(0),fold.getX(1)-fold.getX(0));
  }
  return plane.userData.trim;
}

export function aimPlane(plane,heading,roll,pitch) {
  plane.rotation.set(roll,pitch,heading,"ZYX");
  plane.rotateZ(-foldAngle(plane));
}

// Follow the visible slope in transit, then ease into the resting pose
// at either end. Reversing changes the wake, never the facing side.
export function flightTrack() {
  const points=[];
  let previous,heading,course,direction=0;
  return (p,x,h,now,bearing,reset=false)=>{
    const here={p,x,h,now};
    const distance=Math.abs(p-Math.round(p));
    const dt=previous ? Math.max(0,Math.min(24,now-previous.now)) : 0;
    if(reset || !previous || Math.abs(p-previous.p)>.5) {
      points.length=0;
      direction=0;
      heading=course=bearing;
    } else {
      const sign=Math.sign(p-previous.p);
      if(sign && direction && sign!==direction) points.length=0;
      if(sign) direction=sign;
      const dx=x-previous.x,dy=h-previous.h;
      if(Math.hypot(dx,dy)>.05) {
        course=rightBearing(dx,dy);
        if(!points.length) points.push(previous);
        points.push(here);
      }
      while(points.length>64 || (points.length && now-points[0].now>760)) points.shift();
    }
    previous=here;
    const t=Math.min(1,distance/.16);
    const target=bearing+(course-bearing)*t*t*(3-2*t);
    const change=target-heading;
    const limit=dt*.012;
    heading+=Math.max(-limit,Math.min(limit,change));
    const steering=Math.abs(change)>limit+.0001;
    return {heading,steering,points,opacity:Math.min(1,distance/.045)};
  };
}
