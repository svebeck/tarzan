import * as T from 'three';
import { CAVE_TROLL_SCALE, TROLL_BASH_WINDUP, type PatrolMonster } from './patrol-monster.ts';
import { raiderPart } from './raider-sprites.ts';
import { deathFinish, topple } from './death-art.ts';

export function trollModel(cave=false) {
  const group=new T.Group();
  const body=new T.Group(),head=new T.Group(),clubArm=new T.Group(),offArm=new T.Group();
  group.add(body);
  body.add(head,clubArm,offArm);
  const finish=deathFinish(group);
  const materials:T.MeshBasicMaterial[]=[];
  function piece(...args:Parameters<typeof raiderPart>){
    const mesh=raiderPart(...args);
    materials.push(mesh.material);
    return mesh;
  }
  piece(body,cave?'vest':'iceVest',-.07,.91,.01);
  head.position.set(.19,1.35,.17);
  piece(head,cave?'head':'iceHead',0,0,0);
  clubArm.position.set(.26,1.18,.14);
  offArm.position.set(-.37,1.14,.11);
  for(const arm of [clubArm,offArm])piece(arm,cave?'arm':'iceArm',0,0,0);
  const club=piece(clubArm,cave?'club':'iceClub',0,-.42,-.02);
  const feet=[-.27,.24].map((x,i)=>{
    const leg=new T.Group();
    leg.position.set(x,.59,i?0:-.04);
    group.add(leg);
    piece(leg,'boot',0,0,0);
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
    // The boots are rooted separately so leaning into a strike doesn't
    // drive the front foot through the floor.
    feet[0].rotation.z=-.47*walk-.08*plant;
    feet[1].rotation.z=.47*walk+.10*plant;
    feet[0].position.x=-.27-.06*brace;
    feet[1].position.x=.24+.13*plant+.06*brace;
    clubArm.rotation.z+=.6*collapse;
    head.rotation.z-=.32*collapse;
    for(const material of materials)material.color.setScalar(1+troll.hitFlash*5);
    finish.enemy(troll);
  }};
}
