import * as T from "../assets/vendor/three/three.module.min.js";

// Image measurements in pixels, origin at the upper left. A single view
// constrains the silhouettes but not absolute ranges or hidden footprints.
// Depth is relative to the waterfront. The camera looks down negative Z.
export const lens={width:1536,height:1024,focal:1940,horizon:758};
const {width,height,focal,horizon}=lens;
const point=(x,y,d)=>[(x-width/2)*d,(horizon-y)*d,-focal*d];
const mix=(a,b,t)=>a+(b-a)*t;

function batch(name,kind,emit) {
  const vertices=[],indices=[];
  function face(a,b,c,d) {
    const i=vertices.length/3;
    vertices.push(...a,...b,...c);
    indices.push(i,i+1,i+2);
    if(d) {
      vertices.push(...d);
      indices.push(i,i+2,i+3);
    }
  }
  emit(face);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.name=name;
  geometry.userData.kind=kind;
  return geometry;
}

// Cross sections of the four main curtain wall types. The ordinate is
// setback as a fraction of the facade width. Close each footprint at the
// rear and loft it between measured roof, mechanical and podium levels.
const sections={
  flat:[[0,.055],[.055,0],[.92,0],[1,.075]],
  corner:[[0,.22],[.67,0],[1,.26]],
  bevel:[[0,.24],[.14,.07],[.28,0],[.73,0],[.9,.08],[1,.23]],
  round:[[0,.43],[.027,.27],[.1,.135],[.22,.042],[.38,0],[.63,0],[.79,.042],[.9,.14],[.97,.27],[1,.43]],
};

function tower(face,depth,levels,shape="flat",pitch=0,thickness=.68) {
  const profile=sections[shape];
  const rows=[];
  for(let i=0;i<levels.length;i++) {
    const [y,l,r]=levels[i];
    if(i && pitch) {
      const [top,a,b]=levels[i-1];
      // Recess glazing between horizontal spandrels, including at setbacks.
      for(let h=top+pitch;h<y-1.1;h+=pitch) {
        for(const [dy,lip] of [[-.32,0],[-.22,.74],[.55,.74],[.68,0]]) {
          const t=(h+dy-top)/(y-top);
          rows.push([h+dy,mix(a,l,t),mix(b,r,t),lip]);
        }
      }
    }
    rows.push([y,l,r,0]);
  }
  let previous,first;
  for(const [y,l,r,lip] of rows) {
    const w=r-l;
    const ring=profile.map(([u,d])=>point(l+w*u,y,depth*(1+(d*w-lip)/focal)));
    const back=depth*(1+thickness*w/focal);
    const rearRight=point(r-w*.045,y,back),rearLeft=point(l+w*.045,y,back);
    rearRight[1]=rearLeft[1]=(horizon-y)*depth;
    ring.push(rearRight,rearLeft);
    if(previous) for(let j=0;j<ring.length;j++) {
      const k=(j+1)%ring.length;
      face(previous[j],ring[j],ring[k],previous[k]);
    }
    first??=ring;
    previous=ring;
  }
  for(let i=1;i<first.length-1;i++) {
    face(first[0],first[i],first[i+1]);
    face(previous[0],previous[i+1],previous[i]);
  }
}

// Ridges are measured at changes in slope. The terrain sweeps toward the
// waterfront in narrow gullies, instead of translating as a single cutout.
const ridge=[
  [-80,672],[30,657],[110,660],[208,671],[306,640],[390,615],[470,620],
  [535,595],[585,573],[626,555],[664,543],[730,530],[790,528],[835,527],
  [882,522],[912,502],[946,473],[968,451],[999,433],[1032,419],[1067,403],
  [1101,396],[1150,382],[1175,369],[1210,354],[1231,349],[1263,346],
  [1290,349],[1306,353],[1324,361],[1343,374],[1354,369],[1372,375],
  [1389,384],[1407,378],[1431,389],[1448,397],[1467,393],[1485,407],
  [1511,403],[1540,406],[1630,420],
];

function terrain(face) {
  let previous;
  for(let i=1;i<ridge.length;i++) {
    const [x0,y0]=ridge[i-1],[x1,y1]=ridge[i];
    const steps=Math.ceil((x1-x0)/7);
    for(let j=previous?1:0;j<=steps;j++) {
      const x=mix(x0,x1,j/steps),y=mix(y0,y1,j/steps);
      const column=[];
      for(let k=0;k<=22;k++) {
        const v=k/22;
        const folds=.16*Math.sin(.019*x+v*4)+.067*Math.cos(.044*x-v*3)+.018*Math.sin(.17*x+17*v);
        column.push(point(x,mix(y,777,v),3.46-1.4*v+folds));
        if(previous && k) face(previous[k-1],previous[k],column[k],column[k-1]);
      }
      previous=column;
    }
  }
  for(const [x,y,w] of [[1232,321,2],[1237,328,2],[1244,324,3],[1251,338,2],[1265,330,3],[1281,336,4]]) {
    tower(face,3.28,[[y,x,x+1],[352,x-1,x+w]],"corner");
  }
}

// Left edge, right edge, roof line. The three bands are independent
// blocks on the hillside, behind the main towers and along the waterfront.
const back=[
  [-34,7,549],[5,24,653],[30,65,619],[40,63,610],[65,79,657],[80,96,664],[98,134,637],
  [111,128,631],[136,163,664],[157,184,647],[166,173,639],[181,201,660],[201,219,668],
  [214,237,644],[222,231,636],[237,254,649],[255,287,634],[271,283,629],[282,306,650],
  [310,333,591],[319,329,583],[334,370,592],[344,357,581],[369,394,616],[388,417,596],
  [449,482,616],[461,475,605],[483,518,610],[502,524,603],[544,580,573],[594,631,535],
  [607,624,523],[630,662,584],[718,762,479],[726,755,469],[769,805,498],[842,880,520],
  [881,911,536],[911,936,540],[932,962,567],[964,998,536],[974,985,525],[998,1036,548],
  [1014,1027,534],[1037,1075,564],[1175,1212,586],[1244,1287,551],[1300,1337,550],
  [1334,1358,574],[1362,1382,554],[1431,1464,570],[1495,1531,522],[1505,1520,515],[1527,1574,579],
];
const middle=[
  [-20,23,683],[25,48,667],[46,70,660],[73,98,686],[87,122,679],[123,152,665],
  [154,195,677],[199,221,679],[222,254,662],[256,289,658],[287,326,642],[318,361,628],
  [369,395,642],[392,417,610],[418,440,666],[438,463,650],[462,513,624],[514,551,545],
  [538,588,526],[585,613,614],[593,644,562],[607,638,556],[631,650,571],[717,763,540],
  [832,881,518],[869,897,538],[902,927,595],[927,948,603],[949,1015,591],[963,1002,583],
  [1017,1076,577],[1035,1056,569],[1188,1255,505],[1208,1229,496],[1257,1328,506],
  [1280,1314,498],[1321,1350,601],[1349,1375,591],[1467,1513,579],[1500,1557,586],
];
const front=[
  [-8,20,713],[20,44,698],[45,72,701],[73,121,722],[119,166,723],[174,204,731],
  [206,241,701],[245,270,673],[270,289,696],[291,326,686],[324,371,674],[358,404,654],
  [385,418,646],[415,434,670],[434,463,653],[463,502,648],[510,586,711],[586,623,713],
  [622,684,709],[681,703,706],[700,759,596],[760,789,710],[788,829,708],[830,858,716],
  [857,904,728],[906,952,676],[958,990,721],[991,1029,704],[1028,1071,692],
  [1191,1248,725],[1251,1309,733],[1315,1349,679],[1352,1381,645],[1469,1511,653],[1512,1556,636],
];

function district(face,blocks,range,base) {
  for(const [i,[l,r,y]] of blocks.entries()) {
    const depth=range+.14*(i*7%11)/11;
    const bottom=base-(i*3%8);
    const cut=Math.min(6,(bottom-y)*.15);
    tower(face,depth,[[y,l+1,r-1],[y+cut,l,r],[bottom,l-1,r+1]],
      i%3===1?"corner":"flat",r-l>42?6:0);
    if(r-l>30 && y>540) tower(face,depth+.009,[[y-4,l+9,r-8],[y+2,l+9,r-8]]);
  }
}

function ifc(face) {
  // Two IFC. Trace the bowed curtain wall, recessed service floors,
  // taper and the separated metal blades over the crown.
  tower(face,1.035,[
    [120,1110,1136],[125,1101,1145],[134,1094,1152],[147,1088,1159],[161,1085,1162],
    [184,1081,1166],[233,1078,1170],[302,1076,1172],[389,1074,1175],
    [505,1073,1176],[638,1074,1177],[749,1075,1178],[762,1075,1178],
  ],"round",6.9,.92);
  for(let i=-8;i<=8;i++) {
    const x=1123+i*4.04,t=Math.abs(i)/8,y=116+15*t*t;
    tower(face,1.032+.013*t*t,[[y,x-.4,x+.5],[146,x-1.1+i*.18,x+1.2+i*.18]],"bevel");
  }
  for(const x of [1083,1092,1106,1127,1147,1155,1166]) {
    const u=(x-1125)/52,d=1.034+.011*Math.pow(Math.abs(u),3);
    tower(face,d,[[181,1124+u*41,1125+u*41],[358,x,x+1.6],[751,x,x+2]],"corner");
  }
  for(const [y,l,r] of [[290,1076,1172],[382,1074,1175],[509,1073,1176],[639,1074,1177],[716,1075,1177]]) {
    tower(face,1.033,[[y,l,r],[y+3,l,r]],"round");
  }
}

function landmarks(face) {
  tower(face,1.43,[[535,420,423],[550,402,439],[558,393,448],[738,390,449]],"corner",8);
  tower(face,1.31,[[525,550,579],[529,538,589],[544,537,591],[712,535,590]],"corner",6);
  tower(face,1.29,[[515,555,556],[518,555,563],[525,575,577]]);
  tower(face,1.28,[[562,594,645],[570,591,648],[712,588,649]],"bevel",6);
  // Stepped glass lantern and aerial between the western offices and IFC.
  tower(face,1.215,[[401,688,691],[408,677,701],[415,666,712],[424,665,713],
    [432,652,725],[578,650,725],[711,649,726],[752,649,726]],"bevel",6.8);
  tower(face,1.223,[[344,689,690],[404,688,691]],"round");
  for(const y of [370,374,387]) tower(face,1.218,[[y,686,693],[y+2,685,694]]);
  tower(face,1.17,[[430,784,832],[443,778,837],[457,773,841],[530,767,845],
    [613,765,846],[734,765,846]],"round",6.5);
  for(let i=0;i<12;i++) {
    const x=784+i*4.15;
    tower(face,1.165+.01*Math.abs(i-5)/6,[[428,x,x+1],[444,x-2,x+2]]);
  }
  tower(face,1.125,[[518,839,877],[524,830,884],[722,827,887],[755,821,888]],"bevel",6);
  tower(face,1.19,[[581,959,1008],[594,949,1017],[734,949,1017]],"corner",5.8);
  tower(face,1.147,[[504,1189,1249],[751,1187,1253]],"corner",6.1);
  tower(face,1.168,[[503,1264,1326],[749,1260,1332]],"bevel",6.1);
  tower(face,1.09,[[492,1397,1450],[503,1382,1465],[511,1374,1471],[759,1376,1473]],"bevel",6.4);
  for(let x=1381;x<1468;x+=6.5) tower(face,1.088,[[511,x,x+1],[757,x+1,x+2]]);
}

function piers(face) {
  // Granite seawall, terminal roofs, deck gaps and individual piles.
  for(let x=-55;x<1580;x+=42) {
    const y=770+7*x/width;
    tower(face,.91,[[y-9,x,x+42],[y+12,x,x+42]],"flat",0,1.4);
  }
  for(const [l,r,y] of [[-6,74,752],[91,181,755],[268,425,753],[474,668,754],
    [713,893,745],[904,1050,750],[1138,1284,746],[1424,1555,742]]) {
    const base=772+8*l/width;
    tower(face,.877,[[y+8,l+5,r-4],[base-2,l+5,r-4]],"flat");
    tower(face,.87,[[y,l+26,r-22],[y+9,l,r],[y+11,l,r]],"corner");
    tower(face,.847,[[base-4,l,r],[base+3,l,r]]);
    for(let x=l+6;x<r-4;x+=9) tower(face,.862,[[y+10,x,x+1.6],[base+3,x,x+1.6]]);
  }
}

// Carry the city down to the sea, with a stepped district behind the
// promenade. Ground and adjoining blocks also fill oblique sight lines.
function embankment(face) {
  const edge=(range,y)=>[[-900*range,y,-range*focal],[900*range,y,-range*focal]];
  let a=edge(.895,-22);
  for(const [range,y] of [[.895,-10],[1.12,-10],[1.45,2],[1.78,16],[2.04,33],[2.36,52]]) {
    const b=edge(range,y);
    face(a[0],a[1],b[1],b[0]);
    a=b;
  }
  for(const [band,range] of [.946,1.09,1.27,1.42,1.68,1.81,1.97].entries()) {
    let l=-18;
    for(let i=0;l<1550;i++) {
      const n=(i*17+band*19)%31;
      const w=42+n*1.8;
      const roof=750-5*band-n*(.38+band*.17);
      tower(face,range,[[roof,l+3,l+w-3],[roof+4,l,l+w],[772,l,l+w]],"flat",0,1.52);
      l+=w+5+(n%4);
    }
  }
}

function ferry(face,x,y,w,h,d) {
  const deck=(a,b,c,e,p,q,z)=>tower(face,d*z,[[y+a*h,x+b*w,x+c*w],[y+e*h,x+p*w,x+q*w]],"bevel",0,.3);
  deck(.68,0,.998,.93,.037,.938,1);
  deck(.93,.037,.938,1,.14,.83,1.01);
  deck(.6,.04,.96,.7,.015,.988,.995);
  deck(.27,.085,.91,.62,.055,.958,1.016);
  deck(.42,.043,.94,.48,.04,.96,.993);
  deck(.14,.094,.8,.41,.07,.915,1.026);
  deck(.113,.11,.76,.17,.056,.84,1.012);
  deck(.067,.256,.457,.13,.216,.488,1.042);
  deck(0,.36,.365,.085,.345,.372,1.042);
  for(let i=0;i<12;i++) {
    const t=.102+i*.069;
    deck(.18,t,t+.01,.644,t-.008,t+.004,.998);
  }
}

// A receding sea mesh. Solving the pinhole projection at constant world
// elevation makes the waterline and each vessel's draft meet at depth.
const seaLevel=18;
function sea(face) {
  let last;
  for(let j=0;j<=68;j++) {
    const row=[];
    for(let i=0;i<=128;i++) {
      const x=-280+i*(width+560)/128;
      const y=mix(773,height+100,Math.pow(j/68,1.6));
      row.push(point(x,y,seaLevel/(y-horizon)));
      if(i && j) face(last[i-1],row[i-1],row[i],last[i]);
    }
    last=row;
  }
}

export function centralGeometry() {
  const meshes=[
    batch("Sky","sky",face=>face(point(-400,-5000,5),point(-400,780,5),point(1936,780,5),point(1936,-5000,5))),
    batch("Victoria Peak","hill",terrain),
    batch("Promenade and podiums","city",embankment),
    batch("Hillside blocks","city",face=>district(face,back,1.82,750)),
    batch("Mid-Levels","city",face=>district(face,middle,1.51,756)),
    batch("Central offices","city",landmarks),
    batch("Two IFC","city",ifc),
    batch("Waterfront blocks","city",face=>district(face,front,1.008,768)),
    batch("Central ferry piers","city",piers),
    batch("Victoria Harbour","water",sea),
  ];
  for(const [i,[x,y,w,h]] of [[156,760,157,76],[666,764,71,49],[1127,756,108,40]].entries()) {
    const depth=seaLevel/(y+h-horizon);
    const boat=batch("Ferry "+(i+1),"boat",face=>ferry(face,x,y,w,h,depth));
    boat.userData.depth=depth;
    meshes.push(boat);
  }
  return meshes;
}
