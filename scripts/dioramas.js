import { globe } from "./globe.js?v=36064bec066a";
import { oxford } from "./oxford.js?v=c9d2afbd4ddf";
import { cloudVolume } from "./clouds.js?v=1a7ffa97ce1f";
import * as T from "../assets/vendor/three/three.module.min.js";

// Coordinates in the model builders use x right, y down and z toward the lens.
const pi = Math.PI;
const point = ([x,y,z]) => new T.Vector3(x,-y,z);
const sizes = {
  plane:[1672,941,640], "plane-mobile":[941,1672,202],
  america:[1254,1254,390], britain:[1254,1254,390], earth:[1254,1254,360],
  hk:[1672,941,660], summer:[1672,941,660],
};
const skies = {
  plane:[0xb9e0fc,0x60b4f8,0xe8f4ff],
  "plane-mobile":[0x90ceff,0x49a7fb,0xe4f6ff],
  america:[0x000a36,0x021148,0x061b5f],
  britain:[0xe8b887,0xf8d3a7,0xffdfab],
  hk:[0xd9cafc,0xe7d2fa,0xffcee9],
  summer:[0xffac80,0xffb487,0xe68757],
  earth:[0xc8def4,0xc6dcf1,0xcde6fa],
};

const finishes = {
  america:{
    "Hall":0xb5b1bb, "Window recesses":0x0e2249, "Mullions":0x787d98, "Transoms":0x888da6,
    "Drum":0x8d8fa8, "Clerestory":0xe9e8ed, "Great Dome":0xf4f2ff,
    "Dome ribs":0xdeddec, "Entablature":0xe4deec, "Steps":0xd5ced9,
    "Frieze":0xa59fb9, "Coffering":0x69627a, "Step risers":0x9691ae,
  },
  hk:{
    "Bank of China":0x8972b9, "Two IFC":0xb196cd,"Curtain wall":0xe4d9ef,
    "Central Plaza":0xb394d1,"Central Plaza crown":0xc8b1db,"Trusses":0xfff5fa,
    "Junk hull":0x96718b,"Masts":0x7f4764,"Crimson sails":0xf72350,
    "Cabin roof":0x833b54,"Cabin posts":0x663a62,"Cabin":0xf7d4ae,
    "Bamboo battens":0xff7396,"Gunnel":0xfce0da,"Glazing":0xffe3f6,
  },
  summer:{
    "Sun":0xffc537,"Sunbeams":0xffd151,"Brick wings":0xb53520,"Chimneys":0xc53a20,
    "Windows":0x582023,"Arches":0x582023,"Entrance":0x72281d,"Pediment":0xe15a32,
    "Chapel lantern":0xd07a54,"Roof":0xbd6b48,"Cupola":0xffeedb,
    "Cloth binding":0x152450,"Spine":0x162344,"Paper clouds":0xffe4ce,
    "Book edges":0xd78a4c,"Hills":0xf38032,"Distant hills":0xff9b3d,
  },
  earth:{"Orbit":0xfffaff},
};

function grain(shader) {
  shader.fragmentShader = shader.fragmentShader.replace("#include <colorspace_fragment>", `
    #include <colorspace_fragment>
    float fibre = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(0.06711,0.00584))));
    gl_FragColor.rgb += (fibre-0.5)*0.018;
  `);
}

function studio(key) {
  const [pixelsX,pixelsY,width]=sizes[key];
  const height=width*pixelsY/pixelsX;
  const camera=new T.OrthographicCamera(0,width,0,-height,1,2000);
  camera.position.z=1000;
  const scene=new T.Scene();
  const warm=key==="britain" || key==="summer";
  const night=key==="america";
  if(key==="britain") scene.background=new T.Color(0xefc69a);
  const skyLight=new T.HemisphereLight(warm?0xffeddf:0xfaf7ff,warm?0xd4936d:0x839ed9,night ? .99 : key==="hk" ? 2.35 : 1.39);
  const sun=new T.DirectionalLight(warm?0xffdfb1:0xfff6f3,night ? 2.42 : key==="hk" ? 1.25 : 2.65);
  const dx=warm || key==="earth" ? .68 : -.57;
  sun.target.position.set(width/2,-height/2,0);
  sun.position.copy(sun.target.position).add(new T.Vector3(dx*700,560,560));
  sun.castShadow=true;
  const r=Math.max(width,height)*.72;
  Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:100,far:1800});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.38;
  sun.shadow.bias=-.00012;
  sun.shadow.radius=3;
  const rim=new T.DirectionalLight(night?0x136dff:warm?0xffc68a:0xb3ddff,night ? 4.6 : 1.1);
  rim.position.set(-dx*2,.45,-.5);
  scene.add(skyLight,sun,sun.target,rim);
  const parts=new Map(), materials=new Map();
  let randomState=34273;
  function random() {
    randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;
    return randomState/4294967296;
  }

  function paint(hex) {
    if (!materials.has(hex)) {
      const material=new T.MeshStandardMaterial({color:hex,roughness:.86,side:T.DoubleSide});
      material.onBeforeCompile=grain;
      if(night) {
        // Blue reflected light along the right elevation and the recessed stairs.
        material.onBeforeCompile=shader=>{
          grain(shader);
          shader.vertexShader="varying vec3 facade;\n"+shader.vertexShader.replace("#include <project_vertex>", `
            #include <project_vertex>
            facade=(modelMatrix*vec4(transformed,1.)).xyz;
          `);
          shader.fragmentShader="varying vec3 facade;\n"+shader.fragmentShader.replace("#include <opaque_fragment>", `
            float edge=smoothstep(185.,382.,facade.x);
            float inner=smoothstep(128.,218.,-facade.y)*(1.-smoothstep(210.,299.,-facade.y));
            outgoingLight*=1.-.45*inner*(1.-smoothstep(0.,120.,facade.z));
            outgoingLight*=mix(vec3(1.14,1.08,1.),vec3(.16,.25,.65),edge*.87);
            outgoingLight+=vec3(0.,.07,.53)*edge*smoothstep(-132.,-40.,facade.y);
            #include <opaque_fragment>
          `);
        };
      }
      materials.set(hex,material);
    }
    return materials.get(hex);
  }
  function add(name, geometry, x=0,y=0,z=0,finish) {
    const ink=finish ?? finishes[key]?.[name] ?? (warm?0xffdcaa:0xfffbff);
    const mesh=new T.Mesh(geometry,ink.isMaterial ? ink : paint(ink));
    mesh.userData.part=name;
    mesh.position.set(x,-y,z);
    if (!parts.has(name)) {
      const group=new T.Group();
      group.name=name;
      parts.set(name,group);
      scene.add(group);
    }
    mesh.castShadow=mesh.receiveShadow=!mesh.material.isMeshBasicMaterial;
    parts.get(name).add(mesh);
    return mesh;
  }
  function sky() {
    const g=new T.PlaneGeometry(width*3,height*2,28,96);
    const p=g.attributes.position,colors=[];
    const [top,mid,low]=skies[key].map(hex=>new T.Color(hex));
    const isPlane=key.startsWith("plane");
    const knee=isPlane ? .66:.52;
    for(let i=0;i<p.count;i++) {
      const v=T.MathUtils.clamp(.5-p.getY(i)/height,0,1);
      const t=T.MathUtils.smoothstep(v,knee,isPlane ? .88:1);
      const c=top.clone().lerp(mid,Math.min(1,v/knee)).lerp(low,t);
      if (isPlane) {
        const edge=Math.min(1,Math.abs(p.getX(i)/width)*2);
        c.lerp(new T.Color(0x279bff),edge*v*.5);
      }
      if(key==="earth") {
        const d=(p.getX(i)/109)**2+((p.getY(i)+146)/13)**2;
        c.lerp(new T.Color(0x445b78),Math.exp(-d)*.96);
      }
      colors.push(...c.toArray());
    }
    g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    const backdrop=new T.MeshBasicMaterial({vertexColors:true});
    backdrop.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <colorspace_fragment>",`
        #include <colorspace_fragment>
        vec2 uvSky=gl_FragCoord.xy;
        float cloudlet=sin(uvSky.x*.009+sin(uvSky.y*.013))*cos(uvSky.y*.017);
        float haze=sin(uvSky.x*.046+cos(uvSky.y*.033))*cos(uvSky.y*.037);
        gl_FragColor.rgb+=.008*cloudlet+.003*haze;
      `);
    };
    add("Sky",g,width/2,height/2,-380,backdrop);
  }
  function block(name,x,y,z,w,h,d,finish) {
    return add(name,new T.BoxGeometry(w,h,d),x,y,z,finish);
  }
  function ball(name,x,y,z,rx,ry,rz=rx) {
    add(name,new T.SphereGeometry(1,36,22).scale(rx,ry,rz),x,y,z);
  }
  function column(name,x,y,z,rTop,rBottom,h,segments=36,finish) {
    return add(name,new T.CylinderGeometry(rTop,rBottom,h,segments),x,y,z,finish);
  }
  function pipe(name,path,r,steps=32,finish) {
    const curve = new T.CatmullRomCurve3(path.map(point));
    add(name,new T.TubeGeometry(curve,steps,r,8),0,0,0,finish);
  }
  const outline = vertices => vertices.map(([x,y])=>new T.Vector2(x,-y));
  function cut(name,vertices,z,depth,finish) {
    const shape = new T.Shape(outline(vertices));
    add(name,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),0,0,z-depth,finish);
  }
  function grid(name,n,m,sample,finish) {
    const g = new T.PlaneGeometry(1,1,n,m);
    for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) {
      const [x,y,z] = sample(i/n,j/m);
      g.attributes.position.setXYZ(j*(n+1)+i,x,-y,z);
    }
    g.computeVertexNormals();
    return add(name,g,0,0,0,finish);
  }
  function facet(name,finish,...vertices) {
    const g = new T.BufferGeometry().setFromPoints(vertices.map(point));
    g.setIndex(vertices.length===4 ? [0,1,2,0,2,3] : [0,1,2]);
    g.computeVertexNormals();
    return add(name,g,0,0,0,finish);
  }
  sky();
  return {key,pixelsX,pixelsY,paint,random,camera,scene,width,height,block,ball,column,pipe,cut,sky,grid,facet,add};
}

// Folded paper. Vertex tints define the blue bounce inside the pleats.
function plane(s,corners,z,scale) {
  const [tail,far,ridge,keel,fold,near,nose]=corners.map(([x,y],i)=>
    [x,y,z+scale*[-31,-45,0,4,19,66,0][i]]);
  const blue=s.key==="summer";
  const paper=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  paper.onBeforeCompile=grain;
  function face(name,vertices,white,navy) {
    const mesh=s.facet(name,paper,...vertices);
    const colors=(blue?navy:white).flatMap(hex=>new T.Color(hex).toArray());
    mesh.geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    mesh.castShadow=true;
  }
  face("Far wing",[tail,far,nose,ridge],[0xffffff,0xd4def1,0xffffff,0xf8faff],[0x174296,0x3675df,0x3473c9,0x2758bb]);
  face("Keel",[ridge,nose,keel],[0x6284b6,0xc4d7ef,0x38588a],[0x06173d,0x071846,0x0b1943]);
  face("Inner fold",[keel,nose,fold],[0xa7c6f1,0x477bb5,0x649bd9],[0x1d367c,0x132469,0x112869]);
  const lip=[ridge[0],ridge[1]+(keel[1]-ridge[1])*.39,z];
  face("Trailing edge",[tail,ridge,lip],[0xcad7e9,0x63799e,0x49658e],[0x0f2763,0x15265d,0x081645]);
  const edge=[near[0]+scale*47,near[1]-scale*16,z+scale*36];
  if(s.key==="plane-mobile") {
    face("Return fold",[keel,fold,[84,248,z+15]],[0x6f91ca,0x99b7ec,0xdcecff],[0,0,0]);
  }
  if(s.key==="plane") {
    face("Return fold",[fold,edge,nose],[0x6187cb,0x6391ca,0xe6f1ff],[0,0,0]);
    face("Wing underside",[fold,near,edge],[0x638ac5,0xa6cbec,0x759ede],[0,0,0]);
  }
  face("Near wing",[fold,nose,near],[0xe4edff,0xffffff,0xfdfdfd],[0x244187,0x3981eb,0x335ec3]);
}

async function clouds(s) {
  const mobile=s.key==="plane-mobile";
  const folds=mobile ?
    [[24,216],[96,202],[43,226],[44,261],[64,238],[99,262],[190,186]] :
    [[193,254],[224,220],[228,246],[230,292],[248,256],[299,271],[450,191]];
  const trail=mobile ? [[53,235,-80],[14,248,-42],[5,260,-25],[19,267,0],[54,262,67]] :
    [[-4,226,-82],[47,222,-55],[163,257,10],[228,262,98]];
  for (let i=0;i<12;i++) {
    const path=trail.map(([x,y,z],j)=>[x,y+(s.random()-.5)*(j===0?10:5),z+i*.3]);
    const mist=new T.MeshBasicMaterial({transparent:true,opacity:i ? .09 : .51,depthWrite:false});
    s.pipe("Vapour trail",path,i?1.1:.65,60,mist);
  }

  // The same lobes define the volume and the inspection mesh.
  const puffs=[];
  const w=s.width,h=s.height;
  for(let layer=0;layer<4;layer++) {
    for(let x=-10;x<w+28;x+=5+s.random()*12) {
      const side=Math.pow(Math.abs(2*x/w-1),3);
      const bank=mobile ? Math.exp(-(((x-166)/27)**2))*37 :
        36*Math.exp(-(((x-592)/45)**2))+side*35;
      const y=h*.83+layer*19+10*Math.sin(x/35+2*layer)+17*(s.random()-.5)-bank*(1-.1*layer);
      const z=-255+layer*65+s.random()*38;
      const r=8+layer*3+bank*.32+s.random()*14;
      puffs.push([x,y+r*.67,z,r]);
      for(let i=0;i<16;i++) {
        const a=s.random()*2*pi, b=s.random()*pi;
        const k=r*(.71+s.random()*.27);
        puffs.push([x+k*Math.cos(a)*Math.sin(b),y+r*.67+k*.85*Math.sin(a)*Math.sin(b),
          z+k*Math.cos(b),r*(.14+s.random()*.42)]);
      }
    }
  }
  // Offset taller foreground formations break up the distant horizon.
  for(let i=0;i<180;i++) {
    const x=w*s.random();
    const base=mobile ? 166 : 583;
    const lift=47*Math.exp(-(((x-base)/38)**2))+30*Math.exp(-(((x-19)/38)**2));
    const y=h+16-lift+11*Math.cos(x/37)+22*(s.random()-.5);
    puffs.push([x,y,-43+s.random()*26,8+s.random()*15]);
  }
  await cloudVolume(s,puffs);
  s.scene.userData.puffs=puffs;
  plane(s,folds,160,mobile ? .68 : 1);
}

// Cut stone mouldings and vertical glazing share the local frame of each opening.
function windowFrame(s,x,y,z,w,h,arched=false,angle=0) {
  const cos=Math.cos(angle), sin=Math.sin(angle);
  const bar=(dx,dy,width,height,d=1.2)=>{
    const mesh=s.block("Casements",x+dx*cos,y+dy,z-dx*sin,width,height,d);
    mesh.rotation.y=angle;
  };
  const pen=w*.067;
  for(const dx of [-w/2,0,w/2]) bar(dx,0,pen,h);
  for(const dy of [-h/2,0,h/2]) bar(0,dy,w,pen);
  bar(0,h/2+pen,w+pen*4,pen*2,2);
  if(arched) {
    const path=Array.from({length:11},(_,j)=>[x-w*.5*Math.cos(j*pi/10),y-h/2-w*.5*Math.sin(j*pi/10),z]);
    s.pipe("Archivolts",path,pen*.72,12);
    bar(0,-h/2-w*.25,pen,w/2);
  }
}

function portico(s) {
  s.add("Great Dome",new T.SphereGeometry(1,80,28,0,2*pi,0,pi/2).scale(125,100,125),195,134,-55);
  for(let i=-8;i<=8;i++) {
    const angle=i*pi/18;
    const rib=[];
    for(let j=0;j<=12;j++) {
      const t=j*pi/24;
      rib.push([195+125*Math.sin(angle)*Math.sin(t),134-100*Math.cos(t),-55+125*Math.cos(angle)*Math.sin(t)]);
    }
    s.pipe("Dome ribs",rib,1.05,16);
  }
  // Tilt the circular drum to expose the underside of the projecting cornices.
  const drum=new T.Group();
  drum.position.set(195,-122,-45);
  drum.rotation.x=-.29;
  s.scene.add(drum);
  function course(mesh) {
    mesh.position.sub(drum.position);
    drum.add(mesh);
  }
  for(const [y,r,h,ink] of [[142,131,45,0xc1bcca],[118,129,3,0xeff0ff],[109,126,16,0x555777],
      [102,126,4,0xe7e5ef],[100,124,2,0xada5b0],[97,123,4,0xf1eff6]]) {
    course(s.column("Drum",195,y,-45,r,r+1,h,112,ink));
  }

  for(let i=-10;i<=10;i++) {
    const a=i*pi/24;
    course(s.column("Clerestory",195+126*Math.sin(a),110,-45+126*Math.cos(a),3,3,14,8));
  }
  s.block("Hall",195,255,-78,400,188,108);
  for(let floor=0;floor<3;floor++) for(let i=0;i<9;i++) {
    const x=12+i*46;
    s.block("Window recesses",x,232+floor*40,-22,24,28,6);
    for(const offset of [-8,0,8]) s.block("Mullions",x+offset,232+floor*40,-18,1,28,3);
    s.block("Transoms",x,232+floor*40,-18,24,1.5,3);
    s.block("Sills",x,247+floor*40,-18,28,3,5);
  }
  for(const [y,w,h,z] of [[160,400,8,3],[127,304,13,90],[139,330,12,98],[154,351,18,95],[168,340,11,102]]) {
    s.block("Entablature",195,y,z,w,h,32);
  }
  for(const [y,w,z,h] of [[119,305,109,2],[130,319,115,3],[136,333,117,2],[141,330,119,2],
      [150,305,117,2],[164,351,117,3],[168,346,120,1],[171,343,121,2]]) {
    s.block("Mouldings",195,y,z,w,h,4);
    s.block("Frieze",195,y+h/2+1,z-1,w,1.5,3);
  }
  for (let x=40;x<352;x+=10) s.block("Dentils",x,145,114,5,4,5);
  s.block("Coffering",195,191,8,330,36,22);
  for (let j=0;j<5;j++) s.block("Coffering",195,175+j*6,80-j*14,328,1.8,6,0x787487);
  for(const side of [-1,1]) {
    for(let j=0;j<6;j++) s.block("Return cornices",195+side*179,161+j*6,5,36,3,18,0xc8c1d3);
  }
  for(let i=0;i<8;i++) {
    const x=46+42.6*i, dx=(i-3.5)*4.45;
    const center=x+dx/2;
    const shaft=new T.CylinderGeometry(8.5,12,151,120,1);
    const p=shaft.attributes.position;
    for(let j=0;j<p.count;j++) {
      const a=Math.atan2(p.getX(j),p.getZ(j));
      const flute=1+.027*Math.cos(20*a);
      p.setXYZ(j,p.getX(j)*flute-dx*p.getY(j)/151,p.getY(j),p.getZ(j)*flute);
    }
    shaft.computeVertexNormals();
    s.add("Fluted shafts",shaft,center,255,102);
    s.block("Abacus",x,175,102,26,4,28);
    for(const [y,r] of [[178,10],[181,9],[324,13],[328,14],[331,15]]) {
      s.column("Fillets",x+dx*(y-179)/151,y,102,r,r+.4,1.7,40);
    }
    for (const sign of [-1,1]) {
      s.add("Ionic volutes",new T.TorusGeometry(3.2,1.1,8,20),x+sign*9,179,114);
    }
    for(const sign of [-1,1]) {
      s.pipe("Scrolls",Array.from({length:25},(_,j)=>[x+sign*(9+Math.cos(j*.47)*j*.108),179+Math.sin(j*.47)*j*.108,115]),.38,26);
    }
    s.column("Bases",x+dx,331,103,13,16,14);
    s.block("Plinths",x+dx,340,103,33,7,33);
  }
  for(let i=0;i<10;i++) {
    const y=342+i*5.2,z=130+8*i;
    s.block("Steps",195,y,z,326+i*9,5.3,15,0xbeb8c9);
    s.block("Treads",195,y-2,z+8,326+i*9,1.1,2);
    s.block("Step risers",195,y+2,z+8,326+i*9,.75,1);
    for(const side of [-1,1]) s.block("Cheeks",195+side*(172+4*i),y-3,z,18,10,15);
  }
  plane(s,[[336,39],[346,37],[342,42],[342,47],[346,44],[351,46],[363,33]],25,.095);
}

function college(s) {
  oxford(s);
  plane(s,[[275,90],[283,88],[280,92],[280,97],[284,94],[289,95],[299,84]],40,.08);
}

function victoria(s) {
  const panels=[0xab8ac5,0xc7a8ce,0xc2a1dc,0x927fbb,0xe5c6e4,0xf4cbe8];
  function highrise(name,x,y,z,w,h,d) {
    const ink=panels[Math.floor(s.random()*panels.length)];
    s.block(name,x,y,z,w,h,d,ink);
    for(let i=1;i<w/2;i++) s.block("Glazing",x-w/2+i*2,y,z+d/2,.44,h,.4,0xffddf5);
    for(let i=1;i<h/3;i++) s.block("Mullion bands",x,y-h/2+3*i,z+d/2,w,.55,.6,0x927abb);
    s.block("Rooftop plant",x,y-h/2-1,z,w*.7,2,d*.7,ink);
  }
  for (let row=0;row<3;row++) {
    const ridge=Array.from({length:61},(_,i)=>[11*i,264+row*10+16*Math.cos(i/6)+3*Math.sin(i*3+row)-8*Math.exp(-(((i-28)/3)**2))]);
    s.cut("Victoria Peak",[[0,350],...ridge,[660,350]],-220+row*32,18,[0xe2c8ed,0xc9b1e4,0xa992cc][row]);
  }
  for (let i=0;i<49;i++) {
    const h=32+36*Math.sin(3*i+.3)**2;
    highrise("Waterfront",i*14,343-h/2,-90+22*Math.sin(i),12+s.random()*6,h,22);
  }
  for(let i=0;i<34;i++) {
    const x=i*20;
    const h=18+29*Math.cos(i*5)**2;
    highrise("Piers",x,344-h/2,-22+14*Math.sin(i*3),14+s.random()*7,h,15);
  }
  s.cut("Bank of China",[[153,342],[153,259],[162,239],[176,255],[176,342]],28,27);
  for(const x of [162,169]) s.column("Antennae",x,242,14,.48,.48,34);
  for(let j=0;j<3;j++) for(const sign of [-1,1]) {
    s.pipe("Trusses",[[164-11*sign,258+26*j,29],[164+11*sign,284+26*j,29]],.9,2);
  }
  s.cut("Two IFC",[[435,342],[435,222],[439,195],[443,188],[456,188],[462,209],[464,342]],34,30);
  for(let x=440;x<461;x+=3) s.block("Curtain wall",x,273,35,1,131,2);
  for(let y=208;y<341;y+=2) s.block("IFC floors",449,y,36,23,.45,1,0x765494);
  s.block("Central Plaza",520,300,18,18,84,22);
  s.column("Central Plaza crown",520,248,18,0,12,20,4);
  for(let y=260;y<340;y+=3) s.block("Plaza floors",520,y,30,18,.55,1);
  for(let i=0;i<26;i++) s.block("Glass piers",227+3*i,337,46,2,13,3,0x78578c);
  s.grid("Convention Centre",54,8,(u,v)=>[225+84*u,329+4*Math.sin(10*u)+v*10,48+v*20]);
  for(let i=0;i<4;i++) {
    s.grid("Harbour waves",180,9,(u,v)=>[660*u,342+8*i+3*Math.sin(31*u+i*2)+v*18,72+i*19+v*11+4*Math.sin(30*u+v*4)],[0xdfc2ed,0xc5a7e4,0xcca2db,0xae8bc6][i]);
  }
  s.cut("Junk hull",[[485,344],[517,351],[592,351],[619,342],[598,360],[563,366],[504,362]],160,22);
  s.pipe("Gunnel",[[485,344,161],[517,351,161],[592,351,161],[619,342,161]],1.1);
  s.block("Cabin",559,346,146,59,12,19);
  s.block("Cabin roof",559,339,146,66,3,24);
  for(let x=533;x<=586;x+=6) s.column("Cabin posts",x,345,157,.75,.75,10,8);
  for(const [x,y,w] of [[514,305,30],[573,280,53],[613,313,22]]) {
    s.column("Masts",x-w*.69,(350+y)/2,159,.7,1.1,360-y);
    const sail=(u,v)=>{
      const curve=Math.sin(pi*u);
      return [x+w*(u-.92+.13*v),y+(1-u)*w*.47+v*(337-y-(1-u)*w*.47)-curve*3,
        148+curve*w*.25+Math.sin(10*pi*v)*.67];
    };
    s.grid("Crimson sails",24,40,sail);
    for(let j=0;j<=5;j++) s.pipe("Bamboo battens",Array.from({length:9},(_,i)=>sail(i/8,j/5)),.48,9);
  }
}

async function atlas(s) {
  await globe(s);
  s.pipe("Orbit",[[300,71,-70],[323,96,-40],[302,139,49],[257,172,124],
    [196,200,148],[116,223,144],[52,232,86],[29,222,15],[35,204,-45],[60,182,-85]],3.3,144);
  plane(s,[[279,52],[303,45],[294,55],[297,73],[303,59],[315,69],[336,35]],152,.28);
}

function popUp(s) {
  for(const [x,y] of [[124,221],[280,230],[523,201]]) {
    for(let i=-2;i<=2;i++) s.ball("Paper clouds",x+12*i,y+3+Math.abs(i)*3, -123,14,14-4*Math.abs(i),4);
  }
  for(let i=0;i<3;i++) {
    const base=300+i*18;
    const ridge=Array.from({length:81},(_,j)=>[76+j*6.5,base-51*Math.exp(-(((j-13)/14)**2))+8*Math.sin(j*.21)]);
    s.cut("Hills",[[76,344],...ridge,[596,344]],-68+i*10,5,[0xff9136,0xde6924,0xc15620][i]);
  }
  s.block("Chapel cornice",434,225,-22,45,5,42);
  s.column("Chapel lantern",434,206,-22,15,16,34);
  s.ball("Cupola",434,194,-22,17,16);
  s.ball("Finial",434,171,-22,3,4);
  s.column("Fleuron",434,176,-22,1,1.5,10);
  for(const y of [194,218,222]) s.column("Cornices",434,y,-22,19,19,2);
  for(let i=0;i<10;i++) s.column("Lantern pillars",434+16*Math.cos(i*pi/5),206,-22+16*Math.sin(i*pi/5),1.5,1.8,24,10);
  s.cut("Roof",[[337,248],[414,224],[455,224],[529,248]],5,44);
  s.ball("Sun",366,202,-72,16,16,5);
  for(let j=0;j<15;j++) {
    const a=j*pi*2/15;
    const ray=(angle,r)=>[366+r*Math.cos(angle),202+r*Math.sin(angle)];
    s.cut("Sunbeams",[ray(a-.18,16),ray(a,30),ray(a+.18,16)],-78,1.5);
  }
  plane(s,[[160,199],[212,189],[178,206],[181,225],[187,211],[208,224],[245,183]],40,.32);
  s.block("Arcade shadow",262,301,-52,128,41,4,0xac4218);
  s.block("Arcade",262,280,-30,135,9,25);
  for(let i=0;i<6;i++){
    const x=214+i*17;
    s.column("Arcade pillars",x,296,-30,2.1,2.5,27);
    s.pipe("Round arch",[[x,292,-30],[x+2,285,-30],[x+8,282,-30],[x+15,285,-30],[x+17,292,-30]],2,16);
  }
  for (const [x,w,top] of [[176,66,249],[308,43,253],[434,184,239],[544,50,244]]) {
    s.cut("Brick wings",[[x-w/2,327],[x-w/2,top+11],[x,top],[x+w/2,top+11],[x+w/2,327]],16,52);
    s.pipe("Eaves",[[x-w/2,top+11,18],[x,top,18],[x+w/2,top+11,18]],1.2,2);
    s.block("Lintels",x,280,17,w,1,2);
    for (let dx=-w/2+10;dx<w/2-5;dx+=15) for (const y of [269,288]) {
      if(Math.abs(x+dx-434)<26) continue;
      windowFrame(s,x+dx,y,18.1,8,12,true);
      s.block("Windows",x+dx,y,16,8,12,3);
      s.ball("Arches",x+dx,y-6,16,4,4,1.5);
    }
  }
  for(const x of [342,361,514]) {
    s.block("Chimneys",x,242,-16,7,17,8);
    s.block("Chimney pots",x,233,-16,9,3,10);
  }
  s.cut("Entrance",[[419,294],[419,266],[425,257],[434,253],[443,257],[449,266],[449,294]],21,6);
  s.pipe("Fanlight",[[423,270,23],[426,261,23],[434,258,23],[442,261,23],[445,270,23]],1.2);
  for (const x of [425,431,437,443]) s.block("Doors",x,281,23,1,24,3);
  s.cut("Pediment",[[392,249],[434,225],[476,249]],43,21);
  s.pipe("Gable",[[392,249,45],[434,225,45],[476,249,45]],2,2);
  s.block("Cornice",434,248,44,80,3,5);
  for (const x of [404,416,452,464]) {
    s.column("Portico",x,273,38,3,4,50);
    for(const y of [252,292]) s.block("Capitals",x,y,38,10,4,10);
  }
  for(const y of [268,275,287]) s.block("Transoms",434,y,24,24,1,3);
  for(let i=0;i<6;i++) s.block("Stairway",434,294+i*3,46+i*6,36+8*i,3.2,9);
  s.cut("Page block",[[28,351],[76,301],[567,301],[633,351],[630,358],[520,350],[325,347],[139,351],[28,358]],57,22,0xbc6536);
  s.cut("Cloth binding",[[14,360],[54,325],[604,325],[645,360],[641,368],[14,368]],69,12);
  // The two signatures curl independently away from the recessed spine.
  for (const side of [-1,1]) for (let leaf=0;leaf<10;leaf++) {
    const page=(u,v)=>{
      const bow=Math.sin(pi*Math.sqrt(u));
      const fold=leaf*leaf/81;
      return [325+side*u*(277+21*v-29*fold),
        344-33*fold+v*(12+23*fold)-(12+23*fold)*bow-(6+14*fold)*u+u*u*7+fold*10*Math.exp(-u*8)
        +side*fold*4*Math.sin(5*u),
        86+v*119+leaf*2+bow*9];
    };
    const colors=[0x774121,0xc78b53,0xeaad7c,0x9d5028,0xffcc8a,0xb86430,0xfff3de,0xffdb94,0xffae34,0xff8922];
    s.grid("Curled pages",72,12,page,colors[leaf]);
    const lip=Array.from({length:65},(_,i)=>page(i/64,1));
    s.pipe("Gilt edges",lip,.42,70,leaf>6?0xffe594:0xffdaaf);
  }
  s.pipe("Binding trim",[[16,363,205],[155,360,205],[304,361,205],[322,365,205],[347,361,205],[641,363,205]],2,48,0x303a65);
  s.pipe("Spine",[[303,352,208],[312,364,209],[338,364,209],[347,352,208]],3.5);
}


// Only the listed meshes receive surface detail. The back and side faces
// use their base materials. The reference never becomes a scene background.
const surfaceGroups={
  america:[
    ["Great Dome","Dome ribs","Drum","Clerestory"],
    ["Hall","Window recesses","Mullions","Transoms","Sills","Coffering","Return cornices"],
    ["Steps","Treads","Step risers","Cheeks"],
    ["Dentils","Entablature","Mouldings","Frieze"],
    ["Fluted shafts","Abacus","Ionic volutes","Bases","Scrolls","Fillets","Plinths"],
  ],
  britain:[[
    "College masonry","Tower masonry","Slate roofs","Tile seams","Merlons","Parapets","Course","Turrets",
    "Dormers","Dormer","Chimney","Chimney cornice","Pots","Ridge","Buttresses","Spire base","Spire ribs",
    "Finials","Turned stone","Ashlar joints","South gatehouse","Court wall","Pier","Pediments","Rusticated base",
    "Sills","Tracery","Rose windows","Glazing","Lancet glass","Casements","Reveals","Carved mouldings",
    "Dome piers","Dome ribs","Cupola","Lantern","Oculi","Oculus glass","Balustrade piers","Dentils",
  ]],
  hk:[["Harbour waves","Waterfront","Piers","Glazing","Mullion bands","Two IFC","Central Plaza","Bank of China","Victoria Peak",
    "Curtain wall","IFC floors","Plaza floors","Rooftop plant","Glass piers","Convention Centre","Trusses"]],
  summer:[["Gilt edges","Curled pages","Page block","Cloth binding","Binding trim","Brick wings","Roof","Windows","Arches","Pediment","Entrance","Chimneys","Chapel lantern",
    "Casements","Lintels","Eaves","Cornice","Portico","Gable","Transoms","Doors","Fanlight","Stairway","Hills","Arcade","Chapel cornice","Lantern pillars","Chimney pots","Arcade pillars","Round arch"]],
};

async function addSurfaceDetail(s) {
  const names=new Set(surfaceGroups[s.key].flat());
  const atlas=new T.TextureLoader();
  let map;
  try {
    map=await atlas.loadAsync(new URL("../assets/images/home/"+s.key+".webp",import.meta.url).href);
  } catch {
    // Plain stone, paper and glass remain usable offline.
    return;
  }
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;
  map.minFilter=T.LinearFilter;
  const detail={value:1};
  s.scene.userData.detail=detail;
  const variants=new Map();
  s.scene.updateMatrixWorld(true);
  s.scene.traverse(mesh=>{
    if(!mesh.isMesh || !names.has(mesh.userData.part)) return;
    if(!variants.has(mesh.material)) {
      const material=mesh.material.clone();
      material.map=map;
      material.defines={...material.defines, CITY:s.key==="britain"?1:0};
      material.onBeforeCompile=shader=>{
        shader.uniforms.surfaceWeight=detail;
        shader.vertexShader="varying vec3 world;\n"+shader.vertexShader.replace("#include <project_vertex>",`
          world=(modelMatrix*vec4(transformed,1.)).xyz;
          #include <project_vertex>
        `);
        shader.fragmentShader="varying vec3 world;\nuniform float surfaceWeight;\n"+shader.fragmentShader
          .replace("#include <map_fragment>",`
            vec2 coord=vMapUv;
            #if CITY
              // Short parallax search for the recessed details of the sandstone.
              vec2 shift=vec2(viewMatrix[0].z,viewMatrix[1].z)*.022;
              float layer=0.;
              for(int i=0;i<6;i++){
                if(length(shift)<.00001 || length(shift)>.004) break;
                vec3 texel=texture2D(map,coord).rgb;
                float relief=dot(texel,vec3(.3,.55,.15));
                if(layer>=1.-relief) break;
                coord-=shift/6.;
                layer+=1./6.;
              }
            #endif
            vec3 surface=texture2D(map,coord).rgb;
          `)
          .replace("#include <opaque_fragment>",`
            // Baked light on carved faces, live shading on the reveals.
            float face=smoothstep(.0,.15,abs(normal.z));
            #if CITY
              float angle=1000.*length(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z-1.));
              face*=1.-smoothstep(18.,180.,angle);
            #endif
            vec3 finish=surface*(.978+.04*clamp(outgoingLight,0.,1.));
            outgoingLight=mix(outgoingLight,finish,surfaceWeight*face*.985);
            #include <opaque_fragment>
          `);
      };
      variants.set(mesh.material,material);
    }
    mesh.material=variants.get(mesh.material);
    const g=mesh.geometry,p=g.attributes.position,v=new T.Vector3();
    const uv=new T.BufferAttribute(new Float32Array(p.count*2),2);
    for(let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      uv.setXY(i,v.x/s.width,1+v.y/s.height);
    }
    g.setAttribute("uv",uv);
  });
}

// Batch the repeated windows, stonework and mullions by material to keep the
// skyline inexpensive to draw. Preserve local UVs and face normals.
function batchBlocks(scene) {
  const groups=new Map();
  scene.traverse(o=>{
    if(o.geometry?.type!=="BoxGeometry" || !o.material.isMeshStandardMaterial) return;
    if(!groups.has(o.material)) groups.set(o.material,[]);
    groups.get(o.material).push(o);
  });
  for(const [material,meshes] of groups) {
    if(meshes.length<8) continue;
    const vertices=[],normals=[],uv=[],index=[];
    for(const mesh of meshes) {
      mesh.updateWorldMatrix(true,false);
      const g=mesh.geometry;
      g.applyMatrix4(mesh.matrixWorld);
      const offset=vertices.length/3;
      for(const i of g.index.array) index.push(i+offset);
      vertices.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      uv.push(...g.attributes.uv.array);
      mesh.removeFromParent();
      g.dispose();
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    const batch=new T.Mesh(g,material);
    batch.castShadow=batch.receiveShadow=true;
    batch.name=meshes[0].userData.part;
    scene.add(batch);
  }
}

const builders={plane:clouds,"plane-mobile":clouds,america:portico,hk:victoria,britain:college,earth:atlas,summer:popUp};

export async function buildDiorama(key) {
  const s=studio(key);
  await builders[key](s);
  if (surfaceGroups[key]) await addSurfaceDetail(s);
  batchBlocks(s.scene);
  const {camera,scene,pixelsX,pixelsY}=s;
  return {camera,scene,pixelsX,pixelsY};
}

export function disposeScene(scene) {
  const resources=new Set();
  scene.traverse(o=>{
    if (o.shadow) o.shadow.dispose();
    if (!o.isMesh) return;
    resources.add(o.geometry).add(o.material);
    if(o.material.map) resources.add(o.material.map);
    if(o.isInstancedMesh) resources.add(o);
  });
  for (const resource of resources) resource.dispose();
}
