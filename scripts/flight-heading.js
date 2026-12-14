// Align the actual fold with the model's local X axis before banking.
// The portrait glider has a different keel angle from the landscape one.
export function foldAngle(plane) {
  if(plane.userData.trim===undefined) {
    const fold=plane.getObjectByName("Keel").geometry.attributes.position;
    plane.userData.trim=Math.atan2(fold.getY(1)-fold.getY(0),fold.getX(1)-fold.getX(0));
  }
  return plane.userData.trim;
}

// Give a steep climb or dive some depth. This avoids a singular up
// direction at vertical without changing the projected flight path.
export function glidePitch(heading,arc) {
  const climb=Math.sin(heading);
  const t=Math.max(0,(Math.abs(climb)-.35)/.65);
  return .16*arc+(.55*climb-.16*arc)*t*t*(3-2*t);
}

// Project world up into the plane perpendicular to the nose. In a ZYX
// rotation the local Y and Z axes contribute these two vertical components.
// This keeps the keel below the wings even when travelling to the left.
export function aimPlane(plane,heading,bank,pitch) {
  const y=Math.cos(heading),z=Math.sin(heading)*Math.sin(pitch);
  const upright=Math.atan2(z,y);
  // The meshes have a built-in three-quarter view. As we turn left,
  // tip the upper surface towards the camera instead of exposing the back.
  const view=.57*(1-Math.cos(upright));
  const roll=upright-view+Math.max(-.24,Math.min(.24,bank));
  plane.rotation.set(roll,pitch,heading,"ZYX");
  plane.rotateZ(-foldAngle(plane));
}

// In screen coordinates Y increases downwards. Keep its sign, including
// on descents and when the user reverses a partially completed glide.
export function flightTrack() {
  const points=[];
  let previous,direction=0;
  return (p,x,h,now,reset=false)=>{
    const here={p,x,h,now};
    const sign=previous && Math.sign(p-previous.p);
    if(reset || !previous || Math.abs(p-previous.p)>.5) {
      points.length=0;
      direction=0;
    } else if(sign) {
      if(direction && sign!==direction) points.length=0;
      direction=sign;
      if(!points.length) points.push(previous);
      points.push(here);
    }
    while(points.length>64 || (points.length && now-points[0].now>620)) points.shift();
    previous=here;
    return points;
  };
}
