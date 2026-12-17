import * as T from 'three';
import { glow, idleSpeechBubble } from './art.ts';
import { gearModel, lostGearEffect, shovelModel } from './gear-art.ts';
import { portalEffect, portalWarp } from './portal-effect.ts';
import { spiderModel } from './spider-art.ts';
import {
  AMBUSH_CHAPTER, AMBUSH_LAUGH_SECONDS, AMBUSH_SPELL_SECONDS, AMBUSH_WARP_START, COTTAGE_WARP_START, COTTAGE_X, INTRO_QUIET_SECONDS,
  LAST_CHAPTER, PORTAL_GLIMPSE_SECONDS, PORTAL_GLIMPSE_WARP_FRACTION, PORTAL_PACK_WARP, SURFACE_Y, introLineAt, type StoryChapter,
} from './story.ts';
import { upgrades } from './upgrades.ts';
import { MOUNTAIN_GEAR_LOSS } from './mountain-levels.ts';
import { dressRaid } from './emberdeep.ts';
import { KEEP, type WizardDuel } from './wizard-duel.ts';
import { royalCourt } from './royal-court.ts';
import { THRONE } from './upper-castle.ts';
import { deathFinish, topple } from './death-art.ts';

const WIFE_X=COTTAGE_X+3.45;
const CHILD_X=COTTAGE_X+2.13;
const ENEMY_WARP_SECONDS=.44;

export function storyArt(texture:T.Texture) {
  const root=new T.Group(),outside=new T.Group(),actors=new T.Group();
  const lostGear=lostGearEffect();
  root.add(outside,actors,lostGear.group);
  const box=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(1,1);
  const cone=new T.ConeGeometry(1,1,5),wheel=new T.CylinderGeometry(1,1,1,8);
  const materials=new Map<number,T.MeshStandardMaterial>();
  function part(parent:T.Group,color:number,x:number,y:number,z:number,w:number,h:number,d:number,geometry:T.BufferGeometry=box) {
    let material=materials.get(color);
    if(!material) {material=new T.MeshStandardMaterial({color,roughness:.88});materials.set(color,material);}
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);
    return mesh;
  }

  const yard=new T.Group();
  yard.position.set(COTTAGE_X,SURFACE_Y,1.15);outside.add(yard);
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

  function person(tunic:number,hair:number,size:number,troll=false) {
    const group=new T.Group();group.scale.setScalar(size);
    const skin=troll ? 0x626e49 : 0xe7b088;
    part(group,tunic,0,.77,0,troll ? .73 : .53,troll ? .67 : .58,troll ? .56 : .40);
    part(group,0x433832,0,.57,.03,troll ? .71 : .55,.09,troll ? .59 : .43);
    const head=new T.Group();head.position.set(troll ? .085 : 0,troll ? 1.24 : 1.28,0);group.add(head);
    if(troll) {
      part(group,0x292a27,-.015,.82,.295,.12,.61,.039).rotation.z=-.49;
      part(group,0xa18b69,.15,.575,.34,.15,.114,.05);
      part(head,skin,-.015,.015,0,.53,.44,.47);
      part(head,hair,-.121,.21,.012,.39,.18,.46);
      part(head,0x4a593d,.222,-.113,.055,.35,.20,.43);
      part(head,0x262522,.243,-.092,.279,.24,.080,.045).rotation.z=-.095;
      part(head,0xeee0ae,.234,-.057,.30,.043,.15,.043,cone).rotation.z=-.17;
      part(head,0xd3c394,.333,-.064,.27,.041,.125,.043,cone).rotation.z=-.27;
      part(head,0x32382d,.125,.082,.251,.22,.089,.056).rotation.z=-.27;
      const eye=part(head,0xffbc53,.168,.055,.287,.095,.035,.038);
      eye.rotation.z=-.28;eye.material.emissive.setHex(0xe28530);eye.material.emissiveIntensity=.72;
      part(head,skin,-.25,.04,.055,.29,.12,.22).rotation.z=.38;
    } else {
      part(head,skin,0,0,0,.43,.42,.37);
      part(head,hair,-.045,.16,.02,.47,.19,.41);
      part(head,0x2a2926,.115,.01,.193,.055,.05,.024);
      part(head,hair,-.19,-.03,.095,.15,.35,.25);
    }
    const arms=[],legs=[],knees=[];
    for(const side of [-1,1]) {
      const arm=new T.Group(),leg=new T.Group(),knee=new T.Group();
      arm.position.set(side*(troll ? .35 : .27),.94,side*(troll ? .19 : .14));
      leg.position.set(side*(troll ? .19 : .142),.56,side*.06);
      part(arm,tunic,0,-.17,0,troll ? .24 : .16,.34,troll ? .25 : .17);
      part(arm,skin,0,troll ? -.41 : -.37,0,troll ? .25 : .16,troll ? .25 : .14,troll ? .24 : .17);
      if(troll) {
        part(arm,0x424747,-.015,-.03,.015,.29,.23,.30).rotation.z=side*.16;
        part(arm,0x656960,-.08,.114,.045,.089,.22,.086,cone).rotation.z=.22;
        part(arm,0x484238,0,-.343,.021,.252,.093,.25);
      }
      part(leg,0x344342,0,-.114,0,troll ? .23 : .18,.26,.20);
      knee.position.y=-.23;leg.add(knee);
      part(knee,0x344342,0,-.11,0,troll ? .23 : .18,.24,.20);
      part(knee,0x38403b,.035,-.24,.015,troll ? .31 : .25,.13,.23);
      group.add(arm,leg);arms.push(arm);legs.push(leg);knees.push(knee);
    }
    actors.add(group);
    return {group,head,arms,legs,knees};
  }
  const wife=person(0x9b5260,0x52382c,1.02),child=person(0xcea74f,0x583e2c,.73);
  const trolls=[person(0x4c4233,0x333424,1.76,true),person(0x6a483a,0x3c3a2a,1.61,true),
    person(0x514e3a,0x333424,1.52,true)];
  const club=new T.Group();
  club.position.set(.03,-.43,.04);club.rotation.z=-.74;trolls[2].arms[0].add(club);
  part(club,0x5e4433,0,-.25,0,.116,.62,.12);
  part(club,0x735643,0,-.74,0,.29,.46,.28,sphere);
  for(const x of [-.14,.16]) part(club,0xa59a7d,x,-.74,.022,.09,.18,.09,cone).rotation.z=-Math.sign(x)*1.21;

  const introSpider=spiderModel(part,sphere,cone),spider=introSpider.group;
  actors.add(spider);

  const wizard=new T.Group(),wizardUpper=new T.Group(),wizardHead=new T.Group(),staff=new T.Group();
  actors.add(wizard);wizard.add(wizardUpper);wizardUpper.add(wizardHead,staff);
  const wizardCape=new T.Group();wizardCape.position.set(-.22,1.56,-.30);wizardUpper.add(wizardCape);
  const cape=new T.Shape().moveTo(.39,0).lineTo(-.29,.17).lineTo(-.60,-.43).lineTo(-1.28,-1.47)
    .lineTo(-.83,-1.29).lineTo(-.88,-1.54).lineTo(-.54,-1.37).lineTo(-.36,-1.56).lineTo(.45,-1.42);
  cape.closePath();
  wizardCape.add(new T.Mesh(new T.ShapeGeometry(cape),new T.MeshStandardMaterial({color:0x20172e,side:T.DoubleSide})));
  const robe=new T.CylinderGeometry(.32,.54,1,7);
  part(wizardUpper,0x271f34,0,.84,.04,1.07,1.60,.91,robe);
  part(wizardUpper,0x65314d,.18,.77,.44,.12,1.42,.09).rotation.z=-.14;
  part(wizardUpper,0x16141f,.045,.93,.35,.74,.15,.13);
  part(wizardUpper,0x947161,.20,.93,.45,.16,.14,.08).rotation.z=Math.PI/4;
  part(wizardUpper,0x38263d,-.28,1.46,.21,.76,.32,.39).rotation.z=-.22;
  part(wizardUpper,0x4a2d49,-.40,1.60,.23,.17,.48,.18,cone).rotation.z=.68;
  part(wizardUpper,0x352238,.36,1.36,.27,.54,.27,.27).rotation.z=-.55;
  wizardHead.position.set(.08,1.86,.04);
  part(wizardHead,0x2d1f39,-.10,.08,.04,.45,.45,.37,sphere);
  part(wizardHead,0x402746,-.23,.41,.035,.35,.85,.30,cone).rotation.z=.54;
  part(wizardHead,0x5e3a58,-.06,.22,.295,.33,.28,.16,sphere).rotation.z=-.17;
  part(wizardHead,0x110e1a,.075,.029,.327,.278,.286,.147,sphere).rotation.z=-.16;
  part(wizardHead,0x8c7d80,.151,-.11,.425,.21,.13,.084).rotation.z=-.23;
  part(wizardHead,0x8c7d80,.272,.016,.43,.08,.12,.07,cone).rotation.z=-1.85;
  for(const [x,y,width,tilt] of [[-.016,.077,.106,-.39],[.178,.072,.126,.34]]) {
    const eye=part(wizardHead,0xff7256,x,y,.47,width,.057,.032);
    eye.rotation.z=tilt;eye.material.emissive.setHex(0xfc3e24);eye.material.emissiveIntensity=1.5;
  }
  const wizardMouth=part(wizardHead,0x211423,.174,-.11,.48,.133,.035,.032);
  wizardMouth.rotation.z=.13;
  staff.position.set(.64,1.18,.31);
  part(staff,0x9b8585,-.076,0,.12,.17,.19,.16);
  part(staff,0x342538,.02,.08,.005,.11,2.55,.105);
  part(staff,0x825566,.01,1.24,.015,.25,.21,.24,wheel);
  for(const side of [-1,1]) {
    part(staff,0x493044,.02+side*.16,1.43,.022,.125,.43,.13,cone).rotation.z=side*-.27;
  }
  const crystal=new T.OctahedronGeometry();
  const staffStone=part(staff,0xcc6fe6,.02,1.52,.05,.139,.22,.12,crystal);
  staffStone.material.emissive.setHex(0xa936cd);staffStone.material.emissiveIntensity=1.1;
  const staffGlow=glow(texture,0xca58ed,1.32,1.35,.02,1.52,-.08,.56);
  staff.add(staffGlow);

  const portal=portalEffect(texture,true);root.add(portal.group);
  const escapePortal=portalEffect(texture,true);root.add(escapePortal.group);
  const trollWarps=[portalWarp(trolls[0].group,wife.group),portalWarp(trolls[1].group,child.group),portalWarp(trolls[2].group,toolBag)];
  const spiderWarp=portalWarp(spider), wizardWarp=portalWarp(wizard);
  const wizardDeath=deathFinish(wizard);
  const bubble=idleSpeechBubble();root.add(bubble.sprite);
  let court:ReturnType<typeof royalCourt>|undefined;
  function showCourt(t:number) {
    if(!court) {
      court=royalCourt();
      root.add(court.group);
    }
    if(t<5.55) {
      const y=court.update(t);
      actors.visible=court.group.visible=true;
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
      bubble.show(speaking ? 'My king, the prisoners!' : 'To the dungeons!',1-T.MathUtils.smoothstep(t,3.48,3.8));
      bubble.sprite.position.set(speaking ? 12.54 : 16.6,y+(speaking ? 3.65 : 4.1),1.85);
    } else {
      bubble.show('Locked',T.MathUtils.smoothstep(t,7.92,8.18)*(1-T.MathUtils.smoothstep(t,9.1,9.42)));
      bubble.sprite.position.set(THRONE.gate,31.28,1.85);
    }
    bubble.sprite.scale.multiplyScalar(1.4);
  }

  const gate=new T.Group(),plate=new T.Group(),gateDoor=new T.Group();
  root.add(gate);gate.add(plate,gateDoor);
  part(plate,0x443c2e,0,.03,0,1.95,.11,.73);
  part(plate,0xb99353,0,.105,.06,1.66,.08,.56);
  const plateLight=glow(texture,0xf5c071,2.4,.61,0,.11,.31,.52);plate.add(plateLight);
  const gateBars=[-.32,0,.32].map(x=>part(gateDoor,0x564f55,x,0,0,.19,1,.42));
  const gateStraps=Array.from({length:3},()=>part(gateDoor,0x987551,0,0,.20,.89,.16,.12));
  let gateOpenedAt:number|null=null;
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

  function showPackEscape({x,y}:{x:number;y:number},elapsed:number,time:number,ready:boolean,playerFlare:number) {
    const floor=y-.88,center=portal.group.position.y;
    outside.visible=false;
    actors.visible=true;
    wife.group.visible=child.group.visible=toolBag.visible=spider.visible=false;
    spiderWarp.reset();
    bubble.show(undefined);
    let flare=playerFlare;
    trolls.forEach((troll,i)=>{
      const start=PORTAL_PACK_WARP.trolls[i];
      const travel=T.MathUtils.smoothstep(elapsed,i*.12,start);
      const warp=T.MathUtils.clamp((elapsed-start)/PORTAL_PACK_WARP.duration,0,1);
      const stride=Math.min(1,1.8*Math.sin(travel*Math.PI));
      troll.group.visible=warp<1;
      walk(troll,T.MathUtils.lerp(x-2.4-i*1.35,x-.06,travel),floor,1,elapsed+i*.21,stride);
      troll.group.scale.setScalar(1.76-i*.12);
      troll.group.rotation.z=-.13*stride;
      if(i===2) troll.arms[0].rotation.z=-.58+.16*Math.sin(elapsed*11)*stride;
      trollWarps[i].update(warp,x,center,.82);
      flare=Math.max(flare,Math.sin(warp*Math.PI));
    });
    const wizardTravel=T.MathUtils.smoothstep(elapsed,.30,PORTAL_PACK_WARP.wizard);
    const wizardWarpProgress=T.MathUtils.clamp((elapsed-PORTAL_PACK_WARP.wizard)/PORTAL_PACK_WARP.duration,0,1);
    const glide=Math.sin(wizardTravel*Math.PI);
    wizard.visible=wizardWarpProgress<1;
    wizard.position.set(T.MathUtils.lerp(x-6.46,x,wizardTravel),floor+.14*glide,1.12);
    wizard.scale.set(elapsed<.30 ? -1 : 1,1,1);
    wizardUpper.rotation.z=-.15*glide;
    wizardHead.rotation.z=.13*(1-wizardTravel);
    wizardMouth.scale.y=.035;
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
        walk(captive,troll.group.position.x-.20,floor+1.04,facing,time,.14);
        captive.group.position.z=1.37;
        captive.group.scale.set(captiveSize*facing,captiveSize,captiveSize);
        captive.arms[0].rotation.z=1.42+.18*Math.sin(time*8);
        troll.arms[0].rotation.z=1.20;
        troll.arms[1].rotation.z=1.33;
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
    wizardMouth.scale.y=.038+laugh*(.065+.032*laughBeat);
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
    bubble.show(line,line ? Math.min(1,time*9+.15) : 0);
    bubble.sprite.position.set(wizard.position.x,wizard.position.y+3.38,1.85);
  }

  dressRaid(wife,child,trolls,wizardHead);
  const magic=new T.Group(),cage=new T.Group();
  root.add(magic);magic.add(cage);
  cage.position.set(KEEP.cage,KEEP.floor,1.52);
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
  const warning=Array.from({length:10},()=>new T.Mesh(box,violet));
  magic.add(castLight,...warning);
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
  function showDuel(duel:WizardDuel,time:number,flare:number){
    const {boss,aim,charge,bolts,rescue,blink}=duel;
    actors.visible=magic.visible=true;
    toolBag.visible=false;
    wizard.visible=boss.visible;
    wizard.position.set(boss.x,boss.y+(boss.hearts ? .07+.053*Math.sin(time*5) : 0),1.08);
    wizard.scale.set(boss.facing,1,1);
    if(!boss.hearts) topple(wizard,boss,1.14,.47);
    wizardUpper.rotation.z=-.13*charge+.23*boss.hitFlash;
    wizardCape.rotation.z=-.08-.09*Math.sin(time*4)-charge*.24;
    wizardHead.rotation.z=.13*charge;
    staff.rotation.z=-.15-1.22*charge;
    staffGlow.visible=boss.hearts>0;
    staffGlow.material.opacity=.46+charge*.54;
    wizardWarp.update(boss.hearts ? blink*.89 : 0,boss.x,boss.y+1.15,1);
    if(!boss.hearts) {
      wizardCape.rotation.z=-1.24*boss.collapse;
      wizardHead.rotation.z=-.22*boss.collapse;
      staff.rotation.z=0;
      wizardDeath.enemy(boss);
    }
    const from=boss.center;
    castLight.position.set(from.x,from.y,1.94);
    castLight.material.opacity=Math.max(charge*.8,boss.hitFlash,blink);
    warning.forEach((dot,i)=>{
      dot.visible=!!aim;
      if(!aim) return;
      const distance=.68+i*.37;
      dot.position.set(from.x+aim.x*distance,from.y+aim.y*distance,1.86);
      dot.scale.setScalar(.038+charge*.046);
      dot.rotation.z=Math.PI*.25;
    });
    shots.forEach((shot,i)=>{
      const bolt=bolts[i];
      shot.visible=!!bolt;
      if(!bolt) return;
      shot.position.set(bolt.position.x,bolt.position.y,1.93);
      shot.rotation.z=Math.atan2(bolt.direction.y,bolt.direction.x);
    });
    cage.visible=boss.visible;
    cage.scale.y=1-boss.defeat;
    violet.color.setHex(Math.sin(time*7)>0 ? 0xcd78ff : 0xb352ff);
    portal.group.visible=true;
    portal.update(time,!boss.visible,Math.max(flare,Math.sin(rescue*Math.PI)));
    for(const [i,actor] of [wife,child].entries()){
      const run=T.MathUtils.clamp((rescue-i*.18)/.82,0,1);
      const warp=T.MathUtils.smoothstep(run,.67,1);
      actor.group.visible=run<1;
      actor.group.scale.setScalar(i ? .73 : 1.02);
      walk(actor,T.MathUtils.lerp(KEEP.cage+(i ? -.55 : .53),KEEP.portal,run),KEEP.floor,run ? 1 : -1,time,run ? 1 : .16);
      if(!boss.hearts && !run) actor.arms[0].rotation.z=2+.35*Math.sin(time*12);
      trollWarps[i].update(warp,KEEP.portal,portal.group.position.y,.8);
    }
  }
  return {root,lostGear,portal:portal.group,update(chapter:StoryChapter|null,index:number,intro:number|null,portalGlimpse:number|null,ready:boolean,time:number,playerFlare:number,gateOpen:boolean,duel:WizardDuel|null) {
    root.visible=!!chapter;
    if(court) court.group.visible=false;
    if(!duel || duel.boss.hearts) {
      wizardDeath.reset();
      wizard.rotation.z=0;
    }
    magic.visible=false;
    if(!chapter) return;
    lostGear.update(chapter.mountain===0 && intro!==null ? intro-MOUNTAIN_GEAR_LOSS : null);
    const lesson=chapter.movementLesson;
    lessonCue.visible=!!lesson && intro===null;
    if(lesson) {
      lessonCue.position.set(lesson.cue.x,lesson.cue.y+.12,1.18);
      cueMaterial.color.set(upgrades[lesson.ability].color);
    }
    const mechanism=chapter.level.crateGate;
    gate.visible=!!mechanism;
    gateOpenedAt=mechanism && gateOpen ? gateOpenedAt ?? time : null;
    if(mechanism) {
      const {x,y,height}=mechanism.tiles;
      const lift=gateOpenedAt===null ? 0 : T.MathUtils.smoothstep(time-gateOpenedAt,0,.32);
      plate.position.set(mechanism.plate.x,mechanism.plate.y-.048*lift,1.16);
      plateLight.material.color.setHex(gateOpen ? 0x8feb87 : 0xf5c071);
      const remaining=height*(1-lift);
      gateDoor.visible=remaining>.14;
      gateDoor.position.set(x+.5,y+height-remaining/2,1.06);
      gateBars.forEach(bar=>{bar.scale.y=remaining;});
      gateStraps.forEach((strap,i)=>{strap.position.y=(i-1)*Math.max(0,remaining-1)/2;});
    }
    escapePortal.group.visible=spell.visible=strikeLight.visible=false;
    if(chapter.mountain!==undefined || chapter.environment) {
      outside.visible=false;
      actors.visible=false;
      wife.group.visible=child.group.visible=spider.visible=wizard.visible=false;
      for(const troll of trolls) troll.group.visible=false;
      spiderWarp.reset();
      bubble.show(undefined);
      if(duel) {
        showDuel(duel,time,playerFlare);
        return;
      }
      wizardWarp.reset();
      for(const warp of trollWarps) warp.reset();
      if(index===THRONE.id && intro!==null) showCourt(intro);
      portal.group.visible=!!chapter.portal && intro===null;
      if(chapter.portal && portal.group.visible) {
        portal.update(time,ready,playerFlare);
      }
      return;
    }
    if(index===AMBUSH_CHAPTER && intro!==null) {
      outside.visible=false;portal.group.visible=false;
      showAmbush(chapter,intro);
      return;
    }
    if(chapter.portalEscape?.kind==='pack' && chapter.portal) {
      showPackEscape(chapter.portal,portalGlimpse ?? 0,time,ready,playerFlare);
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
    toy.position.set(2.74+Math.sin((intro ?? 0)*5.6)*.17*playing,0,0);
    if(intro===null) {
      bubble.show(undefined);
      if(index===LAST_CHAPTER) {
        wife.group.scale.setScalar(1.02);child.group.scale.setScalar(.73);
        walk(wife,19.5,SURFACE_Y,-1,time,0);
        walk(child,18.3,SURFACE_Y,-1,time,.20);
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
        troll.arms[1].rotation.z=1.38;
        walk(child,troll.group.position.x-.32,troll.group.position.y+1.12,-1,time,.20);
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
        const target=[23.0,21.98,25.18][i];
        const runToPortal=T.MathUtils.smoothstep(threatTime,2.53,COTTAGE_WARP_START.trolls[i]);
        const exitX=(chapter.portal?.x ?? 32.5)-.25;
        walk(troll,T.MathUtils.lerp(32.7+i*1.4,target,approach)+(exitX-target)*runToPortal,SURFACE_Y,
          facing,threatTime*(.83+i*.067),motion);
        troll.group.scale.setScalar(1.76-i*.12);
        troll.group.scale.x*=facing;
        troll.group.rotation.z=-facing*(.085+.10*motion);
        if(i<2) troll.arms[0].rotation.z=T.MathUtils.lerp(troll.arms[0].rotation.z,1.38,lift);
        else {
          troll.arms[0].rotation.z=T.MathUtils.lerp(troll.arms[0].rotation.z,1.82,alarm*(1-flee));
          troll.group.position.y-=.20*bendForGear;
          troll.group.rotation.z-=facing*.20*bendForGear;
          const carryAngle=T.MathUtils.lerp(.18,1.12+.14*Math.sin(threatTime*12),liftGear);
          troll.arms[1].rotation.z=T.MathUtils.lerp(troll.arms[1].rotation.z,carryAngle,grabGear);
        }
      });
      if(grabGear>0) {
        trolls[2].arms[1].localToWorld(trollHand.set(0,-.44,.19));
        toolBag.position.lerp(trollHand,grabGear);
        toolBag.rotation.z=liftGear*(.14+.16*Math.sin(threatTime*12));
      }
      spider.position.set(T.MathUtils.lerp(30,25.8,approach)+6.7*flee,SURFACE_Y,.99);
      spider.scale.set(-facing,1,1);
      introSpider.pose(threatTime,motion);

      const wizardEntry=T.MathUtils.smoothstep(threatTime,.58,2.52);
      const wizardTurn=T.MathUtils.smoothstep(threatTime,2.6,4.35);
      const wizardExit=T.MathUtils.smoothstep(threatTime,4.3,7.28);
      const laugh=line?.speaker==='wizard' ? Math.min(1,(threatTime-line.start)*7,(line.end-threatTime)*7) : 0;
      const laughBeat=Math.sin(threatTime*24);
      wizard.position.set(T.MathUtils.lerp(36.8,28.15,wizardEntry)-3.4*wizardTurn+7.5*wizardExit,
        SURFACE_Y+.06*Math.abs(Math.sin(threatTime*8))+.09*lift*laugh*Math.max(0,laughBeat),.72);
      wizard.scale.set(threatTime<4.3 ? -1 : 1,1,1);
      wizardUpper.rotation.z=lift*laugh*(.11+.045*laughBeat)-.04*Math.sin(threatTime*7);
      wizardCape.rotation.z=-.05-.08*Math.sin(threatTime*6)-.09*laugh*laughBeat;
      wizardHead.rotation.z=.06+.22*laugh+.085*laugh*laughBeat;
      wizardMouth.scale.y=.038+laugh*(.065+.032*laughBeat);
      staff.rotation.z=-.10+.17*Math.sin(threatTime*7)+laugh*.22;
      staffGlow.visible=wizardProgress<.20;
      staffGlow.material.opacity=.52+.19*laugh*(.5+.5*laughBeat);
    }
    for(const [i,actor] of [wife,child].entries()) {
      const x=i===0 ? WIFE_X : CHILD_X;
      const seated=i===1 ? playing : 0;
      const support=trolls[i].group.position;
      walk(actor,T.MathUtils.lerp(x,support.x-.34,lift),SURFACE_Y-.345*seated+lift*(1.30-i*.14),
        alarm<.74 ? 1 : -1,intro,lift*.52);
      actor.group.position.z+=.48*lift;
      const size=i===0 ? 1.02 : .73;
      actor.group.scale.set((alarm<.74 ? 1 : -1)*size,size,size);
      if(i===0) {
        const stretching=hang*(1-T.MathUtils.smoothstep(intro,1.76,2.45));
        actor.arms[0].rotation.z=T.MathUtils.lerp(.48+1.79*stretching,1.96+Math.sin(intro*14)*.35,alarm);
        actor.arms[1].rotation.z=T.MathUtils.lerp(.67+1.92*stretching,1.34+Math.sin(intro*12)*.26,alarm);
        actor.head.rotation.z=-.07+.21*stretching+.17*alarm;
      } else {
        actor.legs.forEach((leg,j)=>leg.rotation.z=T.MathUtils.lerp(leg.rotation.z,1.60-j*.13,seated));
        actor.knees.forEach((knee,j)=>knee.rotation.z=T.MathUtils.lerp(knee.rotation.z,-.17+j*.18,seated));
        actor.arms[0].rotation.z=T.MathUtils.lerp(.70+Math.sin(intro*5.6)*.19,2.03+Math.sin(intro*16)*.39,alarm);
        actor.arms[1].rotation.z=T.MathUtils.lerp(.99+Math.sin(intro*5.6+.7)*.23,1.19,alarm);
        actor.head.rotation.z=-.28*seated+.21*alarm;
      }
    }
    bubble.show(line?.text,line ? Math.min(1,(threatTime-line.start)*10,(line.end-threatTime)*9) : 0);
    if(line && bubble.sprite.visible) {
      if(line.speaker==='wizard') {
        bubble.sprite.position.set(wizard.position.x+.28,wizard.position.y+3.40,1.85);
      } else {
        const actor=line.speaker==='wife' ? wife : child;
        bubble.sprite.position.set(actor.group.position.x-.39,actor.group.position.y+(actor===wife ? 1.84 : 1.42),1.85);
      }
      bubble.sprite.scale.multiplyScalar(1.46);
    }
  }};
}
