import type {Cave} from './cave.ts';

type Terrain=Pick<Cave,'solid'|'water'|'lava'|'swamp'>;
type PoolEdit=[material:number,water:number,lava:number,acid:number];
export type PoolSave={from:number;edits:[number,PoolEdit][]};

// Choose small patches of natural air independently in each streaming strip.
// Their edges can be open. The normal liquid solver handles any spill.
export class MinePools {
  private readonly native:Uint8Array;
  readonly protectedCells:Uint8Array;
  // Authored terrain may allow runoff but must never trigger a cave-in.
  readonly reserved:Uint8Array;
  private readonly edits=new Map<number,PoolEdit>();
  private readonly changed=new Set<number>();
  private readonly from:number;
  private readonly width:number;
  private readonly height:number;
  private readonly strip:number;
  private focus?:{left:number;right:number;bottom:number;top:number;pools:MinePools};

  constructor(width:number,height:number,strip:number,previousDepth:number,save?:PoolSave){
    this.width=width;this.height=height;this.strip=strip;
    this.from=save?.from ?? Math.max(34,previousDepth+24);
    this.native=new Uint8Array(width*height);
    this.protectedCells=new Uint8Array(width*height);
    this.reserved=new Uint8Array(width*height);
    for(const [key,edit] of save?.edits ?? [])this.edits.set(key,edit);
  }

  sample(i:number,hollow:boolean){
    this.native[i]=Number(hollow);
  }

  reserve(start:number,end=start+1){
    this.native.fill(0,start,end);
    this.reserved.fill(1,start,end);
  }

  generate(terrain:Terrain,surface:number,begin:number,end:number,
    roll:(column:number,depth:number,stream:number)=>number,region:(depth:number)=>number){
    const {solid,water,lava,swamp}=terrain;
    const {width:w,native,protectedCells}=this;
    const cells:number[]=[];
    for(let i=begin*w;i<end*w;i++){
      if(protectedCells[i] || solid[i])native[i]=0;
    }
    for(let i=begin*w;i<end*w;i++){
      if(!native[i])continue;
      const y=Math.floor(i/w),x=i%w;
      const start=Math.floor(y/this.strip)*this.strip*w,stop=start+this.strip*w;
      let left=x,right=x,top=y;
      cells.length=0;
      cells.push(i);
      native[i]=0;
      for(const j of cells){
        const col=j%w,row=Math.floor(j/w);
        left=Math.min(left,col);right=Math.max(right,col);top=Math.max(top,row);
        for(const k of [j-w,j-1,j+1,j+w]){
          if(k<start || k>=stop || !native[k])continue;
          native[k]=0;
          cells.push(k);
        }
      }
      const d=surface-1-y;
      if(d<this.from || right===left || top===y ||
        right-left>15 || top-y>9 || cells.length<4 || cells.length>70)continue;
      const chance=Math.min(.8,.12+(d-34)/800);
      if(roll(x,d,0)>=chance)continue;
      const line=y+Math.min(d-this.from,Math.floor(roll(x,d,2)*Math.min(3,top-y)));
      const depth=surface-1-line,zone=region(depth),kind=roll(x,d,1);
      const hot=depth>=120 && kind<(zone===3 || zone===5 ? .72 : .17);
      const acid=!hot && depth>=280 && kind>(zone===4 ? .48 : .82);
      for(const j of cells){
        const h=Math.floor(j/w);
        if(h>line)continue;
        const amount=h===line ? .65 : 1;
        if(hot)lava[j]=amount;
        else water[j]=amount;
        if(acid)swamp[j]=amount;
      }
    }
    // Apply changed fluid and reaction products after seeding the untouched rock.
    for(const [key,[rock,wet,hot,acid]] of this.edits){
      const y=surface-1-Math.floor(key/w);
      if(y<begin || y>=end)continue;
      const i=y*w+key%w;
      solid[i]=rock;water[i]=wet;lava[i]=hot;swamp[i]=acid;
      this.changed.add(i);
    }
  }

  // Keep the normal liquid solver local. A stable area lets quiet pools sleep.
  nearby(x:number,y:number){
    const left=Math.max(1,Math.floor(x/16)*16-16);
    const bottom=Math.max(1,Math.floor(y/16)*16-16);
    if(this.focus?.left!==left || this.focus.bottom!==bottom){
      this.focus={left,right:Math.min(this.width-2,left+47),bottom,top:Math.min(this.height,bottom+48),pools:this};
    }
    return this.focus;
  }

  track(from:number,to:number){
    this.changed.add(from);this.changed.add(to);
  }

  capture(cave:Terrain,surface:number){
    for(const i of this.changed){
      const key=(surface-1-Math.floor(i/this.width))*this.width+i%this.width;
      this.edits.set(key,[cave.solid[i],cave.water[i],cave.lava[i],cave.swamp[i]]);
    }
  }

  shift(dy:number){
    const offset=dy*this.width;
    const previous=[...this.changed];
    this.changed.clear();
    for(const i of previous)if(i+offset>=0 && i+offset<this.protectedCells.length)this.changed.add(i+offset);
    for(const mask of [this.protectedCells,this.reserved]){
      if(offset>0)mask.copyWithin(offset,0).fill(0,0,offset);
      else mask.copyWithin(0,-offset).fill(0,Math.max(0,mask.length+offset));
    }
  }

  save():PoolSave{return {from:this.from,edits:[...this.edits]};}
}
