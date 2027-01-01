import * as T from 'three';
import {depthArt,enhancements} from './depths-art.ts';
import {buriedShell} from './mine-echo-art.ts';
import {pit} from './abyss.ts';
import {glow} from './art.ts';
import {campfire} from './fire-art.ts';
import {alignActorSprites,pixelLayers,spriteMap,spritePart} from './pixel-sheet.ts';
import {framedPickup,positionPickup} from './gear-art.ts';
import {portalEffect} from './portal-effect.ts';
import {liftingGateArt} from './cave-trial-art.ts';
import {boardingHatches,bootVault,deck} from './coastal-pass.ts';
import {depth} from './world-depth.ts';
import {orchidStatue} from './seal-guardian-art.ts';
import {riverCoil,shrineGate} from './river-coil.ts';
import {panel} from './woodland-art.ts';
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
  orchidHeart:[
    '..kkk...kkk..','.kLLLkkkLLLk.','kLYYLkkkLYYLk','kLkkkLVkkkLLk',
    '.kPwwPVPPPVk.','.kPPRRPRRRVk.','..kPRRRRRVk..','...kPRRRVk...',
    '....kPRVk....','.....kVk.....','......k......'
  ],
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
  glider:[
    '........kkkkk...','.....kkkywwyykk.','...kkywwgrrrrgyk','..kyygrrggyywygk',
    '.kgrgyyggkkkkkk.','kRkkk..kck..kck.','kk....kck...kck.',
    '.....kck....kck.','.....kyggggggyk.','......kkkkkkkk..'
  ],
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

// Glove-height control bar and swept wing share the miner's mirrored pixel grid.
// The far strut passes behind the helmet, including when a hand is using a tool.
export function deployedGlider(){
  const sail=[
    '.......................kkkkkkkkkkk',
    '....................kkkywwwwwwwwyykkkkkk',
    '.................kkkywwwwwwwwwwwwwnnnyyykkkk',
    '..............kkkywwwwwwnnnnyggggggggggggyyykkk',
    '............kkywwwwnnyygggggccccBBBBBBBccgggyyykk',
    '..........kkywwnnnygggccBBBBbbbbbbbbbBBBBBBccggyykk',
    '........kkynnyyggccBBbbbRRRRrrrrrrryyrrrrRRRbbBcgyykk',
    '......kkyyyggcBBbbRRRrrrrreeeeeeeeywwyeeerrrrRRbBgyyyk',
    '....kkyyggcBbbRRrrrreeeeOOOggggggywggwyyyyyyyyyyyywwwyk',
    '...kyyggcBbRRrrreeOOOgggyyyyyyyyyywggwyywwwwwwyyyygggyk',
    '..kygccBbRrreeOOggyyyyywwwwwwwnnnnywwyggggggggcccBBBkk',
    '.kygcBbrreOggyyyywwwwnnnnnnyygggggcggccBBBBBbbkkkkkk',
    'kygBbrrOggyywwwnnnyyggggggcccBBBBbbkkkkkkkkkk',
    'kBbrreggyyyynyygggcccBBBBbbkkkkkkkk',
    'kbrOgyyygggcccBBBbbkkkkkk',
    'kggggccBBBbbkkkkkk',
    'kBBbbbkkkkkk',
    '.kkkkk'
  ];
  const frame=[
    '...............kkkkkkkkk',
    '..............kByyyyyggBk',
    '.............kcBkkkkkkkBck',
    '............kcBk.......kBck',
    '...........kcBk.........kBck',
    '..........kgBk...........kBgk',
    '.........kgBk.............kBgk',
    '........kgBk...............kBgk',
    '.......kgBk.................kBgk',
    '......kgBk...................kBgk',
    '.....kgBk....................kBgk',
    '....kgBk.....................kBgk',
    '....kcBk.....................kBck',
    '...kcBk......................kBck',
    '...kcBk......................kBck',
    '..kcBk.......................kBck',
    '..kcBk.......................kBck',
    '.kcBk........................kBck',
    '.kcBk........................kBck',
    'kygBk........................kBgyk',
    'kBck.........................kkcBk',
    'kBk...........................kBBk',
    'kygkkkkkkkkkkkkkkkkkkkkkkkkkkkkgyk',
    '.kBcyggcccBBBBBBBBBBBBBBBcccggycBk',
    '..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk'
  ];
  // Only the two pennants flutter. Their knot stays fixed at the wingtip.
  const tails=[[
    '....kkkkkk.....kkk',
    '.kkkrrreeekkkkkywk',
    'kkRRRkkrrreeeRkggk',
    '..kkk..kkkrrRkkBk',
    '..........kkkbrk',
    '...........krrk',
    '......kkkkkerk',
    '....kkrrrrRRk',
    '...kRRkkkkkk',
    '...kkk'
  ],[
    '........kkkk...kkk',
    '.....kkkreeekkkywk',
    '..kkkrrreeRrrRkggk',
    '.krrrRRkkkRRRkkBk',
    'kRRkkk....kkkbrk',
    'kk.....kkkkerrk',
    '.....kkrrreRRk',
    '....krrRkkkkk',
    '....kkkk'
  ],[
    '...............kkk',
    '...........kkkkywk',
    'kk......kkkreekggk',
    'kRkkkkkkreeRRkkBk',
    '.krrrreeRRkkkbrk',
    '..kkRRRkkkerrrk',
    '....kkk.kerRRk',
    '......kkrRkkk',
    '.....krRRk',
    '.....kkkk'
  ],[
    'kk.............kkk',
    'kRkk.........kkywk',
    '.krrkk.....kkekggk',
    '..kreekkkkkerkkBk',
    '...kRreeerrRkbrk',
    '....kkRRRkkkrrk',
    '......kkk..kerk',
    '.......kkkerRk',
    '.....kkrrRRkk',
    '....kRRkkkk',
    '....kkk'
  ]];
  const [rows,...rest]=tails.map(tail=>pixelLayers([frame,29,12],[sail,13,0],[tail,0,14]));
  const wing=spritePart([rows,Math.max(...rows.map(row=>row.length)),rows.length,45,41]);
  const frames=[wing.material.map,...rest.map(spriteMap)];
  wing.position.z=-.22;
  wing.visible=false;
  return {wing,update(open:boolean,time:number){
    wing.visible=open;
    if(open)wing.material.map=frames[Math.floor(time*10)%frames.length];
  }};
}
export const heartPixels=icons.heart;
export const mapPixels=icons.map;
export const safetyPixels=[icons.tank,icons.thermo];
export function treasurePixels(t:typeof treasures[number]){
  if('rows' in t)return runePixels(t);
  return icons['icon' in t ? t.icon : t.label==='Heart container' ? 'heart' : t.id];
}

export function explorationArt(texture:T.Texture){
  const group=new T.Group();
  const crown=treasures.find(item=>item.id==='crown')!;
  const shell=buriedShell(group,texture,crown.x,pit.floor-.9);
  const vaultTrim=royalSockets(),depths=depthArt(group);
  const {gate,bed,plate}=bootVault;
  const shrine=liftingGateArt(group,shrineGate);
  const statue=orchidStatue();
  statue.position.set(riverCoil.x,riverCoil.y+depth,.74);
  group.add(statue);
  const socket=pixelRig();
  socket.piece(['.kkk.kkk.','kyyykyyyk','kykkkkkgk','kykkkkkgk','.kgkkkgk.','..kgkgk..','...kgk...','....k....'],0,0,.24,4,4);
  socket.group.position.set(riverCoil.x-.76,riverCoil.y+depth+1.5,.76);
  group.add(socket.group);
  const grate=liftingGateArt(group,{x:gate,bottom:bed,top:bed+3,width:.84});
  const pedal=panel(group,plate,bed-.09,.9,2,8/22,22);
  const pad=pedal.rect;
  pad(0,0,44,7,'#191329');pad(2,2,40,4,'#a75728');pad(2,5,40,2,'#ffcb56');
  for(let i=5;i<41;i+=7)pad(i,2,3,3,'#ffef9d');
  const link=panel(group,(gate+plate)/2,bed-.12,.87,plate-gate,5/22,22).rect;
  for(let i=0;i<55;i+=6){
    link(i,0,7,5,'#211731');link(i+1,1,5,3,'#db8733');link(i+2,2,3,1,'#392131');
  }
  const hatches=boardingHatches.map(({x,width})=>{
    const hatch=panel(group,x,deck-.32,.8,width,.32,22);
    const w=width*22;
    hatch.rect(0,0,w,7,'#11121e');hatch.rect(1,1,w-2,5,'#414857');hatch.rect(1,5,w-2,1,'#afc4ce');
    for(let i=3;i<w-1;i+=18)hatch.rect(i,1,2,3,'#8194a4');
    return hatch.mesh;
  });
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
  const fires=camps.map(c=>{
    const fire=campfire(texture,c.x,c.y);
    group.add(fire.base);
    return fire;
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
    for(const mesh of hatches)mesh.visible=e.cove.sealed;
    grate(e.cove.grate.lift);
    shrine(e.shrineDoor.lift);
    statue.visible=!e.won.has('serpent') && e.active?.boss!=='serpent';
    socket.group.visible=statue.visible && !e.relics.has('orchidHeart');
    pedal.mesh.position.y=bed+.21-(g.owned.has('gravityBoots') && !e.cove.trapped ? .17 : 0);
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
      if(items[i].visible){
        const raised=!t.id.startsWith('heart') && !('icon' in t) && !('rows' in t) &&
          t.id!=='key' && t.id!=='crown' && !g.cave.solid[Math.floor(t.x)+(Math.floor(t.y)+1)*g.cave.width];
        positionPickup(items[i],t.x,t.y+(raised ? .32 : 0),time,i,pickupFrames,1.3);
      }
    }
    fires.forEach((fire,i)=>fire.update(time,e.camp===i));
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
    group.visible=seated || m.visible;if(!group.visible)return;
    if(seated)death.reset();
    const t=m.attackTime ?? -1,hit=m.rules.windup;
    const strike=T.MathUtils.smoothstep(t,hit-.2,hit)-T.MathUtils.smoothstep(t,hit+.17,hit+.7);
    const wind=salute || T.MathUtils.smoothstep(t,0,hit-.2)-T.MathUtils.smoothstep(t,hit-.2,hit);
    const collapse=age<0?0:T.MathUtils.smoothstep(age,1.47,2.1);
    group.scale.set(seated ? -1 : -m.facing,1,1);
    const anchor=seated ? m.spawnPoint : m;
    group.position.set(anchor.x,anchor.y,1.12);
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
    if(age<0 && !seated){
      if(!m.hearts)topple(group,m,1.15,.59);
      death.enemy(m);
    }else if(age>2.12)group.visible=false;
  }};
}
