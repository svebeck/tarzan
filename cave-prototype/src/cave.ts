import { WIDTH, HEIGHT, SHELF, Material, generate } from './generator.ts';
import { CHUNK_SIZE, contour, type Chunk } from './contour.ts';
export { WIDTH, HEIGHT, SHELF, SPAWN, Material } from './generator.ts';
export const REACH = 3.25;


export class Cave {
  solid: Uint8Array;
  private damage = new Uint8Array(WIDTH * HEIGHT);
  private dirty = new Set<number>();
  private cache = new Map<number,Chunk>();
  readonly columns = Math.ceil((WIDTH-1)/CHUNK_SIZE);
  water = new Float32Array(WIDTH * HEIGHT);
  lava = new Uint8Array(WIDTH * HEIGHT);
  revision = 0;
  mined = 0;
  cooled = 0;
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
    this.revision++;
    // A changed sample can touch four squares, including across chunk seams.
    for(let sy=y-1;sy<=y;sy++) for(let sx=x-1;sx<=x;sx++){
      if(sx>=0 && sy>=0 && sx<WIDTH-1 && sy<HEIGHT-1)
        this.dirty.add(Math.floor(sx/CHUNK_SIZE)+Math.floor(sy/CHUNK_SIZE)*this.columns);
    }
  }

  inside(x: number, y: number) {
    return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT;
  }

  canDig(x: number, y: number, px: number, py: number) {
    return this.inside(x, y) && this.solid[x + y * WIDTH] > Material.Bedrock
      && Math.hypot(x + 0.5 - px, y + 0.5 - py) <= REACH;
  }

  dig(x: number, y: number, px: number, py: number) {
    if (!this.canDig(x, y, px, py)) return false;
    // Two samples of headroom let the upright capsule follow a horizontal cut.
    for (const row of [y,y+1]) {
      if(!this.canDig(x,row,px,py)) continue;
      const i=x+row*WIDTH, material=this.solid[i];
      const strength=material===Material.Clay ? 1 : material===Material.Obsidian ? 3 : 2;
      if(++this.damage[i]<strength) continue;
      this.damage[i]=0;
      this.change(x,row,Material.Air);
      this.mined++;
    }
    return true;
  }

  drillAhead(px:number, py:number, dx:number, dy:number) {
    const cx=px+1.05*dx, cy=py+1.05*dy;
    let removed=0;
    // Sweep a capsule-sized bore ahead of the miner, including diagonal cuts.
    for(let y=Math.floor(cy-1.6); y<=Math.ceil(cy+1.6); y++) {
      for(let x=Math.floor(cx-1.2); x<=Math.ceil(cx+1.2); x++) {
        if(!this.inside(x,y) || this.solid[x+y*WIDTH]<=Material.Bedrock) continue;
        const offsetY=Math.max(0,Math.abs(y+.5-cy)-.48);
        if((x+.5-cx)**2+offsetY**2>1.02**2) continue;
        this.damage[x+y*WIDTH]=0;
        this.change(x,y,Material.Air);
        removed++;
      }
    }
    this.mined+=removed;
    return removed;
  }

  // A finite volume of water falls, then levels out between adjacent cells.
  // Alternating the horizontal sweep prevents a permanent left/right bias.
  flow() {
    for (let y = 1; y < HEIGHT; y++) {
      for (let x = 1; x < WIDTH - 1; x++) {
        const i = x + y * WIDTH;
        this.transfer(i, i - WIDTH, this.water[i]);
      }
    }
    for (let y = 1; y < HEIGHT; y++) {
      for (let n = 1; n < WIDTH - 2; n++) {
        const x = this.odd ? WIDTH - 2 - n : n;
        const a = x + y * WIDTH, b = a + 1;
        const diff = (this.water[a] - this.water[b]) * 0.48;
        if (diff > 0) this.transfer(a, b, diff);
        else this.transfer(b, a, -diff);
      }
    }
    this.odd = !this.odd;
  }

  private transfer(from: number, to: number, requested: number) {
    if (this.solid[to] || requested < 0.0001) return;
    if (this.lava[to]) {
      if (requested < 0.04) return;
      this.water[from] -= Math.min(0.18, requested);
      this.lava[to] = 0;
      this.change(to%WIDTH,Math.floor(to/WIDTH),Material.Obsidian);
      this.cooled++;
      return;
    }
    const amount = Math.min(requested, 1 - this.water[to]);
    this.water[from] -= amount;
    this.water[to] += amount;
  }
}
