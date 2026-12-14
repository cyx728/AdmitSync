// Screen coordinates, with the sign of vertical motion preserved.
// Each knot shares a tangent across both adjacent cubic segments.
const rad=Math.PI/180;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const mix=(a,b,t)=>a+(b-a)*t;
const headings={us:8,hk:172,uk:8,other:-23.44,summer:172,flags:8,map:172,about:8};
export const restAngle=id=>(headings[id] ?? 14)*rad;

function sample([a,b,c,d],t) {
  const v=1-t;
  const x=a[0]*v**3+3*v*t*(b[0]*v+c[0]*t)+d[0]*t**3;
  const h=a[1]*v**3+3*v*t*(b[1]*v+c[1]*t)+d[1]*t**3;
  const dx=3*((b[0]-a[0])*v*v+2*(c[0]-b[0])*v*t+(d[0]-c[0])*t*t);
  const dh=3*((b[1]-a[1])*v*v+2*(c[1]-b[1])*v*t+(d[1]-c[1])*t*t);
  return {x,h,dx,dh};
}

// Build only on layout changes. Invert distance along the whole path so
// that a short handle or an extra knot cannot stall or accelerate a turn.
function byDistance(parts) {
  const steps=80,lengths=[0];
  let total=0,previous=sample(parts[0],0);
  for(const curve of parts) {
    for(let i=1;i<=steps;i++) {
      const point=sample(curve,i/steps);
      total+=Math.hypot(point.x-previous.x,point.h-previous.h);
      lengths.push(total);
      previous=point;
    }
  }
  const at=fraction=>{
    const distance=total*clamp(fraction,0,1);
    let lo=0,hi=lengths.length-1;
    while(hi-lo>1) {
      const mid=(lo+hi)>>1;
      if(lengths[mid]<distance) lo=mid;
      else hi=mid;
    }
    const t=(distance-lengths[lo])/(lengths[hi]-lengths[lo] || 1);
    const part=Math.floor(lo/steps);
    return sample(parts[part],(lo%steps+t)/steps);
  };
  return {at,length:total};
}

// The home leg uses the original fold angle. The gate at the left limb
// of Earth receives the projected direction of the real 3D orbit.
export function makeRoute(from,to,a,b,width,top,height,hero,gate) {
  const narrow=width/height<1.08;
  const knots=[];
  function via(x,y,angle,handle=.2) {
    knots.push([x*width,top+y*height,-angle*rad,handle]);
  }
  const midY=((a[1]+b[1])*.5-top)/height;
  const key=from+"-"+to;
  switch(key) {
    case "us-hk": via(.94,midY,90,.28); break;
    case "hk-us": via(narrow ? .58 : .53,midY,-90,.3); break;
    case "hk-uk": via(narrow ? .46 : .49,.50,-80,.3); break;
    case "uk-hk": via(.94,.51,90,.28); break;
    case "uk-other": via(.92,narrow ? .25 : .23,116,.12); break;
    case "other-uk":
      via(Math.min(.78,a[0]/width+.085),Math.min(.86,(a[1]-top)/height+.19),-5,.21);
      break;
    case "summer-other":
      via(.063,.52,-84,.21);
      if(narrow) {
        via(.50,.16,-5,.16);
        via(.52,.37,130,.21);
      } else {
        const edge=Math.min(.798,b[0]/width);
        via(edge-.19,.37,-5,.22);
        via(edge+.14,.23,-90,.19);
        via(edge+.068,.067,-179,.09);
      }
      break;
    case "summer-flags": via(.063,.6,-83,.20); break;
    case "flags-summer": via(.94,.37,95,.24); break;
    case "flags-map":
      via(.93,.32,122,.16);
      via(.54,narrow ? .52 : .415,181,.22);
      break;
    case "map-flags":
      via(.062,.36,58,.15);
      via(.47,narrow ? .58 : .46,-3,.22);
      break;
    case "map-about": via(.066,.49,87,.27); break;
    case "about-map": via(.86,.62,-85,.27); break;
    case "us-intro":
      if(narrow) {
        via(.90,.32,-103,.24);
        via(.52,.235,-174,.21);
      } else via(.92,.4,120,.18);
      if(b[0]<width*.4) {
        via(.12,.61,130,.21);
        via(.091,.84,50,.12);
      } else {
        via(.31,.53,130,.20);
        via(.31,.755,25,.17);
      }
      break;
  }
  function endpoint(id,p) {
    const angle=id==="intro" ? hero : id==="other" && gate ?
      Math.atan2(gate.tangent.y,gate.tangent.x) : restAngle(id);
    return [p[0],p[1],angle,id==="other" ? .22 : .29];
  }
  knots.unshift(endpoint(from,a));
  knots.push(endpoint(to,b));
  const parts=[];
  // Bound the handle length, never the direction. This keeps the
  // take-off and landing bearings exact on short phones as well.
  function handle([x,y,angle,factor],sign,chord) {
    const dx=sign*Math.cos(angle),dy=-sign*Math.sin(angle);
    const horizontal=(dx<0 ? x-width*.032 : width*.967-x)/(Math.abs(dx) || 1);
    const vertical=(dy<0 ? y-top-height*.025 : top+height*.978-y)/(Math.abs(dy) || 1);
    const length=Math.max(1,Math.min(chord*.56,Math.min(width,height)*factor,horizontal,vertical));
    return [x+dx*length,y+dy*length];
  }
  for(let i=1;i<knots.length;i++) {
    const start=knots[i-1],end=knots[i];
    const chord=Math.hypot(end[0]-start[0],end[1]-start[1]);
    parts.push([start,handle(start,1,chord),handle(end,-1,chord),end]);
  }
  const {at,length}=byDistance(parts);
  function route(u) {
    const point=at(u);
    const growth=clamp(from==="intro" ? u*2.6 : to==="intro" ? 1-(1-u)*2.6 : u,0,1);
    point.span=mix(a[2],b[2],growth*growth*(3-2*growth))*(1-.1*Math.sin(Math.PI*u));
    return point;
  }
  route.arcLength=length;
  return route;
}
