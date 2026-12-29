import * as T from 'three';
import {glow,LIQUID_FRONT} from './art.ts';
import type {LightField} from './light-field.ts';
import {glowcaps} from './deep-materials.ts';
import {panel} from './woodland-art.ts';
import {spritePart} from './pixel-sheet.ts';
import {fallingSheet} from './fall-art.ts';
import {falls,roots,spires,stairs,vents} from './deep-world.ts';
import {depth} from './world-depth.ts';
import {settlementArt} from './settlement-art.ts';

// Build each span at terrain resolution. Braces and rivets keep their
// thickness in the taller shafts, where stretching one sprite lost detail.
export function mineFrame(root:T.Group,width:number,height:number,shade:number){
  const {mesh,rect:r}=panel(root,0,0,-.87,width,height,22);
  const w=Math.round(width*22),h=Math.round(height*22);
  const dark='#1c1022',cut='#471e29',oak='#9c4729',edge='#d38143';
  const left=10,right=w-11;
  for(const dir of [-1,1]){
    for(let i=0;i<=right-left;i++){
      const v=6+(h-23)*i/(right-left);
      const u=dir>0 ? left+i : right-i;
      r(u,v,1,9,dark);r(u,v+2,1,5,dir>0 ? cut : '#78332a');
      r(u,v+6,1,1,dir>0 ? '#884029' : edge);
    }
  }
  function bolt(x:number,y:number){
    r(x-1,y-1,4,4,dark);r(x,y,2,2,'#b07554');r(x,y+1,1,1,'#ffcb78');
  }
  bolt(w/2-1,h/2-2);
  for(const x of [left,right]){
    r(x-7,1,14,h-3,dark);
    r(x-5,3,10,h-6,cut);r(x-5,4,7,h-8,oak);
    r(x-5,4,1,h-9,edge);r(x-3,7,1,h-12,'#b66235');
    for(let j=11;j<h-16;j+=14){
      r(x,j,1,7,cut);r(x-1,j+6,1,3,cut);r(x+3,j+4,1,5,oak);
    }
    for(const y of [6,h-16]){
      r(x-8,y,16,6,dark);r(x-7,y+1,14,4,'#54445b');
      r(x-7,y+4,12,1,'#ab8470');bolt(x-2,y+2);
    }
    r(x-9,0,18,6,dark);r(x-8,1,16,4,'#51425a');
    r(x-7,4,10,1,'#a78478');r(x-7,2,3,2,'#806577');
  }
  r(0,h-11,w,11,dark);r(1,h-9,w-2,8,cut);
  r(1,h-6,w-2,5,oak);r(2,h-2,w-5,1,edge);
  for(let u=3;u<w-12;u+=17){
    r(u,h-5,9,1,cut);r(u+6,h-4,6,1,'#b7602f');
  }
  for(const x of [left,right]){
    r(x-5,h-10,10,10,dark);r(x-4,h-9,8,8,'#5b4558');
    r(x-4,h-8,1,7,'#ad7d60');bolt(x,h-6);
  }
  mesh.material.color.setScalar(shade);
  return mesh;
}
const web=[
  'hM...h.....M......h..M..',
  'MWh..h....M.....MM..M...',
  '..hh.Mh...M...hM...M....',
  'M...hMh..hM.MM..M.M.....',
  '.MM..hhh.hMh..MM.M......',
  'h..MM.MWhhM..M..h.......',
  '.h...M.hWWhhhM.M........',
  '.h..MM.hMhh..hh.........',
  '.hhM..hMh.hMh..hM.......',
  'M.h..h.Mh..h....MhM.....',
  '..h.M.M.h...h..M...hM...',
  '..MM.M..M....MM......M..',
  '..Mhh...h...M.M.......MM',
  '.M..h...h..M...h........',
  'M....h..hMM.....h.......',
  '.....h.Mh........M......',
  '......h.h.........M.....',
  '........M..........M....'
];
const silkPod=[
  '....M.....','....M.....','....h.....','....M.....','...mMh....',
  '..mhWMM...','.mMhMmhM..','.mhMMMmMm.','mhhhmMMhm.','mWhhMMmmm.',
  'mhhMMhhMm.','mMMhhMMmi.','.mhMMmMm..','.mMhMMmm..','..iMmmi...',
  '...imi....'
];
// Worn spoke edges, iron tyres and a pinned hub. Paint in local pixels
// so the little winch and the two large wheels have matching grain.
export function millWheel(root:T.Group,x:number,y:number,size:number,shade:number,z=-.66){
  const {mesh,rect:r}=panel(root,x,y,z,size,size,22);
  mesh.material.color.setScalar(shade);
  mesh.position.y=y+size/2;
  const radius=Math.floor(size*11)-1,ink='#211020';
  function disk(cx:number,cy:number,rad:number,tone:string){
    for(let i=-rad;i<=rad;i++){
      const d=Math.round(Math.sqrt(rad*rad-i*i));
      r(radius+cx-d,radius+cy+i,2*d+1,1,tone);
    }
  }
  // Paint complete passes so later steps along a spoke don't cover its grain.
  for(const [half,tone] of [[3,ink],[2,'#76372b'],[1,'#c16b37']] as const){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
      for(let j=2;j<radius-3;j++){
        r(radius+j*dx-half,radius+j*dy-half,2*half+1,2*half+1,tone);
      }
    }
  }
  for(let v=-radius;v<=radius;v++)for(let u=-radius;u<=radius;u++){
    const depth=radius-Math.round(Math.hypot(u,v));
    if(depth<0 || depth>8)continue;
    const seam=Math.sin(6*Math.atan2(v,u));
    const bright=v>u;
    const tone=depth===0 || depth===8 ? ink : depth<3 ? (bright ? '#ab8d79' : '#514253') :
      Math.abs(seam)<.12 ? ink : depth===3 ? (bright ? '#ffb854' : '#b76531') :
      depth===7 ? '#50212b' : (bright ? '#ac5529' : '#793328');
    r(radius+u,radius+v,1,1,tone);
  }
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6,u=Math.round((radius-5)*Math.cos(a)),v=Math.round((radius-5)*Math.sin(a));
    disk(u,v,1,ink);disk(u,v+1,0,'#ffd991');
  }
  disk(0,0,9,ink);disk(0,0,7,'#705867');disk(-1,1,6,'#ad8990');
  disk(0,0,5,ink);disk(0,0,3,'#b95d29');disk(-1,1,1,'#ffcb71');
}
const arch=[
  '.......kmhhmk.......','.....kmMhaahMmk.....','...kmhiitlltihmk....',
  '..kMhiikkaakkiiMk...','.kMhiik..kk..kiihk..','.khiik........kiimk.',
  'kMikk..........kkimk','khiik..........kiimk','khimk..........kimik',
  'kMmmk..........kmimk','kllak..........kllak','kmaik..........kmaik',
  '.khik..........kihk.','.kMik..........kimk.','.kMik..........kimk.',
  '.kmik..........kikk.','.kmik..........kimk.','.kkik..........kimk.',
  '.kmik..........kikk.','kmMMik........kiMmmk','kmmimk........kmimmk',
  'kttttk........kttttk'
];
export const mushroom=[
  '.......aaaa.......',
  '.....aLLWWWLa.....',
  '....aLWLllllLa....',
  '...alLlllaalWLa...',
  '..alalLaaaaalaGa..',
  '.aGlGaaGaGaaaaGGa.',
  'qGGGaaaaGaaGGGGGq.',
  '.qllLLLWWLLLllGq..',
  '...qGGaLLaGGGq....',
  '......qlLq........',
  '......qaLq....aa..',
  '.....qaLq...alWLa.',
  '.....qalq..aGlalaG',
  '.....qalq...qLLGq.',
  '...jqaalqJ..qaG...',
  '.JjGaaGqGqJqGaqj..',
  'JqGqqqqJqqqqqqqJJ.'
];
const crystals=[
  '.................h..............',
  '................hWl.............',
  '...............hWla.............',
  '..............hWhlat............',
  '.............hWwlLat............',
  '............hWhllLatt...........',
  '.....h......WllllLaaT...........',
  '.....Wh....hhlallLaaT...........',
  '.....Wlh...hllaalLaaTt..........',
  '.....hllh..hlTaalLaaTt..........',
  '.....hllll.htTaalLaaTt.....h....',
  '......hlaLhhtTaalLaaT.....hW....',
  '......hlTaWhTTaalLaaTt...hhl....',
  '......hllaLhlTaalLaaTt..hWla....',
  '.......LaalLhTaalLaaTt.hhlala...',
  '.......hTaalhtaallaaTthaalla....',
  '.......hTTaalhaallaaThlaTlaT....',
  '..h.....haTaalhallaTtlTTlaTt....',
  '..Wl....hlaTaalhlaTthlaTlaT.....',
  '..hlh....LaTaalhTaThlalTaaT..hh.',
  '...lalh..tlaThlLhTthaalaaT..hla.',
  '...hTlalh.tThlalLtlaaalaT..hlaT.',
  '....laTaahlhTTalLTaaaTaaT.hlaTt.',
  '....tlTTaahLTTalLTaaThlLthlaTt..',
  '.....tTaTaalTTaaLaaThlaLtaaTt...',
  '......tTTalhTtaalaahtaataTtt....',
  '....h..tttahTatTaatlaaTttN...h..',
  '...ilaTttNtttTTTaaTaTTttN..haT..',
  '..NittNttTTtttttttttNtttttTttN..',
  '.NNNtttttNNttNNttNNNNNttNNNNN...'
];
const rootSprite=[
  'ttjjffjjttjjjkjt','kjfFFFkjjjFfjjt.','.kjjffFk.jfjkk..','...kjfjjkjfk....',
  '....kfkjjfk..jk.','...kfj.kfjj..k..','..kfkk.jffkj....','..jj...kjfjj....',
  '..k...kjfj.kj...','.k...kjfk...k...','.....jfk........','....kjk.........',
  '....kj..........','.....k..........'
];
export const cart=[
  '...........kk..........kk..........',
  '..........kMhmk......kmhhMk........',
  '......kk.kMhMmmkk...kMhmimmk.......',
  '.....kMhkMmmimkMMkkkMmmimmMmk......',
  '...kkhMMmhmiikMhmikmmikMhhMmiikk...',
  '..kMhhmimmmikkMmmmmiiimMmmmimmMmk..',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
  '.kMhhhhhhMMMMMMMMMMMMMMMMMMmmmmmmk.',
  '.kmmmmmmmmmmmmmmimmmmmmmmmmmmiiiik.',
  '.kkkbbbbbbbbbbbbbbbbbbbbbbbbbbbkkk.',
  '..kBckMmkcccccggggcccccccckMmkcBk..',
  '..kbbkhmkBBBBcccBBBBBBBBBBkhmkbbk..',
  '..kbbkmmkbbbbbBBBBBBbbbbbbkmmkbbk..',
  '...kkkmmkkkkkkkkkkkkkkkkkkkmmkkk...',
  '...kBkmikccccBBBBBcccccccckmmkBk...',
  '...kbkhmkBBBBBBBBBBBBBBBBBkhmkbk...',
  '...kbkmmkbBBBBbbbbbbbbbbbbkmmkbk...',
  '...kkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
  '....kmmmmmmmmmmiiiiiiiiiiiiiimk....',
  '....kkkhMMmkkkkkkkkkkkkmMMmkkkk....',
  '......kMmmimk........kmMmmimk......',
  '......kmkcgdk........kmkcgddk......',
  '......kmmmidk........kmmmiidk......',
  '.......kdddk..........kddddk.......',
  '........kkk............kkkk........'
];

export function underworldArt(root:T.Group,light:T.Texture){
  const frames=new Map<string,ReturnType<typeof mineFrame>>();
  function support(x:number,y:number,w:number,h:number,shade:number){
    const key=[w,h,shade].join('/');
    const source=frames.get(key);
    const mesh=source ? source.clone() : mineFrame(root,w,h,shade);
    if(source)root.add(mesh);
    else frames.set(key,mesh);
    mesh.position.set(x,y+h/2,-.87);
  }
  function place(rows:string[],x:number,y:number,width:number,height=width*rows.length/rows[0].length,shade=1){
    const mesh=spritePart([rows,width*22,height*22,width*11,height*22]);
    mesh.material.color.setScalar(shade);
    mesh.position.set(x,y,-.87);
    root.add(mesh);
    return mesh;
  }
  for(const [x,y,count] of [[190,11,1],[194,11,1],[198,11,1],[231,11,3],[238,11,3],
      [472,13,2],[482,13,2],[223,39,4],[135,39,3]]){
    const span=x===223 ? 2.5 : 3;
    for(let i=0;i<count;i++)support(x,y+i*span,3.8,span,.42);
  }
  // Silk leads down the west side. Tangled roots frame the low return.
  for(const [x,top,w,side] of [[149,58,2,1],[146,60,2,-1],[151,55,2.4,-1],
      [150,49,3,1],[156,49,4,1],[176,49,3.8,-1],[184,59,2,1]]){
    const sheet=place(web,x,top-w*.75,w,w*.75,.7);
    sheet.scale.x=side;
  }
  for(const [x,top,h] of [[152,58,1.3],[143,54,1.4],[152,49,3.3],[153.4,49,2.3],[171,49,3.8]])
    place(silkPod,x,top-h,h*.5,h,.67);
  place(rootSprite,173,57,2,2,.8);
  place(rootSprite,182.5,57.2,2,1.8,.85);
  place(rootSprite,178,57,5,1.2,.8);
  // Landmarks on the prospectors’ loop, behind the diggable faces.
  place(rootSprite,166,96.8,2,2,.75);
  place(rootSprite,176,95.3,1.8,1.8,.7);
  support(189,86,8,7,.45);
  millWheel(root,203,87,2.4,.65,-.87);
  support(242,88,4,3,.55);
  place(cart,240,79,2.3);
  support(195,80,5,2,.45);
  place(cart,134.5,79,2);
  support(146,86,6,4,.38);
  place(cart,192,15,2.4);
  place(cart,241,20,2,1.55);
  millWheel(root,471,15,4,.65);
  millWheel(root,222,40,3.8,.64);
  // Place relief between the opaque water and the moving foreground tint.
  function submerged(rows:string[],x:number,y:number,w:number,h:number){
    const mesh=place(rows,x,y,w,h);
    mesh.position.z=LIQUID_FRONT+.02;
    mesh.material.color.setHex(0x71b7bd);
    mesh.material.transparent=true;mesh.material.opacity=.54;
    mesh.material.depthWrite=false;
  }
  for(const x of [56,61,72,77])submerged(arch,x,30,4.6,5.5);
  for(const x of [424,430,440])submerged(arch,x,29,4.5,5.8);
  for(const x of [514,523,541,549])submerged(crystals,x,31,2.4,3);
  for(const [x,y,s] of [[556,95,2],[594,99,2.4],[587,84,5],[576,47,2],[591,41,3],[540,41,5]]){
    place(crystals,x,y,s);
  }
  for(const [x,y,size] of [[130,52,3],[143,55,3],[158,59,2],[428,40,3],[440,40,3],[467,29,3],[489,29,3]]){
    place(rootSprite,x,y-size,size,size,.7);
  }

  // The deep rooms use absolute heights. The older paintings share a
  // translated parent so their original offsets remain pixel aligned.
  const settle=settlementArt(root,light);
  for(const [x,y] of [[17,51],[31,41],[42,46],[55,38],[69,36],[78,55],[431,40],[449,44],[466,37]]){
    submerged(arch,x,y-depth,7,9);
  }
  for(const [x,y] of roots){
    place(rootSprite,x+.4,y-depth-3.9,5,4,.83);
    place(rootSprite,x+.5,y-depth+2,4,6,.6);
  }
  // Lead the eye from each landing to its overhead grapple beam. The
  // vines hang behind the walkable plane and break with either anchor.
  const vines=[[117,66,81],[119,66,81],[128,73,86],[131,73,86],
    [141,69,82],[143,69,82],[153,75,87],[155,75,87],[165,79,91],[167,79,91]].map(([x,y,top])=>{
    const h=top-y;
    const {mesh,rect}=panel(root,x+.5,y-depth,-.84,1,h,22);
    for(let i=0;i<22*h;i++){
      const u=9+Math.round(1.7*Math.sin(i*.08+x));
      rect(u-1,i,6,1,'#1b1220');
      rect(u,i,4,1,'#563427');
      rect(u+1,i,1,1,'#aa6333');
      if(i%7<2)rect(u,i,4,1,'#321e24');
      if((i+13*x)%53===0){
        const side=i%2 ? 1 : -1;
        for(let j=0;j<7;j++){
          const v=u+1+side*(j+2),w=4-Math.abs(j-3);
          rect(v,i-j,1,w+2,'#172425');
          rect(v,i-j+1,1,w,j<4?'#346041':'#578747');
          if(j<5)rect(v,i-j+2,1,1,'#94ae4e');
        }
      }
    }
    return {mesh,x,y,top};
  });
  const growths=[
    ...glowcaps.map(([x,y])=>{
      const size=[.62,.87,1.08][(x+y)%3];
      const mesh=place(mushroom,x+.5,y-depth-.06,size,size);
      if(x%2)mesh.scale.x=-1;
      mesh.add(glow(light,0x33ffb9,3.8*size,2.9*size,0,.65*size,.08,.56));
      return {mesh,x,y,height:.65*size,radius:2.6+size};
    }),
    ...spires.map(([left,y,w])=>{
      const x=left+w-2;
      const mesh=place(crystals,x+.5,y-depth-.05,2.15,2.4,.95);
      mesh.add(glow(light,0x8870ff,5,4,0,1,.08,.46));
      return {mesh,x,y,height:1,radius:4.4};
    })
  ];
  for(const [x,y] of [[194,88],[240,85],[362,95],[380,35],[361,45],[336,43],[342,89],[331,58]]){
    support(x,y-depth,5,4,.44);
  }
  millWheel(root,240,85-depth,3.8,.6);
  place(cart,215,85-depth,2);
  // A continuous fluted pier anchors the alternating stair flights.
  // Reuse a single ten-tile course down the entire stairwell.
  const {mesh:pier,rect:r}=panel(root,275,39-depth,-.95,6,10,12);
  r(4,0,64,120,'#221527');
  for(const [x,w,c] of [[7,6,'#452337'],[15,9,'#633341'],[26,8,'#49253c'],
    [36,14,'#351c31'],[53,5,'#301a2c'],[60,3,'#542c3c']] as const){
    r(x,0,w,120,c);
  }
  for(const y of [0,40,80]){
    r(4,y,64,2,'#170f23');r(7,y+2,27,1,'#804440');
  }
  // Recesses with a flame-lit edge on the left and a dark return.
  for(const u of [9,20,34,48,59]){
    const w=u===9 || u===59 ? 4 : 7;
    r(u-1,10,w+2,87,'#29132a');
    r(u+w,12,1,84,u<35?'#95503e':'#54263b');
    for(let i=0;i<4;i++){
      r(u-1+i,97+i,w+2-2*i,1,'#29132a');
      r(u-1+i,9-i,w+2-2*i,1,'#29132a');
    }
  }
  r(0,108,72,12,'#150d22');r(1,111,70,7,'#673440');
  r(1,117,70,2,'#a75b3e');r(8,117,22,2,'#ce854d');
  for(let i=0;i<4;i++){
    const w=9-2*i;
    r(36-w,112-2*i,w*2,2,'#e5974a');
    r(36-w+2,112-2*i,w*2-4,2,'#7f3334');
  }
  r(34,107,4,8,'#ffb941');r(33,109,6,4,'#ffdd77');r(35,110,2,4,'#fff2cd');
  for(let i=1;i<stairs.length;i++){
    const part=pier.clone();part.position.y+=i*10;root.add(part);
  }

  // Scroll a short repeated pixel strip. Waterfalls push down and
  // trapped air rises only within the matching physics volumes.
  const streams=[...falls.map(f=>({...f,width:2,down:true})),...vents.map(v=>({...v,down:false}))].map(v=>{
    const {x,width,top,bottom,down}=v,h=top-bottom+(down?1:0);
    const {mesh,rect}=panel(root,x+width/2,bottom-depth,down?-.52:LIQUID_FRONT+.03,width,6,12);
    mesh.scale.y=h/6;
    mesh.position.y=bottom-depth+h/2;
    const m=mesh.material,map=m.map!;
    map.wrapT=T.RepeatWrapping;map.repeat.y=h/6;
    m.transparent=true;m.opacity=down ? .82 : .74;m.depthWrite=false;
    if(down){
      rect(1,0,22,72,'#19648a');
      for(const u of [1,4,7,13,16,21]){
        rect(u,0,2,72,'#28bacc');
        for(let i=0;i<3;i++)rect(u,(u*7+i*19)%58,1,6+u%9,'#b3ffea');
      }
      const rim=panel(root,x+1,top+.55-depth,-.45,3,1,12).rect;
      rim(0,3,36,8,'#291a2b');rim(1,7,34,4,'#af643e');rim(1,10,34,1,'#ffc978');
      rim(5,2,26,6,'#123052');rim(7,0,22,5,'#38d0dc');rim(8,4,18,1,'#bafff8');
    }else{
      for(let i=0;i<18;i++){
        const u=(i*17+3*x)%(width*12-4),y=(i*31)%68;
        if(i%3)rect(u,y,1,2,'#71d8e6');
        else{
          rect(u+1,y,2,1,'#47c6df');rect(u+1,y+3,2,1,'#e2ffff');
          rect(u,y+1,1,2,'#a0f4ff');rect(u+3,y+1,1,2,'#56e0f2');
        }
      }
    }
    return {map,down,mesh,x,top,bottom,scroll:down ? fallingSheet(mesh) : undefined};
  });
  return {
    lights(field:LightField){
      for(const {mesh,x,y,height,radius} of growths){
        if(mesh.visible)field.cool(x+.5,y+height-.06,radius);
      }
    },
    animateWater(time:number,cityDrop:number){
      for(const {map,down,mesh,x,top,bottom,scroll} of streams){
        if(!down && (x===58 || x===38)){
          const h=Math.max(0,Math.min(top,65-27*cityDrop)-bottom);
          mesh.visible=h>0;
          mesh.scale.y=map.repeat.y=h/6;
          mesh.position.y=bottom-depth+h/2;
        }
        if(scroll)scroll(time,8);
        else map.offset.y=-(Math.floor(time*12)*3%72)/72;
      }
    },
    terrainChanged(solid:Uint8Array,width:number){
      settle(solid,width);
      for(const {mesh,x,y} of growths)mesh.visible=!!solid[x+(y-1)*width] && !solid[x+y*width];
      for(const {mesh,x,y,top} of vines)mesh.visible=!!(solid[x+(y-1)*width] && solid[x+top*width]);
    }
  };
}
