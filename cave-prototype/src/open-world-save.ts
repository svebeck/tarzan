import {stairs} from './deep-world.ts';
import {tombRunes,type RuneId} from './tomb.ts';
import {depth,oldUpperHeight} from './world-depth.ts';
import {toolGate} from './shovel-mine.ts';
import {portals} from './relic-portals.ts';
import {seals,type SealId} from './royal-seals.ts';
import {Material} from './generator.ts';
import {Game} from './game.ts';
import {openWorld,worldWidth,worldHeight,worldVersion,type WorldVersion} from './open-world.ts';
import {arenas,type Relic,type Point,type Encounter,camps} from './exploration.ts';
import {type Upgrade,type Tool,upgrades,isUpgrade} from './upgrades.ts';

export type WorldSave={
  cottageIntro?:boolean;
  cityDrained?:boolean;draining?:boolean;
  bearskin?:number;bearskinPending?:boolean;
  purse?:import('./mora.ts').Purse;
  version:WorldVersion;bootsOff?:boolean;unbolted?:string[];seed:number;elapsed:number;tool:Tool;
  machines?:string[];
  clearedElites?:string[];
  looted?:Encounter['id'][];
  pendingHearts?:Encounter['id'][];
  ammo?:import('./upgrades.ts').Ammo;
  gear:Upgrade[];relics:Relic[];won:Encounter['id'][];opened:boolean;wizardFled:boolean;answered?:number[];
  discovered?:string[];installed?:string[];
  powder?:import('./powder.ts').PowderSave;
  oilSpills?:import('./oil-fire.ts').OilSave;
  torches?:import('./wall-torches.ts').Torch[];
  torchStock?:number;
  oilFires?:[number,number][];
  tombSockets?:RuneId[];
  socketed?:SealId[];vaultSeen?:boolean;
  visited:number[];camp:number;chart:Uint8Array;pins:Point[];
  solid:Uint8Array;water:Float32Array;swamp:Float32Array;lava:Float32Array;
};

// IDB structured-clones the typed arrays at put(). No world serialization
// or scan on the render path. Encounters always resume from a safe camp.
export function snapshot(game:Game,seed:number,elapsed:number,tool:Tool):WorldSave {
  const e=game.expedition!;
  const {solid,water,swamp,lava}=game.cave;
  const gear=[...game.owned];
  if(game.stolenPickup)gear.push(game.stolenPickup.kind);
  return {version:worldVersion,powder:game.powder?.save(),torches:game.torches.placed.slice(),ammo:{...game.ammo},machines:game.machinery.savedDevices,bootsOff:game.bootsOff && gear.includes('gravityBoots'),unbolted:e.shortcuts.filter(s=>s.door.unlocked).map(s=>s.id),seed,elapsed,gear,
    tool:tool==='hands' || gear.includes(tool) ? tool : 'hands',solid,water,swamp,lava,chart:e.chart,pins:e.pins,
    clearedElites:game.monsters.flatMap(m=>m.eliteId && !m.hearts ? [m.eliteId] : []),
    ...e.progress(),oilSpills:game.oil.save(),oilFires:[...game.oil.tiles.values()].filter(t=>t.age!==0).map(t=>[t.index,t.age]),
    discovered:[...e.discovered],vaultSeen:e.vaultSeen,visited:[...e.visited],camp:e.camp,
    answered:[...e.answered],wizardFled:e.heardLocksmith,opened:!!game.keyDoor?.unlocked};
}

export function resumeWorld(seed:number,save?:WorldSave) {
  const {level}=openWorld(seed);
  if(save){
    if((!Number.isInteger(save.version) || save.version<1 || save.version>worldVersion) || save.seed!==seed ||
        [save.solid,save.water,save.lava,save.swamp,save.chart].some(a=>a.length!==worldWidth*(save!.version<12 ? oldUpperHeight : save!.version<43 ? oldUpperHeight+depth : worldHeight)))
      throw Error('Incompatible exploration save');
    const {solid,water,swamp,lava}=save;
    if(save.version<worldVersion){
      // Three-way merge the old seed, changed cells and new geology once.
      // Keep excavations and simulated fluids wherever the player changed them.
      const base=openWorld(seed,save.version).level.layout, next=level.layout;
      const chart=new Uint8Array(worldWidth*worldHeight);
      const shift=save.version<12 ? depth : 0;
      const offset=shift*worldWidth;
      if(save.version<28){
        // The shutter replaces the stone exit. Honour both the old cart
        // switch and a passage the player had already mined from the shaft.
        const i=toolGate.target.x+toolGate.target.y*worldWidth-offset;
        if(save.gear.includes('pickaxe') || save.machines?.includes('rack') || (base.solid[i] && !solid[i]))
          save={...save,machines:[...(save.machines ?? []),toolGate.id]};
      }
      chart.set(save.chart,offset);
      for(let i=0;i<solid.length;i++){
        const j=i+offset;
        const edited=solid[i]!==base.solid[i];
        // Never restore the old boundary across a new shaft, nor cut a
        // hole through a new structural wall from a pre-expansion save.
        const newOre=next.solid[j]===Material.Tungsten && base.solid[i]!==Material.Tungsten;
        if(edited && next.solid[j]!==Material.Bedrock && !newOre && i>=2*worldWidth)next.solid[j]=solid[i];
        // The old upwelling and open sea occupied the new dry shelf.
        // Keep the new waterlines inside the two sealed rock chambers.
        const cove=save.version<41 && j%worldWidth>=11 && j%worldWidth<(save.version<39 ? 47 : 40) &&
          j>=(depth+80)*worldWidth && j<(depth+94)*worldWidth;
        if(!cove && !next.solid[j] && (edited || water[i]!==base.water[i] || lava[i]!==base.lava[i] || swamp[i]!==base.swamp![i])){
          next.water[j]=water[i];next.lava[j]=lava[i];next.swamp![j]=swamp[i];
        }
        if(next.solid[j])next.water[j]=next.lava[j]=next.swamp![j]=0;
        if(next.solid[j]!==solid[i] || next.water[j]!==water[i] || next.lava[j]!==lava[i] || next.swamp![j]!==swamp[i])chart[j]=0;
      }
      save={...save,chart,pins:save.pins.map(p=>({...p,y:p.y+shift}))};
    }else Object.assign(level.layout,{solid,water,swamp,lava});
    level.powder=save.powder;
    level.torches=save.torches;
    level.startingAmmo=save.ammo;
    level.startingPurse=save.purse;
    level.startingGear=save.gear.filter(k=>Object.hasOwn(upgrades,k));
    const camp=camps[save.camp];
    if(camp)level.spawn={x:camp.x,y:camp.y+.9};
  }
  const game=new Game(seed,level);
  for(const d of game.machinery.devices){
    if(save?.machines?.includes(d.id) ||
       d.id==='bars' && !game.cave.solid[d.target.x+d.target.y*game.cave.width])game.machinery.finish(game,d);
    else if(save && d.id==='toolGate')game.cave.closeGate(d.target.x,d.target.y,d.travel);
  }
  if(save){
    const e=game.expedition!;
    game.oil.restore(save.oilSpills);
    for(const [index,age] of save.oilFires ?? []){
      const tile=game.oil.tiles.get(index);
      if(tile && Number.isFinite(age))tile.age=age;
    }
    game.bootsOff=!!save.bootsOff;
    e.resumeCamp(save.camp);
    if(save.torchStock!==undefined && Number.isInteger(save.torchStock))
      e.torchStock=Math.max(0,Math.min(e.torchCapacity,save.torchStock));
    for(const i of save.answered ?? [])if(Number.isInteger(i) && stairs[i])e.answered.add(i);
    e.heardLocksmith=save.wizardFled; // Legacy field for the upper court encounter.
    for(const i of save.visited)e.visited.add(i);
    for(const id of save.relics)e.relics.add(id);
    // Do not strand explorers who passed the old, unsealed staircase.
    if(save.version<22 && (save.opened || e.relics.has('thermo') || e.won.has('king'))){
      for(const {id} of tombRunes)e.relics.add(id);
      e.tomb.restore(tombRunes.map(r=>r.id));
    }else e.tomb.restore((save.tombSockets ?? []).filter(id=>e.relics.has(id)));
    for(const {from,relic} of portals){
      if(save.discovered?.includes(from.id))e.discovered.add(from.id);
      if(save.installed?.includes(relic.id) && e.relics.has(relic.id))e.installed.add(relic.id);
    }
    for(const {id,door} of e.shortcuts){
      // A previously visited surface arch remains accessible after migration.
      const boarded=save.version<30 && id==='sea' && save.won.includes('captain');
      if(boarded || save.version<37 && id==='den' && save.won.includes('bear') || save.unbolted?.includes(id) || save.opened && id==='return' || save.version<3 && e.discovered.has(id))door.restoreOpen();
    }
    e.chart.set(save.chart);
    // Correct previously explored holes without revealing undiscovered tiles.
    if(level.layout.reinforced)for(const [i,material] of level.layout.reinforced){
      if(e.chart[i])e.chart[i]=material;
    }
    if(save.cityDrained || save.draining || save.version<38 && (e.relics.has('tideRune') || e.relics.has('mask')))
      e.city.finish(game,!!save.cityDrained);
    e.pins.push(...save.pins);
    for(const a of arenas)if(save.won.includes(a.id)){
      e.victory(game,a,true);
      if(save.looted?.includes(a.id)){
        e.looted.add(a.id);
        // A pre-migration chest could be opened before taking the loose tool.
        const kind=a.reward;
        if(kind && isUpgrade(kind) && !game.owned.has(kind))
          game.pickups.push({kind,x:a.x,y:a.y+.8});
      }
      else if(save.pendingHearts?.includes(a.id))e.pendingHearts.add(a.id);
    }
    // Older victories equipped the armour automatically, even if its charge was spent.
    if(e.won.has('bear') && !save.bearskinPending){
      e.relics.add('bearskin');
      e.bearskin=save.bearskin ?? 1;
    }
    e.vaultSeen=!!save.vaultSeen || save.opened;
    for(const {id} of seals)if(e.won.has(id) && (save.opened || save.socketed?.includes(id)))e.socketed.add(id);
    for(const [boss,a] of e.bosses)if(e.won.has(a.id))boss.setSummoned(false);
    for(const m of game.monsters)if(m.eliteId && save.clearedElites?.includes(m.eliteId))m.setSummoned(false);
    game.restoreVault(e.relics.has('key'),save.opened);
    if(e.relics.has('cable'))game.grapple.range=22;
    game.fuel=game.maxFuel;
    game.hearts=game.maxHearts;
    game.oxygen=game.maxOxygen;
  }
  return {level,game};
}

export async function worldStorage(){
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('basalt-open-world',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('worlds');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Storage blocked'));
  });
  const save=await new Promise<WorldSave|undefined>((resolve,reject)=>{
    const req=db.transaction('worlds').objectStore('worlds').get('current');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  return {save,write(data:WorldSave){
    return new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('worlds','readwrite');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error);
      tx.objectStore('worlds').put(data,'current');
    });
  }};
}
