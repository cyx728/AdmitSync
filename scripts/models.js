import * as T from "../assets/vendor/three/three.module.min.js";

// Small architectural kits. Batch repeated forms into one draw per geometry.
const pi = Math.PI;
const box = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(.5, .5, 1, 36);
const cone = new T.CylinderGeometry(0, .5, 1, 12);
const dome = new T.SphereGeometry(.5, 40, 14, 0, 2*pi, 0, pi/2);
const sphere = new T.SphereGeometry(.5, 24, 14);
const paper = new T.MeshStandardMaterial({ roughness: .78, side: T.DoubleSide });
const edge = { value: new T.Vector2(0,0) };
export function featherEdge(bottom, fade, pixelRatio) {
  edge.value.set(bottom*pixelRatio,fade*pixelRatio);
}
paper.onBeforeCompile = shader => {
  shader.uniforms.edge = edge;
  shader.fragmentShader = "uniform vec2 edge;\n"+shader.fragmentShader.replace(
    "#include <opaque_fragment>",
    `#include <opaque_fragment>
     if(edge.y>0.0) gl_FragColor *= smoothstep(edge.x, edge.x+edge.y, gl_FragCoord.y);`
  );
};
const ivory = 0xfff7ea;
const white = 0xffffff;

function kit(parent) {
  const batches = new Map();
  function put(shape, color, x, y, z, w, h, d, rx=0, ry=0, rz=0) {
    const m = new T.Matrix4().compose(new T.Vector3(x,y,z),
      new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)), new T.Vector3(w,h,d));
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape).push([m, color]);
  }
  function build() {
    for (const [geometry, items] of batches) {
      const mesh = new T.InstancedMesh(geometry, paper, items.length);
      items.forEach(([matrix,color], i) => {
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,new T.Color(color));
      });
      parent.add(mesh);
    }
  }
  return { put, build };
}

function triangles(parent, faces) {
  const geometry = new T.BufferGeometry();
  const positions = [], colors = [];
  for (const [a,b,c,col] of faces) {
    positions.push(...a,...b,...c);
    for (const hex of [].concat(col,col,col).slice(0,3)) colors.push(...new T.Color(hex).toArray());
  }
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  parent.add(new T.Mesh(geometry,new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.68 })));
}

export function glider() {
  const group = new T.Group();
  const nose = [2.58, .08, 0], keel = [-1.68,-.78,0];
  for (const sign of [-1,1]) {
    const root = [-1.81,.12,sign*.065], wing = [-2.52,.43,sign*1.82];
    const edge = [-2.25,.26,sign*1.25], inset = [-1.89,.065,sign*.23];
    triangles(group,[
      [nose,wing,edge,[white,0xe5f0ff,0xe3eeff]],
      [nose,edge,inset,[white,white,0xb4cdef]],
      [nose,inset,root,[white,0x739dd7,0xeff7ff]],
      [nose,root,keel,[0xf4f9ff,0x708cc5,0xc3dcff]],
      [keel,root,inset,0x92addb],
    ]);
  }
  return group;
}

export function clouds(g) {
  const {put,build} = kit(g);
  for (let i=0; i<54; i++) {
    const x=(i%18-8.5)*.64, z=Math.floor(i/18);
    const r=1+Math.cos(i*7.32)*.42;
    put(sphere,[0xb6d7ff,0xe1f0ff,0xffffff][z],x,-.3*z+.16*Math.sin(2*i)+.055*x*x,z*.85-2,1.7*r,1.08*r,1.25*r);
  }
  build();
}

function rotunda(put, british) {
  const stone=british ? 0xffdda1 : 0xdce8ff;
  const trim=british ? 0xfff2d6 : 0xf6fbff;
  const shade=british ? 0xaa663c : 0x6887bc;
  const roof=british ? 0xb8794d : 0x577bb4;
  const w=british?3.35:3.75;
  put(cylinder,stone,0,.5,0,w,1.4,w);
  put(cylinder,shade,0,1.31,0,w*.96,.38,w*.96);
  for(let i=0;i<40;i++) {
    const a=i*pi/20;
    put(box,trim,Math.sin(a)*w*.48,1.31,Math.cos(a)*w*.48,.073,.37,.07,0,a);
    if(i%2===0) {
      put(box,shade,Math.sin(a)*w*.5,.45,Math.cos(a)*w*.5,.29,1.1,.05,0,a);
      put(box,stone,Math.sin(a)*w*.52,.43,Math.cos(a)*w*.52,.04,1.1,.05,0,a);
    }
  }
  put(dome,roof,0,1.55,0,w, british?3.1:2.38,w);
  const arc=new T.TorusGeometry(w/2,.017,5,24,pi/2);
  for(let i=0;i<24;i++) put(arc,stone,0,1.55,0,1,(british?3.1:2.38)/w,1,0,i*pi/12);
  for(const [y,r,h] of [[.98,1.03,.13],[1.12,1.07,.1],[1.52,1.01,.12],[1.62,1.02,.045]]) {
    put(cylinder,trim,0,y,0,r*w,h,r*w);
  }
  if(british) {
    for(const [y,r,h] of [[3.09,.83,.14],[3.38,.56,.51],[3.67,.71,.1],[4.04,.055,.35]]) put(cylinder,stone,0,y,0,r,h,r);
    put(dome,roof,0,3.71,0,.65,.51,.65);
    put(sphere,0xffbf49,0,4.25,0,.16,.16,.16);
    for(let i=0;i<16;i++) {
      const a=i*pi/8, sx=Math.sin(a), sz=Math.cos(a);
      put(cylinder,trim,1.79*sx,.1,1.79*sz,.18,1.89,.18);
      put(cylinder,trim,1.79*sx,.88,1.79*sz,.28,.12,.28);
      put(cylinder,trim,.3*sx,3.38,.3*sz,.05,.51,.05);
    }
    for(let i=0;i<4;i++) put(cylinder,i%2?stone:trim,0,-.85-i*.2,0,4.04+i*.12,.22,4.04+i*.12);
  } else {
    put(box,shade,0,-.75,0,6.7,2.9,2.6);
    put(box,stone,0,-.62,1,5.8,2.5,2);
    for(let i=-7;i<=7;i++) {
      put(box,0x2c4774,i*.362,-.72,2,.23,2,.08);
      put(box,0x99b3d9,i*.362,-.73,2.05,.024,2,.035);
    }
    for(let i=0;i<10;i++) {
      const x=(i-4.5)*.56;
      put(cylinder,trim,x,-.86,2.51,.29,2.65,.29);
      for(const [y,r,h] of [[.31,.39,.12],[.39,.43,.063],[-2.06,.38,.15],[-2.16,.46,.08]]) put(cylinder,stone,x,y,2.51,r,h,r);
    }
    for(const [y,w,h] of [[.45,5.84,.14],[.64,5.72,.29],[.8,5.98,.09],[.89,6.09,.08]]) put(box,trim,0,y,1.79,w,h,1.98);
    for(let i=0;i<8;i++) put(box,i%2?stone:trim,0,-2.25-.1*i,2.6+i*.15,6.12+i*.22,.11,1.2);
  }
}

export function campus(g,british=false) {
  const { put,build }=kit(g);
  rotunda(put,british);
  if (british) {
    for(const x of [-3.38,-2.48,2.48,3.54]) {
      const y=x<0?1.36:1.83;
      put(box,0xedae71,x,-.52,-1.8,1,3.65,1.3);
      put(cone,0x985731,x,y,-1.8,.96,2.08,.96);
      for(const dx of [-.4,.4]) {
        put(box,ivory,x+dx,.38,-1.17,.12,2.4,.12);
        put(cone,ivory,x+dx,1.8,-1.17,.22,.61,.22);
      }
      for(let i=0;i<4;i++) put(box,0x915a39,x,-1.2+i*.63,-1.13,.39,.46,.05);
    }
    for(let i=0;i<5;i++) put(cylinder,i%2?0xffd593:0xeab072,0,-1.66-i*.11,0,5.6+i*.39,.13,4.75+i*.24);
  }
  build();
}

export function harbour(g) {
  const { put,build }=kit(g);
  const palette=[0x776fc2,0xa99fde,0xb5a4cd,0x9892db,0x7378b7,0xd1bde8];
  for(let i=0;i<28;i++) {
    const x=(i-13.5)*.57;
    put(sphere,0xb3a5dc,x,-.5,-2.8,3,1.2+1.6*Math.abs(Math.sin(i*.34)),1.7);
  }
  for(let i=0;i<64;i++) {
    const x=(i%32-15.5)*.34, z=Math.floor(i/32)*.75-1.05;
    const h=.32+Math.abs(Math.sin(i*17.8))*(z<-.5?1.46:.64);
    put(box,palette[i%6],x,h/2-.42,z,.32,h,.46);
    for(let j=1;j<h/.115;j++) put(box,0xe5d8ff,x,j*.115-.43,z+.233,.24,.019,.013);
  }
  // Tapered IFC tower and the diagonal lattice of the Bank of China Tower.
  for(let i=0;i<4;i++) {
    const w=.53-i*.048;
    put(box,0x716ab6,1.32,1.01+i*.32,-.08,w,2.56-i*.29,w);
    for(let k=-2;k<=2;k++) put(box,0xf4deff,1.32+k*w*.18,1.01+i*.32,.001+w/2-.08,.018,2.56-i*.29,.018);
  }
  for(let i=0;i<3;i++) {
    put(box,0x777ac8,-1.7+i*.14,.69-i*.25,0,.175,2.16-i*.42,.46);
    put(box,ivory,-1.56,.28+i*.54,.24,.025,.74,.026,0,0,(i%2?1:-1)*.74);
  }
  put(cylinder,ivory,-1.7,1.99,0,.017,.56,.017);
  for (let j=0;j<28;j++) {
    const x=-5.6+j*.414, h=.39+Math.cos(j*21.23)*.17;
    put(box,j%3?0xc6a7e0:0xe9cbf1,x,h/2-.42,.34,.36,h,.28);
    for(let k=0;k<4;k++) put(box,0xffe9c4,x-.123+k*.079,h*.6-.39,.49,.031,h*.32,.012);
  }
  put(box,0xffe4ec,0,-.41,0,13,.09,1.5);
  put(box,0x908fd2,0,-.55,2,16,.12,5.5);
  for(let i=0;i<110;i++) {
    put(box,i%3?0xd1cbf8:0xffe8dc,Math.sin(i*52.66)*6,-.48, .4+(i%22)*.2,.08+.26*Math.abs(Math.cos(i)),.01,.017);
  }
  build();
  const ferry=new T.Group();
  g.add(ferry);
  const ship=kit(ferry);
  ship.put(box,0x738fbd,0,.052,0,1.42,.12,.43);
  ship.put(box,ivory,0,.16,0,1.54,.115,.45);
  ship.put(box,0x617da6,-.062,.274,0,1.22,.14,.37);
  ship.put(box,white,-.05,.35,0,1.35,.055,.46);
  ship.put(box,0x9db9d9,.18,.42,0,.56,.14,.34);
  ship.put(box,white,.18,.51,0,.61,.046,.37);
  for(let i=0;i<9;i++) ship.put(box,ivory,i*.137-.61,.256,.194,.027,.18,.032);
  for(const side of [-1,1]) {
    ship.put(box,white,.72,.13,side*.117,.32,.146,.22,0,side*.42,.16);
    ship.put(box,0xe3e8ff,-1.24,0,side*.31,1.3,.018,.036,0,side*.24);
  }
  ship.build();
  return ferry;
}

export function globe(g,redraw) {
  const {put,build}=kit(g);
  put(sphere,0x2352b7,0,0,0,4.6,4.6,4.6);
  build();
  const orbit=new T.Mesh(new T.TorusGeometry(2.77,.024,8,100),paper);
  orbit.rotation.set(1.21,-.28,-.2);
  g.add(orbit);
  // Natural Earth land polygons are projected onto a second spherical shell.
  fetch("assets/images/home/land.json").then(r=>r.json()).then(rings=>{
    const c=document.createElement("canvas");
    c.width=2048; c.height=1024;
    const ctx=c.getContext("2d");
    ctx.fillStyle="#fcfaff";
    for(const ring of rings) {
      ctx.beginPath();
      for(const [x,y] of ring) ctx.lineTo((x+180)*c.width/360,(90-y)*c.height/180);
      ctx.closePath(); ctx.fill();
    }
    const land=new T.Mesh(new T.SphereGeometry(2.33,80,60),
      new T.MeshStandardMaterial({map:new T.CanvasTexture(c),alphaTest:.4}));
    g.add(land);
    redraw();
  }).catch(()=>{});
}

export function summer(g) {
  const {put,build}=kit(g);
  for(const side of [-1,1]) {
    for(let i=0;i<9;i++) {
      put(box,i===0?0xbb4a2f:i%2?ivory:0xffcc94,side*1.7,-1+i*.036,0,3.45,.055,2.63,0,0,side*i*.016);
    }
    put(box,0xd87949,side*1.84,.09,0,1.9,1.05,1);
    put(box,0xaa4e40,side*1.84,.68,0,2.03,.17,1.12);
    for(let i=0;i<6;i++) for(let j=0;j<2;j++) put(box,0x814338,side*(1.09+i*.297),-.14+j*.45,.52,.17,.32,.046);
  }
  put(box,0xffcf89,0,.04,0,1.75,1.33,1.23);
  for(let i=0;i<6;i++) put(cylinder,ivory,(i-2.5)*.29,.055,.74,.115,1.26,.115);
  put(box,ivory,0,.73,.6,1.86,.16,.58);
  put(cylinder,ivory,0,1.01,0,.93,.7,.93);
  put(dome,0x92413a,0,1.37,0,1.09,1.24,1.09);
  put(cone,0xffc266,0,2.1,0,.18,.45,.18);
  put(sphere,0xffc254,-2.8,1.51,-.7,1.24,1.24,1.24);
  build();
}

export function pin(g,flag) {
  const {put,build}=kit(g);
  if(flag) {
    put(cylinder,white,-.6,0,0,.092,3.2,.092);
    put(sphere,0xc6ddff,-.6,1.58,0,.22,.22,.22);
    put(box,0x799afe,.38,.69,0,1.99,1.48,.09,0,-.21);
    put(box,0xf69286,1.7,.41,.23,.72,1.41,.09,0,.47);
  } else {
    put(new T.TorusGeometry(.83,.38,18,52),0x2975ee,0,.58,0,1,1,1);
    put(cone,0x2975ee,0,-.86,0,2.08,2.02,1.29,pi);
  }
  put(cylinder,0xaac1fa,0,-1.91,0,3.3,.14,3.3);
  build();
}

// The original 4K sheet is also the texture atlas. Only the circular faces are
// sampled, so the crests can lift at different depths without stretching a logo.
export async function medallions(group, image, redraw) {
  const [layout] = await Promise.all([
    fetch("assets/images/home/crest-layout.json").then(r=>r.json()), image.decode(),
  ]);
  const texture = new T.Texture(image);
  texture.colorSpace = T.SRGBColorSpace;
  texture.needsUpdate = true;
  const badges = Object.values(layout);
  for (let layer=0; layer<4; layer++) {
    const part = new T.Group();
    const {put, build} = kit(part);
    const vertices=[], uv=[], indices=[];
    for (const [cx,cy,r] of badges) {
      const band=Math.min(3,Math.floor(Math.hypot((cx-1920)/480,(cy-1080)/270)));
      if (band!==layer) continue;
      const x=cx-1920, y=1080-cy;
      put(cylinder,0xe4d7c1,x,y,-7,r*2,12,r*2,pi/2);
      const center=vertices.length/3;
      vertices.push(x,y,0);
      uv.push(cx/3840,1-cy/2160);
      for (let j=0;j<=36;j++) {
        const dx=r*Math.cos(j*pi/18),dy=r*Math.sin(j*pi/18);
        vertices.push(x+dx,y+dy,0);
        uv.push((cx+dx)/3840,1-(cy-dy)/2160);
        if(j) indices.push(center,center+j,center+j+1);
      }
    }
    build();
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);
    const side=part.children[0];
    side.material=paper.clone();
    side.material.transparent=true;
    part.add(new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,transparent:true})));
    group.add(part);
  }
  image.classList.add("mounted");
  redraw();
}
