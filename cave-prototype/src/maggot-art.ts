import {pixelRig} from './forest-enemies.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const shell={
  k:'#1b1028',s:'#4f2643',p:'#99505b',a:'#e48a65',o:'#ffbe72',
  r:'#b92140',f:'#ff5032',y:'#ffed65',w:'#fff4ce',h:'#efdf9b',
  m:'#b89974',b:'#75515c'
};

export function maggotModel(){
  const {group,piece,materials}=pixelRig(shell);
  const tail=piece([
    '.kk','.kyk','.kffkk','..krrkkk',
    '.kkhhhhmk','kwhwmmhbk','khhmbbbsk',
    'kmmppbssk','.ksspssk','..kkakkk','...kk'
  ],-12,5,0);
  const plates=[-8,-3,2].map((x,i)=>piece([
    '..kk','..kyk','..kofk','..kfrk','..krrsk',
    '.kkhhkk','kwwhwhmk','kwhhhhbk','khhmmmbk',
    'khmmbbsk','kmbppssk','.kspssk','.kkakk','..kk'
  ],x,8,.01*(i+1)));
  const jaws=piece([
    '...kkkk','..kaoookk','.koohhaark','kaarkkkark',
    'kprkywkrsk','kspkkkrssk.k','kbspsskkkkwk',
    '.ksskwwkwwk','..kkksrrkk','...kakkk','...kk'
  ],4,5,.05);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,_time:number,_acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const fall=fallPose(enemy.collapse);
    const wave=(phase:number)=>Math.round(Math.sin(enemy.stride-phase)*(1-fall));
    group.position.set(enemy.x,enemy.center.y,1.08);
    group.rotation.z=(enemy.crawler?.angle ?? 0)+Math.PI*fall;
    tail.position.x=(-12+wave(0))/22;
    plates.forEach((plate,i)=>{
      plate.position.x=(-8+i*5+wave(i+1))/22;
      plate.position.y=(8+Math.max(0,wave(i+2)))/22;
    });
    jaws.position.x=(4+wave(4))/22;
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
