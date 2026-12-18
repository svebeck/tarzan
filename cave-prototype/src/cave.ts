import { WIDTH, HEIGHT, SHELF, SANDBOX_SWAMP, Material, generate } from './generator.ts';
import { CHUNK_SIZE, contour, type Chunk } from './contour.ts';
import type {Chute} from './watercourses.ts';
import { pickaxeAim } from './tool-aim.ts';
export { WIDTH, HEIGHT, SHELF, SPAWN, Material } from './generator.ts';
export const PICKAXE_REACH = 1;
export const HAND_REACH = 1.8;
export const VISIBLE_FLUID = .008;
export const MATERIAL_HARDNESS:Readonly<Record<number,number>> = {
  [Material.Air]:0,[Material.Bedrock]:4,[Material.Clay]:1,[Material.Stone]:2,[Material.Obsidian]:3,
  [Material.Grass]:.55,[Material.Dirt]:.75,[Material.Sand]:.4,[Material.Snow]:.25,[Material.Foundation]:2.7,
  [Material.Ice]:2,[Material.Wood]:1.25,[Material.Gravel]:.85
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
  pickaxe:{[Material.Grass]:2,[Material.Dirt]:2,[Material.Sand]:3,[Material.Snow]:3,[Material.Clay]:1,
    [Material.Stone]:2,[Material.Obsidian]:3,[Material.Foundation]:5,
    [Material.Ice]:2,[Material.Wood]:3,[Material.Gravel]:2}
};
// Keep partial work when switching tools. Every strike count divides this value.
const TILE_DAMAGE=60;
type Liquid = 'water' | 'lava';
type FlowListener = {x:number;y:number};
type SandOccupancy = (x:number,y:number)=>boolean;
const FLOW_SOUND_RADIUS=12;
type DiagonalDigHit = {tile:number; bevel?:{x:number;y:number;side:number;vertical:number}};
// Swamp is the muddy portion of the water volume, so it moves and mixes with it.
export type CaveLayout = {solid:Uint8Array; water:Float32Array; lava:Float32Array; swamp?:Float32Array; waterline?:Uint8Array; chutes?:readonly Chute[]};

export function inPickaxeReach(x:number,y:number,px:number,py:number) {
  return Math.max(Math.abs(x-Math.floor(px)),Math.abs(y-Math.floor(py)))<=PICKAXE_REACH;
}

export class Cave {
  solid: Uint8Array;
  private damage = new Uint8Array(WIDTH * HEIGHT);
  private dirty = new Set<number>();
  private cache = new Map<number,Chunk>();
  readonly columns = Math.ceil((WIDTH-1)/CHUNK_SIZE);
  water = new Float32Array(WIDTH * HEIGHT);
  lava = new Float32Array(WIDTH * HEIGHT);
  readonly swamp = new Float32Array(WIDTH * HEIGHT);
  revision = 0;
  waterRevision = 0;
  lavaRevision = 0;
  // Signed water crossing a downhill tile edge in the latest liquid step.
  private readonly runoff=new Float32Array(WIDTH*HEIGHT);
  readonly nearbyFlow={water:0,lava:0};
  nearbySand=0;
  private settled = false;
  readonly chutes:readonly Chute[];
  private readonly spillways?:Uint8Array;
  private readonly waterline?:Uint8Array;
  private readonly muddyInflow:boolean;
  private sandColumns?:Set<number>;
  private liquidsReacted = false;
  mined = 0;
  cooled = 0;
  onTileBroken?: (x:number,y:number,material:number)=>void;
  private odd = false;

  constructor(seed = 1479,layout?:CaveLayout) {
    this.chutes=layout?.chutes ?? [];
    if(this.chutes.length) {
      this.spillways=new Uint8Array(WIDTH*HEIGHT);
      for(const {drain,source} of this.chutes) {
        for(let y=drain.y;y<=source.y;y++) this.spillways[drain.x+y*WIDTH]=1;
      }
    }
    this.waterline=layout?.waterline;
    this.muddyInflow=!!layout?.swamp;
    this.solid=layout ? layout.solid.slice() : generate(seed);
    if(layout) {
      this.water.set(layout.water);
      this.lava.set(layout.lava);
      if(layout.swamp) this.swamp.set(layout.swamp);
    } else {
      for(let x=4;x<14;x++) for(let y=SHELF;y<SHELF+4;y++) this.water[x+y*WIDTH]=1;
      for(let x=22;x<30;x++) for(let y=SHELF-2;y<SHELF;y++) this.lava[x+y*WIDTH]=1;
      const {left,right,bottom,surface}=SANDBOX_SWAMP;
      for(let y=bottom;y<surface;y++) for(let x=left;x<right;x++) {
        const i=x+y*WIDTH;
        if(!this.solid[i]) this.water[i]=this.swamp[i]=Math.min(1,surface-y);
      }
    }
    for(let i=0;i<this.columns*Math.ceil((HEIGHT-1)/CHUNK_SIZE);i++) this.dirty.add(i);
  }

  get chunks() {
    for(const id of this.dirty) {
      this.cache.set(id,contour(this.solid,WIDTH,HEIGHT,
        (id%this.columns)*CHUNK_SIZE,Math.floor(id/this.columns)*CHUNK_SIZE,this.revision));
    }
    this.dirty.clear();
    return this.cache;
  }

  private change(x:number,y:number,material:number) {
    const tile=x+y*WIDTH;
    this.solid[tile]=material;
    if(this.sandColumns && (material===Material.Air || material===Material.Sand)) {
      // Only wake columns with sand close enough to have used the edited tile as support.
      for(let col=Math.max(0,x-2);col<=Math.min(WIDTH-1,x+2);col++) {
        const reach=2-Math.abs(col-x);
        for(let row=Math.max(1,y-reach);row<=Math.min(HEIGHT-1,y+reach);row++) {
          if(this.solid[col+row*WIDTH]!==Material.Sand) continue;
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
      if(sx>=0 && sy>=0 && sx<WIDTH-1 && sy<HEIGHT-1)
        this.dirty.add(Math.floor(sx/CHUNK_SIZE)+Math.floor(sy/CHUNK_SIZE)*this.columns);
    }
  }

  private breakTile(i:number) {
    const x=i%WIDTH,y=Math.floor(i/WIDTH),material=this.solid[i];
    this.damage[i]=0;
    this.change(x,y,Material.Air);
    this.mined++;
    this.onTileBroken?.(x,y,material);
  }

  openGate(x:number,y:number,height:number) {
    for(let row=y;row<y+height;row++) this.change(x,row,Material.Air);
  }

  closeGate(x:number,y:number,height:number,material:number=Material.Bedrock) {
    for(let row=y;row<y+height;row++) this.change(x,row,material);
  }

  inside(x: number, y: number) {
    return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;
  }

  waterSurfaceAt(x:number,y:number) {
    const column=Math.floor(x),row=Math.floor(y);
    if(!this.inside(column,row)) return -1;
    const wet=(r:number)=>!this.solid[column+r*WIDTH] && this.water[column+r*WIDTH]>=VISIBLE_FLUID;
    if(!wet(row)) return -1;
    let bottom=row;
    while(bottom>0 && wet(bottom-1)) bottom--;
    // Like the water mesh, compress a connected band of partial cells to its
    // actual fill height while leaving gaps under ledges and between pools.
    let surface=bottom;
    for(let r=bottom;r<HEIGHT && wet(r);r++) surface+=this.water[column+r*WIDTH];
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
    if(column<0 || column>=WIDTH) return 0;
    const row=Math.floor(footY);
    let flow=0;
    for(let y=row;y<=row+1;y++) {
      if(y>=1 && y<HEIGHT) flow=Math.max(flow,downhill*this.runoff[column+y*WIDTH]);
    }
    return flow;
  }

  swampAt(x:number,y:number) {
    const column=Math.floor(x),row=Math.floor(y);
    if(!this.inside(column,row) || !this.swamp[column+row*WIDTH]) return 0;
    const cell=column+row*WIDTH;
    return this.isWaterAt(x,y) ? Math.min(1,this.swamp[cell]/this.water[cell]) : 0;
  }

  canDig(x: number, y: number, px: number, py: number, mode:DigMode='pickaxe') {
    if(!this.inside(x,y)) return false;
    const tool=digTool(mode);
    if(!DIG_STROKES[tool][this.solid[x+y*WIDTH]]) return false;
    return tool==='hands' ? Math.hypot(x+.5-px,y+.5-py)<=HAND_REACH : inPickaxeReach(x,y,px,py);
  }

  diagonalDigHits(x:number,y:number,px:number,py:number,direction:{x:number;y:number},headY=py) {
    const side=Math.sign(direction.x), vertical=Math.sign(direction.y);
    const hits:DiagonalDigHit[]=[];
    const corner=x+y*WIDTH;
    const hasCorner=this.inside(x,y) && inPickaxeReach(x,y,px,py) && this.solid[corner]!==Material.Air;
    if(this.canDig(x,y,px,py)) hits.push({tile:corner});

    // At an uphill overhang the miner's head can already be in the row
    // above their center. Check that row's headroom even after the first
    // strike has removed one of the rocks forming the bevel.
    if(vertical>0 && Math.floor(headY)===y && inPickaxeReach(x,y,px,py) &&
      this.inside(x-side,y) && this.solid[x-side+y*WIDTH]===Material.Air) {
      const above=y+1, upperHits:DiagonalDigHit[]=[];
      for(const tx of [x-side,x]) {
        if(this.canDig(tx,above,px,headY)) upperHits.push({tile:tx+above*WIDTH});
      }
      if(upperHits.length) return upperHits.concat(hits);
    }

    for(const [tx,ty,bx,by] of [[x-side,y,x-side,y+vertical],[x,y-vertical,x+side,y-vertical]]) {
      const tile=tx+ty*WIDTH;
      if(this.canDig(tx,ty,px,py)) {
        hits.push({tile});
        continue;
      }
      // Two solid samples sharing the sides of an empty sample's quadrant
      // create a beveled corner inside that sample's tile. Hit its source
      // only where the bevel enters the adjacent tile the player is aiming at.
      if(hasCorner && this.inside(tx,ty) && this.solid[tile]===Material.Air && inPickaxeReach(tx,ty,px,py) &&
        this.inside(bx,by) && this.solid[bx+by*WIDTH]>Material.Bedrock) {
        hits.push({tile:bx+by*WIDTH,bevel:{x:tx,y:ty,side,vertical}});
      }
    }
    return hits;
  }

  digTiles(x: number, y: number, px: number, py: number, mode:DigMode='pickaxe', direction?:{x:number;y:number}, keyboard=false, headY=py) {
    const aim=digTool(mode)==='pickaxe' && direction ? pickaxeAim(direction,keyboard) : undefined;
    if(aim?.x && aim.y) {
      return this.diagonalDigHits(x,y,px,py,aim,headY).map(hit=>hit.tile);
    }
    if(!this.canDig(x,y,px,py,mode)) return [];
    const tiles=[x+y*WIDTH];
    if(aim?.x) {
      const nextY=y+(py<y+.5 ? -1 : 1);
      if(this.canDig(x,nextY,px,py)) tiles.push(x+nextY*WIDTH);
    }
    return tiles;
  }

  dig(x: number, y: number, px: number, py: number, mode:DigMode='pickaxe', direction?:{x:number;y:number}, keyboard=false, headY=py) {
    const tiles=this.digTiles(x,y,px,py,mode,direction,keyboard,headY);
    const strokes=DIG_STROKES[digTool(mode)];
    for(const i of tiles){
      this.damage[i]+=TILE_DAMAGE/strokes[this.solid[i]];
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
        if(!this.inside(x,y) || this.solid[x+y*WIDTH]<=Material.Bedrock) continue;
        const offsetY=Math.max(0,Math.abs(y+.5-cy)-.48);
        if((x+.5-cx)**2+offsetY**2>1.02**2) continue;
        tiles.push(x+y*WIDTH);
      }
    }
    return tiles;
  }

  drillAhead(px:number, py:number, dx:number, dy:number, onCut?:(material:number)=>void) {
    const tiles=this.drillTiles(px,py,dx,dy);
    for(const i of tiles) {
      onCut?.(this.solid[i]);
      this.breakTile(i);
    }
    return tiles.length;
  }

  // Sand falls before the liquids fall and level out. Lava moves less mass per step.
  flow(listener?:FlowListener,sandOccupied?:SandOccupancy) {
    this.nearbyFlow.water=this.nearbyFlow.lava=0;
    // Keep the last reading between sand updates, which run at half the liquid rate.
    if(!this.odd) this.nearbySand=0;
    const displaced=!this.odd && this.sandColumns?.size!==0 ? this.fallSand(sandOccupied,listener) : undefined;
    // A full sweep without a transfer leaves both sweep directions at rest.
    // Digging, drilling and cooling all invalidate this through change().
    if(!this.settled) {
      this.runoff.fill(0);
      this.liquidsReacted=false;
      const inflow=this.waterline && this.floodFromBehind(this.waterline,listener);
      let supplied=false;
      for(const {source:{x,y}} of this.chutes) {
        const i=x+y*WIDTH;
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
    this.odd=!this.odd;
  }

  // Open water lies behind the island and swamp. Even isolated excavations
  // fill up to the local surface, then settle by normal gravity.
  private floodFromBehind(waterline:Uint8Array,listener?:FlowListener) {
    let moved=false;
    for(let x=0;x<WIDTH;x++) for(let i=x;i<waterline[x]*WIDTH;i+=WIDTH) {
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
    return this.isSandAnchor(tile-WIDTH) || this.isSandAnchor(tile+WIDTH) ||
      x>0 && this.isSandAnchor(tile-1) || x+1<WIDTH && this.isSandAnchor(tile+1);
  }

  private sandAnchored(tile:number,x:number) {
    // Sand can hang from solid terrain one or two steps away along shared edges.
    return this.sandAnchorThrough(tile-WIDTH,x) || this.sandAnchorThrough(tile+WIDTH,x) ||
      x>0 && this.sandAnchorThrough(tile-1,x-1) || x+1<WIDTH && this.sandAnchorThrough(tile+1,x+1);
  }

  private fallSand(occupied?:SandOccupancy,listener?:FlowListener) {
    if(!this.sandColumns) {
      // Seed from the layout once. Later terrain edits wake nearby columns.
      this.sandColumns=new Set();
      for(let tile=WIDTH;tile<this.solid.length;tile++) {
        if(this.solid[tile]===Material.Sand && !this.solid[tile-WIDTH]) this.sandColumns.add(tile%WIDTH);
      }
    }
    let water=false,lava=false;
    for(const x of this.sandColumns) {
      let active=false;
      // Visit lower rows first so each tile drops only one row per update.
      for(let y=1;y<HEIGHT;y++) {
        let top=x+y*WIDTH;
        const below=top-WIDTH;
        if(this.solid[top]!==Material.Sand || this.solid[below] || this.sandAnchored(top,x)) continue;
        active=true;
        if(occupied?.(x+.5,y-.5)) continue;

        // A contiguous stack shifts as a unit. Only the ends change terrain
        // material, even though each grain carries its dig damage down a row.
        const bottom=y-1;
        this.invalidateTerrain(x,bottom);
        while(this.solid[top+WIDTH]===Material.Sand && !this.sandAnchored(top+WIDTH,x) && !occupied?.(x+.5,y+.5)) {
          this.damage[top-WIDTH]=this.damage[top];
          top+=WIDTH;
          y++;
        }
        this.damage[top-WIDTH]=this.damage[top];this.damage[top]=0;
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

  private sweep(liquid:Liquid, fallRate:number, levelRate:number, listener?:FlowListener) {
    const mass=this[liquid];
    let moved=false;
    // Visit lower rows first so new fluid cannot fall twice in one sweep.
    for (let y = 1; y < HEIGHT; y++) {
      for (let x = 1; x < WIDTH - 1; x++) {
        const i = x + y * WIDTH;
        if(mass[i] && this.transfer(liquid,i,i-WIDTH,mass[i]*fallRate,listener)) moved=true;
      }
    }
    // Alternate direction to avoid a permanent left/right bias.
    for (let y = 1; y < HEIGHT; y++) {
      for (let n = 1; n < WIDTH - 2; n++) {
        const x = this.odd ? WIDTH - 2 - n : n;
        const a = x + y * WIDTH, b = a + 1;
        const diff=(mass[a]-mass[b])*levelRate;
        if(diff>0 ? this.transfer(liquid,a,b,diff,listener) : diff<0 && this.transfer(liquid,b,a,-diff,listener))
          moved=true;
      }
    }
    return moved;
  }

  private transfer(liquid:Liquid, from:number, to:number, requested:number, listener?:FlowListener) {
    if(this.solid[to]) return false;
    const mass=this[liquid];
    if(liquid==='water' && this.swamp[from]>0) requested*=1-.76*Math.min(1,this.swamp[from]/mass[from]);
    if(requested<.0001) return false;
    const other=liquid==='water' ? this.lava : this.water;
    const residue=other[to];
    if(residue>0) {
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
        this.change(lavaCell%WIDTH,Math.floor(lavaCell/WIDTH),Material.Obsidian);
        this.cooled++;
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
    if(liquid==='water') {
      if(amount>=VISIBLE_FLUID && Math.abs(to-from)===1 && this.solid[from-WIDTH] && !this.solid[to-WIDTH]) {
        this.runoff[Math.min(from,to)]=(to-from)*amount*(1-this.swamp[from]/mass[from]);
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
    if(listener && amount>=VISIBLE_FLUID) this.recordFlow(liquid,to,amount*(from-to===WIDTH ? 1 : .45),listener);
    return true;
  }

  private recordFlow(liquid:Liquid,to:number,amount:number,listener:FlowListener) {
    const dx=to%WIDTH+.5-listener.x,dy=Math.floor(to/WIDTH)+.5-listener.y;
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
