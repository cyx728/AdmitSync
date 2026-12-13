// Victoria Harbour, drawn in a 1672 x 941 viewBox. The left and right
// margins continue beyond the crop so there is scenery behind each layer.
const row=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join("");
const fill=id=>`url(#vh-${id})`;
const rect=(x,y,w,h,ink,alpha=1)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink}" opacity="${alpha}"/>`;
const face=(d,ink,alpha=1)=>`<path d="${d}" fill="${ink}" opacity="${alpha}"/>`;
const line=(d,ink,width=1,alpha=1)=>
  `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" opacity="${alpha}"/>`;
const group=(transform,content)=>`<g transform="${transform}">${content}</g>`;
const gradient=(id,colors,vertical=false)=>
  `<linearGradient id="vh-${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">`+
  colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join("")+
  "</linearGradient>";

// Stable rooflines, lit windows and mountain profiles across page loads.
function randomSource(seed) {
  return n=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return Math.floor(seed*n/4294967296);
  };
}

function ridge(index,heights,colors) {
  const random=randomSource(198+index);
  let edge="M-100 "+heights[0];
  function slope(x,y,width,end) {
    if(width<=3) {
      edge+=`L${x+width} ${end}`;
      return;
    }
    const mid=Math.round((y+end)/2+(random(101)-50)*Math.pow(width,.7)*.008);
    slope(x,y,width/2,mid);
    slope(x+width/2,mid,width/2,end);
  }
  for(let i=1;i<heights.length;i++) slope(-100+(i-1)*128,heights[i-1],128,heights[i]);
  const name="ridge"+index;
  return `<defs>${gradient(name,colors,true)}</defs>`+
    face(edge+"V900H-100Z",fill(name))+line(edge,"#fff5fb",.7,.5);
}

// Inset window reveals, glazed curtain walls and continuous balcony strips.
// A single pattern per facade type keeps the thousands of panes inexpensive.
function materials() {
  const finishes=[
    ["#8c7eb8","#ae94c9","#dbc6eb","#b79acf"],
    ["#e4bbd9","#fce1df","#fff4e8","#f7c9cb"],
    ["#877bb4","#cab1dd","#ac94ca","#f0d3ea"],
    ["#d2b3df","#efe0f3","#e9cbee","#ffe5ec"],
    ["#7166a3","#9c87be","#c69bcd","#eec0db"],
    ["#aa98cc","#d7c1ee","#f8dcea","#cfacdc"],
  ];
  return "<defs>"+finishes.map((colors,i)=>gradient("wall"+i,colors)).join("")+
    gradient("edge",["#685888","#a48bc0","#8070aa"])+
    gradient("slats",["#8573a4","#af8fc1","#fff1ef","#ffe6f2"])+
    gradient("dusk",["#fff6f2","#f4cede","#f6c6e7"],true)+
    `<pattern id="vh-windows" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M1 1H5V5H1Z" fill="#fff7ee" opacity=".88"/>
      <path d="M.8 .7H4.8V4.5H.8Z" fill="#674679" opacity=".68"/>
      <path d="M1.6 1.6H4.8V4.5H1.6Z" fill="#ecbbca" opacity=".55"/>
    </pattern>
    <pattern id="vh-glass" width="5" height="7" patternUnits="userSpaceOnUse">
      <path d="M0 .5H5M.4 0V7" stroke="#ffefef" stroke-width=".65" opacity=".86"/>
      <path d="M0 1.3H5M1 0V7" stroke="#715791" stroke-width=".55" opacity=".69"/>
    </pattern>
    <pattern id="vh-ribbon" width="9" height="6" patternUnits="userSpaceOnUse">
      <path d="M0 1H9" stroke="#725a8e" stroke-width="2.8" opacity=".52"/>
      <path d="M0 3H9M2 0V3" stroke="#ffeeec" stroke-width=".85"/>
    </pattern>
    <pattern id="vh-fins" width="7" height="28" patternUnits="userSpaceOnUse">
      <rect width="3.7" height="28" fill="${fill("slats")}"/>
      <path d="M3.7 .5H7M3.7 14.5H7" stroke="#745c91" opacity=".52"/>
    </pattern></defs>`;
}

function block(x,y,w,style,random,haze=0) {
  const h=885-y;
  const side=Math.max(4,Math.round(w*.16));
  const front=w-side;
  const wall=fill("wall"+style);
  const pattern=["glass","windows","fins","windows","ribbon","glass"][style];
  const crown=random(4);
  let art=face(`M0 0L${side} -4H${w}L${front} 0Z`,"#fff6f5")+
    face(`M${front} 0L${w} -4V${h}H${front}Z`,fill("edge"),.97)+
    rect(0,0,front,h,wall)+rect(2,6,front-4,h-6,fill(pattern))+
    line(`M0 ${h}V0H${front}V${h}M${front} 0l${side} -4`,"#fff1ec",1.2,.91)+
    line(`M${front+2} 2V${h}`,"#75558c",1.2,.6);
  const floor=pattern==="glass"?7:6;
  const pitch=pattern==="glass"?5:pattern==="ribbon"?9:6;
  let lights="",profiles="";
  for(let j=1;j*floor<h;j++) {
    const v=j*floor;
    profiles+=`M${front+1} ${v}l${side-1} -3`;
    if(pattern==="fins" || random(3)) continue;
    const u=pitch*(1+random(Math.floor((front-3)/pitch)-1));
    if(pattern==="ribbon") lights+=`M${u-6} ${v}h6v2.3h-6Z`;
    else lights+=`M${u+1} ${v+1}h3.6v3.4h-3.6Z`;
  }
  art+=line(profiles,"#ffdee9",.65,.5)+face(lights,"#fff9cf",.89);
  if(crown!==0) {
    art+=rect(4,-9,front-6,9,wall)+rect(4,-9,front-6,1.5,"#fff4ed");
    if(crown===1) art+=rect(8,-6,front-14,4,fill("ribbon"));
    if(crown===2) art+=rect(front*.3,-15,front*.36,6,wall)+
      line(`M${front*.45} -15v-11M${front*.58} -15v-6`,"#a18bb9",1.4);
  }
  // Veil the face itself so the mountain silhouette cannot show through it.
  if(haze) art+=face(`M0 0L${side} -4H${w}V${h}H0Z`,"#dec5e9",haze);
  return group(`translate(${x} ${y})`,art);
}

function district(seed,base,spread,minWidth,haze) {
  const random=randomSource(seed);
  let blocks="";
  for(let x=-95;x<1760;) {
    const w=minWidth+random(minWidth);
    const y=base+random(spread)+Math.round(24*Math.cos(x*.009));
    blocks+=block(x,y,w,random(6),random,haze);
    x+=w+random(8)-3;
  }
  return blocks;
}

function peak() {
  let detail="";
  for(const [x,y,h] of [[747,631,14],[758,625,27],[763,626,19],[778,626,12]]) {
    detail+=rect(x,y-h,1.5,h+9,"#8764a6")+
      line(`M${x-2} ${y-h+4}h5m-5 3h5`,"#9774ac",1.4);
  }
  return group("translate(39 -3)",detail+face("M718 657l15 -13v-8h8v-5h9v-6h13v4h9v5h8v8l22 16Z","#9d80bb"));
}

// Bank of China Tower. A continuous truss crosses the stepped glass faces.
function bank() {
  const structure="M386 857V641L421 611L445 640V745L457 756V857Z";
  const braces="M387 642L444 695L387 748L456 809L401 857M444 641L387 697L456 755L387 814L439 857M421 611V858";
  return face(structure,fill("wall4"))+
    face("M421 611L445 640V745L457 756V857H421Z",fill("wall2"))+
    face("M386 641L421 611V674ZM386 697L421 729V665ZM421 785L457 756V809Z","#faf1ff",.29)+
    face(structure,fill("glass"),.78)+
    line("M411 623V574M429 624V568M411 608H429","#9e82ac",4)+
    line("M410 624V574M428 625V568M410 608H429","#fff6e8",2.3)+
    line(structure+braces,"#674c85",5.8,.53)+line(structure+braces,"#fff2ef",3.7);
}

function financeCentre() {
  // The raised central spine and stepped flanks share floor elevations.
  const shell="M1103 861V614H1106V559H1109V515H1113V494Q1117 478 1127 470H1150Q1161 478 1165 494V515H1169V559H1172V614H1175V861Z";
  const floorLines=row(52,i=>`M1125 ${496+i*7}h27`);
  const ribs=row(7,i=>`M${1124+i*5} 856V490L${1127+i*4} 470`);
  return "<defs>"+gradient("ifc",["#7966a1","#a792c9","#735c96","#d9bede","#a78bbf","#f5d9ea","#fff0e9"])+
    gradient("pane",["#866599","#c4a3d0","#a188b4","#e5bfdb","#af8abb"])+
    "</defs>"+face(shell,fill("ifc"))+face(shell,fill("glass"),.64)+
    rect(1124,490,30,370,fill("pane"))+line(floorLines,"#ffece6",1.3)+
    line(ribs,"#fff1ef",1.1,.88)+
    line("M1115 854V513L1122 476M1162 853V513L1156 476M1124 489H1154","#fff6ee",1.8,.9)+
    line("M1123 854V491M1154 854V491","#86669c",1.2)+
    row(6,i=>rect(1124,507+i*60,30,4.7,"#ffe8eb",.78))+
    face("M1125 622L1153 574V629L1125 679ZM1125 691L1153 641V651L1125 701Z","#fff",.22)+
    line(shell,"#fff6ee",1.1,.96)+
    line("M1125 488Q1134 482 1154 488M1126 470H1151","#fffaf3",2);
}

function plaza() {
  return line("M1317 648V603","#9876aa",2)+line("M1318 645V610","#fff3dd",.9)+
    face("M1291 660L1317 627L1344 660Z","#9779af")+
    face("M1317 628L1344 660H1327Z","#fff1de")+
    rect(1291,660,53,210,fill("wall2"))+rect(1291,660,53,210,fill("glass"))+
    rect(1325,660,19,210,"#fff4ed",.38)+
    line("M1291 864V660L1317 628L1344 660V864M1291 660H1344M1326 864V660L1317 629M1303 647H1332","#fff1e7",1.6);
}

function conventionCentre() {
  return rect(531,835,276,31,fill("wall2"))+rect(531,835,276,31,fill("fins"))+
    face("M520 847Q598 783 677 830Q729 801 799 825L747 830L689 852Q604 828 520 847Z",fill("dusk"))+
    face("M520 847Q599 789 689 852Q604 828 520 847Z",fill("wall2"))+
    face("M689 852Q741 792 799 825L747 831Z",fill("wall4"))+
    line("M520 847Q599 789 689 852Q741 792 799 825M520 847Q602 828 689 852L747 831L799 825","#fff7f1",2.2);
}

function promenade() {
  const random=randomSource(266);
  let art="";
  for(let x=-65;x<1730;) {
    const w=21+random(32),h=6+random(18);
    art+=rect(x,861-h,w,h,fill("wall"+random(6)))+
      rect(x+2,865-h,w-4,h-3,fill("ribbon"))+
      rect(x-1,861-h,w+2,2,"#fff2ef");
    x+=w+random(11);
  }
  return art+rect(-85,858,1842,31,"#977bae")+
    rect(-85,859,1842,6,fill("fins"))+rect(-85,858,1842,2,"#fff1ea")+
    rect(-85,864,1842,1,"#ffd7cb");
}

function water(index) {
  const name="wave"+index;
  const y=865+index*18;
  const colors=[
    ["#fff1ed","#eccee5","#bea6d7","#b599c8"],
    ["#ffe4eb","#d4afe0","#ac93cf","#826daf"],
    ["#ffdfec","#c2a1da","#a085c0","#8c71b9"],
    ["#f1cce3","#b996d0","#896ab0","#735d99"],
  ];
  const swell=x=>index ? Math.round(7*Math.sin(x*.022+index*2.1)+4*Math.sin(x*.013+index)) : 0;
  let crest="M-100 "+(y+swell(-100));
  for(let x=-100;x<1780;x+=40) {
    const a=y+swell(x),b=y+swell(x+40);
    const da=(swell(x+10)-swell(x-10))*2/3;
    const db=(swell(x+50)-swell(x+30))*2/3;
    crest+=`C${x+13} ${Math.round(a+da)} ${x+27} ${Math.round(b-db)} ${x+40} ${b}`;
  }
  const sheen=row(34,i=>{
    const x=-75+i*55;
    return `M${x} ${y+swell(x)+8+i%5}l${7+i%7*2} -.7`;
  });
  return `<defs><linearGradient id="vh-${name}" gradientUnits="userSpaceOnUse" x1="0" y1="${y-11}" x2="0" y2="${y+28}">
    ${colors[index].map((color,i)=>`<stop offset="${i/3}" stop-color="${color}"/>`).join("")}
    </linearGradient></defs>`+
    face(crest+"V1000H-100Z",fill(name))+line(crest,"#fff0ed",1.35,.94)+
    line(sheen,"#fff4e9",1.1,.54);
}

// Each sail is laced to its mast. The curved battens follow the changing
// camber of the individual panels, with a narrow highlight on the fold.
function sail(x,y,w,h,panels) {
  const round=Math.round;
  const batten=i=>{
    const t=i/panels;
    return [round(x-w*(.11+.14*t)),round(y+h*(.34+.63*t)),
      round(x+w*(.56+.41*t+.065*Math.sin(t*Math.PI))),round(y+h*t)];
  };
  let cloth="";
  for(let i=0;i<panels;i++) {
    const [l,a,r,b]=batten(i),[m,c,s,d]=batten(i+1);
    const upper=`M${l} ${a}Q${x+w*.26} ${(a+b)/2+2} ${r} ${b}`;
    cloth+=face(upper+`Q${(r+s)/2-1} ${(b+d)/2+6} ${s} ${d}Q${x+w*.26} ${(c+d)/2+2} ${m} ${c}Z`,fill("silk"))+
      line(upper,"#86143e",2)+line(upper,"#ffaca1",.86);
  }
  return cloth+line(`M${x-1} ${y-12}V883`,"#926081",4.6)+
    line(`M${x} ${y-12}V883`,"#ffe4c5",2.6)+
    face(`M${x} ${y-8}l-15 5 15 3Z`,"#b51446")+
    line(`M${x} ${y-8}L${x+w*.56} ${y}M${x} ${y-11}L${x-w*.11} ${y+h*.34}`,"#fff0d9",.87);
}

function junk() {
  const windows=row(7,i=>rect(1310+i*20,865,15,15,"#87536c")+
    rect(1311+i*20,866,12,11,fill("lamp"))+
    line(`M${1317+i*20} 866v12m-6 -8h12`,"#986274",1.3));
  const rails=row(17,i=>{
    const t=i/16;
    const x=1226+291*t;
    const y=875+60*t*(1-t)-2*t;
    return `M${x} ${y}v${2+23*t*(1-t)+2*t}`;
  });
  return "<defs>"+
    gradient("silk",["#b51041","#de164c","#ed3357","#c01445","#8a123f"],true)+
    gradient("lamp",["#ffac61","#fffccb","#fffbea"],true)+
    gradient("hull",["#75557d","#ca9eae","#fff1dd","#dbc3ca","#957491","#e3bbbc","#925e81"])+
    gradient("keel",["#f8deda","#b68fa9","#76557d"],true)+
    `<radialGradient id="vh-wake"><stop stop-color="#583263" stop-opacity=".76"/><stop offset="1" stop-color="#6c477d" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="1375" cy="917" rx="193" ry="15" fill="${fill("wake")}"/>`+
    line("M1210 873L1240 773L1328 886L1346 695L1472 884L1496 786L1530 872","#fff5dc",1.05,.94)+
    sail(1240,783,67,83,4)+sail(1346,709,128,133,5)+sail(1496,793,54,65,4)+
    rect(1303,859,151,31,fill("hull"))+windows+
    face("M1294 863L1317 846H1422L1466 863Z",fill("keel"))+
    face("M1317 846H1422L1466 863H1352Z","#fce6d4")+
    line("M1293 863H1466M1303 884H1456M1317 846H1424","#fff7de",2.5)+
    face("M1205 870Q1368 914 1534 867L1495 913Q1380 923 1242 916Z",fill("keel"))+
    face("M1205 870L1306 903L1242 916Z","#816182")+
    face("M1205 870L1306 903L1347 918L1260 910Z",fill("hull"))+
    face("M1534 867L1437 906L1388 918L1485 909Z",fill("hull"))+
    line("M1205 870Q1368 914 1534 867M1226 877Q1368 918 1517 876","#fff0d9",2.2)+
    line(rails,"#fff1d2",1.5)+line("M1222 875Q1374 905 1524 873","#ffebd6",1.4)+
    line("M1242 916Q1376 924 1495 913","#6b4c74",1.4);
}

export function harbour(layer) {
  layer("hills",-44,-100,545,1880,351,
    ridge(0,[697,667,688,652,625,649,616,631,605,625,628,659,638,667,652,677],["#dcbbe1","#f7dced"])+
    ridge(1,[713,701,690,674,680,663,681,650,676,655,683,669,680,652,698,706],["#c8aad9","#f1d3ec"]));
  layer("peak",-30,-100,584,1880,308,
    peak()+ridge(2,[756,737,709,675,714,692,673,623,661,703,687,702,721,738,697,710],["#987ab9","#c1a2d4","#dfc4ea"]));
  layer("district",-18,-92,624,1856,262,
    materials()+district(123,696,94,22,.59)+district(207,725,80,26,.34));
  const random=randomSource(73);
  const towers=[
    [-34,771,47,2],[21,759,46,4],[74,775,50,5],[128,743,49,0],[169,775,36,3],
    [213,701,54,1],[269,721,57,2],[330,758,46,3],[462,701,40,4],[499,659,46,5],
    [555,724,41,0],[598,741,50,1],[655,781,34,3],[689,680,33,2],[739,730,40,4],
    [793,768,43,5],[840,753,48,0],[898,775,43,1],[944,703,56,3],[1003,718,38,2],
    [1054,726,43,0],[1189,755,47,3],[1231,700,51,4],[1351,733,63,1],[1422,765,52,0],
    [1494,752,43,2],[1553,770,38,1],[1607,785,49,4],[1660,778,68,0],
  ];
  layer("city",-4,-80,446,1832,440,
    towers.map(t=>block(...t,random)).join("")+bank()+financeCentre()+plaza());
  layer("quay",11,-80,786,1832,103,
    district(415,836,22,35,.06)+conventionCentre()+promenade());
  for(let i=0;i<4;i++) {
    layer("swell swell-"+i,14+i*7,-100,850+i*18,1872,121,water(i));
  }
  layer("junk",51,1178,682,398,256,junk());
}
