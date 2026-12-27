import {pixelRig} from './forest-enemies.ts';
import {palette} from './pixel-palette.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {ART_PIXELS} from './render-scale.ts';

// Hand-plotted from concepts/emberdeep/goldshaft-wildlife.png. The dome
// squeezes in above the face. The eyes stay on the same pair of texels.
const dome=[
  '.......kkkkkk',
  '.....kkHHHHHHkk',
  '....kHHWWWVVVVHk',
  '...kHVWWWVZZWZVHk',
  '..kHVWWWVZZZZZZVHk',
  '..kVVVVZZZZZVZZZVk',
  '.kHWVZZZVZZZHVZZVHk',
  '.kVVVHHZHVZVHHVZVVk',
  'kHHHHHHVHHHHHHHHHVHk',
  'kHVVZZHHHkkkHVkkHHVk',
  '.kZZiiVVNkkkNNkkNVk',
  '..kkZZiiNNNNNNNNkk',
  '....kkkZZZZZZkkk',
  '.......kkkkkk'
];
const squeeze=[
  '.......kkkkkk',
  '......kHHHHHHk',
  '.....kHVWWWVVHk',
  '....kHVWWWVZWVHk',
  '...kHVWWWVZZZZVHk',
  '...kVVVVZZZZVZZVk',
  '..kHWVZZVZZZHVZVHk',
  '..kVVHHZHVZVHHVZVk',
  '.kHHHHHVHHHHHHHHVHk',
  '.kHVZZHHHkkkHVkkHVk',
  '..kVZiVVNkkkNNkkVk',
  '...kZZiiNNNNNNNNk',
  '....kkkZZZZZZkkk',
  '.......kkkkkk'
];
const tendrils=[
  ['...uQu.uQu.uQu.uQu','..uQQu.uQu..uQu.uQu','.uQuu.uQu...uQu.uQu','uQu..uQu...uQu.uQu','uQQu.uQu...uQu..u','..u..uQuu..uQQu','......uQQu...u','........u'],
  ['...uQu.uQu.uQu.uQu','..uQu..uQu.uQu.uQu','.uQu...uQu..uQu.uQu','.uQu..uQu...uQu.uQu','.uQQu.uQu...uQu.uQu','...u..uQu..uQu..u','......uQu..uQQu','.......uQu...u','........u'],
  ['...uQu.uQu.uQu.uQu','...uQu.uQu.uQu..uQu','....uQu.uQu.uQu.uQu','....uQu.uQu..uQuuQu','...uQu..uQu..uQu.u','...u...uQu..uQu','.......uQu..u','.......uQQu','.........u']
];

const cap=[
  '........kkkkkk',
  '.......kLWWPPRk',
  '......kLWWPPPPPkk',
  '.....kPLLPPRRPPPLk',
  '....kPPPPPPPRRRLLLk',
  '...kPPPWWLPPPRRRLLRk',
  '..kLLPWWWWLPRRRRRRRRk',
  '.kLLPRLWWLRRRRRwwwnnk',
  'kLLPRRRLLRRRwnwwppwwpk',
  'kRRRRRRRwnwwpnppddppk',
  'kRRRwnwwpnppkdkk..kk',
  '.kwwpnppkdkk',
  '..kkdkkk'
];
const face=[
  '..kkkkkkkkkkkkk',
  '.kGqGqGqGqqqqqqk',
  'kqGqGqqqkLLkqkLk',
  '.kqGqqqkLWWkqkWk',
  'kqGGGqqkLLLkqkLk',
  '.kqGGGqqkkkqqkk',
  '..kqGGGqGGGqGqk',
  '...kkGqkkqGqkk',
  '.....kk..kkk'
];
const feet=[
  ['...kck....kck','..kggck...kggck','..kkkkk...kkkkk'],
  ['.kck......kck..kk','kggk.......kgggck','.kcck.......kkkk','..kk'],
  ['....kck..kck','....kgckkggk','.....kk.kcck','.........kk']
];
const ray=[
  '..............kkkkkkk',
  '............kkimmiiNNkk',
  '..........kkimNNeeNNNNikk',
  '...kkkkkkkiNNNeeNNeevkkkik',
  '..keNNNeNNNNeNNNNNNekkgyykk',
  '.kgykkkkiNNeNNNNNNNNekkywk',
  'kywk....kkkkNvRRvvNNNNkkk',
  '.kk.........kRRDDDeRRRkk',
  '.............kCOOOCCkk',
  '............kOYggkkk',
  '............kykkk',
  '............kk'
];
const wings=[
  ['kkk','.kygkk','..kYOOkk','...kOCRRkk','...kCeNNRek','....kCNNNRekk','....kCRRRReNik','....keNNNNeNNik','...keNNNNeNNNNik','..kkNNNNeNNNNNkk','..kkkkkkkkkkkk'],
  ['.kkkkk','..kygOOkkk','....kOCRRRekk','.....kCNNNReNkk','.....kCRRRReNNik','....keNNNNeNNNNik','...kkNNNNeNNNNNkk','...kkkkkkkkkkkk'],
  ['.....kkkkkkkkkk','..kkkNNeNNNNNNik','kyCOOReNNNNNNNkk','.kkkCRReNNNkkk','....kkkkkkk']
];

export function ecosystemModel(kind:'rimebell'|'capling'|'cinderRay'){
  const {group,piece,materials}=pixelRig({...palette,H:'#a5f4ff',V:'#58baee',P:'#c31465'});
  const finish=deathFinish(group);
  let pose:(m:PatrolMonster)=>void;
  if(kind==='rimebell'){
    const bells=[dome,squeeze].map(rows=>piece(rows,-10,11,.02));
    piece(['.g...g','yy..yy','yg..yg'],0,2,.03);
    const curls=tendrils.map(rows=>piece(rows,-10,-1,0));
    pose=m=>{
      const contracting=m.poseTime%2.6<.46;
      bells[0].visible=!contracting;
      bells[1].visible=contracting;
      const frame=contracting ? 1 : m.bellPulse>.55 ? 2 : 0;
      curls.forEach((f,i)=>f.visible=i===frame);
    };
  }else if(kind==='capling'){
    const hat=piece(cap,-11,11,.03),head=piece(face,-8,2,.02);
    const legs=feet.map(rows=>piece(rows,-8,-6,0));
    pose=m=>{
      const frame=m.scurrying ? 1+Math.floor(m.stride*.48)%2 : 0;
      legs.forEach((f,i)=>f.visible=!m.hiding && i===frame);
      hat.position.y=(m.hiding ? 6 : 11+Number(frame===1))/ART_PIXELS;
      head.position.y=(m.hiding ? 0 : 2)/ART_PIXELS;
    };
  }else{
    piece(ray,-16,5,.02);
    piece(['kk','kYk','kOOk','kCeOk','kRReCk','kNNRRek','kkkkkkk'],3,10,0);
    const sails=wings.map(rows=>piece(rows,-11,rows.length+1,.01));
    pose=m=>{
      const beat=Math.floor(m.poseTime*6)%4;
      sails.forEach((f,i)=>f.visible=i===(beat===3?1:beat));
    };
  }
  return {group,update(m:PatrolMonster|null,_time:number){
    group.visible=!!m?.visible;
    if(!m?.visible)return;
    group.position.set(m.x,m.center.y,1.1);
    group.scale.x=m.facing;
    group.rotation.z=m.facing*Math.PI*fallPose(m.collapse);
    pose(m);
    for(const material of materials)material.color.setScalar(1+m.hitFlash*5);
    finish.enemy(m);
  }};
}
