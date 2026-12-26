import {pixelRig} from './forest-enemies.ts';
import {palette} from './pixel-palette.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const ink={...palette,V:'#412059',P:'#7932ac',H:'#f9caff',S:'#ffd00e'};

// The lip of the vent and the projectile origin share the same height.
export function cinderMaw(){
  const {group,piece,materials}=pixelRig(ink);
  const finish=deathFinish(group);
  piece([
    '.......kkkkkkkkkkkkk',
    '....kkkdmmdCeBddmmddkk',
    '...kmmmddekdBgCdNdddBkk',
    '..kMmmmdBkddkCgdkkkCkddk',
    '.kddBCggekkkmmCkkmmdOCmdk',
    '.kdkkgBkMMmmmdgkMmmmddCddkk',
    'kkmmOCdkmmmdBBddkdddddBmmddk',
    'kmdCddkdddddDggkddddkkkdCddk',
    'kddBddkdddddBkkkNNNkNNNdBddk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkk'
  ],-14,-4,0);
  const head=piece([
    '........kk..........kk',
    '......kMk............kMk',
    '.....kMmk.............kmk',
    '....kMmkk...kkkkkkkk..kdmk',
    '....kmmk..kkMMMmmmddkkkdmk',
    '...kdmmdkkMmmmdMmmmmmmkdk',
    '...kddmmdkmmmmddkMMMmmmkk',
    '..kkdddddkkkdddddkkmmmmmdk',
    '.kMmkdddddkkmmmdkkkkkkkkkk',
    '.kmmDkkkkkdmmdCdkeggyykdmk',
    'kmdBCdmmmdmmdBBddkCyykmmk',
    'kdBgCmmmmddBedddmdkkkkddk',
    'kBggBdmddBCBdddmmdmdkkddk',
    'kCdBgBCCeBdddmdddddkkdddk',
    '.kdddgCBdkkdddddddkdddmk',
    '..kddCdkmmmkkdBdddkdddmk',
    '..kkBBkMmmmddkCCBddkddk',
    '...kkCkddddddkddBgBkkk',
    '....kkkkkkkkkkkkkkkkk'
  ],-13,13,.02);
  const vent=piece([
    '...kkkkkk','..kMMmmMmk','.kMmmkkddk','kMmdkBBkkdk',
    'kmdkCBBDkdk','kmdkBDDDkdk','kddkDDDDkdk','kddkBBDdkdk',
    '.kddkBBkdk','..kddkkddk','...kkkkkk'
  ],4,6,.04);
  const core=piece(['..O..','.OgO.','OgygO','gywyg','gywyg','OgygO','.OgO.','..O..'],8,5,.06);
  const embers=[0,1,2].map(()=>piece(['gy','Og'],0,0,.07));
  for(const light of [core,...embers]){
    light.material.transparent=true;
    light.renderOrder=9;
  }
  return {group,update(enemy:PatrolMonster|null,_time:number,acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc;
    const fire=enemy.rules.windup;
    const heat=t<0 ? 0 : t<fire ? t/fire : Math.max(0,1-(t-fire)/.21);
    const kick=t>=fire ? Math.round(3*Math.max(0,1-(t-fire)/.24)) : 0;
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=-enemy.facing*fallPose(enemy.collapse)*1.5;
    head.position.x=(-13-kick)/22;
    vent.position.x=(4-kick)/22;
    core.position.x=(8-kick)/22;
    core.visible=heat>.12;
    for(let i=0;i<embers.length;i++){
      const spark=embers[i],phase=(t*2+i/3)%1;
      spark.visible=t>0 && t<fire && heat>i*.22;
      spark.position.set((9+i*3)/22,(5+Math.round(phase*10))/22,.07);
    }
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    head.material.color.setRGB(1+heat*1.1,1+heat*.32,1).addScalar(enemy.hitFlash*5);
    core.material.color.setScalar(.65+heat*1.6);
    finish.enemy(enemy);
  }};
}

const crystals=[
  '.......kk','......kHQk','.....kWHQPk','..kk.kHQPPk.kk',
  '..kHkkHQPPkkHk','..kWQkQPVPkHPk','..kHQkPPVkQPk','kk.kPkVVkQPVk',
  'kHQkVkkkPPVk','.kPPVVVVVVk','..kkkkkkkk'
];
const jelly=[
  '.......kkkkkkk',
  '.....kkHHQQQQHkk',
  '....kHQQPPPPPHWQk',
  '...kHQPPQPPPPPHQQk',
  '..kHQPPPPPPPPPPPPk',
  '.kHQPPPPPPVkPPVkPPk',
  '.kQPPQPPPPwwPPwwPPk',
  'kHQPPPPPPVwwVVwwVPQk',
  'kQPPPPVVVVppVVppVPQk',
  'kQPPVVVVVVVVVVVVVPQk',
  'kHQPPPPQQPPPPPPQPPQk',
  '.kQQQQQQQQQQQQQQQQk',
  '..kkkkkkkkkkkkkkkk'
];
const frog=[
  '.............kkkkk',
  '...........kkSySSSkk',
  '.......kkkkSykkkkkSSk',
  '.....kkSSkdSkmWWkkSySk',
  '....kSySkdSSkkWkkkSSSyk',
  '...kykkSSSkkkktTTkSSSkk',
  '..kSkdkSSkdkSSkkkSkkwk',
  '.kSgSSSSSkkSSggkkwwpk',
  '.kSkkSSkkSSggkwwppkk',
  'kggddgSkSSkkkpkkkk',
  'kggggggggkppkk',
  '.kkkkkkkkkkk'
];
const hindLeg=['.kkkkkk','kSyySSSk','kSkkggSSk','.kgSSggk','..kTkkk','..kalakk','...kTllak','....kkkk'];
const stretched=['.......kk','......kSgk','.....kSgk','....kSgk','...kSgk','..kTTk','.kalk','kllk','kk'];

export function hoppingWildlife(kind:'dartFrog'|'crystalSlime'){
  const {group,piece,materials}=pixelRig(ink);
  const finish=deathFinish(group);
  const slime=kind==='crystalSlime';
  const body=piece(slime ? jelly : frog,slime ? -10 : -11,6,.03);
  const crown=slime ? piece(crystals,-10,10,.01) : null;
  const haunch=slime ? null : piece(hindLeg,-12,1,.05);
  const kick=slime ? null : piece(stretched,-14,0,.05);
  const arm=slime ? null : piece(['kSkk','kSgk','.kTk','.kalkk','..kllak','...kkk'],2,-1,.05);
  const lip=slime ? piece(['kQPPPQQQQQQQQQQQQPPQk','.kQQQQQQQQQQQQQQQQQk','..kkkkkkkkkkkkkkkkk'],-10,-4,.04) : null;
  return {group,update(enemy:PatrolMonster|null,_time:number,_acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const hop=enemy.hop!,air=hop.airborne && !!enemy.hearts;
    const squat=!air && hop.wait<.16 && enemy.hearts ? 2 : 0;
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*Math.PI*fallPose(enemy.collapse);
    if(crown && lip){
      body.position.y=(air ? 6 : 4)/22;
      crown.position.y=(10-squat+(air ? 1 : 0))/22;
      lip.visible=!!squat;
    }else if(haunch && kick && arm){
      body.position.y=(7-squat+(air ? 1 : 0))/22;
      haunch.visible=!air;
      kick.visible=air;
      arm.position.y=(air ? 2 : -1)/22;
    }
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
