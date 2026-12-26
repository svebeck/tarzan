import {MathUtils} from 'three';
import {pixelRig} from './forest-enemies.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const skin={
  k:'#100b21',s:'#33142f',p:'#69204a',b:'#9a173b',r:'#de2b35',o:'#ff6d32',
  y:'#ffd347',w:'#fff4bb',f:'#b68579',h:'#f4d2a4'
};

export function impModel(){
  const {group,body,materials,piece}=pixelRig(skin);
  const tail=piece([
    '..kk','..kyk','..koyk','..krrbk','..kbkkk','..kbk....kkk',
    '..krk...krbk','..korbkkobsk','...krrrrpsk','....kbbpsk','.....kkkk'
  ],-3,6,-.04,11,6);
  const wing=piece([
    'kk.........','krkk.......','kbrbkk.....','ksprrrkk...',
    '.ksppbrbk..','.kpsspprbk.','..kksssprkk','....kksppsk','......kkskk'
  ],-2,12,-.03,10,7);
  const feet=[-1,1].map(side=>piece([
    '.kkkk','krrrbk','kbrrbk','.kpbsk','..kpskkk','..krbfhk','..kkkkkk'
  ],side*3,7,side*.01,3));
  piece([
    '...kkkkkk','..krrroork','.krrbryyok','kbrbsoork','kbbpsyook',
    '.kbpsork','.kbrbbpk','..kbbpsk','..kkkkkk'
  ],-5,13,0);
  const head=piece([
    'kk..........kk',
    'ksk...kk...ksk',
    'kfsk.krok.kfsk',
    '.ksbkrrokkbsk',
    '.kbboroorobbk',
    '.krroorrrooork',
    'krbbkkorrkkbrk',
    '.kskyykkkyykk',
    '.kbrkkrrrkkbk',
    '..krorkkkkrk',
    '..kbrkwkwkwk',
    '...kbksrrok',
    '...kbbrrbk',
    '....kkkkk'
  ],1,15,.04,7,9);
  const claw=piece([
    '.......kk..k','..kkkk.kwhkhk','.koorrbkhkhk','krrbbbrbbffhk',
    'kbbppskbrbkk','..kkkk.ksk','.......kk'
  ],-3,10,.06,2,3);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const t=enemy.attackTime===null?-1:enemy.attackTime+acc*enemy.attackRate;
    const hit=enemy.rules.windup;
    const wind=MathUtils.smoothstep(t,0,hit-.18);
    const slash=MathUtils.smoothstep(t,hit-.18,hit+.04);
    const recover=1-MathUtils.smoothstep(t,hit+.08,hit+.42);
    const spring=Math.sin(Math.PI*slash);
    const fall=fallPose(enemy.collapse);
    const gait=enemy.canAttack || enemy.retreating ? Math.sin(enemy.stride*.68) : 0;
    group.position.set(enemy.x,enemy.y,1.08);
    group.scale.x=enemy.facing;
    body.rotation.z=.14*(wind-slash)-.24*spring+.65*enemy.stagger-1.42*fall;
    body.position.y=(Math.abs(gait)-2*(wind-slash)+4*spring+4*fall)/22;
    head.rotation.z=.08*Math.sin(time*5)+.27*(wind-slash);
    claw.rotation.z=(1.74*wind-2.17*slash)*recover+.8*enemy.guardPose;
    claw.position.x=(-3+10*slash*recover)/22;
    tail.rotation.z=.2*Math.sin(time*7)-.45*spring;
    wing.rotation.z=.16*Math.sin(time*12)+.54*(wind-slash)-.62*spring;
    feet[0].rotation.z=-.66*gait-.8*spring;
    feet[1].rotation.z=.66*gait+.8*spring;
    for(const material of materials)material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
