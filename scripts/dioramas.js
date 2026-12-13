import { globe } from "./globe.js?v=dc2dc1db78a5";
import { cloudBank, skyLighting } from "./clouds.js?v=cec0fe909a0c";
import * as T from "../assets/vendor/three/three.module.min.js";

// Coordinates in the model builders use x right, y down and z toward the lens.
const pi = Math.PI;
const point = ([x,y,z]) => new T.Vector3(x,-y,z);
const sizes = {
  plane:[1672,941,640], "plane-mobile":[941,1672,202],
  britain:[1254,1254,390], earth:[1254,1254,360],
  summer:[1672,941,660],
};
const skies = {
  plane:[0xb9e0fc,0x60b4f8,0xe8f4ff],
  "plane-mobile":[0x90ceff,0x49a7fb,0xe4f6ff],
  britain:[0xe8b887,0xf8d3a7,0xffdfab],
  summer:[0xffac80,0xffb487,0xe68757],
  earth:[0xc8def4,0xc6dcf1,0xcde6fa],
};

const finishes = {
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
  if(key==="britain") scene.background=new T.Color(0xefc69a);
  const skyLight=new T.HemisphereLight(warm?0xffeddf:0xfaf7ff,warm?0xd4936d:0x839ed9,1.39);
  const sun=new T.DirectionalLight(warm?0xffdfb1:0xfff6f3,2.65);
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
  const rim=new T.DirectionalLight(warm?0xffc68a:0xb3ddff,1.1);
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
    const p=g.attributes.position,colors=new Float32Array(3*p.count);
    const [top,mid,low]=skies[key].map(hex=>new T.Color(hex));
    const isPlane=key.startsWith("plane");
    if(isPlane) scene.userData.duskLight={value:new T.Vector2()};
    const knee=isPlane ? .66:.52;
    const blue=new T.Color(0x279bff), row=new T.Color(), c=new T.Color();
    let previousY;
    for(let i=0;i<p.count;i++) {
      const v=T.MathUtils.clamp(.5-p.getY(i)/height,0,1);
      if(v!==previousY) {
        const t=T.MathUtils.smoothstep(v,knee,isPlane ? .88:1);
        row.copy(top).lerp(mid,Math.min(1,v/knee)).lerp(low,t);
        previousY=v;
      }
      c.copy(row);
      if (isPlane) {
        const edge=Math.min(1,Math.abs(p.getX(i)/width)*2);
        c.lerp(blue,edge*v*.5);
      }
      if(key==="earth") {
        const d=(p.getX(i)/109)**2+((p.getY(i)+146)/13)**2;
        c.lerp(new T.Color(0x445b78),Math.exp(-d)*.96);
      }
      c.toArray(colors,i*3);
    }
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    const backdrop=new T.MeshBasicMaterial({vertexColors:true});
    backdrop.onBeforeCompile=shader=>{
      if(isPlane) skyLighting(scene,shader,pixelsX,pixelsY);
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
  sky();
  return {key,pixelsX,pixelsY,paint,random,camera,scene,width,height,block,ball,column,pipe,cut,grid,add};
}

// Folded paper. Vertex tints define the blue bounce inside the pleats.
function foldedPaper(key,corners,z,scale) {
  const model=new T.Group();
  model.name="Paper aircraft";
  const [tail,far,ridge,keel,fold,near,nose]=corners.map(([x,y],i)=>
    [x,y,z+scale*[-31,-45,0,4,19,66,0][i]]);
  const blue=key==="summer";
  const paper=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  paper.onBeforeCompile=grain;
  function face(name,vertices,white,navy) {
    const g=new T.BufferGeometry().setFromPoints(vertices.map(point));
    g.setIndex(vertices.length===4 ? [0,1,2,0,2,3] : [0,1,2]);
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,paper);
    mesh.name=name;
    model.add(mesh);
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
  if(key==="plane-mobile") {
    face("Return fold",[keel,fold,[84,248,z+15]],[0x6f91ca,0x99b7ec,0xdcecff],[0,0,0]);
  }
  if(key==="plane") {
    face("Return fold",[fold,edge,nose],[0x6187cb,0x6391ca,0xe6f1ff],[0,0,0]);
    face("Wing underside",[fold,near,edge],[0x638ac5,0xa6cbec,0x759ede],[0,0,0]);
  }
  face("Near wing",[fold,nose,near],[0xe4edff,0xffffff,0xfdfdfd],[0x244187,0x3981eb,0x335ec3]);
  return model;
}

function plane(s,corners,z,scale) {
  if(s.includePlane) s.scene.add(foldedPaper(s.key,corners,z,scale));
}

function outlineFor(mobile) {
  return mobile ?
    [[24,216],[96,202],[43,226],[44,261],[64,238],[99,262],[190,186]] :
    [[193,254],[224,220],[228,246],[230,292],[248,256],[299,271],[450,191]];
}

export function flightModel(mobile) {
  const paper=foldedPaper(mobile?"plane-mobile":"plane",outlineFor(mobile),0,mobile ? .68 : 1);
  const center=new T.Box3().setFromObject(paper).getCenter(new T.Vector3());
  const span=mobile?166:257;
  for(const part of paper.children) part.geometry.translate(-center.x,-center.y,-center.z).scale(1/span,1/span,1/span);
  return paper;
}

// Both renderers use the same paper, including the instant of handoff at
// the globe. Summer's blue airframe has its own colour under each light.
const paperLight={
  day:[0xffffff,0x275db7],
  sunset:[0xffdec0,0x59469e],
  night:[0xbdd7ff,0x183e8f],
};
export function lightAircraft(plane,period,summer=0) {
  const [paper,indigo]=paperLight[period] || paperLight.day;
  const color=plane.children[0].material.color;
  color.setHex(paper);
  if(summer) color.lerp(new T.Color(indigo),summer);
  return color;
}

async function clouds(s) {
  const mobile=s.key==="plane-mobile";
  await cloudBank(s);
  plane(s,outlineFor(mobile),160,mobile ? .68 : 1);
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

async function college(s) {
  const { oxford }=await import("./oxford.js?v=c9d2afbd4ddf");
  oxford(s);
  plane(s,[[275,90],[283,88],[280,92],[280,97],[284,94],[289,95],[299,84]],40,.08);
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
  britain:[[
    "College masonry","Tower masonry","Slate roofs","Tile seams","Merlons","Parapets","Course","Turrets",
    "Dormers","Dormer","Chimney","Chimney cornice","Pots","Ridge","Buttresses","Spire base","Spire ribs",
    "Finials","Turned stone","Ashlar joints","South gatehouse","Court wall","Pier","Pediments","Rusticated base",
    "Sills","Tracery","Rose windows","Glazing","Lancet glass","Casements","Reveals","Carved mouldings",
    "Dome piers","Dome ribs","Cupola","Lantern","Oculi","Oculus glass","Balustrade piers","Dentils",
  ]],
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

const builders={plane:clouds,"plane-mobile":clouds,britain:college,earth:atlas,summer:popUp};

export async function buildDiorama(key,{includePlane=true,prepare}={}) {
  const s=studio(key);
  s.includePlane=includePlane;
  s.prepare=prepare;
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
