import * as T from 'three';
import { CAVE_TROLL_SCALE, TROLL_BASH_WINDUP, type PatrolMonster } from './patrol-monster.ts';
import { deathFinish, topple } from './death-art.ts';

export function trollModel(cave=false) {
  const group=new T.Group();
  const body=new T.Group(),head=new T.Group(),clubArm=new T.Group(),offArm=new T.Group();
  group.add(body);
  body.add(head,clubArm,offArm);
  const rock=new T.IcosahedronGeometry(.5,0),box=new T.BoxGeometry(1,1,1);
  const tusk=new T.ConeGeometry(.5,1,5),wood=new T.CylinderGeometry(.39,.5,1,6);
  const finishes=new Map<T.MeshStandardMaterial,T.Color>();
  const finish=deathFinish(group),flash=new T.Color(0xffe6cc);
  function part(parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry=rock) {
    const material=new T.MeshStandardMaterial({color,roughness:.92,flatShading:true});
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    finishes.set(material,material.color.clone());
    return mesh;
  }

  const fur=cave ? 0x757358 : 0xc6d8dd,shade=cave ? 0x575146 : 0x9eafb8,skin=cave ? 0x687541 : 0x54747f;
  part(body,shade,-.07,.91,0,1.35,1.24,.92);
  part(body,fur,-.09,1.17,.03,1.45,.81,1.01);
  part(body,0x354651,-.06,.65,.16,.95,.18,.74,box);
  part(body,0xa08d5b,.03,.65,.55,.24,.17,.08,box);
  head.position.set(.19,1.35,.17);
  part(head,fur,-.09,.06,-.07,.88,.79,.78);
  part(head,skin,.18,.04,.16,.70,.61,.66);
  part(head,0x293d45,.35,-.10,.36,.33,.13,.23);
  for(const z of [.29,.50]) part(head,0xf1dfae,.39,-.07,z,.12,.19,.12,tusk);
  part(head,0xfcc46b,.24,.13,.45,.26,.12,.05,box);
  part(head,0x354851,.25,.19,.47,.30,.095,.07,box).rotation.z=-.29;
  part(head,skin,.44,.03,.31,.30,.24,.31);
  for(const [x,y,z] of [[-.36,1.36,.40],[-.47,1.17,.37],[-.21,1.35,.48]]) {
    part(body,cave ? 0x90946c : 0xe3edf0,x,y,z,.27,.25,.18,tusk).rotation.z=Math.PI+.30;
  }

  clubArm.position.set(.26,1.18,.43);
  offArm.position.set(-.37,1.14,-.27);
  for(const arm of [clubArm,offArm]) {
    part(arm,fur,0,-.17,0,.40,.51,.44);
    part(arm,skin,0,-.40,0,.34,.30,.32);
  }
  const club=new T.Group();clubArm.add(club);
  club.position.set(.06,-.42,.09);
  club.scale.y=1.22;
  part(club,0x614936,0,.43,0,.15,1.05,.17,wood);
  part(club,0x725947,0,.90,0,.39,.57,.35,wood);
  for(const y of [.70,1.03]) part(club,cave ? 0x615347 : 0xa1b4bb,0,y,0,.40,.095,.38,wood);

  const feet=[-.27,.24].map((x,i)=>{
    const leg=new T.Group();leg.position.set(x,.59,i ? .22 : -.12);body.add(leg);
    part(leg,shade,0,-.13,0,.42,.51,.40);
    part(leg,skin,.07,-.44,.02,.54,.27,.48);
    return leg;
  });

  return {group,update(troll:PatrolMonster|null,time:number,acc:number) {
    group.visible=!!troll?.visible;
    if(!troll?.visible) return;
    const collapse=T.MathUtils.smoothstep(troll.collapse,.03,.92);
    const scale=cave ? CAVE_TROLL_SCALE : 1;
    const attack=troll.attackTime;
    const swing=attack===null ? 0 : attack+acc*troll.attackRate;
    const brace=troll.guardPose;
    const raise=T.MathUtils.smoothstep(swing,0,TROLL_BASH_WINDUP-.12);
    const strike=T.MathUtils.smoothstep(swing,TROLL_BASH_WINDUP-.12,TROLL_BASH_WINDUP+.035);
    const recover=T.MathUtils.smoothstep(swing,TROLL_BASH_WINDUP+.08,1.09);
    const walk=troll.canAttack ? Math.sin(troll.stride*.66) : 0;
    group.position.set(troll.x,troll.y,1.04);
    group.scale.set(troll.facing*scale,scale,scale);
    group.rotation.z=troll.facing*.42*troll.stagger;
    if(!troll.hearts) topple(group,troll,.85*scale,.52*scale);
    const plant=strike*(1-recover);
    body.position.y=.024*Math.sin(time*3)*(1-collapse)+.046*Math.abs(walk)-.14*plant-.11*brace;
    body.rotation.z=.23*(raise-strike)-.28*plant+.09*brace;
    // Plant the club upright in front of the face and tuck the chin behind it.
    clubArm.rotation.z=T.MathUtils.lerp(.15+.22*walk+(2.65*raise-2.91*strike)*(1-recover),1.04,brace);
    club.rotation.z=T.MathUtils.lerp(-1.85+.52*plant,-1.23,brace);
    offArm.rotation.z=.12-.39*walk+(.79*raise-.44*strike)*(1-recover)+1.15*brace;
    head.rotation.z=-.15*(raise-strike)+.18*plant-.28*brace;
    feet[0].rotation.z=-.47*walk-.24*plant-.18*brace;
    feet[1].rotation.z=.47*walk+.34*plant+.20*brace;
    clubArm.rotation.z+=.6*collapse;
    head.rotation.z-=.32*collapse;
    for(const [material,color] of finishes) material.color.copy(color).lerp(flash,troll.hitFlash*.86);
    finish.enemy(troll);
  }};
}
