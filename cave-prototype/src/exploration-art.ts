import * as T from 'three';
import {depthArt,enhancements} from './depths-art.ts';
import {buriedShell} from './mine-echo-art.ts';
import {pit} from './abyss.ts';
import {glow} from './art.ts';
import {spriteMap,spritePart} from './pixel-sheet.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import {framedPickup,positionPickup} from './gear-art.ts';
import {portalEffect} from './portal-effect.ts';
import {liftingGateArt} from './cave-trial-art.ts';
import {bolts,portals} from './relic-portals.ts';
import {runePixels} from './tomb.ts';
import {pixelRig} from './forest-enemies.ts';
import {vault} from './royal-vault.ts';
import {kingRig} from './royal-court.ts';
import {topple,deathFinish} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import type {Game} from './game.ts';
import {guardianChest} from './guardian-chest.ts';
import {arenas,bossChests,camps,treasures} from './exploration.ts';
import {seals,sealFlightTime} from './royal-seals.ts';

import {bearskinPixels} from './bearskin.ts';
const icons={...enhancements,bearskin:bearskinPixels,
  spool:[
    '..kkkkkkkkk..','.kywwyyyyygk.','.kggggggccck.','..kWlllTaak..',
    '..kllTWLLTk..','..kTWLLTaak..','..kLLTaalTk..','..kTaalLTak..',
    '..kalLTaaaakk','.kyyyyyyyygkk','.kcggggcccc.k','..kkkkkkkkk..'
  ],
  lining:[
    '..kkk...kkk..','.kywk...kyyk.','kcwykkkkkyyck','kcckhhyhhkcck',
    '.kkkcyccykkk.','..kRRckcRRk..','..kRckykcRk..','..kcywwwyck..',
    '..kRRckcRRk..','..kcRRyRRck..','..kyycccyyk..','...kkkkkkk...'
  ],
  coil:[
    '....kkkkkk...','...kwlllaak..','..kkhyyyyyck.','.kyycccckkkk.',
    '.kkkwlllaakk.','.kyyhhhhyyck.','.kccckkkkkkk.','..kkwlllaak..',
    '.kywyyyyyyck.','.kcckkkkcckk.','..klk..kak...','..kkk..kkk...'
  ],
  thermo:[
    '....kkkkkkk....','...kywyyyyyk...','..kygkkkkkgck..','..kcklhhhkkck..',
    '..kcknnnnkkck..','...kgcyyycgk...','.kkkggkkkggkkk.','kyycckyyykccyyk',
    'kggkRckhkcRkggk','kcckRRkykRRkcck','kkkkRRcccRRkkkk',
    '...kkygggykk...','...kckkkkkck...','...kkk...kkk...'
  ],
  bearing:[
    '....kkkkk....','..kkwhhhlkk..','.kwhkkkkklkak','.klkcyyycklk.',
    'khkcykkkyckak','kwkykwllkyktk','khkyklatlkyak','klkyklltkyktk',
    'kakcckkkccktk','.kakccycckak.','.kttkkkkkttk.','..kkaaaatkk..','....kkkkk....'
  ],
  wheel:['....kkkkk....','..kkywhcckk..','.kycckkkkkck.','.kckkkkkkkck.','kyckkkckkkcck','kwk.kcyck.kck','kycckywykccck','kck.kcyck.kck','kcckkkckkkyck','.kcckk.kkyck.','.kkcyk.kycck.','..kkcyyyckk..','....kkkkk....'],
  shell:['.....kkk.....','..kkkwhhkkk..','.kwlhwhwllhk.','kwalhwhllahlk','klatlwllatlhk','ktatlhhltatlk','.ktatlhltltk.','..kattlatak..','...kattatk...','...kwhlhlk...','....kkkkk....'],
  wing:['..........kkk','........kkyyk','......kkwycck','.....kwhcyck.','...kkwhhcckk.','..kwyyyccck..','.kyycchhkk...','.khlycckk....','.klcckk......','kyckk........','kck..........','kk...........'],
  gem:['....kkk....','...kywyk...','..kcwhcck..','.kcyrrcyck.','kywreercyyk','kcrewwercck','kccreeRRcck','.kccRRrcck.','..kccccck..','...kcyck...','....kkk....'],
  map:['.kkkkk...kkkkk','kwhhhpkkkhhhpk','kwhphhphhhhcpk','kwhhchphyhphpk','kwpphhphhchhpk','kwchhhprrhhppk','kwchhhprrhhppk','kwhhchphhhcppk','kwpphhphhhpppk','kwkkkhppkkpppk','kk...kkk..kkkk'],
  heart:['..kkk...kkk..','.kwwwk.kwwrk.','kwrrrrkrrrrrk','kwrrrrrrrrrRk','kcrrrrrrrrrRk','.kRrrrrrrrRk.','..kRrrrrrRk..','...kRrrrRk...','....kRRRk....','.....kRk.....','......k......'],
  glider:['.......kk.......','.....kkyykk.....','...kkyywwyykk...','.kkyycrwwrcyykk.','kyyrrRRyyRRrryyk','kkRkkkkyykkkkRkk','...kc..cc..ck...','....kc.cc.ck....','.....kcccck.....','......kkkk......'],
  tank:['....kkk....','...kyyyk...','....kgk....','..kkjjjkk..','.kwllaaatk.','.kwlaaaatk.','.kwllaaatk.','.kyyyyyccc.','.kwlaaaatk.','.kwlaaaatk.','.kggaattuk.','..kkkkkkk..'],
  key:['.........kkk..','........kyyyk.','.......kywkcyk','.......kykkkyk','......kycykyck','.....kyckkyck.','....kyck..kk..','...kyck.......','..kycck.......','.kyckck.......','kycykk........','.kkck.........','...k..........'],
  echo:['......k......','.....kwk.....','....kwllk....','...kwlllak...','..kwlllaatk..','.kwlllaatttk.','..kllaauttk..','...kllautk...','....klatk....','.....kak.....','......k......'],
  crown:['k.....k.....k','kyk..kyk..kyk','kcykkyyykkyck','kcyyywwyyycck','.kyyyRRyyyck.','.kcyyyyyyyck.','.kccccccccck.','.kyyyyyyyyck.','..kkkkkkkkk..']
};
// Bronze arches sit behind the player. The crest uses the exact pickup
// silhouette, recessed when empty and inlaid in colour once installed.
const arch=[
  '..........kkkkkkkkkk..........',
  '........kkoyhhhhhhypkk........',
  '......kkypccddddddccpykk......',
  '.....kypcdkknnnnnnkkdcpyk.....',
  '....kypdkk..........kkdpyk....',
  '...kypdk..............kcpyk...',
  '..kypdk................kdpyk..',
  '..kppk..................kppk..',
  '.kypdk..................kdpyk.',
  '.kcpdk..................kdpck.',
  'kkyyykk................kkyyykk',
  'khyyypk................kpyyyhk',
  'kcccpck................kcpccck',
  '.kkkkk..................kkkkk.',
  '.kpguk..................kguck.',
  '.kpguk..................kguck.',
  '.klfuk..................kfusk.',
  '.klfuk..................kfusk.',
  '.kgfuk..................kfusk.',
  '.kgfuk..................kfusk.',
  '.kgfuk..................kfusk.',
  '.kgfuk..................kfusk.',
  '.kgfuk..................kfusk.',
  '.kbfsk..................kbusk.',
  '.kbfsk..................kbusk.',
  '.kbfsk..................kbusk.',
  '.kccck..................kccck.',
  'khyypck................kcpyyhk',
  'kcppcck................kccppck',
  'kggfukk................kkufggk',
  'klgfugkkkkkkkkkkkkkkkkkkgufglk',
  'kffukkppppppppppppppppppkkuffk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk'
];
function socketRim(color:string){
    const crest=pixelRig({k:'#140d20',a:color,b:'#4d2a35',n:'#211832'});
    crest.piece([
      '.....kkkkkkk.....','...kkaaaaaaakk...','..kabbbbbbbbbak..',
      '.kabnnnnnnnnnbak.','.kabnnnnnnnnnbak.','kabnnnnnnnnnnnbak',
      'kabnnnnnnnnnnnbak','kabnnnnnnnnnnnbak','kabnnnnnnnnnnnbak',
      'kabnnnnnnnnnnnbak','kabnnnnnnnnnnnbak','.kabnnnnnnnnnbak.',
      '.kabnnnnnnnnnbak.','..kabbbbbbbbbak..','...kkaaaaaaakk...','.....kkkkkkk.....'
    ],0,8,0,8.5);
    return crest;
}
export const heartPixels=icons.heart;
export const mapPixels=icons.map;
export const safetyPixels=[icons.tank,icons.thermo];
// The same log bed and three cels are shared by every resting place.
export const hearth=[
  '....kkkk..........kkkk....',
  '...kpcBBkk......kkBCcBk...',
  '..kcycBBbbkk..kkbBBccgck..',
  '..kgbbcBBbbCCCkBBccBbbBk..',
  '...kkbBccOggggOOcBBbkkk...',
  '..kkmmkkbBCggCBbkkmmMkk...',
  '.kMhhMmkkcBCCBkkmMhhMmdk..',
  'kMmmmddkMhMkkMhhMmddmmMmk.',
  'kddkkkdmMmmdkmmmdkkkdddk..',
  '.kk...kkdddkdddddkk.kkk...',
  '........kkkkkkkkk.........'
];
export const tongues=[
  [
    '................','.........O......','........O.......','.......CO.......',
    '.......OgC......','...O..COgO......','......OgyO...O..','....C.OyygO..C..',
    '...COOgwwygCOC..','...OggwwwwgOgO..','..COygwwwwgygO..','..OgyyywwwyygC..',
    '...OgyyyyyygOC..','...COggyyyyOC...','....COOgggOC....','......CCCCC.....'
  ],[
    '......C.........','......O.........','......OO........','...O...gO.......',
    '.......OgO......','......COyO..O...','....OOOgygC.....','...COgOyygO..C..',
    '..COygyywyO.O...','..OgwwywwyOOgO..','..COywwwwyyygC..','...OyywwwyygOC..',
    '...COyyyyyygO...','....OggyyggOC...','.....COggOOC....','......CCCCC.....'
  ],[
    '................','................','.....O..........','...........O....',
    '.......O..O.....','......OO..O.....','..C..COgOggC....','..O.COyygygO....',
    '..OOggywwygOC...','..COgyywwwygOO..','..OyywwwwwyggC..','..CgyywwwyygO...',
    '...OggyyyyygOC..','...COggyyyggC...','....COOgggOC....','......CCCCC.....'
  ]
];

export function treasurePixels(t:typeof treasures[number]){
  if('rows' in t)return runePixels(t);
  return icons['icon' in t ? t.icon : t.label==='Heart container' ? 'heart' : t.id];
}

export function explorationArt(texture:T.Texture){
  const group=new T.Group();
  const crown=treasures.find(item=>item.id==='crown')!;
  const shell=buriedShell(group,texture,crown.x,pit.floor-.9);
  const vaultTrim=royalSockets(),depths=depthArt(group);
  group.add(vaultTrim.group);
  const shutters=bolts.map(({x,y,inside,height})=>{
    const lift=liftingGateArt(group,{x,bottom:y,top:y+height,width:.84});
    const latch=pixelRig();
    latch.piece([
      '...........kkk....','..kkk.....kyhok...','..kgk.....kyok....',
      'kkkgkkkkkkkockkkkk','khhghhhhhhhyyhhhyk','koogoooooooccoocck',
      'kkkgkkkkkkkkkkkkkk','..kgk.............','..kkk.............'
    ],0,0,.92,9,4);
    latch.group.scale.x=inside;
    latch.group.position.set(x+inside*.43,y+1.24,0);
    group.add(latch.group);
    return (t:number)=>{
      latch.group.visible=t<.18;
      latch.group.position.x=x+inside*(.43+t*2);
      lift(t);
    };
  });
  const gates=portals.map(gate=>{
    const {from,relic,color}=gate;
    const rig=pixelRig(),field=portalEffect(texture,true);
    rig.piece(arch,0,33,0,15);
    const crest=socketRim(color);
    crest.group.position.set(0,31/22,.02);
    for(const x of [-12.5,12.5])crest.piece(['.a.','aaa','.a.'],x,-9,.01,1.5);
    rig.group.add(crest.group);
    const rows=icons[relic.icon];
    const socket=spritePart([rows,rows[0].length,rows.length,rows[0].length/2,rows.length/2]);
    socket.position.set(0,31/22,.05);
    rig.group.add(socket);
    const halo=glow(texture,Number('0x'+color.slice(1)),1.9,1.9,0,31/22,.04,.6);
    rig.group.add(halo);
    rig.group.position.set(from.x,from.y,.57);rig.group.scale.setScalar(1.7);
    field.group.position.set(from.x,from.y+1.06,.34);
    field.group.scale.set(1.1,.95,1);
    group.add(rig.group,field.group);
    return {gate,rig,socket,field,halo};
  });
  const frames=Array.from({length:6},(_,i)=>guardianChest(i));
  const chests=bossChests.map(({id,x,y})=>{
    const stand=new T.Group();
    stand.position.set(x,y,.6);
    stand.scale.setScalar(2/3);
    const poses=frames.map(f=>f.clone());
    stand.add(...poses);
    group.add(stand);
    return {id,stand,poses,closed:false,openedAt:-Infinity};
  });
  const items=treasures.map(t=>{
    const match=portals.find(g=>g.relic.id===t.id);
    const color='rows' in t ? t.color : match?.color ?? '#ffb534';
    const item=framedPickup(treasurePixels(t),texture,color);
    if('rows' in t || arenas.some(a=>a.reward===t.id)){
      // Runes and boss prizes remain visible beyond the hero's lamp.
      for(const part of item.children)if(part instanceof T.Mesh){
        part.material.transparent=true;
        part.renderOrder=10;
      }
    }
    group.add(item);return item;
  });
  const flames=tongues.map(spriteMap);
  const fires=camps.map(c=>{
    const base=spritePart([hearth,26,11,13,11]);
    base.position.set(c.x,c.y-.09,-.22);
    const fire=new T.Mesh(new T.PlaneGeometry(16/22,16/22).translate(0,8/22,0),
      new T.MeshBasicMaterial({map:flames[0],alphaTest:.5}));
    fire.position.set(0,6/22,.02);
    const halo=glow(texture,0xff6821,2.7,2.5,0,.53,.04,.6);
    base.add(fire,halo);
    group.add(base);
    return {fire,halo};
  });
  // A pair of royal standards frame the King's reward on the vault floor.
  for(const x of [335.5,342.5]){
    const flag=pixelRig();
    flag.piece([
      'kykkkkkkkkkkkkkkkkkkkyk','yyhhhhhhhhhhhhhhhhhhhyy','koocccccccccccccccccook',
      '..krRyyyyyyyyyyyyyRrk..','..kryRRrrrrrrrrrRRyrk..','..kryRRrrrrrrrrrRRyrk..',
      '..kryRRrrrryrrrrRRyrk..','..kryRRyrryhyrrryRRyrk..',
      '..kryRRyyryyyrryyRRyrk..','..kryRRyyyyyyyyyRRyrk..','..kryRRoyyywyyyoRRyrk..',
      '..kryRRooooVooooRRyrk..','..kryRRrrrrrrrrrRRyrk..','..kryRRrrrrrrrrrRRyrk..',
      '..kryRRrrrrrrrrrRRyrk..','..kryRrrrrdrrdrrrRyrk..','..kryRrrdrddrddrrRyrk..',
      '..kryrrddddddddddryrk..','...kyyrdddddddddryyk...','....koyrddddddddryok....',
      '.....koyrdddddryok.....','......koyrdddryok......','.......koyrdryok.......',
      '........koyryok........','.........koyok.........','..........kok..........'
    ],0,0,0,11.5);
    flag.group.position.set(x,vault.ceiling,-.32);
    flag.group.scale.set(2.2,3.8,1);
    group.add(flag.group);
  }
  const wing=pixelRig();
  wing.piece(icons.glider,0,0,0,8,7);
  wing.group.scale.set(3.2,2.4,1);group.add(wing.group);
  return {group,shell,update(g:Game,x:number,y:number,time:number,pickupFrames:boolean){
    const e=g.expedition;
    group.visible=!!e;if(!e)return;
    shell(e.relics.has('crown') && e.newReward?.id!=='crown' ? Infinity : -1);
    vaultTrim.update(g,x,y);
    for(const c of chests){
      c.stand.visible=e.won.has(c.id);
      if(!c.stand.visible){c.closed=false;continue;}
      const closed=!e.looted.has(c.id);
      if(c.closed && !closed)c.openedAt=time;
      c.closed=closed;
      const frame=closed ? 0 : Math.min(5,1+Math.floor((time-c.openedAt)*12));
      c.poses.forEach((pose,i)=>pose.visible=i===frame);
    }
    depths(g,x,y,time);
    shutters.forEach((show,i)=>show(e.shortcuts[i].door.lift));
    for(const {gate,rig,socket,field,halo} of gates){
      const visible=Math.abs(gate.from.x-x)<40 && Math.abs(gate.from.y-y)<26;
      rig.group.visible=visible;
      field.group.visible=visible && e.linked(gate);
      if(!visible)continue;
      const installed=e.installed.has(gate.relic.id);
      halo.visible=!installed && !gate.from.returnOnly && e.relics.has(gate.relic.id);
      halo.material.opacity=.52+.19*Math.sin(4*time);
      socket.material.color.setScalar(installed || halo.visible ? 1 : .45);
      if(field.group.visible)field.update(time,true,0);
    }
    for(const [i,t] of treasures.entries()){
      items[i].visible=e.available(t.id);
      if(items[i].visible)positionPickup(items[i],t.x,t.y,time,i,pickupFrames,1.3);
    }
    fires.forEach(({fire,halo},i)=>{
      const lit=e.camp===i;
      fire.material.map=flames[Math.floor(time*8+i)%flames.length];
      fire.scale.set(lit ? 1.25 : 1,lit ? 1.38 : 1,1);
      halo.material.opacity=(lit ? .86 : .56)+.1*Math.sin(time*13+i);
    });
    wing.group.visible=e.gliding && !g.dead;
    wing.group.position.set(x,y+1.05,1.6);
  }};
}

// Each bronze dog slides out of the gate into its own fixed post. The
// medallions stay on the posts after the centre of the door lifts.
function royalSockets(){
  const {group,piece}=pixelRig();
  const rim=[
    '....kkkkkkk....','..kkyyyyyyokk..','.kyhbbbbbbbok..',
    '.khbnnnnnnnbok.','kybnnnnnnnnnbok','kybnnnnnnnnnbok',
    'khbnnnnnnnnnbok','khbnnnnnnnnnbok','kybnnnnnnnnnbok',
    'kybnnnnnnnnnbok','kobnnnnnnnnnbok','.kobnnnnnnnbck.',
    '..kocbbbbbcok..','...kkoooookk...','.....kkkkk.....'
  ];
  const latch=['kkkkkkkkkkkkkk','kyhhhhhhhhhyyk','kocccccccccook','kbddddddddddbk','kkkkkkkkkkkkkk'];
  const sockets=seals.map((seal,i)=>{
    const side=i%2 ? 1 : -1,px=side*17,py=71-27*Math.floor(i/2);
    piece(rim,px,py,.82,7.5,7.5);
    const bolt=piece(latch,px,py,.79,7,2.5);
    const icon=spritePart([seal.rows,9,9,4.5,4.5]);
    icon.position.set(px/22,py/22,.84);
    const flying=spritePart([seal.rows,16,16,8,8]);
    group.add(icon,flying);
    return {id:seal.id,side,icon,bolt,flying};
  });
  return {group,update(g:Game,x:number,y:number){
    const e=g.expedition!,door=g.keyDoor!;
    const near=Math.abs(x-door.x)<36 && Math.abs(y-door.y)<24;
    group.visible=near || !!e.prize;
    if(!group.visible)return;
    group.position.set(door.x,door.y,0);
    for(const {id,side,icon,bolt,flying} of sockets){
      const fixed=e.socketed.has(id),flight=e.fitting?.id===id ? e.fitting : undefined;
      const t=flight ? flight.time/sealFlightTime : 0;
      icon.material.color.setScalar(fixed ? 1 : .16);
      bolt.visible=!door.unlocked && !fixed;
      bolt.position.x=side*(8+10*T.MathUtils.smoothstep(t,.7,1))/22;
      flying.visible=!!flight || e.prize?.id===id;
      if(flight){
        flying.position.set(T.MathUtils.lerp(flight.start.x-door.x,icon.position.x,t),
          T.MathUtils.lerp(flight.start.y-door.y,icon.position.y,t)+.58*Math.sin(Math.PI*t),1.85);
        flying.scale.setScalar(1-.4375*t);
      }else if(e.prize?.id===id){
        const age=e.prize.time;
        flying.position.set(x-door.x,y-door.y+1.05+.4*Math.min(1,age*3),1.85);
        flying.scale.setScalar(1.35*(1-T.MathUtils.smoothstep(age,1.08,1.35)));
      }
    }
  }};
}

export function usurper(){
  const {king,crown}=kingRig();
  const mace=king.piece([
    '.........kk','...k....kyyk....k','...kyk..kyok..kyk','...kyykkoyookkyyk',
    '....kyyyyoyyyook','...kyyyokkkkoyook','..kooyokPReekoyock',
    'kkkyyokPRReRrkoyokkk','kyyyyoReRRRRrrooyyyk','.kkoyokrRRrrrkoyokk',
    '...kcooykrrrkyyck','...kcooyykkkyock','..koyykooyyyokook',
    '..kykk.kyyyyk.kok','..kk...kcoock..kk','.......kyyyyk','.......kcoock',
    ...Array(7).fill('........kock'),'......kkpppkk','.....kphhhppck','.....kccppppck',
    '.....kphhhhppk','......kccccck','.......koyok','........kyk','.........k'
  ],-20,22,.1,10,27);
  const boots=[-1,1].map(side=>king.piece([
    '..kkkkkkkkkk','..kRrrryyrrk','..kyyyoyyoyk','..kcccccccdk',
    '.kkyyyyyyyykk','kbbgggbbbbbbk','kmgggbbbssssk','kkkkkkkkkkkkk'
  ],side*13,8,.06,6));
  const {group}=king,death=deathFinish(group);
  alignActorSprites(group);
  return {group,update(m:PatrolMonster,time:number,seated=false,age=-1,volley=0,salute=0){
    group.visible=m.visible;if(!m.visible)return;
    const t=m.attackTime ?? -1,hit=m.rules.windup;
    const strike=T.MathUtils.smoothstep(t,hit-.2,hit)-T.MathUtils.smoothstep(t,hit+.17,hit+.7);
    const wind=salute || T.MathUtils.smoothstep(t,0,hit-.2)-T.MathUtils.smoothstep(t,hit-.2,hit);
    const collapse=age<0?0:T.MathUtils.smoothstep(age,1.47,2.1);
    group.scale.set(-m.facing,1,1);
    group.position.set(m.x,m.y,1.12);
    group.rotation.z=collapse*1.49;
    group.position.y+=collapse*.85;
    for(const boot of boots)boot.visible=seated;
    king.body.position.y=seated ? .15 : .075*Math.abs(Math.sin(m.stride));
    const brace=m.guardPose,charge=T.MathUtils.smoothstep(volley,0,.64);
    const heavy=salute || (m.attackPhase===2 ? wind : 0);
    mace.position.y=(22+Math.round(9*heavy)-(m.opening?7:0))/22;
    king.body.position.x=Math.round(-4*strike+3*wind-2*brace+2*charge)/22;
    king.body.position.y+=Math.round(-3*strike-2*brace-3*charge-(m.opening?2:0))/22;
    crown.rotation.z=age>=0 ? -.23 : 0;
    crown.position.y=(age>=0 ? 31 : 34+Math.round(Math.sin(time*4)+m.hitFlash*3))/22;
    mace.rotation.z=seated?-.36:.46-.93*wind+1.62*strike+collapse-.92*brace+.72*charge;
    mace.material.color.setRGB(1+charge*3+heavy*3,1-.54*wind+.5*brace,1-.76*wind+brace-.68*charge);
    if(age<0){
      if(!m.hearts)topple(group,m,1.15,.59);
      death.enemy(m);
    }else if(age>2.12)group.visible=false;
  }};
}
