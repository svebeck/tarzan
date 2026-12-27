import type {Game} from './game.ts';
import {Material as M} from './generator.ts';

type Point={x:number;y:number};
type Kind='ore'|'water'|'lava';
type Rift={kind:Kind;x:number;depth:number;dir:number};
export type TremorSave={strain:number;cooldown:number;spent:number[];rift?:Rift};

const warning=3.5;
const layers=64;
const start=100;
const friable=new Set<number>([M.Stone,M.Gravel,M.Dirt,M.Clay,M.Ice,M.Crystal]);
const shapes={
  ore:[[0,0],[0,1],[1,1],[1,2]],
  water:[[0,0],[1,0],[0,1],[1,1],[1,2]],
  lava:[[0,0],[0,1],[1,1]]
};
const warnings={ore:'Tremor · Ore seam cracking',water:'Tremor · Water behind the rock',lava:'Tremor · Magma breaking through'};

// A band can slip once. Store the mouth in absolute rows so changing the
// loaded strip never moves a warning to a different patch of rock.
export class MineTremors{
  private readonly spent:Set<number>;
  private strain:number;
  private cooldown:number;
  private pending=false;
  private age=0;
  private impact=0;
  rift?:Rift;
  onCue?:(point:Point,kind:Kind,cue:'warning'|'rattle'|'break')=>void;
  private readonly roll:(n:number,band:number)=>number;
  constructor(roll:(n:number,band:number)=>number,save?:TremorSave){
    this.roll=roll;
    this.spent=new Set(save?.spent);
    this.strain=save?.strain ?? 0;
    this.cooldown=save?.cooldown ?? 0;
    this.rift=save?.rift && {...save.rift};
  }
  save():TremorSave{
    return {strain:this.strain,cooldown:this.cooldown,spent:[...this.spent],rift:this.rift && {...this.rift}};
  }
  get progress(){return this.age/warning;}
  get shake(){
    return this.impact*.14+(this.rift ? .035+.04*this.progress : 0);
  }
  excavated(depth:number){
    if(depth<start || this.rift || this.cooldown>0)return;
    const band=Math.floor((depth-start)/layers);
    if(this.spent.has(band))return;
    this.strain++;
    this.pending=true;
  }
  private allowed(game:Game,rift:Rift){
    const mine=game.goldshaft!,cave=game.cave;
    for(const [u,h] of shapes[rift.kind]){
      const x=rift.x+u*rift.dir,y=mine.surface-rift.depth+h,i=x+y*cave.width;
      // Leave a solid cap over the opening. Never drop a floor or cut
      // through an upgrade seam, a lair, a fixture or a cart support.
      if(x<3 || x>=cave.width-3 || y<2 || y>=cave.height-2 ||
        !friable.has(cave.solid[i]) || !cave.solid[i+cave.width] || cave.isReinforced(i) ||
        mine.corruption.eyes.has(i) || mine.echoes.sites.has(i) || mine.pools.reserved[i] || mine.pools.protectedCells[i] || mine.arenaTint(x+.5,y) ||
        mine.stationAtRail(x,y) || mine.carts.supportsRail(x,y) ||
        mine.caches.some(c=>Math.abs(c.x-x)<2 && Math.abs(c.y-y)<3))return false;
    }
    return true;
  }
  private locate(game:Game,p:Point,band:number){
    const mine=game.goldshaft!,cave=game.cave;
    const roll=this.roll(1,band);
    const kind=roll<.4?'ore':band>=3 && roll>.7?'lava':'water';
    const first=this.roll(2,band)<.5 ? -1 : 1;
    for(const dir of [first,-first]){
      for(let dx=3;dx>=0;dx--)for(let dy=0;dy<=3;dy++){
        const x=Math.floor(p.x)+dx*dir,y=Math.floor(p.y)+dy;
        const distance=Math.hypot(x+.5-p.x,y+.5-p.y);
        if(distance<1.6 || distance>4.5 || kind==='lava' && dx<2)continue;
        // The exposed edge must be visible from the tunnel.
        const steps=Math.ceil(distance*4);
        let visible=true;
        for(let i=1;i<steps;i++){
          const a=Math.floor(p.x+(x+.5-p.x)*i/steps),b=Math.floor(p.y+(y+.5-p.y)*i/steps);
          if(a===x && b===y)break;
          if(cave.solid[a+b*cave.width]){visible=false;break;}
        }
        const site={kind,x,depth:mine.surface-y,dir} as const;
        if(visible && (!cave.solid[x-dir+y*cave.width] || !cave.solid[x+(y-1)*cave.width]) &&
          this.allowed(game,site))return site;
      }
    }
  }
  step(game:Game,p:Point,dt:number){
    const mine=game.goldshaft!;
    this.impact=Math.max(0,this.impact-2.5*dt);
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!this.rift && !this.pending)return;
    this.pending=false;
    const band=Math.floor((mine.depth(p.y)-start)/layers);
    if(!this.rift){
      if(band<0 || this.spent.has(band) || this.strain<12+Math.floor(this.roll(0,band)*13) ||
         game.inWater || game.inLava || game.grapple.attached || mine.carts.riding || game.activeBoss ||
         game.bossEnding || mine.ruinAt(p) || mine.branchAt(p) || mine.ecosystemAt(p))return;
      this.rift=this.locate(game,p,band);
      if(!this.rift)return;
      this.spent.add(band);
      this.strain=0;
      this.age=0;
      mine.deposited=true;
    }
    const r=this.rift,y=mine.surface-r.depth;
    const point={x:r.x+.5,y:y+.5};
    if(Math.hypot(point.x-p.x,point.y-p.y)>16 || game.activeBoss || game.bossEnding ||
       !this.allowed(game,r)){
      this.quiet();
      return;
    }
    if(!this.age){
      mine.notice=warnings[r.kind];
      this.onCue?.(point,r.kind,'warning');
    }
    const beat=Math.floor(this.age*5);
    this.age+=dt;
    if(beat!==Math.floor(this.age*5))this.onCue?.(point,r.kind,'rattle');
    if(this.age<warning)return;
    if(game.grapple.attached){this.quiet();return;}
    const cave=game.cave;
    for(const [u,h] of shapes[r.kind]){
      const x=r.x+u*r.dir,row=y+h,i=x+row*cave.width;
      if(r.kind==='ore' && !u && !h)mine.ore[i]=Math.max(6,mine.ore[i]);
      cave.fracture(x,row,r.kind==='ore'?undefined:r.kind);
      mine.pools.track(i,i);
    }
    this.onCue?.(point,r.kind,'break');
    this.quiet();
    this.impact=1;
    mine.deposited=true;
  }
  quiet(){
    if(this.rift)this.cooldown=40;
    this.rift=undefined;
    this.age=this.impact=0;
    this.pending=false;
  }
}
