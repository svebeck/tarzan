import {pixelRig} from './forest-enemies.ts';
import {deathFinish,fallPose} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';

const palette={
  k:'#170d25',s:'#40203d',p:'#86344b',r:'#df3020',o:'#ff7a19',y:'#ffdb44',
  w:'#fff8ca',b:'#574073',v:'#9475be',l:'#eacbff',a:'#ffab61'
};

export function lavaFlyModel(){
  const {group,piece,materials}=pixelRig(palette);
  const far=piece([
    '....kkkk',
    '..kkwwak',
    '.kwyaapk',
    'kyaappk',
    'kappkk',
    'kpkk',
    'kk'
  ],2,3,0,1,6);
  const body=piece([
    '..............k..k',
    '.............k..k',
    '....kkkk.kkkk.kk',
    '..kroyykkbsbskkkk',
    '.koywwyorkbskoyyyk',
    'koyyyoorrskkoywwyk',
    'krryorkrpskkoyyyok',
    '.kkoorkpsbskkrrrk',
    '...krkkkssskkkkkak',
    '....kk.kkskk..k.kk',
    '......k.k..k..k',
    '.....k..k...k..k'
  ],-10,8,.01);
  const near=piece([
    '.kkkkk',
    'kwwwwykk',
    'kwyaaayyk',
    '.kyaooaaak',
    '..kkppooaak',
    '....kkkpooak',
    '.......kkkpk',
    '..........kk'
  ],0,3,.02,11,7);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,_acc:number){
    group.visible=!!enemy?.visible;
    if(!enemy?.visible)return;
    const fall=fallPose(enemy.collapse);
    const beat=Math.sin(time*42+enemy.arenaLeft)*(1-fall);
    group.position.set(enemy.x,enemy.center.y,1.1);
    group.scale.x=enemy.facing;
    group.rotation.z=enemy.facing*(.06*beat+Math.PI*fall);
    near.rotation.z=.62*beat;
    far.rotation.z=-.49*beat;
    body.position.y=(8+Math.round(.7*beat))/22;
    for(const material of materials)material.color.setScalar(1.3+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
