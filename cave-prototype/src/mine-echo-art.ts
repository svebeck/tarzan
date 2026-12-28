import * as T from 'three';
import {glow} from './art.ts';
import {resonance,shellBeats} from './heartbeat.ts';
import {spritePart,recolor} from './pixel-sheet.ts';
import type {MineEchoes} from './mine-echoes.ts';

// Choir shell, hand-plotted from concepts/emberdeep/choir-shell.png.
const shell=[
  '.........Sk..kSS...kEE',
  '.....SkkSEmkkESk.kSSk.',
  '....kSmSmqqmSqkkmSk...',
  '..k.mSdmGqqmkkmMmmk.SS',
  '..SkkSmGqGAqqmSqkmSSk.',
  '.kSSqmGAlllllAqmmSkk..',
  '.kmSSqAlmqkqmllqkmkk..',
  'kmqkmGlSGqqGkmklqmSSk.',
  'SmmGAlqGAlllGkSklGqmk.',
  'kSSmqlSqlqqAlqGqlqmmSk',
  'kmqqGlGqlLqqlqSklmSSmk',
  'SkmGAlqmGllqlqGqlqqmk.',
  'kSSmqqllmGqGlqSAlmGmk.',
  'kmqGAmkAllllGSGlqmSSk.',
  '.kmmSkGmqqGmGqlGmSkmk.',
  '.kkSSqAmSGqGAlqSSSmSk.',
  '..kSkGmSqGmlGmSqGGqmmS',
  '..kmqSkGmSqmESkqAAGGqS',
  '...kmkGmSkmESqGqAlGAAk',
  '.....kmkkGSSkqGAlLAlk.',
  '.......kkmSkqASllLlk..',
  '..........k..k.SkSkS..',
];
const singingShell=recolor(shell,{G:'A',A:'l',l:'L',L:'W',E:'w'});
// Hand-plotted from concepts/emberdeep/ceiling-maw.png. The stone plates
// stay anchored while the fangs part around the strand at (22,22).
const crown=[
  '...v.............v.......................v..',
  '...vV...........vVv.....v...............vV..',
  '....vVv......v..vPVv...vVv..............Vv..',
  '.....vPV....vVvv.vPVv.vPVv...........vvVv...',
  'vv...vVv...vVPVvkdvPVvvVv..vv......vvVPVv...',
  '.VVvvVv...vVPHVvdmdVVvvVkkvPVv...vvVPPVv.vv.',
  '..vVPPVvvvPPVVvkmMmdvkdmmdkVPVvvvVVVVVv.vVPv',
  '...vVvVVVPPVvddmMmdkvVmmMmdkVPVVVvvddmvVPVv.',
  '...vVVvvdmmddmmMmdkVPPmMMmmmdkVVvddmmMmdVv..',
  '..vVPvdmMMmmmMmmMkVPVmMmmddMMmvvdmmMmmmmVv..',
  '.vVPvdmMmmddvvkmEkPVmMmdkVVvdMmmdmdvvkMmmdv.',
  'vVPvdmmddvVVPPVkvVPmMEdVPPPVvkdMmvvVVPVvMmdv',
];
const clenched=[
  'vVdmmdvVPPVPVVvkVdmMmddVvVPPPVvkdvVPPVVVvdmv',
  'kdmddvVPVvvVvVVvmmMdkvvVVvvVPVPPVVVVvvvVPVdk',
  'vmdvVVSSEEVvVPPdmEdvVPPHHPPVVvvVPPVVESSSVVvk',
  'ddvVSEEEESvPVVVkvVPHHHHPPVvVPPVvvVVSEEEESVvd',
  'kvvSESSSESPVVSvVPHPVVVVvVPVvVPPPVvVSSEwESVvk',
  '.vSESSwEEVPVSEVvVVvvkvvvkVVPPVVVVVPEwESSESk.',
  '.kESSEwESvVSEEvvSEkvSEEkvSEvVvESVVSEwESkSEv.',
  '.kESkEwSkVSEESkSEESkEESkSEESkEEVSVSEwSkvSEk.',
  '.kSkEwESvSEwSkvEwESkEwEvSwEskESSvvEwESvkESk.',
  '.kSkEwSkvSEESkvEwESvSwSkSwSkvESkSSEwSkvSEk..',
  '..kkEESkvSESkvkSESkvSESkSEkvvSkvEEESkvkESk..',
  '...kESk.kESkvvvkESvvkEvvkSvvkvkSEESk..kSk...',
  '...kSk..kSk.kkkvvVvvvSvvvVVkvvkkESk...kk....',
  '....k....k.....kkkvVVvVVvkk.kk.kSk..........',
  '..................kkkkkkk.......k...........',
];
const parting=[
  'vVdmmdvVPPVPVVvkVdmMmddVvVPPPVvkdvVPPVVVvdmv',
  'kdmddvVPVvvVvVVvmmMdkvvVVvvVPVPPVVVVvvvVPVdk',
  'vmdvVVSEESVvVPPdmEdvVVVVVvvVPVPPVVVVSESSVVvk',
  'ddvVSEEEESvPVVVkvSVVvkkkVVVvVPPVVVVSEEEESVvd',
  'kvvSESSSESPVVSvvSEkvkkkkkvSVvVVPPVVSEwEESVvk',
  '.vSESSwEEVPVSEvvSEvkkKKKkvESvSVVVVSEwESSESk.',
  '.kESSEwESvVSEEkvkEkKKKKKKkESvEkvSVSEwESkSEk.',
  '.kESkEwSkVSEESkvkSkKKKKKKkSkSEkvEVSEwSkvSEk.',
  '.kSkEwESvSEESkvkvkkKKKKKKkkkSkvSEvEwESvkESk.',
  '.kSkEwSkvSESkvkvvkKKkvvvkKkkvvkEESEwSkvSEk..',
  '..kkEESkvSESkvVkvvvkvVPVvkkvvkkESEEESvkESk..',
  '...kESkvkESkvVPVvvvVPPPVVvvVvvkSkEESkvkSk...',
  '...kESk.kSk.kvVPVSvVPHPVSvVPVvk.kESk..kS....',
  '...kSk...k...kvVVEVPHPVVEPPVvk..kESk..k.....',
  '....Sk........kkvVVPVVVVSVvk....kSk.........',
  '....k...........kkvVVvVvvkk.....kk..........',
  '..................kkkkkkk...................',
];
const open=[
  'vVdmmdvVPPVPVVvkVdmMmddVvVPPPVvkdvVPPVVVvdmv',
  'kdmddvVPVvvVvVVvmmMdkvvVVvvVPVPPVVVVvvvVPVdk',
  'vmdvVVSEESVvVPPdmEdvvvkkvvvVPVPPVVVVSESSVVvk',
  'ddvVSEEEESvPVVVkvSkvkkkkkvSVvVPPVVVSEEEESVvd',
  'kvvSESSSESPVVSvvSEkkKKKKKkESvVVVPVVSEwEESVvk',
  '.vSESSwEEVPVSEkvSEkKKKKKKkESvSVVVVSEwESSESk.',
  '.kESSEwESvVSEEkkkEkKKKKKKkSkSEkkSVSEwESkSEk.',
  '.kESkEwSkVSEESkvkSkKKKKKKkkkSkvkEVSEwSkvSEk.',
  '.kSkEwESvSEESkvkvkkKKvvkKKkkkvkSEvEwESvkESk.',
  '.kSkEwSkvSESkvkkkkKKvVPVvKkkvkkEESEwSkvSEk..',
  '..kkEESkvSESkvvkkkKvVPHPVvkKvvkESEEESvkESk..',
  '...kESkvkESkvkvvkkvVVPHPVvkvvvkSkEESkvkSk...',
  '...kESk.kSk.kvVvvvVSEVPHVvvVvkk.kESk..kSk...',
  '...kESk.kSk..kVVPvkvSPHPVvvPVk..kESk..kk....',
  '...kESk..k....kVVPVvVVHPVvPVk...kESk........',
  '...kESk........kvVPVvvPVVPVk...kESk.........',
  '....kSk.........kkVPPVVvVvk....kSk..........',
  '....kSk...........kvVVVvkk....kSk...........',
  '.....k.............kkkkk......kk............',
  '............................................',
];
export const mawPoses=[clenched,parting,open].map(jaw=>{
  const rows=[...crown,...jaw];
  while(rows.length<32)rows.push('.'.repeat(44));
  return rows;
});
export const fossils=[shell,singingShell,...mawPoses];
const barb=[
  '.....kVVPHVk....',
  '....kVPPPVVk....',
  '..kkvPHPVVk.....',
  '.kSEVHPVVvk.....',
  '..kSEPPVVvk.....',
  '...kVPHPPVvkk...',
  '....kVPHPPVSEk..',
  '.....kvVPPVvkk..',
  '......kVEEvk....',
  '.......kESk.....',
  '.......kSk......'
];
// Alternating curves read as one sinuous tongue as it uncoils.
const leftBend=[
  '.....kvPHVVk....',
  '....kvPHPPVk....',
  '....kVHPVVvk....',
  '...kvPHPVVk.....',
  '...kVPHVVvk.....',
  '..kvPHPPVvk.....',
  '..kVPHPVVvk.....',
  '.kSVHPVVVvk.....',
  'kEkvPHVVVSk.....',
  'k..kVPHPVVSk....',
  '...kvVPHVVkSk...',
  '....kVPPPVvkk...',
  '....kvVHPVVk....',
  '.....kVPHVVk....',
  '.....kvPHVVk....',
  '......kVPVVk....'
];
const rightBend=[
  '......kVPPVk....',
  '......kVHPVvk...',
  '......kVPHVVk...',
  '.....kSVPHVVk...',
  '....kSkVPPPVvk..',
  '....k.kvVHPVVk..',
  '.......kVPHVVk..',
  '.......kVPHVVk..',
  '.......kVHPVVk..',
  '.......kVPPVVSk.',
  '......kvPHPVVkEk',
  '......kVPHVVvk.k',
  '......kVHPVVk...',
  '.....kvPHPVVk...',
  '.....kVHPVVvk...',
  '.....kVPVPVk....'
];

// The Sleeper, hand-plotted from concepts/emberdeep/sleeper-eye.png.
const iris=[
  '..............................kkkkkkkkkkkkKKKKKKKKKKKKKKKKkkkkkkkkkkkkkkkk..............................',
  '..............................kkkkkkkkkkkkkkkbbkkkKKKkkkbbbbkkkKKKKkkkkkkk..............................',
  '.......................kkkKKKKkkkkkbbkkkbbkkbbkkbbkkKkbkbkbbbkkkbbkkkkkkkkkkKKKKK.......................',
  '......................kkqkkkKKkkbkbbbkkbbbkbBbkbbkbKKbbbkbBbbbbbbkkbbkkkkkkqkkvkkKKK....................',
  '....................kkkqkkqkkkkbbbbBbbbbbBbBBbbBbBbKKBbBbbBBbBBBbBbbbbkkbkkqqkvkkqkkkKK.................',
  '..................kkkqkqkkqqkkkkkbbBBbbBbbBcBBbBcBkKKKbBBcBbcBcbbSwwEbbbkkqGqkVkkqkqkkkKK...............',
  '................kkkvkqqqqkkqkkqkkBbBcBBbbBccBcBcBBKKKKBcBcBccBBEwWWEBBbbkkqGqvkkqqqkkqkkkKK.............',
  '..............kkqqkvkkGqqqkqqkqkkccBBBBcBBcccgBcgcKKKKcgccccBEwWwhScBbbBkkqGqvkkqGqkqqkqkkkKK...........',
  '.............kkkqqkvvkqGqqkGqkkkbBBcccBcgcggcggggcKKKKgcgggccgwEccBBccBBkkqGqvkqGqkvvkqGqkkkkKK.........',
  '...........kkkvkqqqkvkqGGqkGGqkbBBBccggccgggYggYYgKKKKYggYgcccgccBcBBBcBBkqGkvqGqvVkqqGqkkqqkkkK........',
  '.........kkkqqkvkkqqvkqAGqkqGqkbbcccgccggYgYYYYyyKKKKKKYYggYgggcggcccBBbbkGGvVqGvkkqGGkkqqGGqkkK........',
  '........kkkqqqqkVvkkkvqqGGqkqqkbBBcccggggYYYYyyyyKKKKKKyyYYYgggcccggccBbbkGqVqGvkkqGqkkqGGqkkkKK........',
  '........KkkkkqqqkkVVVvkkqGqkqqkbbBBcggcggYyyyywyyKKKKKKyyyyYYYggggccccBBbkGvVqVkkqGqkqGGqkkkKKK.........',
  '........KKkkqkkkkkkkkVvkqAGqkqkbccgcccgggYgYYyywwKKKKKKwwyyyyYYYYgggcBBBbkqVPVkkGGkkqAqkkqkkKK..........',
  '.........KKkkqqqqGGGqkVvkqAGqkkbBBcccgggggYYYywywKKKKKKwyyyYYggggccccccBbkvPVkqGGkkGGkvvkkkKK...........',
  '...........KkkqqqkkqGqkVvkqAGqkbbBBcgcggYgYyywyygyKKKKyyYyyyYggggcggccBbbkPVkqGAqqGqvVkqkkKK............',
  '.............kkkqqqkqGqkVvkqAGkkbBccgggggYYYYyYyYyKKKKyyYYyYYYgggcccBBBbkkVkqAAqqGvVkqqkkKK.............',
  '...............KkkqGqqGqkVvkqAqkkBcBggcggYYYyYyyYgKKKKygYYyYgYYggggccBBkkqkqAGqqGvkkqkkKK...............',
  '.................KkkGqqGqkVvkqGqkkBccgggYggyygYyyYKKKKYyYgYYygYggcggcBkkqGqAGqqvVqqqkkK.................',
  '...................kkGqqGqkVvkAGqkkccgcYggYygYYyyYgKKYyygYYgYgYYggcBBkkqGGAGqqvVqqkkk...................',
  '....................kkkqqGqkkVqAGqkkcgggcYggYgyyyYgKKYyygYgYYgggcgcBkkqGAqGqvvqqkkk.....................',
  '......................kkqqGqkkqqAGqkkcggggYgYYgYyyYKKgYyygYgYgcgccBkkqGAqqqvqqkkk.......................',
  '.......................kkkqGqkGqqAGqkkcgYggYgYYgYyygYyyYggYggggccBkkqGAqqGqqkkk.........................',
  '..........................kkkkqGGqqGqkkccgYgYYgYggYgYYgggYgYggcBBkkqGAqqGGkkk...........................',
];
const upperLid=[
  '.....................................kkdmmk..............kdk....kdddk...................................',
  '...............k.....kdkk........kkddmmmkk.......kkddkkddmkkkddmmmkk....................................',
  '..............vd..kkdddk.....kkkdddmmmmkdkk...kkdddmmmmmdkddmmmmkk...kkdddk......................k......',
  '...........vvvdk.kdddmkk..kkddmmmMmmmkkdkk.kkddmmmmMmmkkdmMmmmkk.kkdddmmkk..................kkdddk......',
  '.........vVvkkkdddmmdkk.kkddmmmMmmmkdddk.kkddmmmmMMmdkdmMMMMkkkddmmmmkkk.kdk.........kkkdddddmmk........',
  '......vvVvk..kkdmmmkdk.kddmmmMmmmkkdddkdddmMmmmMMmmMmmMMMMkkddddmmkkkdddddkk.....kkkddmmmmmmdkk.........',
  '.....vPVk..kkddmmkkdk.kddmmMmmmkkddmmkdmmMMmmMMMmmMMMMMMMkkddmmkkkddmmmkkk..kkdddmmmmmMMmmkk...kkddk....',
  '.....vVkkkddmmmkkdkkkddmmmMmmkkddMMmkmmmMmmMMmmmMMMMMMMkkddkkkddmmmkkkddkkdddmmmMMMmmkkk.kkkdddmmkk.....',
  '....vVkkddmmmkkkddkddmmmMMmmkdmmMMmkdmMmmMMmmMMmmkkkkkddkkkkkkddkkkdddkkddmmmmMMMmkkkdddddmmmkkk........',
  '....VvddmmkkkdddkddmmmMMmmkdmMMmMkkdmmkmmmMMMkkkddkkkkkkkkkkkkkkkkkkkkkkdmMMMMMkkddmmmMMmmkkk..kkddmkk..',
  '...vVddmkkddmmkkdmmMMmmmMmmmMMmkkkmmkkkMMkkkddkkkkkkkkkkk..............kkkkkddmmmMMMMmmkkddddddmmkkk....',
  '..vVdmmkddmmkkdmMMmmmMMmmMMmmkkkdmkkkMkkdkkkKKKKK.........................kkkkkkkkmmkkdddmmmMMmmkk......',
  '.kVdmmkdmmkkdmmmMmmMMmmmMmmkkkdmkkkMkkkKK........................................kkkkkmmMMMmmkkkdddkk...',
  'kVdmkkmmkkdmmMMmmMmmmkMMkkkkdmmkkkKK.................................................kkMkkkddmmmMmmkkk..',
  'vVkkmmkkdmmMMmmMmmkkdMkkkdmmMkkK........................................................kkkkMMMkkkddmkk.',
  'VvmmkkdmMMMmmkkkdkMMkkkddmmkkK..............................................................kkkdddmmMmk.',
  'dmkkdmMMmmkkkddkMkkkKKkmmMkk..................................................................kkkMMmmkk.',
  'kkdmMmmmkkkdmMkkKKK..kmMk.......................................................................kkkMkk..',
  'dmMMmkkkmmMkkKK.....kMkk...........................................................................kkk..',
  'MmmkkkMMkkK.........kk..................................................................................',
  'kkkmmkkK................................................................................................',
  'MkkkK...................................................................................................',
];
const lowerLid=[
  '...................................................................................................kkk..',
  '................................................................................................kkkMmk..',
  '.............................................................................................kkkMMMmk...',
  '...kkk...................................................................................kkkMMMMmmkk....',
  '..kdmMkkk.............................................................................kkkMMMMmmkkdk.....',
  '.kddmmMMMkkkk.....................................................................kkkkMMMmmkkkddkk......',
  '.kddkkmmmMMMMkkkkkk....k.......................................................kkkMMMmmmkkkdddmkk.......',
  '.kdkkkddkkmmmmMMMMkkkkkMk.................................................kkkkkMMMmmmkkkdddmmkkk........',
  '.kkkddkdddddkkkkmMMMkkkMMk...................k........................kkkkMMMMMmmkkkddmmMmmkkdk.........',
  '..kddkddmmkkkddkkkmmMMkkMMkk.............kkkMk....................kkkkMMMMmmkkkkkdmmMMmmkkkddkk.........',
  '.kddkdmkkkdddmkkddkkmmMkmmMMkkk......kkkkMMmk................kkkkkMMMMmmkkkdddmmmMMmkkkdddddkk..........',
  '.kdkmmkkdddkk...kkdkkmmmkmmmMMMkkkkkkMMMmmkk.............kkkkMMMMMmmkkkdddmMMMMmmkkkdddkkdddk...........',
  '.kkmkkkddkk.......kkdkkmmmkkkmmmmMMMmmmkkkMkkkkkkkkkkkkkkMMMMmmmkkkmMkkkdmMmmkkkdddddkkkddkk............',
  '..kkkddkk..........kddkkkmmkkkmmMMmmkkkdmMMMmmmmMMMMMMmmmMmmkkkddMMmkddmmmkkkddddkkkVVVVvk..............',
  '....kkk.........kkkddmmkkkkmmMMMmmkkkddmmmkkmmmmmMmmmmmkkkddmmMMmmkkddmmkkdmmkkvvVPPVvvvk...............',
  '.............kkddmmmkkkddmmMMmmkkkdddmmkkkdmMkkkmkkkkkkddmmMMMmmkkkddmkkdmMkkvvPPVvkk...................',
  '..........kkddmmmkkkdddmmMmmkkkdddmMkkkddmmkkkdk..kkdmmmMmmkkkdddmmkkddmmkkvVPVvkk......................',
  '.........kddmmkkkddddmmMmmkkkddmmkkkddmmmkkkdk..kkdmmMmmkkkddmmmkkkddmmmkvVPvk..........................',
  '........kddkkkdddmmmMmmkkkddmmkkkddmmkkkddkk...kddmmmkkkdddmkkk..kdmmkvvVVvk............................',
  '........kk.kdddmmMmmkkkddmmkkk.kddkkkddkkk.....kdkkkkkddmmkk...kkdkkvVVvk...............................',
  '.........kddmmkkk...kddkkkk...kdk..kkk..........k....kdkk....kkk..vVvk..................................',
  '.........kkk.........kk.......k......................kk..........vvk....................................',
];

// Slide the inner plates over the fixed iris. Stop each column at its own
// seam so the asymmetric lids meet without exposing gaps between plates.
const socket=[...upperLid,...lowerLid];
const seam=Array.from({length:104},(_,x)=>{
  let top=22,bottom=22;
  while(top>0 && socket[top-1][x]==='.')top--;
  while(bottom<44 && socket[bottom][x]==='.')bottom++;
  return {top,bottom,mid:Math.floor((top+bottom)/2)};
});
export const gazeFrames=[0,2,4,6,8,10,12].map(open=>socket.map((row,y)=>{
  const surface=iris[y-10];
  if(!surface)return row;
  return [...row].map((rock,x)=>{
    if(rock!=='.' || surface[x]==='.')return rock;
    const {top,bottom,mid}=seam[x];
    const above=y<mid;
    const travel=above?mid-top:bottom-mid;
    const shift=Math.round(travel*(12-open)/12);
    const source=above?y-shift:y+shift;
    if(source>=top && source<bottom)return surface[x];
    const plate=socket[source]?.[x];
    return !plate || plate==='.'?'k':plate;
  }).join('');
}));

// Three brass cuts in the lip of the shell. Their spacing follows the
// spiral rather than floating a separate symbol over the collectible.
function shellStamp(root:T.Group,texture:T.Texture){
  const group=new T.Group();
  const cut=['.kk.','kywk','kgck','kcbk','.kk.'];
  const inlays=[[-6,-7],[0,-9],[6,-7]].map(([x,y])=>{
    const mesh=spritePart([cut,4,5,2,2]);
    mesh.position.set(x/22,y/22,.04);
    group.add(mesh);
    return mesh;
  });
  const light=glow(texture,0x52ffe3,3,3,0,0,.01,0);
  group.add(light);
  root.add(group);
  return (x:number,y:number,age:number)=>{
    group.visible=age>=0;
    if(!group.visible)return;
    group.position.set(x,y+1.12/7,1.12);
    const {count,pulse}=resonance(age);
    light.material.opacity=.23+.68*pulse;
    inlays.forEach((cut,i)=>{
      cut.visible=i<count;
      cut.material.color.setScalar(i===count-1?1+pulse*3:1);
    });
  };
}

export function buriedShell(root:T.Group,texture:T.Texture,x:number,y:number){
  const stone=spritePart([singingShell,22,22,11,11]);
  stone.position.set(x,y+1/7,1);
  stone.material.transparent=true;
  stone.material.alphaTest=.01;
  stone.material.depthWrite=false;
  root.add(stone);
  const stamp=shellStamp(root,texture);
  return (age:number)=>{
    stone.visible=age>-.58;
    stone.material.opacity=T.MathUtils.smoothstep(age,-.58,0);
    stamp(x,y,age);
    if(stone.visible)stone.material.color.setScalar(.85+resonance(age).pulse);
  };
}

export function echoArt(root:T.Group,texture:T.Texture){
  const stamp=shellStamp(root,texture);
  const art=fossils.map(rows=>spritePart([rows,rows[0].length,rows.length,rows[0].length/2,11]));
  const pool:typeof art=[];
  const tip=spritePart([barb,16,11,8,11]);
  const limbs=Array.from({length:7},(_,i)=>spritePart([i%2?leftBend:rightBend,16,16,8,0]));
  const frames=gazeFrames.map(rows=>spritePart([rows,104,44,52,22]));
  const eye=frames[0].clone();
  eye.material.transparent=true;
  eye.material.depthWrite=false;
  eye.renderOrder=1;
  root.add(eye,tip,...limbs);
  return (e:MineEchoes,cx:number,cy:number,hw:number,hh:number,time:number)=>{
    let n=0;
    stamp(e.shell?.x??0,e.shell?.y??0,e.lit ? e.song-shellBeats[0] : -1);
    for(const s of e.sites.values()){
      if(Math.abs(s.x-cx)>hw+1 || Math.abs(s.y-cy)>hh+1)continue;
      const singing=e.lit && s===e.shell;
      const gape=s===e.strike?.root?e.gape:0;
      const frame=s.kind==='shell'?Number(singing):gape>.55?4:gape>.12?3:2;
      if(!pool[n]){
        const mesh=art[frame].clone();
        mesh.material=mesh.material.clone();
        pool.push(mesh);root.add(mesh);
      }
      const mesh=pool[n++];
      mesh.geometry=art[frame].geometry;
      mesh.material.map=art[frame].material.map;
      mesh.material.color.setScalar(1.05+gape*.45+(singing ? .75+.55*Math.sin(time*5) : 0));
      mesh.position.set(s.x,s.y+.96/7,.96);
      mesh.visible=true;
    }
    for(;n<pool.length;n++)pool[n].visible=false;
    const strike=e.strike;
    const length=Math.round((strike?.length ?? 0)*22);
    tip.visible=length>0;
    if(strike)tip.position.set(strike.root.x,strike.root.y-.5-length/22+1.09/7,1.09);
    limbs.forEach((limb,i)=>{
      // Feed the strand out of the mouth. The moving tip stays flush with the last segment.
      const offset=length-8-16*(i+1);
      limb.visible=offset>-16;
      if(limb.visible && strike){
        const bend=Math.round(2*Math.sin(i+strike.age*15));
        limb.position.set(strike.root.x+bend/22,strike.root.y-.5-offset/22+1.02/7,1.02);
      }
    });
    const gaze=e.gaze;
    eye.visible=!!gaze;
    if(gaze && e.sleeper){
      eye.material.map=frames[Math.round(gaze*(frames.length-1))].material.map;
      eye.material.opacity=.85*gaze;
      eye.position.set(e.sleeper.x,e.sleeper.y-1.6/7,-1.6);
    }
  };
}
