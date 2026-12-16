import { WIDTH, HEIGHT, SHELF, Material, generate } from './generator.ts';
import { CHUNK_SIZE, contour, type Chunk } from './contour.ts';
export { WIDTH, HEIGHT, SHELF, SPAWN, Material } from './generator.ts';
export const PICKAXE_REACH = 1;
export const HAND_REACH = 1.8;
export const VISIBLE_FLUID = .008;
export const MATERIAL_HARDNESS:Readonly<Record<number,number>> = {
  [Material.Air]:0,[Material.Bedrock]:4,[Material.Clay]:1,[Material.Stone]:2,[Material.Obsidian]:3
};
const STRAIGHT_AIM_SLOPE = .12;
type Liquid = 'water' | 'lava';
type DiagonalDigHit = {tile:number; bevel?:{x:number;y:number;side:number;vertical:number}};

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
  revision = 0;
  waterRevision = 0;
  lavaRevision = 0;
  private settled = false;
  mined = 0;
  cooled = 0;
  onTileBroken?: (x:number,y:number,material:number)=>void;
  private odd = false;

  constructor(seed = 1479) {
    this.solid = generate(seed);
    for(let x=4;x<14;x++) for(let y=SHELF;y<SHELF+4;y++) this.water[x+y*WIDTH]=1;
    for(let x=22;x<30;x++) for(let y=SHELF-2;y<SHELF;y++) this.lava[x+y*WIDTH]=1;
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
    this.solid[x+y*WIDTH]=material;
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

  inside(x: number, y: number) {
    return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;
  }

  isWaterAt(x:number,y:number) {
    const column=Math.floor(x),row=Math.floor(y);
    if(!this.inside(column,row)) return false;
    const wet=(r:number)=>!this.solid[column+r*WIDTH] && this.water[column+r*WIDTH]>=VISIBLE_FLUID;
    if(!wet(row)) return false;
    let bottom=row;
    while(bottom>0 && wet(bottom-1)) bottom--;
    // Like the water mesh, compress a connected band of partial cells to its
    // actual fill height while leaving gaps under ledges and between pools.
    let surface=bottom;
    for(let r=bottom;r<HEIGHT && wet(r);r++) surface+=this.water[column+r*WIDTH];
    return y<surface;
  }

  canDig(x: number, y: number, px: number, py: number, byHand=false) {
    if(!this.inside(x,y)) return false;
    const material=this.solid[x+y*WIDTH];
    return byHand ? material===Material.Clay && Math.hypot(x+.5-px,y+.5-py)<=HAND_REACH :
      material>Material.Bedrock && inPickaxeReach(x,y,px,py);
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

  digTiles(x: number, y: number, px: number, py: number, byHand=false, direction?:{x:number;y:number}, keyboard=false, headY=py) {
    if(!byHand && keyboard && direction?.x && direction.y) {
      return this.diagonalDigHits(x,y,px,py,direction,headY).map(hit=>hit.tile);
    }
    if(!this.canDig(x,y,px,py,byHand)) return [];
    const tiles=[x+y*WIDTH];
    if(!byHand && direction && Math.abs(direction.x)>Math.abs(direction.y)*STRAIGHT_AIM_SLOPE) {
      const level=Math.abs(direction.y)<=Math.abs(direction.x)*STRAIGHT_AIM_SLOPE;
      if(level) {
        const nextY=y+(py<y+.5 ? -1 : 1);
        if(this.canDig(x,nextY,px,py)) tiles.push(x+nextY*WIDTH);
      } else {
        const side=Math.sign(direction.x), ahead=x+side;
        // Keep the side-by-side cut inside reach when the first tile is
        // already in the outer column.
        const aheadInReach=inPickaxeReach(ahead,y,px,py);
        const nextX=aheadInReach ? ahead : x-side;
        if(this.canDig(nextX,y,px,py)) tiles.push(nextX+y*WIDTH);
        // The third corner opens the slope toward the miner's height.
        const cornerX=aheadInReach ? ahead : x, cornerY=y-Math.sign(direction.y);
        if(this.canDig(cornerX,cornerY,px,py)) tiles.push(cornerX+cornerY*WIDTH);
      }
    }
    return tiles;
  }

  dig(x: number, y: number, px: number, py: number, byHand=false, direction?:{x:number;y:number}, keyboard=false, headY=py) {
    const tiles=this.digTiles(x,y,px,py,byHand,direction,keyboard,headY);
    for(const i of tiles){
      const material=this.solid[i];
      const strength=byHand ? 4 : MATERIAL_HARDNESS[material];
      if(++this.damage[i]>=strength) this.breakTile(i);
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

  // Both liquids fall, then level out. Lava moves less mass per step.
  flow() {
    // A full sweep without a transfer leaves both sweep directions at rest.
    // Digging, drilling and cooling all invalidate this through change().
    if(!this.settled) {
      const cooledBefore=this.cooled;
      const waterMoved=this.sweep('water',1,.48);
      const lavaMoved=this.sweep('lava',.18,.08);
      const cooled=this.cooled!==cooledBefore;
      if(waterMoved || cooled) this.waterRevision++;
      if(lavaMoved || cooled) this.lavaRevision++;
      this.settled=!waterMoved && !lavaMoved;
    }
    this.odd=!this.odd;
  }

  private sweep(liquid:Liquid, fallRate:number, levelRate:number) {
    const mass=this[liquid];
    let moved=false;
    // Visit lower rows first so new fluid cannot fall twice in one sweep.
    for (let y = 1; y < HEIGHT; y++) {
      for (let x = 1; x < WIDTH - 1; x++) {
        const i = x + y * WIDTH;
        if(mass[i] && this.transfer(liquid,i,i-WIDTH,mass[i]*fallRate)) moved=true;
      }
    }
    // Alternate direction to avoid a permanent left/right bias.
    for (let y = 1; y < HEIGHT; y++) {
      for (let n = 1; n < WIDTH - 2; n++) {
        const x = this.odd ? WIDTH - 2 - n : n;
        const a = x + y * WIDTH, b = a + 1;
        const diff=(mass[a]-mass[b])*levelRate;
        if(diff>0 ? this.transfer(liquid,a,b,diff) : diff<0 && this.transfer(liquid,b,a,-diff))
          moved=true;
      }
    }
    return moved;
  }

  private transfer(liquid:Liquid, from:number, to:number, requested:number) {
    if(this.solid[to] || requested<.0001) return false;
    const waterCell=liquid==='water' ? from : to;
    const lavaCell=liquid==='lava' ? from : to;
    const other=liquid==='water' ? this.lava : this.water;
    if(other[to]>0) {
      const minimum=liquid==='water' ? .04 : VISIBLE_FLUID;
      // Stop mixing at the boundary. Obsidian always replaces the lava cell.
      if(requested<minimum) return false;
      const coolingWater=liquid==='water' ? requested : this.water[waterCell];
      this.water[waterCell]-=Math.min(.18,coolingWater);
      this.lava[lavaCell]=0;
      this.change(lavaCell%WIDTH,Math.floor(lavaCell/WIDTH),Material.Obsidian);
      this.cooled++;
      return true;
    }
    const mass=this[liquid];
    const amount=Math.min(requested,1-mass[to]);
    if(amount<=0) return false;
    mass[from]-=amount;
    mass[to]+=amount;
    return true;
  }
}
