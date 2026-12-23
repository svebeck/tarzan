import RAPIER from '@dimforge/rapier2d-compat';
import type {Game,AuthoredLevel} from './game.ts';
import type {GameAudio} from './audio.ts';
import {Material as M} from './generator.ts';
import {snapPixel} from './render-scale.ts';

export const floor=109,center=282,span=4;
const east=center+span,west=center-span;
export const tombRunes=[
  {id:'tideRune',name:'Tide',region:'Sunken Cathedral',label:'Tide rune · Old King’s Tomb',x:112.5,y:19.8,ink:'l',color:'#49ecff',
    rows:['....1....','...121...','...121...','..12221..','.1222221.','122111221','123222221','123222221','123222121','.1333321.','..11111..']},
  {id:'emberRune',name:'Ember',region:'Molten Abyss',label:'Ember rune · Old King’s Tomb',x:211,y:20.8,ink:'O',color:'#ff872d',
    rows:['.....1...','....12...','....121..','.1.1221..','.2122211.','122212221','122131221','121331221','121331221','.1222221.','..11111..']},
  {id:'frostRune',name:'Frost',region:'Frozen Observatory',label:'Frost rune · Old King’s Tomb',x:626.5,y:81.8,ink:'Q',color:'#ce98ff',
    rows:['....1....','1..121..1','.1223221.','..12321..','...131...','112333211','...131...','..12321..','.1223221.','1..121..1','....1....']}
] as const;
export type RuneId=typeof tombRunes[number]['id'];
export function runePixels(r:typeof tombRunes[number]){
  return r.rows.map(row=>row.replaceAll('1','k').replaceAll('2',r.ink).replaceAll('3','W'));
}
export const tombBolt={id:'bellFoundry',x:255.5,y:48,inside:1} as const;

export function carveTomb({layout}:AuthoredLevel){
  const {solid,width}=layout;
  function set(x:number,y:number,m:number){
    const i=x+y*width!;
    solid[i]=m;
    layout.water[i]=layout.lava[i]=layout.swamp![i]=0;
  }
  // A low lip lets the swimmer climb out even after the lava settles.
  set(213,19,M.Air);
  // The rock cap spans the entire spiral. Retain the flight underneath it.
  for(let x=255;x<=295;x++){
    set(x,floor-1,x>=west && x<east?M.Air:M.Bedrock);
    if(x>=west-2 && x<east){
      const step=Math.min(3,Math.ceil((east-x+1)/3));
      for(let d=2;d<=4;d++)set(x,floor-d,d===step+1?M.Foundation:M.Air);
    }
  }
  for(let x=251;x<255;x++)set(x,47,M.Bedrock);
  // Protect the underside of the prison above the haulway. Its lift
  // leads directly to the lower vault and is meant as a return route.
  for(let x=311;x<327;x++)set(x,62,M.Bedrock);
  // Join the existing one-way bolts to rock so a drill cannot sidestep them.
  for(let y=31;y<floor-1;y++){
    if(y<38 || y>=41 && y<48 || y>=51)set(255,y,M.Bedrock);
    if(y<38 || y>=41 && y<48)set(251,y,M.Bedrock);
    if(y<79 || y>=82)set(295,y,M.Bedrock);
  }
}

export function atTomb(x:number,y:number){
  return x>west-4 && x<east+11 && y>floor-6 && y<floor+10;
}
export function smooth(t:number){
  const x=Math.max(0,Math.min(1,t));
  return x*x*(3-2*x);
}

export class Tomb {
  readonly fitted=new Set<RuneId>();
  private readonly slabs:RAPIER.Collider[];
  order:number[]=[];
  age=0;
  travel=0;
  play?:GameAudio['playEffect'];
  get busy(){return this.order.length>0;}
  get opened(){return this.travel===span;}
  get begin(){return .65+this.order.length*.68;}
  get complete(){return this.busy && this.fitted.size===tombRunes.length;}
  get end(){return this.begin+(this.complete?4.4:.3);}
  constructor(game:Game){
    this.slabs=[-1,1].map(side=>game.physics.createCollider(RAPIER.ColliderDesc.cuboid(span/2,.5)
      .setTranslation(center+side*span/2,floor-.5).setFriction(0)));
  }
  restore(ids:readonly RuneId[]){
    for(const {id} of tombRunes)if(ids.includes(id))this.fitted.add(id);
    if(this.fitted.size===tombRunes.length)this.slide(span);
  }
  private slide(travel:number){
    this.travel=travel;
    const width=span-travel;
    for(const [i,stone] of this.slabs.entries()){
      if(width===0){stone.setEnabled(false);continue;}
      stone.setHalfExtents({x:width/2,y:.5});
      stone.setTranslation({x:center+(i?1:-1)*(span-width/2),y:floor-.5});
    }
  }
  hint(game:Game){
    if(this.opened)return 'Descend the stairs beneath the vault.';
    if(this.busy)return this.complete?'The tomb stirs…':'The runes answer the vault.';
    const missing=tombRunes.filter(r=>!game.expedition!.relics.has(r.id));
    if(missing.length)return 'Missing runes · '+missing.map(r=>r.region).join(', ');
    return 'Approach the vault.';
  }
  // Only the vault advances during the reveal, even in a headless game.
  tick(game:Game,dt:number){
    if(this.opened && !this.busy)return false;
    const e=game.expedition!;
    if(!this.busy){
      if(game.dead || !game.grounded || game.climbing)return false;
      const p=game.player.translation();
      if(Math.abs(p.x-center)>=span+1.65 || Math.abs(p.y-game.footOffset-floor)>.35)return false;
      this.order=tombRunes.flatMap(({id},i)=>e.relics.has(id) && !this.fitted.has(id)?[i]:[]);
      if(!this.busy)return false;
      game.player.setLinvel({x:0,y:0},true);
      this.age=0;
    }
    const prev=this.age;
    this.age+=dt;
    const crossed=(t:number)=>prev<t && this.age>=t;
    for(const [slot,i] of this.order.entries()){
      if(!crossed(.86+slot*.68))continue;
      this.fitted.add(tombRunes[i].id);
      e.revision++;
      this.play?.('hookPlink',.95);
      this.play?.('plateClick',.9);
    }
    if(this.complete){
      if(crossed(this.begin-.4))this.play?.('thunder',.87);
      for(const t of [this.begin,this.begin+1.35,this.begin+2.7])if(crossed(t))this.play?.('gateCreak',.73);
      if(crossed(this.begin+3.6)){
        this.play?.('landHard',1);
        this.play?.('hookHit',.72);
      }
      this.slide(snapPixel(span*smooth((this.age-this.begin)/3.6)));
    }
    if(this.age>this.end)this.order=[];
    return true;
  }
}
