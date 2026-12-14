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

// The model uses positive Y up, while screen coordinates increase down.
// Keep the last course when scrolling stops. A reversal flips the tangent
// immediately and starts a new trail at the turning point.
export function flightTrack() {
  const points=[];
  let previous,heading,direction=0;
  return (p,x,h,now,bearing,reset=false,tangent=null)=>{
    const here={p,x,h,now};
    const distance=Math.abs(p-Math.round(p));
    if(reset || !previous || Math.abs(p-previous.p)>.5) {
      points.length=0;
      direction=0;
      heading=bearing;
    } else {
      const sign=Math.sign(p-previous.p);
      if(sign && direction && sign!==direction) points.length=0;
      if(sign) direction=sign;
      const dx=x-previous.x,dy=h-previous.h;
      if(sign && Math.hypot(dx,dy)>.0001) {
        // At an exact stop the next leg may already have been selected.
        // In that case use the final displacement on the incoming leg.
        heading=distance && tangent && Math.hypot(tangent.dx,tangent.dh)>.0001 ?
          Math.atan2(-sign*tangent.dh,sign*tangent.dx) : Math.atan2(-dy,dx);
        if(!points.length) points.push(previous);
        points.push(here);
      }
      while(points.length>64 || (points.length && now-points[0].now>760)) points.shift();
    }
    previous=here;
    return {heading,points,opacity:Math.min(1,distance/.045)};
  };
}
