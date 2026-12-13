import * as T from "../assets/vendor/three/three.module.min.js";

// Layout coordinates are measured on the archived illustrations, y down.
// Z increases toward the viewer. UVs are baked once, in the reference camera,
// so a mesh keeps its surface detail even when examined from another angle.
const pi = Math.PI;
const point = ([x,y,z]) => new T.Vector3(x,-y,z);

function studio(image, width) {
  const height = width * image.naturalHeight / image.naturalWidth;
  const camera = new T.OrthographicCamera(0,width,0,-height,1,2000);
  camera.position.z = 1000;
  const scene = new T.Scene();
  const texture = new T.Texture(image);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  // The source contains baked light, paper grain and contact shadows.
  const material = new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
  const parts = new Map();
  function add(name, geometry, x=0, y=0, z=0) {
    geometry.translate(x,-y,z);
    const positions = geometry.attributes.position;
    const uv = new Float32Array(positions.count*2);
    for (let i=0;i<positions.count;i++) {
      uv[i*2] = positions.getX(i)/width;
      uv[i*2+1] = 1+positions.getY(i)/height;
    }
    geometry.setAttribute("uv",new T.BufferAttribute(uv,2));
    if (!parts.has(name)) {
      const group = new T.Group();
      group.name = name;
      parts.set(name, group);
      scene.add(group);
    }
    parts.get(name).add(new T.Mesh(geometry,material));
  }
  function block(name,x,y,z,w,h,d) {
    add(name,new T.BoxGeometry(w,h,d),x,y,z);
  }
  function ball(name,x,y,z,rx,ry,rz=rx) {
    add(name,new T.SphereGeometry(1,36,22).scale(rx,ry,rz),x,y,z);
  }
  function column(name,x,y,z,rTop,rBottom,h,segments=36) {
    add(name,new T.CylinderGeometry(rTop,rBottom,h,segments),x,y,z);
  }
  function pipe(name,path,r,steps=32) {
    const curve = new T.CatmullRomCurve3(path.map(point));
    add(name,new T.TubeGeometry(curve,steps,r,8));
  }
  const outline = vertices => vertices.map(([x,y])=>new T.Vector2(x,-y));
  function cut(name,vertices,z,depth,holes=[]) {
    const shape = new T.Shape(outline(vertices));
    shape.holes = holes.map(ring=>new T.Path(outline(ring)));
    add(name,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),0,0,z-depth);
  }
  function sky(bottom,holes=[]) {
    cut("Sky",[[0,0],[width,0],[width,bottom],[0,bottom]],-300,1,holes);
  }
  function grid(name,n,m,sample) {
    const g = new T.PlaneGeometry(1,1,n,m);
    for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) {
      const [x,y,z] = sample(i/n,j/m);
      g.attributes.position.setXYZ(j*(n+1)+i,x,-y,z);
    }
    g.computeVertexNormals();
    add(name,g);
  }
  function facet(name,...vertices) {
    const g = new T.BufferGeometry().setFromPoints(vertices.map(point));
    g.setIndex(vertices.length===4 ? [0,1,2,0,2,3] : [0,1,2]);
    g.computeVertexNormals();
    add(name,g);
  }
  return {camera,scene,width,height,block,ball,column,pipe,cut,sky,grid,facet,add};
}

// Four distinct folded faces share the nose and central creases.
function plane(s, corners, z, scale) {
  const [tail,far,ridge,keel,fold,near,nose] = corners.map(([x,y],i)=>
    [x,y,z+scale*[-31,-45,0,4,19,66,0][i]]);
  s.facet("Far wing",tail,far,nose,ridge);
  s.facet("Keel",ridge,nose,keel);
  s.facet("Inner fold",keel,nose,fold);
  s.facet("Near wing",fold,nose,near);
}

function sampleArtwork(image,width,height,scale=2) {
  const probe=document.createElement("canvas");
  probe.width=Math.round(width*scale);
  probe.height=Math.round(height*scale);
  const ctx=probe.getContext("2d");
  ctx.drawImage(image,0,0,probe.width,probe.height);
  const pixels=ctx.getImageData(0,0,probe.width,probe.height).data;
  return (x,y)=>{
    const i=(Math.min(probe.height-1, Math.floor(y*scale))*probe.width+
      Math.min(probe.width-1, Math.floor(x*scale)))*4;
    return {r:pixels[i],g:pixels[i+1],b:pixels[i+2]};
  };
}

function clouds(s, image, mobile) {
  const {width:w,height:h} = s;
  const folds = mobile ?
    [[24,216],[96,202],[43,226],[44,261],[64,238],[99,262],[190,186]] :
    [[193,254],[224,220],[228,246],[230,292],[248,256],[299,271],[450,191]];
  const wing = [folds[0],folds[1],folds[6],folds[5],folds[4],folds[3],folds[2]];
  s.sky(h*.85,[wing]);
  // Build a relief cloud bank with a raised edge on the sunlit side.
  const sample=sampleArtwork(image,w,h);
  s.grid("Cumulus",300,90,(u,v)=>{
    const edge = .808-.17*Math.pow(Math.abs(2*u-1),4)+.018*Math.sin(21*u)+.01*Math.cos(78*u);
    const x=w*u,y=h*(edge+(1-edge)*v);
    const {r,g}=sample(x,y);
    return [x,y,-200+v*175+(r+g-320)*.115+3*Math.sin(34*u+7*v)];

  });
  if (!mobile) {
    s.pipe("Vapour trail",[[0,224,-82],[47,222,-55],[163,257,10],[226,262,98]],1.2);
  }
  plane(s,folds,160,mobile ? .68 : 1);
}

function portico(s) {
  s.sky(163,[[[130,58],[260,58],[300,125],[90,125]]]);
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
  s.column("Drum",195,113,-45,121,132,25,96);
  s.column("Dome cornice",195,100,-45,122,125,4,96);
  for(let i=-10;i<=10;i++) {
    const a=i*pi/24;
    s.column("Clerestory",195+127*Math.sin(a),110,-45+127*Math.cos(a),2,2,14,8);
  }
  s.block("Hall",195,255,-78,400,188,108);
  for(let floor=0;floor<3;floor++) for(let i=0;i<9;i++) {
    const x=12+i*46;
    s.block("Window recesses",x,232+floor*40,-22,24,28,6);
    s.block("Mullions",x,232+floor*40,-18,1.5,28,3);
    s.block("Transoms",x,232+floor*40,-18,24,1.5,3);
    s.block("Sills",x,247+floor*40,-18,28,3,5);
  }
  for(const [y,w,h,z] of [[160,400,8,3],[127,304,13,90],[139,330,12,98],[154,351,18,95],[168,340,11,102]]) {
    s.block("Entablature",195,y,z,w,h,32);
  }
  for (let x=40;x<352;x+=8) s.block("Dentils",x,145,119,4,6,7);
  for(let i=0;i<8;i++) {
    const x=46+42.6*i, dx=(i-3.5)*4.45;
    const center=x+dx/2;
    const shaft=new T.CylinderGeometry(8.5,12,151,64,1);
    const p=shaft.attributes.position;
    for(let j=0;j<p.count;j++) {
      const a=Math.atan2(p.getX(j),p.getZ(j));
      const flute=1+.035*Math.cos(16*a);
      p.setXYZ(j,p.getX(j)*flute-dx*p.getY(j)/151,p.getY(j),p.getZ(j)*flute);
    }
    shaft.computeVertexNormals();
    s.add("Fluted shafts",shaft,center,255,102);
    s.block("Abacus",x,175,102,28,6,28);
    for (const sign of [-1,1]) {
      s.add("Ionic volutes",new T.TorusGeometry(4,1.7,8,20),x+sign*9,179,114);
    }
    s.column("Bases",x+dx,331,103,13,16,14);
    s.block("Plinths",x+dx,340,103,33,7,33);
  }
  for(let i=0;i<10;i++) s.block("Steps",195,342+i*5.2,119+8*i,400,6,86);
  plane(s,[[336,39],[346,37],[342,42],[342,47],[346,44],[351,46],[363,33]],25,.095);
}

function oxford(s) {
  s.sky(207,[[[170,126],[220,126],[237,192],[157,192]]]);
  const tower=(x,y,w,spire)=>{
    s.block("Gothic towers",x,y+100,-128,w,200,w);
    for (const dx of [-.42,.42]) {
      s.column("Pinnacles",x+w*dx,y-10,-109,.4,2,23,8);
    }
    if(spire) s.column("Spire",x,y-38,-128,.3,w*.41,82,8);
  };
  for(let i=0;i<20;i++) tower(i*21,176+13*Math.sin(i*3),22,false);
  tower(68,143,40,true);
  tower(341,139,53,false);
  s.block("College quadrangle",195,305,-76,400,230,55);
  s.column("Radcliffe Camera",195,275,0,83,86,134,88);
  s.column("Upper gallery",195,190,0,57,59,42,72);
  s.column("Parapet",195,205,0,91,92,9,88);
  s.add("Dome",new T.SphereGeometry(1,72,24,0,2*pi,0,pi/2).scale(56,72,56),195,176,0);
  for (let i=0;i<16;i++) {
    const a=i*pi/8, x=Math.sin(a),z=Math.cos(a);
    s.pipe("Stone ribs",Array.from({length:13},(_,j)=>{
      const b=j*pi/24;
      return [195+56*x*Math.sin(b),176-72*Math.cos(b),56*z*Math.sin(b)];
    }),1.6,18);
    s.column("Gallery columns",195+61*x,188,61*z,3,3.6,35);
    s.column("Pilasters",195+89*x,258,89*z,4.6,5,76);
    s.ball("Balustrade finials",195+86*x,197,86*z,3,5);
    s.column("Capitals",195+89*x,224,89*z,7,5,6);
    s.column("Plinths",195+89*x,285,89*z,5,7,7);
    const azimuth=a+pi/16;
    const wx=195+84*Math.sin(azimuth), wz=84*Math.cos(azimuth);
    for (const y of [244,273]) {
      s.add("Gallery windows",new T.BoxGeometry(14,18,6).rotateY(azimuth),wx,y,wz);
      s.add("Gallery sills",new T.BoxGeometry(17,2,9).rotateY(azimuth),wx,y+10,wz);
    }
  }
  for(const [y,r,h] of [[103,16,6],[169,64,9],[207,94,10],[217,96,5],[291,95,7]]) {
    s.column("Cornices",195,y,0,r,r,h,80);
  }
  for (const x of [163,197,230]) {
    s.add("Oculi",new T.TorusGeometry(5,1.7,10,28),x,144,x===197?52:39);
  }
  s.ball("Lantern cap",195,88,0,12,13);
  s.column("Lantern",195,95,0,12,13,14);
  s.column("Finial",195,73,0,.5,3,15);
  for (const x of [14,52,96,165,255,356]) {
    const y=x===96?287:319+16*Math.cos(x);
    s.cut("Foreground roofs",[[x-50,y+61],[x,y],[x+50,y+61],[x+50,410],[x-50,410]],124,20);
  }
  for(let x=147;x<391;x+=13) s.block("Crenellations",x,340+14*Math.sin(x/45),143,7,16,11);
  plane(s,[[275,90],[283,88],[280,92],[280,97],[284,94],[289,95],[299,84]],40,.08);
}

function victoria(s) {
  s.sky(290,[[[444,201],[454,201],[460,266],[439,266]]]);
  for (let row=0;row<3;row++) {
    const ridge=Array.from({length:61},(_,i)=>[11*i,266+row*13+17*Math.cos(i/6)+4*Math.sin(i*3+row)]);
    s.cut("Victoria Peak",[[0,350],...ridge,[660,350]],-220+row*32,18);
  }
  for (let i=0;i<49;i++) {
    const h=32+36*Math.sin(3*i+.3)**2;
    s.block("Waterfront",i*14,343-h/2,-90+22*Math.sin(i),16,h,22);
  }
  for(let i=0;i<34;i++) {
    const x=i*20;
    const h=18+29*Math.cos(i*5)**2;
    s.block("Piers",x,344-h/2,-22+14*Math.sin(i*3),21,h,15);
  }
  s.cut("Bank of China",[[153,342],[153,259],[162,239],[176,255],[176,342]],28,27);
  for(const x of [162,169]) s.column("Antennae",x,242,14,.48,.48,34);
  for(let j=0;j<3;j++) for(const sign of [-1,1]) {
    s.pipe("Trusses",[[164-11*sign,258+26*j,29],[164+11*sign,284+26*j,29]],.9,2);
  }
  s.cut("Two IFC",[[435,342],[435,222],[439,195],[443,188],[456,188],[462,209],[464,342]],34,30);
  for(let x=440;x<461;x+=3) s.block("Curtain wall",x,273,35,1,131,2);
  s.block("Central Plaza",520,300,18,18,84,22);
  s.column("Central Plaza crown",520,248,18,0,12,20,4);
  s.grid("Convention Centre",54,8,(u,v)=>[225+84*u,329+4*Math.sin(10*u)+v*10,48+v*20]);
  for(let i=0;i<4;i++) {
    s.grid("Harbour waves",180,9,(u,v)=>[660*u,339+11*i+3*Math.sin(31*u+i*2)+v*18,72+i*19+v*11]);
  }
  s.cut("Junk hull",[[485,344],[517,351],[592,351],[619,342],[598,360],[563,366],[504,362]],160,22);
  s.block("Cabin",559,346,146,59,12,19);
  s.block("Cabin roof",559,339,146,66,3,24);
  for(let x=533;x<=586;x+=6) s.column("Cabin posts",x,345,157,.75,.75,10,8);
  for(const [x,y,w] of [[512,297,27],[577,274,52],[609,312,21]]) {
    s.column("Masts",x,(350+y)/2,144,.7,1.1,350-y);
    s.grid("Crimson sails",24,30,(u,v)=>{
      const curve=Math.sin(pi*u);
      return [x+w*(u-.86+.13*v),y+(1-u)*w*.47+v*(343-y-(1-u)*w*.47)-curve*3,
        148+curve*w*.25+Math.sin(10*pi*v)];
    });
  }
}

function atlas(s,image) {
  const cx=176,cy=174,rx=128.5,ry=132;
  const disk=Array.from({length:96},(_,i)=>[cx+124*Math.cos(i*pi/48),cy+128*Math.sin(i*pi/48)]);
  s.sky(s.height,[disk]);
  const globe=new T.SphereGeometry(1,320,196);
  const p=globe.attributes.position;
  // Sample the ivory paper land independently of the indigo ocean.
  const sample=sampleArtwork(image,s.width,s.height);
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const {r,b}=sample(cx+rx*x,cy-ry*y);
    const land=z>.18 && r>135 && b-r<65;
    p.setXYZ(i,x*rx,y*ry,z*rx+(land?4:0));
  }
  globe.computeVertexNormals();
  s.add("Embossed globe",globe,cx,cy,0);
  s.pipe("Orbit",[[300,71,-70],[323,96,-40],[302,141,43],[257,172,121],
    [196,200,148],[116,223,144],[52,232,86],[29,222,15],[35,204,-45],[60,182,-85]],3.3,144);
  plane(s,[[279,52],[303,45],[294,55],[297,73],[303,59],[315,69],[336,35]],152,.28);
}

function popUp(s) {
  s.sky(320,[[[416,261],[451,261],[451,301],[416,301]]]);
  for(const [x,y] of [[124,221],[280,230],[523,201]]) {
    for(let i=-2;i<=2;i++) s.ball("Paper clouds",x+12*i,y+6, -123,14,18-5*Math.abs(i),4);
  }
  s.column("Chapel lantern",434,206,-22,15,16,34);
  s.ball("Cupola",434,194,-22,17,16);
  s.ball("Finial",434,171,-22,3,4);
  s.ball("Sun",366,202,-72,16,16,5);
  for(let j=0;j<15;j++) {
    const a=j*pi*2/15;
    const ray=(angle,r)=>[366+r*Math.cos(angle),202+r*Math.sin(angle)];
    s.cut("Sunbeams",[ray(a-.18,16),ray(a,30),ray(a+.18,16)],-78,1.5);
  }
  plane(s,[[160,199],[212,189],[178,206],[181,225],[187,211],[208,224],[245,183]],40,.32);
  s.block("Arcade",262,280,-30,135,9,25);
  for(let i=0;i<6;i++){
    const x=214+i*17;
    s.column("Arcade pillars",x,296,-30,2.1,2.5,27);
    s.pipe("Round arch",[[x,292,-30],[x+2,285,-30],[x+8,282,-30],[x+15,285,-30],[x+17,292,-30]],2,16);
  }
  for (const [x,w,top] of [[176,66,249],[308,43,253],[434,184,229],[544,50,244]]) {
    s.cut("Brick wings",[[x-w/2,327],[x-w/2,top+11],[x,top],[x+w/2,top+11],[x+w/2,327]],16,52);
    for (let dx=-w/2+10;dx<w/2-5;dx+=15) for (const y of [272,290]) {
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
  for (const x of [404,416,452,464]) s.column("Portico",x,273,38,3,4,50);
  for(let i=0;i<6;i++) s.block("Stairway",434,294+i*3,46+i*6,36+8*i,3.2,9);
  s.block("Page block",330,347,-29,660,67,12);
  s.cut("Cloth binding",[[14,360],[54,325],[604,325],[645,360],[641,368],[14,368]],69,12);
  // The two signatures curl independently away from the recessed spine.
  for (const side of [-1,1]) for (let leaf=0;leaf<10;leaf++) {
    s.grid("Curled pages",72,12,(u,v)=>{
      const bow=Math.sin(pi*Math.sqrt(u));
      const fold=leaf*leaf/81;
      return [325+side*u*(282+23*v-26*fold),
        336-16*fold+v*(20-10*fold)-(11+10*fold)*bow-(3+31*fold)*u+u*u*6,
        86+v*119+leaf*2+bow*9];
    });
  }
  s.pipe("Spine",[[303,352,208],[312,364,209],[338,364,209],[347,352,208]],3.5);
}

const layouts = {
  plane:[640,(s,img)=>clouds(s,img,false)],
  "plane-mobile":[202,(s,img)=>clouds(s,img,true)],
  america:[390,portico], hk:[660,victoria], britain:[390,oxford],
  earth:[360,atlas], summer:[660,popUp],
};

export function buildDiorama(image) {
  const key = new URL(image.currentSrc || image.src).pathname.split("/").pop().split(".")[0];
  const [width,build] = layouts[key];
  const stage = studio(image,width);
  build(stage,image);
  return {scene:stage.scene,camera:stage.camera};
}
