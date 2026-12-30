import { WIDTH, HEIGHT, SHELF, SANDBOX_SWAMP, Material, generate } from './generator.ts';
import { CHUNK_SIZE, contour, type Chunk } from './contour.ts';
import type {Chute} from './watercourses.ts';
import { seamFor } from './mining-requirements.ts';
import { pickaxeAim } from './tool-aim.ts';
export { WIDTH, HEIGHT, SHELF, SPAWN, Material } from './generator.ts';
export const PICKAXE_REACH = 1;
export const HAND_REACH = 1.8;
export const VISIBLE_FLUID = .008;
function spillBank(mass:Float32Array|Uint8Array,solid:Uint8Array,w:number,i:number){
  // Follow the centre of wide breached floors as well as their edges.
  // Bound the walk so a deep lake doesn't scan an entire row per cell.
  const x=i%w;
  for(const d of [-1,1]){
    for(let col=x+d;col>=0 && col<w && Math.abs(col-x)<=8;col+=d){
      const j=i+col-x;
      if(mass[j+w]<VISIBLE_FLUID)break;
      if(solid[j])return true;
      if(mass[j]<VISIBLE_FLUID || mass[i]<.08 && mass[j]>1.6*mass[i])break;
    }
  }
  return false;
}

// Split a continuous wet column into its receiving pool, free fall and
// (when still fed from a bank) the upper reservoir. Used by both rendering
// and swimming. A dense jet may fill a cell without being a pool.
export function fallingSpan(mass:Float32Array|Uint8Array,solid:Uint8Array,w:number,x:number,bottom:number,last:number){
  if(last<=bottom)return;
  const floor=!!solid[x+(bottom-1)*w];
  let lip=last+1;
  for(let row=last-1;row>=bottom;row--){
    const i=x+row*w;
    // Follow consecutive wet lanes out to a bank. A dry lane splits
    // the sheet, even when both sides share the same reservoir.
    if(spillBank(mass,solid,w,i)){
      lip=row+1;
      break;
    }
  }
  // A full pool can surround a submerged divider. Split only if there
  // is a void above the receiving pool or a drop exposed to air.
  let poolEnd=bottom;
  if(floor){
    while(poolEnd<lip){
      const i=x+poolEnd*w;
      if(poolEnd>bottom && !solid[i-1] && !solid[i+1] && mass[i-1]<.08 && mass[i+1]<.08 &&
          (mass[i]<.97 || lip<=last && poolEnd+1<lip && mass[i+w]>.94))break;
      poolEnd++;
      if(mass[i]<.94)break;
    }
  }
  // A single row of runoff hugs the bevel instead of becoming a jet.
  if(lip-poolEnd<2)return;
  if(floor && lip<=last){
    // A cut below the surface borrows water from its neighbours. A
    // partial cell under a full column is not an air gap. Require an
    // exposed side or sustained thin flow through a confined opening.
    let exposed=false;
    for(let row=poolEnd;row<lip;row++){
      const i=x+row*w;
      if(!solid[i-1] && mass[i-1]<.08 || !solid[i+1] && mass[i+1]<.08 ||
         mass[i]<.5 && mass[i+w]<.5){
        exposed=true;
        break;
      }
    }
    if(!exposed)return;
  }
  if(lip>last){
    // Lateral spray from a nearby outlet has no independent source.
    if(solid[x+(last+1)*w])return;
    let core=false;
    for(let row=poolEnd;row<=last;row++){
      const i=x+row*w;
      if(mass[i]>=.05 && mass[i]>=Math.max(mass[i-1],mass[i+1])){core=true;break;}
    }
    if(!core)return;
  }
  if(floor && lip>last){
    const i=x+poolEnd*w;
    if(solid[i-1] || solid[i+1] || Math.max(mass[i-1],mass[i+1])>.08)return;
  }
  // A full sheet can detach from the outlet while still in flight.
  // Keep the continuous face beside a submerged rock divider.
  if(!floor && lip>last && mass[x+bottom*w]>.85 && mass[x+last*w]>.85){
    // Open-bottom slices can also represent deep water. Only classify a
    // detached, completely filled band as falling over a real landing.
    const base=x+bottom*w;
    if(mass[base-1]>.85 && mass[base-1-w]>.85 || mass[base+1]>.85 && mass[base+1-w]>.85)return;
    let below=base-w;
    while(below>=0 && !solid[below])below-=w;
    if(below<0)return;
    for(let row=bottom+1;row<last;row++){
      const i=x+row*w;
      if(solid[i-1] || solid[i+1])return;
    }
  }
  return {poolEnd,lip};
}

export const MATERIAL_HARDNESS:Readonly<Record<number,number>> = {
  [Material.Air]:0,[Material.Bedrock]:4,[Material.Clay]:1,[Material.Stone]:2,[Material.Obsidian]:3,
  [Material.Grass]:.55,[Material.Dirt]:.75,[Material.Sand]:.4,[Material.Snow]:.25,[Material.Foundation]:2.7,
  [Material.Ice]:2,[Material.Wood]:1.25,[Material.Gravel]:.85,[Material.Tungsten]:3.8,
  [Material.Crystal]:2.5,[Material.OilShale]:1.8,[Material.Glass]:1.3,
  [Material.Granite]:3,[Material.DenseObsidian]:4,[Material.Starstone]:4,[Material.Uraninite]:2.5,[Material.Blaststone]:1
};
export type DigTool = 'hands' | 'shovel' | 'pickaxe';
export type DigMode = DigTool | boolean;
// Old callers pass whether they are digging by hand. The shovel has its own mode.
export function digTool(mode:DigMode):DigTool {
  return typeof mode==='string' ? mode : mode ? 'hands' : 'pickaxe';
}
const DIG_STROKES:Readonly<Record<DigTool,Readonly<Record<number,number>>>> = {
  hands:{[Material.Sand]:12,[Material.Snow]:12},
  shovel:{[Material.Grass]:1,[Material.Dirt]:1,[Material.Sand]:1,[Material.Snow]:1,[Material.Clay]:1,[Material.Gravel]:1},
  pickaxe:{[Material.Grass]:2,[Material.Dirt]:2,[Material.Sand]:4,[Material.Snow]:4,[Material.Clay]:1,
    [Material.Stone]:2,[Material.Obsidian]:3,[Material.Foundation]:5,
    [Material.Ice]:2,[Material.Wood]:3,[Material.Gravel]:2,[Material.Crystal]:3,[Material.OilShale]:2,[Material.Glass]:1,[Material.Granite]:3,[Material.Uraninite]:3,[Material.Blaststone]:1}
};
// Keep partial work when switching tools. Every strike count divides this value.
const TILE_DAMAGE=60;
type Liquid = 'water' | 'lava';
type FlowListener = {x:number;y:number};
type FlowArea={left:number;right:number;bottom:number;top:number;pools?:import('./mine-pools.ts').MinePools};
type SandOccupancy = (x:number,y:number)=>boolean;
const FLOW_SOUND_RADIUS=12;
const SAND_HEAT_THRESHOLD=.04;
type DiagonalDigHit = {tile:number; bevel?:{x:number;y:number;side:number;vertical:number}};
// Swamp is the muddy portion of the water volume, so it moves and mixes with it.
export type CaveLayout = {
  width?:number; height?:number;
  solid:Uint8Array; water:Float32Array; lava:Float32Array; swamp?:Float32Array;
  waterline?:Uint8Array; chutes?:readonly Chute[];
  // Outlets for finite reservoirs that have no replenishing chute.
  drains?:readonly {x:number;y:number}[];
  miningGear?:{pickLevel:number;drillLevel:number};
  reinforced?:Map<number,number>;
};

// Keep native traction, visuals and snowball scooping on structural surfaces.
// Only filled cells in these half-open bounds are reinforced, never openings.
export function reinforceFloor(layout:CaveLayout,left:number,right:number,bottom:number,top:number){
  const w=layout.width ?? WIDTH;
  const tiles=layout.reinforced ??= new Map<number,number>();
  for(let y=bottom;y<top;y++)for(let x=left;x<right;x++){
    const i=x+y*w,material=layout.solid[i];
    if(material>Material.Bedrock)tiles.set(i,material);
  }
}

// A bank bevel ends halfway down its top tile. Set the initial volume
// here so swimming, lava contact and the rendered surface all agree.
export function recessPools(layout:CaveLayout,fixedWater?:(left:number,right:number,top:number)=>boolean) {
  const {width:w=WIDTH,solid,water,lava,swamp}=layout;
  for(const mass of [water,lava]) {
    if(mass===water && (layout.waterline || layout.chutes?.length))continue;
    // Both ends must meet rock and at least one must have an exposed lip.
    // A covered or partial cell breaks the run, preserving submerged passages.
    const full=(i:number)=>mass[i]===1 && !solid[i] && !solid[i+w] && !water[i+w] && !lava[i+w];
    for(let i=w;i<solid.length-w;i++) {
      if(!full(i) || i%w===0 || !solid[i-1])continue;
      const start=i;
      while(i%w!==0 && full(i))i++;
      if(i%w===0 || !solid[i] || (solid[start-1+w] && solid[i+w]))continue;
      if(mass===water && fixedWater?.(start%w,i%w,Math.floor(i/w)+1))continue;
      mass.fill(.5,start,i);
      if(mass===water && swamp)for(let j=start;j<i;j++)swamp[j]*=.5;
    }
  }
}

export function inPickaxeReach(x:number,y:number,px:number,py:number) {
  return Math.max(Math.abs(x-Math.floor(px)),Math.abs(y-Math.floor(py)))<=PICKAXE_REACH;
}

export class Cave {
  readonly width:number;
  readonly height:number;
  readonly columns:number;
  readonly streamed:boolean;
  private focusId=-1;
  private active=new Set<number>();
  private activeBottom=1;
  private activeTop:number;
  left=1;
  right:number;
  solid: Uint8Array;
  private readonly miningGear?:CaveLayout['miningGear'];
  private readonly reinforced?:ReadonlyMap<number,number>;
  private damage:Uint8Array;
  private dirty = new Set<number>();
  private cache = new Map<number,Chunk>();
  water:Float32Array;
  lava:Float32Array;
  readonly swamp:Float32Array;
  revision = 0;
  waterRevision = 0;
  lavaRevision = 0;
  // Signed water crossing a downhill tile edge in the latest liquid step.
  private readonly runoff:Float32Array;
  private readonly runoffCells:number[]=[];
  readonly nearbyFlow={water:0,lava:0};
  nearbySand=0;
  // Sandbox breaches can drain into very tall shafts. Only level liquid
  // sideways where there is support beneath it, including a full pool.
  freeFlow=false;
  private support?:Uint8Array;
  private settled = false;
  private basin?:FlowArea;
  readonly chutes:readonly Chute[];
  private readonly spillways?:Uint8Array;
  private readonly waterline?:Uint8Array;
  private readonly muddyInflow:boolean;
  private sandColumns?:Set<number>;
  private readonly hotSand=new Map<number,number>();
  private liquidsReacted = false;
  mined = 0;
  cooled = 0;
  onCooled?: (cell:number)=>void;
  onTileBroken?: (x:number,y:number,material:number)=>void;
  private odd = false;

  constructor(seed = 1479,layout?:CaveLayout) {
    this.width=layout?.width ?? WIDTH;
    this.height=layout?.height ?? HEIGHT;
    const size=this.width*this.height;
    this.columns=Math.ceil((this.width-1)/CHUNK_SIZE);
    this.streamed=this.width>WIDTH || this.height>HEIGHT;
    this.activeTop=this.height;
    this.right=this.width-2;
    this.damage=new Uint8Array(size);
    this.water=new Float32Array(size);
    this.lava=new Float32Array(size);
    this.swamp=new Float32Array(size);
    this.runoff=new Float32Array(size);
    this.chutes=layout?.chutes ?? [];
    if(this.chutes.length || layout?.drains?.length) {
      this.spillways=new Uint8Array(this.width*this.height);
      for(const {x,y} of layout?.drains ?? [])this.spillways[x+y*this.width]=1;
      for(const {drain,source} of this.chutes) {
        for(let y=drain.y;y<=source.y;y++) this.spillways[drain.x+y*this.width]=1;
      }
    }
    this.waterline=layout?.waterline;
    this.muddyInflow=!!layout?.swamp;
    this.solid=layout ? layout.solid.slice() : generate(seed);
    if(layout) {
      this.water.set(layout.water);
      this.lava.set(layout.lava);
      if(layout.swamp) this.swamp.set(layout.swamp);
      this.reinforced=layout.reinforced;
      this.miningGear=layout.miningGear;
      // Expedition saves contain full excavated terrain. Repair old holes in
      // the authored floor without overwriting excavations elsewhere.
      if(this.reinforced)for(const [i,material] of this.reinforced){
        this.solid[i]=material;
        this.water[i]=this.lava[i]=this.swamp[i]=0;
      }
    } else {
      for(let x=4;x<14;x++) for(let y=SHELF;y<SHELF+4;y++) this.water[x+y*this.width]=1;
      for(let x=22;x<30;x++) for(let y=SHELF-2;y<SHELF;y++) this.lava[x+y*this.width]=1;
      const {left,right,bottom,surface}=SANDBOX_SWAMP;
      for(let y=bottom;y<surface;y++) for(let x=left;x<right;x++) {
        const i=x+y*this.width;
        if(!this.solid[i]) this.water[i]=this.swamp[i]=Math.min(1,surface-y);
      }
    }
    if(!this.streamed) for(let i=0;i<this.columns*Math.ceil((this.height-1)/CHUNK_SIZE);i++) this.dirty.add(i);
  }

  // Keep excavations and the sealed mineral pools aligned across a band shift.
  slideTerrain(dy:number){
    const shift=dy*this.width;
    this.hotSand.clear();
    this.sandColumns=undefined;
    this.settled=false;
    for(const a of [this.solid,this.damage,this.water,this.lava,this.swamp]){
      if(shift>0){a.copyWithin(shift,0);a.fill(0,0,shift);}
      else {a.copyWithin(0,-shift);a.fill(0,Math.max(0,a.length+shift));}
    }
    this.waterRevision++;
    this.lavaRevision++;
    this.cache.clear();
    this.dirty.clear();
    this.focusId=-1;
    this.revision++;
  }

  // Simulation fields stay in world coordinates. Stream a two-chunk margin
  // around the player for the camera, physics, and grappling hook.
  focus({x,y}:FlowListener) {
    if(!this.streamed) return;
    const cx=Math.floor(x/CHUNK_SIZE),cy=Math.floor(y/CHUNK_SIZE);
    const center=cx+cy*this.columns;
    if(center===this.focusId) return;
    this.focusId=center;
    this.activeBottom=Math.max(1,(cy-2)*CHUNK_SIZE);
    this.activeTop=Math.min(this.height,(cy+3)*CHUNK_SIZE);
    this.left=Math.max(1,(cx-2)*CHUNK_SIZE);
    this.right=Math.min(this.width-2,(cx+3)*CHUNK_SIZE-1);
    this.active.clear();
    // Re-seed unsupported sand in the newly loaded window only.
    this.sandColumns=undefined;
    for(const i of this.hotSand.keys()) {
      const x=i%this.width,y=Math.floor(i/this.width);
      if(x<this.left || x>this.right || y<this.activeBottom || y>=this.activeTop) this.hotSand.delete(i);
    }
    for(let row=Math.max(0,cy-2);row<=cy+2 && row*CHUNK_SIZE<this.height-1;row++)
      for(let col=Math.max(0,cx-2);col<=cx+2 && col<this.columns;col++) {
        const id=row*this.columns+col;
        this.active.add(id);
        if(!this.cache.has(id)) this.dirty.add(id);
      }
    for(const id of this.cache.keys()) if(!this.active.has(id)) this.cache.delete(id);
    this.settled=false;
    this.revision++;
  }

  get chunks() {
    for(const id of this.dirty) {
      if(this.streamed && !this.active.has(id)) continue;
      this.cache.set(id,contour(this.solid,this.width,this.height,
        (id%this.columns)*CHUNK_SIZE,Math.floor(id/this.columns)*CHUNK_SIZE,this.revision));
    }
    this.dirty.clear();
    return this.cache;
  }

  private change(x:number,y:number,material:number) {
    const tile=x+y*this.width;
    this.solid[tile]=material;
    if(this.sandColumns && (material===Material.Air || material===Material.Sand)) {
      // Only wake columns with sand close enough to have used the edited tile as support.
      for(let col=Math.max(0,x-2);col<=Math.min(this.width-1,x+2);col++) {
        const reach=2-Math.abs(col-x);
        for(let row=Math.max(1,y-reach);row<=Math.min(this.height-1,y+reach);row++) {
          if(this.solid[col+row*this.width]!==Material.Sand) continue;
          this.sandColumns.add(col);
          break;
        }
      }
    }
    this.invalidateTerrain(x,y);
  }

  private invalidateTerrain(x:number,y:number) {
    this.settled=false;
    this.revision++;
    // A changed sample can touch four squares, including across chunk seams.
    for(let sy=y-1;sy<=y;sy++) for(let sx=x-1;sx<=x;sx++){
      if(sx>=0 && sy>=0 && sx<this.width-1 && sy<this.height-1)
        this.dirty.add(Math.floor(sx/CHUNK_SIZE)+Math.floor(sy/CHUNK_SIZE)*this.columns);
    }
  }

  private breakTile(i:number) {
    const x=i%this.width,y=Math.floor(i/this.width),material=this.solid[i];
    this.damage[i]=0;
    this.change(x,y,Material.Air);
    this.mined++;
    this.onTileBroken?.(x,y,material);
  }

  // The mine has already checked the whole fracture against the room,
  // rail and material rules. Wake the same solver as a freshly dug hole.
  fracture(x:number,y:number,fluid?:'water'|'lava'){
    const i=x+y*this.width;
    this.breakTile(i);
    if(fluid){
      this[fluid][i]=1;
      if(fluid==='water')this.waterRevision++;
      else this.lavaRevision++;
    }
  }

  blastable(i:number){
    const material=this.solid[i];
    return material!==Material.Foundation && material!==Material.Obsidian &&
      !seamFor[material] && this.mineable(i,'pickaxe');
  }

  // Spread through adjoining air and ordinary diggable tiles. A blast can't
  // jump a closed door, a reinforced floor or a special mining seam.
  blast(x:number,y:number,onReach?:(i:number)=>void,radius=2.5) {
    const visited=new Set<number>();
    const spread=(col:number,row:number)=>{
      if(!this.inside(col,row) || Math.hypot(col+.5-x,row+.5-y)>radius)return;
      const i=col+row*this.width;
      if(visited.has(i))return;
      visited.add(i);
      const material=this.solid[i];
      if(material!==Material.Air){
        if(!this.blastable(i))return;
        this.breakTile(i);
      }
      onReach?.(i);
      spread(col-1,row);
      spread(col+1,row);
      spread(col,row-1);
      spread(col,row+1);
    };
    spread(Math.floor(x),Math.floor(y));
  }

  burnOffOil(i:number) {
    if(this.solid[i]===Material.OilShale)this.change(i%this.width,Math.floor(i/this.width),Material.Stone);
  }

  openGate(x:number,y:number,height:number) {
    for(let row=y;row<y+height;row++) this.change(x,row,Material.Air);
  }

  closeGate(x:number,y:number,height:number,material:number=Material.Bedrock) {
    for(let row=y;row<y+height;row++) this.change(x,row,material);
  }

  inside(x: number, y: number) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  waterSurfaceAt(x:number,y:number) {
    const column=Math.floor(x),row=Math.floor(y);
    if(!this.inside(column,row)) return -1;
    const wet=(r:number)=>!this.solid[column+r*this.width] && this.water[column+r*this.width]>=VISIBLE_FLUID;
    if(!wet(row)) return -1;
    let bottom=row;
    while(bottom>0 && wet(bottom-1)) bottom--;
    let last=row;
    while(last+1<this.height && wet(last+1))last++;
    const flow=fallingSpan(this.water,this.solid,this.width,column,bottom,last);
    if(flow){
      if(row>=flow.lip)return last+this.water[column+last*this.width];
      else if(row>=flow.poolEnd)return -1;
      else last=flow.poolEnd-1;
    }
    let surface=bottom;
    for(let r=bottom;r<=last;r++)surface+=this.water[column+r*this.width];
    return surface;
  }

  isWaterAt(x:number,y:number) {
    const surface=this.waterSurfaceAt(x,y);
    return surface>=0 && y<surface;
  }

  slopeFlow(x:number,footY:number,downhill:number) {
    // A diagonal joins the high and low tile centres. Probe the high lip
    // even when the rounded foot is on the low half of the same bevel.
    const column=Math.round(x)-1;
    if(column<0 || column>=this.width) return 0;
    const row=Math.floor(footY);
    let flow=0;
    for(let y=row;y<=row+1;y++) {
      if(y>=1 && y<this.height) flow=Math.max(flow,downhill*this.runoff[column+y*this.width]);
    }
    return flow;
  }

  swampAt(x:number,y:number) {
    const column=Math.floor(x),row=Math.floor(y);
    if(!this.inside(column,row) || !this.swamp[column+row*this.width]) return 0;
    const cell=column+row*this.width;
    return this.isWaterAt(x,y) ? Math.min(1,this.swamp[cell]/this.water[cell]) : 0;
  }

  isReinforced(i:number){return !!this.reinforced?.has(i);}

  mineable(i:number,tool:DigTool|'drill'){
    const material=this.solid[i];
    if(!(material>Material.Bedrock) || this.isReinforced(i))return false;
    const seam=seamFor[material];
    if(tool==='drill')return !seam || (this.miningGear?.drillLevel ?? 0)>=seam.drill;
    return !!DIG_STROKES[tool][material] && (!seam || (this.miningGear?.pickLevel ?? 0)>=seam.pick);
  }

  canDig(x: number, y: number, px: number, py: number, mode:DigMode='pickaxe') {
    if(!this.inside(x,y)) return false;
    const tool=digTool(mode);
    if(!this.mineable(x+y*this.width,tool)) return false;
    return tool==='hands' ? Math.hypot(x+.5-px,y+.5-py)<=HAND_REACH : inPickaxeReach(x,y,px,py);
  }

  diagonalDigHits(x:number,y:number,px:number,py:number,direction:{x:number;y:number},reachY=py) {
    const side=Math.sign(direction.x), vertical=Math.sign(direction.y);
    const hits:DiagonalDigHit[]=[];
    const corner=x+y*this.width;
    const hasCorner=this.inside(x,y) && inPickaxeReach(x,y,px,py) && this.solid[corner]!==Material.Air;
    if(this.canDig(x,y,px,py)) hits.push({tile:corner});

    // At an uphill overhang the miner's head can already be in the row
    // above their center. Check that row's headroom even after the first
    // strike has removed one of the rocks forming the bevel.
    if(vertical>0 && Math.floor(reachY)===y && inPickaxeReach(x,y,px,py) &&
      this.inside(x-side,y) && this.solid[x-side+y*this.width]===Material.Air) {
      const above=y+1, upperHits:DiagonalDigHit[]=[];
      for(const tx of [x-side,x]) {
        if(this.canDig(tx,above,px,reachY)) upperHits.push({tile:tx+above*this.width});
      }
      if(upperHits.length) return upperHits.concat(hits);
    }

    for(const [tx,ty,bx,by] of [[x-side,y,x-side,y+vertical],[x,y-vertical,x+side,y-vertical]]) {
      const tile=tx+ty*this.width;
      if(this.canDig(tx,ty,px,py)) {
        hits.push({tile});
        continue;
      }
      // Two solid samples sharing the sides of an empty sample's quadrant
      // create a beveled corner inside that sample's tile. Hit its source
      // only where the bevel enters the adjacent tile the player is aiming at.
      if(hasCorner && this.inside(tx,ty) && this.solid[tile]===Material.Air && inPickaxeReach(tx,ty,px,py) &&
        this.inside(bx,by) && this.mineable(bx+by*this.width,'pickaxe')) {
        hits.push({tile:bx+by*this.width,bevel:{x:tx,y:ty,side,vertical}});
      }
    }
    // A downhill swing can pass through an empty corner above the lower
    // landing. Only follow it when all three cells of the normal cut are air.
    if(vertical<0 && this.inside(x,y) && Math.floor(reachY)===y && inPickaxeReach(x,y,px,py) &&
       this.solid[corner]===Material.Air && this.solid[corner-side]===Material.Air &&
       this.solid[corner+this.width]===Material.Air && this.canDig(x,y-1,px,reachY)){
      hits.push({tile:corner-this.width});
    }
    return hits;
  }

  digTiles(x: number, y: number, px: number, py: number, mode:DigMode='pickaxe', direction?:{x:number;y:number}, keyboard=false, reachY=py) {
    const aim=digTool(mode)==='pickaxe' && direction ? pickaxeAim(direction,keyboard) : undefined;
    if(aim?.x && aim.y) {
      return this.diagonalDigHits(x,y,px,py,aim,reachY).map(hit=>hit.tile);
    }
    if(!this.canDig(x,y,px,py,mode) && (reachY===py || !this.canDig(x,y,px,reachY,mode))) return [];
    const tiles=[x+y*this.width];
    if(aim?.x) {
      const nextY=y+(py<y+.5 ? -1 : 1);
      if(this.canDig(x,nextY,px,py)) tiles.push(x+nextY*this.width);
    }
    return tiles;
  }

  dig(x: number, y: number, px: number, py: number, mode:DigMode='pickaxe', direction?:{x:number;y:number}, keyboard=false, reachY=py, stonebreaker=false) {
    const tiles=this.digTiles(x,y,px,py,mode,direction,keyboard,reachY);
    const strokes=DIG_STROKES[digTool(mode)];
    for(const i of tiles){
      this.damage[i]+=TILE_DAMAGE/(stonebreaker && this.solid[i]===Material.Stone ? 1 : strokes[this.solid[i]]);
      if(this.damage[i]>=TILE_DAMAGE) this.breakTile(i);
    }
    return tiles.length>0;
  }

  drillTiles(px:number, py:number, dx:number, dy:number) {
    const cx=px+1.05*dx, cy=py+1.05*dy;
    const tiles:number[]=[];
    // Sweep a capsule-sized bore ahead of the miner, including diagonal cuts.
    for(let y=Math.floor(cy-1.6); y<=Math.ceil(cy+1.6); y++) {
      for(let x=Math.floor(cx-1.2); x<=Math.ceil(cx+1.2); x++) {
        if(!this.inside(x,y) || !this.mineable(x+y*this.width,'drill')) continue;
        const offsetY=Math.max(0,Math.abs(y+.5-cy)-.48);
        if((x+.5-cx)**2+offsetY**2>1.02**2) continue;
        tiles.push(x+y*this.width);
      }
    }
    return tiles;
  }

  drillAhead(px:number, py:number, dx:number, dy:number, onCut?:(material:number,index:number)=>void) {
    const tiles=this.drillTiles(px,py,dx,dy);
    for(const i of tiles) {
      onCut?.(this.solid[i],i);
      this.breakTile(i);
    }
    return tiles.length;
  }

  // Sand falls before the liquids fall and level out. Lava moves less mass per step.
  flow(listener?:FlowListener,sandOccupied?:SandOccupancy,basin?:FlowArea) {
    if(basin!==this.basin){
      this.basin=basin;
      this.hotSand.clear();
      this.sandColumns=undefined;
      this.settled=false;
    }
    this.nearbyFlow.water=this.nearbyFlow.lava=0;
    // Keep the last reading between sand updates, which run at half the liquid rate.
    if(!this.odd) this.nearbySand=0;
    const displaced=!basin?.pools && !this.odd && this.sandColumns?.size!==0 ? this.fallSand(sandOccupied,listener) : undefined;
    // A full sweep without a transfer leaves both sweep directions at rest.
    // Digging, drilling and cooling all invalidate this through change().
    if(!this.settled) {
      for(const i of this.runoffCells) this.runoff[i]=0;
      this.runoffCells.length=0;
      this.liquidsReacted=false;
      const inflow=this.waterline && this.floodFromBehind(this.waterline,listener);
      let supplied=false;
      for(const {source:{x,y}} of this.chutes) {
        const i=x+y*this.width;
        if(this.solid[i] || this.water[i]>=1) continue;
        this.water[i]=Math.min(1,this.water[i]+.21);
        supplied=true;
      }
      const waterMoved=this.sweep('water',1,.48,listener) || inflow || supplied;
      const lavaMoved=this.sweep('lava',.18,.08,listener);
      if(waterMoved || this.liquidsReacted || displaced?.water) this.waterRevision++;
      if(lavaMoved || this.liquidsReacted || displaced?.lava) this.lavaRevision++;
      this.settled=!waterMoved && !lavaMoved;
    }
    // Even a motionless pool keeps heating its banks.
    if(this.hotSand.size) this.meltSand();
    this.odd=!this.odd;
  }

  private heatSand(i:number) {
    if(this.solid[i]===Material.Sand && !this.hotSand.has(i)) this.hotSand.set(i,0);
  }

  private meltSand() {
    const {width:w,lava,hotSand}=this;
    for(const [i,heat] of hotSand) {
      const x=i%w,y=Math.floor(i/w);
      const above=lava[i+w]>=SAND_HEAT_THRESHOLD;
      const side=(x>0 && lava[i-1]>=SAND_HEAT_THRESHOLD) || (x+1<w && lava[i+1]>=SAND_HEAT_THRESHOLD);
      const below=lava[i-w]>=.95;
      if(this.solid[i]!==Material.Sand || (!above && !side && !below)) {
        hotSand.delete(i);
        continue;
      }
      // Rock draws heat away at the banks. Only glaze a bank under a pool
      // once lava is draining beside it, so a narrow throat stays open.
      const bank=(x>0 && this.isSandAnchor(i-1)) || (x+1<w && this.isSandAnchor(i+1));
      const next=heat+(above && !bank ? .5+lava[i+w] : .5);
      if(next<12) {
        hotSand.set(i,next);
        continue;
      }
      hotSand.delete(i);
      this.damage[i]=0;
      const glass=!above || (side && bank);
      this.change(x,y,glass ? Material.Glass : Material.Air);
      if(glass) this.onCooled?.(i);
    }
  }

  // Open water lies behind the island and swamp. Even isolated excavations
  // fill up to the local surface, then settle by normal gravity.
  private floodFromBehind(waterline:Uint8Array,listener?:FlowListener) {
    let moved=false;
    for(let x=0;x<this.width;x++) for(let i=x;i<waterline[x]*this.width;i+=this.width) {
      if(this.solid[i] || this.water[i]>=1 || this.lava[i]) continue;
      const amount=Math.min(.09,1-this.water[i]);
      this.water[i]+=amount;
      if(this.muddyInflow) this.swamp[i]+=amount;
      moved=true;
      if(listener) this.recordFlow('water',i,amount,listener);
    }
    return moved;
  }

  private isSandAnchor(tile:number) {
    const material=this.solid[tile];
    return !!material && material!==Material.Sand;
  }

  private sandAnchorThrough(tile:number,x:number) {
    const material=this.solid[tile];
    if(material!==Material.Sand) return !!material;
    return this.isSandAnchor(tile-this.width) || this.isSandAnchor(tile+this.width) ||
      x>0 && this.isSandAnchor(tile-1) || x+1<this.width && this.isSandAnchor(tile+1);
  }

  private sandAnchored(tile:number,x:number) {
    // Sand can hang from solid terrain one or two steps away along shared edges.
    return this.sandAnchorThrough(tile-this.width,x) || this.sandAnchorThrough(tile+this.width,x) ||
      x>0 && this.sandAnchorThrough(tile-1,x-1) || x+1<this.width && this.sandAnchorThrough(tile+1,x+1);
  }

  private fallSand(occupied?:SandOccupancy,listener?:FlowListener) {
    const left=this.basin?.left ?? this.left,right=this.basin?.right ?? this.right;
    const low=this.basin?.bottom ?? this.activeBottom,high=this.basin?.top ?? this.activeTop;
    if(!this.sandColumns) {
      // Seed from the layout once. Later terrain edits wake nearby columns.
      this.sandColumns=new Set();
      for(let y=low;y<high;y++)for(let x=left;x<=right;x++) {
        const tile=x+y*this.width;
        if(this.solid[tile]===Material.Sand && !this.solid[tile-this.width]) this.sandColumns.add(tile%this.width);
      }
    }
    let water=false,lava=false;
    for(const x of this.sandColumns) {
      if(x<left || x>right)continue;
      let active=false;
      // Visit lower rows first so each tile drops only one row per update.
      for(let y=low;y<high;y++) {
        let top=x+y*this.width;
        const below=top-this.width;
        if(this.solid[top]!==Material.Sand || this.solid[below] || this.sandAnchored(top,x)) continue;
        active=true;
        if(occupied?.(x+.5,y-.5)) continue;

        // A contiguous stack shifts as a unit. Only the ends change terrain
        // material, even though each grain carries its dig damage down a row.
        const bottom=y-1;
        this.invalidateTerrain(x,bottom);
        while(this.solid[top+this.width]===Material.Sand && !this.sandAnchored(top+this.width,x) && !occupied?.(x+.5,y+.5)) {
          this.damage[top-this.width]=this.damage[top];
          top+=this.width;
          y++;
        }
        this.damage[top-this.width]=this.damage[top];this.damage[top]=0;
        if(listener) {
          // Measure the nearest part of the falling column, even for tall stacks.
          const dx=x+.5-listener.x,dy=Math.max(0,bottom+.5-listener.y,listener.y-(y-.5));
          const proximity=Math.max(0,1-(dx*dx+dy*dy)/(FLOW_SOUND_RADIUS*FLOW_SOUND_RADIUS));
          this.nearbySand+=Math.min(4,y-bottom)*proximity*proximity;
        }

        // Displace liquid into the space the stack leaves above it.
        water ||= this.water[below]>0;
        lava ||= this.lava[below]>0;
        // Water displaced above the surface returns to the surrounding pool.
        const overflow=this.waterline && y>=this.waterline[x];
        this.water[top]=overflow ? 0 : this.water[below];
        this.water[below]=0;
        this.swamp[top]=overflow ? 0 : this.swamp[below];this.swamp[below]=0;
        this.lava[top]=this.lava[below];this.lava[below]=0;
        this.solid[below]=Material.Sand;this.solid[top]=Material.Air;
        this.invalidateTerrain(x,y);
      }
      if(!active) this.sandColumns.delete(x);
    }
    return {water,lava};
  }

  // Spread a local loss through submerged neighbours before the row above
  // falls into it. Only move between supported cells under deep water, so
  // an open drain or a falling sheet keeps its normal downward momentum.
  private shareWater(i:number,left:number,right:number) {
    const {water,solid,width:w}=this;
    if(water[i+w]<.94 || water[i]>.999 || !solid[i-w] && water[i-w]<.94)return;
    const row=i-i%w;
    const full=(j:number)=>water[j]===1 && water[j+w]>=.94 && (solid[j-w] || water[j-w]>=.94)
      && !this.basin?.pools?.protectedCells[j] && !this.spillways?.[j];
    let a=i,b=i;
    while(a>Math.max(i-4,row+left) && full(a-1))a--;
    while(b<Math.min(i+4,row+right) && full(b+1))b++;
    // Relay from the nearest cells first. Each step replaces its neighbours'
    // contributions minus one share, preserving both water and dissolved mud.
    const share=(1-water[i])/(b-a+1);
    for(let j=i-1;j>=a;j--)this.transfer('water',j,j+1,share*(j-a+1));
    for(let j=i+1;j<=b;j++)this.transfer('water',j,j-1,share*(b-j+1));
  }

  private sweep(liquid:Liquid, fallRate:number, levelRate:number, listener?:FlowListener) {
    const mass=this[liquid];
    const left=this.basin?.left ?? this.left,right=this.basin?.right ?? this.right;
    const low=this.basin?.bottom ?? this.activeBottom,high=this.basin?.top ?? this.activeTop;
    let moved=false;
    // Visit lower rows first so new fluid cannot fall twice in one sweep.
    for (let y=low;y<high;y++) {
      for (let x=left; x<=right; x++) {
        const i = x + y * this.width;
        if(!mass[i] || this.basin?.pools?.protectedCells[i]) continue;
        if(liquid==='lava' && mass[i]>=SAND_HEAT_THRESHOLD) {
          this.heatSand(i-this.width);
          this.heatSand(i-1);
          this.heatSand(i+1);
          if(mass[i]>=.95) this.heatSand(i+this.width);
        }
        // A narrow outlet throttles the reservoir, then the jet travels
        // freely. Otherwise a single hole emits an entire tile per sweep,
        // faster than even an open receiving pool can level.
        const below=i-this.width;
        const outlet=this.freeFlow && !this.solid[below] && (this.solid[below-1] || this.solid[below+1]) &&
          !this.solid[below-this.width] && mass[below-this.width]<.95;
        const amount=outlet ? Math.min(mass[i],.42) : mass[i];
        if(this.transfer(liquid,i,below,amount*fallRate,listener)){
          moved=true;
          if(liquid==='water')this.shareWater(i,left,right);
        }
      }
    }
    const support=this.freeFlow ? this.support ??= new Uint8Array(this.width) : undefined;
    support?.fill(2,left,right+1);
    // Alternate direction to avoid a permanent left/right bias.
    for (let y=low;y<high;y++) {
      let impact=false;
      if(support)for(let x=left;x<=right;x++){
        const below=x+(y-1)*this.width;
        // A pool can spread on impact while the incoming column is full.
        // Require lateral support too, so a dense jet stays a jet.
        // 2 supports another layer, 1 can level but cannot support
        // another layer. This stops a full jet fanning out in midair.
        const side=Math.max(this.solid[below-1] || mass[below-1],this.solid[below+1] || mass[below+1]);
        support[x]=this.solid[below] ? 2 : support[x]===2 && mass[below]>.35 ? (side>.65 ? 2 : 1) : 0;
        const here=below+this.width;
        if(support[x] && mass[here]>0 && mass[here+this.width]>.04 && mass[here]<.98)impact=true;
      }
      // A reverse pass through the receiving pool levels the small crest
      // either side of impact. Never pull more liquid out over the lip.
      const passes=impact && liquid==='water' ? 2 : 1;
      for(let pass=0;pass<passes;pass++){
        const reverse=this.odd !== (pass===1);
        for(let n=left;n<right;n++){
          const x=reverse ? right-1-(n-left) : n;
          const a=x+y*this.width,b=a+1;
          const diff=(mass[a]-mass[b])*levelRate;
          if(!diff || support && !support[diff>0 ? x : x+1])continue;
          if(pass && (!support?.[x] || !support[x+1] || !mass[a] || !mass[b]))continue;
          const from=diff>0 ? a : b;
          if(this.transfer(liquid,from,diff>0 ? b : a,Math.abs(diff),listener)){
            moved=true;
            if(liquid==='water')this.shareWater(from,left,right);
          }
        }
      }
    }
    return moved;
  }

  private transfer(liquid:Liquid, from:number, to:number, requested:number, listener?:FlowListener) {
    const pools=this.basin?.pools;
    if(pools && (pools.protectedCells[from] || pools.protectedCells[to]))return false;
    // Goldshaft uses the dissolved fraction of water for acid. A clay
    // plug consumes some of it. Clean water dilutes the rest as it flows.
    if(this.basin && liquid==='water' && this.solid[to]===Material.Clay &&
      requested>.1 && this.swamp[from]>.4 && !this.isReinforced(to)){
      this.swamp[from]-=.4;
      pools?.track(from,to);
      this.change(to%this.width,Math.floor(to/this.width),Material.Air);
      this.onCooled?.(to);
    }
    if(this.solid[to]) return false;
    const mass=this[liquid];
    if(liquid==='water' && this.swamp[from]>0) requested*=1-.76*Math.min(1,this.swamp[from]/mass[from]);
    if(requested<.0001) return false;
    const other=liquid==='water' ? this.lava : this.water;
    const residue=other[to];
    if(residue>0) {
      pools?.track(from,to);
      const minimum=liquid==='water' ? .04 : VISIBLE_FLUID;
      if(requested>=minimum) {
        // Obsidian always replaces the lava cell.
        const waterCell=liquid==='water' ? from : to;
        const lavaCell=liquid==='lava' ? from : to;
        const coolingWater=liquid==='water' ? requested : this.water[waterCell];
        const consumed=Math.min(.18,coolingWater);
        this.moveSwamp(waterCell,consumed);
        this.water[waterCell]-=consumed;
        this.lava[lavaCell]=0;
        this.change(lavaCell%this.width,Math.floor(lavaCell/this.width),Material.Obsidian);
        this.cooled++;
        this.onCooled?.(lavaCell);
        this.liquidsReacted=true;
        return true;
      }
      if(residue>=VISIBLE_FLUID) return false;
      // Small contacts use up equal amounts. Once the trace is gone, the
      // remaining liquid can drain through the cell.
      const reacted=Math.min(requested,residue);
      this.moveSwamp(liquid==='water' ? from : to,reacted);
      mass[from]-=reacted;
      other[to]-=reacted;
      requested-=reacted;
      this.liquidsReacted=true;
      if(requested<=0 || mass[to]>=1) return true;
    }
    const amount=Math.min(requested,1-mass[to]);
    if(amount<=0) return false;
    pools?.track(from,to);
    if(liquid==='water') {
      if(amount>=VISIBLE_FLUID && Math.abs(to-from)===1 && this.solid[from-this.width] && !this.solid[to-this.width]) {
        const edge=Math.min(from,to);
        this.runoffCells.push(edge);
        this.runoff[edge]=(to-from)*amount*(1-this.swamp[from]/mass[from]);
      }
      // Catch runoff on entry. A lateral sweep can move water past the
      // spillway in a single tick if we wait until the end of the sweep.
      if(this.spillways?.[to]) {
        this.moveSwamp(from,amount);
        mass[from]-=amount;
        return true;
      }
      this.moveSwamp(from,amount,to);
    }
    mass[from]-=amount;
    mass[to]+=amount;
    if(listener && amount>=VISIBLE_FLUID) this.recordFlow(liquid,to,amount*(from-to===this.width ? 1 : .45),listener);
    return true;
  }

  private recordFlow(liquid:Liquid,to:number,amount:number,listener:FlowListener) {
    const dx=to%this.width+.5-listener.x,dy=Math.floor(to/this.width)+.5-listener.y;
    const proximity=Math.max(0,1-(dx*dx+dy*dy)/(FLOW_SOUND_RADIUS*FLOW_SOUND_RADIUS));
    this.nearbyFlow[liquid]+=amount*proximity*proximity;
  }

  private moveSwamp(from:number,amount:number,to?:number) {
    if(!this.swamp[from]) return;
    const mud=Math.min(this.swamp[from],amount*this.swamp[from]/this.water[from]);
    this.swamp[from]-=mud;
    if(to!==undefined) this.swamp[to]+=mud;
  }
}
