import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { deathFinish, topple } from './death-art.ts';
import type { PatrolMonster } from './patrol-monster.ts';

type Rig=ReturnType<typeof pixelRig>;

function cactus({piece,body}:Rig) {
  // The flower and eyebrows distinguish a live plant from the scenery.
  piece([
    '........kk...kk','......kkPPk.kPRk','.....kRVPPPkPRVk','.....kPRRyoRRRVk',
    '.....kkVRyyRVkk','....kGBkkRRkkFk','...kBFLLYkkLLFFk','..kBFLYLLFLLYLFk',
    '..kBFLFLBFLFLFLBk','khkBFLLFFLLFLFFBkhk','.kGBFLkFLLLFFkFBGk',
    '..kBFLkkkLFkkkFLk','..kBFBkyykkyykFBk','..kBFBkookkookFBk',
    '..kBFFGkkFFkkGFLk','..kBFLFBGGGGBLFBk','.hkBFLFkkkkkkBFkh',
    '..kBFBLkhkkhkFGBk','..kGBLFkrrrVkLFk','...kBFFBkkkkBFBk',
    '...kGBFLFFFLFBBk','...kBBLFBFLFLBGk','..hkBFLFBFLFLFk',
    '...kGBLFBFLFLBkh','...kGBLFBFLFLBk','...kGBFLBFLFLBk',
    '....kBBFBFFLBGk','....kGBFBFFFBGk','....kGBFBFFFBGk',
    '...kkGBGBBBGBGkk','..kBBGBBGGBGGBFBk','.kGGkkGBBGGkkGGBGk',
    '.kk...kkkkk...kkkk'
  ],-10,33,0);
  const fist=[
    '.....kh...hk','..kh.kLkkkLk','...kkLYYLLLFk..h','..kBLYLLLFLLFkk',
    '.kBFLFLYLFLLFk','.kBFLFFFLFFLFkhk','hkBFFFBBFFFBLk',
    '.kGBBFLFFFLFBk','..kGBFLFBLFBk','...kkGBBGBGk','.....kkkkkk'
  ];
  const back=piece(fist,-11,19,-.02,8,6);
  const stem=piece(['.kkkkkkkkk','kFLLYLLLFk','kBFFFFFFFk','kBGGBBBBBk','.kkkkkkkkk'],4,15,.01,1,2);
  const front=piece(fist,11,17,.03,8,6);
  piece(['kkkkkkkk','kFLFLLFk','kBBFFFBk','kGGBBBGk','.kkkkkk'], -12,14,-.03);
  return (enemy:PatrolMonster,time:number,wind:number,hit:number)=>{
    const brace=enemy.guardPose;
    const sway=Math.sin(time*3+enemy.x);
    body.rotation.z=.042*sway+.15*wind-.16*hit;
    back.position.y=(17-sway*1.6+5*wind-3*hit)/22;
    back.rotation.z=.2+sway*.12;
    const x=11-5*wind+15*hit-4*brace;
    const y=17+sway*1.5+5*wind+2*hit+7*brace;
    front.position.set(x/22,y/22,.03);
    front.rotation.z=-.22-.15*sway+.52*wind-1.28*hit;
    stem.rotation.z=Math.atan2(y-15,x-4);
    stem.scale.x=Math.hypot(x-4,y-15)/8;
  };
}

function mummy({piece,body}:Rig) {
  const leg=['.kkkkkk','.khlhmk','.kmllhk','.khhlmk','.kmmllk','.klhhmk',
    '.klmlhk','.khhllk','.kmmhlkkk','.klhhhhhkk','.kmmllmmbk','..kkkkkkkk'];
  const arm=['..kkkkkk','..khhhlk','..klmmhk','..kllhlk','..khhlmk','..kmlhlk',
    '..khhhlk','..kllmmk','..kmllhk','..khhlmk','..kmmhlk','..klhhmk','..kvvvtk',
    '..ktttak','..kvatak','..kvtktk','..ktkk.k','..kk'];
  const shade=(rows:string[])=>rows.map(row=>row.replaceAll('m','b').replaceAll('l','m').replaceAll('h','l'));
  const legs=[piece(shade(leg),2,12,-.04,4),piece(leg,-3,12,-.01,4)];
  const arms=[piece(shade(arm),4,22,-.03,5,2),piece(arm,-4,21,.04,5,2)];
  piece([
    '..kkkkkkkkkk','..koyyyyyyok','.ktoyyoooyyok','katooyyyyooytk',
    'kltatooiooatlk','kmhlttkykttlhk','.klhhhkkkhhhmk','.kmmlhhllmmhk',
    '..khmmllhhhlk','..klhhhhllmk','..kmmllmhhhk','..kooyyyyook',
    '..kytkaiktyk','..kooyyyyook','..klhhllmmhk','..kmllhhhhlk','...kkkkkkkk'
  ],-7,25,0);
  const head=piece([
    '....kkkkkkkk','..kkhwhhhhlmkk','.khwlhhhllmmhlk','.klmmllhhhhhmlk',
    'khhhhhlmmllhhhlk','kmllhhhhhhllmmhk','klhmmllhhhhhhlkk',
    'kmhhhlkkkkkkkkvk','klmmhkviikviikkk','kmhhhkwiikwiitk','kmmllkttkkttvkk',
    '.klhhllmmlhhhhk','..kmllhhhhhmlk','...khhllmmlllk','....kkmllhhkk','......kkkkk'
  ],1,24,.02,8,13);
  const strip=piece(['kkk.....kkkkkkk','khhkkkkklhhhllk','.kllhhhhlmmkkk','..kkllmmkkk','....kkkk'],
    -4,29,-.02,14,1);
  return (enemy:PatrolMonster,time:number,wind:number,hit:number)=>{
    const brace=enemy.guardPose;
    const phase=enemy.stride*.48;
    const step=enemy.canAttack ? Math.sin(phase) : 0;
    const bob=Math.sin(time*3.1)*.025;
    body.rotation.z=-.065+bob+.19*wind-.29*hit+.065*enemy.collapse;
    head.rotation.z=-.14+step*.08+.18*wind-.13*brace;
    strip.rotation.z=.18*Math.sin(time*6)+.28*hit;
    for(let i=0;i<2;i++) {
      const side=i ? -1 : 1;
      const lift=enemy.canAttack ? Math.max(0,side*Math.cos(phase)) : 0;
      legs[i].rotation.z=side*(step*.33+.4*hit+.21*wind)-.1;
      legs[i].position.y=(12+lift*(i ? 1 : 2))/22;
      arms[i].rotation.z=1.28+side*(.21+step*.1)+bob+1.01*wind+.51*hit+.82*brace-.86*enemy.collapse;
      arms[i].position.x=(side*4+5*hit)/22;
    }
  };
}

export function desertEnemy(kind:'cactus'|'mummy') {
  const rig=pixelRig();
  const {group,materials}=rig;
  const pose=kind==='cactus' ? cactus(rig) : mummy(rig);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const impact=enemy.rules.windup;
    const thrust=T.MathUtils.smoothstep(t,impact-.15,impact);
    const wind=T.MathUtils.smoothstep(t,0,impact-.15)-thrust;
    const hit=thrust*(1-T.MathUtils.smoothstep(t,impact+.1,impact+.48));
    group.position.set(enemy.x,enemy.y,1.04);
    group.scale.set(enemy.facing,1,1);
    group.rotation.z=enemy.facing*enemy.stagger*.65;
    pose(enemy,time,wind,hit);
    if(!enemy.hearts) topple(group,enemy,.76,.38);
    for(const material of materials) material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
