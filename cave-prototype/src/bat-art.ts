import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import { deathFinish, fallPose } from './death-art.ts';
import type { PatrolMonster } from './patrol-monster.ts';

const frost={k:'#081436',s:'#2657a3',b:'#408aca',m:'#89dfef',l:'#e2fbff',h:'#caf4ff',
  w:'#ffffff',r:'#69d2ed',V:'#a2ecff',P:'#ffffff',d:'#3883c9',o:'#ff8a2c',y:'#ffed65'};

const ember={k:'#10091f',s:'#331331',b:'#653451',m:'#b14747',l:'#ffc25a',h:'#f7d8ac',
  w:'#fff5da',r:'#ed4320',V:'#ad1635',P:'#ff9131',d:'#700c2d',o:'#ffbd11',y:'#fffdb9'};

export function batModel(icy=false,infernal=false) {
  const {group,body,materials,piece}=pixelRig(infernal ? ember : icy ? frost : undefined);
  const wings=[-1,1].map(side=>{
    const wing=piece([
      '.........kkk','.......kkllmkk','.....kkmmsssbmk','....kmsssVPPVsbk',
      '...kmsVVrVVVVVsbk','..kmsVrVVVrrVVVsk','kksbVrVVrrdsrVVVsk',
      'ksbVrVrrddsksrdVsk','ksVrrddsssk.ksrdsk','ksrddkkkssk..kssdsk',
      'ksdkk...kkk...kkkkk','kkk.......k.......kk',infernal?'.h........y.......h':'.k'
    ],side*3,8,-.01,1,7);
    wing.scale.x=side;
    return {wing,side};
  });
  const face=piece([
    ...(infernal ? ['khk......khk','kwhk....khwk','kbwhk..khwbk','ksbbkkkkbbsk'] :
      ['k..........k','kbk......kbk','kmVk....kVmk','ksVbkkkkbVsk']),
    '.ksbmmmmbsk','.kbbssssbbk','.kskssssksk',
    '.ksoykkyosk','.kkyyssyykk','..kssrrssk','..kkwhhwkk',
    '...kwrrwk','...ksddsk','...kssssk','...kksskk','..kk.kk.kk'
  ],-6,16,.035);
  const finish=deathFinish(group);
  return {group,update(enemy:PatrolMonster|null,time:number,_acc:number) {
    group.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const flight=enemy.ceiling;
    const folded=flight?.folded ?? 0;
    const fall=fallPose(enemy.collapse);
    const dive=flight?.phase==='dive';
    const beat=Math.sin(time*(dive ? 32 : 23)+enemy.x*.35)*(1-folded)*(1-fall);
    group.position.set(enemy.x,enemy.y+.34+.29*folded+.04*beat,1.08);
    body.position.y=-.34;
    // The bright eyes peek through the wings before the dive.
    face.position.z=flight?.phase==='wake' ? .085 : .035;
    face.rotation.z=dive ? -.17*enemy.facing : .045*beat;
    group.rotation.z=enemy.facing*(Math.PI*folded+(dive ? -.22 : 0)+1.55*fall);
    for(const {wing,side} of wings) {
      wing.rotation.z=side*(beat*.85-1.42*folded-.88*fall);
      wing.scale.x=side*(1-.64*folded-.48*fall);
      wing.scale.y=1-.18*Math.max(0,beat);
      wing.position.z=folded>.65 ? .06 : -.01;
    }
    for(const material of materials) material.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
