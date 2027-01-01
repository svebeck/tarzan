import {ease,floorY,helpAt,homeReply,morningShake,shudder,stomps} from './cottage.ts';
import {snapActor} from './render-scale.ts';
import {wizardHover,wizardX} from './cottage-chase.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import * as T from 'three';
import { glow } from './art.ts';
import { gearModel, lostGearEffect, shovelModel } from './gear-art.ts';
import { portalEffect, portalWarp } from './portal-effect.ts';
import { spiderModel } from './spider-art.ts';
import {
  AMBUSH_CHAPTER, AMBUSH_LAUGH_SECONDS, AMBUSH_SPELL_SECONDS, AMBUSH_WARP_START, COTTAGE_WARP_START, COTTAGE_X, INTRO_QUIET_SECONDS,
  LAST_CHAPTER, PORTAL_GLIMPSE_SECONDS, PORTAL_GLIMPSE_WARP_FRACTION, PORTAL_PACK_OFFSETS, PORTAL_PACK_WARP, SURFACE_Y, introLineAt, type StoryChapter,
} from './story.ts';
import { upgrades } from './upgrades.ts';
import { MOUNTAIN_GEAR_LOSS } from './mountain-levels.ts';
import {familyArt} from './family-art.ts';
import {call,reply} from './family-trail.ts';
import { dressFamily } from './emberdeep.ts';
import { raiderPart, raidTroll } from './raider-sprites.ts';
import { KEEP, type WizardDuel } from './wizard-duel.ts';
import { royalCourt } from './royal-court.ts';
import { ENTRY, THRONE, gateSeal, stairWindow } from './upper-castle.ts';
import { deathFinish, topple } from './death-art.ts';

const WIFE_X=COTTAGE_X+3.45;
const CHILD_X=COTTAGE_X+2.13;
const ENEMY_WARP_SECONDS=.44;

export function storyArt(texture:T.Texture) {
  const root=new T.Group(),outside=new T.Group(),actors=new T.Group();
  const lostGear=lostGearEffect();
  root.add(outside,actors,lostGear.group);
  const box=new T.BoxGeometry();
  const wheel=new T.CylinderGeometry(1,1,1,8);
  const materials=new Map<number,T.MeshStandardMaterial>();
  function part(parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry=box) {
    let material=materials.get(color);
    if(!material) {material=new T.MeshStandardMaterial({color,roughness:.88});materials.set(color,material);}
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);
    return mesh;
  }

  const yard=new T.Group();
  yard.position.set(COTTAGE_X,SURFACE_Y,.62);outside.add(yard);
  const poles=[2.09,5.75];
  for(const x of poles) {
    part(yard,0x765034,x,.78,0,.105,1.56,.105);
    part(yard,0xa47649,x,1.54,0,.155,.095,.15);
  }
  const line=part(yard,0xc6ad84,3.04,1.454,0,1.91,.025,.025);
  line.rotation.z=-.065;
  part(yard,0xc6ad84,4.87,1.454,0,1.78,.025,.025).rotation.z=.07;
  const linen=new T.Group();linen.position.set(2.62,1.48,.055);yard.add(linen);
  part(linen,0xe6dec2,0,-.35,0,.80,.69,.048);
  part(linen,0xb7aa86,.014,-.35,.025,.065,.69,.012);
  for(const x of [-.26,.27]) part(linen,0xa16a3c,x,0,.04,.055,.12,.065);
  const shirt=new T.Group();yard.add(shirt);
  part(shirt,0x89b2a7,0,-.25,0,.46,.51,.055);
  for(const x of [-.28,.28]) part(shirt,0x89b2a7,x,-.15,0,.18,.24,.055).rotation.z=-Math.sign(x)*.24;
  part(shirt,0xc1caaf,0,-.075,.029,.14,.08,.012);
  part(shirt,0x9b622f,.16,0,.036,.048,.12,.06);
  const towel=new T.Group();towel.position.set(5.15,1.46,.06);yard.add(towel);
  part(towel,0xc17a62,0,-.25,0,.55,.49,.048);
  part(towel,0xe4ae88,0,-.40,.027,.55,.06,.012);
  part(towel,0xa16a3c,.16,0,.038,.052,.11,.06);
  part(yard,0x9d6d3e,4.35,.19,.05,.61,.33,.31);
  for(const y of [.13,.23,.33]) part(yard,0xbe8a50,4.35,y,.21,.64,.029,.027);
  part(yard,0xdfd5bd,4.28,.37,.09,.38,.09,.25);

  const toy=new T.Group();yard.add(toy);
  part(toy,0xb56342,0,.13,.29,.43,.09,.26);
  part(toy,0x649b92,-.10,.228,.29,.23,.145,.24);
  part(toy,0xd3a453,.11,.193,.29,.16,.12,.23);
  for(const x of [-.15,.15]) part(toy,0x483e30,x,.075,.425,.076,.068,.076,wheel).rotation.x=Math.PI/2;

  const toolBag=new T.Group();actors.add(toolBag);
  const toolBagRest=new T.Vector3(COTTAGE_X+5.40,SURFACE_Y+.64,1.42);
  const trollHand=new T.Vector3();
  part(toolBag,0x9b6b42,0,-.39,0,.68,.50,.40);
  part(toolBag,0x754b36,0,-.19,.065,.66,.17,.38);
  for(const x of [-.205,.205]) {
    part(toolBag,0x3e595a,x,-.36,.213,.075,.46,.045);
    part(toolBag,0xe0b76c,x,-.34,.243,.086,.081,.037);
  }
  part(toolBag,0x49332b,0,-.13,.14,1,1,1,new T.TorusGeometry(.125,.025,5,12,Math.PI));
  const bagPickaxe=gearModel('pickaxe'),bagShovel=shovelModel();
  bagPickaxe.rotation.z=1.04;bagPickaxe.position.set(.085,-.18,.05);
  bagShovel.rotation.z=1.94;bagShovel.position.set(-.21,-.19,0);
  toolBag.add(bagPickaxe,bagShovel);

  function person(tunic:number,hair:number,size:number,parent=actors) {
    const group=new T.Group();group.scale.setScalar(size);
    const skin=0xe7b088;
    part(group,tunic,0,.77,0,.53,.58,.40);
    part(group,0x433832,0,.57,.03,.55,.09,.43);
    const head=new T.Group();head.position.set(0,1.28,0);group.add(head);
    part(head,skin,0,0,0,.43,.42,.37);
    part(head,hair,-.045,.16,.02,.47,.19,.41);
    part(head,0x2a2926,.115,.01,.193,.055,.05,.024);
    part(head,hair,-.19,-.03,.095,.15,.35,.25);
    const arms=[],legs=[],knees=[];
    for(const side of [-1,1]) {
      const arm=new T.Group(),leg=new T.Group(),knee=new T.Group();
      arm.position.set(side*.27,.94,side*.14);
      leg.position.set(side*.142,.56,side*.06);
      part(arm,tunic,0,-.17,0,.16,.34,.17);
      part(arm,skin,0,-.37,0,.16,.14,.17);
      part(leg,0x344342,0,-.114,0,.18,.26,.20);
      knee.position.y=-.23;leg.add(knee);
      part(knee,0x344342,0,-.11,0,.18,.24,.20);
      part(knee,0x38403b,.035,-.24,.015,.25,.13,.23);
      group.add(arm,leg);arms.push(arm);legs.push(leg);knees.push(knee);
    }
    parent.add(group);
    return {group,head,arms,legs,knees};
  }
  const wife=person(0x9b5260,0x52382c,1.02),child=person(0xcea74f,0x583e2c,.73);
  dressFamily(wife,child);
  const trolls=[0,1,2].map(raidTroll);
  for(const troll of trolls)actors.add(troll.group);

  const introSpider=spiderModel(),spider=introSpider.group;
  actors.add(spider);

  const wizard=new T.Group(),wizardUpper=new T.Group(),wizardHead=new T.Group(),staff=new T.Group();
  actors.add(wizard);wizard.add(wizardUpper);wizardUpper.add(wizardHead,staff);
  const wizardCape=new T.Group();
  wizardCape.position.set(-.22,1.50,-.08);
  wizardUpper.add(wizardCape);
  raiderPart(wizardCape,'cape',0,0,0);
  raiderPart(wizardUpper,'robe',0,0,.08);
  wizardHead.position.set(.06,1.86,.13);
  raiderPart(wizardHead,'hat',0,0,0);
  staff.position.set(.72,1.2,.04);
  raiderPart(staff,'staff',0,0,0);
  const staffStone=raiderPart(staff,'gem',0,1.32,.01);
  const staffGlow=glow(texture,0xca58ed,1.32,1.35,0,1.32,.04,.56);
  staff.add(staffGlow);
  const crystal=new T.OctahedronGeometry();

  const portal=portalEffect(texture,true);root.add(portal.group);
  const escapePortal=portalEffect(texture,true);root.add(escapePortal.group);
  const trollWarps=[portalWarp(trolls[0].group,wife.group),portalWarp(trolls[1].group,child.group),portalWarp(trolls[2].group,toolBag)];
  const spiderWarp=portalWarp(spider), wizardWarp=portalWarp(wizard);
  const wizardDeath=deathFinish(wizard);
  alignActorSprites(actors);
  const speech={text:'',x:0,y:0};
  function say(text:string,x:number,y:number) {
    speech.text=text;
    speech.x=x;
    speech.y=y;
  }
  function wizardSays(text:string) {
    say(text,wizard.position.x,wizard.position.y+2.94);
  }
  let court:ReturnType<typeof royalCourt>|undefined;
  function showCourt(t:number|null) {
    if(!court) {
      court=royalCourt();
      root.add(court.group);
    }
    const y=court.update(t);
    court.group.visible=true;
    if(t===null)return;
    if(t<5.55) {
      actors.visible=true;
      toolBag.visible=false;
      wife.group.visible=child.group.visible=wizard.visible=true;
      wife.group.scale.setScalar(1.02);child.group.scale.setScalar(.73);
      walk(wife,10.48,y,1,t,.08);walk(child,11.31,y,1,t,.23);
      wizard.position.set(12.54,y,1.05);wizard.scale.setScalar(1);
      wizardUpper.rotation.z=-.18*Math.sin(Math.PI*T.MathUtils.smoothstep(t,0,1.8));
      wizardHead.rotation.z=t<1.8 ? .13*Math.sin(13*t) : .03;
      wizardCape.rotation.z=-.13;
      staff.rotation.z=-.11;staffGlow.visible=true;staffGlow.material.opacity=.6;
      const speaking=t<1.8;
      if(speaking) wizardSays('My king, the prisoners!');
      else if(t<3.8) say('To the dungeons!',16.6,y+3.46);
    } else if(t>=7.92 && t<9.42) {
      say('Locked',THRONE.gate,30.75);
    }
  }

  const gate=new T.Group(),plate=new T.Group(),gateDoor=new T.Group();
  root.add(gate);gate.add(plate,gateDoor);
  part(plate,0x443c2e,0,.03,0,1.95,.11,.73);
  part(plate,0xb99353,0,.105,.06,1.66,.08,.56);
  const catches=[-1,1].map(side=>part(plate,0xe9a343,side*.48,.18,.19,.16,.34,.28));
  const plateLight=glow(texture,0xf5c071,2.4,.61,0,.11,.31,.52);plate.add(plateLight);
  const gateBars=[-.32,0,.32].map(x=>part(gateDoor,0x564f55,x,0,0,.19,1,.42));
  const gateStraps=Array.from({length:3},()=>part(gateDoor,0x987551,0,0,.20,.89,.16,.12));
  const lessonCue=new T.Group();root.add(lessonCue);
  const cueShape=new T.Shape().moveTo(-.22,-.045).lineTo(.06,.14).lineTo(-.22,.325).lineTo(-.07,.325)
    .lineTo(.24,.14).lineTo(-.07,-.045).closePath();
  const cueMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
  const cueGeometry=new T.ShapeGeometry(cueShape);
  for(const x of [-.88,-.44,0]) {
    const mark=new T.Mesh(cueGeometry,cueMaterial);
    mark.position.x=x;lessonCue.add(mark);
  }
  const strikeLight=glow(texture,0xd78aff,3.8,4,0,0,1.65,0);root.add(strikeLight);
  const spellPoints=new Float32Array(14*3);
  const spellGeometry=new T.BufferGeometry();
  spellGeometry.setAttribute('position',new T.BufferAttribute(spellPoints,3));
  const spell=new T.Line(spellGeometry,new T.LineBasicMaterial({color:0xe9a5ff,transparent:true,opacity:0,depthWrite:false}));
  spell.frustumCulled=false;root.add(spell);
  const crystalPoint=new T.Vector3(),minerPoint=new T.Vector3(),spellPoint=new T.Vector3();

  function walk(actor:ReturnType<typeof person>,x:number,y:number,facing:number,time:number,amount:number) {
    actor.group.position.set(x,y+Math.abs(Math.sin(time*10))*.06*amount,1.05);
    actor.group.scale.x=Math.abs(actor.group.scale.x)*facing;
    actor.group.rotation.z=0;
    actor.legs.forEach((leg,i)=>leg.rotation.z=Math.sin(time*11+i*Math.PI)*.56*amount);
    actor.knees.forEach((knee,i)=>knee.rotation.z=Math.max(0,Math.sin(time*11+i*Math.PI))*.34*amount);
    actor.arms.forEach((arm,i)=>arm.rotation.z=Math.sin(time*11+i*Math.PI)*-.53*amount);
    actor.head.rotation.z=Math.sin(time*6)*.05*amount;
  }

  function showPackEscape({x,y}:{x:number;y:number},elapsed:number,time:number,ready:boolean,playerFlare:number,carryingFamily=false) {
    const floor=y+PORTAL_PACK_OFFSETS.floor,center=portal.group.position.y;
    outside.visible=false;
    actors.visible=true;
    wife.group.visible=child.group.visible=toolBag.visible=spider.visible=false;
    spiderWarp.reset();
    let flare=playerFlare;
    trolls.forEach((troll,i)=>{
      const start=PORTAL_PACK_WARP.trolls[i];
      const travel=T.MathUtils.smoothstep(elapsed,i*.12,start);
      const warp=T.MathUtils.clamp((elapsed-start)/PORTAL_PACK_WARP.duration,0,1);
      const stride=Math.min(1,1.8*Math.sin(travel*Math.PI));
      troll.group.visible=warp<1;
      walk(troll,T.MathUtils.lerp(x+PORTAL_PACK_OFFSETS.leadTroll-i*1.35,x-.06,travel),floor,1,elapsed+i*.21,stride);
      troll.group.scale.setScalar(1.76-i*.12);
      troll.group.rotation.z=-.13*stride;
      troll.arms[1].position.z=.18;
      if(carryingFamily && i<2) {
        const captive=i===0 ? wife : child;
        captive.group.visible=warp<1;
        walk(captive,troll.group.position.x-.51,floor+1.24,1,elapsed,.14);
        captive.group.position.z=1.37;
        captive.group.scale.setScalar(i===0 ? 1.02 : .73);
        captive.arms[0].rotation.z=1.42+.18*Math.sin(elapsed*8);
        troll.arms[0].rotation.z=.22;
        troll.arms[1].rotation.z=.48;
        troll.arms[1].position.z=.36;
      } else if(i===2) troll.arms[1].rotation.z=.22+.16*Math.sin(elapsed*11)*stride;
      trollWarps[i].update(warp,x,center,.82);
      flare=Math.max(flare,Math.sin(warp*Math.PI));
    });
    const wizardTravel=T.MathUtils.smoothstep(elapsed,.30,PORTAL_PACK_WARP.wizard);
    const wizardWarpProgress=T.MathUtils.clamp((elapsed-PORTAL_PACK_WARP.wizard)/PORTAL_PACK_WARP.duration,0,1);
    const glide=Math.sin(wizardTravel*Math.PI);
    wizard.visible=wizardWarpProgress<1;
    const laugh=carryingFamily ? 0 : T.MathUtils.smoothstep(elapsed,0,.1)*(1-T.MathUtils.smoothstep(elapsed,1.08,1.4));
    const beat=.5+.5*Math.sin(elapsed*22);
    wizard.position.set(T.MathUtils.lerp(x+PORTAL_PACK_OFFSETS.wizard,x,wizardTravel),floor+.14*glide,1.12);
    wizard.scale.set(elapsed<.30 ? -1 : 1,1,1);
    wizardUpper.rotation.z=-.15*glide+.12*laugh*beat;
    wizardHead.rotation.z=.13*(1-wizardTravel)+.17*laugh;
    if(laugh>.05) wizardSays('Mohahahaha!');
    wizardCape.rotation.z=-.12-.18*glide;
    staff.rotation.z=-.16+.13*Math.sin(elapsed*13)*glide;
    staffGlow.visible=true;staffGlow.material.opacity=.60;
    wizardWarp.update(wizardWarpProgress,x,center,.82);

    portal.group.visible=true;
    portal.update(time,ready,Math.max(flare,Math.sin(wizardWarpProgress*Math.PI)));
  }

  function showAmbush(chapter:StoryChapter,time:number) {
    const {x,y}=chapter.level.spawn,floor=y-.81,exit=x+13.3;
    const windup=T.MathUtils.smoothstep(time,.40,AMBUSH_SPELL_SECONDS);
    const recoil=T.MathUtils.smoothstep(time,AMBUSH_SPELL_SECONDS,AMBUSH_SPELL_SECONDS+.42);
    const flare=windup*(1-recoil);
    const retreatStarts=[2.09,2.22,2.46];
    const retreatEnds=AMBUSH_WARP_START.trolls;
    actors.visible=true;
    spider.visible=false;spiderWarp.reset();
    const exitFlare=Math.max(0,Math.sin((time-2.37)*3));
    escapePortal.group.visible=time>=2.37;
    if(escapePortal.group.visible) {
      escapePortal.group.position.set(exit,floor+1.05,.86);
      escapePortal.update(time,true,exitFlare);
    }
    trolls.forEach((troll,i)=>{
      const progress=T.MathUtils.smoothstep(time,retreatStarts[i],retreatEnds[i]);
      const warp=T.MathUtils.clamp((time-retreatEnds[i])/.38,0,1);
      const facing=time<retreatStarts[i] ? -1 : 1;
      const size=1.76-i*.12;
      troll.group.visible=warp<1;
      walk(troll,T.MathUtils.lerp(x+4.4+i*1.72,exit-.15,progress),floor,facing,time,Math.sin(Math.PI*progress));
      troll.group.scale.set(size*facing,size,size);
      if(i<2) {
        const captive=i===0 ? wife : child;
        const captiveSize=i===0 ? 1.02 : .73;
        captive.group.visible=warp<1;
        const turn=T.MathUtils.smoothstep(time,retreatStarts[i]-.10,retreatStarts[i]+.10);
        walk(captive,troll.group.position.x+.51*(1-2*turn),floor+1.24,facing,time,.14);
        captive.group.position.z=1.37;
        captive.group.scale.set(captiveSize*facing,captiveSize,captiveSize);
        captive.arms[0].rotation.z=1.42+.18*Math.sin(time*8);
        troll.arms[0].rotation.z=.22;
        troll.arms[1].rotation.z=.48;
        troll.arms[1].position.z=.36;
      } else {
        troll.arms[1].rotation.z=.26+.16*Math.sin(time*8);
      }
      trollWarps[i].update(warp,exit,floor+1.05,.86);
    });
    const wizardRun=T.MathUtils.smoothstep(time,2.76,AMBUSH_WARP_START.wizard);
    const wizardExit=T.MathUtils.clamp((time-AMBUSH_WARP_START.wizard)/.44,0,1);
    wizard.visible=wizardExit<1;
    wizard.position.set(T.MathUtils.lerp(x+2.55,exit,wizardRun),floor+.09*Math.sin(time*7)*wizardRun,1.12);
    wizard.scale.set(time<2.76 ? -1 : 1,1,1);
    const laugh=T.MathUtils.smoothstep(time,AMBUSH_LAUGH_SECONDS,AMBUSH_LAUGH_SECONDS+.13)*
      (1-T.MathUtils.smoothstep(time,3.35,AMBUSH_WARP_START.wizard));
    const laughBeat=.5+.5*Math.sin(time*22);
    wizardUpper.rotation.z=-.20*flare+.12*laugh*laughBeat;
    wizardHead.rotation.z=.10+.14*flare+.17*laugh;
    wizardCape.rotation.z=-.08-.15*wizardRun;
    staff.rotation.z=-.16-.93*flare;
    staffGlow.visible=true;staffGlow.material.opacity=.52+.44*flare;
    wizardWarp.update(wizardExit,exit,floor+1.05,.86);

    staffStone.getWorldPosition(crystalPoint);
    minerPoint.set(x+.10,floor+1.10,1.60);
    const bolt=T.MathUtils.smoothstep(time,AMBUSH_SPELL_SECONDS-.20,AMBUSH_SPELL_SECONDS);
    const dissipate=1-T.MathUtils.smoothstep(time,AMBUSH_SPELL_SECONDS+.06,AMBUSH_SPELL_SECONDS+.36);
    spell.visible=bolt>0 && dissipate>0;
    if(spell.visible) {
      for(let i=0;i<14;i++) {
        const fraction=i/13;
        spellPoint.copy(crystalPoint).lerp(minerPoint,bolt*fraction);
        spellPoint.y+=Math.sin(Math.PI*fraction)*.30*Math.sin(i*2.7-time*54);
        spellPoint.toArray(spellPoints,i*3);
      }
      spellGeometry.attributes.position.needsUpdate=true;
      spell.material.opacity=dissipate;
    }
    strikeLight.visible=bolt>0 && dissipate>0;
    strikeLight.position.copy(minerPoint);
    strikeLight.material.opacity=.84*bolt*dissipate;
    const stolen=T.MathUtils.smoothstep(time,AMBUSH_SPELL_SECONDS,2.37);
    toolBag.visible=stolen>0 && stolen<1;
    if(toolBag.visible) {
      toolBag.position.copy(minerPoint).lerp(crystalPoint,stolen);
      toolBag.position.y+=Math.sin(stolen*Math.PI)*.74;
      toolBag.rotation.z=-stolen*3.2;
      toolBag.scale.setScalar(1-.8*stolen);
    }
    const line=time<1.62 ? 'Your gear is mine.' : time>=AMBUSH_LAUGH_SECONDS && time<3.78 ? 'Mohahahaha!' : undefined;
    if(line) wizardSays(line);
  }

  const magic=new T.Group(),cage=new T.Group();
  root.add(magic);magic.add(cage);
  cage.position.set(KEEP.cage,KEEP.throne,1.52);
  const violet=new T.MeshBasicMaterial({color:0xc074ff});
  const core=new T.MeshBasicMaterial({color:0xffe6ff});
  for(const x of [-1.34,1.34]){
    part(cage,0x331633,x,1.17,0,.2,2.4,.2);
    for(const y of [.13,2.28]) {
      part(cage,0xb5662e,x,y,.08,.28,.18,.2);
      const gem=new T.Mesh(crystal,violet);
      gem.position.set(x,y+.12,.2);gem.scale.set(.12,.22,.1);cage.add(gem);
    }
  }
  for(const y of [.045,2.32]) part(cage,0x572043,0,y,0,2.7,.12,.17);
  for(let i=-3;i<=3;i++) {
    const bar=new T.Mesh(box,violet);
    bar.position.set(i*.34,1.19,.08);bar.scale.set(.05,2.24,.05);cage.add(bar);
  }
  cage.add(glow(texture,0xbb39ff,4.4,3.8,0,1.1,.14,.42));
  const castLight=glow(texture,0xe587ff,3.5,3.5,0,0,2,.7);
  // Magic gathers into the staff jewel as the wizard levels it for a shot.
  const motes=Array.from({length:12},(_,i)=>new T.Mesh(box,i%3 ? violet : core));
  magic.add(castLight,...motes);
  const shots=Array.from({length:3},()=>{
    const group=new T.Group();
    group.add(glow(texture,0xc025ff,2,2,0,0,0,.97));
    for(let i=0;i<5;i++){
      const spark=new T.Mesh(box,i===0 ? core : violet);
      const size=.24-i*.04;
      spark.scale.set(size,size,.04);spark.position.set(-i*.19,0,.12);
      spark.rotation.z=Math.PI/4;group.add(spark);
    }
    magic.add(group);
    return group;
  });
  let castPitch=0;
  function showDuel(duel:WizardDuel,time:number,flare:number,arrival:number){
    const {boss,aim,charge,bolts,rescue,blink}=duel;
    actors.visible=magic.visible=true;
    toolBag.visible=false;
    wizard.visible=boss.visible;
    wizard.position.set(boss.x,boss.y+arrival*1.32+(boss.hearts ? .07+.053*Math.sin(time*5) : 0),1.08);
    wizard.scale.set(boss.facing,1,1);
    if(!boss.hearts) topple(wizard,boss,1.14,.47);
    snapActor(wizard);
    // Preserve the pointing pose through the volley and let the staff
    // rebound with the cape following a beat later.
    const sinceShot=(boss.attackTime ?? -1)-boss.rules.windup;
    const cast=arrival ? arrival : sinceShot>=0 ? 1-T.MathUtils.smoothstep(sinceShot,.03,.30) : charge;
    const recoil=sinceShot>=0 ? Math.sin(Math.PI*T.MathUtils.smoothstep(sinceShot,0,.4)) : 0;
    const brace=boss.guardPose;
    wizardUpper.rotation.z=-.13*cast+.23*boss.hitFlash+.17*recoil+.12*brace;
    wizardCape.rotation.z=-.08-.09*Math.sin(time*4)-cast*.24-.23*recoil;
    wizardHead.rotation.z=.13*cast-.16*recoil-.24*brace;
    if(aim)castPitch=Math.atan2(aim.y,Math.abs(aim.x));
    staff.rotation.z=-.15+(-1.29+castPitch)*cast+.29*recoil+.47*brace;
    if(boss.opening){
      staff.rotation.z=-1.05;
      wizardHead.rotation.z=-.22;
    }
    staffGlow.visible=boss.hearts>0 && !boss.opening;
    staffGlow.material.opacity=.46+cast*.54+.35*brace;
    wizardWarp.update(boss.hearts ? Math.max(blink*.89,arrival*.8) : 0,boss.x,wizard.position.y+1.15,1);
    if(!boss.hearts) {
      wizardCape.rotation.z=-1.24*boss.collapse;
      wizardHead.rotation.z=-.22*boss.collapse;
      staff.rotation.z=0;
      wizardDeath.enemy(boss);
    }
    staffStone.getWorldPosition(crystalPoint);
    const from=blink || boss.hitFlash ? boss.center : crystalPoint;
    castLight.position.set(from.x,from.y,1.94);
    castLight.material.opacity=Math.max(cast*.95,brace*.65,boss.hitFlash,blink);
    // The wide volley gathers three sparks at the staff before release.
    const spread=boss.attackPhase===2 ? T.MathUtils.smoothstep(charge,.2,.9) : 0;
    motes.forEach((spark,i)=>{
      spark.visible=charge>0;
      if(!spark.visible)return;
      const f=(i*.382+charge*1.6)%1,angle=i*2.4+f*1.25;
      const radius=.12+(1-f)*(.52+.36*(i%3));
      const offset=spread*(i%3-1)*.43;
      spark.position.set(crystalPoint.x+Math.cos(angle)*radius-boss.facing*Math.sin(castPitch)*offset,
        crystalPoint.y+Math.sin(angle)*radius+Math.cos(castPitch)*offset,1.96);
      spark.scale.setScalar(((f>.44 ? 2 : 1)+spread)/22);
    });
    shots.forEach((shot,i)=>{
      const bolt=bolts[i];
      shot.visible=!!bolt;
      if(!bolt) return;
      shot.position.set(bolt.position.x,bolt.position.y,1.93);
      shot.rotation.z=Math.atan2(bolt.direction.y,bolt.direction.x);
    });
    if(duel.arena!==KEEP){cage.visible=false;return;}
    cage.visible=duel.throne!=='won';
    violet.color.setHex(Math.sin(time*7)>0 ? 0xcd78ff : 0xb352ff);
    portal.group.visible=true;
    portal.update(time,duel.familySafe,Math.max(flare,Math.sin(rescue*Math.PI)));
    for(const [i,actor] of [wife,child].entries()){
      const run=T.MathUtils.clamp((rescue-i*.18)/.82,0,1);
      const warp=T.MathUtils.smoothstep(run,.67,1);
      actor.group.visible=run<1;
      actor.group.scale.setScalar(i ? .73 : 1.02);
      walk(actor,T.MathUtils.lerp(KEEP.cage+(i ? -.55 : .53),KEEP.portal,run),KEEP.throne,run ? -1 : 1,time,run ? 1 : .16);
      if(!boss.hearts && !run) actor.arms[0].rotation.z=2+.35*Math.sin(time*12);
      trollWarps[i].update(warp,KEEP.portal,portal.group.position.y,.8);
    }
  }
  const family=familyArt(root,person);
  // Reuse the family's clothes and gestures without carrying Story's warp transforms into the mine.
  const garden=new T.Group();
  const mother=person(0x9b5260,0x52382c,1.02,garden),kid=person(0xcea74f,0x583e2c,.73,garden);
  dressFamily(mother,kid);
  alignActorSprites(garden);
  function morning(t:number|null,time:number){
    const now=t??Infinity,age=now-helpAt;
    const startle=Math.min(1,Math.abs(morningShake(now)));
    const cry=ease(age,-.12,.1)*(1-ease(age,.68,1.12));
    const retreat=ease(age,.24,1.08);
    walk(mother,142.78,0,now<stomps[0] ? -1 : 1,time,0);
    walk(kid,144.12-.49*retreat,.09*startle+.16*Math.sin(Math.PI*ease(age,-.1,.3)),age<1.08 ? -1 : 1,time,.64*Math.sin(retreat*Math.PI));
    mother.head.rotation.z=.04*Math.sin(time*2)+.18*startle;
    mother.arms[1].rotation.z=.34+.65*retreat;
    kid.head.rotation.z=.14*Math.sin(time*3)+.29*startle;
    kid.arms[0].rotation.z-=2.38*cry;
    kid.arms[1].rotation.z=now<stomps[0] ? 1.7+.45*Math.sin(time*8) : .24+startle+2.14*cry;
    if(age>=0 && age<1.22)say('Help!',kid.group.position.x,floorY+kid.group.position.y+1.28);
    for(const actor of [mother,kid]){
      actor.group.position.z=.42;
      snapActor(actor.group);
    }
  }

  return {root,garden,morning,lostGear,speech,family,portal:portal.group,update(chapter:StoryChapter|null,index:number,intro:number|null,portalGlimpse:number|null,ready:boolean,time:number,playerFlare:number,gateLift:number,duel:WizardDuel|null,familyTime=-1,hookAscent=false,arrival=0,simulationTime=0,crateOnPlate=false,apparition=-1) {
    speech.text='';
    root.visible=!!chapter;
    if(court) court.group.visible=false;
    if(!duel || duel.boss.hearts) {
      wizardDeath.reset();
      wizard.rotation.z=0;
    }
    magic.visible=false;
    if(!chapter) {
      if(duel && duel.boss.visible){
        root.visible=true;
        outside.visible=portal.group.visible=gate.visible=escapePortal.group.visible=false;
        lessonCue.visible=spell.visible=strikeLight.visible=lostGear.group.visible=false;
        wife.group.visible=child.group.visible=spider.visible=false;
        for(const troll of trolls)troll.group.visible=false;
        showDuel(duel,time,0,arrival);
      }
      return;
    }
    if(index===ENTRY.id)lostGear.update(simulationTime,gateSeal);
    else lostGear.update(index===27 || index===28 ? simulationTime : chapter.mountain===0 && intro!==null ? intro-MOUNTAIN_GEAR_LOSS : null);
    const lesson=chapter.movementLesson;
    lessonCue.visible=!!lesson && intro===null && !hookAscent;
    if(lesson) {
      lessonCue.rotation.z=lesson.ability==='grapple' ? Math.PI/2 : 0;
      lessonCue.position.set(lesson.cue.x,lesson.cue.y+.12,1.18);
      cueMaterial.color.set(upgrades[lesson.ability].color);
    }
    const mechanism=chapter.level.crateGate;
    gate.visible=!!mechanism;
    if(mechanism) {
      const {x,y,height}=mechanism.tiles;
      const lift=T.MathUtils.smoothstep(gateLift,0,1);
      plate.position.set(mechanism.plate.x,mechanism.plate.y-.048*lift,1.16);
      for(const clamp of catches){
        clamp.visible=!!mechanism.catchOffering && crateOnPlate;
        clamp.position.y=.12+lift*.2;
      }
      plateLight.material.color.setHex(gateLift>0 ? 0x8feb87 : 0xf5c071);
      const remaining=height*(1-lift);
      gateDoor.visible=remaining>.14;
      gateDoor.position.set(x+.5,y+height-remaining/2,1.06);
      gateBars.forEach(bar=>{bar.scale.y=remaining;});
      gateStraps.forEach((strap,i)=>{strap.position.y=(i-1)*Math.max(0,remaining-1)/2;});
    }
    escapePortal.group.visible=spell.visible=strikeLight.visible=false;
    if(chapter.portalEscape?.kind==='pack' && chapter.portal) {
      showPackEscape(chapter.portal,portalGlimpse ?? 0,time,ready,playerFlare,chapter.portalEscape.family);
      return;
    }
    if(chapter.mountain!==undefined || chapter.environment) {
      outside.visible=false;
      actors.visible=false;
      wife.group.visible=child.group.visible=spider.visible=wizard.visible=false;
      for(const troll of trolls) troll.group.visible=false;
      spiderWarp.reset();
      if(duel) {
        showDuel(duel,time,playerFlare,arrival);
        return;
      }
      for(const warp of trollWarps) warp.reset();
      if(index===THRONE.id) showCourt(intro);
      if(index===235 && apparition>=0 && apparition<1.05){
        const {x,y}=stairWindow;
        actors.visible=wizard.visible=staffGlow.visible=true;
        toolBag.visible=false;
        wizard.position.set(x,y+.12*Math.sin(apparition*5),-.24);
        wizard.scale.set(.86,.86,1);
        wizardUpper.rotation.z=-.09;
        wizardHead.rotation.z=-.13;
        wizardCape.rotation.z=-.12;
        staff.rotation.z=.36*T.MathUtils.smoothstep(apparition,.18,.56);
        staffGlow.material.opacity=.6;
        wizardWarp.update(T.MathUtils.smoothstep(apparition,.5,1.05),x,y+1,.82);
      }else wizardWarp.reset();
      portal.group.visible=!!chapter.portal && intro===null;
      if(chapter.portal && portal.group.visible) {
        portal.update(time,ready || chapter.level.trial?.kind==='lantern',playerFlare);
      }
      return;
    }
    if(index===AMBUSH_CHAPTER && intro!==null) {
      outside.visible=false;portal.group.visible=false;
      showAmbush(chapter,intro);
      return;
    }
    const attack=intro===null ? null : intro-INTRO_QUIET_SECONDS;
    const intruders=attack!==null && attack>=0;
    const line=intro===null ? undefined : introLineAt(intro);
    const glimpse=(portalGlimpse ?? 0)/PORTAL_GLIMPSE_SECONDS;
    const escape=glimpse<1 ? chapter.portalEscape : undefined;
    const escapeWarp=chapter.portalEscape ? T.MathUtils.clamp((glimpse-PORTAL_GLIMPSE_WARP_FRACTION)/(1-PORTAL_GLIMPSE_WARP_FRACTION),0,1) : 0;
    const trollProgress=attack===null ? [0,escapeWarp,0] : COTTAGE_WARP_START.trolls.map(start=>T.MathUtils.clamp((attack-start)/ENEMY_WARP_SECONDS,0,1));
    const spiderProgress=attack===null ? 0 : T.MathUtils.clamp((attack-COTTAGE_WARP_START.spider)/ENEMY_WARP_SECONDS,0,1);
    const wizardProgress=attack===null ? 0 : T.MathUtils.clamp((attack-COTTAGE_WARP_START.wizard)/ENEMY_WARP_SECONDS,0,1);
    outside.visible=!!chapter.outdoors;
    toolBag.visible=intro!==null && trollProgress[2]<1;
    if(toolBag.visible) {
      toolBag.position.copy(toolBagRest);
      toolBag.rotation.z=0;
      toolBag.scale.setScalar(1);
    }
    wife.group.visible=intro!==null && trollProgress[0]<1 || index===LAST_CHAPTER;
    child.group.visible=trollProgress[1]<1 || index===LAST_CHAPTER;
    actors.visible=intro!==null || index===LAST_CHAPTER || !!escape;
    portal.group.visible=chapter.portal!==null && (attack===null || attack>5.9);
    if(chapter.portal && portal.group.visible) {
      const {x}=chapter.portal;
      trollWarps.forEach((warp,i)=>warp.update(trollProgress[i],x,portal.group.position.y,.82));
      spiderWarp.update(spiderProgress,x,portal.group.position.y,.82);
      wizardWarp.update(wizardProgress,x,portal.group.position.y,.82);
      const enemyFlare=Math.max(...[...trollProgress,spiderProgress,wizardProgress].map(progress=>Math.sin(progress*Math.PI)));
      portal.update(time,ready || intruders,Math.max(playerFlare,enemyFlare));
    } else {
      for(const effect of trollWarps) effect.reset();
      spiderWarp.reset();wizardWarp.reset();
    }
    trolls.forEach((troll,i)=>{troll.group.visible=intruders && trollProgress[i]<1;});
    spider.visible=intruders && spiderProgress<1;
    wizard.visible=intruders && wizardProgress<1;
    const hang=intro===null ? 1 : T.MathUtils.smoothstep(intro,.44,1.74);
    shirt.position.set(3.96,T.MathUtils.lerp(.79,1.41,hang),.085);
    shirt.rotation.z=(1-hang)*.17+Math.sin(time*3.1)*.056*hang;
    towel.rotation.z=Math.sin(time*2.7+.8)*.047;
    const playing=attack===null ? 0 : 1-T.MathUtils.smoothstep(attack,.26,1.33);
    const knocking=call(attack ?? familyTime);
    toy.position.set(2.74+Math.sin((intro ?? 0)*5.6)*.17*playing,.1*knocking,0);
    toy.rotation.z=.14*knocking;
    if(intro===null) {
      if(index===LAST_CHAPTER) {
        wife.group.scale.setScalar(1.02);child.group.scale.setScalar(.73);
        walk(wife,19.5,SURFACE_Y,-1,time,0);
        walk(child,18.3,SURFACE_Y,-1,time,.20);
        toy.position.x=18-COTTAGE_X;
        child.arms[1].rotation.z=.99-.63*knocking;
        const rumble=Math.abs(shudder(familyTime-homeReply));
        child.head.rotation.z=-.12*knocking+.32*rumble;
        wife.head.rotation.z=.18*rumble;
        toy.position.y+=.16*rumble;
        toy.rotation.z-=.23*rumble;
      } else if(escape?.kind==='child' && chapter.portal) {
        const troll=trolls[1];
        const {x,y}=chapter.portal;
        const run=T.MathUtils.smoothstep(glimpse,0,.24)*(1-escapeWarp);
        const travel=1-(1-glimpse)**1.5;
        troll.group.visible=true;
        walk(troll,T.MathUtils.lerp(escape.startX,x-.04,travel),y-.88,-1,.26+glimpse*.70,run);
        troll.group.position.z=1.12;
        troll.group.scale.set(-1.64,1.64,1.64);
        troll.group.rotation.z=.15*run;
        troll.arms[1].rotation.z=.52;
        troll.arms[1].position.z=.36;
        walk(child,troll.group.position.x+.50,troll.group.position.y+1.20,-1,time,.20);
        child.group.position.z=troll.group.position.z+.36;
        child.group.scale.set(-.73,.73,.73);
        child.arms[0].rotation.z=2+.35*Math.sin(time*10);
        child.arms[1].rotation.z=1.24;
      }
      return;
    }
    const threatTime=attack ?? 0;
    const lift=T.MathUtils.smoothstep(threatTime,1.97,2.56);
    const alarm=T.MathUtils.smoothstep(threatTime,.26,1.33);
    if(intruders) {
      const approach=T.MathUtils.smoothstep(threatTime,.08,2.2);
      const flee=T.MathUtils.smoothstep(threatTime,2.53,6.70);
      const motion=Math.min(1,Math.sin(approach*Math.PI)*1.5+Math.sin(flee*Math.PI)*1.9);
      const facing=threatTime<2.53 ? -1 : 1;
      const grabGear=T.MathUtils.smoothstep(threatTime,2.01,2.28);
      const liftGear=T.MathUtils.smoothstep(threatTime,2.28,2.75);
      const bendForGear=T.MathUtils.smoothstep(threatTime,1.58,2.20)*(1-liftGear);
      trolls.forEach((troll,i)=>{
        const target=[22.94,21.14,24.76][i];
        const runToPortal=T.MathUtils.smoothstep(threatTime,2.53,COTTAGE_WARP_START.trolls[i]);
        const exitX=(chapter.portal?.x ?? 32.5)-.25;
        walk(troll,T.MathUtils.lerp(32.7+i*1.4,target,approach)+(exitX-target)*runToPortal,SURFACE_Y,
          facing,threatTime*(.83+i*.067),motion);
        troll.group.scale.setScalar(1.76-i*.12);
        troll.group.scale.x*=facing;
        troll.group.rotation.z=-facing*(.085+.10*motion);
        if(i<2) {
          troll.arms[1].rotation.z=T.MathUtils.lerp(troll.arms[1].rotation.z,.54,lift);
          troll.arms[1].position.z=.18+.24*lift;
        } else {
          troll.arms[1].rotation.z=.22+.18*Math.sin(threatTime*10)*motion;
          troll.group.position.y-=.20*bendForGear;
          troll.group.rotation.z-=facing*.20*bendForGear;
          const carryAngle=T.MathUtils.lerp(.18,1.12+.14*Math.sin(threatTime*12),liftGear);
          troll.arms[0].rotation.z=T.MathUtils.lerp(troll.arms[0].rotation.z,carryAngle,grabGear);
        }
      });
      if(grabGear>0) {
        trolls[2].arms[0].localToWorld(trollHand.set(0,-.44,.36));
        toolBag.position.lerp(trollHand,grabGear);
        toolBag.rotation.z=liftGear*(.14+.16*Math.sin(threatTime*12));
      }
      spider.position.set(T.MathUtils.lerp(30,26.58,approach)+5.92*flee,SURFACE_Y,.99);
      spider.scale.set(-facing,1,1);
      introSpider.pose(threatTime,motion);

      // Appear above the laundry so even a portrait viewport sees the cast.
      if(threatTime<.26)wizardWarp.update(.99*(1-threatTime/.26),wizardX(0),SURFACE_Y+3.45,.72);
      const cast=T.MathUtils.smoothstep(threatTime,.17,.37)*(1-T.MathUtils.smoothstep(threatTime,.66,1.18));
      const laugh=line?.speaker==='wizard' ? Math.min(1,(threatTime-line.start)*7,(line.end-threatTime)*7) : 0;
      const laughBeat=Math.sin(threatTime*24);
      wizard.position.set(wizardX(threatTime),
        SURFACE_Y+wizardHover(threatTime)+.06*Math.abs(Math.sin(threatTime*8))+.09*lift*laugh*Math.max(0,laughBeat),.72);
      wizard.scale.set(threatTime<4.3 ? -1 : 1,1,1);
      wizardUpper.rotation.z=lift*laugh*(.11+.045*laughBeat)-.04*Math.sin(threatTime*7);
      wizardCape.rotation.z=-.05-.08*Math.sin(threatTime*6)-.09*laugh*laughBeat;
      wizardHead.rotation.z=.06+.22*laugh+.085*laugh*laughBeat;
      staff.rotation.z=-.10+.17*Math.sin(threatTime*7)+laugh*.22-cast*.68;
      staffGlow.visible=wizardProgress<.20;
      staffGlow.material.opacity=.52+.19*laugh*(.5+.5*laughBeat)+cast*.45;
    }
    for(const [i,actor] of [wife,child].entries()) {
      const x=i===0 ? WIFE_X : CHILD_X;
      const seated=i===1 ? playing : 0;
      const support=trolls[i].group.position;
      const turn=T.MathUtils.smoothstep(threatTime,2.38,2.67);
      const shoulder=support.x+.48*(1-2*turn);
      walk(actor,T.MathUtils.lerp(x,shoulder,lift),SURFACE_Y-.345*seated+lift*(1.30-i*.14+.34*Math.sin(turn*Math.PI)),
        alarm<.74 ? 1 : -1,intro,lift*.52);
      actor.group.position.z+=.48*lift;
      const size=i===0 ? 1.02 : .73;
      actor.group.scale.set((alarm<.74 ? 1 : -1)*size,size,size);
      if(i===0) {
        const stretching=hang*(1-T.MathUtils.smoothstep(intro,1.76,2.45));
        actor.arms[0].rotation.z=T.MathUtils.lerp(.48+1.79*stretching,1.96+Math.sin(intro*14)*.35,alarm);
        actor.arms[1].rotation.z=T.MathUtils.lerp(.67+1.92*stretching,1.34+Math.sin(intro*12)*.26,alarm);
        actor.head.rotation.z=-.07+.21*stretching+.17*alarm;
        actor.arms[1].rotation.z-=.85*reply(threatTime);
      } else {
        actor.legs.forEach((leg,j)=>leg.rotation.z=T.MathUtils.lerp(leg.rotation.z,1.60-j*.13,seated));
        actor.knees.forEach((knee,j)=>knee.rotation.z=T.MathUtils.lerp(knee.rotation.z,-.17+j*.18,seated));
        actor.arms[0].rotation.z=T.MathUtils.lerp(.70+Math.sin(intro*5.6)*.19,2.03+Math.sin(intro*16)*.39,alarm);
        actor.arms[1].rotation.z=T.MathUtils.lerp(.99+Math.sin(intro*5.6+.7)*.23,1.19,alarm);
        actor.head.rotation.z=-.28*seated+.21*alarm;
        actor.arms[1].rotation.z-=.65*knocking;
      }
    }
    if(line?.speaker==='wizard') wizardSays(line.text);
    else if(line) {
      const actor=line.speaker==='wife' ? wife : child;
      say(line.text,actor.group.position.x,actor.group.position.y+(actor===wife ? 1.59 : 1.22));
    }
  }};
}
