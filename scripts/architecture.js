// Both plates are square. A camera tracks their common focal point while
// translating, so every facade has the same vanishing points. Depth is the
// disparity in source pixels at maximum horizontal travel. A sloping plane
// can also vary it linearly down the frame (the flight of steps).
export function cameraProjection(horizontal,vertical,scale) {
  const f=1950, x=horizontal, y=vertical*.52;
  const a=100*x/f,b=100*y/f;
  const side=Math.hypot(1,a), norm=Math.hypot(side,b);
  const zoom=1.08; // Reserve the edges of the original plate for camera travel.
  // Camera axes: right, down and forward. All coordinates are relative
  // to the same point in the original, even for tightly cropped canvases.
  const right=[1/side,0,a/side];
  const down=[-a*b/(norm*side),side/norm,b/(norm*side)];
  const forward=[-a/norm,-b/norm,1/norm];
  return (depth,slope=0)=>{
    const row=([u,v,w],factor)=>{
      const offset=u*x+v*y;
      return [u*factor,(v-offset*slope)*factor,(w*f-offset*(100+depth))*factor*scale];
    };
    const r=row(right,zoom),d=row(down,zoom),p=row(forward,1/(scale*f));
    return [r[0],d[0],0,p[0],r[1],d[1],0,p[1],0,0,1,0,r[2],d[2],0,p[2]];
  };
}

function surface(width,height) {
  const canvas=document.createElement("canvas");
  canvas.width=width;
  canvas.height=height;
  return canvas.getContext("2d");
}

// Reconstruct only the strips revealed behind an occluder. Downsampling
// premultiplied colour and pulling it back through the alpha holes extends
// nearby stone, sky and glass without copying a second, offset silhouette.
function extend(ctx) {
  const stack=[ctx];
  let current=ctx;
  while(current.canvas.width>1) {
    const src=current.canvas;
    current=surface(Math.ceil(src.width/2),Math.ceil(src.height/2));
    current.drawImage(src,0,0,current.canvas.width,current.canvas.height);
    stack.push(current);
  }
  current.globalCompositeOperation="destination-over";
  current.fillStyle="#e4b27e";
  current.fillRect(0,0,1,1);
  while(stack.length>1) {
    const src=stack.pop().canvas;
    const dst=stack.at(-1);
    dst.save();
    dst.globalCompositeOperation="destination-over";
    dst.drawImage(src,0,0,dst.canvas.width,dst.canvas.height);
    dst.restore();
    src.width=0;
  }
}

// Behind straight columns a horizontal continuation keeps the lintels
// and window rails at their original height, including behind each shaft.
function gallery(image,openings) {
  const wall=surface(1254,1254);
  cut(wall,image,openings);
  const strip=wall.getImageData(0,594,1254,500);
  const pixels=new Uint32Array(strip.data.buffer);
  for(let y=0;y<strip.height;y++) {
    const row=pixels.subarray(y*strip.width,(y+1)*strip.width);
    let left=0;
    while(left<row.length) {
      while(left<row.length && !row[left]) left++;
      if(left===row.length) break;
      let right=left;
      while(right<row.length && row[right]) right++;
      // The first few pixels can contain the silhouette's antialiasing.
      const pad=Math.min(9,Math.floor((right-left)/3));
      row.fill(row[left+pad],left-24,left+2);
      row.fill(row[right-1-pad],right-2,right+24);
      left=right+24;
    }
  }
  wall.putImageData(strip,0,594);
  wall.drawImage(wall.canvas,0,594,1254,1,0,576,1254,18);
  wall.drawImage(wall.canvas,0,1093,1254,1,0,1094,1254,18);
  return wall.canvas;
}

function cut(ctx,image,path) {
  ctx.save();
  ctx.clip(path,"evenodd");
  ctx.drawImage(image,0,0);
  ctx.restore();
}

// The baked gallery keeps a binary mask for the original photograph and
// a lossless overlay for the reconstructed columns and antialiased edges.
function restoreGallery(image,sheet) {
  const wall=surface(1254,1254);
  wall.drawImage(sheet,0,0,1254,536,0,576,1254,536);
  wall.globalCompositeOperation="source-in";
  wall.drawImage(image,0,0);
  wall.globalCompositeOperation="source-over";
  wall.drawImage(sheet,0,536,1254,536,0,576,1254,536);
  return wall.canvas;
}

export function rotunda(paint,image,sheet,capture) {
  paint("stars",-25,0,0,1254,520,c=>{
    for(let i=0;i<105;i++) {
      const x=(i*593.36)%1254,y=(293*i*i+7.13*i)%520;
      const r=i%9===0 ? 1.8 : .65+i%5*.15;
      c.fillStyle=i%4 ? "#ccdeff99" : "#ffffffed";
      c.beginPath();
      c.arc(x,y,r,0,2*Math.PI);
      c.fill();
      if(i%9===0) {
        c.fillRect(x-.45,y-5,1,10);
        c.fillRect(x-4,y-.45,8,1);
      }
    }
  });
  paint("dome",-11,194,98,868,310,c=>{
    cut(c,image,new Path2D("M202 381 C208 339 244 302 297 272 C462 56 790 55 952 271 C1012 309 1046 343 1049 381Z"));
    c.drawImage(image,203,380,846,1,203,380,846,20);
  });

  // Trace the seven spaces between the fluted shafts, from the capitals
  // down to the plinths. The glass and its highlights share a rear plane.
  const bays=[
    [186,261,144,211,157,185],[318,396,287,364,300,341],
    [450,532,439,515,452,499],[585,675,586,675,596,663],
    [729,806,743,818,760,806],[864,941,897,969,912,957],
    [995,1072,1051,1114,1074,1100],
  ];
  const gaps=bays.map(([l,r,bl,br,pl,pr])=>
    `M${l} 594H${r}L${br} 1029L${pr} 1058V1094H${pl}V1058L${bl} 1029Z`).join("");
  const recess=5;
  paint("gallery",recess,110,572,1030,540,c=>{
    const wall=sheet ? restoreGallery(image,sheet) : gallery(image,new Path2D(gaps));
    capture?.(wall.getContext("2d"));
    c.drawImage(wall,0,0);
    wall.width=0;
  });
  paint("reflections",recess,325,700,604,205,c=>{
    for(const [x,y,cols] of [[353,708,1],[477,808,2],[594,708,3],[594,808,3],[740,708,2],[740,808,2],[877,808,1]]) {
      const light=c.createLinearGradient(x,y,x+65,y+82);
      light.addColorStop(0,"#87bbff08");
      light.addColorStop(.6,"#84baff35");
      light.addColorStop(1,"#a7daff1a");
      c.fillStyle=light;
      for(let col=0;col<cols;col++) {
        for(let row=0;row<3;row++) c.fillRect(x+col*25,y+row*29,21,23);
      }
    }
  });
  paint("portico",13,0,378,1254,724,c=>{
    const outer=`M0 506H51V495H70V485H79L84 448L79 434H98V430H115V416H140L138 382
      H1116L1114 416H1140V423L1159 426L1156 434H1175L1170 448L1175 485
      H1187V495H1206V506H1254V1102H0Z`;
    cut(c,image,new Path2D(outer+gaps));
  });
  // Depth agrees exactly with the column bases at the top riser.
  const slope=.13;
  paint("stair",13-(1093-627)*slope,0,1093,1254,161,c=>c.drawImage(image,0,0),slope);
}

// Oxford, front to back. The pinnacles, roofs and chimney stacks are part
// of the corresponding stonework so they cannot drift away from it.
const parapet=`M0 886L44 891L48 813L43 790L50 782L145 790L149 812L143 819L142 904
  L174 908L174 846L171 837L175 825L250 831L254 846L246 851L245 925L270 930
  L292 913L292 893L303 880L287 878L294 868L306 867L304 847L298 835H322L315 852
  L314 866L328 868L332 879L318 880L331 898L334 918L349 938L373 937L375 982L425 1075
  L434 1046L425 1046L433 1036L440 1036L439 1019L432 1011L443 1008L449 989L457 1010
  L465 1018L456 1021L463 1042L469 1056L463 1065L467 1094L496 1097L495 1113L510 1115
  L511 1063L506 1056L518 1048L515 1041L524 1030L520 1020L531 1014L526 1006L529 996
  L521 990L529 986L533 974L540 986L546 995L537 997L541 1017L549 1026L544 1032
  L553 1053L547 1062L550 1100L567 1102L568 1120L584 1121L585 1103L610 1106L612 1121
  L626 1122L625 1102L647 1096L649 1081L662 1068L655 1063L668 1054L663 1046L674 1033
  L670 1025L673 1017L666 1002L676 994L678 978L684 1002L692 1008L686 1022L695 1035
  L689 1040L703 1065L698 1070L707 1091L731 1086L731 1101L749 1098L749 1076L765 1070
  L767 1085L782 1080L783 1062L807 1055L807 1074L825 1068L824 1052L837 1029L831 1025
  L843 1006L839 998L849 984L844 976L849 955L843 950L848 940L854 918L865 937L863 949
  L868 968L874 974L869 988L879 1005L875 1010L888 1043L947 1022L964 991L958 985
  L971 972L967 962L978 950L972 937L978 931L984 908L992 927L998 933L992 945L1001 964
  L997 973L1011 995L1008 1017L1032 1010V1025L1048 1021L1049 1009L1074 997V981
  L1102 974L1103 994L1119 989L1120 968L1146 962L1147 982L1165 975L1165 955L1185 950
  L1188 965L1204 961L1205 948L1254 952V1254H0Z`;

const radcliffe=`M324 1254V712L319 672L323 662L340 660V630L350 627V620
  Q336 609 353 591L356 582L369 599L370 615L362 621L381 620L389 600L391 588
  L403 572L417 591L413 608L424 610Q432 582 435 550L424 550L421 539H438V518
  L452 516L451 506Q440 497 456 484L459 477L465 488L462 455L465 440L479 440
  Q508 375 572 351L572 343L569 339L586 334V325L594 322V286L588 280L594 275
  Q596 248 624 240L625 233Q615 224 628 211Q643 219 634 234V241Q661 249 662 275
  L669 280L663 287V322L671 326V334L687 338L684 351Q747 375 775 441L786 441
  L789 484L801 477Q819 492 807 508L810 519L820 520L819 539L831 543L819 551
  Q818 585 837 607L839 590Q856 594 850 617L870 620L872 611Q861 600 880 581
  Q899 596 886 611L888 622L898 620Q889 604 905 584Q922 599 911 615V625
  L924 627L920 663L939 665L933 682L925 687L924 715L917 725L916 902L929 915
  L926 926L933 939L925 950V1254Z`;

const halls=`M0 627L48 627L51 590L56 583L63 627L68 622L75 573L84 622L120 634
  L131 588L140 636L150 654L150 591L154 587L188 588L187 640L210 644L218 587
  L226 641L242 645L249 612L257 643L305 642L306 630L319 629L330 578L339 627
  L407 660L628 781L914 770L960 761L967 699L975 604L991 596V556L1008 551V564
  L1026 553L1042 552L1047 471L1056 549L1071 542L1095 550L1108 466L1120 546
  L1127 529L1149 528L1158 470L1167 518L1186 518L1194 434L1205 518L1217 517
  L1225 527L1234 526L1243 466L1251 529H1254V1254H0Z`;

export function oxford(paint,image,sheet,capture) {
  const base=surface(1254,1254);
  base.drawImage(image,0,0);
  let row=0;
  function lift(name,depth,outline,x,y,w,h,patches=[]) {
    const mask=new Path2D(outline);
    paint(name,depth,x,y,w,h,c=>cut(c,base.canvas,mask));
    // One delta per successive depth plane. Keep the vector cut at the
    // actual display scale so fractional DPR and the camera stay unchanged.
    if(sheet) {
      base.drawImage(sheet,0,row,1254,1254,0,0,1254,1254);
      row+=1254;
      return;
    }
    base.save();
    base.globalCompositeOperation="destination-out";
    base.lineJoin="round";
    base.lineWidth=10;
    base.fill(mask);
    base.stroke(mask);
    // Carry roof lines and courses of stone under the occluder with
    // neighbouring texture at the same height. Only fill missing pixels.
    base.globalCompositeOperation="destination-over";
    for(const [from,width,to,span,top,bottom] of patches) {
      base.drawImage(image,from,top,width,bottom-top,to,top,span,bottom-top);
    }
    if(name==="radcliffe") {
      // Interpolate the sky between both sides of the cupola, without
      // pulling in the darker roofs near the horizon.
      const sky=surface(2,477);
      sky.drawImage(image,446,0,6,477,0,0,1,477);
      sky.drawImage(image,821,0,6,477,1,0,1,477);
      base.drawImage(sky.canvas,438,0,384,477);
    }
    base.restore();
    extend(base);
    capture?.(base);
  }
  lift("parapet",22,parapet,0,778,1254,476,[
    [151,62,30,130,770,822],[148,21,31,144,822,899],[256,35,155,115,816,901],
    [258,30,281,65,827,919],[475,31,422,49,978,1091],[553,23,505,54,966,1093],
    [714,32,644,68,967,1091],[795,28,816,76,905,1043],[1009,23,947,74,900,1010],
  ]);
  paint("reflections",6,442,557,340,367,c=>{
    for(const [x,y,cols,rows] of [[506,570,2,4],[616,570,3,4],[741,570,2,4],
      [462,768,2,4],[594,768,3,4],[751,767,2,4],[594,873,3,2]]) {
      const glint=c.createLinearGradient(x,y,x+36,y+45);
      glint.addColorStop(0,"#ffef9b0a");
      glint.addColorStop(.5,"#ffce7088");
      glint.addColorStop(1,"#ffac3406");
      c.fillStyle=glint;
      for(let col=0;col<cols;col++) {
        for(let row=0;row<rows;row++) c.fillRect(x+col*12,y+row*14,8,11);
      }
    }
  });
  lift("radcliffe",6,radcliffe,314,206,632,1048,[
    [388,34,444,48,477,540],[836,30,744,78,487,544],
    [283,80,350,100,540,627],[951,56,794,128,544,625],
    [265,46,310,78,627,837],[941,42,869,75,625,771],
    [933,51,883,58,771,919],
  ]);
  // The last baked delta already removes the printed aircraft. Clearing
  // twice would leave holes wherever the replacement colour was identical.
  if(!sheet) base.clearRect(878,265,90,52);
  lift("halls",-6,halls,0,425,1254,829);
  paint("spires",-18,0,0,1254,1254,c=>c.drawImage(base.canvas,0,0));
  base.canvas.width=0;
}
