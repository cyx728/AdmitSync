// Victoria Harbour, drawn in a 1672 x 941 viewBox. The left and right
// margins continue beyond the crop so there is scenery behind each layer.
// The margins allow the main composition to shrink to 73vw on wide windows.
const left=-384, right=2056;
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
  let edge="M"+left+" "+(heights[0]+15)+"L-100 "+heights[0];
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
  edge+="L"+right+" "+(heights.at(-1)+18);
  const name="ridge"+index;
  return `<defs>${gradient(name,colors,true)}</defs>`+
    face(edge+"V900H"+left+"Z",fill(name))+line(edge,"#fff5fb",.55,.25);
}

// Small warm pools of light on the glass. Groups have fixed phases so
// changing orientation or revisiting the scene never re-rolls the lights.
function lamps(path,seed) {
  if(!path) return "";
  const phase=Math.abs(seed);
  const period=5300+(phase*239)%7100;
  const offset=(phase*1079)%period;
  return `<g class="harbour-lamps" style="--period:${period}ms;--offset:-${offset}ms">
    <path d="${path}" fill="#ffce77" stroke="#ffae51" stroke-width="5" stroke-opacity=".29" stroke-linejoin="round"/>
    ${face(path,"#fffddd")}</g>`;
}

function towerLights(x,y,columns,floors) {
  const random=randomSource(x);
  const groups=["","",""];
  for(let floor=0;floor<floors;floor++) {
    if(random(3)===0) continue;
    const col=random(columns);
    groups[random(3)]+=`M${x+col*5} ${y+floor*7}h3.5v4h-3.5Z`;
  }
  return groups.map((path,i)=>lamps(path,x+i*29)).join("");
}

// Inset window reveals, glazed curtain walls and continuous balcony strips.
// A single pattern per facade type keeps the thousands of panes inexpensive.
function materials() {
  const finishes=[
    ["#71659f","#9685bd","#b2a0ce","#e2c4e0"],
    ["#e4b5d3","#f2cddd","#ffd9d8","#fff3e7"],
    ["#71669e","#9884b9","#ab8dc3","#e3c0dc"],
    ["#ceafd7","#efd4ed","#ffe5e9","#fff4ea"],
    ["#776298","#a287b7","#d2afd6","#f4cbe5"],
    ["#a293c3","#c2a7d4","#ecbdd8","#ffe0d3"],
  ];
  return "<defs>"+finishes.map((colors,i)=>gradient("wall"+i,colors)).join("")+
    gradient("edge",["#685585","#9477b0","#af8bb9"])+
    gradient("slats",["#655285","#997bb0","#dfbcdb","#fff2eb"])+
    gradient("shade",["#62478500","#5e477a16","#62478566"],true)+
    gradient("rose",["#fff2d500","#ffc9b830","#ffdbd9c9"],true)+
    gradient("dusk",["#fff6f2","#f4cede","#f6c6e7"],true)+
    `<pattern id="vh-windows" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M1 1H5V5H1Z" fill="#fff7ee" opacity=".88"/>
      <path d="M.8 .7H4.8V4.5H.8Z" fill="#825076" opacity=".78"/>
      <path d="M1.6 1.6H4.8V4.5H1.6Z" fill="#ecadbf" opacity=".55"/>
    </pattern>
    <pattern id="vh-glass" width="5" height="7" patternUnits="userSpaceOnUse">
      <path d="M0 .5H5M.4 0V7" stroke="#ffefef" stroke-width=".65" opacity=".64"/>
      <path d="M0 1.3H5M1 0V7" stroke="#715791" stroke-width=".55" opacity=".48"/>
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
  const side=Math.max(4,Math.round(w*.21));
  const front=w-side;
  const wall=fill("wall"+style);
  const pattern=["glass","windows","fins","windows","ribbon","glass"][style];
  const crown=random(4);
  let art=face(`M0 0L${side} -4H${w}L${front} 0Z`,"#fff6f5")+
    face(`M${front} 0L${w} -4V${h}H${front}Z`,fill("edge"),.97)+
    rect(0,0,front,h,wall)+rect(2,6,front-4,h-6,fill(pattern))+
    rect(0,0,front,h,fill(style%2?"rose":"shade"))+
    line(`M0 ${h}V0H${front}V${h}M${front} 0l${side} -4`,"#fff1ec",1,.68)+
    line(`M${front+2} 2V${h}`,"#75558c",1.2,.6);
  const floor=pattern==="glass"?7:6;
  const pitch=pattern==="glass"?5:pattern==="ribbon"?9:6;
  const lights=["",""];
  let profiles="";
  for(let j=1;j*floor<h;j++) {
    const v=j*floor;
    profiles+=`M${front+1} ${v}l${side-1} -3`;
    if(pattern==="fins" || random(3)) continue;
    const u=pitch*(1+random(Math.max(1,Math.floor((front-3)/pitch)-1)));
    if(pattern==="ribbon") lights[j%2]+=`M${u-6} ${v}h6v2.3h-6Z`;
    else lights[j%2]+=`M${u+1} ${v+1}h3.6v3.4h-3.6Z`;
  }
  art+=line(profiles,"#ffdee9",.6,.35);
  if(crown!==0) {
    art+=rect(4,-9,front-6,9,wall)+rect(4,-9,front-6,1.5,"#fff4ed");
    if(crown===1) art+=rect(8,-6,front-14,4,fill("ribbon"));
    if(crown===2) art+=rect(front*.3,-15,front*.36,6,wall)+
      line(`M${front*.45} -15v-11M${front*.58} -15v-6`,"#a18bb9",1.4);
  }
  // Veil the face itself so the mountain silhouette cannot show through it.
  if(haze) {
    art+=face(lights.join(""),"#ffedbf",.84)+
      face(`M0 0L${side} -4H${w}V${h}H0Z`,"#d6bce6",haze);
  } else {
    art+=lamps(lights[0],x+y)+lamps(lights[1],2*x+y+37);
  }
  return group(`translate(${x} ${y})`,art);
}

function district(seed,base,spread,minWidth,haze) {
  const random=randomSource(seed);
  let blocks="";
  for(let x=left;x<right;) {
    const w=minWidth+random(minWidth);
    const y=base+random(spread)+Math.round(24*Math.cos(x*.009));
    blocks+=block(x,y,w,random(6),random,haze);
    x+=w+random(8)-3;
  }
  return blocks;
}

function peak() {
  let detail="";
  for(const [x,y,h] of [[747,631,10],[758,625,15],[763,626,9],[778,626,8]]) {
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
    face(structure,fill("glass"),.21)+
    face(structure,fill("shade"),.65)+
    lamps("M396 708h4v5h-4ZM406 715h4v5h-4ZM431 757h4v5h-4ZM401 764h4v5h-4ZM426 813h4v5h-4Z",421)+
    line("M411 623V574M429 624V568M411 608H429","#9e82ac",4)+
    line("M410 624V574M428 625V568M410 608H429","#fff6e8",2.3)+
    line(structure+braces,"#674c85",5.8,.43)+line(structure+braces,"#fff2ef",3.1);
}

function financeCentre() {
  // The raised central spine and stepped flanks share floor elevations.
  const shell="M1103 861V614H1106V559H1109V515H1113V494Q1117 478 1127 470H1150Q1161 478 1165 494V515H1169V559H1172V614H1175V861Z";
  const floorLines=row(52,i=>`M1125 ${496+i*7}h27`);
  const ribs=row(7,i=>`M${1124+i*5} 856V490L${1127+i*4} 470`);
  return "<defs>"+gradient("ifc",["#7966a1","#a792c9","#735c96","#d9bede","#a78bbf","#f5d9ea","#fff0e9"])+
    gradient("pane",["#866599","#c4a3d0","#a188b4","#e5bfdb","#af8abb"])+
    "</defs>"+face(shell,fill("ifc"))+face(shell,fill("glass"),.64)+
    rect(1124,490,30,370,fill("pane"))+rect(1124,490,30,370,fill("glass"),.57)+
    line(floorLines,"#ffece6",1.1)+
    towerLights(1125,497,6,47)+
    line(ribs,"#fff1ef",1.1,.88)+
    line("M1115 854V513L1122 476M1162 853V513L1156 476M1124 489H1154","#fff6ee",1.8,.9)+
    line("M1123 854V491M1154 854V491","#86669c",1.2)+
    row(6,i=>rect(1124,507+i*60,30,4.7,"#ffe8eb",.78))+
    face(shell,fill("rose"),.42)+
    line(shell,"#fff6ee",1.1,.96)+
    line("M1125 488Q1134 482 1154 488M1126 470H1151","#fffaf3",2);
}

function plaza() {
  return line("M1317 648V603","#9876aa",2)+line("M1318 645V610","#fff3dd",.9)+
    face("M1291 660L1317 627L1344 660Z","#9779af")+
    face("M1317 628L1344 660H1327Z","#fff1de")+
    rect(1291,660,53,210,fill("wall2"))+rect(1291,660,53,210,fill("glass"))+
    rect(1325,660,19,210,"#fff4ed",.38)+
    towerLights(1296,666,6,24)+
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
  for(let x=left;x<right;) {
    const w=21+random(32),h=6+random(18);
    art+=rect(x,861-h,w,h,fill("wall"+random(6)))+
      rect(x+2,865-h,w-4,h-3,fill("ribbon"))+
      rect(x-1,861-h,w+2,2,"#fff2ef");
    x+=w+random(11);
  }
  return art+rect(left,858,right-left,31,"#977bae")+
    rect(left,859,right-left,6,fill("fins"))+rect(left,858,right-left,2,"#fff1ea")+
    rect(left,864,right-left,1,"#ffd7cb");
}

// A thin paper edge catches the light along the crest. The shaded face
// beneath it alternates from cool violet to rose as each swell turns.
const swells=[
  // waterline, amplitude, wavelength, near shadow, sunlit edge
  [865,0,160,"#ab8cc4","#f5d5ea"],
  [873,4,188,"#ad90cb","#efd0e8"],
  [884,6,283,"#a386c7","#efd0eb"],
  [897,8,234,"#9879b7","#e7c7eb"],
  [913,10,319,"#896ab4","#e4bee6"],
  [932,12,391,"#7a5aa5","#d7addb"],
];
function water(index) {
  const name="wave"+index;
  const [y,height,period,shadow,sun]=swells[index];
  const phase=index*1.94;
  const swell=x=>height*(.77*Math.sin(x*2*Math.PI/period+phase+.66*Math.cos(x*.013+index))+
    .36*Math.sin(x*.014-index)+.14*Math.cos(x*.035+phase));
  let crest=`M${left} ${Math.round(y+swell(left))}`;
  for(let x=left;x<right;x+=40) {
    const a=y+swell(x),b=y+swell(x+40);
    const da=(swell(x+10)-swell(x-10))*2/3;
    const db=(swell(x+50)-swell(x+30))*2/3;
    crest+=`C${x+13} ${Math.round(a+da)} ${x+27} ${Math.round(b-db)} ${x+40} ${b}`;
  }
  const front=crest+`V1000H${left}Z`;
  const offset=Math.round(period*(.75-phase/(2*Math.PI)));
  return `<defs>
    <linearGradient id="vh-${name}" gradientUnits="userSpaceOnUse" x1="${offset}" x2="${offset+period*.52}" spreadMethod="reflect">
      <stop stop-color="${shadow}"/><stop offset=".75" stop-color="${sun}"/><stop offset="1" stop-color="#ffe1e8"/>
    </linearGradient>
    <linearGradient id="vh-${name}-face" gradientUnits="userSpaceOnUse" x1="0" y1="${y-height}" x2="0" y2="${y+12+height}">
      <stop stop-color="#fff5f7" stop-opacity=".27"/><stop offset=".45" stop-color="${shadow}" stop-opacity=".22"/>
      <stop offset="1" stop-color="#563677" stop-opacity=".62"/>
    </linearGradient></defs>`+
    face(front,fill(name))+face(front,fill(name+"-face"))+line(crest,"#ffe6ee",1.05,.88);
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
    const middle=round(x+w*.26);
    const upper=`M${l} ${a}Q${middle} ${(a+b)/2+2} ${r} ${b}`;
    const panel=upper+`Q${(r+s)/2-w*.065} ${(b+d)/2+5} ${s} ${d}Q${middle} ${(c+d)/2+2} ${m} ${c}Z`;
    cloth+=face(panel,fill("silk"))+face(panel,fill("fold"))+
      face(upper+`Q${middle} ${(a+b)/2+10} ${l} ${a+6}Z`,"#720f3b",.56)+
      face(`M${l} ${a}L${x+3} ${a-4}L${m} ${c}Z`,"#770e43",.48)+
      line(upper,"#88133e",2.1)+line(upper,"#ff9692",.92);
  }
  return cloth+line(`M${x+1} ${y-12}V883`,"#66405f",5.6,.73)+
    line(`M${x} ${y-12}V883`,"#eac4bb",4.1)+line(`M${x-1} ${y-12}V883`,"#fff6d9",1.7)+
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
    gradient("silk",["#b91142","#de1b48","#ed3259","#c81242","#8a113e"])+
    gradient("fold",["#69052c88","#ff718318","#ff7e741f","#6706349c"],true)+
    gradient("lamp",["#ffac61","#fffccb","#fffbea"],true)+
    gradient("hull",["#855e82","#dfb5c0","#ffefe7","#ad85a0"])+
    gradient("keel",["#fff1e9","#d7b8cb","#8f698c"],true)+
    `<radialGradient id="vh-wake"><stop stop-color="#583263" stop-opacity=".76"/><stop offset="1" stop-color="#6c477d" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="1375" cy="917" rx="193" ry="15" fill="${fill("wake")}"/>`+
    line("M1210 873L1240 773L1328 886L1346 695L1472 884L1496 786L1530 872","#ffebdc",.92,.68)+
    sail(1240,783,67,83,4)+sail(1346,709,128,133,5)+sail(1496,793,54,65,4)+
    rect(1303,859,151,31,fill("hull"))+windows+
    face("M1294 863L1317 846H1422L1466 863Z",fill("keel"))+
    face("M1317 846H1422L1466 863H1352Z","#fff0e8")+
    face("M1355 863L1395 850L1434 863Z",fill("hull"))+
    face("M1355 863L1395 850L1386 863Z","#855d79",.67)+
    line("M1293 863H1466M1303 884H1456M1317 846H1424","#fff7de",2.5)+
    face("M1205 870Q1368 914 1534 867L1495 913Q1380 923 1242 916Z",fill("keel"))+
    face("M1205 870L1306 903L1242 916Z","#816182")+
    face("M1205 870L1306 903L1347 918L1281 918Z",fill("keel"))+
    face("M1205 870L1319 894L1347 918Z",fill("hull"),.55)+
    face("M1534 867L1437 906L1388 918L1495 913Z",fill("hull"))+
    face("M1534 867L1495 913L1472 915Z","#a77d93")+
    face("M1306 903L1388 918L1447 901L1363 907Z","#fff1ea",.71)+
    line("M1205 870Q1368 914 1534 867M1226 877Q1368 918 1517 876","#fff0d9",2.2)+
    line(rails,"#fff1d2",1.5)+line("M1222 875Q1374 905 1524 873","#ffebd6",1.4)+
    line("M1242 916Q1376 924 1495 913","#6b4c74",1.4);
}

// Only these planes have no independently moving parts. Keep the window
// lights in the live city so they still sit behind the correct roof lines.
export function harbour(layer,{defer=false}={}) {
  function plate(name,depth,x,y,w,h,paint) {
    layer(name,depth,x,y,w,h,defer ? paint : paint());
  }
  plate("hills",-44,left,545,right-left,355,()=>
    ridge(0,[697,699,675,707,667,683,648,668,676,636,640,678,666,679,715,726],["#d8bce5","#f5d6ee"])+
    ridge(1,[719,743,711,681,704,691,651,662,693,705,678,698,708,721,734,750],["#c8abdb","#efd4ec"]));
  plate("peak",-32,left,584,right-left,316,()=>
    peak()+ridge(2,[756,737,707,668,684,697,668,623,671,703,694,677,721,738,704,736],["#a287c3","#c4a2d8","#ecd0eb"])+
    ridge(3,[790,761,752,721,727,705,685,658,689,722,727,702,752,785,742,769],["#9173b4","#b89acc","#edc2e0"]));
  plate("district",-22,left,624,right-left,262,()=> district(123,701,83,22,.61));
  plate("midrise",-13,left,648,right-left,238,()=> district(207,733,74,26,.36));
  const random=randomSource(73);
  const towers=[
    [-34,771,47,2],[21,759,46,4],[74,775,50,5],[128,743,49,0],[169,775,36,3],
    [213,701,54,1],[269,721,57,2],[330,758,46,3],[462,701,40,4],[499,659,46,5],
    [555,724,41,0],[598,741,50,1],[655,781,34,3],[689,680,33,2],[739,730,40,4],
    [793,768,43,5],[840,753,48,0],[898,775,43,1],[944,703,56,3],[1003,718,38,2],
    [1054,726,43,0],[1189,755,47,3],[1231,700,51,4],[1351,733,63,1],[1422,765,52,0],
    [1494,752,43,2],[1553,770,38,1],[1607,785,49,4],[1660,778,68,0],
  ];
  layer("city",-4,left,446,right-left,440,
    materials()+towers.map(t=>block(...t,random)).join("")+bank()+financeCentre()+plaza());
  plate("quay",11,left,786,right-left,103,()=>
    district(415,836,22,35,.06)+conventionCentre()+promenade());
  swells.forEach(([y],i)=>layer("swell swell-"+i,14+i*5,left,y-16,right-left,120,water(i)));
  layer("junk",51,1178,682,398,256,junk());
}

// Standalone SVG images need their own paint servers.
export function harbourArtwork(name,x,y,width,height,art) {
  const defs=["district","midrise","quay"].includes(name) ? materials() : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" preserveAspectRatio="none"><g id="plate">${defs}${art}</g></svg>\n`;
}
