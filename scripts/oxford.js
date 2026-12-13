import * as T from "../assets/vendor/three/three.module.min.js";

// Architectural model units, with the same downward y convention as the other
// dioramas. Each building has a ground plan, an elevation and its own local axes.
const pi=Math.PI, ground=408;
const sandstone=0xe5b278, ashlar=0xf4cc94, trim=0xffdca2, slate=0xa57759;
const glass=0x774228, recess=0x904821, ochre=0xc78c56;

export function oxford(s) {
  const batches=new Map(), shapes=new Map();
  const pitch=.107;
  const stage=new T.Matrix4().makeTranslation(195,-195,0)
    .multiply(new T.Matrix4().makeRotationX(pitch))
    .multiply(new T.Matrix4().makeTranslation(-195,195,0));
  let axes=stage;
  function frame(x,z,a,draw) {
    const saved=axes;
    axes=saved.clone().multiply(new T.Matrix4().makeTranslation(x,0,z))
      .multiply(new T.Matrix4().makeRotationY(a));
    draw();
    axes=saved;
  }

  // Reuse stone and window profiles and bake their transforms into batches.
  const v=new T.Vector3(), normal=new T.Matrix3(), transform=new T.Matrix4();
  function geometry(id,create) {
    if(!shapes.has(id)) shapes.set(id,create());
    return shapes.get(id);
  }
  function place(part,g,ink,x,y,z,w=1,h=1,d=1,rx=0,rz=0) {
    const key=part+ink;
    if(!batches.has(key)) batches.set(key,{part,ink,points:[],normals:[],indices:[]});
    const {points,normals,indices}=batches.get(key);
    transform.makeRotationFromEuler(new T.Euler(rx,0,rz)).scale(v.set(w,h,d)).setPosition(x,-y,z);
    transform.premultiply(axes);
    normal.getNormalMatrix(transform);
    const start=points.length/3;
    const {position,normal:n}=g.attributes;
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(transform);
      points.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyNormalMatrix(normal);
      normals.push(v.x,v.y,v.z);
    }
    if(g.index) for(const i of g.index.array) indices.push(start+i);
    else for(let i=0;i<position.count;i++) indices.push(start+i);
  }
  const cube=new T.BoxGeometry();
  function box(part,x,y,z,w,h,d,ink=ashlar,rx=0,rz=0) {
    place(part,cube,ink,x,y,z,w,h,d,rx,rz);
  }
  function drum(x,y,z,r,h,ink=trim,sides=12,ratio=1) {
    const g=geometry("drum"+sides+"/"+ratio,()=>new T.CylinderGeometry(ratio,1,1,sides));
    place("Turned stone",g,ink,x,y,z,r,h,r);
  }
  function orb(x,y,z,r,ink=trim) {
    place("Finials",geometry("orb",()=>new T.SphereGeometry(1,10,7)),ink,x,y,z,r,r,r);
  }
  function slope(x,y,z,u,b,width,depth,ink=trim) {
    box("Carved mouldings",(x+u)/2,(y+b)/2,z,Math.hypot(x-u,y-b),width,depth,ink,0,Math.atan2(y-b,u-x));
  }
  function gable(x,y,z,w,rise,depth,ink=ashlar) {
    const g=geometry("gable",()=>{
      const shape=new T.Shape([new T.Vector2(-.5,0),new T.Vector2(0,1),new T.Vector2(.5,0)]);
      return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
    });
    place("Pediments",g,ink,x,y,z-depth,w,rise,depth);
    for(const side of [-1,1]) slope(x,y-rise,z,x+side*w/2,y,Math.min(2,w*.08),2.2);
  }
  function pinnacle(x,y,z,h) {
    const r=h*.093;
    box("Spire base",x,y-h*.12,z,2*r,h*.24,2*r);
    drum(x,y-h*.55,z,r*1.13,h*.75,trim,8,.04);
    for(let i=0;i<4;i++) drum(x,y-h*(.31+.15*i),z,r*(1.1-.19*i),.95,ashlar,6);
    orb(x,y-h*.95,z,h*.031);
  }
  function gothic(x,y,z,w,h,lights=3) {
    const r=w/2, spring=y+Math.min(w*.72,h*.44),pen=Math.min(1,w*.053);
    const arch=geometry("ogive",()=>{
      const shape=new T.Shape();
      shape.moveTo(-.5,0);
      shape.quadraticCurveTo(-.5,.62,0,1);
      shape.quadraticCurveTo(.5,.62,.5,0);
      return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:5});
    });
    place("Lancet glass",arch,glass,x,spring,z,w,spring-y,.7);
    box("Lancet glass",x,(spring+y+h)/2,z,w,y+h-spring,1.4,glass);
    for(let i=0;i<=lights;i++) {
      const dx=w*(i/lights-.5),top=y+(spring-y)*Math.abs(dx/r);
      box("Tracery",x+dx,(top+y+h)/2,z+1,pen,y+h-top,1.2);
      if(i===lights) continue;
      const a=x+dx,b=a+w/lights;
      slope(a,spring+pen,z+1,(a+b)/2,spring-w*.135,pen,.8);
      slope(b,spring+pen,z+1,(a+b)/2,spring-w*.135,pen,.8);
    }
    for(const side of [-1,1]) {
      let px=x,py=y;
      for(let i=1;i<=5;i++) {
        const t=i/5,u=x+side*r*t*(2-t),v=y+(spring-y)*t*(.76+.24*t);
        slope(px,py,z+1,u,v,pen*1.6,1.65);
        px=u;py=v;
      }
    }
    box("Sills",x,y+h,z+1,w+2*pen,pen*2,2);
    if(w>12) {
      box("Tracery",x,y+h*.7,z+1,w,pen,1.4);
      const ring=geometry("rose",()=>new T.TorusGeometry(1,.19,5,12));
      place("Rose windows",ring,trim,x,y+(spring-y)*.52,z+1.3,w*.112,w*.13,1);
    }
  }
  function sash(x,y,z,w,h) {
    box("Reveals",x,y,z,w+2,h+2,2,ochre);
    box("Glazing",x,y,z+1,w,h,.6,recess);
    for(let i=-2;i<=2;i++) box("Casements",x+i*w/4,y,z+1.5,i%2?.39:.72,h+1,1);
    for(let i=0;i<=4;i++) box("Casements",x,y+(i/4-.5)*h,z+1.6,w+.7,.58,1);
    for(const side of [-1,1]) box("Sills",x,y+side*(h/2+.6),z+1,w+3,1.4,3);
  }

  function parapet(width,y,z,spacing=9) {
    box("Parapets",0,y,z,width,8,3);
    box("Course",0,y+4,z,width+1,1.7,4.4,trim);
    const n=Math.max(2,Math.round(width/spacing));
    for(let i=0;i<n;i++) box("Merlons",width*((i+.5)/n-.5),y-6,z,width*.53/n,5,3);
  }
  function chimney(x,y,z,w,h) {
    box("Chimney",x,y-h/2,z,w,h,w,sandstone);
    for(const dy of [1,4]) box("Chimney cornice",x,y-h+dy,z,w+2,1.4,w+2);
    for(const side of [-1,1]) box("Pots",x+side*w*.24,y-h-1,z,w*.27,3,w*.6);
  }
  function hall(x,z,angle,w,d,eaves,rise,style="college") {
    frame(x,z,angle,()=>{
      box("College masonry",0,(eaves+ground)/2,0,w,ground-eaves,d,sandstone);
      const length=Math.hypot(d/2,rise);
      for(const side of [-1,1]) {
        const a=side*Math.atan2(rise,d/2);
        box("Slate roofs",0,eaves-rise/2,side*d/4,w+3,2,length+2,slate,a);
        for(let i=1;i<length/4;i++) {
          box("Tile seams",0,eaves-rise+4*i*Math.abs(Math.sin(a))-1,side*4*i*Math.cos(a),w+2,.45,.55,ochre);
        }
        frame(0,side*d/2,side===1?0:pi,()=>{
          const n=Math.max(2,Math.round(w/25));
          for(let i=0;i<n;i++) {
            const cx=w*((i+.5)/n-.5);
            const wh=style==="chapel"?43:26;
            gothic(cx,eaves+12,1,Math.min(16,.62*w/n),wh);
            for(let y=eaves+wh+35;y<ground-12;y+=36) sash(cx,y,0,10,17);
            if(i>0) {
              box("Buttresses",cx-w/(2*n),(eaves+ground)/2,1,3.5,ground-eaves,5);
              if(style==="chapel") pinnacle(cx-w/(2*n),eaves,2,26);
            }
          }
          if(style!=="house") parapet(w,eaves,0);
          if(style==="college" && rise>13) {
            for(let i=0;i<2;i++) {
              const dx=(i-.5)*w*.44;
              box("Dormers",dx,eaves-6,-6,8,8,11);
              gable(dx,eaves-10,.3,10,6,12);
              sash(dx,eaves-6,0,5,6);
            }
          }
        });
        frame(side*w/2,0,side*pi/2,()=>{
          gable(0,eaves,1,d+2,rise,2);
          gothic(0,eaves+4,1,d*.48,Math.min(50,ground-eaves-4),4);
          if(eaves<300) sash(0,eaves+78,0,12,20);
        });
      }
      box("Ridge",0,eaves-rise,0,w+4,2.6,2.4);
      for(const dx of [-.34,.26]) chimney(w*dx,eaves-3,0,7,rise+9);
    });
  }

  function tower(x,z,y,w,angle,spire=false) {
    frame(x,z,angle,()=>{
      box("Tower masonry",0,(y+ground)/2,0,w,ground-y,w,sandstone);
      for(let i=0;i<4;i++) frame(0,0,i*pi/2,()=>{
        const edge=w/2;
        parapet(w,y,edge,7);
        for(let j=0;j<2;j++) gothic((j-.5)*w*.34,y+9,edge+1,w*.28,32,2);
        for(const dy of [46,91,131]) {
          box("Course",0,y+dy,edge,w,2,4);
          if(y+dy<ground-41) gothic(0,y+dy+5,edge+1,w*.49,31);
        }
        box("Turrets",edge,(y+ground)/2,edge,5,ground-y,5);
        pinnacle(edge,y,edge,spire?36:27);
        if(spire) {
          gable(0,y-2,edge+1,w*.67,21,4);
          gothic(0,y-16,edge+1,8,17,2);
          pinnacle(0,y-19,edge,17);
        }
      });
      if(spire) {
        drum(0,y-41,0,w*.48,91,ochre,8,.024);
        for(let i=0;i<8;i++) frame(0,0,i*pi/4,()=>{
          box("Spire ribs",0,y-41,w*.245,1.2,92,1.3,trim,-Math.atan(w*.46/91));
        });
        orb(0,y-87,0,1.2);
        drum(0,y-89,0,.55,6,trim,6);
      }
    });
  }

  function library() {
    frame(195,0,0,()=>{
      const n=12;
      for(const [y,r,h,ink] of [[346,92,124,sandstone],[246,81,72,ashlar],[179,56,43,sandstone],
          [289,94,6,trim],[280,87,4,trim],[212,91,9,ashlar],[205,96,4,trim],
          [199,91,3,ashlar],[190,89,2,trim],[162,64,5,trim],[157,61,2,trim],[103,17,4,trim]]) {
        drum(0,y,0,r,h,ink,96);
      }
      // One complete radial bay per sector, including the rear of the rotunda.
      for(let i=0;i<n;i++) frame(0,0,(i-.15)*2*pi/n,()=>{
        const w=2*92*Math.sin(pi/n);
        box("Rusticated base",0,346,90,w,124,4,sandstone);
        gothic(0,296,92,17,35,4);
        gable(0,289,94,w,10,6);
        for(let j=0;j<16;j++) {
          const y=294+j*7;
          for(const side of [-1,1]) {
            box("Ashlar joints",side*16,y,92,14,.39,.7,ochre);
            box("Ashlar joints",side*(12+7*(j%2)),y+3.5,92,.38,7,.6,ochre);
          }
        }
        sash(0,237,82,13,20);
        gable(0,224,85,20,4,4);
        sash(0,267,82,12,12);
        for(const x of [-19,-14.5]) {
          drum(x,248,84,3.4,58,trim,24,.91);
          for(const [y,r,h] of [[277,4.4,4],[273,4,1.5],[221,3.8,4],[217,4.7,3]]) drum(x,y,84,r,h,ashlar,16);
          for(let j=0;j<8;j++) orb(x+3.7*Math.sin(j*pi/4),220,84+3.7*Math.cos(j*pi/4),.89);
        }
        for(let j=0;j<12;j++) {
          const x=(j-5.5)*3.8;
          box("Dentils",x,208,Math.sqrt(94**2-x*x),1.9,2,2,trim);
          if(j%2===0) {
            const z=Math.sqrt(88**2-x*x);
            drum(x,195,z,1.05,8,trim,8);
            orb(x,194,z,1.48);
          }
        }
        box("Balustrade piers",-20,194,86,6,13,6);
        orb(-20,185,86,3.2);
        sash(0,178,56,11,18);
        box("Dome piers",-14,178,56,5,30,7);
        orb(-14,154,57,2.8);
      });
      place("Cupola",geometry("cupola",()=>new T.SphereGeometry(1,96,36,0,2*pi,0,pi/2)),sandstone,0,165,0,56,62,56);
      for(let i=0;i<8;i++) frame(0,0,i*pi/4,()=>{
        const curve=new T.CatmullRomCurve3(Array.from({length:19},(_,j)=>{
          const a=j*pi/36;
          return new T.Vector3(0,-165+62*Math.cos(a),56*Math.sin(a));
        }));
        for(const x of [-1.3,1.3]) {
          place("Dome ribs",geometry("rib",()=>new T.TubeGeometry(curve,22,1.16,7)),trim,x,0,0);
        }
        frame(0,0,.05,()=>{
          place("Oculi",geometry("oculus",()=>new T.TorusGeometry(5,1.3,9,24)),trim,0,137,51);
          place("Oculus glass",geometry("lens",()=>new T.CircleGeometry(4,24)),glass,0,137,51);
        });
      });
      drum(0,99,0,12,4);
      drum(0,92,0,9.5,13,glass,24);
      for(let i=0;i<10;i++) drum(10*Math.sin(i*pi/5),92,10*Math.cos(i*pi/5),1,13);
      drum(0,86,0,12,2);
      place("Lantern",geometry("cap",()=>new T.SphereGeometry(1,32,14,0,2*pi,0,pi/2)),ashlar,0,86,0,11,11,11);
      orb(0,72,0,2.5);
      drum(0,69,0,.5,6);
    });
  }

  function enclosure(x1,z1,x2,z2,y) {
    const w=Math.hypot(x2-x1,z2-z1);
    frame((x1+x2)/2,(z1+z2)/2,Math.atan2(z1-z2,x2-x1),()=>{
      box("Court wall",0,(ground+y)/2,0,w,ground-y,9,sandstone);
      parapet(w,y,3,12);
      for(const side of [-1,1]) frame(0,0,side>0?0:pi,()=>{
        const n=Math.ceil(w/55);
        for(let i=0;i<n;i++) gothic(w*((i+.5)/n-.5),y+15,5,15,27);
      });
      box("Pier",w/2,(y+ground)/2,1,9,ground-y+6,12);
      pinnacle(w/2,y,2,47);
    });
  }
  box("Paving",195,ground+2,0,590,4,612,0xc9a374);
  box("Lawn",195,ground-.2,0,236,.4,218,0xc69857);
  // Northern quadrangle, St Mary's spire and the square bell tower.
  hall(184,-249,0,402,39,205,18);
  hall(192,-151,0,183,38,194,17);
  hall(119,-201,pi/2,56,28,195,17);
  hall(268,-201,pi/2,56,28,192,18);
  tower(68,-154,169,32,-.21,true);
  tower(341,-186,153,38,-.43);
  tower(9,-194,170,15,.18);
  for(const x of [277,298]) tower(x,-121,155,11,.15);
  // Separate chapel, west range and east range, with paths around the library.
  hall(42,-93,-.13,132,34,188,17);
  hall(350,-79,.14,97,52,183,14,"chapel");
  hall(332,-10,pi/2,75,35,254,19);
  hall(56,-36,pi/2,70,31,235,15);
  hall(34,30,-.16,142,52,214,20);
  hall(369,66,.15,142,56,251,20);
  tower(136,-107,182,14,.13);
  tower(394,-148,166,24,.31);
  // The west and east walks continue around the front court.
  hall(18,97,pi/2,79,31,296,17,"house");
  hall(389,141,pi/2,94,37,309,23,"house");
  library();
  // South court. The ridge runs back from the large pointed window.
  hall(42,148,.15,108,78,332,66,"house");
  frame(90,193,.13,()=>{
    gable(0,333,1,86,69,18);
    box("South gatehouse",0,370,-7,84,74,16);
    gothic(0,304,2,40,81,5);
    pinnacle(0,265,0,24);
    for(const side of [-1,1]) pinnacle(41*side,334,0,39);
  });
  chimney(26,284,166,21,54);
  chimney(67,283,152,15,38);
  frame(23,181,0,()=>{
    box("Dormer",0,323,0,21,31,32);
    gable(0,308,16,24,18,32);
    gothic(0,310,17,13,24);
  });
  hall(364,208,.11,144,87,376,53,"house");
  enclosure(130,194,205,213,326);
  enclosure(205,213,266,171,317);
  enclosure(266,171,313,122,310);
  enclosure(313,122,412,137,297);
  enclosure(-27,186,48,194,349);
  enclosure(111,125,110,183,321);
  for(const {part,ink,points,normals,indices} of batches.values()) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    g.setIndex(indices);
    s.add(part,g,0,0,0,ink);
  }
  cube.dispose();
  for(const g of shapes.values()) g.dispose();

}
