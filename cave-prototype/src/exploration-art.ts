import * as T from 'three';
import {depthArt,enhancements} from './depths-art.ts';
import {glow} from './art.ts';
import {spriteMap,spritePart} from './pixel-sheet.ts';
import {portalEffect} from './portal-effect.ts';
import {liftingGateArt} from './cave-trial-art.ts';
import {bolts,portals} from './relic-portals.ts';
import {pixelRig} from './forest-enemies.ts';
import {vault} from './royal-vault.ts';
import {kingRig} from './royal-court.ts';
import {topple,deathFinish} from './death-art.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import type {Game} from './game.ts';
import {camps,treasures} from './exploration.ts';
import {seals,sealFlightTime} from './royal-seals.ts';

const icons={...enhancements,
  lining:[
    '..kkk...kkk..','.kywk...kyyk.','kowykkkkkyyok','kookhhyhhkook',
    '.kkkoyooykkk.','..krrokorrk..','..krokykork..','..koywwwyok..',
    '..krrokorrk..','..korryrrok..','..kyyoooyyk..','...kkkkkkk...'
  ],
  coil:[
    '....kkkkkk...','...kwiiiaak..','..kkhyyyyyok.','.kyyooookkkk.',
    '.kkkwiiiaakk.','.kyyhhhhyyok.','.koookkkkkkk.','..kkwiiiaak..',
    '.kywyyyyyyok.','.kookkkkookk.','..kik..kak...','..kkk..kkk...'
  ],
  thermo:[
    '....kkkkkkk....','...kywyyyyyk...','..kygkkkkkgok..','..koklhhhkkok..',
    '..koknnnnkkok..','...kgoyyyogk...','.kkkggkkkggkkk.','kyyookyyykooyyk',
    'kggkrokhkorkggk','kookrrkykrrkook','kkkkrrooorrkkkk',
    '...kkygggykk...','...kokkkkkok...','...kkk...kkk...'
  ],
  bearing:[
    '....kkkkk....','..kkwhhhikk..','.kwhkkkkkikak','.kikoyyyokik.',
    'khkoykkkyokak','kwkykwiikyktk','khkykiatikyak','kikykiitkyktk',
    'kakookkkooktk','.kakooyookak.','.kttkkkkkttk.','..kkaaaatkk..','....kkkkk....'
  ],
  wheel:['....kkkkk....','..kkywhookk..','.kyockkkkkok.','.kokkkkkkkok.','kyckkkokkkock','kwk.koyok.kok','kyookywykoook','kok.koyok.kck','kockkkokkkyck','.kockk.kkyok.','.kkoyk.kyock.','..kkoyyyokk..','....kkkkk....'],
  shell:['.....kkk.....','..kkkwhhkkk..','.kwihwhwiihk.','kwaihwhiiahik','kiatiwiiatihk','ktatihhitatik','.ktatihititk.','..kattiatak..','...kattatk...','...kwhihik...','....kkkkk....'],
  wing:['..........kkk','........kkyyk','......kkwyock','.....kwhoyok.','...kkwhhockk.','..kwyyyoook..','.kyyoohhkk...','.khiyookk....','.kiookk......','kyokk........','kok..........','kk...........'],
  gem:['....kkk....','...kywyk...','..kowhook..','.koyRRoyok.','kywRPPRoyyk','koRPwwPRook','kcoRPPVrock','.kcoVVRook.','..kcoocck..','...koyok...','....kkk....'],
  map:['.kkkkk...kkkkk','kwhhhpkkkhhhpk','kwhphhphhhhcpk','kwhhchphyhphpk','kwpphhphhchhpk','kwchhhpRRhhppk','kwchhhpRRhhppk','kwhhchphhhcppk','kwpphhphhhpppk','kwkkkhppkkpppk','kk...kkk..kkkk'],
  heart:['..kkk...kkk..','.kwwwk.kwwRk.','kwRRRRkRRRRRk','kwRRRRRRRRRrk','koRRRRRRRRRrk','.krRRRRRRRrk.','..krRRRRRrk..','...krRRRrk...','....krrrk....','.....krk.....','......k......'],
  glider:['.......kk.......','.....kkyykk.....','...kkyywwyykk...','.kkyyoRwwRoyykk.','kyyRRrryyrrRRyyk','kkrkkkkyykkkkrkk','...kc..cc..ck...','....kc.cc.ck....','.....kcccck.....','......kkkk......'],
  tank:['....kkk....','...kyyyk...','....kgk....','..kkjjjkk..','.kwiiaaatk.','.kwiaaaatk.','.kwiiaaatk.','.kyyyyyooc.','.kwiaaaatk.','.kwiaaaatk.','.kggaattuk.','..kkkkkkk..'],
  key:['.........kkk..','........kyyyk.','.......kywkoyk','.......kykkkyk','......kyoykyok','.....kyokkyok.','....kyok..kk..','...kyok.......','..kyook.......','.kyokok.......','kyoykk........','.kkok.........','...k..........'],
  echo:['......k......','.....kwk.....','....kwiik....','...kwiiiak...','..kwiiiaatk..','.kwiiiaatttk.','..kiiaauttk..','...kiiautk...','....kiatk....','.....kak.....','......k......'],
  crown:['k.....k.....k','kyk..kyk..kyk','koykkyyykkyok','koyyywwyyyook','.kyyyVVyyyok.','.koyyyyyyyck.','.kocccccccck.','.kyyyyyyyyok.','..kkkkkkkkk..']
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
// The same log bed and three cels are shared by every resting place.
const hearth=[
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
const tongues=[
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

export function explorationArt(texture:T.Texture){
  const group=new T.Group();
  const vaultTrim=royalSockets(),depths=depthArt(group);
  group.add(vaultTrim.group);
  const shutters=bolts.map(({x,y,inside})=>{
    const lift=liftingGateArt(group,{x,bottom:y,top:y+3,width:.84});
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
    const socket=rig.piece(rows,0,31,.05,rows[0].length/2,rows.length/2);
    rig.group.position.set(from.x,from.y,.57);rig.group.scale.setScalar(1.7);
    field.group.position.set(from.x,from.y+1.06,.34);
    field.group.scale.set(1.1,.95,1);
    group.add(rig.group,field.group);
    return {gate,rig,socket,field};
  });
  const items=treasures.map(t=>{
    const rig=pixelRig(),rows=icons['icon' in t?t.icon:t.id==='heart1'||t.id==='heart2'||t.id==='heart3'||t.id==='heart4'||t.id==='heart5'||t.id==='heart6'||t.id==='heart7'?'heart':t.id];
    const match=portals.find(g=>g.relic.id===t.id);
    if(match){
      rig.group.add(socketRim(match.color).group);
      rig.piece(rows,0,0,.03,rows[0].length/2,rows.length/2);
    }else rig.piece(rows,0,0,0,Math.floor(rows[0].length/2),5);
    rig.group.scale.setScalar(1.45);
    group.add(rig.group);return rig.group;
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
  const shock=[-1,1].map(side=>{
    const rig=pixelRig();
    rig.piece([
      '....................y.......',
      '.............o..............',
      '..................o..o......',
      '.................oy....r....',
      '...........y.....oyr........',
      '......o........royyr........',
      '..........rr..royhyo........',
      '...........oryoywhyo...o....',
      '....y....r..oyywwhyo..o.....',
      '........ro.roywwwwyo.oo.....',
      '....r....oryyhwwwwhoyr......',
      '.......rooyhwwwwwhyyyro.....',
      '...rroooyyhhwwwyyyyyorr.....',
      'ooyyyyyhywwwhhyyooorr.......',
      '....rrrrrooorr..............'
    ],0,0,0,18,14);
    rig.group.position.z=1.28;
    group.add(rig.group);
    return {side,mesh:rig.group};
  });
  const wing=pixelRig();
  wing.piece(icons.glider,0,0,0,8,7);
  wing.group.scale.set(3.2,2.4,1);group.add(wing.group);
  return {group,update(g:Game,x:number,y:number,time:number){
    const e=g.expedition;
    group.visible=!!e;if(!e)return;
    vaultTrim.update(g,x,y);
    depths(g,x,y,time);
    for(const {side,mesh} of shock){
      const {origin,radius}=e.slam,front=origin+side*radius;
      mesh.visible=radius>=0 && front>=vault.left && front<vault.right && !g.dead;
      if(mesh.visible){
        mesh.position.set(front,vault.floor+.04,1.28);
        mesh.scale.set(side*1.35,1.2+.22*Math.sin(13*radius),1);
      }
    }
    shutters.forEach((show,i)=>show(e.shortcuts[i].door.lift));
    for(const {gate,rig,socket,field} of gates){
      const visible=Math.abs(gate.from.x-x)<40 && Math.abs(gate.from.y-y)<26;
      rig.group.visible=visible;
      field.group.visible=visible && e.linked(gate);
      if(!visible)continue;
      socket.material.color.setScalar(e.installed.has(gate.relic.id) ? 1 :
        e.relics.has(gate.relic.id) ? .52+.25*Math.sin(5*time) : .22);
      if(field.group.visible)field.update(time,true,0);
    }
    for(const [i,t] of treasures.entries()){
      items[i].visible=e.available(t.id);
      items[i].position.set(t.x,t.y+.085*Math.sin(3*time+i),1.3);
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
  const mace=king.piece(['....kyk....','..kkkykkk..','.kgyyyyogk.','kguyRRRyugk','.kgyyyyojk.','..kkkykkk..','....kyk....','....kck....','....kck....','....kck....','....kck....','....kck....','....kck....','....kck....','....kck....','....kck....','...kpppk...','...kccck...','....kyk....'], -12,13,.1,5,17);
  const {group}=king,death=deathFinish(group);
  return {group,update(m:PatrolMonster,time:number){
    group.visible=m.visible;if(!m.visible)return;
    const t=m.attackTime ?? -1,hit=m.rules.windup;
    const strike=T.MathUtils.smoothstep(t,hit-.2,hit)-T.MathUtils.smoothstep(t,hit+.17,hit+.7);
    const wind=T.MathUtils.smoothstep(t,0,hit-.2)-T.MathUtils.smoothstep(t,hit-.2,hit);
    group.scale.set(-m.facing*1.72,1.72,1);
    group.position.set(m.x,m.y,1.12);
    group.rotation.z=0;
    king.body.position.y=.075*Math.abs(Math.sin(m.stride));
    king.body.rotation.z=.21*strike-.1*wind;
    crown.rotation.z=Math.sin(time*4)*.06+m.hitFlash*.37;
    mace.rotation.z=.46-.93*wind+1.62*strike;
    mace.material.color.setRGB(1,1-.54*wind,1-.76*wind);
    if(!m.hearts)topple(group,m,1.15,.59);
    death.enemy(m);
  }};
}
