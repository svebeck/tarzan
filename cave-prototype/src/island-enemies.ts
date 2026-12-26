import type {BossIntro} from './boss-intro.ts';
import * as T from 'three';
import { captainSprites, MACAW_SIZE, type CaptainSprites } from './captain-sprites.ts';
import { pixelRig } from './forest-enemies.ts';
import { swordSweep } from './sword-sweep.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import { deathFinish, fallPose, topple } from './death-art.ts';
import { MUZZLE_X, MUZZLE_Y } from './cannon.ts';
import { FUSE, PISTOL_HEIGHT, PISTOL_REACH, CAPTAIN_SIZE } from './captain.ts';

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
    '........kkkkkkkkkkkk',
    '....kkkkoyyyyyyyyyyokkkk',
    '..kkoyyhhyyyyyoyyyhhyyyokk',
    '.koyyhyyyoooooooooooyyyhyokk',
    'koyyyoooRRRRReeeeRRRRooooyyokk',
    'koyooRReeRRRrrrrrrRRRRRReooooyokk',
    'koRReRRrrrrrrrrrrrrrrrrrRRRReRRRook',
    'kRRrrrRReeRrrkkkkkkrrrReeRRrrrrRRRk',
    '.krrrrrrRRrrkwhhwhhkrrrRRrrrrrrrrk',
    '..kkrrrrrrrdkkkkkkkdddrrrrrrrrrkk',
    '....kkkddrooyyyhhyyyoorddddkkk',
    '.......kkkpooooooooopppkkkk',
    '..........kkkkkkkkkkkk'
  ],-18,18,0);
  piece(['..ww..ww..','whhhwwhhhw','hyyyyyyyyh'], -5,19,.025);
  for(const side of [-1,1]) {
    const eye=piece(['kk','kRkk..kk','kRRRkkork','.kkyyyyk','.kykkwyk','.kokkyyk','..kookk','..kRrk','..krrk'],
      4+side*4,24,.03,4,0);
    eye.scale.x=-side;
  }
  const claws=[-1,1].map(side=>{
    const arm=piece(['..kkkkkkkk','kkoyooRoork','kRRRRrRRrrk','krrddkrrrdk','.kkkkkkkkk'],side*9,13,.045,0,2);
    const claw=piece([
    '........kkkkkkkkk',
    '......kkoyyyyyyok',
    '....kkoyyhhhyook',
    '...koyyyoookkkk',
    '..koyooRrrk',
    '.koyooRrrk',
    'kyoRoRrrrk',
    'koyRRRrrrk',
    'kRRRrrddk',
    'krrrddkk',
    '.kkkkk'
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

function macaw(piece:Piece,group:T.Group,sprite:CaptainSprites,coat:T.Mesh) {
  const bird=sprite('bird',0,0,1.21);
  group.add(bird);
  const wing=piece(['........kkk','.....kkkRRk','..kkkLLFyRk','kkiaaFLFyk','kitaaattk','kkatttkk','..kkkk'],0,0,.01,10,2);
  bird.add(wing);
  const spread=piece([
    'kk....kk........','kik..kik..kk....','katk.kaikkik....','.kiakktakatk.kk.',
    '.ktaiaiaaakkkik.','..kattatatkaak..','..kitttttaaak.kk','...kaattataakkik',
    '....kyaaataaakk.','....kyyooyyak...','.....koRRooyk...','......krRrRrk...',
    '.......krrrRk...','........kkk.....'
  ],1,1,.03,12,12);
  spread.name='macaw-raised-wing';
  bird.add(spread);
  return (enemy:PatrolMonster,time:number)=>{
    const arms=enemy.arsenal!,f=arms.flight;
    bird.visible=!!enemy.hearts;
    spread.visible=arms.callingBird;
    wing.visible=!!f && !spread.visible;
    if(f) {
      bird.position.set(f.position.x,f.position.y,1.21);
      bird.scale.set(f.facing*MACAW_SIZE,MACAW_SIZE,1);
      bird.rotation.z=f.facing*(arms.callingBird ? .35-.76*smooth(f.age,.34,.65) : f.returnFrom?.18:-.33);
      spread.rotation.z=-.3+.38*smooth(f.age,.12,.55);
      wing.rotation.z=.08+Math.sin(time*28)*1.12;
    } else {
      // Keep the feet on the epaulette as the captain strides and lunges.
      bird.position.set(-10/22,(15.8+.22*Math.sin(time*5))/22,0);
      coat.localToWorld(bird.position);
      group.worldToLocal(bird.position);
      bird.position.z=1.21;
      bird.scale.set(enemy.facing*MACAW_SIZE,MACAW_SIZE,1);
      bird.rotation.z=enemy.facing*(.06*Math.sin(time*4));
      wing.rotation.z=.22;
    }
  };
}

function captainWeapons(piece:Piece,sprite:CaptainSprites) {
  const pistol=sprite('pistol',0,0,.085);
  const flash=piece(['....o.....o','....yo..oy','oyyoyhoyy....o','yywhwwhyyyyyo',
    'hwwwwwwwhyyoooo','yywhwwhyyy','ooyoyhyyoyoo','....oy.o','....o'],0,0,.09,1,4);
  const held=sprite('bomb',0,0,.19);
  const flint=piece(['....o..','.o.oy..','..oywo.','.yywwyo','oywhyo.','..yo.o.','..o....'],0,0,.1,3,3);
  flint.name='pistol-prime';
  pistol.add(flint);
  flint.position.set(5/22,4/22,.01);
  const muzzle=PISTOL_HEIGHT/CAPTAIN_SIZE;
  return (enemy:PatrolMonster,sleeve:T.Mesh,time:number)=>{
    const arms=enemy.arsenal!,gun=arms.action==='pistol',t=arms.progress;
    pistol.visible=gun;
    held.visible=arms.action==='grenade' && t<1;
    flint.visible=gun && t>.36 && t<1;
    flash.visible=gun && t>=1 && t<1.17;
    if(!arms.aiming)return;
    const recoil=smooth(t,1,1.05)*(1-smooth(t,1.05,1.38));
    const draw=smooth(t,0,.32)-smooth(t,1.28,1.47);
    // Raise the lit fuse above the macaw, then pitch past the brim.
    const arc=1.9-2.81*smooth(t,0,.55)+1.85*smooth(t,.68,1.04);
    const x=gun ? 7-4*recoil : 1+(arc<0?19:14)*Math.sin(arc);
    const y=gun ? 9+(muzzle*22-13)*draw+2*recoil : 18+18*Math.cos(arc);
    pistol.position.set(x/22,y/22,.085);
    pistol.rotation.z=.51*recoil-(1-draw)*.94;
    held.position.set(x/22,y/22,.19);
    held.rotation.z=-arc*.55;
    flash.position.set(PISTOL_REACH/CAPTAIN_SIZE,muzzle,.09);
    flash.scale.setScalar(1.45-smooth(t,1,1.17));
    flint.scale.setScalar(.45+.75*smooth(t,.36,1)+.1*Math.sin(time*48));
    pistol.material.color.setScalar(1+.85*smooth(t,.44,1)*(1-recoil));
    const dx=x/22-sleeve.position.x,dy=y/22-sleeve.position.y;
    sleeve.rotation.z=Math.atan2(dy,dx);
    sleeve.scale.x=Math.hypot(dx,dy)*2.55;
  };
}

function captainShots(piece:Piece,group:T.Group,sprite:CaptainSprites) {
  const bullet=piece(['....ooyyyyyk','oyyyyyhhhhhwh','....ooyyyyyk'],0,0,1.32,12,1);
  const grenade=sprite('bomb',0,0,1.32);
  const fuse=piece(['..o..','..yo.','oywho','.oyo.','...o.'],5,5,.02,2,2);
  fuse.name='grenade-fuse';
  const sparks=Array.from({length:7},(_,i)=>piece(i%2?['yo','o.']:['wy'],0,0,.01));
  grenade.add(fuse,...sparks);
  group.add(bullet,grenade);
  return (enemy:PatrolMonster|null,acc:number)=>{
    const shot=enemy?.arsenal?.shot;
    bullet.visible=shot?.kind==='pistol';
    grenade.visible=shot?.kind==='grenade';
    if(!shot)return;
    const {position,velocity,age}=shot;
    const mesh=bullet.visible ? bullet : grenade;
    mesh.position.set(position.x+velocity.x*acc,position.y+velocity.y*acc,1.32);
    if(bullet.visible)bullet.scale.x=Math.sign(velocity.x);
    else {
      grenade.rotation.z=shot.landed ? 0 : -Math.sign(velocity.x)*age*8;
      const blink=Math.cos(age*20+age*age*10)>.35 || FUSE-age<.09;
      grenade.material.color.setScalar(blink ? 3.8 : 1);
      const heat=smooth(age,FUSE-.7,FUSE);
      fuse.scale.setScalar(.8+heat*1.25);
      sparks.forEach((s,i)=>{
        const f=(age*3.1+i*.38)%1;
        s.visible=!!shot.landed || i<2;
        s.position.set((5+(i-3)*f*(3+heat*3))/22,(5+f*(12+i%3*4+10*heat)-f*f*15)/22,.01);
      });
    }
  };
}

function pirateRig(piece:Piece,gunner:boolean,captain:CaptainSprites|null,group:T.Group) {
  // Striped shirt, sash and brass buckle.
  const shirt=captain ? captain('coat',0,9,0) : piece([
    '..kkkkkkkkkkkk',
    '.kreRRdwhwhRRrk',
    'kRRRrdhllhldRrk',
    'krrrdylwhhhyrrk',
    'krRdoyhhllhyrrk',
    'krrkdllhwlhdrk',
    '.krkchhhlhlcrk',
    '.kdkyddddddyrk',
    '.kccccyyooccck',
    '.kdcccykydccck',
    '.krrrkyyokRRrk',
    'kRrrdkdddkrRRrk',
    'krrdkknnnkkrrrk',
    'kkkk..kkk..kkk'
  ],0,9,0,8,12);
  const scarf=captain ? null : piece([
    '.....kkkkkk',
    '..kkkRRRrrk',
    'kkRoRrrrkk',
    'krrrkkk',
    '.kkk'
  ],-6,25,-.01,10,1);
  const head=captain ? captain('head',0,22,.03) : piece(gunner ? [
    '.........kkkkkk',
    '......kkkReeRRRkk',
    '.....kRReeRRRRrrrk',
    '....krReRRoRRoorRrk',
    '...krRRRRoRRRRRRrrrk',
    '...krrrRRRRRRRRRRRRk',
    '..krrrroooooyyyyyoook',
    '..krrkkcccccppppccck',
    '.krrkddcpkkkhpppkkk',
    '.krkddccphwnkpphkkk',
    '.kkkdcccpcclpppphppk',
    '....kyddckkkkccckkk',
    '....kykdddhwkhwhhk',
    '.....kkddddckkkkk',
    '......kdddcccppck',
    '.......kdcdccccdk',
    '........kkdddddk',
    '..........kkkkk'
  ] : [
    '........kkkkkk',
    '.......kyyoyoyk',
    '......koufffffok',
    'kkk..kyfunwhnffok..kk',
    'kyokkofunkwhknnuokkyok',
    'kfoyouuuhhkhhnnfyyofk',
    '.kufggffffuuufffffunuk',
    '..kkkyyyyyyyyyyyyookk',
    '....krRRReRRRRRrrk',
    '....kdrrdccppppcdk',
    '....kddcpkkhpppkkk',
    '.....kccphwnkpphkk',
    '.....kddcpccppphppk',
    '......kdckkkkccckk',
    '......kddknwhhhhk',
    '.......kddcnkkknk',
    '........kddcnnndk',
    '.........kdddddk',
    '..........kkkkk'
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
    const glove=piece(['.kkkk','kppphk','kccppk','.kcck','..kk'],-4,16,.095,3,2);
    const spark=piece(['...y','..oho','.oywyy','yywwhoy','.ohyo','..y.o'],-4,20,.1,3,3);
    const flash=piece(['....o.....o','....yo..oy','oyyoyhoyy....o','yywhwwhyyyyyo',
      'hwwwwwwwhyyoooo','yywhwwhyyy','ooyoyhyyoyoo','....oy.o','....o'],MUZZLE_X*22,MUZZLE_Y*22-.5,.11,1,4);
    return (_walk:number,t:number,hit:number,time:number,_guard:number,enemy:PatrolMonster)=>{
      const recoil=smooth(t,hit-.01,hit+.04)*(1-smooth(t,hit+.04,hit+.36));
      barrel.position.x=(-3-recoil*5)/22;
      const brace=smooth(t,0,hit*.67)*(1-smooth(t,hit,hit+.38));
      shirt.rotation.z=.13*brace+.24*recoil;
      head.position.x=(-2*brace-3*recoil)/22;
      glove.position.set((-3-4*recoil)/22,(15+3*brace)/22,.095);
      if(scarf)scarf.rotation.z=.12*Math.sin(time*5)-.43*recoil;
      flash.position.x=MUZZLE_X-recoil*5/22;
      head.rotation.z=enemy.hearts ? .05*Math.sin(time*3)+.26*recoil : -.32*enemy.collapse;
      spark.visible=t>=0 && t<hit;
      spark.scale.setScalar(.6+.65*t/hit+.25*Math.sin(time*39));
      flash.visible=t>=hit && t<hit+.11;
      flash.scale.setScalar(1.34-smooth(t,hit,hit+.11));
    };
  }
  const legs=[-1,1].map(side=>({
    side,
    trousers:captain ? captain(side<0?'peg':'boot',side*3,10,side<0?-.03:-.01)
      : piece(['kattvk','ktttvk','kttvvk','kvvvvk','kvvvvk','kkkkkk'],side*3,10,side*.01,3),
    boot:captain ? null : piece(['kdccdk','kdddk','kddckkk','kdcppcck','kkkkkkkk'],side*4,5,side*.01+.005,3)
  }));
  const freeArm=captain ? captain('sleeve',-6,18,-.02)
    : piece(['.kkkkk','klllhk','krRRrk','klllhk','krRrrk','kddck','kcpck','kpppck','kcccdk','.kkkk'],-6,18,-.02,3);
  const sleeve=captain ? captain('sleeve',1,17,.05)
    : piece(['.kkkkkk','kwhllhkkk','kRRrrpppck','krrdcpccck','khllldddk','.kkkkkkk'],1,17,.05,0,3);
  const sweep=swordSweep(shirt.parent!,44,BACKSWING,FOLLOW_THROUGH);
  // A straight steel fuller, a clipped point and a swept brass knuckle bow.
  const sword=captain ? captain('sabre',7,15,.07) : piece([
    '........k','.......kk','......kwk','.....kiwk','....kaiwk','....kaiwk',
    '...ktaiwk','...ktaiwk','...ktaiwk','...ktiwk','...ktiwk','...ktiwk',
    '...ktiwk','...ktiwk','...ktiwk','...ktiwk','...ktiwk','...ktiwk',
    '...kaiwk','...kiwwk','...ktiwk','...ktiwk','...ktiwk','...kttik',
    'kk..kkkk..kk','kykkkkkkkkyk','koyyyhyhyyok','.kkkocckkkoyk',
    '...kddck..kyk','..kppppck.kyk','..kccpcck.kok','..kddcckkkyk',
    '...kddkoyok','...kyookkk','...koyk','....kk'
  ],7,15,.07,5,30);
  const glint=piece(['...i','...w','..iwi','iiwwwii','..iwi','...w','...i'],3,30,.01,3,3);
  if(captain)glint.position.set(6/22,24/22,.01);
  sword.add(glint);
  const streak=piece(['......iiiiiiiiiiiiiiwww','...........wwwwwwwwwwwwwwwwwwww',
    '................iiiiiiiiii','....iiiiiiiiii'],0,0,.06,30,2);
  const weapons=captain ? captainWeapons(piece,captain) : null;
  const bird=captain ? macaw(piece,group,captain,shirt) : null;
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
    const phase=enemy.stride/12*22/24/(captain?CAPTAIN_SIZE:1)%1;
    const steppingBack=captain && enemy.opening && t<hit+.72;
    const walking=steppingBack ? .72 : enemy.ready && !enemy.arsenal?.holdingGround ? (1-guard)*(1-smooth(t,0,.12)+smooth(t,enemy.attackDuration-.12,enemy.attackDuration)) : 0;
    const swing=Math.cos(phase*Math.PI*2)*walking;
    const bob=Math.abs(Math.sin(phase*Math.PI*2))*walking*1.5;
    const slump=enemy.opening ? 1 : 0;
    const hips=9+bob-2*slump-coil*(stab ? 1.5 : -.8)-extend*2-guard;
    const lean=.08*walking-.19*coil+.31*extend+.1*guard;
    for(const {side,trousers,boot} of legs) {
      const step=(phase+(side<0 ? .5 : 0))%1;
      const lift=Math.max(0,-Math.sin(step*Math.PI*2));
      const foot=step<.5 ? 6-step*24 : -6*Math.cos((step-.5)*Math.PI*2);
      const x=T.MathUtils.lerp(side*(4+extend*4+guard)-coil*2,foot,walking);
      const y=boot ? 5+lift*3*walking : lift*1.4*walking;
      if(boot) {
        boot.position.set(x/22,y/22,boot.position.z);
        boot.rotation.z=-lift*walking*.34;
      }
      const dx=x-side*3,dy=hips+1-y;
      trousers.position.y=(hips+1)/22;
      trousers.rotation.z=Math.atan2(dx,dy);
      trousers.scale.y=boot ? (Math.hypot(dx,dy)+1)/6 : Math.hypot(dx,dy)/10;
    }
    shirt.position.y=hips/22;
    shirt.rotation.z=-lean;
    head.position.set(lean*13/22,(hips+13)/22,.03);
    head.rotation.z=.035*Math.sin(time*4)-lean*.45;
    if(scarf) {
      scarf.position.set(head.position.x-6/22,head.position.y+3/22,-.01);
      scarf.rotation.z=.14*swing-.32*extend+.07*Math.sin(time*7);
    }
    freeArm.position.set((lean*9-6)/22,(hips+9)/22,-.02);
    freeArm.rotation.z=-.42+swing*.86+.44*coil-extend*.95;

    const readyX=(captain?10:8)-swing*2,readyY=hips+6+swing*1.3;
    const readyAngle=-.68+swing*.23-1.1*slump;
    let x:number,y:number,angle:number;
    if(stab) {
      // Draw the hilt back, level the point and punch straight through.
      x=-4+drive*23;
      y=captain?16:29;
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
      if(scarf)scarf.rotation.z=.48*enemy.collapse;
      sword.rotation.z+=enemy.collapse*1.02;
      freeArm.rotation.z=-.42+.69*enemy.collapse;
    }
    if(captain)freeArm.rotation.z-=Math.PI/2;
    glint.visible=t>=start-.12 && t<start+.05;
    glint.scale.setScalar(1.3*Math.sin(Math.PI*T.MathUtils.clamp((t-start+.12)/.17,0,1)));
    streak.visible=stab && drive>.18 && t<hit+.11;
    streak.position.set(sword.position.x+.8,(captain?16:24)/22,.06);
    streak.scale.x=drive*(1-smooth(t,hit+.035,hit+.11));
    sleeve.position.set((1+8*lean)/22,(hips+8)/22,.05);
    const dx=sword.position.x-sleeve.position.x,dy=sword.position.y-sleeve.position.y;
    sleeve.rotation.z=Math.atan2(dy,dx);
    sleeve.scale.x=Math.hypot(dx,dy)*(captain?2.55:2.2);
    sword.visible=!enemy.arsenal?.aiming;
    weapons?.(enemy,sleeve,time);
    bird?.(enemy,time);
  };
}

export function islandEnemy(kind:'crab'|'pirate'|'gunner',captain=false) {
  const rig=pixelRig(),{group,body,materials,piece}=rig;
  const sprite=captain ? captainSprites(rig) : null;
  const pose=kind==='crab' ? crabRig(piece) : pirateRig(piece,kind==='gunner',sprite,group);
  const finish=deathFinish(body);
  // Keep the projectile independent of the facing and defeat of its owner.
  const ball=kind==='gunner' ? piece(['..kkkkk','.kgjjggk','kgwhgfusk','kjhgfuunk','kgffuunnk',
    'kfuuunnnk','kuunnnnnk','.knnnnsk','..kkkkk'],0,0,1.22,4.5,4.5) : null;
  if(ball) group.add(ball);
  const shots=sprite ? captainShots(piece,group,sprite) : null;
  return {group,update(enemy:PatrolMonster|null,time:number,acc:number,intro?:BossIntro) {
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
    // Leap from the rigging, then salute with the sabre.
    const leap=intro ? 1-intro.landing : 0;
    body.position.set(enemy.x-enemy.facing*leap*2.4,enemy.y+leap*(5.6-2*leap)+(kind==='crab' ? Math.abs(walk)*.04-.16*fallen : 0),1.04);
    const size=captain?CAPTAIN_SIZE:1;
    body.scale.set(enemy.facing*size,size,1);
    body.rotation.z=enemy.arsenal?.aiming ? 0 : enemy.facing*enemy.stagger*.58;
    if(!enemy.hearts && kind!=='crab') topple(body,enemy,.78*size,.42*size);
    const t=enemy.attackTime===null ? -1 : enemy.attackTime+acc*enemy.attackRate;
    for(const mat of materials) if(mat!==ball?.material) mat.color.setScalar(1+enemy.hitFlash*5);
    pose(walk,intro ? intro.pose*(enemy.rules.windup-enemy.sabre!.drive) : t,enemy.rules.windup,time,enemy.guardPose,enemy);
    shots?.(enemy,acc);
    finish.enemy(enemy);
  }};
}
