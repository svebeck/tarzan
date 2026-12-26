import type {BossIntro} from './boss-intro.ts';
import {beastPart,PHARAOH_SCALE} from './beast-sprites.ts';
import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { deathFinish, topple } from './death-art.ts';
import type { PatrolMonster } from './patrol-monster.ts';

type Rig=ReturnType<typeof pixelRig>;

function cactus({piece,body}:Rig) {
  // The flower and eyebrows distinguish a live plant from the scenery.
  piece([
    '.......kk..kk',
    '.....kkPPkkPRk',
    '....kRReeRPRRk..kk',
    '....krReeyRoRkkRrk',
    '.....krRoyoRRRrrk',
    '.....kkrrRRrrkkk',
    '...kkFLYLYLLLFkk',
    '..kFLYLFLFLFLFLFk',
    '.kBFLFFLFFFBFLFBk',
    'kYkFFBBFBBFFBFkYk',
    '.kFFLFGGGFLGGGBk',
    '.kFLFFkyykGkyykk',
    '.kBLLGkhykkkhykFk',
    '.kBFFGkkkkGkkkGBk',
    'kkFLFFBBFBFBBFLFk',
    'kYkFFkkkkkkkkkkGk',
    '.kBFFkYkkYkkYkGBk',
    '.kBFFGkYYkYYkGFBk',
    '.kGBFBBkkkkkBFLBk',
    '..kFFLFFFLFFFLFBk',
    '.kGFLLFBFLFBFLFBk',
    '.kBFLFFBFLFBFLFBk',
    'kYkFLFFBFLFBFLFkYk',
    '.kGFLFFBFYFBFLFBk',
    '.kBFLYFBFLFFFLFBk',
    '.kGBLFFBFLFBFLBGk',
    '.kGFLFFBFLFBFLBGk',
    '..kBFFFBBFFBFFBGk',
    '..kGBBGGBGGBBBGk',
    '...kkGBBGGGBGkk',
    '....kGGGkkGGGk',
    '...kGBGk..kGBGk',
    '...kkkkk..kkkkk'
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
    front.material.color.r+=wind*1.6;
    front.material.color.g+=wind*.35;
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

function mummy({piece,body,materials}:Rig,pharaoh:boolean) {
  const leg=['.kkkkkk','.khlhmk','.kmllhk','.khhlmk','.kmmllk','.klhhmk',
    '.klmlhk','.khhllk','.kmmhlkkk','.klhhhhhkk','.kmmllmmbk','..kkkkkkkk'];
  const arm=['..kkkkkk','..khhhlk','..klmmhk','..kllhlk','..khhlmk','..kmlhlk',
    '..khhhlk','..kllmmk','..kmllhk','..khhlmk','..kmmhlk','..klhhmk','..kvvvtk',
    '..ktttak','..kvatak','..kvtktk','..ktkk.k','..kk'];
  const shade=(rows:string[])=>rows.map(row=>row.replaceAll('m','b').replaceAll('l','m').replaceAll('h','l'));
  const legs=[piece(shade(leg),2,12,-.04,4),piece(leg,-3,12,-.01,4)];
  const arms=[piece(shade(arm),4,22,-.03,5,2),piece(arm,-4,21,.04,5,2)];
  if(pharaoh){
    const wraps=beastPart('wraps',0,27,0);
    body.add(wraps);
    materials.push(wraps.material);
  } else piece([
    '..kkkkkkkkkk','..koyyyyyyok','.ktoyyoooyyok','katooyyyyooytk',
    'kltatooiooatlk','kmhlttkykttlhk','.klhhhkkkhhhmk','.kmmlhhllmmhk',
    '..khmmllhhhlk','..klhhhhllmk','..kmmllmhhhk','..kooyyyyook',
    '..kytkaiktyk','..kooyyyyook','..klhhllmmhk','..kmllhhhhlk','...kkkkkkkk'
  ],-7,25,0);
  const head=pharaoh ? beastPart('crown',1,25,.03) : piece([
    '......kkkkkk',
    '....kkhwwhhhkk',
    '...khhhllllllhk',
    '..khllmmmlllhhlk',
    '.klllhlhhwwwhhlk',
    'kmlhwwwllllmmmkk',
    'klhlmmllmmkkkkkk',
    'kmlmkkkkkkkiiwkk',
    '.klkkwiiikkkikk',
    '.klmkkkkkkkllhk',
    '.kllhhlmlllhhlk',
    '..klllhlhhlmmk',
    '...kmllllllhhk',
    '....klhhhhhllk',
    '.....kmlmmllk',
    '......kkkkkk'
  ],1,24,.02,8,13);
  if(pharaoh){
    body.add(head);
    materials.push(head.material);
  }
  const strip=piece(['kkk.....kkkkkkk','khhkkkkklhhhllk','.kllhhhhlmmkkk','..kkllmmkkk','....kkkk'],
    -4,29,-.02,14,1);
  return (enemy:PatrolMonster,time:number,wind:number,hit:number)=>{
    const brace=enemy.guardPose;
    const reach=pharaoh && enemy.attackPhase===2 ? wind : 0;
    const phase=enemy.stride*.48;
    const step=enemy.canAttack ? Math.sin(phase) : 0;
    const bob=Math.sin(time*3.1)*.025;
    body.rotation.z=-.065+bob+.19*wind-.29*hit+.065*enemy.collapse+.14*reach;
    head.rotation.z=(pharaoh ? .03 : -.14)+step*.08+.18*wind-.13*brace;
    head.position.y=((pharaoh ? (enemy.opening ? 23 : 25) : 24)+.42*Math.sin(time*3.1)+wind-hit)/22;
    strip.rotation.z=.18*Math.sin(time*6)+.28*hit;
    for(let i=0;i<2;i++) {
      const side=i ? -1 : 1;
      const lift=enemy.canAttack ? Math.max(0,side*Math.cos(phase)) : 0;
      legs[i].rotation.z=side*(step*.33+.4*hit+.21*wind)-.1;
      legs[i].position.y=(12+lift*(i ? 1 : 2))/22;
      arms[i].rotation.z=1.28+side*(.21+step*.1)+bob+1.01*wind+.51*hit+.82*brace-.86*enemy.collapse;
      if(pharaoh){
        // Draw both hands overhead, then reach with the near hand first.
        arms[i].rotation.z+=side*(.41+.24*wind)-.34*hit+.54*reach-(enemy.opening ? .88 : 0);
        arms[i].material.color.r+=reach*2;
        arms[i].material.color.g+=reach*.75;
        arms[i].position.y=(21+1.8*wind+side*Math.sin(time*3.1))/22;
      }
      arms[i].position.x=(side*4+5*hit)/22;
    }
  };
}

function scorpion({piece,body}:Rig) {
  const legs=[-9,-4,1,6].map(x=>piece([
    '...kkk','..kock','.kcckk','kcdkk','kdkk','kk'
  ],x,6,.02,5,0));
  // The hooked barb and the last joint travel together. The tail unwinds
  // from behind the carapace, then folds forward over the claws.
  const tail=Array.from({length:7},(_,i)=>piece([
    '..kkk.','.kyock','koccdk','kcddsk','.kdsk.','..kk..'
  ],0,0,-.08+i*.009,3,3));
  const barb=piece([
    '.kkkkkk',
    'kRyoyookk',
    'kRRoRRRook',
    '.krRrrrRok',
    '..kkk..kRk',
    '.......krk',
    '........k'
  ],0,0,.08,2,2);
  piece([
    '.....kkkkkk..kkkk',
    '...kkoyyyookkoyyokk',
    '.kkoyoocccoookkkookk',
    'koyoccccooockReykoyk',
    'koccddcccccokRokkock',
    'kccdddddddcookkkcck',
    '.kkdkkdddkkccddkkk',
    '...k..kkk..kkkk'
  ],-12,11,0);
  const claws=[-1,1].map(side=>piece([
    '........kkkkk','......kkypook','....kkoocdkk','kkkkoocddk..k',
    'kdcocddkk.kyk','.kkddcckkkok','...kkddddkk','.....kkkk'
  ],6,5,side*.05,1,4));
  return (enemy:PatrolMonster,time:number,wind:number,hit:number)=>{
    const gait=enemy.canAttack?Math.sin(enemy.stride):0;
    body.position.y=(Math.abs(gait)*.6-wind)/22;
    legs.forEach((leg,i)=>leg.rotation.z=gait*(i%2?.54:-.54));
    claws.forEach((claw,i)=>{
      claw.rotation.z=(i?-.08:.36)+wind*.38-hit*.2;
      claw.position.x=(5+3*hit+2*i)/22;
    });
    let x=-11,y=7;
    const sway=.09*Math.sin(time*4);
    tail.forEach((part,i)=>{
      const a=T.MathUtils.lerp(2.52-i*.44+sway+wind*.22,1.08-i*.29,hit);
      const length=4.8+.76*hit;
      x+=Math.cos(a)*length;y+=Math.sin(a)*length;
      part.position.set(x/22,y/22,part.position.z);
      part.rotation.z=a;
      part.scale.x=1+.22*hit;
    });
    barb.position.x=x/22;barb.position.y=y/22;
    barb.rotation.z=.25+wind*.36-hit*.72;
    barb.scale.setScalar(1+wind*.55);
    barb.material.color.r+=wind*2;
    barb.material.color.g+=wind*.9;
  };
}

export function desertEnemy(kind:'cactus'|'mummy'|'scorpion',pharaoh=false) {
  const rig=pixelRig();
  const {group,materials}=rig;
  const pose=kind==='scorpion' ? scorpion(rig) : kind==='cactus' ? cactus(rig) : mummy(rig,pharaoh);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number,intro?:BossIntro) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    const impact=enemy.rules.windup;
    const thrust=T.MathUtils.smoothstep(t,impact-.15,impact);
    const wind=T.MathUtils.smoothstep(t,0,impact-.15)-thrust;
    const hit=thrust*(1-T.MathUtils.smoothstep(t,impact+.1,impact+.48));
    group.position.set(enemy.x,enemy.y+(intro ? .86*intro.pose : 0),1.04);
    const size=pharaoh ? PHARAOH_SCALE : 1;
    group.scale.set(enemy.facing*size,size,1);
    group.rotation.z=enemy.facing*enemy.stagger*.65;
    if(!enemy.hearts) {
      if(kind==='scorpion') topple(group,enemy,.38,.16);
      else topple(group,enemy,.76,.38);
    }
    for(const material of materials) material.color.setScalar(1+enemy.hitFlash*5);
    pose(enemy,time,intro?.pose ?? wind,hit);
    finish.enemy(enemy);
  }};
}
