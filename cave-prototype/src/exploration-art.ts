import * as T from 'three';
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

const icons={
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
export function explorationArt(texture:T.Texture){
  const group=new T.Group();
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
    const rig=pixelRig(),rows=icons['icon' in t?t.icon:t.id==='heart1'||t.id==='heart2'||t.id==='heart3'?'heart':t.id];
    const match=portals.find(g=>g.relic.id===t.id);
    if(match){
      rig.group.add(socketRim(match.color).group);
      rig.piece(rows,0,0,.03,rows[0].length/2,rows.length/2);
    }else rig.piece(rows,0,0,0,Math.floor(rows[0].length/2),5);
    rig.group.scale.setScalar(1.45);
    group.add(rig.group);return rig.group;
  });
  const fires=camps.map(c=>{
    const rig=pixelRig();
    rig.piece(['..kkk......kkk..','.kgfgkk..kkgguk.','kufkkcokkoockkuk','.kkcckkcckkcckk.','..kkkkkkkkkkkk..'],0,5,0,8);
    const flame=rig.piece(['....o.....','....oo....','...oyoo...','..ooyyo.o.','o.oywyooyo','ooyywwyyo.','.oywwwyyo.','.ooyyyoo..','..rooor...'],0,4,.02,5,9);
    rig.group.position.set(c.x,c.y,1.08);group.add(rig.group);
    return flame;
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
    fires.forEach((f,i)=>{f.scale.y=(e.camp===i ? 1.65 : 1)+.14*Math.sin(13*time+i);});
    wing.group.visible=e.gliding && !g.dead;
    wing.group.position.set(x,y+1.05,1.6);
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
