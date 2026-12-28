import type {Game} from './game.ts';
import type {Goldshaft} from './goldshaft.ts';
import {Material as M} from './generator.ts';
import {approach} from './mine-corruption.ts';
import {knockBeats,shellBeats} from './heartbeat.ts';

type Point={x:number;y:number};
type Relic=Point & {depth:number;kind:'maw'|'shell'};
type Note=Point & {delay:number};
type Strike={root:Relic;age:number;length:number;hit:boolean};
export const firstShell=520,firstMaw=720,firstSleeper=1000;
const windup=1.1,lash=.23,retract=.48,rest=2.2;
const rock=new Set<number>([M.Stone,M.Clay,M.Gravel,M.Obsidian,M.Crystal,M.Ice]);

export class MineEchoes {
  readonly sites=new Map<number,Relic>();
  strike?:Strike;
  shell?:Relic;
  lit=false;
  readonly notes:Note[]=[];
  song=0;
  sleeper?:Point;
  onSound?:(at:Point,sound:'rattle'|'snap'|'song'|'knock'|'answer')=>void;

  // Choose from original stone within one streaming strip. Cuts can remove
  // a site but must never promote a different stone on the next visit.
  generate(mine:Goldshaft,raw:Uint8Array|undefined,solid:Uint8Array,w:number,begin:number,end:number,
    sockets:Set<number>|undefined,armour:ReadonlyMap<number,number>,roll:(column:number,depth:number)=>number){
    const previous=[...this.sites.values()];
    this.sites.clear();
    for(const site of previous){
      const y=mine.surface-site.depth-1;
      if(y<0 || y>=solid.length/w || y>=begin && y<end)continue;
      if(site===this.shell){
        const dy=y+.5-site.y;
        for(const note of this.notes)note.y+=dy;
        if(this.sleeper)this.sleeper.y+=dy;
      }
      site.y=y+.5;
      this.sites.set(Math.floor(site.x)+y*w,site);
    }
    const retained=(s:Relic)=>this.sites.get(Math.floor(s.x)+Math.floor(s.y)*w)===s;
    if(this.shell && !retained(this.shell))this.silence();
    if(this.strike && !retained(this.strike.root))this.strike=undefined;
    if(!raw)return;
    for(let row=begin;row<end;row+=8){
      const d=mine.surface-row-1;
      if(d<mine.echoesFrom)continue;
      for(let col=0;col<w;col+=12){
        const chance=roll(col,d);
        const maw=d>=firstMaw && chance<.36;
        if(!maw && chance>(d>=firstMaw ? .58 : .24))continue;
        let best=0,cell=-1;
        for(let y=row+(maw?3:0);y<row+8;y++){
          const depth=mine.surface-y-1;
          if(depth<mine.echoesFrom || maw && depth<firstMaw)continue;
          for(let x=Math.max(3,col);x<Math.min(w-3,col+12);x++){
            const i=x+y*w,j=i-begin*w;
            if(!rock.has(raw[j]) || mine.pools.reserved[i] || mine.pools.protectedCells[i])continue;
            if(maw ? raw[j-w] || raw[j-2*w] || raw[j-3*w] : raw[j-1] && raw[j+1])continue;
            if(mine.stationAtRail(x,y) || mine.arenaTint(x+.5,y))continue;
            const score=roll(x+w,depth);
            if(score>best){best=score;cell=i;}
          }
        }
        if(cell<0 || !rock.has(solid[cell]) || mine.ore[cell] || armour.has(cell))continue;
        const x=cell%w,y=Math.floor(cell/w);
        if(maw && (solid[cell-w] || solid[cell-2*w] || solid[cell-3*w]))continue;
        if(!maw && solid[cell-1] && solid[cell+1])continue;
        // Don't overlap an eye or its veins, even if the player later mines it.
        if(sockets?.has(cell) || sockets?.has(cell-1) || sockets?.has(cell+1) ||
          y>row && sockets?.has(cell-w) || y<row+7 && sockets?.has(cell+w))continue;
        this.sites.set(cell,{x:x+.5,y:y+.5,depth:mine.surface-y-1,kind:maw?'maw':'shell'});
      }
    }
  }

  private silence(){
    this.shell=this.sleeper=undefined;
    this.notes.length=this.song=0;
    this.lit=false;
  }
  clear(){this.silence();this.strike=undefined;}
  remove(i:number){
    const site=this.sites.get(i);
    if(!site)return false;
    if(site===this.shell)this.silence();
    if(site===this.strike?.root)this.strike=undefined;
    return this.sites.delete(i);
  }
  get hint(){
    if(this.strike && this.strike.age<windup+lash)return 'The ceiling is stirring. Step aside or light a torch.';
    if(this.shell)return !this.lit?'Light a torch beside the spiral shell.':
      this.notes.length?'The shell sings. Watch for glints in the rock.':'The shell hears no ore nearby.';
  }

  private sing(game:Game,edge:Point){
    const mine=game.goldshaft!,s=this.shell!,w=game.cave.width;
    const x=Math.floor(s.x),y=Math.floor(s.y);
    this.onSound?.(s,'song');
    this.sleeper=undefined;
    this.notes.length=0;
    for(let v=y-10;v<=y+10;v++)for(let u=Math.max(0,x-10);u<=Math.min(w-1,x+10);u++){
      if(!mine.ore[u+v*w])continue;
      const distance=Math.hypot(u-x,v-y);
      if(distance<=10)this.notes.push({x:u+.5,y:v+.5,delay:distance*.16});
    }
    this.notes.sort((a,b)=>a.delay-b.delay);
    this.notes.length=Math.min(12,this.notes.length);
    if(s.depth>=firstSleeper){
      // Look out of the largest patch of air next to the stone.
      let area=0;
      for(let dx=-3;dx<=3;dx++)for(let dy=-2;dy<=2;dy++){
        const cx=edge.x+dx,cy=edge.y+dy;
        let score=0;
        for(let j=-1;j<=1;j++)for(let k=-2;k<=2;k++){
          const u=Math.floor(cx)+k;
          if(u>=0 && u<w && !game.cave.solid[u+(Math.floor(cy)+j)*w])score++;
        }
        if(score>area){area=score;this.sleeper={x:cx,y:cy};}
      }
    }
  }
  get gaze(){
    if(!this.sleeper)return 0;
    return Math.max(0,Math.min(1,(this.song-1.6)/1.1,(6-this.song)/.85));
  }
  get gape(){
    const a=this.strike?.age ?? 0;
    return Math.max(0,Math.min(1,a/windup,(windup+lash+retract-a)/retract));
  }
  step(game:Game,p:Point,dt:number){
    if(!this.sites.size)return;
    const mine=game.goldshaft!,cave=game.cave;
    if(game.dead || game.activeBoss || game.bossEnding || mine.carts.riding){this.clear();return;}
    let shell:Relic|undefined,edge:Point|undefined,nearest=64;
    let maw:Relic|undefined;
    const clear=(i:number)=>!cave.solid[i] && cave.water[i]<=.1 && cave.lava[i]<=.1;
    const reach=(site:Relic)=>{
      const i=Math.floor(site.x)+Math.floor(site.y)*cave.width;
      let n=0;
      while(n<5 && clear(i-(n+1)*cave.width))n++;
      return n;
    };
    for(const site of this.sites.values()){
      const dx=site.x-p.x,dy=site.y-p.y,r=dx*dx+dy*dy;
      if(site.kind==='maw'){
        if(!this.strike && Math.abs(dx)<1.6 && dy>.5 && dy<=5.5 && dy-.5<reach(site)
          && (!maw || Math.abs(dx)<Math.abs(maw.x-p.x)) && approach(cave,p,site))maw=site;
      }else if(r<nearest){
        const face=approach(cave,p,site);
        if(face){shell=site;nearest=r;edge=face;}
      }
    }
    if(this.shell!==shell){this.silence();this.shell=shell;}
    if(shell && edge){
      const lit=game.torches.lightsAt(game,edge.x,edge.y);
      if(lit && !this.lit){this.song=0;this.sing(game,edge);}
      this.lit=lit;
      if(lit){
        knockBeats(this.song,this.song+dt,shellBeats,()=>this.onSound?.(shell,'knock'));
        if(this.sleeper && this.song<1.6 && this.song+dt>=1.6)this.onSound?.(shell,'answer');
        this.song+=dt;
      }else{
        this.sleeper=undefined;
        this.notes.length=this.song=0;
      }
    }
    const root=this.strike?.root ?? maw;
    if(!root)return;
    const span=reach(root);
    if(!span || game.torches.lightsAt(game,root.x,root.y-1) || game.torches.lightsAt(game,p.x,p.y)){
      this.strike=undefined;return;
    }
    if(!this.strike){
      this.strike={root,age:0,length:0,hit:false};
      this.onSound?.(root,'rattle');
    }
    const s=this.strike;
    s.age+=dt;
    if(s.age<windup)return;
    const elapsed=s.age-windup;
    if(elapsed<dt)this.onSound?.(root,'snap');
    s.length=span*Math.max(0,Math.min(elapsed/lash,1,(lash+retract-elapsed)/retract));
    if(elapsed>=lash+retract+rest)this.strike=undefined;
    const dx=p.x-root.x,dy=root.y-.5-p.y;
    if(elapsed<=lash && !s.hit && Math.abs(dx)<.63 && dy>=0 && dy-game.footOffset<=s.length){
      s.hit=true;
      return dx<0?-1:1;
    }
  }
}
