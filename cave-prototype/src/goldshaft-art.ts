import * as T from 'three';
import {bagPixels} from './mine-bags.ts';
import {traderX,flaskAt} from './mine-trade.ts';
import {traderArt,talkMark} from './mine-trader-art.ts';
import {merchandise} from './mora-art.ts';
import {cloudRadius,inCloud,rooted} from './mine-exposure.ts';
import {panel} from './woodland-art.ts';
import {chainRun} from './cave-trial-art.ts';
import {railY,grade,lip,wrecked,type Minecart} from './mine-carts.ts';
import {snapActor} from './render-scale.ts';
import {watchingSeam,tendril} from './mine-corruption-art.ts';
import {echoArt} from './mine-echo-art.ts';
import {cart,millWheel,mineFrame,mushroom} from './underworld-art.ts';
import {quicksandArt} from './desert-art.ts';
import {spritePart,spriteMap,recolor} from './pixel-sheet.ts';
import {enhancements,chest} from './depths-art.ts';
import {pickupPixels} from './pickup-pixels.ts';
import {heartPixels,mapPixels,safetyPixels} from './exploration-art.ts';
import {torchIcon} from './torch-art.ts';
import {anvilX,cottageX,boardX,rareVeins,counter,mineWidth,mineHeight,liftX,minStopGap,repairKitPrice} from './goldshaft.ts';
import type {Game} from './game.ts';
import type {Goldshaft} from './goldshaft.ts';

// Branching fissure at native pitch. Reveal more of the split as pressure rises.
const fissure=[
  '....................k.',
  '...................kk.',
  '..................kgk.',
  '................kkgk..',
  '...............kgkk...',
  '...........kkkkgk.....',
  '..........kgggkk......',
  '..........kykk........',
  '.....k.....kyk........',
  '.....kk....kygk.......',
  '......kk..kgykk.......',
  '.......kgkgyk.........',
  '.......kkgwyk.........',
  '.........kywk.........',
  '.........kgwykk.......',
  '..........kgwygkk.....',
  '.........kgywkkkkgkk..',
  '.......kkgwkk....kggk.',
  '......kywwk........kk.',
  '.....kgykk............',
  '.....kyk..............',
  '.....kgk..............',
  '....kgk...............',
  '..kkgk................',
  '.kgkk.................',
  'kkk...................'
];
const vein=[
  '..............','.........bbb..','..bb....bywgb.','.bgyb...bggcb.',
  '.bccb....bcb..','..b..bbbb.....','....bywwgb....','...byyygcb....',
  '...bgggccb.bb.','....bccbb.bycb','..bb.bb....bb.','.bygb.........',
  '.bcb..........','..............'
];
// The same 14-pixel footprint reads as nuggets, crystal points, a pale
// concentric opal and an angular ruby even outside the miner's lamp.
const baseDeposits=[vein,[
  '..............','.......kk.....','......kWQk....','..k...khQUk...',
  '.kQk..kQQUk.k.','.kWUk.kQUukkQk','..kQUkkQUukQUk','..kQUUkUukQUk.',
  '...kQUkUukUuk.','..kkUUuUuUuk..','.kQUkUuuukk...','..kk.kkkk.uk..',
  '..........k...','..............'
],[
  '..............','..tt.....tt...','.tLlt...tWt...','..tt.ttttt....',
  '....tWhLLlt...','...tWLLlaalt..','..tWLlaTTalt..','..tLlatLlalt..',
  '..tLLaaaalTt..','...tlLLllTt...','..t.ttTTtt....','.tlt..tt..tt..',
  '..t......tlt..','..........t...'
],[
  '..............','...kk.........','..kYOk..kkkk..','...kk..kperrk.',
  '.......krrRk..','...kkkk.kkk...','..kWpYYkk.....','.kYOeeerrk..k.',
  '.kOerrrRRkkYek','..kerrRRk..kk.','...krRRk......','....kRk..krk..',
  '.....k....k...','..............'
],[
  '......kk......','.....khhk.....','....khWLlk....','...khWWWllk...',
  '..kWWLLLllak..','.khLLLlllaaTk.','kWLLWllllaaTTk','klLlWWWhlaaTTk',
  '.klllhllaaTTk.','..klllaaaTTk..','...kalaaTTk...','....kaTTTk....',
  '.....kTTk.....','......kk......'
],[
  '....kkkkkk....','..kkhWWWWhkk..','.khWhWWWhhhhk.',
  '.kWWhWWWhhhMk.','khWhhhhhhhhMMk','kWWhhhhhhMMMMk','kWhhhhhhMMMXXk',
  'khhhhhMMMMXXXk','khhhMMMMXXXXZk','kMhMMMXXXXZZZk','.kMMXXXXZZZik.',
  '.kXXXXZZZZiik.','..kkZZZiiikk..','....kkkkkk....'
],[
  '......kk......','..kk.kYYk.kk..','..kYkgwwgkYk..','...kywWWwyk...',
  '..kgwWwwwwgk..','.kYywyyyyyyYk.','kYYwyygggggYYk','kggyygggOOOggk',
  '.kgYggOOOeegk.','..kggOOeeerk..','...kgOeeerk...','..krkrerrkrk..',
  '..kk.krrk.kk..','......kk......'
]];
// Ordinary matrix, then cut stones in the same order as rareVeins.
const deposits=[
  ...baseDeposits.slice(0,4),
  recolor(baseDeposits[2],{t:'q',T:'G',a:'A',l:'l',L:'L'}),
  recolor(baseDeposits[1],{u:'N',U:'Z',Q:'X',h:'l'}),
  recolor(baseDeposits[3],{R:'b',r:'c',e:'g',Y:'y',p:'w'}),
  ...baseDeposits.slice(4),
  recolor(baseDeposits[4],{t:'q',T:'G',a:'A',l:'L',L:'W'}),
  recolor(baseDeposits[6],{R:'N',r:'Z',e:'X',Y:'M',g:'a',O:'i',y:'l',w:'h'}),
  recolor(baseDeposits[4],{T:'U',t:'u',a:'Q',l:'n',L:'w',h:'W'}),
  [
    '..............','.....kkk......','....kwyFk..kk.','...kwwyfk.kFk.',
    '..kkyyFjkkyfk.','..kFFfJkkyFjk.','.kjffJkwyfjJk.','.kJjjkyFFjJk..',
    '..kJkFFfjkFk..','...kjffjJkjk..','..kkjjJJJkk...','..kFkkkkk.....',
    '..kk..........','..............'
  ]
];
// Colour and upper facet in each 14-pixel mineral cutout.
const facets:[string,number,number][]=[
  ['#ffb32c',3,4],['#de87ff',6,2],['#89f6ff',6,3],['#ff6a30',8,3],
  ['#32ffac',6,3],['#599eff',6,2],['#ffe068',8,3],
  ['#a1faff',5,3],['#c4caff',6,3],['#ff9229',6,4],
  ['#67ffc1',5,3],['#82bdff',6,4],['#fff2b0',5,3],['#cfff23',5,3]
];
export const radSuit=[
  '....kkkkkk....','...kywwyygk...','..kykkkkkkgk..','..kylhllTak..',
  '..kgkTTTtkck..','..kkgkkkkgkk..','.kyykgyygkygk.','kywygkmmkgyygk',
  'kygygkMMkggygk','kgkkygkkggkkck','kk.kyggggck.kk','...kmmhmmmk...',
  '...kyygkygk...','...kgggkgck...','...kkkkkkkk...'
];
export const sporeMask=[
  '...kkkkkkkk...','..kMhMMMMMmk..','.kmkkkmmkkkmk.','kMkWllkkWllkMk',
  'kmkllTkkllTkmk','kmmkkkmmkkkmmk','.kkkmhMMhmkkk.','kQUMkmkkmkMUQk',
  'kUumkMmmMkmuUk','.kkk.kMMk.kkk.','......kk......'
];
const glint=[
  '....W....','....W....','....W....','...hWh...','WWWWWWWWW',
  '...hWh...','....W....','....W....','....W....'
];
export const coreArmour=[
  '..kkk....kkk..','.kLLLkkkkLLLk.','kLlhMmhhMmhlLk','klhMmhWWhmMhlk',
  'kmmkLhLLhLkmmk','.kkkMhllhMkkk.','...kmMLLMmk...','...kmMhhMmk...',
  '...kmmMMmmk...','...kgcyycgk...','....kkkkkk....'
];
// Steel anvil on a banded stump, with a brass-handled smith's hammer.
export const forge=[
  '....................kkk.......',
  '...................kywgk......',
  '..................kygBk.......',
  '..........kk.....kygBk........',
  '.........khhk...kygBk.........',
  '........khhMMkkkygBk..........',
  '.......khhMMmmkygBk...........',
  '........kMMmmmdgBk............',
  '.........kmmddmmk.............',
  '..........kdkmMMhk............',
  '...........kkMMhhhk...........',
  '............khhhhk............',
  '.............kkkk.............',
  '..kkkkkkkkkkkkkkkkkkkkkkkkkk..',
  '..kWWhhhhhhhWWWWWhhhhhhhhhhk..',
  '...khMMMMMMmmMMMMMMMMMMMMMmk..',
  '....kkmMmmmdmMMmmmmmmmmmmmdk..',
  '......kkmmmdmmmmdddddddddkk...',
  '........kkkddmmdvddddkkkk.....',
  '............kmdvvvddk.........',
  '...........kMmdvvvdddk........',
  '.........kkMMmmdvddddmkk......',
  '........khMMMMmmmmmmmmdk......',
  '.......kkkddddddddddddkk......',
  '......kgccccccBBBBBBBBbbk.....',
  '......kBcbBBcBBbBBbBbbbbk.....',
  '......kmhmmmmmmhmmmmmmhmk.....',
  '......kbcbBBcBBbBBbBbbbbk.....',
  '.....kBccbbbBbbbbbBbbbbbbk....',
  '.....kkkkkkkkkkkkkkkkkkkkk....'
];
const counterArt=[
  '..kk......................kk..','..kgkkkkkkkkkkkkkkkkkkkkkkgk..',
  '.kgyyyyyyyyyyyyyyyyyyyyyyyygk.','.kBBcBBBBBBBBBBBBBBBBBBBBcBBk.',
  'kcccrrrppprrrppprrrppprrrcccck','kBBbRRRsssRRRsssRRRsssRRRbBBk',
  '.kvkbbbvvvbbbvvvbbbvvvbbbkkvk.','..kBk....................kBk..',
  '..kck....................kck..','..kBk....................kBk..',
  '..kBk....................kBk..','..kBk....................kBk..',
  '..kBk....................kBk..','..kBk....................kBk..',
  '..kBk....................kBk..','..kBk....................kBk..',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.','kggggggggggggggggggggggggggggk',
  'kcBBBBBBBBBBBBBBBBBBBBBBBBBBck','kbbbbbbbbbbbbbbbbbbbbbbbbbbbbk',
  '.kkBckBBcBbBBcBbBBcBbBBcBkBkk.','.kygckBbcBbBBcBbBBcBbBBcBkygk.',
  '.kcbckBbcBbBBcBbBBcBbBBcBkcbk.','.kbbbkBbbbbbBbbbbbBbbbbbbkbbk.',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.'
];

// Riveted iron cage with a brass crown and a pilot light. The same cutout
// frames the rider in the shaft and marks the actual landing in the mine.
function cage(lit:boolean){
  const rail=[
    'kMmmmmddk','khMMMMmmk','kMmdmmddk','kMmddmddk',
    'kmMmmmmmk','kdhhMMmdk','kdMmmmdvk','kdddddddk',
    'kMmmmmdvk','kMmddmdvk','kMmddmdvk','kmmddmdvk'
  ];
  const crown=[
    '...........kkk........kkk...........',
    '..........kmMmk......kmMmk..........',
    '........kkkmMdmkkkkkkmMdmkkk........',
    '.......kBBBBBBccccccccBBBBBBk.......',
    '......kcgygggggyyyyyygggggygck......',
    '.....kccBBBBBBbBBBBBBbBBBBBBcck.....',
    '....kBBbbkkkkkkkkkkkkkkkkkkbbBBk....'
  ];
  const light=[
    'kkkkkkkkkkkkkk','kcyyyyyyyyyyck','kcBbbbbbbbbBck',
    'kbvk......kvbk','kbvk......kvbk','kbvk......kvbk',
    'kbvk......kvbk','kbvk......kvbk','kbvk......kvbk',
    'kbbkkkkkkkkbbk','kkcggggggggckk','..kkkkkkkkkk..'
  ];
  const wheel=[
    '....kkkkkk....','..kkhMMMmmkk..','.khMmdddddmk..',
    '.kMddkkkkdmMk.','kMddkcyygkdmkk','khdkgyggcckdmk',
    'kMdkcgMMgbkdmk','kmvkbcmmbbkvdk','kmdkbbccBbkdMk',
    'kkmdkbBBbkdmkk','.kMmdkkkkdmMk.','.kkMmddddmmkk.',
    '..kkmMMMMmkk..','....kkkkkk....'
  ];
  const rows:string[]=[];
  if(lit){
    rows.push(...wheel.map(row=>'.'.repeat(16)+row+'..'+[...row].reverse().join('')+'.'.repeat(16)));
    rows.push(...crown.map(row=>row.padStart(49,'.').padEnd(62,'.')));
  }
  rows.push('k'.repeat(62),'k'+'h'.repeat(60)+'k');
  for(let i=0;i<54;i++){
    const side=rail[i%12];
    let middle=i<6?'m'.repeat(44):i<9?'d'.repeat(44):'vddv'.repeat(11);
    if(!lit){
      // Only the guide posts and striped lintel exist before installation.
      const stripes='gggggkkkkkk'.repeat(5);
      middle=i===0?'M'.repeat(44):i<=6?stripes.slice(i,i+44):i===7?'k'.repeat(44):'.'.repeat(44);
    }else if(i>10 && i<51){
      const gap=Math.min(19,Math.abs(i-31));
      const brace='kmi';
      middle=middle.slice(0,19-gap)+brace+middle.slice(22-gap,22+gap)+brace+middle.slice(25+gap);
    }
    if(lit && i<light.length){
      const lamp=light[i].replace('......','lWLLLl');
      middle=middle.slice(0,15)+lamp+middle.slice(29);
    }
    rows.push(side+middle+[...side].reverse().join(''));
  }
  rows.push('k'.repeat(62),'k'+'g'.repeat(60)+'k','k'+'ggBBbb'.repeat(10)+'k','k'+'b'.repeat(60)+'k','k'.repeat(62));
  return rows;
}
export const cabin=cage(true);
const unpowered=cage(false);
const standard=[
  'kgggggggggggggggk','kBBcccccccccccBBk','..kbbbbbbbbbbbk..',
  '..kgRRRRRRRRRgk..','..kcRRbbbbbRRck..','..kcRbwwwwwbRck..',
  '..kcbwwwwwwwbck..','..kcbwkkwkkwbck..','..kcbwkkwkkwbck..',
  '..kcRbhhkhhbRck..','..kcRbhhhhhbRck..','..kcRRbhbhbRRck..',
  '..kcRRRbbbRRRck..','..kcRRRRRRRRRck..','..kcgRRRRRRRgck..',
  '..kbcgRRRRRgcbk..','...kbcgRRRgcbk...','....kbcgRgcbk....',
  '.....kbcgcbk.....','......kbcbk......','.......kbk.......'
];
// Gold trim and a turquoise check replace the red skull at a cleared gate.
const wonStandard=[
  ...standard.slice(0,3),
  '..kgGGGGGGGGGgk..','..kcGqqqqqqqGck..','..kcGqqqqqqwGck..',
  '..kcGqqqqqwwGck..','..kcGwqqqwwqGck..','..kcGwwqwwqqGck..',
  '..kcGqwwwqqqGck..','..kcGqqwqqqqGck..','..kcGqqqqqqqGck..',
  '..kcGGGGGGGGGck..','..kcGGGGGGGGGck..','..kcgGGGGGGGgck..',
  '...kbcgGGGggcbk..','....kbcgGgcbk....','.....kbcgcbk.....','......kbcbk......','.......kbk.......',
  '.......kgk.......','.......kck.......','.......kck.......','.......kck.......',
  '.......kck.......','.......kck.......','......kgggk......','.....kMMMMMk.....',
  '....khhmmmdmk....','...kMMmmmmdddk...','..kkkkkkkkkkkkk..'
];

function guardianChest(frame:number){
  const group=new T.Group();
  const {rect:r}=panel(group,0,0,-.16,3,3,22);
  const ink='#140e21',edge='#71311f',amber='#d07322',gold='#ffb92c',sun='#fff194';
  // The brass rim stays put. The lid tilts back to expose the velvet
  // lining and a deep, empty tray. Each pose lands on the native pixel grid.
  const rise=[0,3,7,11,14,13][frame];
  const base=20+rise;
  if(frame){
    for(let i=0;i<rise+3;i++){
      const inset=1+Math.floor(i/4);
      r(inset,20+i,66-2*inset,1,ink);
      r(inset+2,20+i,62-2*inset,1,i<3?gold:amber);
      r(inset+6,20+i,54-2*inset,1,i<rise-3?'#10091c':'#3e1836');
    }
  }
  for(let i=0;i<22;i++){
    const inset=i<13?2:i<17?4:i<20?7:11;
    r(inset,base+i,66-2*inset,1,ink);
    if(i>19)continue;
    r(inset+2,base+i,62-2*inset,1,i>=18?sun:i>=15?gold:amber);
    r(inset+5,base+i,56-2*inset,1,frame?'#371333':i>15?'#d44833':i>10?'#ae2434':'#641933');
  }
  if(frame){
    r(8,base+1,50,12,'#632043');r(11,base+3,44,12,'#8e2d4d');
    r(14,base+5,38,10,'#541632');r(18,base+15,30,2,'#ad3d50');
    for(const x of [10,49]){
      r(x-1,base-2,8,6,ink);r(x,base,6,3,amber);r(x+1,base+2,4,1,sun);
    }
    // Raised hasp with an empty slot, clear of the front plate.
    r(27,base+18,12,11,ink);r(29,base+19,8,9,gold);r(30,base+27,6,1,sun);
    r(31,base+22,4,4,ink);
  }else{
    for(const y of [26,32]){r(8,y,50,1,'#48122a');r(8,y+1,50,1,'#e94e33');}
    for(const x of [10,49]){
      r(x-1,22,9,16,edge);r(x,22,6,16,gold);r(x+1,24,2,14,sun);
      r(x+2,28,3,3,edge);r(x+2,30,2,1,sun);
    }
  }
  // Heavy brass corners, feet and alternating planks.
  r(0,2,66,21,ink);r(2,4,62,17,amber);r(3,5,60,15,gold);
  r(6,7,54,10,edge);
  for(let x=7;x<60;x+=9){
    r(x,8,7,8,'#982338');r(x,14,7,2,'#ce3c33');r(x,9,1,5,'#c13437');
  }
  for(const x of [3,53]){
    r(x,0,10,19,ink);r(x+1,2,8,16,amber);r(x+1,5,6,13,gold);
    r(x+1,6,2,12,sun);r(x+3,10,4,4,edge);r(x+3,12,3,2,sun);
  }
  r(2,18,62,3,gold);r(3,20,60,1,sun);r(14,6,38,1,sun);
  if(frame){
    r(28,14,10,7,ink);r(29,15,8,5,amber);r(31,17,4,3,sun);
    r(32,16,3,2,edge);
    return group;
  }
  const y=20;
  for(let j=-10;j<=10;j++){
    const span=11-Math.abs(j);
    r(33-span,y+j,2*span,1,ink);
    if(span>2)r(35-span,y+j,2*span-4,1,j>1?sun:amber);
    if(span>4)r(37-span,y+j,2*span-8,1,j>0?'#075858':'#042034');
    if(span>5)r(38-span,y+j,2*span-10,1,j>0?'#84fff2':'#19a1af');
  }
  r(30,21,3,3,'#ffffff');
  return group;
}

// Draw each masonry course at the same pixel pitch as the miner. The
// aqueduct and court share construction but have different stone and inlay.
function arcade(root:T.Group,x:number,y:number,width:number,height:number,sun=false){
  const {rect}=panel(root,x,y,-.8,width,height,22);
  const mid=width*11,top=height*22-mid;
  const [ink,shade,stone,rim,edge,metal,glint]=sun ?
    ['#221322','#472234','#73403e','#a56448','#d49359','#d5731c','#ffda74'] :
    ['#0d1325','#1a263e','#31425a','#506481','#7895a2','#187f82','#6aeecf'];
  for(const side of [-1,1]){
    const left=side<0 ? 1 : 2*mid-17;
    for(let i=0;i<top;i+=16){
      rect(left,i,16,16,ink);rect(left+1,i+1,14,14,shade);
      rect(left+3,i+2,10,13,stone);rect(left+4,i+14,9,1,rim);
      rect(left+5,i+2,1,11,shade);rect(left+9,i+4,2,9,rim);
    }
    for(const z of [0,top-12]){
      rect(left-2,z,20,12,ink);rect(left-1,z+1,18,10,shade);
      rect(left-1,z+8,18,3,rim);rect(left,z+10,16,1,edge);
      rect(left,z+4,16,2,metal);rect(left+3,z+5,6,1,glint);
    }
  }
  for(let u=-mid;u<mid;u++)for(let v=0;v<mid;v++){
    const r=mid-Math.round(Math.hypot(u,v));
    if(r<0 || r>17)continue;
    const seam=Math.abs(Math.cos(Math.atan2(v,u)*15));
    const key=Math.abs(u)<9-r*.2;
    const tone=r===0 || r===17 || seam<.14 && !key ? ink :
      r===2 || r===14 ? edge : r<4 || r>13 ? shade :
      key ? metal : seam<.36 ? shade : v>u ? rim : stone;
    rect(mid+u,top+v,1,1,tone);
  }
  for(let i=-6;i<=6;i++){
    const w=6-Math.abs(i);
    rect(mid-w,22*height-10+i,2*w+1,1,ink);
    if(w>1)rect(mid-w+1,22*height-10+i,2*w-1,1,i>0 ? glint : metal);
  }
}

// The last alcove beyond each drop is six tiles wide. Its floor and
// backstop are solid, so the landmark remains after taking the supplies.
function alcove(kind:number){
  const group=new T.Group();
  if(kind===1 || kind===5)arcade(group,0,0,6,kind===5?6:5,kind===5);
  else if(kind===0 || kind===3){
    mineFrame(group,6,5,.64).position.set(0,2.5,-.87);
    if(kind===3)millWheel(group,0,2.4,3.8,.72);
  }else{
    const {rect:r}=panel(group,0,0,-.6,6,5,22);
    for(const [x,h,w] of [[21,63,14],[110,42,12],[114,20,7],[37,29,9],[9,17,6]]){
      if(kind===2){
        for(let i=0;i<h;i++){
          const u=x+Math.round(3*Math.sin(i*.1));
          r(u-4,i,8,1,'#130f27');r(u-3,i,6,1,'#39506a');r(u-2,i,2,1,'#699397');
        }
        const mid=x+Math.round(3*Math.sin(h*.1));
        for(let i=-w;i<=w;i++){
          const y=Math.round(Math.sqrt(w*w-i*i)*.8);
          r(mid+i,h-3,1,y+5,'#14152b');r(mid+i,h-2,1,y+2,'#126072');
          r(mid+i,h+y-3,1,3,'#40dcb9');r(mid+i,h+y,1,1,'#a5ffe9');
          if(i%4===0)r(mid+i,h-2,1,3,'#61b7b0');
        }
      }else{
        for(let i=0;i<h;i++){
          const u=x+Math.round(i*(x<60?-.15:.17)),v=Math.min(Math.floor(w*.6),h-i);
          r(u-v-1,i,2*v+3,1,'#1c1738');r(u-v,i,v,1,'#9555c8');r(u,i,v+1,1,'#493073');
          if(v>=2)r(u-v+1,i,1,1,'#dfa8ff');
          if(i>h-w*.6)r(u,i,v,1,'#bc82f0');
        }
      }
    }
  }
  return group;
}

// A continuous pair of guide rails bolted to the rock face. The timber
// lining sits behind terrain, so the lift never disguises a diggable tile.
function liftLine(root:T.Group){
  const lining=panel(root,0,0,-.55,3,2,22);
  const rail=panel(root,0,0,.82,3,2,22);
  const back=lining.rect,r=rail.rect;
  back(4,0,58,44,'#191224');
  for(let y=0;y<44;y+=11){
    back(5,y+1,56,10,'#2d1f2c');
    back(5,y+9,56,2,'#483039');
  }
  back(1,14,64,9,'#120e1c');back(1,16,64,6,'#603732');back(1,20,64,2,'#996043');
  for(const x of [3,56]){
    r(x,0,7,44,'#170f1f');r(x+1,0,5,44,'#625262');
    r(x+1,0,1,44,'#b19180');r(x+3,0,2,44,'#352f44');
    r(x-2,14,11,9,'#1c1120');r(x-1,15,9,7,'#724634');r(x-1,20,9,2,'#d58c45');
    r(x+2,16,3,3,'#f3bb62');r(x+2,18,2,1,'#fff2bb');
  }
  // Haul cables line up with the two crown pulleys at every landing.
  for(const x of [23,39]){
    r(x,0,4,44,'#211624');r(x+1,0,2,44,'#935733');
    for(let i=0;i<44;i+=4){
      r(x+1,i+1,2,2,'#c2874f');
      r(x+1,i+2,1,1,'#ffd486');
    }
  }
  // Repeat only the portion crossing the streamed window, even kilometres down.
  const parts=[lining,rail];
  for(const part of parts)part.mesh.material.map!.wrapT=T.RepeatWrapping;
  return (surface:number,end:number)=>{
    const top=Math.min(mineHeight,surface),bottom=Math.max(0,surface-end);
    for(const {mesh} of parts){
      mesh.visible=top>bottom;
      if(!mesh.visible)continue;
      mesh.position.x=liftX;
      mesh.position.y=(top+bottom)/2+mesh.position.z/7;
      mesh.scale.y=mesh.material.map!.repeat.y=(top-bottom)/2;
    }
  };
}

// The jammed shoe covers the five solid columns above the drill passage.
function orePress(root:T.Group,working=false){
  const x=working?0:13,z=working?-.65:.84;
  const frame=panel(root,x,0,z,5,6,22);
  let r=frame.rect;
  const ink='#170f1d',shadow='#302035',iron='#574150',rim='#997266',gold='#e89b41';
  function plate(x:number,y:number,w:number,h:number){
    r(x,y,w,h,ink);r(x+1,y+2,w-2,h-3,shadow);r(x+2,y+4,w-4,h-6,iron);
    r(x+2,y+h-3,w-4,2,rim);
    for(const u of [x+4,x+w-9]){
      r(u,y+4,5,5,ink);r(u+1,y+5,3,3,'#9b5631');r(u+1,y+7,2,1,gold);
    }
  }
  for(const x of [6,88]){
    r(x,16,16,116,ink);r(x+2,16,12,116,iron);r(x+4,16,3,116,rim);
    for(let y=34;y<122;y+=26)plate(x-4,y,24,12);
  }
  if(working){
    const ram=panel(root,x,0,z-.01,5,6,22);
    ram.mesh.name='ram';
    ram.mesh.userData.rest=ram.mesh.position.y;
    r=ram.rect;
  }
  const length=working?65:90;
  r(34,24,42,length,ink);r(36,24,38,length,shadow);r(40,24,26,length,rim);
  r(45,24,6,length,'#e1ae80');r(53,24,2,length,'#ffe2a2');
  if(working)plate(12,21,86,13);
  r=frame.rect;
  r(26,68,58,64,ink);r(28,68,54,64,'#6d3329');r(33,68,36,64,'#a24e28');
  r(39,68,8,64,gold);r(48,68,2,64,'#ffcb71');
  for(const y of [65,85,110])plate(23,y,64,14);
  if(!working)plate(12,21,86,13);
  plate(0,0,110,23);
  r(12,6,86,11,ink);
  for(let i=0;i<10;i++)for(let x=14;x<90;x+=15)r(x+i,6+i,6,1,i<3?'#ac5725':gold);
}

// The ore heap occupied the top six rows. Keep the original cart body
// and wheels at native resolution, with the rim in front of the rider.
const emptyCart=cart.slice(6);
export const railSection=[
  '....kkkk..........kkkk....',
  '...kwhMkkkkkkkkkkkwhMk....',
  '..kkhMkggpcggggcckhMkkk...',
  '..kbhMmbbbbbbbbbbhMmbbk...',
  '..kkhMkddddddddddhMmkkk...',
  '...khmk..........khMmk....',
  '..kkhMkkkkkkkkkkkkhMmkkk..',
  '.kcWhMmgccgggggcccWhMmbk..',
  '.kbhMmkBBBBbbBBBBbkhMmbk..',
  '.kkhMmkkkkkkkkkkkkkhMmkk..',
  '..khMmkk..........khMmk...',
  '..kWmmk...........kkhMmk..',
  '.kkhMmkkkkkkkkkkkkkkhMmkk.',
  'kckhMmkgccccggccccckhMmbbk',
  'kbWhmkBBBBBBBBBBBBBkWhmmbk',
  'kkhMmkddddddddddddddkhMmkk',
  '.kMmmkkkkkkkkkkkkkkkkMmmk.',
  '.kkkkk..............kkkkk.'
];
// Shift entire pixel columns for the pitch of the wheelbase. Keep the
// rim solid and both wheels on the rail without resampling the sprite.
const pitchedCarts=new Map<number,T.Texture>();
function cartPose(pitch:number,loaded=false){
  const key=pitch+(loaded?32:0);
  let map=pitchedCarts.get(key);
  if(!map){
    const source=loaded?cart:emptyCart,offset=12-(source.length-emptyCart.length);
    const rows=Array.from({length:emptyCart.length+24},(_,i)=>
      Array.from({length:35},(_,x)=>source[i-offset+Math.round((x-17)*pitch/17)]?.[x] ?? '.').join(''));
    map=spriteMap(rows);
    pitchedCarts.set(key,map);
  }
  return map;
}
function trackArt(root:T.Group){
  const tub=new T.Mesh(new T.PlaneGeometry(35/22,(emptyCart.length+24)/22),
    new T.MeshBasicMaterial({map:cartPose(0),alphaTest:.5}));
  tub.geometry.translate(.5/22,emptyCart.length/44,0);
  root.add(tub);
  // Size the canvas to the run. Only the long cavern rides need tall strips.
  const {mesh,rect}=panel(root,0,0,.32,1,1,22);
  const map=mesh.material.map!;
  const context=(map.image as HTMLCanvasElement).getContext('2d')!;
  let track:Minecart|undefined;
  let lostSupports=0,span=0;
  function draw(c:Minecart){
    track=c;
    lostSupports=c.unsupported.size;
    const width=c.right-c.left+2,rows=c.gaps.length?8:3;
    span=width;
    const end=width*22;
    context.canvas.width=end;
    context.canvas.height=rows*22;
    mesh.scale.set(width,rows,1);
    mesh.position.x=(c.left+c.right)/2;
    mesh.position.y=c.floor+rows/2-1+mesh.position.z/7;
    const world=(i:number)=>c.left-1+i/22;
    const height=(i:number)=>22+Math.round(22*(railY(c,world(i))-c.floor));
    const missing=(i:number)=>c.broken.has(Math.floor(world(i))) ||
      c.gaps.some(g=>Math.abs(world(i)-g)<lip-.54);
    for(let i=0;i<end;i+=22){
      if(missing(i-5)||missing(i+5))continue;
      const h=height(i),base=h-7;
      rect(i-5,base,10,6,'#211421');
      rect(i-4,base+1,8,4,'#713923');
      rect(i-4,base+3,8,1,'#ce8346');
      rect(i-2,base+3,2,1,'#f1ba6d');
      const toe=22+22*c.ground[i/22];
      const column=Math.floor(world(i));
      if(toe<base && !c.unsupported.has(column) && !c.bridges.has(column)){
        rect(i-2,toe-2,4,base-toe+2,'#231727');
        rect(i-1,toe,2,base-toe,'#895135');
      }
    }
    for(let i=0;i<end;i++){
      if(missing(i))continue;
      const h=height(i);
      if(c.bridges.has(Math.floor(world(i)))){
        // Riveted steel spans the excavated hole without replacing any rock.
        rect(i,h-10,1,7,'#19152a');
        rect(i,h-9,1,5,'#48506a');
        rect(i,h-9,1,1,'#96b1c2');
        const k=(i+11)%22;
        if(k===0 || k===21)rect(i,h-9,1,6,'#26233a');
        if(k===2 || k===19)rect(i,h-7,1,2,'#ffb44c');
      }
      rect(i,h-3,1,3,'#211927');
      rect(i,h-2,1,1,'#635666');
      rect(i,h-1,1,1,c.gaps.some(g=>Math.abs(world(i)-g)<4.4)?'#ffbb46':'#d7c1ae');
    }
    for(const i of [1,end-7]){
      if(missing(i))continue;
      const h=height(i),base=21;
      rect(i,base,6,h+10-base,'#170e1b');rect(i+1,base+1,4,h+8-base,'#8e4528');
      rect(i+1,h+6,4,2,'#ffbd50');rect(i+2,h+1,2,2,'#e6965c');
    }
    map.needsUpdate=true;
  }
  return (c:Minecart|undefined,riding:boolean,alpha:number,loaded:boolean)=>{
    mesh.visible=!!c;
    tub.visible=!!c && !wrecked(c);
    if(!c)return;
    if(c!==track || c.unsupported.size!==lostSupports || span!==c.right-c.left+2)draw(c);
    if(!tub.visible)return;
    const x=c.previous+(c.x-c.previous)*alpha,z=riding?1.62:.56;
    tub.material.map=cartPose(Math.max(-12,Math.min(12,Math.round(grade(c,x)*17))),loaded);
    tub.position.set(x,railY(c,x)+z/7,z);
    snapActor(tub);
  };
}

// Oak posts, slate cap and three pinned sheets. Draw at the world's native pixel pitch.
function noticeBoard(base:T.Group){
  const {rect:r}=panel(base,boardX,0,-.32,64/22,64/22,22);
  const ink='#1c1020',oak='#884128',light='#dd8641',shade='#522635';
  for(const x of [8,48]){
    r(x,0,8,56,ink);r(x+1,0,5,55,oak);r(x+1,0,1,55,light);
    r(x+4,8,1,9,shade);
    r(x-1,2,10,5,ink);r(x,3,8,3,'#55465c');r(x,5,5,1,'#ac8c7c');
  }
  r(4,17,56,39,ink);
  for(let i=0;i<5;i++){
    const y=20+7*i;
    r(6,y,52,6,i%2?oak:'#713531');r(6,y+5,52,1,'#b06035');
    r(8+i*7,y+2,9,1,shade);
  }
  r(2,16,60,5,ink);r(3,18,58,2,oak);r(3,20,58,1,light);
  for(const [x,y,w,h,tint] of [[10,28,15,17,'#edbb75'],[40,25,14,18,'#e6a05d'],[23,23,19,25,'#ffe7a4']] as const){
    r(x-1,y-2,w+2,h+3,shade);r(x,y,w,h,tint);
    r(x,y+h-1,w,1,'#fffada');r(x+w-4,y,4,2,'#ac5b37');r(x+w-2,y+2,2,2,light);
    for(let i=0;i<3;i++)r(x+3,y+h-6-i*3,w-6-(i%2)*3,1,oak);
    r(x+(w>>1)-1,y+h-2,3,3,ink);r(x+(w>>1)-1,y+h-1,2,2,'#ffb239');
  }
  r(30,26,6,6,'#872232');r(31,27,4,5,'#dc3c27');r(31,30,2,1,'#ff8b38');
  r(1,51,62,5,ink);r(2,53,60,2,oak);r(2,54,60,1,light);
  for(let i=0;i<3;i++){
    const x=i*3,y=55+i*3;
    r(x,y,64-2*x,4,ink);r(x+2,y+1,60-2*x,2,'#38304a');r(x+2,y+2,60-2*x,1,'#766384');
    for(let j=x+7;j<61-x;j+=10)r(j,y+1,1,2,ink);
  }
}

export function goldshaftArt({valley,cottage,basalt}:{valley:T.Texture;cottage:T.Texture;basalt:T.Texture},glow:T.Texture){
  const root=new T.Group(),base=new T.Group();
  const sky=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:valley,transparent:true,depthWrite:false}));
  // A cool rock backdrop replaces the distant lava in cold galleries.
  const lining=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:basalt,transparent:true,depthWrite:false}));
  // The basalt tile has a translucent outer pixel. Fade the entire wall
  // by depth, so the sky behind it never leaks through the repeat seams.
  lining.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\ndiffuseColor.a=opacity;');
  };
  const tint=[0x86583f,0x995bdd,0x55bef5,0xff653b,0x2baf9c,0xa75536,0xd99042].map(c=>new T.Color(c));
  const opacity=[.73,.80,.97,0,.98,.69,.92];
  root.add(lining);
  const ground={value:0};
  sky.material.onBeforeCompile=shader=>{
    shader.uniforms.groundY=ground;
    shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\naltitude=(modelMatrix*vec4(position,1.)).y;');
    shader.fragmentShader='varying float altitude;uniform float groundY;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
      'diffuseColor.a*=smoothstep(-2.,.25,altitude-groundY);\n#include <opaque_fragment>');
  };
  const lodge=new T.Mesh(new T.PlaneGeometry(6,5.25),new T.MeshBasicMaterial({map:cottage,alphaTest:.5}));
  lodge.position.set(cottageX,2.55,-.6);
  base.add(lodge);
  noticeBoard(base);
  const anvil=spritePart([forge,54,54,27,54]);
  anvil.position.set(anvilX,0,-.3);
  base.add(anvil);
  const line=liftLine(root);
  const landings=Array.from({length:Math.ceil(mineHeight/minStopGap)+1},()=>[unpowered,cabin].map(rows=>{
    const part=spritePart([rows,62,rows.length,31,rows.length]);
    root.add(part);
    return part;
  }));
  const spurs=landings.map(()=>{
    const {mesh,rect:r}=panel(root,0,0,-.35,1,1,22);
    r(0,7,22,8,'#180f1d');r(0,8,22,6,'#744632');r(0,13,22,1,'#cc8247');
    r(7,5,8,12,'#201726');r(8,6,6,10,'#615668');r(9,12,3,3,'#eabb74');
    mesh.material.map!.wrapS=T.RepeatWrapping;
    return mesh;
  });
  const items=counter.map(s=>{
    const stand=spritePart([counterArt,60,50,30,50]);
    stand.position.set(s.x,0,-.35);
    base.add(stand);
    const upgraded=enhancements[s.kind==='jet'?'twin':s.kind==='drill'?'cooler':s.kind==='shovel'?'spade':'hammer'];
    const stock=s.kind==='cart' ? [emptyCart] : s.kind==='rails' ? [railSection] :
      s.kind==='radSuit' ? [radSuit] : s.kind==='filter' ? [sporeMask] :
      s.kind==='protection' ? [...safetyPixels,coreArmour] :
      s.kind==='torch' ? [torchIcon] : s.kind==='spin' || s.kind==='grapple' ? [pickupPixels[s.kind]] :
      s.kind==='heart' ? [heartPixels] : s.kind==='map' ? [mapPixels] : [pickupPixels[s.kind],upgraded];
    const icons=stock.map(rows=>{
      const scale=s.kind==='rails' || s.kind==='cart' ? 1 : 1.35;
      const width=rows[0].length*scale,height=rows.length*scale;
      const item=spritePart([rows,width,height,width/2,height]);
      item.position.set(s.x,.88,-.15);
      base.add(item);
      return item;
    });
    return {stand,icons};
  });
  const shape=new T.PlaneGeometry(14/22,14/22);
  const treasure=new T.InstancedMesh(new T.PlaneGeometry(30/22,20/22),
    new T.MeshBasicMaterial({map:spriteMap(chest),alphaTest:.5}),80);
  const banners=new T.InstancedMesh(new T.PlaneGeometry(34/22,42/22),
    new T.MeshBasicMaterial({map:spriteMap(standard),alphaTest:.5}),8);
  treasure.frustumCulled=banners.frustumCulled=false;
  root.add(treasure,banners);
  const trophyArt=Array.from({length:6},(_,i)=>guardianChest(i));
  const awards=Array.from({length:5},()=>{
    const height=wonStandard.length*2;
    const flag=spritePart([wonStandard,34,height,17,height]);
    const poses=trophyArt.map(group=>group.clone());
    root.add(flag,...poses);
    return {flag,poses,previous:undefined as Goldshaft['trophies'][number]|undefined,wasClosed:false,openedAt:-Infinity};
  });
  const ores=deposits.map(rows=>{
    const mesh=new T.InstancedMesh(shape,new T.MeshBasicMaterial({map:spriteMap(rows),alphaTest:.5}),1024);
    mesh.frustumCulled=false;
    return mesh;
  });
  root.add(sky,base,...ores);
  const icons=ores.map((ore,i)=>({sprite:ore.material.map!.image as HTMLCanvasElement,glow:facets[i][0]}));
  const colours=facets.map(([hex])=>new T.Color(hex));
  // One glow batch and one sparkle batch, independent of the number of
  // rock faces in the streamed world. The ore itself remains pixel sharp.
  const quad=new T.PlaneGeometry(1,1);
  function lightBatch(map:T.Texture){
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const mesh=new T.InstancedMesh(quad,material,768);
    mesh.frustumCulled=false;
    root.add(mesh);
    return mesh;
  }
  const halos=lightBatch(glow),stars=lightBatch(spriteMap(glint));
  const light=new T.Color(),spriteMatrix=new T.Matrix4();
  const pouch=spritePart([bagPixels,16,16,8,16]);
  const pouches:typeof pouch[]=[];
  const fragments:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
  const embedded:{x:number;y:number;gem:number;phase:number;flip:number}[]=[];
  function shine(x:number,y:number,gem:number,phase:number,flip:number,time:number,age?:number){
    if(halos.count>=halos.instanceMatrix.count)return;
    const free=age!==undefined,rare=gem>=deposits.length-rareVeins.length;
    const pulse=.5+.5*Math.sin(time*3+phase);
    const flash=free ? Math.max(0,1-age*4) : 0;
    const radius=(free ? 1.65 : rare ? 1.35 : .95)+pulse*.14+flash*.65;
    const strength=(free ? .68 : rare ? .36 : .16)+.09*pulse+flash*.8;
    const z=free ? 1.43 : .91;
    halos.setColorAt(halos.count,light.copy(colours[gem]).multiplyScalar(strength));
    halos.setMatrixAt(halos.count++,spriteMatrix.makeScale(radius,radius,1).setPosition(x,y,z));
    const sweep=(time*(free ? 1.15 : .37)+phase)%1;
    const flare=Math.max(flash,1-Math.abs(sweep-.115)/.115);
    if(flare<=0)return;
    const [,u,v]=facets[gem];
    const side=(3+2*Math.round(flare*(free || rare ? 5 : 3)))/22;
    stars.setColorAt(stars.count,light.setScalar(.45+flare*1.6));
    stars.setMatrixAt(stars.count++,spriteMatrix.makeScale(side,side,1)
      .setPosition(x+flip*(u-6.5)/22,y+flip*(6.5-v)/22,z+.01));
  }
  function sparkle(game:Game,cx:number,cy:number,hw:number,hh:number,time:number){
    const mine=game.goldshaft!;
    stars.count=halos.count=0;
    if(Math.abs(cy-mine.surface)<hh+4){
      if(mine.lodge.ready){
        shine(boardX-.85,mine.surface+2.35,0,.2,1,time,1);
        shine(boardX+.74,mine.surface+1.93,0,.73,-1,time,1);
      }
      for(const x of mine.newStock){
        if(Math.abs(cx-x)>hw+2)continue;
        shine(x-.7,mine.surface+1.52,0,.33,1,time,1);
        shine(x+.68,mine.surface+1.85,0,.83,-1,time,1);
      }
    }
    awards.forEach((award,i)=>{
      const {flag,poses}=award,t=mine.trophies[i];
      // Only animate the chest that was just looted. A reloaded or streamed
      // chest is already in its final pose, even if it reuses this slot.
      if(t!==award.previous)award.openedAt=-Infinity;
      else if(award.wasClosed && !t?.gold)award.openedAt=time;
      award.previous=t;
      award.wasClosed=!!t?.gold;
      const elapsed=time-award.openedAt;
      const frame=!t ? -1 : t.gold ? 0 : Math.min(5,1+Math.floor(elapsed*12));
      poses.forEach((pose,j)=>pose.visible=j===frame);
      flag.visible=!!t;
      if(!t)return;
      flag.position.set(t.flagX,t.y,-.12);
      poses[frame].position.set(t.x,t.y,0);
      if(elapsed<.55){
        for(let j=-2;j<=2;j++){
          const f=elapsed/.55;
          shine(t.x+j*(.34+.42*f),t.y+1.24+(2.6-Math.abs(j)*.52)*f,0,j*.22,1,time,elapsed);
        }
      }
      if(t.gold){
        shine(t.x,t.y+.93,0,0,1,time,1);
        shine(t.x-.96,t.y+1.64,0,.4,1,time);
        shine(t.x+.93,t.y+1.64,0,.7,-1,time);
      }
    });
    let shown=0;
    for(const bag of mine.bags){
      const y=mine.surface-bag.depth;
      if(Math.abs(cx-bag.x)>hw+1 || Math.abs(cy-y)>hh+1)continue;
      if(!pouches[shown]){
        const mesh=pouch.clone();
        pouches.push(mesh);
        root.add(mesh);
      }
      const mesh=pouches[shown++];
      mesh.visible=true;
      mesh.position.set(bag.x,y,1.42);
      shine(bag.x,y+.52,0,bag.depth*.37,1,time,1);
    }
    for(let i=shown;i<pouches.length;i++)pouches[i].visible=false;
    let count=0;
    for(const drop of mine.looseOre){
      if(Math.abs(cx-drop.x)>hw+1 || Math.abs(cy-drop.y)>hh+1)continue;
      if(!fragments[count]){
        const fragment=new T.Mesh(shape,ores[drop.gem].material);
        fragments.push(fragment);
        root.add(fragment);
      }
      const part=fragments[count++];
      part.visible=true;
      part.material=ores[drop.gem].material;
      const x=Math.round(drop.x*22)/22,y=Math.round(drop.y*22)/22;
      part.position.set(x,y,1.42);
      shine(x,y,drop.gem,drop.depth*.37,1,time,drop.age);
    }
    for(let i=count;i<fragments.length;i++)fragments[i].visible=false;
    for(const p of embedded){
      if(Math.abs(cx-p.x)>hw+1 || Math.abs(cy-p.y)>hh+1)continue;
      shine(p.x,p.y,p.gem,p.phase,p.flip,time);
    }
    for(const batch of [halos,stars])if(batch.count){
      batch.instanceMatrix.needsUpdate=true;
      batch.instanceColor!.needsUpdate=true;
    }
  }
  // Reuse the Expedition mine timbers, ore cart and drowned aqueduct.
  // Clone only the transform for repeated rooms in the current window.
  const scenery=new Map<number,T.Group[]>();
  const tracks:ReturnType<typeof trackArt>[]=[];
  function localSprite(rows:readonly string[]){
    const w=rows[0].length,h=rows.length;
    const mesh=spritePart([rows,w,h,Math.floor(w/2),h]);
    root.add(mesh);
    return mesh;
  }
  const hosts={mine:localSprite(traderArt.mine),forge:localSprite(traderArt.forge),temple:localSprite(traderArt.temple)};
  const flask=localSprite(merchandise.frog),speech=localSprite(talkMark);
  const crack=localSprite(fissure);
  const lids=watchingSeam.map(rows=>spritePart([rows,22,22,11,11]));
  const veinTip=spritePart([tendril,22,22,11,11]);
  const echoes=echoArt(root,glow);
  const eyes:typeof veinTip[]=[],veins:typeof veinTip[]=[];
  function tile(pool:typeof eyes,n:number,source:typeof veinTip,x:number,y:number,brightness:number){
    if(!pool[n]){
      const mesh=source.clone();
      mesh.material=source.material.clone();
      root.add(mesh);
      pool.push(mesh);
    }
    const mesh=pool[n];
    mesh.visible=true;
    mesh.position.set(x,y+.95/7,.95);
    mesh.material.map=source.material.map;
    mesh.material.color.setScalar(brightness);
    return mesh;
  }
  const cracks=[fissure,recolor(fissure,{g:'T',y:'l',w:'W'}),recolor(fissure,{g:'r',y:'O',w:'y'})]
    .map(rows=>[14,7,0].map(n=>spriteMap(rows.map((s,i)=>i<n?'.'.repeat(s.length):s))));
  // Give the tallest caps their own full-resolution gills and stalk.
  const clump=new T.Group(),tall=new T.Group();
  const toxic=spritePart([recolor(mushroom,{a:'U',L:'Q',l:'n',q:'v',G:'u',A:'U'}),22,22,11,22]);
  const spores=lightBatch(spriteMap(['.Q.','QWQ','.Q.']));
  const haze=lightBatch(glow);
  const bubbles=lightBatch(spriteMap(['..aaa..','.ah..a.','ah....a','a.....a','a.....a','.a...a.','..aaa..']));
  const chains:ReturnType<typeof chainRun>[]=[];
  clump.add(spritePart([mushroom,22,22,11,22]));
  const {rect:cap}=panel(tall,0,0,0,3.8,3.8,22);
  for(let y=0;y<58;y++){
    const u=42+Math.round(Math.sin(y*.092)*4),r=5+Math.round(6*Math.exp(-y*.16));
    cap(u-r,y,r*2,1,'#0e162a');cap(u-r+1,y,r*2-2,1,'#154350');
    cap(u-r+2,y,3,1,'#287977');cap(u+1,y,2,1,'#2ea190');
    if(y>42)cap(u-r+1,y,r*2-2,1,'#153343');
  }
  for(let x=-37;x<=37;x++){
    const u=x+42,a=Math.sqrt(1-(x/38)**2),y=51+Math.round(a*a*26);
    const base=51-Math.round(8*a);
    cap(u,base,1,y-base+2,'#0e1929');
    cap(u,base+2,1,51-base,x%5===0?'#9bffcf':'#27ad99');
    cap(u,52,1,y-50,'#0e1929');
    cap(u,53,1,y-52,'#105261');
    cap(u,54,1,Math.max(1,y-55),'#167e79');
    cap(u,y,1,2,x<14?'#67f6c2':'#23b49e');
    if(x%7===0)cap(u,50,1,3,'#e1ffe9');
  }
  for(const [x,y,r] of [[22,64,3],[32,71,4],[53,63,2],[43,67,2],[63,61,3],[14,58,1],[27,58,2]]){
    cap(x-r,y-1,r*2,3,'#5ffabd');cap(x-r+1,y,r*2-1,2,'#d7ffe4');
  }
  const fungi:T.Group[]=[];
  const sink=new T.Group();
  root.add(sink);
  const sand=quicksandArt(sink,-4.5,4.5,0);
  let sandTick=-1;
  function buildRoom(zone:number){
    const group=new T.Group();
    function relic(rows:string[],x:number,y:number,width:number,shade:number){
      const h=width*rows.length/rows[0].length;
      const mesh=spritePart([rows,width*22,h*22,width*11,h*22]);
      mesh.material.color.setScalar(shade);
      mesh.position.set(x,y,-.8);
      group.add(mesh);
    }
    if(zone===0){
      mineFrame(group,9,7,.68).position.set(0,3.5,-.87);
      chainRun(group,false,-.7)(-1.6,-1.3,6.1);
      chainRun(group,false,-.7)(1.6,1.3,3.5);
      millWheel(group,0,3,3.6,.88);
    }else if(zone===1){
      mineFrame(group,5,5,.65).position.set(0,2.5,-.87);
    }else if(zone===2){
      mineFrame(group,7,4,.58).position.set(0,2,-.87);
      relic(unpowered,0,0,62/22,.68);
    }else if(zone===3){
      arcade(group,0,0,7,9,true);
      orePress(group,true);
    }else if(zone===8){
      arcade(group,0,0,5,5,true);
      relic(forge,0,0,54/22,1);
    }else if(zone===9){
      arcade(group,0,0,9,13);
    }else if(zone===7){
      for(const x of [4,11,18,25,32])arcade(group,x,0,7,12);
    }else if(zone===4){
      for(const x of [6.5,12.5,18.5])arcade(group,x,-4,7,8);
    }else if(zone===5){
      mineFrame(group,5,4,.65).position.set(4.5,2,-.87);
      millWheel(group,5,.45,3,.8);
      mineFrame(group,5,7,.5).position.set(18,.5,-.87);
      millWheel(group,18,.3,2.4,.61);
      orePress(group);
    }else{
      arcade(group,6,0,5,5,true);
      arcade(group,12.5,-3,9,10,true);
      arcade(group,18,4,4,4,true);
    }
    return group;
  }
  const matrix=new T.Matrix4();
  const presses:{ram:T.Object3D;rest:number;hearth:number}[]=[];
  let last:Game|undefined,lastFloor=-1,revision=-1,ox=0,oy=0,cacheCount=-1;
  function update(game:Game,cx:number,cy:number,hw:number,hh:number,time:number,alpha=1){
    const mine=game.goldshaft;
    root.visible=!!mine;
    if(!mine)return;
    const carts=mine.carts;
    const rift=mine.tremors.rift;
    crack.visible=!!rift;
    if(rift){
      const progress=mine.tremors.progress;
      // Draw in front of the rock face and embedded deposits (z=.88).
      crack.position.set(rift.x+.5,mine.surface-rift.depth+.98/7,.98);
      crack.scale.x=rift.dir;
      crack.material.map=cracks[rift.kind==='ore'?0:rift.kind==='water'?1:2][Math.min(2,Math.floor(progress*3))];
      crack.material.color.setScalar(1.6+progress+.3*Math.sin(time*9));
      snapActor(crack);
    }
    while(tracks.length<carts.tracks.length)tracks.push(trackArt(root));
    const job=mine.trade.active;
    for(let i=0;i<tracks.length;i++)tracks[i](carts.tracks[i],carts.tracks[i]===carts.riding,alpha,
      job?.progress===1 && job.track===carts.tracks[i]?.id && job.kind==='mine');
    speech.visible=flask.visible=hosts.mine.visible=hosts.forge.visible=hosts.temple.visible=false;
    const visitor=game.player.translation();
    for(const r of mine.ruins){
      if(job?.kind==='temple' && job.id===r.id && !job.progress){
        const bottle=flaskAt(r);
        flask.visible=true;
        flask.position.set(bottle.x,bottle.y-.4+Math.round(Math.sin(time*3)*2)/22,1);
        snapActor(flask);
      }
      if(Math.abs(r.landing-cy)>hh+3 || Math.abs(r.x(0)-cx)>hw+5)continue;
      const x=traderX(r,game.cave);
      if(x===undefined)continue;
      const host=hosts[r.kind];
      host.visible=true;
      host.scale.x=visitor.x<x?-1:1;
      host.position.set(x,r.landing+.3/7,.3);
      snapActor(host);
      if(Math.abs(visitor.x-x)<5 && Math.abs(visitor.y-r.landing)<3){
        speech.visible=true;
        speech.position.set(x,r.landing+2.03+Math.round(Math.sin(time*3)*2)/22,1.52);
        snapActor(speech);
      }
    }
    const floor=mine.surface;
    let count=0;
    spores.count=haze.count=0;
    const corruption=mine.corruption;
    echoes(mine.echoes,cx,cy,hw,hh,time);
    for(const note of mine.echoes.notes){
      const age=mine.echoes.song-note.delay;
      if(age<0 || !mine.ore[Math.floor(note.x)+Math.floor(note.y)*mineWidth])continue;
      const pulse=Math.max(0,1-(age%3)/1.3);
      haze.setColorAt(haze.count,light.setRGB(.1,.93,.76).multiplyScalar(pulse));
      haze.setMatrixAt(haze.count++,spriteMatrix.makeScale(2.4,2.4,1).setPosition(note.x,note.y,.94));
    }
    let eyeCount=0,veinCount=0;
    for(const [cell,eye] of corruption.eyes){
      const {x,y,tier}=eye;
      if(Math.abs(x-cx)>hw+2 || Math.abs(y-cy)>hh+2)continue;
      const active=eye===corruption.active;
      const opening=active?corruption.opening:0;
      const pulse=.5+.5*Math.sin(time*(corruption.calling?6:3));
      const glow=opening*(.8+.55*pulse);
      const lid=opening===1?2:opening>.23?1:0;
      tile(eyes,eyeCount++,lids[lid],x,y,1.15+glow);
      for(const delta of [-1,1,-mineWidth,mineWidth]){
        if(!game.cave.solid[cell+delta] || mine.ore[cell+delta] || mine.echoes.sites.has(cell+delta) || game.cave.isReinforced(cell+delta))continue;
        const dx=Math.abs(delta)===1?delta:0,dy=dx?0:delta/mineWidth;
        const tip=tile(veins,veinCount++,veinTip,x+dx,y+dy,.65+glow);
        tip.rotation.z=dy*Math.PI/2;
        tip.scale.x=dx || 1;
      }
      if(!opening)continue;
      haze.setColorAt(haze.count,light.setRGB(.63,.05,.79).multiplyScalar(glow));
      haze.setMatrixAt(haze.count++,spriteMatrix.makeScale(3+tier,2+tier,1).setPosition(x,y,1.04));
      // Free motes drift against gravity, accelerating into the open seam.
      for(let k=0;k<8*tier;k++){
        const age=(time*.41+k*.618)%1;
        const span=(1-age)*(1+tier);
        const px=x+Math.sin(k*7.7+age)*span,py=y+Math.cos(k*7.7+age)*span-.4*span;
        if(game.cave.solid[Math.floor(px)+Math.floor(py)*mineWidth])continue;
        spores.setColorAt(spores.count,light.setRGB(1,.55,1.55).multiplyScalar(opening*age));
        spores.setMatrixAt(spores.count++,spriteMatrix.makeScale(2/22,2/22,1)
          .setPosition(Math.round(px*22)/22,Math.round(py*22)/22,1.15));
      }
    }
    for(let i=eyeCount;i<eyes.length;i++)eyes[i].visible=false;
    for(let i=veinCount;i<veins.length;i++)veins[i].visible=false;
    for(const g of mine.growths){
      if(Math.abs(g.x-cx)>hw+3 || Math.abs(g.y-cy)>hh+5)continue;
      if(!rooted(game.cave,g))continue;
      const i=Math.floor(g.x)+g.y*mineWidth;
      if(!fungi[count]){
        const group=new T.Group();
        group.add(clump.clone(),tall.clone(),toxic.clone());
        fungi[count]=group;
        root.add(fungi[count]);
      }
      const mesh=fungi[count++];
      mesh.visible=true;
      mesh.children[0].visible=!g.toxic && g.size<3;
      mesh.children[2].visible=g.toxic;
      if(g.toxic){
        haze.setColorAt(haze.count,light.setRGB(.28,.025,.36));
        haze.setMatrixAt(haze.count++,spriteMatrix.makeScale(7,6,1).setPosition(g.x,g.y+1.35,.76));
        for(let k=0;k<52 && spores.count<spores.instanceMatrix.count;k++){
          const age=(time*.24+k*.618+g.x*.13)%1;
          const angle=k*2.4+g.x+age*.6;
          const x=g.x+Math.cos(angle)*age*cloudRadius;
          const y=g.y+1.1+Math.sin(angle)*age*cloudRadius;
          if(!inCloud(game.cave,g,x,y))continue;
          const size=(k%3 ? 2 : 3)/22;
          spores.setColorAt(spores.count,light.setRGB(1,.38,1).multiplyScalar(Math.min(1,5*(1-age))));
          spores.setMatrixAt(spores.count++,spriteMatrix.makeScale(size,size,1)
            .setPosition(Math.round(x*22)/22,Math.round(y*22)/22,1.22));
        }
      }else if(g.size>1){
        // Sparse cool motes hover over safe caps. Keep the violet cloud distinct.
        for(let k=0;k<4 && spores.count<spores.instanceMatrix.count;k++){
          const age=(time*.32+k*.25+g.x*.41)%1;
          const x=g.x+.65*Math.sin(g.x+k*4+age*2.7),y=g.y+g.size*.7+age*1.25;
          if(game.cave.solid[Math.floor(x)+Math.floor(y)*mineWidth])continue;
          spores.setColorAt(spores.count,light.setRGB(.3,1.5,1.1).multiplyScalar(Math.sin(Math.PI*age)));
          spores.setMatrixAt(spores.count++,spriteMatrix.makeScale(2/22,2/22,1)
            .setPosition(Math.round(x*22)/22,Math.round(y*22)/22,.86));
        }
      }
      mesh.children[1].visible=g.size>=3;
      const scale=g.size>=3 ? 1 : g.size;
      mesh.scale.set(scale*(i%2?-1:1),scale,1);
      mesh.position.set(g.x,g.y-.1,-.72);
    }
    for(let i=count;i<fungi.length;i++)fungi[i].visible=false;
    const player=game.player.translation();
    let activeChains=0;
    bubbles.count=0;
    for(const r of mine.ruins){
      if(!mine.restored(r) || r.flow.bottom>cy+hh || r.flow.top<cy-hh)continue;
      if(r.kind==='mine'){
        const {x,bottom,top}=r.hoist;
        const travel=game.climbing && Math.abs(player.x-x)<1 ? player.y-bottom : 0;
        const chain=chains[activeChains] ??= chainRun(root,false,-.35);
        activeChains++;
        chain(x,bottom,top-bottom+2.25,travel);
      }
      if(r.kind==='temple'){
        const {x,y}=r.station;
        const height=mine.springHeight(game.cave,r);
        if(!height)continue;
        for(let i=0;i<32;i++){
          const age=(time*.46+i*.618)%1,py=y+.1+age*5;
          if(py>=y+height || !game.cave.isWaterAt(x,py))continue;
          const px=x+.8*Math.sin(i*3.4+age*2)+.18*Math.cos(age*9+i);
          const size=(i%3===0?6:4)/22;
          bubbles.setColorAt(bubbles.count,light.setRGB(.55,1.8,1.9));
          bubbles.setMatrixAt(bubbles.count++,spriteMatrix.makeScale(size,size,1)
            .setPosition(Math.round(px*22)/22,Math.round(py*22)/22,1.35));
        }
        haze.setColorAt(haze.count,light.setRGB(.04,.72,.56));
        haze.setMatrixAt(haze.count++,spriteMatrix.makeScale(3.2,3.8,1).setPosition(x,y+.65,1.22));
      }
    }
    for(let i=activeChains;i<chains.length;i++)chains[i](0,0,0);
    for(const batch of [spores,haze,bubbles])if(batch.count){
      batch.instanceMatrix.needsUpdate=true;
      batch.instanceColor!.needsUpdate=true;
    }
    const pit=mine.branches.find(b=>b.pit && Math.abs(cy-b.floor)<hh+5)?.pit;
    sink.visible=!!pit && cx>pit.left-hw && cx<pit.right+hw;
    if(pit && sink.visible){
      sink.position.set((pit.left+pit.right)/2,pit.y,0);
      if(sandTick!==Math.floor(time*18)){sandTick=Math.floor(time*18);sand.paint(time);}
    }
    const stops=mine.stopsBetween(floor-mineHeight,floor+4);
    line(floor,mine.lineDepth);
    landings.forEach(([off,on],i)=>{
      const d=i===0 ? 0 : stops.next().value;
      const spur=spurs[i];
      spur.visible=false;
      if(d===undefined){off.visible=on.visible=false;return;}
      const live=d===0 ? mine.stations.size>1 : mine.stations.has(d);
      const visible=Math.abs(floor-d-cy)<hh+4;
      off.visible=visible && !live;
      on.visible=visible && live;
      if(visible){
        const x=mine.landingX(d);
        (live ? on : off).position.set(x,floor-d+.86/7,.86);
        if(live && x!==liftX){
          spur.visible=true;
          spur.position.set((x+liftX)/2,floor-d+2.35,-.35);
          spur.scale.x=spur.material.map!.repeat.x=Math.abs(x-liftX);
        }
      }
    });
    const d=floor-cy;
    const from=mine.gem(d-5),to=mine.gem(d+5);
    let mix=0;
    if(from!==to){
      let edge=Math.floor(d-5)+1;
      while(edge<=d+5 && mine.gem(edge)===from)edge++;
      mix=T.MathUtils.smoothstep(d,edge-5,edge+5);
    }
    lining.material.color.lerpColors(tint[from],tint[to],mix);
    lining.material.opacity=T.MathUtils.lerp(opacity[from],opacity[to],mix);
    const near=mine.branchAt({x:cx,y:cy});
    if(near){
      const fade=T.MathUtils.smoothstep(Math.min(cx-near.left,near.right+1-cx,cy-near.bottom,near.top-cy),0,6);
      const shade={grove:4,vents:5,sand:6,snow:2,lake:4,keep:6,acid:4,caldera:3,vault:1}[near.kind];
      lining.material.color.lerp(tint[shade],fade);
      lining.material.opacity=T.MathUtils.lerp(lining.material.opacity,opacity[shade],fade);
    }
    const region=mine.ecosystemAt({x:cx,y:cy});
    if(region){
      const {left,right,top,bottom}=region.flow;
      const fade=T.MathUtils.smoothstep(Math.min(cx-left,right-cx,cy-bottom,top-cy),0,7);
      const shade=region.kind===0 ? 2 : region.kind===1 ? 4 : 3;
      lining.material.color.lerp(tint[shade],fade);
      lining.material.opacity=T.MathUtils.lerp(lining.material.opacity,opacity[shade],fade);
    }
    const lair=mine.arenaTint(cx,cy);
    if(lair){
      const fade=T.MathUtils.smoothstep(lair.t,2,8)*(1-T.MathUtils.smoothstep(lair.t,lair.wall,lair.wall+4))*
        (1-T.MathUtils.smoothstep(Math.abs(lair.dy+3),5,8));
      lining.material.color.lerp(tint[lair.zone],fade);
      lining.material.opacity=T.MathUtils.lerp(lining.material.opacity,opacity[lair.zone],fade);
    }
    lining.visible=lining.material.opacity>0;
    lining.scale.set(hw*2+1,hh*2+1,1);
    lining.position.set(cx,cy-4/7,-4);
    basalt.repeat.set(lining.scale.x/16,lining.scale.y/16);
    basalt.offset.set((cx*.45-lining.scale.x/2)/16,(-d*.45-lining.scale.y/2)/16);
    ground.value=floor;
    sky.visible=floor-cy<hh+3;
    sky.position.set(cx,cy,-3);
    const h=Math.max(hh*2.15,hw*1.16);
    sky.scale.set(h*1.86,h,1);
    sky.material.map!.offset.x=(cx-115)*.001;
    base.visible=floor-cy<hh+1;
    base.position.y=floor;
    if(base.visible)items.forEach(({stand,icons},i)=>{
      const stall=counter[i];
      stand.visible=mine.stallOpen(game,stall);
      const stocked=stand.visible && !!mine.next(game,stall);
      const slot=stall.kind==='protection' ? Math.min(2,mine.protection) :
        stall.kind==='jet' || stall.kind==='shovel' || stall.kind==='pickaxe' || stall.kind==='drill' ?
        Number(game.owned.has(stall.kind)) : 0;
      icons.forEach((icon,index)=>icon.visible=stocked && index===slot);
    });
    const {x,y}=player;
    for(const {ram,rest,hearth} of presses){
      const hot=game.cave.lava[hearth-1]>.25 || game.cave.lava[hearth+1]>.25;
      const lift=hot ? Math.round(32*Math.pow(Math.sin(time*1.6),2)) : 0;
      ram.position.y=rest+lift/22;
    }
    if(last===game && revision===game.cave.revision && cacheCount===mine.caches.length &&
       Math.abs(x-ox)<12 && Math.abs(y-oy)<12 && !game.bossEnding)return sparkle(game,cx,cy,hw,hh,time);
    if(last!==game || floor!==lastFloor || cacheCount!==mine.caches.length){
      lastFloor=floor;
      presses.length=0;
      for(const pool of scenery.values())for(const group of pool)group.visible=false;
      function place(zone:number,side:number,x:number,y:number){
        let pool=scenery.get(zone);
        if(!pool)scenery.set(zone,pool=[]);
        let group=pool.find(g=>!g.visible);
        if(!group){
          group=pool[0]?.clone() ?? (zone<10 ? buildRoom(zone) : alcove(zone-10));
          pool.push(group);
          root.add(group);
        }
        group.visible=true;
        group.scale.x=side;
        group.position.set(x,y,0);
        return group;
      }
      for(const r of mine.ruins){
        if(r.flow.top<=0 || r.flow.bottom>=mineHeight)continue;
        const part=(zone:number,u:number,h:number)=>place(zone,r.side,r.x(u)+.5,r.landing+h);
        if(r.kind==='mine'){
          part(0,r.mid,0);
          part(1,r.mid-6,0);
          if(!mine.restored(r))part(2,r.mid,-r.drop);
          part(1,r.width-8,-r.drop);
        }else if(r.kind==='forge'){
          const ram=part(3,r.mid,0).getObjectByName('ram')!;
          const hearth=r.x(r.mid)+(r.landing-4)*mineWidth;
          presses.push({ram,rest:ram.userData.rest,hearth});
          if(mine.restored(r))part(8,r.width-3,2);
        }else{
          part(9,r.mid,-r.drop);
          part(9,r.width-4,-5);
          part(11,2,0);
        }
      }
      for(const room of mine.frontierRooms())place(room.zone,room.side,mineWidth/2+.5,room.floor);
      for(const b of mine.branches)if(b.kind==='keep')place(7,b.side,b.x(0)+.5,b.floor);
      for(const c of mine.crossings()){
        place(10+c.kind,c.side,mineWidth/2+c.side*(c.turn+5.5)+.5,floor-c.d-7);
      }
    }
    cacheCount=mine.caches.length;
    treasure.count=banners.count=0;
    for(const c of mine.caches){
      treasure.setMatrixAt(treasure.count++,matrix.makeTranslation(c.x,c.y+10/22,-.12));
    }
    for(const m of game.monsters){
      if(!m.boss || !m.hearts)continue;
      const {x,y,left,right}=m.spawnPoint;
      banners.setMatrixAt(banners.count++,matrix.makeTranslation(x>mineWidth/2 ? left-1 : right+1,y+2,-.12));
    }
    treasure.instanceMatrix.needsUpdate=banners.instanceMatrix.needsUpdate=true;
    ox=x;oy=y;
    last=game;revision=game.cave.revision;
    embedded.length=0;
    for(const gems of ores)gems.count=0;
    for(let j=Math.max(0,Math.floor(y)-36);j<Math.min(mineHeight,y+36);j++){
      const depth=floor-j-1;
      for(let i=Math.max(0,Math.floor(x)-48);i<Math.min(mineWidth,x+48);i++){
        const n=mine.ore[i+j*mineWidth];
        if(!n)continue;
        const gem=mine.oreGem(n,depth),gems=ores[gem];
        if(gems.count>=gems.instanceMatrix.count)continue;
        const flip=(i+j)%2 ? -1 : 1;
        const phase=((Math.imul(i,73856093)^Math.imul(depth,19349663))>>>0)%997/997;
        embedded.push({x:i+.5,y:j+.5,gem,phase,flip});
        matrix.makeRotationZ(flip<0?Math.PI:0).setPosition(i+.5,j+.5,.88);
        gems.setMatrixAt(gems.count++,matrix);
      }
    }
    for(const gems of ores)if(gems.count)gems.instanceMatrix.needsUpdate=true;
    sparkle(game,cx,cy,hw,hh,time);
  }
  return {root,update,treasureIcon:(gem:number)=>icons[gem]};
}

// Project the signs at the canopy, but typeset them at HUD resolution.
export function marketSigns(stage:HTMLElement){
  const layer=document.createElement('div');
  layer.className='mine-market';
  stage.append(layer);
  const signs=[...counter,{x:anvilX,kind:'repair'} as const,{x:boardX,kind:'board'} as const,
    {x:cottageX,kind:'cottage'} as const].map(stall=>{
    const board=document.createElement('div');
    board.innerHTML='<strong></strong><span></span><b></b>';
    layer.append(board);
    return {board,stall};
  });
  const point=new T.Vector3();
  return (game:Game,camera:T.OrthographicCamera,width:number,height:number)=>{
    const mine=game.goldshaft;
    layer.hidden=!mine || mine.surface-camera.position.y>4;
    if(!mine || layer.hidden)return;
    const tile=width/(camera.right-camera.left);
    const player=game.player.translation();
    signs.forEach(({board,stall})=>{
      const repair=stall.kind==='repair';
      const notice=stall.kind==='board',cottage=stall.kind==='cottage';
      point.set(stall.x,mine.surface+(repair?2.58:notice?3.05:cottage?4.35:2.32),-.35).project(camera);
      const distance=Math.abs(player.x-stall.x);
      board.hidden=Math.abs(point.x)>1.3 || Math.abs(point.y)>1.3 || (tile<30 && distance>1.5) ||
        ('stock' in stall && !mine.stallOpen(game,stall));
      if(board.hidden)return;
      const item='stock' in stall ? mine.next(game,stall) : undefined;
      const name=notice?'Contracts':cottage?'Cottage':repair?'Blacksmith':item?.name ?? stall.stock[stall.stock.length-1].name;
      const total=repair ? mine.repairQuote('all').price : 0;
      const price=notice ? (mine.lodge.ready?'Claim pay':mine.lodge.active?'In progress':'+'+mine.lodge.pay+' G') :
        cottage ? 'Records' : repair ? (total ? 'Repair · '+total+' G' : mine.repairKit ? 'Repair' : 'Kit · '+repairKitPrice+' G') :
        item ? item.price+' G'+('cores' in item?' + '+item.cores+' core'+(item.cores>1?'s':''):'') : 'Owned';
      const depth=item?.depth ? item.depth+' m' : '';
      const active='stock' in stall ? distance<1.25 && Math.abs(player.y-mine.surface-.8)<.45 :
        mine.surfaceSite(game,player)===(repair?'smith':stall.kind);
      board.classList.toggle('selected',active);
      board.classList.toggle('sold','stock' in stall && !item);
      board.classList.toggle('locked',!!item && item.depth>mine.best);
      for(const [j,text] of [name,depth,price].entries()){
        if(board.children[j].textContent!==text)board.children[j].textContent=text;
      }
      board.style.width=Math.max(90,Math.min(168,Math.floor(tile*2.85)))+'px';
      board.style.fontSize=Math.max(11,Math.min(16,Math.floor(tile*.34)))+'px';
      board.style.transform='translate('+Math.round((1+point.x)*width/2)+'px,'+Math.round((1-point.y)*height/2)+'px) translate(-50%,-100%)';
    });
  };
}
