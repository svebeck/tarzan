import {pixelRig} from './forest-enemies.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const ink={k:'#130e2f',s:'#2d1f58',v:'#6744aa',b:'#2885c5',c:'#4eeaff',
  w:'#edffff',a:'#ff9129',y:'#ffed4b'};

export function eelModel(){
  const {group,piece,materials}=pixelRig(ink);
  const tail=piece([
    'kk','kck.....kk','.kbk..kkcbk','..kbkkbvvvk',
    '...kkyyyysk','...kssvbcck','..kvkkcckk','.kk..kkk'
  ],-19,4,0);
  const scales=[
    [
    '..kyk',
    '.kayakkk',
    'kbbvsvvk',
    'kccwccbk',
    'ksvvscck',
    'kbvssvbk',
    '.kkkkkk'
  ],
    [
    '...kk',
    '..kykk',
    '.kayyak',
    'kvvsvbbk',
    'kbbvscck',
    'kcccwcsk',
    'kbvsbvvk',
    '.kvvkkk',
    '..kk'
  ],
    [
    '..kkk',
    '.kyyak',
    'kayyyakk',
    'kbvsvvsk',
    'kcccbsvk',
    'kssvccck',
    'kbbvsvbk',
    '.kkkkkk'
  ]
  ].map((rows,i)=>piece(rows,-11+i*6,4,.01*(i+1)));
  piece([
    '..kkk',
    '.kyyakk',
    'kbybbbbbkk',
    'kbbbvkkvvkk',
    'kvvskywksvbk',
    'kccvkyyksvsk',
    'ksccskkvkkk',
    'ksvcckkwkwk',
    'kbbbcwkkkk',
    'kccbbcccbk',
    '.kkkkkkkk'
  ],6,6,.05);
  const sparks=[piece(['..cw','.cw','cwcc','..cw','.wc'],10,11,.06),
    piece(['.wc','cwcc','..cw','.wc'], -7,-5,.06)];
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,_acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const fall=fallPose(enemy.collapse);
    const phase=enemy.stride*.39+time*2;
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*Math.PI*fall;
    // Send a travelling wave from the gills towards the narrow tail.
    scales.forEach((plate,i)=>{
      plate.position.y=(4+Math.round((1-fall)*(2-i*.6)*Math.sin(phase+i*.95)))/22;
    });
    tail.position.y=(4+Math.round((1-fall)*3*Math.sin(phase-.85)))/22;
    sparks.forEach((spark,i)=>spark.visible=!!enemy.hearts && (time+i*.17+enemy.arenaLeft)%1.3<.13);
    for(const material of materials)material.color.setScalar(1.35+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}

export function shockArcs(){
  const {group,piece}=pixelRig(ink);
  const bolt=['.....cc','....cwc','...cwwc','..cwwc','.cwwc','cwwccc',
    'cwwwwwc','.cccwwc','...cwc','..cwc','.cwc','cc'];
  const arcs=[-1,1].map(side=>piece(bolt,side*13,0,0,3,6));
  const spark=piece(['..c..','..w..','cwwwc','..w..','..c..'],0,0,0,2,2);
  return {group,update(x:number,y:number,ticks:number){
    group.visible=ticks>0;
    if(!group.visible)return;
    group.position.set(x,y,1.85);
    const phase=Math.floor(ticks/3);
    const side=phase%2 ? 1 : -1;
    arcs.forEach((arc,i)=>{
      arc.scale.x=side;
      arc.position.y=side*(i ? 1 : -1)*(5+phase%3*3)/22;
    });
    spark.position.set(side*(phase%3-1)*.34,side*.88,0);
  }};
}
