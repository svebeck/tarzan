import { expeditionHealth } from './enemy-catalog.ts';
import {surveyTiles} from './survey.ts';
import {Abyss,lastFire,pit,crackFloor} from './abyss.ts';
import {GreatDrain} from './great-drain.ts';
import {Tomb,tombRunes,atTomb} from './tomb.ts';
import {Purveyor,sealGold} from './mora.ts';
import {chambers} from './forgotten-depths.ts';
import {glassHeart,settlementAt} from './lost-settlements.ts';
import {passageCamps} from './deep-passages.ts';
import {stairs} from './deep-world.ts';
import {depth,raised,deepCamps} from './world-depth.ts';
import type { Game } from './game.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import {KeyDoor} from './key-door.ts';
import {Cove,deck} from './coastal-pass.ts';
import {bolts,portalAt,relicClues,safeLanding,socketFor,type Passage} from './relic-portals.ts';
import {insideVault,vault} from './royal-vault.ts';
import {seals,sealFlightTime,type SealId} from './royal-seals.ts';
import {summit,summitFire,iceHeart,peakCamps} from './high-pass.ts';
import {riverCoil,gliderRoost,coffin,shrineGate} from './river-coil.ts';
import {burialChamber,burialFire,tombFire} from './sun-tomb.ts';
import {lookout,lairFire,lair} from './forest-canopy.ts';
import {mineFire,mineHeart} from './shovel-mine.ts';
import {finds,silkCamp} from './underworld.ts';
import { Material } from './generator.ts';
import {foundry} from './iron-centipede.ts';
import {isUpgrade} from './upgrades.ts';

export type Point={x:number;y:number};
export const coveFire={x:41,y:95};
const cryptFire={x:304,y:13};
export const upperCamps=[
  {x:140,y:98},{x:73,y:97},{x:222,y:98},{x:288,y:66},
  {x:331,y:39},cryptFire,{x:422,y:97},{x:535,y:113},mineFire,silkCamp,lookout,coveFire,tombFire,summitFire
];
export const camps=[...upperCamps.map(raised),...deepCamps,burialFire,lastFire,...passageCamps,raised(lairFire),...peakCamps.map(raised)];
export const treasures=[...([
  ...finds,
  mineHeart,
  {id:'map',x:154.6,y:94.8,label:'Cartographer’s map'},
  {id:'echo',x:112,y:39.8,label:'Echo crystal · Reveals nearby chambers on the map'},
  {id:'glider',x:gliderRoost.x,y:gliderRoost.y+.8,label:'Glider · Hold jump while falling'},
  {id:'heart1',x:175.5,y:114.8,label:'Heart container'},
  {id:'heart10',x:91,y:90.8,label:'Heart container'},
  {id:'heart2',x:471,y:39.8,label:'Heart container'},
  {id:'heart3',x:iceHeart.x,y:iceHeart.y+.8,label:'Heart container'},
  {id:'bearskin',x:lair.x,y:lair.y+.8,label:'Bearskin Armour · Rest at a fire to recharge'},
  {id:'tank',x:riverCoil.x,y:riverCoil.y+.8,label:'Air tank · Double oxygen'},
  {id:'key',x:302,y:39.8,label:'Royal vault key'},
  ] as const).map(raised),
  {id:'orchidHeart',x:coffin.x,y:coffin.y+.9,label:'Orchid Heart · Return to the Viper statue above the crypt'},
  ...tombRunes,
  {id:'thermo',x:241.5,y:21.8,label:'Thermo Suit · Cool off on dry rock'},
  {id:'lining',x:163,y:20.8,label:'Fireproof lining · Longer lava dives'},
  {id:'coil',x:244,y:85.5,label:'Copper coil · Faster jet pack refuelling'},
  {id:'heart4',x:31,y:34.8,label:'Heart container'},
  {id:'heart5',x:597,y:94.8,label:'Heart container'},
  ...chambers,glassHeart,
  {id:'heart13',x:foundry.x,y:foundry.y+.8,label:'Heart container'},
  {id:'heart11',x:293,y:83.8,label:'Heart container'},
  {id:'heart12',x:495.5,y:89.8,label:'Heart container'},
  {id:'crown',x:260,y:3.8,label:'The crown is yours.'}
] as const;
export type Relic=typeof treasures[number]['id'];
export const heartContainers=treasures.filter(t=>t.id.startsWith('heart'));
export const arenas=[...([
  {id:'bear',x:lair.x,y:lair.y,rx:12,ry:7,reward:'bearskin'},
  {id:'webSpider',x:163,y:39,rx:16,ry:9,reward:'roll'},
  {id:'captain',x:17,y:95,rx:12,ry:10,reward:'grapple'},
  {id:'serpent',...riverCoil,rx:14,ry:8,reward:'tank'},
  {id:'yeti',x:summit.x,y:summit.y,rx:17,ry:14,reward:'jet'},
  {id:'wizard',x:298,y:39,rx:14,ry:12,reward:'key'},
  ] as const).map(raised),
  {id:'pharaoh',...burialChamber,rx:7,ry:7,reward:'drill'},
  {id:'centipede',...foundry,rx:11,ry:6.99,reward:'heart13'},
  {id:'king',x:339,y:13,rx:19,ry:8,reward:undefined},
  {id:'demon',x:266,y:3,rx:17,ry:7,reward:'crown'}
] as const;
export type Encounter=typeof arenas[number];
// The vault key and finale crown have their own scenes. The Centipede's
// container is the chest's permanent heart, not a second item.
export const bossChests=arenas.map(({id,x,y,reward})=>({id,x:x+2,y,
  item:reward==='key' || reward==='crown' || reward==='heart13' ? undefined : reward}));
export {mapWater,mapLava,mapAir,mapMarsh,mapMud} from './survey.ts';

// Only the local arena simulates a boss. Its chest stays in the arena.
export class Expedition {
  readonly bosses=new Map<PatrolMonster,Encounter>();
  readonly won=new Set<Encounter['id']>();
  readonly looted=new Set<Encounter['id']>();
  // Pre-chest saves already awarded these hearts on victory.
  readonly pendingHearts=new Set<Encounter['id']>();
  readonly socketed=new Set<SealId>();
  bearskin=0;
  vaultSeen=false;
  fitting?:{id:SealId;start:Point;time:number};
  boltClick=false;
  prize?:{id:SealId;time:number};
  get vaultReady(){return this.socketed.size===seals.length;}
  get sealCount(){return seals.filter(s=>this.won.has(s.id)).length;}
  readonly city=new GreatDrain();
  readonly tomb:Tomb;
  readonly abyss:Abyss;
  readonly purse=new Purveyor();
  readonly torchCapacity=6;
  torchStock=this.torchCapacity;
  addTorches(count:number){
    const added=Math.min(count,this.torchCapacity-this.torchStock);
    this.torchStock+=added;
    return added;
  }
  readonly relics=new Set<Relic>();
  readonly shortcuts;
  readonly cove:Cove;
  readonly shrineDoor:KeyDoor;
  private readonly coffinLatch;
  private sawStatue=false;
  openedShortcut?:KeyDoor;
  readonly discovered=new Set<string>();
  readonly installed=new Set<typeof finds[number]['id']>();
  onPortalPower?:(linked:boolean)=>void;
  readonly chart:Uint8Array;
  readonly pins:Point[]=[];
  readonly visited=new Set<number>();
  camp=-1;
  private resting=-1;
  active?:PatrolMonster;
  notice='';
  revision=0;
  gliding=false;
  heardLocksmith=false;
  readonly answered=new Set<number>();
  get descentComplete(){return this.answered.size===stairs.length;}
  private echoAt=0;
  constructor(game:Game) {
    this.tomb=new Tomb(game);
    this.cove=new Cove(game);
    this.coffinLatch=game.machinery.devices.find(d=>d.id==='sarcophagus');
    this.shrineDoor=new KeyDoor(game.physics,shrineGate.x,shrineGate.bottom,shrineGate.top-shrineGate.bottom);
    this.abyss=new Abyss(game);
    this.shortcuts=bolts.map(b=>({...b,door:new KeyDoor(game.physics,b.x,b.y,b.height)}));
    this.chart=new Uint8Array(game.cave.solid.length);
    for(const enemy of game.monsters) {
      enemy.setExpeditionHealth(expeditionHealth(enemy,enemy.y-depth));
      const id=enemy.bossId;
      if(!id)continue;
      const arena=arenas.find(a=>a.id===id);
      if(arena)this.bosses.set(enemy,arena);
    }
  }
  newReward?:typeof treasures[number];
  get findsCount(){return finds.filter(t=>this.relics.has(t.id)).length;}
  get maxHearts() {
    // The optional Centipede heart is counted in the relic collection.
    let guardians=0;
    for(const id of this.won)if(id!=='centipede' && !this.pendingHearts.has(id))guardians++;
    return 3+guardians+heartContainers.reduce((count,t)=>count+Number(this.relics.has(t.id)),0);
  }
  get checkpoint() {
    const fire=camps[this.camp];
    return fire && {x:fire.x,y:fire.y+.9};
  }
  progress(){
    return {torchStock:this.torchStock,bearskin:this.bearskin,bearskinPending:this.won.has('bear') && !this.relics.has('bearskin'),relics:[...this.relics],won:[...this.won],looted:[...this.looted],pendingHearts:[...this.pendingHearts],purse:this.purse.save(),
      cityDrained:this.city.opened,draining:this.city.busy,tombSockets:[...this.tomb.fitted],installed:[...this.installed],socketed:[...this.socketed]};
  }
  onDeath(game:Game){
    this.cove.reset();
    this.purse.drop(game);
    this.fitting=this.prize=this.newReward=undefined;
    this.boltClick=this.gliding=false;
    this.notice='';
    this.resting=this.camp;
    this.revision++;
  }
  resumeCamp(camp:number){
    // Continue beside a fire without triggering another rest.
    this.camp=this.resting=camp;
  }
  available(id:Relic) {
    if(id==='orchidHeart' && (!this.coffinLatch?.latched || this.won.has('serpent')))return false;
    if(id==='heart13' && this.pendingHearts.has('centipede'))return false;
    if((id==='bearskin' && !this.looted.has('bear')) || (id==='tank' && !this.looted.has('serpent')))return false;
    const guardian=arenas.find(a=>a.reward===id);
    return !this.relics.has(id) && (!guardian || this.won.has(guardian.id));
  }
  victory(game:Game,arena:Encounter,restoring=false) {
    if(this.won.has(arena.id))return;
    this.won.add(arena.id);
    if(arena.id==='serpent'){
      if(restoring)this.shrineDoor.restoreOpen();
      else this.shrineDoor.unlocked=true;
    }
    if(arena.id==='captain'){
      this.cove.seal(false);
      const door=this.shortcuts.find(s=>s.id==='sea')!.door;
      if(restoring)door.restoreOpen();
      else door.unlocked=true;
    }
    if(!restoring){
      this.pendingHearts.add(arena.id);
      this.purse.coins+=sealGold;
    }
    const seal=seals.find(s=>s.id===arena.id);
    if(seal && !restoring){
      this.prize={id:seal.id,time:0};
      this.notice=seal.name+' seal · '+this.sealCount+'/'+seals.length+' for the Royal Vault · +'+sealGold+' gold';
    }
    if(arena.id==='king'){
      if(restoring){
        crackFloor(game);
        for(const guard of this.abyss.guards)guard.setSummoned(false);
      }else this.abyss.transform(game.king!);
    }
    if(arena.id==='demon')this.abyss.clear();
    this.revision++;
  }
  leave(game:Game) {
    const boss=this.active;
    if(!boss)return;
    const arena=this.bosses.get(boss)!;
    if(!boss.hearts)this.victory(game,arena);
    if(arena.id==='captain' && boss.hearts){
      this.cove.seal(false);
      const door=this.shortcuts.find(s=>s.id==='sea')!.door;
      if(door.unlocked)door.restoreOpen();
    }
    boss.resetBoss();
    if(arena.id==='webSpider'){
      game.webs?.clear();
      if(game.stolenPickup) {
        game.owned.add(game.stolenPickup.kind);
        game.stolenPickup=null;
      }
    }
    if(arena.id==='yeti')game.yeti?.clear();
    boss.slam?.clear();
    if(arena.id==='king' || arena.id==='demon')this.abyss.clear();
    if(arena.id==='king' && boss.hearts)
      for(const guard of this.abyss.guards)guard.setSummoned(true);
    this.active=undefined;
  }
  linked({relic,from,to}:Passage){
    // A concealed return landing is reachable from its far arch immediately.
    // Finding the mine side first never grants a ride into unvisited territory.
    return this.installed.has(relic.id) && this.discovered.has(from.id) &&
      (to.shortcut || this.discovered.has(to.id));
  }
  unknownReturn({to}:Passage){
    return to.shortcut && !this.discovered.has(to.id);
  }
  arrive(gate:Passage){
    if(!this.discovered.has(gate.to.id)){
      this.discovered.add(gate.to.id);
      this.revision++;
    }
    this.notice='';
  }
  private discover(gate:Passage){
    if(this.discovered.has(gate.from.id))return;
    this.discovered.add(gate.from.id);
    this.revision++;
    if(this.linked(gate) && !this.unknownReturn(gate)){
      this.notice='Portal linked · '+gate.to.name;
      this.onPortalPower?.(true);
    }
  }
  portalHint(game:Game,gate:Passage){
    const {relic,to}=gate;
    if(game.rolling)return 'Press Up to stand in the arch.';
    if(gate.from.returnOnly && !this.installed.has(relic.id))return 'Power this arch from the other side.';
    if(!this.installed.has(relic.id)){
      return this.relics.has(relic.id) ? 'Press Up to install '+relic.label+'.' :
        'Find the '+relic.label+' '+relicClues[relic.id]+'.';
    }
    if(!this.linked(gate))return 'Socket powered · Visit the portal at '+to.name+'.';
    if(!safeLanding(game,to))return 'The far landing is blocked.';
    if(this.unknownReturn(gate))return 'Press Up to try the shortcut.';
    return 'Press Up to travel to '+to.name+'.';
  }
  // One fresh Up press installs OR travels. Walking across an active portal
  // and holding the input through arrival must never send the player back.
  usePortal(game:Game){
    const gate=portalAt(game.player.translation());
    if(!gate || !game.grounded || game.dead || game.stunned || game.rolling || game.grapple.deployed)return;
    this.discover(gate);
    const {relic,to}=gate;
    if(!gate.from.returnOnly && !this.installed.has(relic.id) && this.relics.has(relic.id)){
      this.installed.add(relic.id);
      this.onPortalPower?.(this.linked(gate));
      this.revision++;
      this.notice=relic.label+' installed · '+(this.unknownReturn(gate) ? 'Shortcut ready' :
        (this.linked(gate)?'Linked to ':'Find the portal in ')+to.name);
      return;
    }
    if(!this.linked(gate) || !safeLanding(game,to)){
      this.notice=this.portalHint(game,gate);
      return;
    }
    return gate;
  }
  private updateSeals(game:Game,p:Point,dt:number){
    this.boltClick=false;
    if(this.prize && (this.prize.time+=dt)>1.35)this.prize=undefined;
    const door=game.keyDoor;
    if(!door || door.unlocked)return;
    if(!this.vaultSeen && Math.abs(door.x-p.x)<7 && p.y>=door.y && p.y<door.y+4){
      this.vaultSeen=true;
      this.revision++;
    }
    // KeyDoor tests reach and line of sight. A seal already in flight
    // finishes even if the player backs away. The next one waits.
    if(this.fitting){
      this.fitting.time+=dt;
      if(this.fitting.time<sealFlightTime)return;
      this.socketed.add(this.fitting.id);
      this.fitting=undefined;
      this.boltClick=true;
      this.revision++;
    }
    if(!door.needsKey || this.vaultReady)return;
    const next=seals.find(s=>this.won.has(s.id) && !this.socketed.has(s.id));
    if(next)this.fitting={id:next.id,start:{x:p.x,y:p.y+.25},time:0};
  }
  chestAt(p:Point){
    if(this.looted.size===this.won.size)return;
    return bossChests.find(c=>this.won.has(c.id) && !this.looted.has(c.id) &&
      Math.abs(p.x-c.x)<=2.2 && Math.abs(p.y-c.y-.8)<=1.15);
  }
  openChest(game:Game,p:Point){
    const chest=this.chestAt(p);
    if(!chest)return false;
    this.looted.add(chest.id);
    let item=chest.item;
    if(item && isUpgrade(item)){
      if(game.owned.has(item))item=undefined;
      else game.owned.add(item);
    }else if(item){
      if(this.relics.has(item))item=undefined;
      else{
        this.relics.add(item);
        if(item==='bearskin')this.bearskin=1;
        if(item==='tank')game.oxygen=game.maxOxygen;
      }
    }
    const heart=this.pendingHearts.delete(chest.id);
    if(heart && chest.id==='centipede')this.relics.add('heart13');
    // Non-seal bosses pay the victory coins out of their chest.
    const gold=heart && !seals.some(s=>s.id===chest.id) ? 5-sealGold : 5;
    this.purse.coins+=gold;
    const point={x:chest.x,y:chest.y+.9};
    game.rewards.onChestGold?.(point,'chest');
    this.revision++;
    return {item,gold,...point};
  }
  update(game:Game,p:Point,tick:number,dt:number) {
    this.purse.tick(game,dt);
    this.updateSeals(game,p,dt);
    this.openedShortcut=undefined;
    if(!this.sawStatue && Math.abs(p.x-riverCoil.x)<6 && Math.abs(p.y-riverCoil.y-depth)<3 &&
       !this.won.has('serpent') && !this.relics.has('orchidHeart')){
      this.sawStatue=true;
      this.notice='A heart-shaped hollow… There’s a crypt beneath the western ladder.';
    }
    if(this.shrineDoor.unlocked && this.shrineDoor.lift<1){
      if(!this.shrineDoor.lift)this.openedShortcut=this.shrineDoor;
      this.shrineDoor.step(game.physics,p,p.y-game.footOffset,true,dt);
    }
    if(this.cove.step(game,p,dt)){
      this.openedShortcut=this.cove.grate;
      this.notice='Grate open · Follow the lower tunnel left and surface.';
      this.revision++;
    }
    for(const {id,door,x,inside} of this.shortcuts){
      if(id==='sea' && this.cove.sealed){
        if(door.lift>0)door.setLift(Math.max(0,door.lift-4*dt));
        continue;
      }
      if(door.lift===1)continue;
      if(door.step(game.physics,p,p.y-game.footOffset,(p.x-x)*inside>0,dt)){
        this.openedShortcut=door;
        this.revision++;
      }
    }
    const gate=portalAt(p);
    if(gate && game.grounded)this.discover(gate);
    let next:PatrolMonster|undefined;
    for(const [boss,a] of this.bosses) {
      if(a.id==='serpent' && (!this.relics.has('orchidHeart') || p.x>=shrineGate.x ||
         this.active!==boss && (p.x<436 || p.y<a.y || p.y>a.y+5)))continue;
      if(a.id==='captain' && this.active===boss && boss.hearts && p.x<31.5 && p.y>=deck-.4 && p.y<deck+18){
        next=boss;
        break;
      }
      // Keep the lair engaged on the landing until the player steps off
      // the cliff. A mauling can throw the hero straight through the camp.
      if(a.id==='bear' && this.active===boss && boss.hearts &&
        p.x>=a.x-16 && p.x<=a.x+a.rx && p.y>=a.y-.25 && p.y<=a.y+a.ry){
        next=boss;
        break;
      }
      // A hit at the edge is not a retreat. Give the player time to
      // recover control and step back before resetting the encounter.
      if(boss===this.active && boss.hearts && game.combatGrace &&
        Math.abs(p.x-a.x)<=a.rx+4 && p.y>=a.y-1 && p.y<=a.y+a.ry){
        next=boss;
        break;
      }
      if(a.id==='king'){
        // A charge can push the player back into the doorway. Require a
        // real retreat before restoring both guards and the king.
        const doorway=boss===this.active && p.x>=vault.left-2.5 && p.x<vault.left &&
          p.y>=vault.floor && p.y<vault.ceiling;
        if(boss.hearts && (insideVault(p) || doorway)){next=boss;break;}
        continue;
      }
      if(a.id==='demon' && (!this.won.has('king') || p.y>=10 || p.x<pit.left || p.x>=pit.right || p.y<pit.floor))continue;
      // Wait until the climber is actually in the gallery, below the bell shaft.
      if(a.id==='wizard' && this.active!==boss &&
        (p.y<a.y || p.y>a.y+4 || p.x<286 || p.x>309))continue;
      if((a.id==='pharaoh' || a.id==='captain') && p.y<a.y)continue;
      // Wait until the climber is on the lip. Falling into the bowl
      // still lets them climb back without resetting the fight.
      if(boss.guardian?.kind==='bellwing' && this.active!==boss && (p.x<a.x-9 || p.y<a.y))continue;
      const bottom=a.id==='yeti' ? summit.landing.y+depth-1 : a.id==='centipede' ? a.y-1 : a.y-3;
      if(boss.hearts && Math.abs(p.x-a.x)<=a.rx && p.y>=bottom && p.y<=a.y+a.ry) {
        next=boss;break;
      }
    }
    if(next!==this.active) {
      this.leave(game);
      this.active=next;
      if(next?.boss==='captain'){
        this.cove.seal(true);
        this.openedShortcut=this.shortcuts.find(s=>s.id==='sea')!.door;
      }
    }
    if(!this.heardLocksmith && !this.won.has('wizard') && p.x>=288 && p.x<=314 && p.y>=103+depth && p.y<112+depth){
      this.heardLocksmith=true;
      this.revision++;
      this.notice='Three knocks from the bell shaft below…';
    }
    if(game.hasKey && this.tomb.opened && Math.abs(p.x-275)<3.5){
      const step=stairs.findIndex(f=>Math.abs(p.y-(f.y-2))<3.8);
      if(step>=0 && !this.answered.has(step)){
        this.answered.add(step);
        this.revision++;
      }
    }
    // The cottage spawn is just east of the hearth, clear of the flames.
    const fire=camps.findIndex((c,i)=>Math.hypot(c.x-p.x,c.y+.8-p.y)<(i===0?1.65:1.25));
    if(fire!==this.resting){
      this.resting=fire;
      if(fire>=0 && !this.active){
        if(this.relics.has('bearskin'))this.bearskin=1;
        this.camp=fire;this.visited.add(fire);
        game.hearts=this.maxHearts;
        game.resetPatrols(p);
        const refilled=this.addTorches(this.torchCapacity);
        this.notice=refilled ? 'Camp saved · Torches refilled' : 'Rested · Camp saved';
        this.revision++;
      }
    }
    for(const t of treasures) {
      if(Math.hypot(t.x-p.x,t.y-p.y)>.94 || !this.available(t.id))continue;
      this.relics.add(t.id);
      if(t.id==='spool' || !('icon' in t) && t.id!=='key')this.newReward=t;
      if(t.id.startsWith('heart'))game.hearts=this.maxHearts;
      if(t.id==='bearskin')this.bearskin=1;
      if(t.id==='key')game.hasKey=true;
      if(t.id==='mask')game.oxygen=game.maxOxygen;
      if(t.id==='twin')game.fuel=game.maxFuel;
      if(t.id==='cable')game.grapple.range=22;
      if('icon' in t){
        game.hearts=this.maxHearts;
        const socket=socketFor(t.id);
        if(!socket)this.notice=t.label+' · '+this.findsCount+'/'+finds.length+' finds · Hearts restored';
        else if(t.id==='spool')this.notice='Silk spool · Fits the arch to the left';
        else this.notice=t.label+' · Fits the arch in '+socket.from.name;
      }else this.notice=t.label;
      this.revision++;
    }
    if(tick%8===1)this.survey(game,p);
    if(this.relics.has('echo') && tick>=this.echoAt){
      this.survey(game,p,true);
      this.echoAt=tick+150;
    }
  }
  survey(game:Game,p:Point,echo=false) {
    surveyTiles(game.cave,p,echo,(x,y,cell)=>{this.chart[x+y*game.cave.width]=cell;});
  }
  hint(game:Game,p:Point) {
    if((p.x>=283 && p.x<295 && p.y>=79 && p.y<88) || (p.x>=491 && p.x<506 && p.y>=81 && p.y<94)){
      const gate=game.machinery.devices.find(m=>m.id===(p.x<300?'cryptLoft':'iceSpire'));
      if(gate?.used)return gate.id==='iceSpire' ? 'Alternate walls to climb. Snow cushions the drop.' : 'The loft is open.';
      if(gate)return this.relics.has('wallJump') ?
        'Jump against the brass boot plate to kick the bars open.' : 'The boot on this plate matches a treasure beneath the rune vault.';
    }
    if(p.x>=55 && p.x<90 && p.y>=29 && p.y<69){
      if(!this.city.started)return !game.owned.has('gravityBoots') ? 'The current is too strong. Look for boots on the coast.' :
        p.x>=63 ? 'The drain valve is under the bubbles west of the ladder.' : 'Wear Gravity Boots to sink to the valve.';
      return p.y>=38 ? 'Take the east ladder down to the float.' : 'Dive beneath the raised gate. The cathedral lies east.';
    }
    if(atTomb(p.x,p.y))return this.tomb.hint(game);
    const gate=portalAt(p);
    if(gate && game.grounded)return this.portalHint(game,gate);
    const locked=this.shortcuts.find(s=>s.door.needsKey && Math.abs(s.x-p.x)<1.1);
    if(locked)return locked.id==='sea' ? 'Bolted from the ship. Dive under the arch to the right.' : 'Bolted from the other side.';
    if(p.x>=249.5 && p.x<=254.5 && p.y>=48 && p.y<112)
      return 'Chain lift · Crypt above, Bell Foundry below.';
    if(game.keyDoor?.needsKey){
      if(this.fitting || !this.vaultReady && this.sealCount===seals.length)
        return 'Royal Vault · '+this.socketed.size+'/'+seals.length+' bolts released';
      if(!this.vaultReady){
        const missing=seals.filter(s=>!this.won.has(s.id));
        if(missing.length===1)return missing[0].route;
        return 'Missing seals · '+missing.map(s=>s.region).join(', ');
      }
      return this.won.has('wizard') ? 'The key is in the Locksmith’s gallery.' : 'The Royal Locksmith holds the vault key.';
    }
    if(this.active?.centipede)return 'Dig out the soft floor to jam it. Hit the bright joints.';
    if(this.active?.ghost){
      const ghost=this.active.ghost;
      if(ghost.open)return 'The ghost is solid. Strike!';
      return ghost.phase==='toll' || ghost.phase==='tide' ? 'Jump the tide when the bell rings.' :
        'Duck under the high sabre cut.';
    }
    if(this.active?.kind==='webSpider')return 'Dodge three webs. Strike when she settles.';
    if(this.active?.guardian)return this.active.guardian.hint;
    if(this.active?.king)return this.abyss.seated ? 'Jump the charge and the bell wave. Duck a high thrust.' : 'Jump the sceptre strike. Duck when the sapphire shines.';
    if(this.won.has('king') && p.x>=253 && p.x<348 && p.y<11){
      if(this.won.has('demon'))return this.relics.has('crown') ? 'The crown is yours. The world is open.' : 'Claim the crown in the ashes.';
      if(!this.active?.demon)return 'Follow the demon west across the lava.';
      switch(this.abyss.movement){
        case 3:return this.abyss.enraged ? 'Duck twice, then jump the last voice.' : 'Duck when the masks sing.';
        case 0:return 'Dodge the slam. Jump the shockwave.';
        case 1:return 'Slip behind him when his hand glows.';
        default:return 'Move off glowing cracks.';
      }
    }
    if(insideVault(p) && this.won.has('king'))
      return this.won.has('demon') ? 'The demon has fallen.' : 'Descend through the shattered floor.';
    if(p.x>=357 && p.x<393 && p.y>=burialChamber.y && p.y<179){
      if(p.x>=389)return p.y>=175 ? 'Step west to the jungle ladder.' : 'Ride the chain lift up to the jungle ladder.';
      if(p.y<66 && p.x>=361){
        if(!this.won.has('pharaoh'))return 'Defeat the Sun Scarab beneath the winged sun.';
        return game.owned.has('drill') ? 'Drill east to the chain lift.' : 'Open the guardian chest for the drill.';
      }
      if(!this.won.has('pharaoh') && p.y>=66 && p.x<389){
        if(p.y<80)return 'The ladder above the fire leads into the tomb.';
        if(p.y<104)return 'The tomb is below the timber platforms.';
        if(p.y<116)return 'Ride the cable or take the west ladder down.';
        if(p.y<142)return 'Take the west ladder into the shaft.';
        if(p.y<168)return 'Follow the ladders below the causeway.';
      }
    }
    if(p.y<depth+3){
      const place=settlementAt(p.x,p.y);
      if(place?.name==='Bellkeeper’s Vault')return this.purse.taken.has('tolls') ?
        'Swim under the arch to the east.' : 'The bell keeper hid the tolls above the waterline.';
      if(place?.name==='Hanging Hamlet' && !this.purse.taken.has('weaver'))return 'One house fell almost to the river.';
      if(place?.name==='The Glassworks'){
        if(p.x>=499)return 'Roll beneath the fallen chimney.';
        return this.relics.has('heart9') ? 'Follow the glass steps east.' : 'The old furnace still glows.';
      }
      const car=game.cars.find(c=>c.track.kind==='chain' && Math.abs(c.x-p.x)<1.9 && Math.abs(c.y-p.y+.8)<.6);
      if(car)return 'Chain lift · Ride up or down. Step off at a landing.';
      if(p.x>=20 && p.x<77 && p.y>=68){
        if(p.x>=35 && p.x<43 && game.grapple.range<18)return 'Jump before casting at the high beam.';
        return 'Belfry rafters · Reel in and leap between the beams.';
      }
      if(p.x>=120 && p.x<153 && p.y<25)return !this.relics.has('thermo') ?
        'Lower Kiln · The Thermo Suit protects against lava.' : 'Cool off on the island between dives.';
      if(p.x>=428 && p.x<469 && p.y<31){
        if(p.x>=443 && p.x<452 && p.y<22)return game.weighted ?
          'Switch off the boots for air under the arch.' : 'Catch your breath under the arch.';
        return game.weighted ? 'Take off the boots to ride the bubbles.' : 'Gravity boots sink against the current.';
      }
      if(p.x>=531 && p.x<558 && p.y>=29 && p.y<61 &&
        !camps.some((c,i)=>c.x===530 && c.y===26 && this.visited.has(i)))
        return 'The glowcaps lead down to a campfire.';
      if(p.x>=535 && p.x<610 && p.y<29){
        if(p.y<19 && p.x>=563 && p.x<579 && !this.purse.taken.has('geode'))
          return 'Something glints beneath the ice.';
        if(p.y<19)return 'Climb back up for another run.';
        return game.ballBoost ? 'Ice Run · Keep rolling between jumps.' : 'The long gaps need the ball boost.';
      }
      if(p.x>=196 && p.x<219 && p.y>=69 && p.y<80)return 'Buried Workshop · Watch for loose sand.';
      if(p.x>=222 && p.x<237 && p.y>=46 && p.y<54)return 'The west passage leads down to the caldera.';
      if(p.x>=237 && p.x<265 && p.y>=43 && p.y<54)return 'Bell Foundry · Cross the moving counterweights.';
      if(p.x>=603 && p.x<616 && p.y>=75 && p.y<80)return 'The ice shelves lead back to the high spire.';
      if(p.x>=104 && p.x<=113 && p.y>=69 && p.y<75)return 'Ride the cable east to the freight lift.';
      if(p.x>=108 && p.x<114 && p.y>=48 && p.y<52)return this.relics.has('tideRune') ?
        'Climb to the cable above the water.' : this.city.opened ? 'Dive west to the Sunken Cathedral.' : 'Reach the drain valve beneath the belfry.';
      if(p.x>=109 && p.x<157 && p.y>=89 && p.y<99)return 'Spider Nursery · Swing from the timbers.';
      if(p.x>=612 && p.x<636 && p.y>=64 && p.y<91)return 'Frozen Observatory · Rest on the ice to refuel.';
      if(p.x>=112 && p.x<153 && p.y>=26 && p.y<34)return 'The Furnace · Let the drill cool between seams.';
      if(p.x>=81 && p.x<120 && p.y>=19 && p.y<25)return 'Sunken Cathedral · Catch your breath under the dome.';
      if(p.x>=311 && p.x<327 && p.y>=63 && p.y<78)return 'Forgotten Prison · Climb past the guards.';
      if(p.x>=508 && p.x<552 && p.y>=94 && p.y<106)return 'Crystal Sanctuary · Boost left across the break.';
      if(p.x>=302 && p.x<321 && p.y>=12 && p.y<20){
        if(game.keyDoor?.unlocked)return 'The throne room lies east.';
        const seam=314+14*game.cave.width;
        const blocked=p.x<316 && (game.cave.solid[seam]===Material.Tungsten || game.cave.solid[seam+1]===Material.Tungsten);
        if(blocked && !game.owned.has('drill'))return 'Tungsten · Find the drill in the desert tomb.';
        if(!game.hasKey)return 'The escape ladder leads back to the crypt.';
        return blocked ? 'Drill through the tungsten to the east.' : 'The royal key fits the door ahead.';
      }
      if(p.x>248 && p.x<302 && p.y<45){
        if(p.x<275 && !this.relics.has('thermo'))return 'Look for the Thermo Suit at the foot of the west caldera ladder.';
        return 'Dive under the basalt. Cool off on each island.';
      }
      if(p.x<104)return game.weighted ? 'Switch off the boots to ride the bubbles back up.' : 'Gravity boots resist the rising bubbles.';
      if(p.x<181)return 'Hook the timber above the hanging platforms.';
      if(p.x<250){
        if(p.y<32)return this.relics.has('thermo') ? 'Cool the suit between dives.' : 'Find the Thermo Suit below the ladder at the east lip of the caldera.';
        if(!game.ballBoost)return 'The tomb holds a boost for your roll.';
        return p.y<70 ? 'Ride the freight lift west of the pool back to the ramp.' : 'Roll downhill and jump from the lip.';
      }
      if(p.x<352)return p.x>302 ? 'Ride the chain lift up to the crypt.' : 'Follow the stairs down to the forge.';
      if(p.x<410)return p.y<30 ? 'The ladders on the west wall lead back to the crypt.' : 'Hook the timber ledges to break your fall.';
      if(p.x<502)return 'Waterfalls push down. Bubbles lift you up.';
      return game.owned.has('jet') ? 'Land on the ice to refuel.' : 'The summit holds a jet pack.';
    }
    p={x:p.x,y:p.y-depth};
    if(p.x>253 && p.x<319 && p.y>=12 && p.y<20)return this.tomb.opened ? 'Descend the spiral stairs west of the crypt fire.' : 'The Old King’s Tomb lies west of the crypt fire.';
    if(this.vaultSeen && game.hasKey && !game.keyDoor?.unlocked && p.x>=277 && p.x<318 && this.sealCount<seals.length){
      if(p.x>302 && p.x<318 && p.y>=13 && p.y<20)return 'Climb back up to the gallery. The bell shaft leads to the keep.';
      if(p.x>=288 && p.x<=313 && p.y>=39 && p.y<51)return 'Climb the bell shaft west of the key. Cut through the timber.';
      if(p.x>=291 && p.x<302 && p.y>=51 && p.y<66)return 'Take the upper ladder on the right.';
      if(p.x>=277 && p.x<=302 && p.y>=66 && p.y<71){
        const west=!this.won.has('captain') || !this.won.has('bear') || !this.won.has('webSpider');
        if(west && this.relics.has('amber'))return 'The arch west of the fire takes you back to forest camp.';
        return west ? 'Follow the gallery west to the forest mine.' : 'Take the stairs up. The desert and jungle are east.';
      }
    }
    if(p.x>=282 && p.x<332 && p.y>=38 && (p.y<73 || p.x<318 && p.y<88)){
      if(p.x<294 && p.y>=83 && p.y<88)return 'The stairs are through the east gate.';
      if(p.y>=73)return 'Descend the stairs to the west.';
      if(p.y>=65)return p.x<303 ? 'The bell shaft drops to the Locksmith’s gallery.' : 'The east ladder leads to the gallery.';
      if(p.y>=51)return 'Descend the bell shaft to the Locksmith’s gallery.';
      if(!this.won.has('wizard'))return 'The Royal Locksmith is west of the ladder.';
      if(!game.hasKey)return 'Take the key in the Locksmith’s gallery.';
      if(!game.keyDoor?.unlocked)return 'Descend the ladder east of the key.';
    }
    if(this.active?.boss==='captain'){
      const guns=this.active.arsenal!;
      if(this.active.guarding)return 'Wait for his guard to drop.';
      if(this.active.opening)return 'His blade is down. Strike!';
      if(guns.flight)return 'Duck under the macaw.';
      if(guns.action==='grenade' || guns.shot?.kind==='grenade')return 'Move clear of the grenade!';
      if(guns.action==='pistol' || guns.shot?.kind==='pistol')return 'Duck his shot!';
      return 'Close in between shots.';
    }
    if(this.active?.boss==='bear')return this.active.pawSlam ?
      'Jump the paw slam. Hit his lowered head.' : 'Jump his charge. Strike from behind.';
    if(this.active?.kind==='yeti'){
      if(game.yeti?.grabbing || game.yeti?.thrown)return '';
      if(p.y<summit.y-4)return 'Climb the ladder on the east wall.';
      if(game.yeti?.windup)return 'Jump to the next ledge!';
      return game.owned.has('grapple') ? 'Attack from a distance with the hook or snowballs.' :
        'Use Hands on snow to scoop. Throw at the Yeti.';
    }
    if(p.x>=538 && p.y>=111){
      if(this.won.has('yeti') && p.x>=593){
        if(!game.owned.has('jet'))return 'Open the summit chest for the jet pack.';
        if(this.relics.has('heart3') && !this.discovered.has('sky') && p.y>=136)return 'The arch is on the ice ledge above the lake camp.';
        if(!this.relics.has('heart3'))return p.x>617 ? 'Fly west to the high ice ledge.' : 'Refuel on the ice. The heart is farther west.';
      }
      if(p.x<557 && p.y<125 && game.cave.solid[554+(118+depth)*game.cave.width]===Material.Tungsten){
        return game.owned.has('drill') ? 'Drill east through the turquoise seam.' : 'Climb above the seam or dig around it.';
      }
      if(p.x<564 && p.y>=125 && this.relics.has('glider'))return 'Hold Jump to glide across the lake.';
      if(p.x>=565 && p.x<586 && p.y<121)return 'Jump between the floes to stay warm.';
      if(!this.won.has('yeti') && p.x>=586){
        if(p.y>=summit.landing.y && p.x>=613)return 'Climb the ladder to the Bellwing’s perch.';
        if(p.y>=136)return game.owned.has('grapple') ? 'Hook the brass-bound beams. Reel up, then jump sideways.' : 'The ghost captain guards the grappling hook.';
        if(p.x>=605)return 'Cross the dip and climb to the first hook beam.';
        if(p.y<132)return 'Rest at the fire above the lake.';
      }
    }
    if(p.x>=387 && p.x<421 && p.y>=89){
      if(game.jungle?.held)return 'Jump as you swing toward the bank.';
      if(p.x>=415 && p.y>=98)return 'Climb down the far side of the shrine.';
      if(p.x>=415)return 'The river lies east of the camp.';
      if(p.y>=108)return 'Jump east to the shrine.';
      if(p.x<408 && p.y>=105)return 'Leap east to the highest branch.';
      if(p.x>=408 && p.y>=101)return 'Double back through the high branches.';
      if(p.x>=411 && p.y<101)return 'Climb the ladder beside the shrine.';
      if(p.y<96)return 'Swim to the ladder or ride the crocodile.';
      return 'Jump and hold Up to catch a vine.';
    }
    if(p.x>=422 && p.x<457 && p.y>=83 && !this.won.has('serpent')){
      if(this.relics.has('orchidHeart'))return 'Bring the Orchid Heart to the stone Viper above.';
      if(p.y<91 && p.x>=432)return 'Open the sarcophagus and take the Orchid Heart.';
      if(p.y<91)return 'Roll east under the low lintel.';
      return 'The statue needs its heart. Descend both ladders east of camp.';
    }
    if(p.x>=429 && p.x<485 && p.y>=81){
      if(p.y>=104){
        if(this.relics.has('glider'))return 'Hold Jump to glide east.';
        if(p.y<108 && p.x>=470)return game.jungle?.held ? 'Jump toward the west branch.' : 'Swing west from the ladder.';
        return 'Climb to the glider in the crown.';
      }
      if(!this.relics.has('tank') && p.x<457)return 'Open the shrine chest for the air tank.';
      if(p.x>=479 && !this.relics.has('glider'))return p.y<94 && !game.weighted ? 'Swim up to the ladder.' : 'The ladder leads to the glider.';
      if(p.x>=457 && p.y<94){
        if(p.x>=479)return 'Climb out of the spring.';
        return p.x<462 && p.y>88 ? 'Dive below the roots.' : 'Follow the spring east to the surface.';
      }
      if(p.x<462)return 'Dive into the spring east of the shrine.';
    }
    if(p.x>=114 && p.x<130 && p.y>=93){
      if(!game.owned.has('spin'))return 'Find Spin Jump high in the forest to the east.';
      return p.x<118 && p.y>=96 ? 'Spin jump onto the high shelf.' : 'Follow the ladders beneath the arch.';
    }
    if(p.x<72 && p.y>80){
      if(game.zipline)return 'Ride back to the pier.';
      if(p.x<30 && p.y>=94 && this.won.has('captain')){
        if(!game.owned.has('grapple'))return 'Open the captain’s chest for the hook.';
        if(p.x>=19 && p.y>=101)return 'Hold Up to catch the line ashore.';
        if(game.grapple.attached)return 'Reel up and jump right to the spar.';
        return Math.abs(p.x-17)<1.7 ? 'Fire the hook straight up at the lantern.' : 'Stand beneath the lantern at midship.';
      }
      if(!this.won.has('captain')){
        if(this.cove.trapped)return 'Wear the Gravity Boots and stand on the submerged plate.';
        if(p.x<32 && p.y>=95)return 'Head left onto the ghost ship.';
        if(p.x<49){
          if(p.y>=93)return 'Dive just left of the camp. The path splits below.';
          if(!game.owned.has('gravityBoots'))return p.x>=42 ? 'Swim up to the dry shelf.' : 'Swim right through the lower tunnel for Gravity Boots.';
          if(!game.weighted)return 'Put on the Gravity Boots to walk along the seabed.';
          if(p.x<20 && p.y<85)return 'Jump up the steps on the left for air.';
          if(p.x<33 && p.y>=85)return p.x>=27 ? 'Jump straight up and hold Up to grab the ladder.' : 'Spin jump right over the rocks. Land in each pool.';
          return 'Follow the flooded tunnel left beneath the ship.';
        }
        if(p.x>=46 && p.y>90)return game.weighted ? 'Walk the seabed in your boots.' : 'Keep moving on the sinking logs, or swim across.';
      }
    }
    if(p.x>=143 && p.x<216 && p.y>=131){
      if(p.x>=211)return 'Climb down to the lair. Unbolt the way back on the left.';
      return p.y>=144 ? 'Follow the sunlit branches east.' : 'Spin jump west to the highest ladder.';
    }
    if(p.x>=146 && p.x<238 && p.y>109){
      if(game.zipline)return 'Ride to the landing.';
      if(p.x<177){
        const rack=!game.owned.has('bow') && game.machinery.devices.find(m=>m.id==='bowRack');
        if(rack && p.x>=169 && p.y<114)
          return rack.latched ?
            'The bow rack is open beside the ladder.' : 'The bow lever is above the west bridge, beyond the trunk.';
        if(p.y<116)return 'Climb the ladder across the gap.';
        if(p.y<125)return p.x<152 ? 'Climb to the treetops.' : 'Cross the hanging bridge to the west.';
        if(p.x<155)return game.owned.has('pickaxe') ? 'Chop through the trunk.' : 'Find a pickaxe in the old mine.';
        if(rack && p.x>=155 && p.x<159 && p.y>=126)
          return rack.latched ?
            'Return across the bridge and climb down for the bow.' : 'Pull the lever to open the bow rack below.';
        return 'Hold Up to catch the cable.';
      }
      if(p.y<118)return 'Climb back up at either end of the bridge.';
      if(!game.owned.has('spin'))return p.x>=178 ? 'Roll through the hollow trunk beside the fire.' : 'Ride the cable to the hollow trunk.';
      if(p.x<210)return this.shortcuts.find(s=>s.id==='den')?.door.unlocked ? 'The lair is through the cliff.' : 'Climb the east tree for the lair or go west to the coast.';
      if(!this.won.has('bear'))return 'Rest at the fire before facing the bear.';
      if(!this.relics.has('bearskin') && !this.looted.has('bear'))return 'Open the lair chest for Bearskin Armour.';
      return 'Hold Up to ride to the desert.';
    }
    if(p.x>=153 && p.x<169 && p.y>=98 && p.y<=109 && game.owned.has('pickaxe') && !this.won.has('bear'))
      return 'Climb into the trees to find the bear.';
    if(this.won.has('webSpider') && p.x>=145 && p.x<188 && p.y>38 && p.y<49){
      if(!game.owned.has('roll'))return 'Open the chest in the nest for Ball Roll.';
      if(!this.relics.has('amber'))return 'Climb the ladder on the east wall.';
    }
    if(p.y>55 && p.y<59 && p.x>181 && p.x<187 && !this.relics.has('amber')){
      if(!game.owned.has('roll'))return 'Too low to stand. Look in the nest below.';
      return game.rolling ? 'Roll west through the roots.' : 'Double-tap Down to roll under the roots.';
    }
    if(p.y>55 && p.y<59 && p.x>=159 && p.x<174){
      if(p.x<168 && !this.relics.has('spool'))return 'The silk spool matches the arch.';
      if(p.x>=168 && this.relics.has('amber'))return 'Dig west through the clay.';
      if(p.x>163 && this.relics.has('spool') && !this.installed.has('spool'))
        return 'The silk spool fits the arch on the left.';
      if(p.x<161)return 'The west gate opens from this side.';
    }
    if(game.owned.has('pickaxe') && !this.won.has('webSpider')){
      if(p.x>147 && p.x<159 && p.y>=60 && p.y<74){
        const hatch=game.ladders.find(l=>l.x===155)!;
        const i=154+(hatch.top-1)*game.cave.width;
        return game.cave.solid[i] || game.cave.solid[i+1] ?
          'Break the wooden hatch above the ladder.' : 'Follow the webbed ladder down.';
      }
      if(p.x>=148 && p.x<158 && p.y>55 && p.y<60)return 'Pick through the rock to the west.';
      if(p.x>=139 && p.x<151 && p.y>50 && p.y<=55)return 'Rest by the fire before entering the nest.';
    }
    if(p.x>=318 && p.x<384 && p.y>73 && p.y<97){
      if(p.x>=382 && game.owned.has('drill'))return 'Drill east through the turquoise seam.';
      if(p.y<89 && p.x<333){
        if(p.y>=82)return p.x<324 ? 'Take the west ladder down.' : 'Shovel west through the sand.';
        return game.owned.has('roll') ? 'Roll east through the low drain.' : 'The Spider Queen guards Ball Roll. Or dig down from the dune.';
      }
      if(p.x>=365 && p.y<79)return 'Climb to the east end of the causeway.';
      if(p.y<77)return 'Climb back up on the left or dig east under the gap.';
      if(p.y<85 && p.x>=333 && p.x<361)return game.owned.has('roll') ? 'Build speed. Jump at the gold marks.' : 'The passage below runs under the gap.';
      if(p.x>=361 && p.y>=79 && p.y<89){
        if(!this.won.has('pharaoh'))return 'Descend the east ladder into the dungeons.';
        return game.owned.has('drill') ? 'Drill east through the turquoise seam.' : 'The drill is deep below the causeway.';
      }
      if(p.x>329 && p.x<336 && !this.won.has('pharaoh'))return 'Descend the well beside the oasis.';
    }
    if(p.y<25 && p.x>294 && p.x<315 && game.hasKey && !game.keyDoor?.unlocked)return 'The vault lies east behind a vein of tungsten.';
    if(p.x>=286 && p.x<=315 && p.y>=103 && p.y<114 && this.heardLocksmith && !this.won.has('wizard'))
      return 'Follow the knocks down the east stairs.';
    if(p.y<30 && p.x>=183 && p.x<244 && !this.relics.has('whistle'))
      return game.ballBoost ? 'Roll east off the ore ramp.' : 'The ore ramp needs a faster launch.';
    if(p.y<26 && p.x>=438 && p.x<493 && !this.relics.has('mill'))
      return game.ballBoost ? 'Roll west and jump at the broken edge.' : 'The mill track breaks above the pool.';
    if(p.y>81 && p.y<110 && p.x>551 && p.x<600 && !this.relics.has('runner'))
      return game.ballBoost ? 'Start high on the ice and ride the bend.' : 'The lower shelf leads back to the ice chute.';
    if(p.y>26 && p.y<45 && (p.x>=50 && p.x<87 || p.x>=419 && p.x<447 || p.x>=510 && p.x<555))
      return this.relics.has('tank') ? 'Look for a seam beside the far ladder.' : 'The serpent guards a spare air tank.';
    if(p.y>36 && p.y<54 && (p.x>128 && p.x<147 || p.x>211 && p.x<246 || p.x>569 && p.x<604))
      return p.y<45 ? 'A timber beam hangs high overhead.' : 'The glider can carry you across.';
    if(!game.owned.has('pickaxe') && game.owned.has('shovel')){
      if(p.x>=134 && p.x<156 && p.y>=98)return 'The rock needs a pickaxe. Take the ladder down.';
      if(p.x>=153 && p.x<181 && p.y>=90 && p.y<94)
        return p.x<156 ? 'Climb down to the sand cutting.' : 'Follow the roots west to the next ladder.';
      if(p.x>=153 && p.x<177 && p.y>=85 && p.y<90)return 'Dig east toward the spring.';
      const shutter=game.machinery.devices.find(m=>m.id==='toolGate');
      if(p.x>=106 && p.x<260 && p.y>78 && p.y<85){
        if(shutter?.latched && p.x<153)return 'Climb the main ladder and jump left into the tool room.';
        if(p.x<114)return 'Climb the ladder to the tool room.';
        if(p.x<150)return 'Look for the ladder at the west end.';
        if(p.x>215)return 'Follow the lower track west past the timber piers.';
        return 'Cross the old shaft and keep digging west.';
      }
      if(p.x>=106 && p.x<152 && p.y>=85 && p.y<91){
        const open=shutter?.latched;
        const opening=game.machinery.toolDoorOpening;
        if(opening!==undefined)return opening ? 'The tool room door is lifting.' : 'The tool room door is closing.';
        if(p.x>=149)return open ? 'Jump left from the ladder.' : 'Find the wall lever at the end of the upper passage.';
        if(p.x>=143)return 'Take the pickaxe.';
        return open ? 'Dig down through the dirt and climb the east ladder.' : 'Pull the lever on the stone wall.';
      }
      if(p.x>=177 && p.x<260 && p.y>=85 && p.y<94){
        if(p.x<198)return 'Dig beneath the loose sand.';
        if(p.x<217)return 'Dig through the clay under the spring.';
        return 'Look for a ladder down at the far end of the quarry.';
      }
      if(p.x>=157 && p.x<185 && p.y>=94 && p.y<100)return 'Follow the roots east to the ladder.';
    }
    if(game.owned.has('pickaxe') && p.y>=85 && p.y<91 && p.x>=141 && p.x<150)
      return 'Break through the stone to the mine ladder.';
    if(game.owned.has('pickaxe') && p.x>=149 && p.x<153 && p.y>78 && p.y<93)
      return game.owned.has('roll') ? 'Roll through the east bluff above camp.' : 'Mine down to Silk Hollow beneath the ladder.';
    if(game.owned.has('pickaxe') && p.x>=134 && p.x<156 && p.y>=98 && p.y<104){
      if(!game.owned.has('roll'))return 'The Spider Queen nests beneath the mine ladder.';
      if(!game.owned.has('spin'))return 'Roll through the east bluff and climb the trees.';
      if(!this.won.has('captain'))return 'Roll west and spin jump onto the coastal shelf.';
      if(!this.won.has('bear'))return 'Climb the ladder east of the mine to reach Bristleback’s lair.';
    }
    if(p.x<130 || p.x>165 || p.y<85)return '';
    if(!game.owned.has('shovel'))return 'A shovel lies beside the old mine.';
    if(!game.owned.has('pickaxe'))return 'Dig east through the dirt on the first landing.';
    return 'Pick through the stone under the ladder to reach the caves.';
  }
}
