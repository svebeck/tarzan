import {bagSite,safeFooting,type GoldBag} from './mine-bags.ts';
import {MineFeedback,type FeedbackSave} from './mine-feedback.ts';
import {carveCrossing,crossing,seamThickness,firstFold,foldGap,lowerWalk,lowerDip} from './mine-crossings.ts';
import {arenas,arenaTile,vault} from './mine-arenas.ts';
import type {AuthoredLevel,Game} from './game.ts';
import {Material as M} from './generator.ts';
import type {Cave} from './cave.ts';
import {bossPatrol,type Patrol,type PatrolKind} from './enemy-catalog.ts';
import {spawnEnemies} from './enemy-roster.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import type {Upgrade} from './upgrades.ts';
import {mapAir,mapWater,mapMud,mapMarsh,mapAcid,mapGlowcap,mapSpore,mapQuicksand,mapEye,mapShell,mapMaw,surveyTiles} from './survey.ts';
import {MineExposure,type ExposureSave} from './mine-exposure.ts';
import {branch,carveBranch,caps,ground,cavernRewards,type Branch} from './mine-depths.ts';
import {fault,carveFault,shelfHint,haulHeight,type Fault} from './mine-faults.ts';
import {MinePools,type PoolSave} from './mine-pools.ts';
import {chimney,carveChimney,type Chimney} from './mine-chimneys.ts';
import {ecosystem,carveEcosystem,gardenCaps,resident,type Ecosystem} from './mine-ecosystems.ts';
import {ruin,carveRuin,type Ruin} from './mine-ruins.ts';
import {MineCarts,airborne,railY,type CartSave} from './mine-carts.ts';
import {MineTrade,traders,type TradeSave} from './mine-trade.ts';
import {MineTremors,type TremorSave} from './mine-tremors.ts';
import {MineCorruption,firstEye} from './mine-corruption.ts';
import {MineEchoes,firstShell} from './mine-echoes.ts';
import {MineLodge,type LodgeSave} from './mine-lodge.ts';
import {artifacts,cavernArtifact,equipment,type MineItem,type MineLoadout} from './mine-loadout.ts';

export const mineWidth=240, bandHeight=64, mineHeight=4*bandHeight;
// Leave enough sky for a full 7.5 s flight at 8 tiles per second,
// even when launching from the highest hill.
const surface=mineHeight-80, center=mineWidth/2, size=mineWidth*mineHeight;
export const liftX=115.5,firstStop=32,minStopGap=42;
// Leave a full tile of daylight on both sides of the six-tile cottage.
export const cottageX=85.5,boardX=90.5,anvilX=94;
const cottageDoorX=cottageX-.85;
export const repairKitPrice=12;
const miningTools=['shovel','pickaxe','drill'] as const;
export type MiningTool=typeof miningTools[number];
const maintenance={
  shovel:{name:'Shovel',life:240,price:3},
  pickaxe:{name:'Pickaxe',life:160,price:5},
  drill:{name:'Drill',life:48,price:8}
};
export const counter=[
  {x:59,kind:'rails',stock:[
    {name:'10 m of rails',price:8,depth:0,benefit:'Build, extend or repair tracks underground.'}
  ]},
  {x:62,kind:'cart',stock:[
    {name:'Minecart',price:5,depth:0,benefit:'One cart per new underground line.'}
  ]},
  {x:65,kind:'grapple',stock:[
    {name:'Grappling hook',price:18,depth:32,benefit:'Catch a fall on timber or stone. Reel up to save fuel.'}
  ]},
  {x:68,kind:'radSuit',stock:[
    {name:'Rad Suit',price:55,depth:118,benefit:'Blocks radiation from uraninite. The Geiger counter stays active.'}
  ]},
  {x:71,kind:'filter',stock:[
    {name:'Spore mask',price:24,depth:76,benefit:'Filters toxic spores and prevents cave sickness.'}
  ]},
  {x:74,kind:'torch',stock:[
    {name:'4 torches',price:5,depth:0,benefit:'Light a tunnel to keep new enemies away.'}
  ]},
  {x:77,kind:'spin',stock:[
    {name:'Spin Jump',price:18,depth:32,benefit:'Jump while moving to spin and stay airborne longer.'},
    {name:'High spin',price:48,depth:102,benefit:'Launch 12% faster on a spin jump.'},
    {name:'Sky spin',price:115,depth:228,benefit:'Launch 24% faster on a spin jump.'}
  ]},
  {x:80,kind:'shovel',stock:[
    {name:'Iron shovel',price:8,depth:6,benefit:'Dig 30% faster. Lasts 300 digs.'},
    {name:'Steel shovel',price:24,depth:46,benefit:'Dig 60% faster. Stun foes longer. Lasts 360 digs.'},
    {name:'Sun spade',price:70,depth:144,benefit:'Double digging speed. Lasts 420 digs.'}
  ]},
  {x:97,kind:'map',stock:[
    {name:'Mine map',price:8,depth:0,benefit:'Chart tunnels, mark routes and find lifts.'},
    {name:'Ore scanner',price:38,depth:74,benefit:'Show buried valuables within 16 m on the map.'}
  ]},
  {x:100,kind:'heart',stock:[
    {name:'Heart upgrade 1',price:24,depth:15,benefit:'Permanently gain one heart.'},
    {name:'Heart upgrade 2',price:55,depth:76,benefit:'Permanently gain one heart.'},
    {name:'Heart upgrade 3',price:110,depth:198,benefit:'Permanently gain one heart.'},
    {name:'Heart upgrade 4',price:190,depth:370,benefit:'Permanently gain one heart.'},
    {name:'Heart upgrade 5',price:320,depth:570,benefit:'Permanently gain one heart.'}
  ]},
  {x:103,kind:'protection',stock:[
    {name:'Scuba tank',price:16,depth:46,benefit:'Double your air for flooded passages.'},
    {name:'Thermo Suit',price:32,depth:88,benefit:'Swim in lava for 9 s. Cool on land.'},
    {name:'Core armour I',price:85,depth:144,cores:1,benefit:'Absorb one heart of enemy damage per trip.'},
    {name:'Core armour II',price:175,depth:312,cores:2,benefit:'Absorb two hearts per trip.'},
    {name:'Core armour III',price:300,depth:564,cores:3,benefit:'Absorb three hearts per trip.'}
  ]},
  {x:106,kind:'drill',stock:[
    {name:'Drill',price:40,depth:76,benefit:'Bore through tungsten and hard rock.'},
    {name:'Cooled drill',price:65,depth:172,benefit:'Generate 35% less heat while drilling.'},
    {name:'Diamond drill',price:125,depth:282,benefit:'Cut dense obsidian. Drill 22% faster with 50% less heat.'},
    {name:'Plasma drill',price:260,depth:522,benefit:'Cut starstone. Drill 44% faster with 65% less heat.'}
  ]},
  {x:109,kind:'jet',stock:[
    {name:'Twin tank',price:14,depth:15,benefit:'Fly for 4.5 s. Carry 9 s of reserve fuel.'},
    {name:'Long-range tank',price:28,depth:76,benefit:'Fly for 6 s. Carry 18 s of reserve fuel.'},
    {name:'Deep tank',price:42,depth:118,benefit:'Fly for 7.5 s. Carry 30 s of reserve fuel.'},
    {name:'Pressure tank',price:95,depth:214,benefit:'45 s reserve. Refuel 50% faster.'},
    {name:'Rescue tank',price:180,depth:354,benefit:'60 s reserve. One emergency refill underground.'},
    {name:'Abyss tank',price:350,depth:648,benefit:'90 s reserve. Two emergency refills per trip.'}
  ]},
  {x:112,kind:'pickaxe',stock:[
    {name:'Pickaxe',price:6,depth:0,benefit:'Dig through stone.'},
    {name:'Steel pick',price:20,depth:34,benefit:'Break granite. Swing 30% faster.'},
    {name:'Stonebreaker',price:52,depth:118,benefit:'Break ordinary stone in one swing.'},
    {name:'Cobalt pick',price:105,depth:256,benefit:'Swing 55% faster than the basic pick.'},
    {name:'Sunforge pick',price:220,depth:438,benefit:'Swing 80% faster than the basic pick.'}
  ]}
] as const;
const marketEdge=counter[0].x-2;
type Stall=typeof counter[number];
const reserves=[4.5,9,18,30,45,60,90];
const heatFactors=[1,.65,.5,.35],pickRates=[1,1.3,1.3,1.55,1.8];
const guardians=[
  {kind:'pharaoh',style:'knocker',name:'The Knocker',title:'The Last Tap in the Dark',hint:'Bait a leap off the timber steps. Jump the sweep.'},
  {kind:'bear',style:'hart',name:'The Cairn Hart',title:'Spirit of the Buried Mountain',hint:'Leap the icy ridges. Strike the glowing heart.'},
  {kind:'serpent',style:'wyrm',name:'The Hollow Wyrm',title:'Devourer of the Roots',hint:'Watch the channels bubble. Dodge, then strike the head.'},
  {kind:'captain',style:'spore',name:'The Dreamer Below',title:'Voice of the Sunken Stars',hint:'Dodge the spores. Jet up and strike the eye.'},
  {kind:'pharaoh',style:'bell',name:'The Tolling Shade',title:'The Bell That Rings Beneath the Earth',hint:'Watch where the bell returns. Jump the shockwave.'},
  {kind:'bear',style:'beetle',name:'Emberhorn',title:'The Furnace Scarab',hint:'Dodge the vents and the charge. Strike the eye.'},
  {kind:'pharaoh',style:'toad',name:'Lantern Maw',title:'Keeper of the Drowned Lamps',hint:'Dodge the magic. Strike the glowing lantern.'},
  {kind:'pharaoh',style:'moth',name:'The Vesper Moth',title:'Watcher of the Starless Sky',hint:'Dodge the shards. Strike either glowing wing eye.'},
  {kind:'pharaoh',style:'elder',name:'The Root King',title:'The Forest That Sank',hint:'Dodge the roots. Strike the mask when he bows.'}
] as const;
// Rare payouts start above the largest ordinary tungsten rib (13 G).
export const rareVeins=[
  {gem:'Star quartz',value:16},
  {gem:'Glacier pearl',value:20},
  {gem:'Sunstone',value:24},
  {gem:'Tide emerald',value:30},
  {gem:'Star iron',value:38},
  {gem:'Dawn diamond',value:46},
  {gem:'Uraninite',value:32}
] as const;
const firstPocket=46,pocketSpacing=42;
const frontier=202;
const firstLair=60,lairSpacing=84;
const guardianCoins=3;
// Extra patrols use the shared enemy catalogue and the local seam's ecology.
const caveWildlife:readonly (readonly PatrolKind[])[]=[
  ['spider','spider','snake','thornBeetle','caveHopper'],
  ['spider','eyeSpawn','crystalSlime','thornBeetle','caveHopper'],
  ['spider','spider','wolf','graveSnail','eyeSpawn'],
  ['imp','vaultFiend','scorpion','graveSnail','eyeSpawn'],
  ['snake','dartFrog','spider','wispToad','eyeSpawn'],
  ['swordsman','axeman','spider','graveSnail','wispToad'],
  ['mummy','scorpion','spider','eyeSpawn','graveSnail']
];
type Cache=Position & {id:string;gold:number;supplies?:boolean;cavern?:Branch['kind'];ruin?:Ruin['kind']};
type Trophy=Position & {depth:number;side:number;flagX:number;gold:number};
const seams=[
  {name:'Root beds',gem:'Gold',value:2,rock:M.Clay,guard:'spider',alternate:'caveHopper'},
  {name:'Amethyst halls',gem:'Amethyst',value:3,rock:M.Crystal,guard:'crystalSlime',alternate:'caveHopper'},
  {name:'Frost veins',gem:'Frost opal',value:4,rock:M.Ice,guard:'spider',alternate:'troll'},
  {name:'Ember vaults',gem:'Fire ruby',value:5,rock:M.Obsidian,guard:'imp',alternate:'vaultFiend'},
  {name:'Verdigris Lake',gem:'Malachite',value:6,rock:M.Crystal,guard:'crystalSlime',alternate:'caveHopper'},
  {name:'Silent Foundry',gem:'Cobalt',value:7,rock:M.Obsidian,guard:'axeman',alternate:'troll'},
  {name:'Buried Sun Court',gem:'Heliodor',value:9,rock:M.Foundation,guard:'swordsman',alternate:'knight'}
] as const;
type Position={x:number;y:number};
type LooseOre=Position & {vx:number;vy:number;age:number;depth:number;gem:number;gold:number};
export type MineSave={
  feedback?:FeedbackSave;
  newStock?:number[];
  lodge?:LodgeSave;
  loadout?:MineLoadout;
  carts?:CartSave;
  trade?:TradeSave;
  tremors?:TremorSave;
  eyesFrom?:number;
  echoesFrom?:number;
  ruinsFrom?:number;
  railsFrom?:number;
  ecosystemsFrom?:number;
  chimneysFrom?:number;
  pools?:PoolSave;
  grapple?:boolean;
  exposure?:ExposureSave;
  faultsFrom?:number;branchesFrom?:number;reservoirsFrom?:number;cavernsFrom?:number;basins?:[number,BasinChange[]][];
  torchStock?:number;shovelLevel?:number;spinLevel?:number;
  legacyStops?:number;unclaimed?:number[];pendingHearts?:number[];
  wear?:Record<MiningTool,number>;
  repairKit?:boolean;
  foldsFrom?:number;hasScanner?:boolean;hasMap?:boolean;pins?:Position[];
  seed:number;gold:number;best:number;tanks:number;pickaxe:boolean;drill:boolean;
  legacyUntil?:number;cleared?:string[];
  bags?:GoldBag[];
  looseOre?:LooseOre[];
  extraHearts?:number;shield?:number;drillLevel?:number;emergency?:number;
  pickLevel?:number;cooled?:boolean;reserve?:number;sample?:number;stations?:number[];
  powder?:import('./powder.ts').PowderSave;
  oilSpills?:import('./oil-fire.ts').OilSave;
  torches?:import('./wall-torches.ts').Torch[];
  shuffled?:boolean;arenasFrom?:number;deepCycle?:number;largeLairsFrom?:number;frontierFrom?:number;pocketsFrom?:number;protection?:number;encountersFrom?:number;opened?:string[];
  offset:number;position:Position;fuel:number;hearts:number;oxygen?:number;suitHeat?:number;
};
export type Excavations=Map<number,Set<number>>;
type BasinChange=[cell:number,material:number,water:number,lava:number,acid:number];

// Sample by absolute depth. A neighbouring band needs neither a random
// stream from its predecessor nor a hand-carved seam to line up with it.
function hash(seed:number,x:number,d:number){
  let h=seed^Math.imul(x,0x9e3779b1)^Math.imul(d,0x85ebca77)^Math.imul(Math.floor(d/4294967296),0x51d7348d);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(seed:number,x:number,d:number){
  const u=Math.floor(x),v=Math.floor(d);
  const a=x-u,b=d-v;
  const top=hash(seed,u,v)*(1-a)+hash(seed,u+1,v)*a;
  const bottom=hash(seed,u,v+1)*(1-a)+hash(seed,u+1,v+1)*a;
  return top*(1-b)+bottom*b;
}

export class Goldshaft {
  torchStock=3;
  shovelLevel=0;
  spinLevel=0;
  get shovelRate(){return [1,1.3,1.6,2][this.shovelLevel]*(this.discoveries.has('sand') ? 1.15 : 1);}
  readonly wear={shovel:0,pickaxe:0,drill:0};
  repairKit=false;
  get repairTip(){return this.repairKit ? 'Use your repair kit' : 'Repair at an anvil';}
  private lifetime(tool:MiningTool){
    if(tool==='pickaxe')return maintenance.pickaxe.life+this.pickLevel*20+(this.discoveries.has('keep') ? 20 : 0);
    if(tool==='drill')return maintenance.drill.life+this.drillLevel*8+(this.discoveries.has('acid') ? 12 : 0)+this.lodge.ranks.bits*12;
    return maintenance.shovel.life+this.shovelLevel*60;
  }
  condition(tool:MiningTool){
    const life=this.lifetime(tool);
    return Math.max(0,Math.ceil(100*(life-this.wear[tool])/life));
  }
  get drillBroken(){return this.wear.drill>=this.lifetime('drill');}
  // Charge one hand-tool stroke or the actual number of blocks bored.
  wearTool(tool:MiningTool,amount=1){
    const before=this.condition(tool);
    if(!before || !amount)return;
    this.wear[tool]=Math.min(this.lifetime(tool),this.wear[tool]+amount);
    const after=this.condition(tool),name=maintenance[tool].name;
    if(!after)this.notice=name+(tool==='drill' ? ' stopped' : ' dull · Half speed')+' · '+this.repairTip;
    else if(before>20 && after<=20)this.notice=name+' at '+after+'% · '+this.repairTip;
  }
  anvilName(game:Game){
    if(!game.grounded)return;
    const p=game.player.translation();
    if(this.surfaceSite(game,p)==='smith')return 'Blacksmith';
    const r=this.ruinAt(p);
    if(r?.kind==='forge' && this.restored(r) && Math.abs(p.x-r.station.x)<1.25 &&
      Math.abs(p.y-r.station.y-.8)<.45)return r.name;
  }
  atAnvil(game:Game){
    return !!this.anvilName(game);
  }
  buyRepairKit(game:Game){
    if(this.repairKit || this.gold<repairKitPrice || !this.atAnvil(game) || game.dead || game.stunned)return false;
    this.gold-=repairKitPrice;
    this.repairKit=true;
    this.notice='Repair kit packed · −'+repairKitPrice+' G';
    return true;
  }
  useRepairKit(game:Game,tool:MiningTool){
    if(!this.repairKit || game.dead || game.stunned || !game.owned.has(tool) || !this.wear[tool])return false;
    this.wear[tool]=0;
    this.repairKit=false;
    this.notice=maintenance[tool].name+' restored · Kit used';
    return true;
  }
  repairQuote(selected:MiningTool|'hands'|'all'){
    const all=selected==='all' || selected==='hands';
    const tools=miningTools.filter(t=>this.wear[t] && (all || t===selected));
    const price=tools.reduce((sum,t)=>sum+Math.ceil(this.wear[t]*maintenance[t].price/this.lifetime(t)),0);
    const label=all ? 'All tools' : tools.length ? maintenance[tools[0]].name : 'Tool';
    return {tools,price,label};
  }
  repair(game:Game,selected:MiningTool|'hands'|'all'){
    if(!this.atAnvil(game) || game.dead || game.stunned)return false;
    const {tools,price,label}=this.repairQuote(selected);
    if(!price){this.notice='No repair needed';return false;}
    if(this.gold<price){this.notice='Need '+(price-this.gold)+' more gold';return false;}
    this.gold-=price;
    for(const t of tools)this.wear[t]=0;
    this.notice=label+' repaired · −'+price+' G';
    return true;
  }
  readonly foldsFrom:number;
  readonly branchesFrom:number;
  readonly reservoirsFrom:number;
  readonly cavernsFrom:number;
  readonly pools:MinePools;
  readonly faultsFrom:number;
  readonly chimneysFrom:number;
  readonly ecosystemsFrom:number;
  readonly ruinsFrom:number;
  readonly railsFrom:number;
  ruins:Ruin[]=[];
  readonly carts:MineCarts;
  readonly trade:MineTrade;
  readonly lodge:MineLodge;
  readonly tremors:MineTremors;
  readonly corruption=new MineCorruption();
  readonly eyesFrom:number;
  readonly echoes=new MineEchoes();
  readonly echoesFrom:number;
  ecosystems:Ecosystem[]=[];
  chimneys:Chimney[]=[];
  faults:Fault[]=[];
  branches:Branch[]=[];
  readonly exposure=new MineExposure();
  growths:ReturnType<typeof caps>=[];
  private readonly basins=new Map<number,BasinChange[]>();
  hasScanner=false;
  hasMap=false;
  readonly pins:Position[]=[];
  readonly chart:Map<number,Uint8Array>;
  readonly chartDirty=new Set<number>();
  private surveyTick=0;
  readonly seed:number;
  readonly ore=new Uint8Array(size);
  readonly looseOre:LooseOre[]=[];
  onTreasure?:(p:Position,gem:number,source?:'chest'|'cache'|'bag',site?:Ruin)=>void;
  private readonly legacyUntil:number;
  private readonly cleared=new Set<string>();
  private encounterTime=0;
  private encounterRoll=0;
  private readonly pocketsFrom:number;
  protection=0;
  extraHearts=0;
  shield=0;
  private guardiansCleared=0;
  private readonly unclaimed=new Set<number>();
  private readonly pendingHearts=new Set<number>();
  private readonly slots:MineLoadout={};
  get loadout():Readonly<MineLoadout>{return this.slots;}
  get hasLoadout(){return this.chestsOpened>0 || artifacts.some(item=>this.owns(item));}
  hasEquipment(game:Game){return game.owned.has('pickaxe') || this.hasLoadout;}
  enhanced(tool:string){
    return tool==='shovel' && this.shovelLevel>=2 || tool==='pickaxe' && this.pickLevel>=2;
  }
  get guardianHearts(){return this.guardiansCleared-this.pendingHearts.size;}
  get chestsOpened(){return this.guardiansCleared-this.unclaimed.size;}
  owns(item:MineItem){
    if('kind' in item)return this.discoveries.has(item.kind);
    const index=equipment.findIndex(g=>g.id===item.id);
    return index>=0 && index<this.chestsOpened;
  }
  equip(id:MineItem['id']){
    const gear=equipment.find(g=>g.id===id);
    const relic=artifacts.find(g=>g.id===id);
    if(gear && this.owns(gear))this.slots.equipment=this.slots.equipment===id ? undefined : gear.id;
    else if(relic && this.owns(relic))this.slots.artifact=this.slots.artifact===id ? undefined : relic.id;
    else return false;
    return true;
  }
  newFind?:MineItem;
  trophies:Trophy[]=[];
  get shieldLimit(){return Math.max(0,this.protection-2);}
  get cores(){
    // Successive armour ranks cost one, two, then three guardian cores.
    return this.guardiansCleared-this.shieldLimit*(this.shieldLimit+1)/2-this.lodge.spent;
  }
  // Keep the first six earmarked for armour even if it hasn't been bought yet.
  get spareCores(){return Math.max(0,this.guardiansCleared-6-this.lodge.spent);}
  get oreReach(){return (this.slots.artifact==='magnet' ? 3 : 1.45)+.2*this.lodge.ranks.coil;}
  get scuba(){return this.protection>=1;}
  get thermo(){return this.protection>=2;}
  private readonly encountersFrom:number;
  private readonly largeLairsFrom:number;
  private readonly deepCycle:number;
  private readonly arenasFrom:number;
  private armour=new Map<number,number>();
  private readonly frontierFrom:number;
  private readonly shuffled:boolean;
  private readonly opened=new Set<string>();
  readonly discoveries=new Map<Branch['kind'],string>();
  caches:Cache[]=[];
  readonly dirty=new Set<number>();
  readonly cuts:Excavations;
  readonly stations=new Set<number>([0]);
  private readonly legacyStops:number;
  // Preserve old 42 m landings in explored bands. Start the new sequence
  // on the same pair of shelves in the repeating 84 m arena layout.
  stopDepth(index:number){
    const n=Math.max(0,index-this.legacyStops);
    const d=firstStop+index*minStopGap+21*n*(n-1)/2;
    // The shelf just above a guardian can cut its vault. Take the shelf
    // below instead. The 14 m offset still leaves every gap increasing.
    return (d-firstLair+7)%lairSpacing===0 ? d+14 : d;
  }
  private stopIndex(depth:number){
    const anchor=this.stopDepth(this.legacyStops);
    if(depth<anchor)return Math.max(0,Math.floor((depth-firstStop)/minStopGap));
    // Invert the triangular spacing directly for long express rides.
    const n=Math.floor((Math.sqrt(9+8*(depth-anchor)/21)-3)/2);
    const i=this.legacyStops+n;
    return this.stopDepth(i)>depth ? i-1 : i;
  }
  stopPrice(depth:number){
    // Longer spans cost progressively more, regardless of purchase order.
    // The first increase is 10 G, then each increase grows by 4 G.
    const i=this.stopIndex(depth);
    return Math.min(500,6+10*i+2*i*(i-1));
  }
  *stopsBetween(top:number,bottom:number){
    for(let i=this.stopIndex(top);;i++){
      const d=this.stopDepth(i);
      if(d>bottom)return;
      if(d>=top)yield d;
    }
  }
  lineDepth=0;
  private connect(depth:number){
    this.stations.add(depth);
    this.lineDepth=Math.max(this.lineDepth,depth);
  }
  offset=0;
  gold=0;
  best=0;
  tanks=0;
  pickLevel=0;
  drillLevel=0;
  get cooled(){return this.drillLevel>0;}
  get drillHeatFactor(){return heatFactors[this.drillLevel]*(this.discoveries.has('vents') ? .85 : 1)*(this.slots.equipment==='chuck' ? .65 : 1);}
  get drillSpeed(){return 9+2*Math.max(0,this.drillLevel-1);}
  get pickName(){return counter.find(s=>s.kind==='pickaxe')!.stock[this.pickLevel].name;}
  get drillName(){return counter.find(s=>s.kind==='drill')!.stock[this.drillLevel].name;}
  get pickRate(){return pickRates[this.pickLevel]*(this.discoveries.has('snow') ? 1.1 : 1);}
  emergency=0;
  get emergencyLimit(){return Math.max(0,this.tanks-4);}
  reserve=reserves[0];
  sample=0;
  lostBonus=0;
  readonly bags:GoldBag[]=[];
  dropped?:GoldBag;
  deposited=false;
  get reserveLimit(){return reserves[this.tanks]+(this.discoveries.has('grove') ? 2 : 0)+9*this.lodge.ranks.tank;}
  get bonus(){
    const d=this.sample;
    if(d<15)return 0;
    if(d<34)return 8;
    if(d<76)return 14;
    if(d<118)return 22;
    // At great depth an extra journey should pay for a haul, not a single stone.
    return Math.min(96,32+8*Math.floor((d-118)/64))+12*Math.max(0,this.lodge.deepOre-1);
  }
  notice='';
  readonly feedback:MineFeedback;
  readonly newStock:Set<number>;
  get surface(){return surface+this.offset;}
  // Use world depth so revisiting a streamed shelf always gives the same site.
  *demolitionSites(){
    // A bundle on the ledge above a barrel gives the miner room to experiment.
    const first=Math.max(0,Math.ceil((this.surface-mineHeight-11)/28));
    for(let n=first;11+n*28<this.surface;n++){
      const d=11+n*28;
      yield {kind:'dynamite',x:center+(hash(this.seed+414,0,n)<.5 ? -2 : 2),y:this.surface-d-1} as const;
    }
    for(const {floor,x,side,d} of this.rooms(0,mineHeight)){
      if(d<39 || hash(this.seed+81,x,d)<.24)continue; // keep torch galleries clear
      if(hash(this.seed+415,x,d)<.46)yield {kind:'gas',x:x+side,y:floor+1} as const;
      else if(hash(this.seed+416,x,d)<.4)yield {kind:'dynamite',x:x-side,y:floor-1} as const;
    }
  }
  *powderShelves(){
    // Abandoned charges beside the rich end wall can free its ore.
    for(const {floor,x,side,radius,d} of this.rooms(0,mineHeight)){
      if(hash(this.seed+413,x,d)<.55)yield [x+side*radius,floor-1] as const;
    }
    const first=Math.max(0,Math.ceil((this.surface-mineHeight-18)/28));
    for(let n=first;18+n*28<this.surface;n++){
      const d=18+n*28;
      yield [center+(hash(this.seed+412,0,n)<.5 ? -2 : 2),this.surface-d-1] as const;
    }
  }
  get fuelLimit(){return 3+Math.min(3,this.tanks)*1.5;}
  depth(y:number){return Math.max(0,Math.round(this.surface+.8-y));}
  constructor(seed:number,save?:MineSave,cuts:Excavations=new Map(),chart=new Map<number,Uint8Array>()){
    this.seed=seed;
    this.feedback=new MineFeedback(save?.best,save?.feedback);
    this.newStock=new Set(save?.newStock);
    this.carts=new MineCarts(save?.carts);
    this.trade=new MineTrade(save?.trade);
    this.lodge=new MineLodge((n,group)=>hash(seed+351,n,group),save?.lodge);
    this.tremors=new MineTremors((n,band)=>hash(seed+326,n,band),save?.tremors);
    let explored=(save?.best ?? 0)+14;
    for(const d of save?.stations ?? [])explored=Math.max(explored,d);
    this.eyesFrom=save?.eyesFrom ?? Math.max(firstEye,explored);
    this.echoesFrom=save?.echoesFrom ?? Math.max(firstShell,explored,this.eyesFrom);
    this.pools=new MinePools(mineWidth,mineHeight,bandHeight,save ? explored : 0,save?.pools);
    this.foldsFrom=save ? save.foldsFrom ?? explored+6 : 0;
    this.branchesFrom=save ? save.branchesFrom ?? explored+20 : 0;
    // Keep explored pools on their original terrain baseline for saved water edits.
    this.reservoirsFrom=save ? save.reservoirsFrom ?? explored+20 : 0;
    this.cavernsFrom=save ? save.cavernsFrom ?? explored+20 : 0;
    this.faultsFrom=save ? save.faultsFrom ?? explored+20 : 0;
    this.chimneysFrom=save ? save.chimneysFrom ?? explored+24 : 0;
    this.ecosystemsFrom=save ? save.ecosystemsFrom ?? explored+24 : 0;
    this.ruinsFrom=save ? save.ruinsFrom ?? explored+40 : 0;
    // Keep old gallery floors under existing saves and their excavations.
    this.railsFrom=save ? save.railsFrom ?? explored : 0;
    for(const [d,changes] of save?.basins ?? [])this.basins.set(d,changes);
    this.hasScanner=!!save?.hasScanner;
    const lastOldStop=Math.floor((explored-firstStop)/minStopGap);
    this.legacyStops=save?.legacyStops ?? Math.max(0,2*Math.floor(lastOldStop/2));
    this.chart=chart;
    this.hasMap=!!save?.hasMap;
    for(const pin of save?.pins ?? [])this.pins.push({...pin});
    // Previously saved mines retain the same strata and lair sequence.
    this.shuffled=save ? !!save.shuffled : true;
    this.cuts=cuts;
    // Keep previously explored terrain intact when continuing a prototype save.
    this.legacyUntil=save ? save.legacyUntil ?? save.best+12 : 0;
    // Never build a new boss floor across an existing player's tunnels.
    // Allow for digging below the miner's feet in pre-pocket saves.
    this.pocketsFrom=save ? save.pocketsFrom ?? save.best+4 : 0;
    // Migrate on a seam boundary below all visited rooms, including the
    // roofs and side excavations that extend beyond the recorded best.
    this.frontierFrom=save?.frontierFrom ?? frontier+(save ?
      Math.max(0,Math.ceil((save.best+14-frontier)/pocketSpacing))*pocketSpacing : 0);
    this.protection=save?.protection ?? 0;
    this.encountersFrom=save ? save.encountersFrom ?? save.best+12 : 0;
    // A taller roof or wider back wall must never seal a previously dug tunnel.
    // Finish the old five-room rotation before inserting the four new encounters.
    this.deepCycle=save?.deepCycle ?? 5*Math.max(1,Math.ceil(((save?.best ?? 0)+12-firstLair)/lairSpacing/5));
    this.largeLairsFrom=save ? save.largeLairsFrom ?? save.best+12 : 0;
    this.arenasFrom=Math.max(this.largeLairsFrom,save ? save.arenasFrom ?? save.best+15 : 0);
    // Credit existing mines too. Ordinary patrols never award cores.
    for(const id of new Set(save?.cleared)){
      this.cleared.add(id);
      const [x,d]=id.split('/').map(Number),index=(d-firstLair)/lairSpacing;
      if(index>=0 && Number.isInteger(index) && this.lair(index).x===x)this.guardiansCleared++;
    }
    // The existing chest record is also the source of truth for bonuses.
    // Returning miners get credit without spawning a second chest.
    for(const id of save?.opened ?? []){
      this.opened.add(id);
      if(!id.startsWith('deep/'))continue;
      const c=this.crossingAt(Number(id.slice(5))),b=c && this.sideCavern(c);
      if(b && !this.discoveries.has(b.kind))this.discoveries.set(b.kind,id);
    }
    // Older saves already received the gold directly on victory.
    for(const d of save?.unclaimed ?? [])this.unclaimed.add(d);
    // Older unclaimed chests still owe their full gold, but the heart was already granted.
    for(const d of save?.pendingHearts ?? [])if(this.unclaimed.has(d))this.pendingHearts.add(d);
    if(save){
      for(const item of equipment)if(item.id===save.loadout?.equipment)this.equip(item.id);
      for(const item of artifacts)if(item.id===save.loadout?.artifact)this.equip(item.id);
      this.gold=save.gold;this.best=save.best;this.tanks=save.tanks;
      if(save.wear)Object.assign(this.wear,save.wear);
      if(save.exposure)this.exposure.restore(save.exposure);
      this.repairKit=save.repairKit===true;
      this.offset=save.offset ?? 0;
      for(const bag of save.bags ?? [])this.bags.push({...bag});
      for(const drop of save.looseOre ?? [])this.looseOre.push({...drop});
      this.pickLevel=save.pickLevel ?? 0;
      this.shovelLevel=save.shovelLevel ?? 0;
      this.spinLevel=save.spinLevel ?? 0;
      this.torchStock=save.torchStock ?? 3;
      this.drillLevel=save.drillLevel ?? Number(!!save.cooled);
      this.extraHearts=save.extraHearts ?? 0;
      this.shield=save.shield ?? this.shieldLimit;
      this.emergency=save.emergency ?? this.emergencyLimit;
      this.reserve=save.reserve ?? this.reserveLimit;
      this.sample=save.sample ?? 0;
      for(const d of save.stations ?? [])if(d===this.stopDepth(this.stopIndex(d)))this.connect(d);
    }
  }

  // Random access to a shuffled group of three, independent of which
  // bands have been visited. Six possible orders, no duplicate members.
  private trio(salt:number,index:number){
    const roll=Math.floor(hash(this.seed+salt,0,Math.floor(index/3))*6);
    return (roll+(roll<3 ? 1 : 2)*(index%3))%3;
  }

  region(d:number){
    if(d<34)return 0;
    if(d>=this.frontierFrom){
      const step=Math.floor((d-this.frontierFrom)/pocketSpacing);
      // Introduce each discovery once, then interleave familiar seams and
      // frontier regions. Adjacent pockets always have different routes.
      if(this.shuffled){
        if(step<3)return 4+this.trio(85,step);
        // Alternate shallow and deep discoveries, drawing each set
        // without replacement before shuffling the next set.
        return step%2 ? 1+this.trio(86,(step-3)/2) : 4+this.trio(85,3+(step-4)/2);
      }
      if(step<3)return 4+step;
      return (step%2 ? 1 : 4)+Math.floor(3*hash(this.seed+85,step,0));
    }
    const zone=Math.floor((d-34)/pocketSpacing);
    if(this.shuffled){
      // Gear is available before the first hot swim. The fourth seam
      // offers a second cold route before reaching the deep frontier.
      if(zone===2)return 3;
      return 1+((zone+Math.floor(hash(this.seed+84,0,0)*2))%2);
    }
    // Keep a geode between groups. Shuffle the next pair without
    // running two identical seams together across the boundary.
    if(zone<3 || zone%3===0)return zone%3+1;
    return hash(this.seed+14,0,Math.floor(zone/3))<.5 ? zone%3+1 : 4-zone%3;
  }
  nearRib(cave:Cave,p:Position){
    const x=Math.floor(p.x),y=Math.floor(p.y);
    for(let i=-1;i<=1;i++)if(cave.solid[(y-1)*mineWidth+x+i]===M.Tungsten)return true;
    return false;
  }
  title(d:number){return d<this.legacyUntil ? 'Old workings' : seams[this.region(d)].name;}
  gem(d:number){return d<this.legacyUntil ? 0 : this.region(d);}
  // The lair branches away from the gallery on the same level. Its mouth
  // opens onto the bore's regular refuelling shelf, even for an offset gallery.
  private lair(index:number){
    const d=firstLair+index*lairSpacing;
    const side=hash(this.seed+21,2,2+index*4)<.5 ? 1 : -1;
    const cycle=index-this.deepCycle;
    const slot=cycle<0 ? index%5 : (cycle+5)%guardians.length;
    const pack=cycle<0 ? Math.floor(index/5) : this.deepCycle/5+Math.floor(cycle/guardians.length);
    let pick:number;
    if(slot>=5){
      // A seeded permutation per group. Streaming back up must give the same order.
      const options=[5,6,7,8];
      for(let j=0;j<slot-5;j++)options.splice(Math.floor(hash(this.seed+89,j,pack)*options.length),1);
      pick=options[Math.floor(hash(this.seed+89,slot-5,pack)*options.length)];
    }else if(!this.shuffled)pick=d<this.frontierFrom ? index%3 : slot;
    else pick=slot<3 ? this.trio(87,pack*3+slot) : hash(this.seed+88,0,pack)<.5 ? slot : 7-slot;
    const guardian=guardians[pick];
    return {d,side,guardian,x:center+side*16,floor:this.surface-d};
  }
  private *lairs(begin:number,end:number){
    const first=Math.max(0,Math.ceil((this.surface-end-firstLair)/lairSpacing));
    for(let i=first;;i++){
      const room=this.lair(i);
      if(room.floor+11<begin)return;
      if(room.d-10>=this.encountersFrom)yield room;
    }
  }
  // Keep the entire three-tile chest on solid ground between the channels.
  private chestX(room:ReturnType<Goldshaft['lair']>){
    const shift=room.guardian.style==='wyrm' && room.d>=this.arenasFrom ? room.side : 0;
    return room.x+.5-shift;
  }
  chestPosition(m:PatrolMonster){
    const {y}=m.spawnPoint;
    const room=this.lair((this.surface-y-firstLair)/lairSpacing);
    return {x:this.chestX(room),y:y+1};
  }
  *victories(top:number,bottom:number){
    for(const room of this.lairs(this.surface-bottom,this.surface-top)){
      if(room.d>bottom || !this.cleared.has(room.x+'/'+room.d))continue;
      const total=18+6*Math.min(15,(room.d-firstLair)/lairSpacing);
      const gold=this.unclaimed.has(room.d) ? total-(this.pendingHearts.has(room.d) ? guardianCoins : 0) : 0;
      yield {x:this.chestX(room),y:room.floor,depth:room.d,side:room.side,flagX:center+.5+room.side*5,gold};
    }
  }
  private refreshTrophies(){
    this.trophies=[...this.victories(this.surface-mineHeight,this.surface+3)];
  }
  chestAt(p:Position,includeEmpty=false){
    // Allow a step beyond either end and the one-tile channel beside the plinth.
    return this.trophies.find(t=>(includeEmpty || t.gold) && Math.abs(p.x-t.x)<=2.5 && p.y>=t.y-.65 && p.y<t.y+2.35);
  }
  openChest(p:Position){
    const chest=this.chestAt(p);
    if(!chest || !this.unclaimed.delete(chest.depth))return false;
    this.pendingHearts.delete(chest.depth);
    this.lodge.credit('guardian',chest.depth);
    const prize={item:equipment[this.chestsOpened-1],gold:chest.gold,x:chest.x,y:chest.y+1.35};
    this.gold+=prize.gold;
    this.deposited=true;
    chest.gold=0;
    this.onTreasure?.({x:prize.x,y:prize.y},0,'chest');
    return prize;
  }
  landmark(p:Position){
    const d=this.depth(p.y),i=Math.round((d-firstLair)/lairSpacing);
    if(i<0 || Math.abs(d-firstLair-i*lairSpacing)>3 || Math.abs(p.x-center)>4)return;
    const room=this.lair(i);
    if(room.d-10>=this.encountersFrom && !this.cleared.has(room.x+'/'+room.d))return room;
  }
  arenaTint(x:number,y:number){
    const d=this.surface-y,i=Math.round((d-firstLair)/lairSpacing);
    if(i<0 || Math.abs(d-firstLair-i*lairSpacing)>12)return;
    const {side,guardian,d:depth}=this.lair(i);
    const t=(x-center-.5)*side;
    if(depth<this.arenasFrom || t<=2 || t>arenas[guardian.style].wall+4)return;
    return {zone:arenas[guardian.style].tint,t,dy:d-depth,wall:arenas[guardian.style].wall};
  }
  guardian(m:PatrolMonster){
    const guardian=guardians.find(g=>g.style===m.spawnPoint.warden)!;
    if(m.spawnPoint.arenaSide)return guardian;
    // Explored rooms in older saves retain their flat floors.
    const hint=({knocker:'Jump the sweep. Strike while he recovers.',hart:'Fly over the charge. Strike the glowing heart.',
      wyrm:'Dodge the lunge. Strike the exposed head.',
      bell:'Jump the ground wave. Strike during his recovery.'} as Partial<Record<typeof guardian.style,string>>)[guardian.style];
    return hint ? {...guardian,hint} : guardian;
  }
  private clearance(kind:PatrolMonster['boss'],t:number,style:Patrol['warden'],depth:number){
    if(style && depth>=this.arenasFrom)return t<4 ? 3 : vault(style,t);
    if(style==='elder' || style==='moth' || style==='beetle' || style==='toad'){
      if(t<4)return 3;
      const roof=style==='elder' || style==='moth' ? 9 : 7;
      return roof-(Math.abs(t-14)>8 ? 1 : 0);
    }
    if(depth<this.largeLairsFrom){
      if(t<5)return 3;
      if(style==='bell')return 9-Math.floor(Math.abs(14-t)/3);
    }else{
      if(t<4)return 3;
      if(style==='hart' || style==='bell')return Math.abs(t-14)<7 ? 9 : 8;
      if(style==='wyrm')return 7+Math.round(1.4*Math.cos(t*.66));
    }
    if(style==='spore')return t<8 || t>20 ? 6 : 8;
    const crown=kind==='pharaoh' ? 8-Math.floor(Math.abs(t-14)/4) :
      kind==='bear' ? 9-Math.floor((t-14)**2/23) : 6+Math.round(1.7*Math.cos(t*.66));
    return Math.max(4,crown);
  }
  fighting(m:PatrolMonster,p:Position){
    const {left,right,y,arenaSide,warden}=m.spawnPoint;
    const t=Math.floor(p.x)-center;
    if(arenaSide && warden){
      const col=t*arenaSide;
      return col>=4 && col<arenas[warden].wall && p.y>=y-1 && p.y<y+vault(warden,col);
    }
    return p.x>=left-1 && p.x<=right+1 && p.y>=y &&
      p.y<y+this.clearance(m.boss,Math.abs(t),warden,this.surface-y);
  }
  private carveLairs(solid:Uint8Array,water:Float32Array,lava:Float32Array,begin:number,end:number){
    for(const {side,floor,guardian,d} of this.lairs(begin,end)){
      // Keep space beyond the turn for a trailing robe or coiled tail.
      const style=guardian.style,custom=d>=this.arenasFrom;
      const wall=custom ? arenas[style].wall : d<this.largeLairsFrom ? 24 : guardian.style==='wyrm' || guardian.style==='moth' ? 29
        : ['hart','elder','toad','beetle'].includes(guardian.style) ? 28 : 26;
      for(let t=2;t<=wall;t++){
        const x=center+side*t;
        const height=this.clearance(guardian.kind,t,guardian.style,d);
        for(let j=t<4 ? 0 : custom ? -2 : -1;j<=height;j++){
          const y=floor+j;
          if(y<begin || y>=end)continue;
          const i=y*mineWidth+x;
          if(j===height && t<4)continue;
          this.pools.reserve(i);
          if(custom && t>=4){
            water[i]=lava[i]=0;
            const material=t===wall || j===height ? M.Bedrock : arenaTile(style,t,j);
            solid[i]=material;
            if(material>M.Bedrock)this.armour.set(i,material);
            if(!material && j===-1){
              if(style==='beetle')lava[i]=.6;
              else water[i]=style==='wyrm' ? .85 : .73;
            }
            if(style==='elder' && !material && j===0 && t>7 && t<20)water[i]=.49;
          }else solid[i]=j===-1 || t===wall || j===height ? M.Bedrock : M.Air;
          this.ore[i]=0;
        }
      }
    }
  }
  // Each room is defined in absolute coordinates. The same room can be
  // carved in two independent strips when it crosses a stream boundary.
  crossingAt(depth:number){
    const i=Math.round((depth-firstFold)/foldGap),d=firstFold+i*foldGap;
    if(i<0 || d<this.foldsFrom || depth<d-4 || depth>d+9)return;
    return crossing(i,this.region(d),stream=>hash(this.seed+140,stream,i));
  }
  *crossings(begin=0,end=mineHeight){
    const first=Math.max(0,Math.ceil((this.surface-end-9-firstFold)/foldGap));
    for(let i=first;;i++){
      const d=firstFold+i*foldGap;
      if(this.surface-d+4<begin)return;
      const c=this.crossingAt(d);
      if(c)yield c;
    }
  }
  landingX(d:number){
    const c=this.crossingAt(d);
    if(!c || d<=firstStop || (d!==c.d && d!==c.d+lowerWalk))return liftX;
    return center+.5+c.side*(c.turn-4);
  }
  private sideCavern(c:ReturnType<typeof crossing>){
    if(!c.index || c.d<this.branchesFrom)return;
    return branch(c,center,this.surface,n=>hash(this.seed+205,n,n<10 ? Math.floor((c.index-1)/9) : c.index),
      c.d>=this.reservoirsFrom,c.d>=this.cavernsFrom);
  }
  private faultFor(b:Branch,index:number){
    if(index%2===0 || b.d<this.faultsFrom)return;
    const guaranteed=index<=3 || index<=7 && b.d>=this.ruinsFrom;
    if(guaranteed || hash(this.seed+214,0,index)>.24)
      return fault(b,this.crossingAt(b.d+foldGap)!,n=>hash(this.seed+215,n,index));
  }
  private ruinFor(f:Fault,index:number){
    if(f.d>=this.ruinsFrom)return ruin(f,index,this.surface,this.pools,n=>hash(this.seed+263,n,index));
  }
  // Reconstruct surveyed locations from the same seed, including unloaded
  // caverns. A lift ride can skip thousands of completely uncharted bands.
  cavernLog(){
    const depths=new Set<number>();
    for(const band of this.chart.keys()){
      const start=band*bandHeight;
      const first=Math.max(1,Math.ceil((start-firstFold-30)/foldGap));
      for(let d=firstFold+first*foldGap;d<start+bandHeight+10;d+=foldGap)depths.add(d);
    }
    for(const id of this.opened)if(id.startsWith('deep/') || id.startsWith('ruin/'))depths.add(Number(id.slice(5)));
    const entries=[];
    const job=this.trade.active;
    if(job)entries.push({name:traders[job.kind].name,kind:job.kind,x:job.x,depth:job.depth,
      contract:true,claimed:false,cache:false,reward:traders[job.kind].job});
    for(const d of [...depths].sort((a,b)=>a-b)){
      const c=this.crossingAt(d),b=c && this.sideCavern(c);
      if(!b || !c)continue;
      const f=this.faultFor(b,c.index),r=f && this.ruinFor(f,c.index);
      if(r){
        const claimed=this.opened.has(r.id);
        const depth=d+r.step-r.cache,x=r.x(r.width-3);
        const cache=claimed || this.mapped(x,depth-1)>=mapWater;
        if(cache || this.mapped(r.x(2),d+r.step-1)>=mapWater){
          const chain=claimed && r.kind==='mine';
          entries.push({name:r.name,kind:r.kind,x:chain ? r.hoist.x : (cache ? x : r.x(2))+.5,
            depth:cache ? depth : d+r.step,claimed,cache,reward:claimed?r.service:r.reward});
        }
      }
      const id='deep/'+d,claimed=this.opened.has(id);
      const bonus=!this.discoveries.has(b.kind) || this.discoveries.get(b.kind)===id;
      // Start at the cache, then look back towards the entrance. Only
      // point to open terrain the miner has actually seen.
      for(let u=b.width-3;u>=0;u--){
        const x=b.x(u),floor=this.surface-b.floor-(u===b.width-3 ? b.cache : ground(b,u));
        if(!claimed && this.mapped(x,floor-1)<mapWater && this.mapped(x,floor-2)<mapWater)continue;
        entries.push({name:b.name,kind:b.kind,x:x+.5,depth:floor,claimed,bonus,cache:u===b.width-3,
          reward:bonus ? cavernRewards[b.kind] : 'Supplies'});
        break;
      }
    }
    return entries;
  }
  private loadBranches(){
    this.branches=[];
    this.faults=[];
    this.chimneys=[];
    this.ecosystems=[];
    this.ruins=[];
    let upper:Branch|undefined;
    // Include both ends even if only a chimney roof or an exit overlaps
    // the incoming strip. Nearby galleries need the same clearance too.
    const margin=foldGap+30;
    for(const c of this.crossings(-margin,mineHeight+margin)){
      const b=this.sideCavern(c);
      if(!b)continue;
      if(c.index>=4 && c.index%2===0 && c.d>=this.ecosystemsFrom)
        this.ecosystems.push(ecosystem(c,center,this.surface,this.pools,
          n=>hash(this.seed+251,n,n===0 ? Math.floor((c.index-4)/6) : c.index)));
      const f=this.faultFor(b,c.index);
      if(f){
        b.outlet=true;
        // A lift pad can occupy the same vertical band as the rail.
        if(f.d+24<this.railsFrom || !this.stopsBetween(f.d+25,f.d+34).next().done)f.railway=false;
        this.faults.push(f);
        const r=this.ruinFor(f,c.index);
        if(r)this.ruins.push(r);
      }
      if(c.index%2===0)upper=b;
      else if(upper && upper.d>=this.chimneysFrom){
        const link=chimney(upper,b,this.surface,n=>hash(this.seed+244,n,c.index));
        if(link){
          upper.linked=b.linked=true;
          this.chimneys.push(link);
        }
      }
      if(b.bottom<mineHeight+12 && b.top>=-18)this.branches.push(b);
    }
    this.carts.load(this.surface,mineHeight,(d,n)=>hash(this.seed+271,n,d),track=>{
      for(const f of this.faults)if(f.railway){
        track(this.surface-f.d-30,f.x(2-f.dry),f.x(f.far-2),{
          gaps:[f.x(0)+.5,f.x(f.outlet)+.5],
          height:x=>haulHeight(f,(x-f.x(0)-.5)*f.side)
        });
      }
      for(const r of this.ruins)if(r.kind==='mine'){
        track(r.landing,r.x(2),r.x(r.mid-5));
        track(r.landing-r.drop,r.x(3),r.x(r.width-5));
      }
      for(const c of this.crossings()){
        // The lower passage already has clearance, even under the pools.
        // Keep ordinary runs short of the lift pad and shaft entrance.
        if(c.kind!==0 && c.index!==1 && hash(this.seed+272,0,c.index)>.32)continue;
        const end=c.turn-(c.index===0?3:7);
        track(this.surface-c.d-lowerWalk,center+c.side*7,center+c.side*end,
          {footing:column=>!lowerDip(c,(column-center)*c.side)});
      }
      // Short ore runs in ordinary side galleries use the existing floor
      // and leave a tile clear of the rich end wall for the pickaxe.
      for(const {floor,x,d,side,radius} of this.rooms(0,mineHeight)){
        if(Math.abs(x-center)<25 || hash(this.seed+273,x,d)>.18)continue;
        track(floor,x-2*side,x+(radius-1)*side);
      }
      for(const room of this.frontierRooms())if(room.zone===5)
        track(room.floor,center+room.side*3,center+room.side*9);
    },(x,y)=>{
      const depth=this.surface-y-1,band=Math.floor(depth/bandHeight);
      return this.cuts.get(band)?.has((depth-band*bandHeight)*mineWidth+x) ?? false;
    });
    this.discoverRails();
    this.growths=this.branches.flatMap(caps);
    for(const e of this.ecosystems)for(const g of gardenCaps(e))
      if(g.y>=1 && g.y<mineHeight)this.growths.push(g);
  }
  ecosystemAt(p:Position){
    return this.ecosystems.find(e=>p.y>=e.flow.bottom && p.y<e.flow.top &&
      (p.x-center-.5)*e.side>=e.start-3 && (p.x-center-.5)*e.side<=e.start+e.width+1);
  }
  ruinAt(p:Position){
    return this.ruins.find(r=>p.y>=r.flow.bottom && p.y<r.flow.top &&
      p.x>=r.flow.left && p.x<r.flow.right+1);
  }
  restored(r:Ruin){return this.opened.has(r.id);}
  hoistAt(p:Position){
    const r=this.ruinAt(p);
    return r?.kind==='mine' && this.restored(r) ? r.hoist : undefined;
  }
  springHeight(cave:Cave,r:Ruin){
    const {x,y}=r.station;
    let height=0;
    while(height<5 && cave.isWaterAt(x,y+height+.1) && cave.swampAt(x,y+height+.1)<=.3)height++;
    return height;
  }
  springAt(cave:Cave,p:Position){
    const r=this.ruinAt(p);
    if(r?.kind!=='temple' || !this.restored(r))return;
    const {x,y}=r.station;
    if(Math.abs(x-p.x)>1.1 || p.y<y || p.y>=y+this.springHeight(cave,r) ||
      !cave.isWaterAt(p.x,p.y) || cave.swampAt(p.x,p.y)>.3)return;
    return r.station;
  }
  flowAt(p:Position){
    // Let the entire catchment run while either shore is in view.
    return this.branchAt(p) ?? this.ecosystemAt(p)?.flow ?? this.ruinAt(p)?.flow ?? this.pools.nearby(p.x,p.y);
  }
  branchAt(p:Position){
    return this.branches.find(b=>p.y>b.bottom && p.y<b.top && p.x>=b.left && p.x<b.right+1);
  }
  chimneyAt(p:Position){
    const d=this.depth(p.y);
    return this.chimneys.find(c=>{
      const t=(p.x-center-.5)*c.side;
      return d>=c.top-5 && d<=c.bottom+6 && t<c.axis+7 &&
        (t>=c.axis-6 || d<=c.top+1 && t>c.from || d>=c.bottom-5 && t>c.to);
    });
  }
  faultAt(p:Position){
    const depth=this.depth(p.y);
    return this.faults.find(f=>{
      const t=(p.x-center-.5)*f.side,h=depth-f.d;
      if(h>=12 && h<=26 && Math.abs(t)<=22)return false; // mineral pocket
      return h>=4 && h<foldGap+3 && t>=-f.dry-9 && t<=f.far+9 &&
        (h<=31 || Math.abs(t-f.outlet)<=2 || Math.abs(t)<=2 && h<foldGap-3);
    });
  }
  // Only fully loaded reservoirs simulate. Persist changed cells in absolute
  // coordinates so a drained pool stays drained after a lift ride or reload.
  private captureBasins(cave:Cave){
    this.pools.capture(cave,this.surface);
    for(const b of this.branches){
      if(b.bottom<1 || b.top>mineHeight)continue;
      const changes:BasinChange[]=[];
      carveBranch(b,(x,y,m,_gold,w,l,a)=>{
        const i=x+y*mineWidth;
        if(cave.solid[i]===m && Math.abs(cave.water[i]-w)<1e-6 &&
          Math.abs(cave.lava[i]-l)<1e-6 && Math.abs(cave.swamp[i]-a)<1e-6)return;
        changes.push([i-b.floor*mineWidth,cave.solid[i],cave.water[i],cave.lava[i],cave.swamp[i]]);
      });
      if(changes.length)this.basins.set(b.d,changes);
      else this.basins.delete(b.d);
    }
  }
  get scannerRange(){return this.discoveries.has('vault') ? 24 : 16;}
  *scannedOre(p:Position){
    if(!this.hasScanner)return;
    const range=this.scannerRange;
    for(let y=Math.max(0,Math.floor(p.y-range));y<=Math.min(mineHeight-1,p.y+range);y++){
      for(let x=Math.max(0,Math.floor(p.x-range));x<=Math.min(mineWidth-1,p.x+range);x++){
        if(this.ore[x+y*mineWidth] && (x+.5-p.x)**2+(y+.5-p.y)**2<=range**2)
          yield {x:x+.5,d:this.surface-y-.5};
      }
    }
  }

  private *rooms(begin:number,end:number){
    const first=Math.max(0,Math.floor((this.surface-end-25)/21));
    for(let n=first;18+n*21<=this.surface-begin+10;n++){
      for(let lane=0;lane<5;lane++){
        const d=18+n*21+(n>0 && hash(this.seed+20,lane,n)>.52 ? 7 : 0);
        const floor=this.surface-d;
        if(d-10<this.legacyUntil || floor>end+2 || floor<begin-10)continue;
        const zone=this.region(d),seam=seams[zone];
        const side=hash(this.seed+21,lane,n)<.5 ? -1 : 1;
        const reach=6+Math.floor(hash(this.seed+22,lane,n)*5);
        const x=24+lane*48+side*reach;
        if(this.ecosystems.some(e=>Math.abs(d-e.d-lowerWalk)<=26 && (x-center)*e.side>=e.start-17))continue;
        if(this.ruins.some(r=>floor>=r.flow.bottom-10 && floor<=r.flow.top+10 &&
          x>=r.flow.left-16 && x<=r.flow.right+16))continue;
        if(this.chimneys.some(c=>d>=c.top-12 && d<=c.bottom+16 &&
          (x-center)*c.side>=Math.min(c.from,c.to)-15))continue;
        if(this.faults.some(f=>{
          const t=(x-center)*f.side,h=d-f.d;
          return h>=0 && h<=38 && t>=-f.dry-25 && t<=f.far+25 ||
            h===foldGap && Math.abs(t-f.outlet)<18;
        }))continue;
        if(this.branches.some(b=>floor-b.floor>=-20 && floor-b.floor<=22 &&
          (x-center)*b.side>=b.start+b.mouth-16 && (x-center)*b.side<=b.start+b.width+16))continue;
        if(Math.abs(x-center)<80 && this.crossingAt(d)?.d===d)continue;
        const veteran=d>=118 && hash(this.seed+41,lane,n)<.32;
        const pool=caveWildlife[zone];
        const kind:PatrolKind=veteran ? (zone===3?'axeman':zone===2?'ram':'swordsman') :
          n && hash(this.seed+105,lane,n)<.3 ? pool[Math.floor(hash(this.seed+106,lane,n)*pool.length)] :
          ((!n && lane===2) || hash(this.seed+23,lane,n)<.6) ? seam.guard : seam.alternate;
        const radius=zone===1 ? 6 : zone===2 ? 8 : 5;
        const treasure=d-8>=this.encountersFrom && n>0 && reach+radius<=16 &&
          (lane===2 && n===1 || hash(this.seed+42,lane,n)<.14);
        yield {d,floor,zone,seam,x,side,kind,reach,radius,treasure};
      }
    }
  }

  galleryTorches(){
    const lights=[];
    for(const r of this.ruins){
      const light=(u:number,h:number)=>lights.push({x:r.x(u)+.5,y:r.landing+h});
      light(2,1.5);
      if(r.kind==='mine'){
        light(r.mid-4,2.5);
        light(r.mid+4,2.5-r.drop);
      }else if(r.kind==='temple')light(r.mid+4,2.5);
      light(r.width-2,r.kind==='temple' ? 1.5 : r.cache+2.5);
    }
    for(const e of this.ecosystems){
      for(let u=e.mouth+2;u<0;u+=10)lights.push({x:e.x(u)+.5,y:e.landing+1.5});
      if(e.kind===0){
        lights.push({x:e.x(e.spill-1)+.5,y:e.landing+1.5});
        for(const side of [-1,1])lights.push({x:e.x(e.fin+side*3)+.5,y:e.landing-1.5});
      }
      lights.push({x:e.x(e.width-2)+.5,y:e.landing+2.5});
    }
    for(const c of this.chimneys){
      for(const [start,end,d] of [[c.from+2,c.axis-2,c.top],[c.to+2,c.axis-5,c.bottom]]){
        const spans=Math.ceil((end-start)/9);
        for(let i=0;i<=spans;i++){
          const t=start+Math.round((end-start)*i/spans);
          lights.push({x:center+.5+t*c.side,y:this.surface-d+1.5});
        }
      }
      c.ledges.forEach((d,i)=>lights.push({x:center+.5+c.side*(c.axis+(i%2?-3:3)),y:this.surface-d+1.5}));
    }
    for(const f of this.faults){
      // Mark both lips and space lamps along the approaches.
      if(f.railway){
        // A lit stair at each terminus gives riders room to dismount.
        for(const [edge,sign,top] of [[-f.dry,-1,lowerWalk],[f.far,1,f.lip]]){
          const steps=Math.ceil((30-top)/5);
          for(let n=1;n<steps;n++){
            const depth=top+Math.round(n*(30-top)/steps);
            lights.push({x:f.x(edge+sign*(n%2===0 ? 2 : 6))+.5,y:this.surface-f.d-depth+1.6});
          }
        }
        const a=Math.min(0,f.outlet),b=Math.max(0,f.outlet);
        for(const [from,to] of [[-f.dry,a-4],[a+4,b-4],[b+4,f.far]]){
          const spans=Math.ceil((to-from)/12);
          for(let i=0;i<=spans;i++){
            const t=from+Math.round((to-from)*i/spans);
            lights.push({x:f.x(t)+.5,y:this.surface-f.d-28.25+Math.round(haulHeight(f,t)*4)/4});
          }
        }
      }
      const lower=f.railway ? [] : [[-f.dry,30],[f.far,30],[f.outlet+3,30],[3,30]];
      for(const [t,h] of [[-f.dry+3,7],[-f.dry-6,12],[f.far+2,f.lip],[f.far+6,f.lip+5],
        ...lower]){
        lights.push({x:f.x(t)+.5,y:this.surface-f.d-h+1.6});
      }
    }
    for(const b of this.branches){
      lights.push({x:b.x(b.mouth)+.5,y:b.landing+1.9});
      if(b.kind==='keep')for(const [u,h] of [[4,3],[15,7],[b.mid+4,10],[b.width-6,10]])
        lights.push({x:b.x(u)+.5,y:b.floor+h});
    }
    for(const c of this.crossings()){
      const y=this.surface-c.d;
      for(let t=4;t<c.turn;t+=10){
        const x=center+.5+c.side*t;
        if(c.kind!==1 || t<c.pool || t>=c.pool+c.span)lights.push({x,y:y+2.25});
        if(t>4)lights.push({x,y:y-lowerWalk+1.6});
      }
      lights.push({x:center+.5+c.side*(c.turn+6),y:y-lowerWalk+2});
    }
    for(const {floor,x,side,d} of this.rooms(0,mineHeight)){
      if(floor>0 && floor<mineHeight-2 && hash(this.seed+81,x,d)<.24)
        lights.push({x:x-2*side+.5,y:floor+1.5});
    }
    for(const {zone,side,floor} of this.frontierRooms()){
      if(zone===5)lights.push({x:center+side*8+.5,y:floor+2.5});
      if(zone===6)lights.push({x:center+side*9+.5,y:floor+3.5},{x:center+side*16+.5,y:floor+5.5});
    }
    // Branch generation looks beyond both edges of the streaming window.
    // Only register fixtures whose tiles have actually loaded.
    return lights.filter(l=>l.y>=0 && l.y<mineHeight);
  }

  private galleries(solid:Uint8Array,begin:number,end:number){
    for(const {floor,zone,seam,x,side,reach,d,radius,treasure} of this.rooms(begin,end)){
      // Start patrols and loot dry. Runoff can still enter these rooms.
      const span=radius+10;
      for(let y=Math.max(begin,floor-3);y<Math.min(end,floor+10);y++)
        this.pools.reserve(y*mineWidth+Math.max(0,x-span),y*mineWidth+Math.min(mineWidth,x+span+1));
      for(let t=-reach+2;t<=radius+1;t++){
        const column=x+side*t;
        // A low clay drift, a vaulted geode, an ice shelf and a basalt
        // chimney all have a clear route back to the central landing.
        const h=zone===0 ? 3 : zone===1 ? 7-Math.floor(t*t/8) :
          zone===2 ? 4+Math.floor(t/4) : zone===4 ? 5-Math.floor(t*t/12) :
          zone===5 ? 4+(Math.abs(t)%4===0 ? 2 : 0) : zone===6 ? 6-Math.floor(Math.abs(t)/2) :
          8-Math.abs(t-1)*2;
        const roof=Math.max(3,h)+Math.floor(hash(this.seed+24,column,d)*2);
        for(let j=-2;j<=roof+1;j++){
          const y=floor+j-1;
          if(y<begin || y>=end)continue;
          const i=y*mineWidth+column,depth=this.surface-y-1,band=Math.floor(depth/bandHeight);
          if(this.cuts.get(band)?.has((depth-band*bandHeight)*mineWidth+column))continue;
          if(j>0 && j<=roof && t<=radius){
            solid[i]=M.Air;this.ore[i]=0;
          }else if(t>=-3){
            solid[i]=seam.rock;
            const rich=t===radius+1 && (j===1 || j===2) || j===0 && (t===1 || t===radius-1);
            this.ore[i]=rich ? seam.value+Math.min(3,Math.floor(d/175)) : 0;
          }
        }
      }
      if(treasure){
        // Keep the two rich blocks in the end wall. Behind them the ore
        // gives way to a little geode with a permanent plinth for the chest.
        for(let t=-2;t<=2;t++){
          const column=x+side*(radius+4+t);
          for(let j=-1;j<5-Math.abs(t);j++){
            const y=floor+j;
            if(y<begin || y>=end)continue;
            const i=y*mineWidth+column;
            solid[i]=j<0 ? M.Bedrock : M.Air;
            this.ore[i]=0;
          }
        }
      }
    }
  }

  private patrols(cave:{solid:Uint8Array;water:Float32Array}){
    const patrols:Patrol[]=[];
    this.refreshTrophies();
    this.caches=[];
    for(const r of this.ruins){
      const y=r.landing+r.cache;
      if(y>0 && y<mineHeight-3 && !this.opened.has(r.id))this.caches.push({
        ...r.station,id:r.id,ruin:r.kind,gold:r.kind==='temple'?90:30
      });
    }
    for(const e of this.ecosystems){
      const id='wild/'+e.d,y=e.landing;
      if(y>0 && y<mineHeight-3 && !this.opened.has(id))this.caches.push({
        x:e.x(e.width-3)+.5,y,id,gold:25+Math.min(60,Math.floor(e.d/16)),supplies:true
      });
      const local=resident(e),col=Math.floor(local.x),i=col+local.y*mineWidth;
      if(local.y<=1 || local.y>=mineHeight-3 || cave.solid[i] || this.cleared.has(col+'/'+(this.surface-local.y)))continue;
      if(local.kind==='rimebell'){
        // The previous lake resident stood on the bank. Honour old kills.
        if(cave.water[i]<.9 || this.cleared.has(e.x(2)+'/'+(this.surface-y)))continue;
      }else if(local.kind!=='lavaFly' && local.kind!=='cinderRay' && !cave.solid[i-mineWidth])continue;
      patrols.push(local);
    }
    for(const b of this.branches){
      const id='deep/'+b.d,y=b.floor+b.cache;
      if(y<1 || y>=mineHeight-3)continue;
      if(!this.opened.has(id))this.caches.push({x:b.x(b.width-3)+.5,y,id,gold:18+Math.min(60,Math.floor(b.d/18)),supplies:true,cavern:b.kind});
      const local=b.kind==='acid' || b.kind==='lake' ? 'wispToad' : b.kind==='snow' ? 'spider' :
        b.kind==='vents' ? 'graveSnail' : b.kind==='caldera' ? 'imp' : undefined;
      const ledge=b.x(b.width-4);
      if(local && b.d>=180 && !this.cleared.has(ledge+'/'+(this.surface-y)) && cave.solid[ledge+(y-1)*mineWidth])
        patrols.push({kind:local,x:ledge+.5,y,left:ledge-1,right:ledge+2,icy:b.kind==='snow'});
      if(b.kind==='keep'){
        for(const [u,h,kind] of [[16,5,'swordsman'],[b.width-14,8,'archer']] as const){
          const x=b.x(u),floor=b.floor+h;
          if(floor>0 && !this.cleared.has(x+'/'+(this.surface-floor)) && cave.solid[x+(floor-1)*mineWidth])
            patrols.push({x:x+.5,y:floor,kind,left:x-2,right:x+3});
        }
      }
    }
    for(const {floor:y,x,zone,kind,d,treasure,radius,side} of this.rooms(0,mineHeight)){
      const id=x+'/'+d;
      if(treasure && !this.opened.has(id))this.caches.push({x:x+side*(radius+4)+.5,y,id,gold:10+Math.min(24,Math.floor(d/30)*2)});
      if(y<4 || y>=mineHeight-10 || this.cleared.has(x+'/'+d))continue;
      if(!cave.solid[(y-1)*mineWidth+x] || cave.solid[y*mineWidth+x])continue;
      patrols.push({kind,x:x+.5,y,left:x-2,right:x+3,icy:zone===2,caveTroll:kind==='troll'});
    }
    for(const f of this.faults){
      if(f.d<180)continue;
      const y=this.surface-f.d-30;
      if(y<1 || y>=mineHeight-3)continue;
      for(const [t,kind] of [[-16,'eyeSpawn'],[16,f.kind===2?'spider':'graveSnail']] as const){
        const x=f.x(t);
        if(!this.cleared.has(x+'/'+(f.d+30)) && cave.solid[x+(y-1)*mineWidth] && !cave.solid[x+y*mineWidth])
          patrols.push({kind,x:x+.5,y,left:x-4,right:x+4,icy:f.kind===2});
      }
    }
    for(const c of this.crossings()){
      const id='fold/'+c.d,y=this.surface-c.d-lowerWalk;
      if(y>0 && y<mineHeight && !this.opened.has(id))this.caches.push({
        x:center+.5+c.side*(c.turn+6),y,id,supplies:c.kind===0 || c.kind===5,
        gold:5+Math.min(35,c.index*2)
      });
    }
    for(const {x,d,floor:y,side,guardian} of this.lairs(0,mineHeight)){
      if(y<4 || y>=mineHeight-10 || this.cleared.has(x+'/'+d))continue;
      const mid=center+side*14+.5;
      const outer=center+side*(arenas[guardian.style].wall-1)+.5;
      const shockBounds=d>=this.arenasFrom && guardian.style==='bell' ?
        {left:Math.min(outer,mid-10)-.5,right:Math.max(outer,mid+10)+.5} : undefined;
      patrols.push(bossPatrol(guardian.kind,{x:x+.5,y,left:mid-9,right:mid+9,shockBounds,burrows:guardian.kind==='serpent',
        warden:guardian.style,arenaSide:d>=this.arenasFrom ? side : undefined}));
    }
    return patrols;
  }
  collect(p:Position){
    const i=this.caches.findIndex(c=>Math.abs(p.x-c.x)<.95 && p.y>=c.y && p.y<c.y+1.85);
    if(i<0)return;
    const [cache]=this.caches.splice(i,1);
    this.opened.add(cache.id);
    this.lodge.credit('cache',this.surface-cache.y);
    const first=cache.cavern && !this.discoveries.has(cache.cavern) ? cache.cavern : undefined;
    if(first)this.discoveries.set(first,cache.id);
    if(first)this.newFind=cavernArtifact(first);
    if(cache.supplies){
      this.reserve=this.reserveLimit;
      this.torchStock+=2;
    }
    let reward=first ? 'Permanent · '+cavernRewards[first] :
      cache.supplies ? 'Reserve full · +2 torches' : 'Hidden cache';
    if(cache.ruin==='mine'){
      if(this.repairKit){
        this.torchStock+=4;
        reward='Miner’s stash · +4 torches';
      }else{
        this.repairKit=true;
        reward='Miner’s repair kit';
      }
      reward+=' · Hoist ready';
    }else if(cache.ruin==='forge'){
      for(const tool of miningTools)this.wear[tool]=0;
      reward='Tools restored · Forge open';
    }else if(cache.ruin==='temple')reward='Healing spring uncovered';
    this.award(reward,cache.gold);
    this.onTreasure?.({x:cache.x,y:cache.y+.5},0,'cache',cache.ruin ? this.ruins.find(r=>r.id===cache.id) : undefined);
    return cache;
  }
  private award(label:string,gold:number){
    this.gold+=gold;
    this.notice=label+' · +'+gold+' gold';
    this.deposited=true;
  }
  prepare(monsters:readonly PatrolMonster[]){
    for(const m of monsters){
      const d=this.surface-m.spawnPoint.y;
      if(m.boss){
        const tier=(d-firstLair)/lairSpacing;
        m.setExpeditionHealth(12+5*Math.min(6,tier)+Math.max(0,tier-6));
      }
      else if(d>=76)m.setExpeditionHealth(m.hearts+Math.min(5,1+Math.floor((d-76)/84)));
    }
  }
  defeated(m:PatrolMonster){
    if(m.spawnPoint.wanderer)return;
    const d=this.surface-m.spawnPoint.y,id=Math.floor(m.spawnPoint.x)+'/'+d;
    if(this.cleared.has(id))return;
    this.cleared.add(id);
    if(m.boss){
      this.guardiansCleared++;
      this.unclaimed.add(d);
      this.pendingHearts.add(d);
      this.refreshTrophies();
      this.award(this.guardian(m).name+' · +1 core',guardianCoins);
    }
  }
  // Extra patrols need a connected, dry, unlit ledge outside the miner's reach.
  wander(game:Game,dt:number){
    const p=game.player.translation(),d=this.depth(p.y);
    if(d<18){this.encounterTime=0;return;}
    const tier=Math.min(5,Math.floor(d/84));
    this.encounterTime+=dt;
    const called=this.corruption.calling;
    const delay=called ? 6 : 30-4*tier;
    if(this.encounterTime<delay)return;
    this.encounterTime=delay-3;
    const near=game.monsters.filter(m=>!m.spawnPoint.wanderer ||
      (m.visible && Math.abs(m.x-p.x)<30 && Math.abs(m.y-p.y)<24));
    if(near.length!==game.monsters.length)game.monsters=near;
    if(game.activeBoss || game.inWater || game.inLava || game.torches.lightsAt(game,p.x,p.y))return;
    const protectedArea=(x:number,y:number)=>{
      const depth=this.surface-y;
      const stop=this.nearestStop(y+.8);
      if(Math.abs(stop-depth)<3 && Math.abs(x-this.landingX(stop))<2)return true;
      const i=Math.round((depth-firstLair)/lairSpacing);
      if(i<0 || Math.abs(depth-firstLair-i*lairSpacing)>12)return false;
      const room=this.lair(i),t=(x-center)*room.side;
      return t>=2 && t<=arenas[room.guardian.style].wall && depth<=room.d+2;
    };
    if(protectedArea(p.x,p.y))return;
    const local=near.filter(m=>m.hearts && !m.boss && Math.hypot(m.x-p.x,m.y-p.y)<13);
    if(local.length>=2+Math.floor(tier/2))return;
    const {solid,water,lava,width:w}=game.cave;
    const start=Math.floor(p.x)+w*Math.floor(p.y);
    if(solid[start] || water[start] || lava[start])return;
    const seen=new Set([start]),queue=[start],sites:number[]=[];
    for(let n=0;n<queue.length;n++){
      const cell=queue[n],x=cell%w,y=Math.floor(cell/w);
      const distance=Math.hypot(x+.5-p.x,y+.5-p.y);
      if(distance>=5.5 && solid[cell-w] && (solid[cell-w-1] || solid[cell-w+1]) && !solid[cell+w] && !solid[cell+2*w] &&
         !solid[cell-1] && !solid[cell+1] && !water[cell+w] && !lava[cell+w] &&
         !protectedArea(x+.5,y) && !game.torches.lightsAt(game,x+.5,y+.5) &&
         !local.some(m=>Math.hypot(m.x-x-.5,m.y-y)<3))sites.push(cell);
      if(distance>=10)continue;
      for(const next of [cell-1,cell+1,cell-w,cell+w]){
        if(next<0 || next>=solid.length || seen.has(next) || solid[next] || water[next] || lava[next])continue;
        seen.add(next);queue.push(next);
      }
    }
    if(!sites.length)return;
    const roll=++this.encounterRoll;
    const cell=sites[Math.floor(hash(this.seed+102,d,roll)*sites.length)];
    const x=cell%w+.5,y=Math.floor(cell/w),zone=this.region(this.surface-y);
    const pool=caveWildlife[zone],kind=called?'eyeSpawn':pool[Math.floor(hash(this.seed+103,d,roll)*pool.length)];
    const arrivals=spawnEnemies({patrols:[{kind,x,y,left:x-5,right:x+5,icy:zone===2,wanderer:true}]}).monsters;
    this.prepare(arrivals);
    game.monsters=near.concat(arrivals);
    this.encounterTime=0;
  }
  // Move both the actor and its home so patrols and orbits stay aligned.
  residents(cave:Cave,previous:readonly PatrolMonster[],dy:number){
    const keep:PatrolMonster[]=[];
    const occupied=new Set<number>();
    for(const m of previous){
      m.y+=dy;m.spawnPoint.y+=dy;
      if(m.slam)m.slam.floor+=dy;
      if(m.arsenal?.shot)m.arsenal.shot.position.y+=dy;
      if(m.y<2 || m.y>=mineHeight-2)continue;
      keep.push(m);
      if(!m.spawnPoint.wanderer)occupied.add(m.spawnPoint.y*mineWidth+m.spawnPoint.x);
    }
    const entering=this.patrols(cave).filter(p=>!occupied.has(p.y*mineWidth+p.x));
    const arrivals=spawnEnemies({patrols:entering}).monsters;
    this.prepare(arrivals);
    return keep.concat(arrivals);
  }

  // The unused side of every other landing faces away from the patrol.
  private pocket(index:number){
    const d=firstPocket+index*pocketSpacing;
    const side=hash(this.seed+21,2,2*index+1)<.5 ? 1 : -1;
    const zone=this.region(d);
    const prizeY=zone===1 ? 5 : zone===4 ? -2 : zone===5 ? -1 : zone===6 ? 6 : 2;
    return {d,side,zone,prizeY,vein:rareVeins[zone-1]};
  }
  prospect(p:Position){
    const air=this.exposure;
    if(air.sick)return 'Cave sickness · Get to fresh air until the meter clears.';
    if(air.cloud && !air.filter)return 'Toxic spores · Dig under the violet caps or wear a mask.';
    if(air.hot && !air.suit)return 'Radiation · Mine the yellow-green vein or wear a Rad Suit.';
    if(this.echoes.hint)return this.echoes.hint;
    if(this.corruption.hint)return this.corruption.hint;
    const site=this.ruinAt(p);
    if(site)return !this.restored(site) ? site.hint :
      site.kind==='mine' ? 'Hold Up to ride the chain. Jump off at the top.' :
      site.kind==='forge' ? 'The smith’s anvil repairs tools and sells kits.' :
      'Rest in the bubbles for air and hearts.';
    const area=this.ecosystemAt(p);
    if(area)return this.opened.has('wild/'+area.d) ? 'Cache collected.' : area.hint;
    const b=this.branchAt(p);
    if(b?.linked && !b.outlet && (p.x-b.x(b.width))*b.side>-5)
      return 'A passage beyond the gold seam.';
    const link=this.chimneyAt(p);
    if(link)return this.depth(p.y)<=link.top+2 && link.plunge ? 'Long drop · Use the jetpack to brake.' :
      link.upper+' above · '+link.lower+' below.';
    if(b?.outlet && (p.x-b.x(b.width))*b.side>-5)return 'Beyond the cache · A passage down.';
    if(b)return this.opened.has('deep/'+b.d) ? 'Cache collected.' :
      b.kind==='acid' ? 'Acid eats clay. Keep to the glass.' :
      b.kind==='sand' ? 'Hold Up to escape quicksand.' :
      b.kind==='vents' ? 'Cool the lava with the water overhead.' :
      b.kind==='snow' ? 'Shovel through the drifts.' : 'Cache '+(b.side>0?'east':'west')+'.';
    const c=this.crossingAt(this.depth(p.y));
    const f=this.faultAt(p);
    if(f){
      const t=(p.x-center-.5)*f.side,h=this.depth(p.y)-f.d;
      const dry=f.side>0?'west':'east',far=f.side>0?'east':'west';
      if((t<=-f.dry+3 || t>=f.far) && h<26)return 'Follow the ledges down.';
      if(h>=foldGap-3)return 'Lower exit · Follow the gallery to the supplies.';
      if(h>=20 || h>11 && t<0){
        if(Math.abs(t-f.outlet)<3)return 'Drop to the next cavern.';
        if(Math.abs(t)<3.5 && h>=28)return 'Long drop · Brake with the jetpack or hook the beam.';
        return 'Next cavern '+(t<f.outlet?far:dry)+' · Look for the torch.';
      }
      if(h>=6 && h<=10 && t<6 && !(c?.gate && t<=-3 && t>=-c.seam-3.5)){
        if(t<f.shelf.left)return 'Past the seam · Dig down or follow the ledges '+dry+'.';
        return shelfHint(f)+' · Detour '+dry+' or through the cavern '+far+'.';
      }
    }
    if(c){
      const t=c.side*(p.x-center-.5),east=c.side>0?'east':'west',west=c.side>0?'west':'east';
      const below=this.depth(p.y)>=c.d+4;
      if(c.gate && t<=-3 && t>=-c.seam-3.5){
        // Read the saved excavation, even when approaching from below.
        // Once a column is clear, the shortcut needs no more equipment.
        const open=[-1,0,1].some(dx=>{
          const x=center+c.side*(dx-c.seam);
          const bottom=c.d+seamThickness(c,dx-c.seam);
          for(let d=c.d;d<bottom;d++){
            if(!this.cuts.get(Math.floor(d/bandHeight))?.has((d%bandHeight)*mineWidth+x))return false;
          }
          return true;
        });
        if(open)return c.name+' · Shortcut open '+(below?'above':'below')+'.';
        return c.gate.name+(below?' above':' below')+' · '+c.gate.tool+(below?' · Shaft ':' · Open route ')+east+'.';
      }
      if(below){
        const deep=this.branches.find(b=>b.d===c.d);
        if(deep && t>c.turn+5 && !this.opened.has('deep/'+deep.d))return deep.name+' · '+east+' beyond the cache.';
        if(t>c.turn-3 && !this.opened.has('fold/'+c.d))return c.name+' · Cache '+east+'.';
        return c.name+' · '+(Math.abs(t)<2 ? 'Dig down here.' : 'Return '+(t>0?west:east)+' to the main shaft.');
      }
      if(c.kind===1 && t>=c.pool-4 && t<c.pool+5)return 'Dive under the arch to the '+east+'.';
      return c.name+' · '+(t>=c.turn-2 ? 'Drop down to the lower walk.' : 'Follow the lights '+east+'.');
    }
    const depth=this.depth(p.y),index=Math.round((depth-firstPocket)/pocketSpacing);
    if(index<0)return;
    const {d,side,zone,prizeY,vein}=this.pocket(index);
    const reach=side*(p.x-center-.5);
    if(d-9<this.pocketsFrom || Math.abs(d-depth)>(zone>=4 ? 7 : zone===1 ? 5 : 3) || reach< -2 || reach>21)return;
    const x=center+side*21,y=this.surface-d+prizeY;
    if(!this.ore[x+y*mineWidth])return;
    if(reach>=17)return vein.gem+' · '+vein.value+' G · '+(zone===1 || zone===5 ? 'Drill the tungsten.' : 'Mine the wall.');
    const hint=zone===4 ? 'Dive under the arches. Breathe in the middle.' :
      zone===5 ? 'Drill down beside the wheel, then under the press.' :
      zone===6 ? 'Fly between the broken pillars.' :
      zone===1 ? 'Tungsten needs a drill.' : zone===2 ? 'Dive under the ice.' :
      this.thermo ? 'Cool the suit before swimming back.' : 'Bring a Thermo Suit from the lodge.';
    return vein.gem+' '+(side>0?'east':'west')+' · '+hint;
  }
  // The deepest bed is five rows below the landing and the highest vault
  // nine rows above it. A streaming strip can contain only the bed or roof.
  private *pocketsIn(begin:number,end:number){
    const start=Math.max(0,Math.ceil((this.surface-end+1-5-firstPocket)/pocketSpacing));
    for(let i=start;;i++){
      const room=this.pocket(i),floor=this.surface-room.d;
      if(floor+9<begin)return;
      if(room.d-9>=this.pocketsFrom)yield {...room,floor,n:i};
    }
  }
  *frontierRooms(){
    for(const room of this.pocketsIn(0,mineHeight))if(room.zone>=4)yield room;
  }

  // Local coordinates run away from the central shaft. Keep the floor
  // above the next guardian's ceiling, even when both branches face west.
  private carveFrontier(room:ReturnType<Goldshaft['pocket']>,solid:Uint8Array,water:Float32Array,begin:number,end:number){
    const {d,side,zone,vein,prizeY}=room,floor=this.surface-d;
    for(let t=2;t<=22;t++){
      const x=center+side*t;
      const roof=t<5 ? 4 : zone===4 ? 6-Math.floor(Math.abs(t-13)/4) :
        zone===5 ? 6 : Math.min(9,4+Math.floor(t/3));
      for(let j=t<4 ? 0 : -5;j<=roof;j++){
        const y=floor+j;
        if(y<begin || y>=end)continue;
        const i=y*mineWidth+x,depth=d-j-1,band=Math.floor(depth/bandHeight);
        if(this.cuts.get(band)?.has((depth-band*bandHeight)*mineWidth+x))continue;
        const prize=t===21 && j===prizeY;
        let rock:number=M.Air;
        if(j===roof || t===22 || j===-5)rock=M.Bedrock;
        else if(zone===4){
          // Two drowned arches with a dry breathing chamber between.
          const bed=t<5 ? 0 : t===5 ? -1 : t<8 || t>=20 ? -3 : -4;
          if(j<bed || t===21)rock=M.Bedrock;
          else if((t===9 || t===16) && j>=-1)rock=M.Bedrock;
          else if(j<0)water[i]=j===-1 ? .78 : 1;
        }else if(zone===5){
          // A jammed press is fixed to the roof. Bore through the iron
          // apron into the crawlway and come back up on the other side.
          if(j< -3 || t<7 && j<0)rock=M.Bedrock;
          else if(t<=10 && j<0)rock=M.Tungsten;
          else if(t>=11 && t<=15 && j>=0)rock=M.Bedrock;
          else if(t===21 || t>=18 && j< -2)rock=M.Tungsten;
        }else{
          // The fallen nave is a walkable recovery route under the steps.
          const top=t<=5 ? 0 : t<=7 ? -1 : t<=10 ? 2 : t<=14 ? -3 :
            t<=17 ? 4 : t<=18 ? -2 : 5;
          if(j<top || t===21)rock=j< -3 || t===21 ? M.Foundation : M.Bedrock;
        }
        solid[i]=prize ? (zone===4 ? M.Crystal : zone===5 ? M.Tungsten : M.Foundation) : rock;
        this.ore[i]=prize ? vein.value : 0;
      }
    }
  }

  private pockets(solid:Uint8Array,water:Float32Array,lava:Float32Array,begin:number,end:number){
    for(const room of this.pocketsIn(begin,end)){
      const {n,d,side,zone,vein,floor}=room;
      for(let y=Math.max(begin,floor-5);y<=Math.min(end-1,floor+9);y++)
        this.pools.reserved.fill(1,y*mineWidth+center+(side>0?2:-22),y*mineWidth+center+(side>0?23:-1));
      if(zone>=4){
        this.carveFrontier(room,solid,water,begin,end);
        continue;
      }
      const crystal=zone===1,hot=zone===3;
      const farBank=hot ? 17 : 19;
      const drift=this.shuffled ? Math.floor(hash(this.seed+95,n,0)*3)-1 : 0;
      const start=(hot ? 10 : 9)+drift;
      const endArch=(hot ? 13 : 16)+drift;
      const rock=seams[zone].rock;
      for(let t=2;t<=22;t++){
        const x=center+side*t;
        const pool=!crystal && t>=6 && t<farBank;
        const arch=pool && t>=start && t<endArch;
        const rise=crystal ? (t>=17+drift ? 4 : t>=12-drift ? 2 : 0) : (t>=5 ? 1 : 0);
        const roof=crystal ? Math.min(8,3+Math.floor((t-2)/2)) :
          Math.max(4,4+Math.round(1.5*Math.sin((t-3)*.51)+hash(this.seed+73,t,n)));
        const base=t<4 ? 0 : !crystal && t>=5 && t<=farBank ? -3 : -1;
        for(let j=base;j<=roof;j++){
          const y=floor+j;
          if(y<begin || y>=end)continue;
          const i=y*mineWidth+x,depth=d-j-1,band=Math.floor(depth/bandHeight);
          if(this.cuts.get(band)?.has((depth-band*bandHeight)*mineWidth+x))continue;
          const prize=t===21 && j===(crystal ? 5 : 2);
          // Sealed bedrock hull. Ice and obsidian on the approaches are mineable.
          const hull=t===22 || (!crystal && (j===roof || arch && j>=0 ||
            pool && j===-3 || (t===5 || t>=farBank) && j<rise));
          // Give the vein a vertical face to aim at. Fringe the rock spine
          // with mineable ice or obsidian above the liquid surface.
          const fringe=pool && (t===start-1 || t===endArch) && j>=1;
          const rim=j===roof || !pool && j<rise || t===21 || fringe;
          solid[i]=prize ? (crystal ? M.Tungsten : rock) : hull ? M.Bedrock : rim ? rock : M.Air;
          this.ore[i]=prize ? vein.value : 0;
          if(pool && !solid[i] && j<=0)(hot ? lava : water)[i]=j===0 ? .55 : 1;
        }
      }
    }
  }

  private generate(solid:Uint8Array,water:Float32Array,lava:Float32Array,swamp:Float32Array,begin:number,end:number){
    this.loadBranches();
    const seed=this.seed,w=mineWidth;
    const uncut=this.surface-begin>this.eyesFrom ? new Uint8Array((end-begin)*w) : undefined;
    const {protectedCells}=this.pools;
    protectedCells.fill(0,begin*w,end*w);
    this.pools.reserved.fill(0,begin*w,end*w);
    for(let y=begin;y<end;y++){
      const d=this.surface-y-1,band=Math.floor(d/bandHeight),start=y*w;
      const edits=this.cuts.get(band);
      const zone=this.gem(d),seam=seams[zone];
      const layer=noise(seed+7,0,d/35);
      // Keep short flights between landings, but let each seam open out
      // towards a different side and taper into the surrounding rock.
      const shelf=Math.floor(d/7),row=d%7;
      const left=3+Math.floor(hash(seed+8,1,shelf)*10);
      const right=3+Math.floor(hash(seed+8,2,shelf)*10);
      const roof=hash(seed+9,0,shelf)<.5 ? 0 : 1;
      // Some side drifts curl into larger chambers or drop into the next
      // shelf. Leave the starting ore and the central refill ledges intact.
      const bend=this.shuffled && shelf>=1 ? hash(seed+90,0,shelf) : 0;
      const branchSide=hash(seed+91,0,shelf)<.5 ? -1 : 1;
      const branchCenter=7+Math.floor(hash(seed+92,0,shelf)*6);
      // Beyond the first three seams a short tungsten rib interrupts the
      // main cut. A pickaxe can still reach the next room around either end.
      const ribGroup=Math.floor(shelf/6);
      const rib=d>=172 && zone && shelf%6===Math.floor(hash(seed+30,0,ribGroup)*5) && row>=4;
      const west=2+Math.floor(hash(seed+31,0,shelf)*4);
      const east=2+Math.floor(hash(seed+32,0,shelf)*4);
      for(let x=0;x<w;x++){
        const i=start+x,r=x-center;
        let material:number=M.Air,ore=0;
        if(x<2 || x>=w-2)material=M.Bedrock;
        else if(x>=marketEdge && r<=-4 && d>=0 && d<2)material=M.Bedrock;
        else if(d<34){
          const hill=Math.min(1,Math.max(0,(Math.abs(r)-(r<0?center-marketEdge:7))/12));
          const depth=d+Math.round(hill*(noise(seed,x/12,0)*11-4));
          if(depth>=0)material=depth===0 ? M.Grass : M.Dirt;
        }else material=M.Stone;
        if(material===M.Stone || material===M.Dirt){
          const hollow=noise(seed+1,x/18,d/9)*.66+noise(seed+2,x/6,d/5)*.34;
          const ridge=noise(seed+3,x/10,d/7);
          if(d>6 && hollow>.69 && Math.abs(r)>3)material=M.Air;
          else if(d>13 && d<34 && ridge<(d-13)/21)material=M.Stone;
          else if(d>=34 && ridge>.72)material=layer>.55 ? M.Crystal : M.Gravel;
          else if(d>=34 && ridge<.27)material=M.Dirt;
          if(zone && material){
            // Banded mineral seams, broken ice flats and steep obsidian ribs.
            if(zone===1 && hollow>.53)material=M.Crystal;
            if(zone===2 && noise(seed+17,x/14,d/4)>.36)material=M.Ice;
            if(zone===3 && noise(seed+18,x/4,d/14)>.48)material=M.Obsidian;
            if(zone===4)material=ridge>.52 ? M.Crystal : hollow<.37 ? M.Clay : M.Stone;
            if(zone===5)material=ridge>.76 ? M.Tungsten : hollow>.47 ? M.Obsidian : M.Stone;
            if(zone===6)material=ridge>.49 ? M.Foundation : hollow>.53 ? M.Crystal : M.Gravel;
          }
          if(material && noise(seed+5,x/3,d/2)>(zone ? .84 : .78) && d>1)
            ore=zone ? seam.value-1+Math.min(3,Math.floor(d/175)) : 1+Math.min(4,Math.floor(d/100));
        }
        // The central cut has solid shoulders for refuelling, with short
        // shafts between plugs. Side drifts lead into the natural caves.
        const radius=r<0?left:right;
        if(d>=7 && row<4 && row>=roof && Math.abs(r)<=radius &&
           (Math.abs(r)<=3 || (row>roof && row<3) || Math.abs(r)<radius*noise(seed+10,x/5,shelf))){
          material=M.Air;ore=0;
        }else if(d>=0 && r>=-1 && r<=0){
          material=zone && row===5 ? seam.rock : d<34?M.Dirt:M.Stone;
          ore=d===2 || d===4 || d===5 || (row===5 && d<30) ? 2 : 0;
        }else if(d>=7 && row===4 && Math.abs(r)<=3){
          material=zone ? seam.rock : d<34?M.Dirt:M.Stone;
          if(r===(left>right?-3:3))ore=2+Math.min(4,Math.floor(d/100));
        }
        if(bend>.32 && r*branchSide>=4 && Math.abs(r)<22){
          const u=Math.abs(r)-branchCenter;
          const roofLine=1+Math.floor(noise(seed+93,x/4,shelf)*3);
          const drop=bend>.68 && Math.abs(u)<=1;
          if(drop || row>=1 && row<=roofLine && (u<=0 || u<7-row) ||
             u*u+2*(row-3)**2<12) {material=M.Air;ore=0;}
        }
        if(rib && r>=-west && r<=east && (row===4 || row===5 && Math.abs(r)<2)){
          material=M.Tungsten;
          ore=row===4 && r===0 ? seam.value+4 : 0;
        }
        // Natural powder pockets outside the main bore. Later carving still
        // takes precedence for rooms, arena floors and reinforced seams.
        if(d>22 && Math.abs(r)>6 && material===M.Stone && !ore &&
           hash(seed+411,Math.floor(x/2),d)<.018)material=M.Blaststone;
        // Sample before applying cuts. Player tunnels can drain a pocket,
        // but must never become new sources when the window reloads.
        this.pools.sample(i,d>=34 && Math.abs(r)>32 && material===M.Air);
        if(uncut)uncut[i-begin*w]=material;
        if(material!==M.Bedrock && edits?.has((d-band*bandHeight)*w+x)){material=M.Air;ore=0;}
        solid[i]=material;this.ore[i]=ore;
      }
    }
    this.galleries(solid,begin,end);
    this.pockets(solid,water,lava,begin,end);
    this.carveLairs(solid,water,lava,begin,end);
    for(const c of this.crossings(begin,end)){
      carveCrossing(c,(t,h,material,gold=0,liquid=0)=>{
        const y=this.surface-c.d+h;
        if(y<begin || y>=end)return;
        const x=center+c.side*t,i=y*w+x,depth=c.d-h-1,band=Math.floor(depth/bandHeight);
        this.pools.reserve(i);
        const mined=this.cuts.get(band)?.has((depth-band*bandHeight)*w+x);
        solid[i]=mined ? M.Air : material;
        this.ore[i]=mined ? 0 : gold;
        water[i]=Math.max(0,liquid);
        lava[i]=Math.max(0,-liquid);
      });
    }
    for(const b of this.branches){
      if(b.bottom>=end || b.top<=begin)continue;
      for(let y=Math.max(begin,b.bottom);y<Math.min(end,b.top);y++)
        protectedCells.fill(1,y*w+b.left,y*w+b.right+1);
      carveBranch(b,(x,y,m,gold,wet,hot,acid)=>{
        if(y<begin || y>=end)return;
        const depth=this.surface-y-1,i=x+y*w;
        protectedCells[i]=1;
        const mined=this.cuts.get(Math.floor(depth/bandHeight))?.has(depth%bandHeight*w+x);
        solid[i]=mined ? M.Air : m;
        this.ore[i]=mined ? 0 : gold;
        water[i]=wet;lava[i]=hot;swamp[i]=acid;
      });
      for(const [cell,m,wet,hot,acid] of this.basins.get(b.d) ?? []){
        const i=b.floor*w+cell;
        if(i<begin*w || i>=end*w)continue;
        solid[i]=m;water[i]=wet;lava[i]=hot;swamp[i]=acid;
      }
    }
    for(const f of this.faults){
      const y0=this.surface-f.d-1;
      if(y0+4<begin || y0-foldGap-lowerWalk>=end)continue;
      carveFault(f,(t,row,m,gold=0)=>{
        const y=y0-row;
        if(y<begin || y>=end)return;
        const x=f.x(t),i=y*w+x,d=f.d+row;
        this.pools.reserve(i);
        const band=Math.floor(d/bandHeight),cell=d%bandHeight*w+x;
        const mined=this.cuts.get(band)?.has(cell);
        solid[i]=mined ? M.Air : m;
        this.ore[i]=mined ? 0 : gold;
        water[i]=lava[i]=swamp[i]=0;
        // Refresh previously surveyed bedrock without revealing unseen tiles.
        if(row>=8 && row<=17 && m>M.Bedrock){
          const chart=this.chart.get(band);
          if(chart?.[cell]===M.Bedrock){
            chart[cell]=solid[i] || mapAir;
            this.chartDirty.add(band);
          }
        }
      });
    }
    // Authored reservoirs have their own solver. The plunge pools below
    // use normal mine runoff so cutting the bed can drain them.
    for(let i=begin*w;i<end*w;i++)if(water[i] || lava[i])protectedCells[i]=1;
    for(const c of this.chimneys){
      carveChimney(c,(t,d,m,gold=0,wet=0)=>{
        const y=this.surface-1-d;
        if(y<begin || y>=end)return;
        const x=center+c.side*t,i=y*w+x;
        const mined=this.cuts.get(Math.floor(d/bandHeight))?.has(d%bandHeight*w+x);
        this.pools.reserve(i);
        solid[i]=mined ? M.Air : m;
        this.ore[i]=mined ? 0 : gold;
        water[i]=wet;lava[i]=swamp[i]=0;
      });
    }
    const paint=(x:number,y:number,m:number,gold=0,wet=0,hot=0)=>{
      if(y<begin || y>=end)return;
      const i=y*w+x,d=this.surface-y-1;
      const mined=this.cuts.get(Math.floor(d/bandHeight))?.has(d%bandHeight*w+x);
      this.pools.reserve(i);
      solid[i]=mined ? M.Air : m;
      this.ore[i]=mined ? 0 : gold;
      water[i]=wet;lava[i]=hot;swamp[i]=0;
    };
    for(const e of this.ecosystems)if(e.flow.bottom<end && e.flow.top>begin)carveEcosystem(e,paint);
    for(const r of this.ruins)if(r.flow.bottom<end && r.flow.top>begin)carveRuin(r,paint);
    // Clip to the incoming strip, including when a station straddles a
    // stream boundary. The pad must not obstruct either walk.
    for(const d of this.stopsBetween(this.surface-end,this.surface-begin+3)){
      const floor=this.surface-d,pad=Math.floor(this.landingX(d));
      for(let y=Math.max(begin,floor-1);y<Math.min(end,floor+4);y++){
        for(let x=pad-1;x<=pad+(y>=floor && pad===115 ? 3 : 1);x++){
          const i=y*w+x;
          solid[i]=y<floor ? M.Bedrock : M.Air;
          this.ore[i]=0;
        }
      }
    }
    this.pools.generate({solid,water,lava,swamp},this.surface,begin,end,
      (x,d,n)=>hash(seed+231+n,x,d),d=>this.region(d));
    const sockets=this.corruption.generate(this,uncut,solid,w,begin,end,(x,d)=>hash(seed+340,x,d));
    this.echoes.generate(this,uncut,solid,w,begin,end,sockets,this.armour,(x,d)=>hash(seed+370,x,d));
  }
  level(save?:MineSave):AuthoredLevel{
    const solid=new Uint8Array(size),water=new Float32Array(size),lava=new Float32Array(size);
    this.armour=new Map();
    const swamp=new Float32Array(size);
    this.generate(solid,water,lava,swamp,0,mineHeight);
    const startingGear:Upgrade[]=['shovel','jet'];
    if(this.spinLevel)startingGear.push('spin');
    if(save?.pickaxe)startingGear.push('pickaxe');
    if(save?.drill)startingGear.push('drill');
    if(save?.grapple)startingGear.push('grapple');
    let spawn=save?.position ?? this.home();
    // Older runs may have stopped inside a newly reinforced platform.
    if(save && spawn.x>=marketEdge-12 && spawn.x<anvilX &&
       spawn.y>this.surface-8 && spawn.y<this.surface+.8 &&
       solid[Math.floor(spawn.y-.75)*mineWidth+Math.floor(spawn.x)])spawn=this.home();
    if(save && !save.stations && Math.abs(spawn.x-liftX)<1.9){
      const d=this.nearestStop(spawn.y),floor=this.surface-d;
      if(d && spawn.y>floor-1.85 && spawn.y<floor+.8)spawn={x:liftX,y:floor+.81};
    }
    return {goldshaft:this,oilSpills:save?.oilSpills,powder:save?.powder,torches:save?.torches,patrols:this.patrols({solid,water}),spawn,startingGear,pickups:[],crates:[],
      layout:{width:mineWidth,height:mineHeight,solid,water,lava,swamp,reinforced:this.armour,miningGear:this}};
  }
  excavate(x:number,y:number){
    const d=this.surface-y-1,band=Math.floor(d/bandHeight),i=x+y*mineWidth;
    this.tremors.excavated(d);
    let seen=this.cuts.get(band);
    if(!seen)this.cuts.set(band,seen=new Set());
    seen.add((d-band*bandHeight)*mineWidth+x);
    this.dirty.add(band);
    this.carts.excavate(x,y);
    const site=this.echoes.sites.get(i);
    if(this.corruption.remove(i) || this.echoes.remove(i)){
      this.ore[i]=rareVeins[site?.kind==='shell'?3:site?2:0].value;
      const chart=this.chart.get(band);
      if(chart)chart[(d-band*bandHeight)*mineWidth+x]=mapAir;
      this.chartDirty.add(band);
    }
    if(this.ore[i]){
      const gem=this.oreGem(this.ore[i],d);
      const gold=this.ore[i]+(gem>=seams.length ? 0 : Math.min(8,Math.max(0,Math.floor((d-214)/84))));
      const vx=(hash(this.seed+172,x,d)<.5 ? -1 : 1)*1.7;
      this.looseOre.push({x:x+.5,y:y+.5,vx,vy:4.7,age:0,depth:d,gem,gold});
      this.ore[i]=0;
    }
  }
  oreGem(value:number,depth:number){
    return value<rareVeins[0].value ? this.gem(depth) : seams.length+rareVeins.findIndex(v=>v.value===value);
  }
  stepOre(cave:Cave,p:Position,dt:number){
    if(!this.looseOre.length)return;
    const solid=(x:number,y:number)=>cave.solid[Math.floor(x)+Math.floor(y)*mineWidth];
    // Integrate in the same fixed steps as the miner. Cap the fall speed so
    // even a long shaft cannot carry a gem through a one-tile floor.
    const r=.22;
    for(let i=this.looseOre.length-1;i>=0;i--){
      const drop=this.looseOre[i];
      if(Math.abs(drop.y-p.y)>36 || Math.abs(drop.x-p.x)>48)continue;
      drop.age+=dt;
      if(!this.corruption.pull(cave,drop,dt))drop.vy=Math.max(-12,drop.vy-21*dt);
      const x=drop.x+drop.vx*dt,y=drop.y+drop.vy*dt;
      const edge=x+Math.sign(drop.vx)*r;
      if(solid(edge,drop.y-r+.01) || solid(edge,drop.y+r-.01))drop.vx*=-.4;
      else drop.x=x;
      const foot=y+Math.sign(drop.vy)*r;
      if(solid(drop.x-r+.01,foot) || solid(drop.x+r-.01,foot)){
        if(drop.vy<0){
          drop.y=Math.floor(foot)+1+r;
          drop.vy=drop.vy< -2 ? -drop.vy*.28 : 0;
          drop.vx*=.55;
        }else{
          drop.y=Math.floor(foot)-r;
          drop.vy*=-.35;
        }
      }else drop.y=y;
      // Let the fragment clear the debris, then collect within reach.
      const dx=p.x-drop.x,dy=p.y-drop.y;
      if(drop.age<.15 || dx*dx+dy*dy>this.oreReach**2)continue;
      let blocked=false;
      const steps=Math.max(5,Math.ceil(Math.hypot(dx,dy)*4));
      for(let n=1;n<steps;n++){
        if(solid(drop.x+dx*n/steps,drop.y+dy*n/steps)){blocked=true;break;}
      }
      if(blocked)continue;
      this.looseOre.splice(i,1);
      const mineral=seams[drop.gem] ?? rareVeins[drop.gem-seams.length];
      const value=drop.gold+(this.slots.artifact==='coin'?1:0);
      this.gold+=value;
      if(drop.depth>=15)this.sample=Math.max(this.sample,drop.depth);
      if(drop.gem && this.feedback.first('ore/'+mineral.gem)){
        this.feedback.post('reward',mineral.gem+' · +'+value+' gold');
      }
      this.onTreasure?.(drop,drop.gem);
      this.trade.sample(this);
      this.lodge.credit('ore',drop.depth);
    }
  }
  // Keep the physics origin close to the player. Only the incoming strip
  // is generated. The visible overlap stays at exactly the same depth.
  shift(cave:Cave,offset:number){
    const dy=offset-this.offset;
    if(!dy)return;
    this.captureBasins(cave);
    this.offset=offset;
    for(const drop of this.looseOre)drop.y+=dy;
    const rows=Math.min(mineHeight,Math.abs(dy));
    const from=dy>0 ? 0 : rows,to=dy>0 ? rows : 0;
    cave.slideTerrain(dy);
    this.pools.shift(dy);
    // Cave holds this map by reference. Move protected ice and masonry
    // with the active physics window, then paint only the incoming strip.
    const retained=[...this.armour];
    this.armour.clear();
    for(const [index,material] of retained){
      const next=index+dy*mineWidth;
      if(next>=0 && next<size)this.armour.set(next,material);
    }
    this.ore.copyWithin(to*mineWidth,from*mineWidth,(mineHeight-to)*mineWidth);
    const first=dy>0 ? 0 : mineHeight-rows;
    this.generate(cave.solid,cave.water,cave.lava,cave.swamp,first,first+rows);
  }
  private moveWindow(game:Game,offset:number){
    const dy=offset-this.offset;
    if(!dy)return;
    this.shift(game.cave,offset);
    game.grapple.shift(dy);
    game.oil.reindex(dy);
    game.powder?.reindex(dy);
    game.monsters=this.residents(game.cave,game.monsters,dy);
    for(const drop of game.rewards.drops)drop.y+=dy;
  }
  follow(game:Game,p:Position){
    const depth=this.depth(p.y);
    if(depth===0 && game.grounded){
      this.feedback.returnHome(this.best);
      if(this.newStock.size){
        const stall=this.stall(game,p);
        if(stall)this.newStock.delete(stall.x);
      }
    }
    if(depth>this.best){
      this.feedback.depth(this.best,depth);
      if(game.owned.has('pickaxe')){
        const stock=[];
        for(const stall of counter){
          const item=this.next(game,stall);
          if(!item || item.depth<=this.best || item.depth>depth)continue;
          this.newStock.add(stall.x);
          stock.push(item.name);
        }
        if(stock.length)this.feedback.post('market',stock.length===1 ? stock[0]+' unlocked' : stock.length+' new items at the market');
      }
      this.best=depth;
    }
    if(this.surveyTick++%8===0){
      this.survey(game.cave,p);
      if(depth>10){
        const area=this.ruinAt(p) ?? this.ecosystemAt(p) ?? this.branchAt(p) ?? this.chimneyAt(p);
        if(area)this.feedback.area(area.name);
      }
    }
    const dy=p.y<64 ? bandHeight : p.y>160 && this.offset ? -bandHeight : 0;
    if(dy)this.moveWindow(game,this.offset+dy);
    return dy;
  }
  // Use the excavation bands' absolute depth coordinates, even before buying
  // the map. A lift ride can unload the entire window around the miner.
  survey(cave:Cave,p:Position){
    const pit=this.branches.find(b=>b.pit && Math.abs(p.y-b.floor)<17)?.pit;
    surveyTiles(cave,p,false,(x,y,cell)=>{
      const site=this.echoes.sites.get(x+y*mineWidth);
      if(site)cell=site.kind==='shell'?mapShell:mapMaw;
      else if(this.corruption.eyes.has(x+y*mineWidth))cell=mapEye;
      else if(cell===mapMud || cell===mapMarsh){
        const k=x+y*mineWidth;
        cell=cave.swamp[k]>.3*cave.water[k]?mapAcid:mapWater;
      }else if(cell===mapAir){
        if(pit && x>=pit.left && x<pit.right && y<pit.y && y>=pit.y-4)cell=mapQuicksand;
        else if(cave.solid[x+(y-1)*mineWidth]){
          const cap=this.growths.find(g=>g.x===x+.5 && g.y===y);
          if(cap)cell=cap.toxic ? mapSpore : mapGlowcap;
        }
      }
      const d=this.surface-1-y,band=Math.floor(d/bandHeight);
      let tiles=this.chart.get(band);
      if(!tiles)this.chart.set(band,tiles=new Uint8Array(mineWidth*bandHeight));
      const i=(d-band*bandHeight)*mineWidth+x;
      if(tiles[i]!==cell){
        tiles[i]=cell;
        this.chartDirty.add(band);
      }
    });
    if(this.discoverRails()){
      this.deposited=true;
      this.feedback.post('market','Rails unlocked · Supplies at the surface');
    }
  }
  // Use the line-of-sight survey, including explored cells from older saves.
  // A generated track behind a wall must not unlock the railway.
  private discoverRails(){
    if(this.carts.discovered)return;
    for(const c of this.carts.tracks)for(let x=c.left;x<=c.right;x++){
      if(airborne(c,x) || c.broken.has(Math.floor(x)))continue;
      const d=this.surface-1-Math.floor(railY(c,x)),band=Math.floor(d/bandHeight);
      if(this.chart.get(band)?.[(d-band*bandHeight)*mineWidth+Math.floor(x)]===mapAir){
        this.carts.discovered=true;
        return true;
      }
    }
  }
  mapped(x:number,d:number){
    const band=Math.floor(d/bandHeight),i=(d-band*bandHeight)*mineWidth+x;
    // Older runs have excavations but no survey history.
    return this.chart.get(band)?.[i] || (this.cuts.get(band)?.has(i) ? mapAir : 0);
  }
  stallOpen(game:Game,stall:Stall){
    if(stall.kind==='pickaxe')return true;
    if(!game.owned.has('pickaxe'))return false;
    if(stall.kind==='cart' || stall.kind==='rails')return this.carts.discovered;
    return this.best>=stall.stock[0].depth;
  }
  stall(game:Game,p=game.player.translation()){
    if(Math.abs(p.y-this.surface-.8)<.45)return counter.find(s=>Math.abs(p.x-s.x)<1.25 && this.stallOpen(game,s));
  }
  private nearestStop(y:number){
    const d=this.depth(y);
    if(d<firstStop/2)return 0;
    const i=this.stopIndex(d),upper=this.stopDepth(i),lower=this.stopDepth(i+1);
    return d-upper<=lower-d ? upper : lower;
  }
  stationAtRail(column:number,floor:number){
    const d=this.nearestStop(floor+.8);
    return Math.abs(floor-this.surface+d)<3 && Math.abs(column+.5-this.landingX(d))<2;
  }
  station(game:Game){
    if(!game.grounded || game.dead || game.stunned)return;
    const p=game.player.translation(),d=this.nearestStop(p.y);
    if(!d && this.stations.size===1)return;
    if(Math.abs(p.x-this.landingX(d))<1.2 && Math.abs(p.y-game.footOffset-this.surface+d)<.2)return d;
  }
  install(game:Game){
    const d=this.station(game);
    if(!d || this.stations.has(d) || this.gold<this.stopPrice(d))return false;
    this.gold-=this.stopPrice(d);
    this.connect(d);
    this.notice=d+' m lift installed · −'+this.stopPrice(d)+' G';
    return true;
  }
  ride(game:Game,to:number){
    const from=this.station(game);
    if(from===undefined || from===to || !this.stations.has(from) || !this.stations.has(to))return false;
    // Load only the destination window even on a trip of thousands of metres.
    game.grapple.release();
    const offset=Math.max(0,Math.floor((to-16)/bandHeight)*bandHeight);
    this.encounterTime=0;
    game.monsters=game.monsters.filter(m=>!m.spawnPoint.wanderer);
    this.moveWindow(game,offset);
    const target={x:this.landingX(to),y:this.surface-to+game.footOffset+.01};
    game.player.setTranslation(target,true);
    if(game.powder?.carried)Object.assign(game.powder.carried,target);
    game.player.setLinvel({x:0,y:0},true);
    game.cave.focus(target);
    this.visitLodge(game,target);
    return true;
  }
  next(game:Game,stall:Stall){
    switch(stall.kind){
      case 'grapple':return game.owned.has('grapple') ? undefined : stall.stock[0];
      case 'radSuit':return this.exposure.suit ? undefined : stall.stock[0];
      case 'filter':return this.exposure.filter ? undefined : stall.stock[0];
      case 'cart':
      case 'rails':
      case 'torch':return stall.stock[0];
      case 'spin':return stall.stock[this.spinLevel];
      case 'shovel':return stall.stock[this.shovelLevel];
      case 'map':return this.hasScanner ? undefined : stall.stock[Number(this.hasMap)];
      case 'heart':return stall.stock[this.extraHearts];
      case 'protection':return stall.stock[this.protection];
      case 'jet':return stall.stock[this.tanks];
      case 'pickaxe':return stall.stock[game.owned.has('pickaxe') ? 1+this.pickLevel : 0];
      case 'drill':return stall.stock[game.owned.has('drill') ? 1+this.drillLevel : 0];
    }
  }
  restriction(game:Game,stall:Stall){
    const item=this.next(game,stall);
    if(!item)return stall.kind==='map' ? 'Ore scanner already owned' : 'Fully upgraded';
    if(stall.kind!=='pickaxe' && !game.owned.has('pickaxe'))return 'Buy the pickaxe first';
    if(this.best<item.depth)return 'Reach '+item.depth+' m to unlock';
    if('cores' in item && this.cores<item.cores)return 'Defeat guardians for cores';
    if(this.gold<item.price)return 'Need '+(item.price-this.gold)+' more gold';
    return '';
  }
  emergencyRefill(y:number){
    if(!this.emergency || this.depth(y)<12)return 0;
    this.emergency--;
    this.notice='Emergency tank engaged';
    return this.fuelLimit;
  }
  // Recover on any ledge even with an empty reserve.
  refill(fuel:number,dt:number){
    const missing=Math.max(0,this.fuelLimit-fuel);
    const rate=this.tanks>=4 ? 4.5 : 3;
    const fast=Math.min(this.reserve,missing,dt*rate);
    this.reserve-=fast;
    return Math.min(this.fuelLimit,fuel+fast+Math.max(0,dt-fast/rate)*.65);
  }
  atLodge(game:Game,p:Position=game.player.translation()){
    return !game.dead && !game.stunned && game.grounded && p.x>=marketEdge && p.x<117 && Math.abs(p.y-this.surface-.8)<=.45;
  }
  surfaceSite(game:Game,p:Position=game.player.translation()){
    if(!this.atLodge(game,p))return;
    if(Math.abs(p.x-anvilX)<1.25)return 'smith';
    if(Math.abs(p.x-boardX)<1.35)return 'board';
    if(Math.abs(p.x-cottageDoorX)<1.35)return 'cottage';
  }
  visitLodge(game:Game,p:Position){
    if(!this.atLodge(game,p))return;
    this.feedback.returnHome(this.best);
    this.exposure.clear();
    game.fuel=this.fuelLimit;
    game.hearts=game.maxHearts;
    this.shield=this.shieldLimit;
    this.emergency=this.emergencyLimit;
    this.reserve=this.reserveLimit;
    if(!this.sample)return;
    const bonus=this.bonus;
    this.lodge.deepOre=0;
    this.gold+=bonus;
    this.notice=this.sample+' m sample · +'+bonus+' gold';
    this.sample=0;
    this.deposited=true;
  }
  dropGold(game:Game){
    this.dropped=undefined;
    const gold=Math.floor(this.gold/10);
    if(!gold)return;
    const site=bagSite(game,game.player.translation());
    if(!site)return;
    this.gold-=gold;
    const i=this.bags.findIndex(b=>b.depth===site.depth && b.x===site.x);
    const previous=i<0 ? 0 : this.bags.splice(i,1)[0].gold;
    this.dropped={...site,gold};
    this.bags.push({...site,gold:gold+previous});
    this.deposited=true;
  }
  recoverGold(game:Game,p:Position){
    for(let i=this.bags.length-1;i>=0;i--){
      const bag=this.bags[i],y=this.surface-bag.depth;
      if(Math.abs(y-p.y)>24 || Math.abs(bag.x-p.x)>32)continue;
      // The player can dig away the ledge or flood it on the return trip.
      if(!safeFooting(game.cave,bag.x,y)){
        const site=bagSite(game,{x:bag.x,y:y+.8});
        if(site){
          Object.assign(bag,site);
          this.deposited=true;
          continue;
        }
        // Never leave gold trapped in a sealed or completely flooded room.
        this.bags.splice(i,1);
        this.award('Bag returned',bag.gold);
        continue;
      }
      if(Math.abs(bag.x-p.x)>.95 || p.y<y || p.y>y+1.85)continue;
      this.bags.splice(i,1);
      this.award('Bag recovered',bag.gold);
      this.onTreasure?.({x:bag.x,y:y+.4},0,'bag');
    }
  }
  rescue(){
    this.feedback.reset(this.best);
    this.tremors.quiet();
    this.corruption.clear();
    this.echoes.clear();
    this.exposure.clear();
    this.encounterTime=0;
    this.lostBonus=this.bonus;
    this.lodge.deepOre=0;
    this.shield=this.shieldLimit;
    this.emergency=this.emergencyLimit;
    this.sample=0;
    this.reserve=this.reserveLimit;
    this.notice='';
  }
  buy(game:Game){
    const stall=this.stall(game);
    if(!stall || !game.grounded)return false;
    const item=this.next(game,stall);
    if(!item || this.restriction(game,stall))return false;
    this.gold-=item.price;
    if(stall.kind==='cart'){
      this.carts.cartStock++;
    }else if(stall.kind==='rails'){
      this.carts.railStock+=10;
    }else if(stall.kind==='radSuit'){
      this.exposure.suit=true;
    }else if(stall.kind==='filter'){
      this.exposure.filter=true;
    }else if(stall.kind==='torch'){
      this.torchStock+=4;
    }else if(stall.kind==='spin'){
      this.spinLevel++;game.owned.add('spin');
    }else if(stall.kind==='shovel'){
      this.shovelLevel++;this.wear.shovel=0;
    }else if(stall.kind==='map'){
      if(this.hasMap)this.hasScanner=true;
      else this.hasMap=true;
    }else if(stall.kind==='heart'){
      this.extraHearts++;
      game.hearts=game.maxHearts;
    }else if(stall.kind==='protection'){
      this.protection++;
      this.shield=this.shieldLimit;
      game.oxygen=game.maxOxygen;
    }else if(stall.kind==='jet'){
      this.tanks++;this.emergency=this.emergencyLimit;game.fuel=this.fuelLimit;this.reserve=this.reserveLimit;
    }else if(!game.owned.has(stall.kind))game.owned.add(stall.kind);
    else if(stall.kind==='pickaxe')this.pickLevel++;
    else this.drillLevel++;
    if(stall.kind==='pickaxe' || stall.kind==='drill')this.wear[stall.kind]=0;
    this.notice=stall.kind==='cart' || stall.kind==='rails' ? 'Packed · '+this.carts.supplies :
      stall.kind==='pickaxe' && item===stall.stock[0] ? 'Pickaxe ready · Map and torches to the left' : item.name+' purchased';
    return true;
  }
  save(game:Game):MineSave{
    this.captureBasins(game.cave);
    const {x,y}=game.player.translation();
    return {seed:this.seed,legacyUntil:this.legacyUntil,cleared:[...this.cleared],gold:this.gold,best:this.best,tanks:this.tanks,
      feedback:this.feedback.save(),newStock:[...this.newStock],legacyStops:this.legacyStops,unclaimed:[...this.unclaimed],
      pendingHearts:[...this.pendingHearts],
      exposure:this.exposure.save(),loadout:{...this.slots},trade:this.trade.save(),
      tremors:this.tremors.save(),eyesFrom:this.eyesFrom,echoesFrom:this.echoesFrom,
      lodge:this.lodge.save(this,game.dead),
      torchStock:this.torchStock,repairKit:this.repairKit,shovelLevel:this.shovelLevel,spinLevel:this.spinLevel,
      carts:this.carts.save(),railsFrom:this.railsFrom,ruinsFrom:this.ruinsFrom,ecosystemsFrom:this.ecosystemsFrom,chimneysFrom:this.chimneysFrom,faultsFrom:this.faultsFrom,branchesFrom:this.branchesFrom,reservoirsFrom:this.reservoirsFrom,
      cavernsFrom:this.cavernsFrom,basins:[...this.basins],pools:this.pools.save(),
      foldsFrom:this.foldsFrom,hasScanner:this.hasScanner,hasMap:this.hasMap,pins:this.pins.map(pin=>({...pin})),wear:{...this.wear},
      oilSpills:game.oil.save(game.dead ? -this.offset : 0),powder:game.powder?.save(),torches:game.torches.placed.slice(),pocketsFrom:this.pocketsFrom,protection:this.protection,
      shuffled:this.shuffled,arenasFrom:this.arenasFrom,deepCycle:this.deepCycle,largeLairsFrom:this.largeLairsFrom,frontierFrom:this.frontierFrom,encountersFrom:this.encountersFrom,opened:[...this.opened],
      bags:this.bags.map(bag=>({...bag})),
      looseOre:this.looseOre.map(drop=>({...drop})),
      extraHearts:this.extraHearts,drillLevel:this.drillLevel,shield:game.dead?this.shieldLimit:this.shield,emergency:game.dead?this.emergencyLimit:this.emergency,
      stations:[...this.stations],pickLevel:this.pickLevel,cooled:this.cooled,reserve:game.dead?this.reserveLimit:this.reserve,
      sample:game.dead?0:this.sample,
      oxygen:game.dead?game.maxOxygen:game.oxygen,suitHeat:game.dead?0:game.suitHeat,
      pickaxe:game.owned.has('pickaxe'),drill:game.owned.has('drill'),grapple:game.owned.has('grapple'),
      offset:game.dead?0:this.offset,position:game.dead?this.home():{x,y},
      fuel:game.dead?this.fuelLimit:game.fuel,hearts:game.dead?game.maxHearts:game.hearts};
  }
  home(){return {x:115,y:surface+.85};}
}
