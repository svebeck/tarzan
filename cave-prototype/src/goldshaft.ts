import type {AuthoredLevel,Game} from './game.ts';
import {Material as M} from './generator.ts';
import type {Cave} from './cave.ts';
import {bossPatrol,type Patrol,type PatrolKind} from './enemy-catalog.ts';
import {spawnEnemies} from './enemy-roster.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import type {Upgrade} from './upgrades.ts';

export const mineWidth=240, bandHeight=64, mineHeight=4*bandHeight;
// Leave enough sky for a full 7.5 s flight at 8 tiles per second,
// even when launching from the highest hill.
const surface=mineHeight-80, center=mineWidth/2, size=mineWidth*mineHeight;
// Put each landing on a ledge one plug above the next mineral seam.
export const liftX=115.5,firstStop=32,stopSpacing=42;
export function stopPrice(depth:number){
  return Math.min(30,6+4*((depth-firstStop)/stopSpacing));
}
export const counter=[
  {x:103,kind:'protection',stock:[
    {name:'Scuba tank',price:16,depth:46,benefit:'Double your air for flooded passages.'},
    {name:'Thermo Suit',price:32,depth:88,benefit:'Swim in lava for 9 s. Cool on land.'}
  ]},
  {x:106,kind:'drill',stock:[
    {name:'Drill',price:40,depth:76,benefit:'Bore through tungsten and hard rock.'},
    {name:'Cooled drill',price:65,depth:172,benefit:'Generate 35% less heat while drilling.'}
  ]},
  {x:109,kind:'jet',stock:[
    {name:'Twin tank',price:14,depth:15,benefit:'Fly for 4.5 s. Carry 9 s of reserve fuel.'},
    {name:'Long-range tank',price:28,depth:76,benefit:'Fly for 6 s. Carry 18 s of reserve fuel.'},
    {name:'Deep tank',price:42,depth:118,benefit:'Fly for 7.5 s. Carry 30 s of reserve fuel.'}
  ]},
  {x:112,kind:'pickaxe',stock:[
    {name:'Pickaxe',price:6,depth:0,benefit:'Dig through stone.'},
    {name:'Steel pick',price:20,depth:34,benefit:'Swing the pickaxe 30% faster.'},
    {name:'Stonebreaker',price:52,depth:118,benefit:'Break ordinary stone in one swing.'}
  ]}
] as const;
type Stall=typeof counter[number];
const reserves=[4.5,9,18,30];
const guardians=[
  {kind:'pharaoh',name:'The Gilded Warden',title:'Keeper of the Royal Mint',hint:'Jump the sweep. Strike while he recovers.'},
  {kind:'bear',name:'Ironhide',title:'The Vault Breaker',hint:'Fly over the charge. Strike from behind.'},
  {kind:'serpent',name:'The Burrower',title:'Terror of the Deep Veins',hint:'Dodge the lunge. Strike the exposed head.'}
] as const;
// The value doubles as an ore sprite key. Common veins never pay over 9.
export const rareVeins=[
  {gem:'Star quartz',value:16},
  {gem:'Glacier pearl',value:20},
  {gem:'Sunstone',value:24}
] as const;
const firstPocket=46,pocketSpacing=42;
const firstLair=60,lairSpacing=84;
type Cache=Position & {id:string;gold:number};
const seams=[
  {name:'Root beds',gem:'Gold',value:2,rock:M.Clay,guard:'spider',alternate:'caveHopper'},
  {name:'Amethyst halls',gem:'Amethyst',value:3,rock:M.Crystal,guard:'crystalSlime',alternate:'caveHopper'},
  {name:'Frost veins',gem:'Frost opal',value:4,rock:M.Ice,guard:'spider',alternate:'troll'},
  {name:'Ember vaults',gem:'Fire ruby',value:5,rock:M.Obsidian,guard:'imp',alternate:'vaultFiend'}
] as const;
type Position={x:number;y:number};
export type MineSave={
  seed:number;gold:number;best:number;tanks:number;pickaxe:boolean;drill:boolean;
  legacyUntil?:number;cleared?:string[];
  pickLevel?:number;cooled?:boolean;reserve?:number;sample?:number;stations?:number[];
  torches?:import('./wall-torches.ts').Torch[];
  pocketsFrom?:number;protection?:number;encountersFrom?:number;opened?:string[];
  offset:number;position:Position;fuel:number;hearts:number;oxygen?:number;suitHeat?:number;
};
export type Excavations=Map<number,Set<number>>;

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
  readonly seed:number;
  readonly ore=new Uint8Array(size);
  private readonly legacyUntil:number;
  private readonly cleared=new Set<string>();
  private readonly pocketsFrom:number;
  protection=0;
  get scuba(){return this.protection>=1;}
  get thermo(){return this.protection>=2;}
  private readonly encountersFrom:number;
  private readonly opened=new Set<string>();
  caches:Cache[]=[];
  readonly dirty=new Set<number>();
  readonly cuts:Excavations;
  readonly stations=new Set<number>([0]);
  offset=0;
  gold=0;
  best=0;
  tanks=0;
  pickLevel=0;
  cooled=false;
  reserve=reserves[0];
  sample=0;
  lostBonus=0;
  deposited=false;
  get reserveLimit(){return reserves[this.tanks];}
  get bonus(){
    const d=this.sample;
    if(d<15)return 0;
    if(d<34)return 8;
    if(d<76)return 14;
    if(d<118)return 22;
    return 32+8*Math.floor((d-118)/64);
  }
  notice='';
  get surface(){return surface+this.offset;}
  get fuelLimit(){return 3+this.tanks*1.5;}
  depth(y:number){return Math.max(0,Math.round(this.surface+.8-y));}
  constructor(seed:number,save?:MineSave,cuts:Excavations=new Map()){
    this.seed=seed;
    this.cuts=cuts;
    // Keep previously explored terrain intact when continuing a prototype save.
    this.legacyUntil=save ? save.legacyUntil ?? save.best+12 : 0;
    // Never build a new boss floor across an existing player's tunnels.
    // Allow for digging below the miner's feet in pre-pocket saves.
    this.pocketsFrom=save ? save.pocketsFrom ?? save.best+4 : 0;
    this.protection=save?.protection ?? 0;
    this.encountersFrom=save ? save.encountersFrom ?? save.best+12 : 0;
    for(const id of save?.cleared ?? [])this.cleared.add(id);
    for(const id of save?.opened ?? [])this.opened.add(id);
    if(save){
      this.gold=save.gold;this.best=save.best;this.tanks=save.tanks;
      this.offset=save.offset;
      this.pickLevel=save.pickLevel ?? 0;
      this.cooled=save.cooled ?? false;
      this.reserve=save.reserve ?? this.reserveLimit;
      this.sample=save.sample ?? 0;
      for(const d of save.stations ?? [])if(d>=firstStop && (d-firstStop)%stopSpacing===0)this.stations.add(d);
    }
  }

  region(d:number){
    if(d<34)return 0;
    const zone=Math.floor((d-34)/42);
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
    const guardian=guardians[index%guardians.length];
    return {d,side,guardian,x:center+side*16,floor:this.surface-d};
  }
  private *lairs(begin:number,end:number){
    const first=Math.max(0,Math.ceil((this.surface-end-firstLair)/lairSpacing));
    for(let i=first;;i++){
      const room=this.lair(i);
      if(room.floor+10<begin)return;
      if(room.d-10>=this.encountersFrom)yield room;
    }
  }
  landmark(p:Position){
    const d=this.depth(p.y),i=Math.round((d-firstLair)/lairSpacing);
    if(i<0 || Math.abs(d-firstLair-i*lairSpacing)>3 || Math.abs(p.x-center)>4)return;
    const room=this.lair(i);
    if(room.d-10>=this.encountersFrom && !this.cleared.has(room.x+'/'+room.d))return room;
  }
  guardian(m:PatrolMonster){
    return guardians.find(g=>g.kind===m.boss)!;
  }
  private clearance(kind:PatrolMonster['boss'],t:number){
    if(t<5)return 3;
    const crown=kind==='pharaoh' ? 8-Math.floor(Math.abs(t-14)/4) :
      kind==='bear' ? 9-Math.floor((t-14)**2/23) : 6+Math.round(1.7*Math.cos(t*.66));
    return Math.max(4,crown);
  }
  fighting(m:PatrolMonster,p:Position){
    const {left,right,y}=m.spawnPoint;
    return p.x>=left-1 && p.x<=right+1 && p.y>=y &&
      p.y<y+this.clearance(m.boss,Math.abs(Math.floor(p.x)-center));
  }
  private carveLairs(solid:Uint8Array,begin:number,end:number){
    for(const {side,floor,guardian} of this.lairs(begin,end)){
      for(let t=2;t<=24;t++){
        const x=center+side*t;
        const height=this.clearance(guardian.kind,t);
        for(let j=t<4 ? 0 : -1;j<=height;j++){
          const y=floor+j;
          if(y<begin || y>=end)continue;
          const i=y*mineWidth+x;
          if(j===height && t<4)continue;
          solid[i]=j===-1 || t===24 || j===height ? M.Bedrock : M.Air;
          this.ore[i]=0;
        }
      }
    }
  }
  // Each room is defined in absolute coordinates. The same room can be
  // carved in two independent strips when it crosses a stream boundary.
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
        const veteran=d>=118 && hash(this.seed+41,lane,n)<.32;
        const kind:PatrolKind=veteran ? (zone===3?'axeman':zone===2?'ram':'swordsman') :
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
    for(const {floor,x,side,d} of this.rooms(0,mineHeight)){
      if(floor>0 && floor<mineHeight-2 && hash(this.seed+81,x,d)<.24)
        lights.push({x:x-2*side+.5,y:floor+1.5});
    }
    return lights;
  }

  private galleries(solid:Uint8Array,begin:number,end:number){
    for(const {floor,zone,seam,x,side,reach,d,radius,treasure} of this.rooms(begin,end)){
      for(let t=-reach+2;t<=radius+1;t++){
        const column=x+side*t;
        // A low clay drift, a vaulted geode, an ice shelf and a basalt
        // chimney all have a clear route back to the central landing.
        const h=zone===0 ? 3 : zone===1 ? 7-Math.floor(t*t/8) :
          zone===2 ? 4+Math.floor(t/4) : 8-Math.abs(t-1)*2;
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

  private patrols(cave:{solid:Uint8Array}){
    const patrols:Patrol[]=[];
    this.caches=[];
    for(const {floor:y,x,zone,kind,d,treasure,radius,side} of this.rooms(0,mineHeight)){
      const id=x+'/'+d;
      if(treasure && !this.opened.has(id))this.caches.push({x:x+side*(radius+4)+.5,y,id,gold:10+Math.min(24,Math.floor(d/30)*2)});
      if(y<4 || y>=mineHeight-10 || this.cleared.has(x+'/'+d))continue;
      if(!cave.solid[(y-1)*mineWidth+x] || cave.solid[y*mineWidth+x])continue;
      patrols.push({kind,x:x+.5,y,left:x-2,right:x+3,icy:zone===2,caveTroll:kind==='troll'});
    }
    for(const {x,d,floor:y,side,guardian} of this.lairs(0,mineHeight)){
      if(y<4 || y>=mineHeight-10 || this.cleared.has(x+'/'+d))continue;
      const mid=center+side*14+.5;
      patrols.push(bossPatrol(guardian.kind,{x:x+.5,y,left:mid-9,right:mid+9,burrows:guardian.kind==='serpent'}));
    }
    return patrols;
  }
  collect(p:Position){
    const i=this.caches.findIndex(c=>Math.abs(p.x-c.x)<.95 && p.y>=c.y && p.y<c.y+1.85);
    if(i<0)return;
    const [cache]=this.caches.splice(i,1);
    this.opened.add(cache.id);
    this.award('Hidden cache',cache.gold);
  }
  private award(label:string,gold:number){
    this.gold+=gold;
    this.notice=label+' · +'+gold+' gold';
    this.deposited=true;
  }
  prepare(monsters:readonly PatrolMonster[]){
    for(const m of monsters){
      const d=this.surface-m.spawnPoint.y;
      if(m.boss)m.setExpeditionHealth(12+4*Math.min(6,(d-firstLair)/lairSpacing));
      else if(d>=76)m.setExpeditionHealth(m.hearts+Math.min(5,1+Math.floor((d-76)/84)));
    }
  }
  defeated(m:PatrolMonster){
    const d=this.surface-m.spawnPoint.y,id=Math.floor(m.spawnPoint.x)+'/'+d;
    if(this.cleared.has(id))return;
    this.cleared.add(id);
    if(m.boss)this.award(this.guardian(m).name,18+6*Math.min(5,(d-firstLair)/lairSpacing));
  }
  // Only walking and hopping enemies live here. Their vertical coordinates
  // are the feet and home ledge. Preserve live fights across a window shift.
  residents(cave:Cave,previous:readonly PatrolMonster[],dy:number){
    const keep:PatrolMonster[]=[];
    const occupied=new Set<number>();
    for(const m of previous){
      m.y+=dy;m.spawnPoint.y+=dy;
      if(m.y<2 || m.y>=mineHeight-2)continue;
      keep.push(m);
      occupied.add(m.spawnPoint.y*mineWidth+m.spawnPoint.x);
    }
    const entering=this.patrols(cave).filter(p=>!occupied.has(p.y*mineWidth+p.x));
    const arrivals=spawnEnemies({patrols:entering}).monsters;
    this.prepare(arrivals);
    return keep.concat(arrivals);
  }

  // The unused side of every other landing faces away from the patrol.
  // Limit the footprint to [-3,8] vertically so the next lair stays intact.
  private pocket(index:number){
    const d=firstPocket+index*pocketSpacing;
    const side=hash(this.seed+21,2,2*index+1)<.5 ? 1 : -1;
    const zone=this.region(d);
    return {d,side,zone,vein:rareVeins[zone-1]};
  }
  prospect(p:Position){
    const depth=this.depth(p.y),index=Math.round((depth-firstPocket)/pocketSpacing);
    if(index<0)return;
    const {d,side,zone,vein}=this.pocket(index);
    const reach=side*(p.x-center-.5);
    if(d-9<this.pocketsFrom || Math.abs(d-depth)>(zone===1 ? 5 : 3) || reach< -2 || reach>21)return;
    const x=center+side*21,y=this.surface-d+(zone===1 ? 5 : 2);
    if(!this.ore[x+y*mineWidth])return;
    if(reach>=17)return vein.gem+' · '+vein.value+' G · '+(zone===1 ? 'Drill the tungsten.' : 'Mine the wall.');
    const hint=zone===1 ? 'Tungsten needs a drill.' : zone===2 ? 'Dive under the ice.' :
      this.thermo ? 'Cool the suit before swimming back.' : 'Bring a Thermo Suit from the lodge.';
    return vein.gem+' '+(side>0?'east':'west')+' · '+hint;
  }
  private pockets(solid:Uint8Array,water:Float32Array,lava:Float32Array,begin:number,end:number){
    const first=Math.max(0,Math.ceil((this.surface-end-2-firstPocket)/pocketSpacing));
    for(let n=first;;n++){
      const {d,side,zone,vein}=this.pocket(n),floor=this.surface-d;
      if(floor+8<begin)return;
      if(d-9<this.pocketsFrom)continue;
      const crystal=zone===1,hot=zone===3;
      const farBank=hot ? 17 : 19;
      const start=hot ? 10 : 9;
      const endArch=hot ? 13 : 16;
      const rock=seams[zone].rock;
      for(let t=2;t<=22;t++){
        const x=center+side*t;
        const pool=!crystal && t>=6 && t<farBank;
        const arch=pool && t>=start && t<endArch;
        const rise=crystal ? (t>=17 ? 4 : t>=12 ? 2 : 0) : (t>=5 ? 1 : 0);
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

  private generate(solid:Uint8Array,water:Float32Array,lava:Float32Array,begin:number,end:number){
    const seed=this.seed,w=mineWidth;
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
        else if(r>=-24 && r<=-4 && d>=0 && d<2)material=M.Bedrock;
        else if(d<34){
          const hill=Math.min(1,Math.max(0,(Math.abs(r)-(r<0?24:7))/12));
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
        if(rib && r>=-west && r<=east && (row===4 || row===5 && Math.abs(r)<2)){
          material=M.Tungsten;
          ore=row===4 && r===0 ? seam.value+4 : 0;
        }
        if(edits?.has((d-band*bandHeight)*w+x)){material=M.Air;ore=0;}
        solid[i]=material;this.ore[i]=ore;
      }
    }
    this.galleries(solid,begin,end);
    this.pockets(solid,water,lava,begin,end);
    this.carveLairs(solid,begin,end);
    // Clip to the incoming strip, including when a station straddles a
    // stream boundary. Leave the two-column central bore completely free.
    const first=Math.max(0,Math.ceil((this.surface-end-firstStop)/stopSpacing));
    for(let d=firstStop+first*stopSpacing;this.surface-d+3>=begin;d+=stopSpacing){
      const floor=this.surface-d;
      for(let y=Math.max(begin,floor-1);y<Math.min(end,floor+4);y++){
        for(let x=114;x<(y<floor ? 117 : 119);x++){
          const i=y*w+x;
          solid[i]=y<floor ? M.Bedrock : M.Air;
          this.ore[i]=0;
        }
      }
    }
  }
  level(save?:MineSave):AuthoredLevel{
    const solid=new Uint8Array(size),water=new Float32Array(size),lava=new Float32Array(size);
    this.generate(solid,water,lava,0,mineHeight);
    const startingGear:Upgrade[]=['shovel','jet'];
    if(save?.pickaxe)startingGear.push('pickaxe');
    if(save?.drill)startingGear.push('drill');
    let spawn=save?.position ?? this.home();
    // Older runs may have stopped inside a newly reinforced platform.
    if(save && !save.stations && Math.abs(spawn.x-liftX)<1.9){
      const d=this.nearestStop(spawn.y),floor=this.surface-d;
      if(d && spawn.y>floor-1.85 && spawn.y<floor+.8)spawn={x:liftX,y:floor+.81};
    }
    return {goldshaft:this,torches:save?.torches,patrols:this.patrols({solid}),spawn,startingGear,pickups:[],crates:[],
      layout:{width:mineWidth,height:mineHeight,solid,water,lava}};
  }
  excavate(x:number,y:number){
    const d=this.surface-y-1,band=Math.floor(d/bandHeight),i=x+y*mineWidth;
    let seen=this.cuts.get(band);
    if(!seen)this.cuts.set(band,seen=new Set());
    seen.add((d-band*bandHeight)*mineWidth+x);
    this.dirty.add(band);
    if(this.ore[i]){
      // Ore sales are guaranteed. Only the deepest sample of each trip
      // earns a delivery bonus, and re-mining a cleared tile yields nothing.
      this.gold+=this.ore[i];
      if(d>=15)this.sample=Math.max(this.sample,d);
      const mineral=rareVeins.find(v=>v.value===this.ore[i]) ?? seams[this.gem(d)];
      this.notice=(mineral!==seams[0] ? mineral.gem+' ' : '')+'+'+this.ore[i]+' gold';
      this.ore[i]=0;
    }
  }
  // Keep the physics origin close to the player. Only the incoming strip
  // is generated. The visible overlap stays at exactly the same depth.
  shift(cave:Cave,offset:number){
    const dy=offset-this.offset;
    if(!dy)return;
    this.offset=offset;
    const rows=Math.min(mineHeight,Math.abs(dy));
    const from=dy>0 ? 0 : rows,to=dy>0 ? rows : 0;
    cave.slideTerrain(dy);
    this.ore.copyWithin(to*mineWidth,from*mineWidth,(mineHeight-to)*mineWidth);
    const first=dy>0 ? 0 : mineHeight-rows;
    this.generate(cave.solid,cave.water,cave.lava,first,first+rows);
  }
  private moveWindow(game:Game,offset:number){
    const dy=offset-this.offset;
    if(!dy)return;
    this.shift(game.cave,offset);
    game.monsters=this.residents(game.cave,game.monsters,dy);
    for(const drop of game.rewards.drops)drop.y+=dy;
  }
  follow(game:Game,p:Position){
    this.best=Math.max(this.best,this.depth(p.y));
    const dy=p.y<64 ? bandHeight : p.y>160 && this.offset ? -bandHeight : 0;
    if(dy)this.moveWindow(game,this.offset+dy);
    return dy;
  }
  stall(p:Position){
    if(Math.abs(p.y-this.surface-.8)<.45)return counter.find(s=>Math.abs(p.x-s.x)<1.25);
  }
  private nearestStop(y:number){
    const d=this.depth(y);
    return d<firstStop/2 ? 0 : firstStop+Math.round((d-firstStop)/stopSpacing)*stopSpacing;
  }
  station(game:Game){
    if(!game.grounded || game.dead || game.stunned)return;
    const p=game.player.translation(),d=this.nearestStop(p.y);
    if(!d && this.stations.size===1)return;
    if(Math.abs(p.x-liftX)<1.2 && Math.abs(p.y-game.footOffset-this.surface+d)<.2)return d;
  }
  install(game:Game){
    const d=this.station(game);
    if(!d || this.stations.has(d) || this.gold<stopPrice(d))return false;
    this.gold-=stopPrice(d);
    this.stations.add(d);
    this.notice=d+' m lift connected';
    return true;
  }
  ride(game:Game,to:number){
    const from=this.station(game);
    if(from===undefined || from===to || !this.stations.has(from) || !this.stations.has(to))return false;
    // Load only the destination window even on a trip of thousands of metres.
    const offset=Math.max(0,Math.floor((to-16)/bandHeight)*bandHeight);
    this.moveWindow(game,offset);
    const target={x:liftX,y:this.surface-to+game.footOffset+.01};
    game.player.setTranslation(target,true);
    game.player.setLinvel({x:0,y:0},true);
    game.cave.focus(target);
    this.visitLodge(game,target);
    return true;
  }
  next(game:Game,stall:Stall){
    const tier=stall.kind==='protection' ? this.protection : stall.kind==='jet' ? this.tanks : !game.owned.has(stall.kind) ? 0 :
      stall.kind==='pickaxe' ? 1+this.pickLevel : this.cooled ? 2 : 1;
    return stall.stock[tier];
  }
  restriction(game:Game,stall:Stall){
    const item=this.next(game,stall);
    if(!item)return 'Fully upgraded';
    if(stall.kind!=='pickaxe' && !game.owned.has('pickaxe'))return 'Buy the pickaxe first';
    if(this.best<item.depth)return 'Reach '+item.depth+' m to unlock';
    if(this.gold<item.price)return 'Need '+(item.price-this.gold)+' more gold';
    return '';
  }
  // Recover on any ledge even with an empty reserve. The lodge restores
  // both tanks, so a failed return can never leave a miner stranded.
  refill(fuel:number,dt:number){
    const missing=Math.max(0,this.fuelLimit-fuel);
    const fast=Math.min(this.reserve,missing,dt*3);
    this.reserve-=fast;
    return Math.min(this.fuelLimit,fuel+fast+Math.max(0,dt-fast/3)*.65);
  }
  visitLodge(game:Game,p:Position){
    if(!game.grounded || p.x<96 || p.x>=117 || Math.abs(p.y-this.surface-.8)>.45)return;
    game.fuel=this.fuelLimit;
    game.hearts=game.maxHearts;
    this.reserve=this.reserveLimit;
    if(!this.sample)return;
    const bonus=this.bonus;
    this.gold+=bonus;
    this.notice=this.sample+' m sample · +'+bonus+' gold';
    this.sample=0;
    this.deposited=true;
  }
  rescue(){
    this.lostBonus=this.bonus;
    this.sample=0;
    this.reserve=this.reserveLimit;
    this.notice='';
  }
  buy(game:Game){
    const stall=this.stall(game.player.translation());
    if(!stall || !game.grounded)return false;
    const item=this.next(game,stall);
    if(!item || this.restriction(game,stall))return false;
    this.gold-=item.price;
    if(stall.kind==='protection'){
      this.protection++;
      game.oxygen=game.maxOxygen;
    }else if(stall.kind==='jet'){
      this.tanks++;game.fuel=this.fuelLimit;this.reserve=this.reserveLimit;
    }else if(!game.owned.has(stall.kind))game.owned.add(stall.kind);
    else if(stall.kind==='pickaxe')this.pickLevel++;
    else this.cooled=true;
    this.notice=item.name+' purchased';
    return true;
  }
  save(game:Game):MineSave{
    const {x,y}=game.player.translation();
    return {seed:this.seed,legacyUntil:this.legacyUntil,cleared:[...this.cleared],gold:this.gold,best:this.best,tanks:this.tanks,
      torches:game.torches.placed.slice(),pocketsFrom:this.pocketsFrom,protection:this.protection,
      encountersFrom:this.encountersFrom,opened:[...this.opened],
      stations:[...this.stations],pickLevel:this.pickLevel,cooled:this.cooled,reserve:game.dead?this.reserveLimit:this.reserve,
      sample:game.dead?0:this.sample,
      oxygen:game.dead?game.maxOxygen:game.oxygen,suitHeat:game.dead?0:game.suitHeat,
      pickaxe:game.owned.has('pickaxe'),drill:game.owned.has('drill'),
      offset:game.dead?0:this.offset,position:game.dead?this.home():{x,y},
      fuel:game.dead?this.fuelLimit:game.fuel,hearts:game.dead?game.maxHearts:game.hearts};
  }
  home(){return {x:115,y:surface+.85};}
}
