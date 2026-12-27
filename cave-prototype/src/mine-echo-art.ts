import type * as T from 'three';
import {spritePart,recolor} from './pixel-sheet.ts';
import type {MineEchoes} from './mine-echoes.ts';

const shell=[
  '......kk...k.....kk...',
  '.....kak..kTk...kak...',
  '...kkTakkkakk..katk...',
  '..kaktTaaaaakkkTtk....',
  '..ktkaLLlllllaakkkk...',
  '.kkaLhWWcccccllTaak...',
  '.kaLwccBbkkkbBcaTtkk..',
  '.klwcBkkTaaaTkbclaktk.',
  'ktLwBktalLLLlakBcaTk..',
  'kaLcBkatLbBBwltkcaTkk.',
  'kalcBktlBkywclakcaTtak',
  'kTlcBktlBkBBblakcatkk.',
  'kTalcBktlLLLLakBcaTk..',
  '.ktalcBkkTTTkkBcaTk...',
  'kkTtalcBBBBBBccaTtkk..',
  'kattTaallllllaTtkTak..',
  '.kkkTTTTaaTTtktk.ktk..',
  '...ktakkttkTk.ktk.k...',
  '..kTtk.ktk.ktk.ktk....',
  '..kkk..ktk..kk..kk....',
  '.......kk.............',
  '......................'
];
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
export const fossils=[shell,recolor(shell,{T:'a',a:'l',l:'L',L:'W',B:'g',c:'y',b:'c'}),...mawPoses];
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

// The far eye looks through gaps in the rock. Paint stepped lids at native
// resolution once, so blinking never squashes the iris or distorts the pupil.
function sleeperFrame(open:number){
  const half=[47,46,45,43,42,41,39,38,36,34,32,30,27,24,21,18,14,10,5];
  const rows:string[]=[];
  for(let y=-22;y<22;y++){
    let row='';
    for(let x=-52;x<52;x++){
      const v=Math.floor(Math.abs(y+.5)),u=Math.floor(Math.abs(x+.5));
      const lid=half[v+18-open] ?? -8;
      const rim=u-lid;
      const dist=Math.floor(Math.hypot(x,y));
      const vein=(u+v*3+Math.floor(u/6))%13;
      let c='.';
      if(rim<=0){
        const spoke=Math.floor(Math.atan2(y,x)*14);
        c=dist>19 ? (vein<2?'T':rim>-5?'q':'G') : dist>17?'k':dist>15?'R':
          u<1+Math.floor((19-v)/5)?'k':dist>12?(spoke%3?'O':'r'):dist>9?(spoke%4?'Y':'g'):'y';
        if(x>=-10 && x<=-6 && y>=-9 && y<=-5 && dist<13 || x===-4 && y===-4)c='W';
        if(y<0 && rim>-7)c=dist>17?'q':dist>11?'R':'k';
      }else if(rim<=6)c=rim<=2?'k':rim<=4?'U':'v';
      else if(v<22 && u<56-v)c=vein===0 || vein===1?'u':'v';
      row+=c;
    }
    rows.push(row);
  }
  return rows;
}
const gazeFrames=[1,3,6,9,13,16,18].map(sleeperFrame);

export function echoArt(root:T.Group){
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
