import * as T from 'three';
import { pixelRig } from './forest-enemies.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import { deathFinish, fallPose, topple } from './death-art.ts';
import { MUZZLE_X, MUZZLE_Y } from './cannon.ts';

type Piece=ReturnType<typeof pixelRig>['piece'];
const smooth=T.MathUtils.smoothstep;

function crabRig(piece:Piece) {
  const legs:T.Mesh[]=[];
  for(const side of [-1,1]) for(let i=0;i<3;i++) {
    const leg=piece([
      '....kkkkk','..kkoyooRk','.koooRrrRk','kRRrrkkkRrk','krkkk...kork',
      '........kRrk','.........krk','.........kdk','..........kk'
    ],side*(3+i*4),9,i*.01-.06,1,1);
    leg.scale.x=side;
    legs.push(leg);
  }
  piece([
    '....kk.........kkkkkkkkkk........kk','....kRkk...kkkkooyyyyyyookkk...kkRk',
    '....kRookkkooyyhhhyyyyyyyyoookkoork','..kkkRoooyyyooyyooooooooyyyooyoooRkk',
    '..kRRooyyoRoRoooooRooRoooooyyyooRRrk','...kRooooRRooRRRoRooRooooRooooooRRk',
    '.kkkRoRooRRRRRRRRRRRRRRRRRRRRRRRRrkk','..kRRRRRRRrrRRRRRRRRRRRrrRRRRRRRrrk',
    '...krRRRrrrRRRRRRRRRrrrrrrrrRRRrrk','....krrrrrrrrrrddddddddddrrrrrrrk',
    '.....kkrrrdddcoppyyyyyyppocddrkk','.......kkddccoppccccccpppccddkk',
    '.........kkddccccpppppccddkk','...........kkkkkkkkkkkkkkk'
  ],-18,18,0);
  for(const side of [-1,1]) {
    const eye=piece(['kk','kRkk..kk','kRRRkkork','.kkyyyyk','.kykkwyk','.kokkyyk','..kookk','..kRrk','..krrk'],
      4+side*4,24,.03,4,0);
    eye.scale.x=-side;
  }
  const claws=[-1,1].map(side=>{
    const arm=piece(['..kkkkkkkk','kkoyooRoork','kRRRRrRRrrk','krrddkrrrdk','.kkkkkkkkk'],side*9,13,.045,0,2);
    const claw=piece([
      '...kkkkkk','..koyyyook','.koyhoooRRk','koyoRooRRrk','koooRRRrrrkkk',
      'kRoRRrrRRooooookkk','kRRRrrRyooyyyohhyk','.krrrRRRRooooyykk','..kkrrRRRRRrkkk','....kkkkkkkk'
    ],side*12,12,.06,4,5);
    claw.scale.x=side;
    const jaw=piece([
      '...kkkkkkkk','..koyyyhhyykk','.koyyooooooyykk','koyoRRRrrRoooyyk',
      'kRoRRrkkkkkRooyk','kRRrrk.....kkook','krrrk........krk','.kkk..........kk'
    ],2,1,.02,3,7);
    claw.add(jaw);
    return {arm,claw,jaw,side};
  });
  return (walk:number,t:number,hit:number,time:number,guard:number,enemy:PatrolMonster)=>{
    const fall=fallPose(enemy.collapse);
    const open=smooth(t,0,hit-.16),snap=smooth(t,hit-.09,hit+.01),rest=1-smooth(t,hit+.11,hit+.42);
    legs.forEach((leg,i)=>leg.rotation.z=(i%2 ? 1 : -1)*walk*.35+leg.scale.x*fall*.9);
    for(const {arm,claw,jaw,side} of claws) {
      const attack=side===1 ? rest : 0;
      claw.position.x=side*(12+attack*(snap*12-open*3)-guard*4)/22;
      claw.position.y=(12+attack*(open*5-snap*5)+guard*4+Math.sin(time*4+side)*(1-fall)-fall*2)/22;
      const dx=claw.position.x-arm.position.x,dy=claw.position.y-arm.position.y;
      arm.rotation.z=Math.atan2(dy,dx);
      arm.scale.x=Math.max(.4,Math.hypot(dx,dy)*2.2);
      claw.rotation.z=side*(.14+attack*(open*.46-snap*.65)+guard*.68-fall*.22);
      jaw.rotation.z=(.12+.08*Math.sin(time*5+side)+attack*(open*.61-snap*.89))*(1-fall);
    }
  };
}

const BACKSWING=1.05, FOLLOW_THROUGH=-1.98;

// The bands share the sword's shoulder pivot. Reveal them from the raised
// blade down to the sand, then let the tail catch up during recovery.
function sabreSweep(parent:T.Object3D) {
  const steps=48;
  const bands=[
    {inner:34,outer:40,color:0x74e9ff,opacity:.54},
    {inner:40,outer:42,color:0x205689,opacity:.82},
    {inner:42,outer:44,color:0xfffce1,opacity:1}
  ].map(({inner,outer,color,opacity})=>{
    const geo=new T.RingGeometry(inner/22,outer/22,steps,1,
      Math.PI/2+FOLLOW_THROUGH-.09,BACKSWING-FOLLOW_THROUGH);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
      color,transparent:true,side:T.DoubleSide,depthWrite:false
    }));
    mesh.position.set(1/22,17/22,.055);
    parent.add(mesh);
    return {mesh,opacity};
  });
  return (cut:number,tail:number)=>{
    const start=Math.round((1-cut)*steps),end=Math.round((1-tail)*steps);
    bands.forEach(({mesh,opacity})=>{
      mesh.visible=end>start;
      mesh.geometry.setDrawRange(start*6,(end-start)*6);
      mesh.material.opacity=opacity*(1-tail);
    });
  };
}

function pirateRig(piece:Piece,gunner:boolean) {
  // Striped shirt, sash and brass buckle.
  const shirt=piece([
    '..kkkkkkkkkkk','.kllhhhlllhhlk','krrRRRRpRRRRrrk','klllhhhphhhhhhk',
    'krrRRRpRRRRRRrk','kllhhphhhhhlllk','.krRpRRRRRRRrk','.klphhhhhhhhlk',
    '.kdddddyyyydkk','.kcccccykkycck','.kdddddooyoddk','.ktttvvvvvttvk','kattvkkkkvttttk','kkkkk....kkkkkk'
  ],0,9,0,8,12);
  const scarf=piece(['.....kkkkkk','..kkkRRRrrk','kkRoRrrrkk','krrrkkk','.kkk'],-6,25,-.01,10,1);
  const head=piece([
    '.......kkkkkkkk','......kyooooooyk','kk...kysnnnnnnsyk...kk',
    'kykkkynnnnhhhhnnykkkyk','koyysnnnnhkhkhhnnsyyok','.konnsnnnnhhhhnnnnsok',
    '..kynnnnnnhhhhnnnnyk','...kooyyyyyyyyyyyok','....krRRRooRRRRrrk',
    '....kdddcppppppcck','....kdppdkppkddkk','....kdpcdkkkpkwhk',
    '....kyddckkkppkppk','....kykddddcppcck','.....kkdcdddhhhdk',
    '......kddccddddk','.......kdddcddk','........kkddkk','..........kk'
  ],0,22,.03,11,15);
  if(gunner) {
    for(const side of [-1,1]) piece([
      'kattvk','ktttvk','kttvvk','kvvvvk','kdccdk','kdddk','kddckkk','kdcppcck','kkkkkkkk'
    ],side*4,9,-.03,3);
    const barrel=piece([
      '....kkk.........kkk...kkkk','..kkoyokkkkkkkkkyyokkkoyyk',
      '.kgjyyomjjjjjjjjyyomjjhyok','kjggookgggggggggookgggyook',
      'kggfockfffffffffockfffycck','kfuucckuuuuuuuuucckuuuckdk',
      'knnncdknnnnnnnnncdknnnoddk','.kkkddkkkkkkkkkkddkkkkcddk','....kkk.........kkk...kkkk'
    ],-3,17,.07);
    piece(['.kkkkkkkkkkkkkkkkkkk','kccppppppccppppppcck','kddccccccccccccccddk','kkkkkkkkkkkkkkkkkkkk'],-6,13,.08);
    for(const x of [0,11]) piece([
      '...kkkkk','..kcooock','.kocdddcck','kocdkkkdcck','kcdkyyykdck','kcdkyockdck',
      'kcdkoockdck','kccdkkkddck','.kccdddcdk','..kddcddk','...kkkkk'
    ],x,11,.09,5);
    piece(['kkk','kckk','.kpk','.kckk','..kdk'],-4,20,.075);
    const spark=piece(['...y','..oho','.oywyy','yywwhoy','.ohyo','..y.o'],-4,20,.1,3,3);
    const flash=piece(['....o.....o','....yo..oy','oyyoyhoyy....o','yywhwwhyyyyyo',
      'hwwwwwwwhyyoooo','yywhwwhyyy','ooyoyhyyoyoo','....oy.o','....o'],MUZZLE_X*22,MUZZLE_Y*22-.5,.11,1,4);
    return (_walk:number,t:number,hit:number,time:number,_guard:number,enemy:PatrolMonster)=>{
      const recoil=smooth(t,hit-.01,hit+.04)*(1-smooth(t,hit+.04,hit+.36));
      barrel.position.x=(-3-recoil*5)/22;
      head.rotation.z=enemy.hearts ? .05*Math.sin(time*3)+.26*recoil : -.32*enemy.collapse;
      spark.visible=t>=0 && t<hit;
      spark.scale.setScalar(.6+.65*t/hit+.25*Math.sin(time*39));
      flash.visible=t>=hit && t<hit+.11;
      flash.scale.setScalar(1.34-smooth(t,hit,hit+.11));
    };
  }
  const legs=[-1,1].map(side=>({
    side,
    trousers:piece(['kattvk','ktttvk','kttvvk','kvvvvk','kvvvvk','kkkkkk'],side*3,10,side*.01,3),
    boot:piece(['kdccdk','kdddk','kddckkk','kdcppcck','kkkkkkkk'],side*4,5,side*.01+.005,3)
  }));
  const freeArm=piece(['.kkkkk','klllhk','krRRrk','klllhk','krRrrk','kddck','kcpck','kpppck','kcccdk','.kkkk'],
    -6,18,-.02,3);
  const sleeve=piece(['.kkkkkk','kwhllhkkk','kRRrrpppck','krrdcpccck','khllldddk','.kkkkkkk'],1,17,.05,0,3);
  const sweep=sabreSweep(shirt.parent!);
  // A straight steel fuller, a clipped point and a swept brass knuckle bow.
  const sword=piece([
    '........k','.......kk','......kwk','.....kiwk','....kaiwk','....kaiwk',
    '...ktaiwk','...ktaiwk','...ktaiwk','...ktiwk','...ktiwk','...ktiwk',
    '...ktiwk','...ktiwk','...ktiwk','...ktiwk','...ktiwk','...ktiwk',
    '...kaiwk','...kiwwk','...ktiwk','...ktiwk','...ktiwk','...kttik',
    'kk..kkkk..kk','kykkkkkkkkyk','koyyyhyhyyok','.kkkocckkkoyk',
    '...kddck..kyk','..kppppck.kyk','..kccpcck.kok','..kddcckkkyk',
    '...kddkoyok','...kyookkk','...koyk','....kk'
  ],7,15,.07,5,30);
  const glint=piece(['...i','...w','..iwi','iiwwwii','..iwi','...w','...i'],3,30,.01,3,3);
  sword.add(glint);
  const streak=piece(['......iiiiiiiiiiiiiiwww','...........wwwwwwwwwwwwwwwwwwww',
    '................iiiiiiiiii','....iiiiiiiiii'],0,0,.06,30,2);
  return (_walk:number,t:number,hit:number,time:number,guard:number,enemy:PatrolMonster)=>{
    const move=enemy.sabre!,stab=move.move==='stab';
    const start=hit-move.drive+.035;
    const wind=smooth(t,0,start-.055),drive=smooth(t,start,hit+.035);
    const hold=1-smooth(t,hit+.13,hit+(stab ? .46 : .68));
    const coil=wind-drive,extend=drive*hold;
    const cut=stab ? 0 : smooth(t,start+.035,hit+.052);
    sweep(cut,stab ? 0 : smooth(t,hit-.04,hit+.2));

    // Stride advances by 12 units per tile. The boot on the ground travels
    // back exactly as far as the hips move forward over a half cycle.
    const phase=enemy.stride/12*22/24%1;
    const walking=enemy.ready ? (1-guard)*(1-smooth(t,0,.12)+smooth(t,move.duration-.12,move.duration)) : 0;
    const swing=Math.cos(phase*Math.PI*2)*walking;
    const bob=Math.abs(Math.sin(phase*Math.PI*2))*walking*1.5;
    const hips=9+bob-coil*(stab ? 1.5 : -.8)-extend*2-guard;
    const lean=.08*walking-.19*coil+.31*extend+.1*guard;
    for(const {side,trousers,boot} of legs) {
      const step=(phase+(side<0 ? .5 : 0))%1;
      const lift=Math.max(0,-Math.sin(step*Math.PI*2));
      const foot=step<.5 ? 6-step*24 : -6*Math.cos((step-.5)*Math.PI*2);
      const x=T.MathUtils.lerp(side*(4+extend*4+guard)-coil*2,foot,walking);
      const y=5+lift*3*walking;
      boot.position.set(x/22,y/22,boot.position.z);
      boot.rotation.z=-lift*walking*.34;
      const dx=x-side*3,dy=hips+1-y;
      trousers.position.y=(hips+1)/22;
      trousers.rotation.z=Math.atan2(dx,dy);
      trousers.scale.y=(Math.hypot(dx,dy)+1)/6;
    }
    shirt.position.y=hips/22;
    shirt.rotation.z=-lean;
    head.position.set(lean*13/22,(hips+13)/22,.03);
    head.rotation.z=.035*Math.sin(time*4)-lean*.45;
    scarf.position.set(head.position.x-6/22,head.position.y+3/22,-.01);
    scarf.rotation.z=.14*swing-.32*extend+.07*Math.sin(time*7);
    freeArm.position.set((lean*9-6)/22,(hips+9)/22,-.02);
    freeArm.rotation.z=-.42+swing*.86+.44*coil-extend*.95;

    const readyX=8-swing*2,readyY=hips+6+swing*1.3;
    const readyAngle=-.68+swing*.23;
    let x:number,y:number,angle:number;
    if(stab) {
      // Draw the hilt back, level the point and punch straight through.
      x=-4+drive*23;
      y=24;
      angle=-Math.PI/2+.1;
    } else {
      angle=T.MathUtils.lerp(BACKSWING,FOLLOW_THROUGH,cut);
      x=1-Math.sin(angle)*14;
      y=17+Math.cos(angle)*14;
    }
    const weight=wind*hold;
    sword.position.x=T.MathUtils.lerp(T.MathUtils.lerp(readyX,x,weight),9,guard)/22;
    sword.position.y=T.MathUtils.lerp(T.MathUtils.lerp(readyY,y,weight),16,guard)/22;
    sword.rotation.z=T.MathUtils.lerp(T.MathUtils.lerp(readyAngle,angle,weight),.12,guard);
    if(!enemy.hearts) {
      head.rotation.z=-.26*enemy.collapse;
      scarf.rotation.z=.48*enemy.collapse;
      sword.rotation.z+=enemy.collapse*1.02;
      freeArm.rotation.z=-.42+.69*enemy.collapse;
    }
    glint.visible=t>=start-.12 && t<start+.05;
    glint.scale.setScalar(1.3*Math.sin(Math.PI*T.MathUtils.clamp((t-start+.12)/.17,0,1)));
    streak.visible=stab && drive>.18 && t<hit+.11;
    streak.position.set(sword.position.x+.8,24/22,.06);
    streak.scale.x=drive*(1-smooth(t,hit+.035,hit+.11));
    sleeve.position.set((1+8*lean)/22,(hips+8)/22,.05);
    const dx=sword.position.x-sleeve.position.x,dy=sword.position.y-sleeve.position.y;
    sleeve.rotation.z=Math.atan2(dy,dx);
    sleeve.scale.x=Math.hypot(dx,dy)*2.2;
  };
}

export function islandEnemy(kind:'crab'|'pirate'|'gunner') {
  const {group,body,materials,piece}=pixelRig();
  const pose=kind==='crab' ? crabRig(piece) : pirateRig(piece,kind==='gunner');
  const finish=deathFinish(body);
  // Keep the projectile independent of the facing and defeat of its owner.
  const ball=kind==='gunner' ? piece(['..kkkkk','.kgjjggk','kgwhgfusk','kjhgfuunk','kgffuunnk',
    'kfuuunnnk','kuunnnnnk','.knnnnsk','..kkkkk'],0,0,1.22,4.5,4.5) : null;
  if(ball) group.add(ball);
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number) {
    const shot=enemy?.cannon?.shot;
    if(ball) {
      ball.visible=!!shot;
      if(shot) ball.position.set(shot.x+shot.vx*acc,shot.y+shot.vy*acc,1.22);
    }
    group.visible=!!enemy?.visible || !!shot;
    body.visible=!!enemy?.visible;
    if(!enemy?.visible) return;
    const fallen=fallPose(enemy.collapse);
    const walk=enemy.canAttack && !ball ? Math.sin(enemy.stride*.48) : 0;
    body.position.set(enemy.x,enemy.y+(kind==='crab' ? Math.abs(walk)*.04-.16*fallen : 0),1.04);
    body.scale.set(enemy.facing,1,1);
    body.rotation.z=enemy.facing*enemy.stagger*.58;
    if(!enemy.hearts && kind!=='crab') topple(body,enemy,.78,.42);
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    pose(walk,t,enemy.rules.windup,time,enemy.guardPose,enemy);
    for(const mat of materials) if(mat!==ball?.material) mat.color.setScalar(1+enemy.hitFlash*5);
    finish.enemy(enemy);
  }};
}
