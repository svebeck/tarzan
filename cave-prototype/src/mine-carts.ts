import type {Game} from './game.ts';

// A forge and a lower haul road can share an absolute depth. The rail's
// origin distinguishes them and stays fixed when the mine window moves.
type Railway={depth:number;built?:[number,number];west:number;east:number;bridges:number[]};
export type CartSave={positions:[string,number][];riding?:string;flights?:[string,number][];works?:[string,Railway][];
  rails?:number;carts?:number;discovered?:boolean};
type RailPlan={id:string;label:string;length:number;newCart?:boolean;apply:()=>void};
type RailQuote={id:string;label:string;price:number;rails:number;carts:number};
type TrackOptions={footing?:(column:number)=>boolean;height?:(x:number)=>number;gaps?:number[]};
type AddTrack=(floor:number,from:number,to:number,options?:TrackOptions)=>void;
export type Minecart={
  id:string;floor:number;left:number;right:number;rise:number;x:number;previous:number;speed:number;
  profile:number[];ground:number[];gaps:number[];
  unsupported:Set<number>;broken:Set<number>;bridges:Set<number>;
};

const collapseSpan=4;
export const lip=3.25;
export function airborne(c:Minecart,x=c.x){
  return c.gaps.some(g=>Math.abs(x-g)<lip);
}
// Height above the original gallery datum, sampled every quarter tile.
// Both directions share the same curved ramps and ballistic landing arc.
export function railY(c:Minecart,x:number){
  const u=Math.max(0,Math.min(c.profile.length-1,(x-c.left)*4));
  const i=Math.floor(u);
  return c.floor+c.profile[i]+(u-i)*((c.profile[i+1] ?? c.profile[i])-c.profile[i]);
}
export function grade(c:Minecart,x:number){
  return railY(c,x+.5)-railY(c,x-.5);
}

// The five open columns under a built-in jump never carried sleepers.
function support(c:Minecart,column:number){
  if(c.gaps.some(g=>Math.abs(g-column-.5)<lip-.54))return;
  const ground=c.ground[column-(c.left-1.5)];
  if(ground!==undefined)return c.floor+ground-1;
}

export function wrecked(c:Minecart){
  return c.broken.has(Math.floor(c.x)) && !airborne(c);
}

export function stoppedAtBreak(c:Minecart){
  return !c.speed && c.broken.size>0 && (
    c.broken.has(Math.floor(c.x-.85)) || c.broken.has(Math.floor(c.x+.85)) ||
    c.gaps.some(g=>Math.abs(g-c.x)===lip && c.broken.has(Math.floor(2*g-c.x))));
}

function undermine(c:Minecart,column:number){
  if(c.unsupported.has(column) || c.bridges.has(column))return;
  c.unsupported.add(column);
  let start=column,end=column;
  while(c.unsupported.has(start-1))start--;
  while(c.unsupported.has(end+1))end++;
  if(end-start+1<collapseSpan)return;
  // Extending a break only drops the newly exposed piece.
  while(c.broken.has(start))start++;
  while(c.broken.has(end))end--;
  for(let x=start;x<=end;x++)c.broken.add(x);
  return {start,end};
}

// Preserve the original curves, takeoff lips and cart coordinates. The extra
// straight rail carries the terminal height out to a new pair of buffers.
function extend(c:Minecart,dir:number,length:number){
  if(!length)return;
  const rail=Array(length*4).fill(dir<0 ? c.profile[0] : c.profile[c.profile.length-1]);
  const base=Array(length).fill(0);
  if(dir<0){
    c.left-=length;
    c.profile.unshift(...rail);
    c.ground.unshift(...base);
  }else{
    c.right+=length;
    c.profile.push(...rail);
    c.ground.push(...base);
  }
}

function newLine(id:string,floor:number,from:number,to:number):Minecart{
  const left=Math.min(from,to)+.5,right=Math.max(from,to)+.5;
  return {id,floor,left,right,rise:0,x:from+.5,previous:from+.5,speed:0,
    profile:Array((right-left)*4+1).fill(.25),ground:Array(right-left+3).fill(0),
    gaps:[],unsupported:new Set(),broken:new Set(),bridges:new Set()};
}

export class MineCarts {
  railStock:number;
  cartStock:number;
  discovered:boolean;
  get supplies(){
    return this.railStock+' m of rails · '+this.cartStock+(this.cartStock===1?' cart':' carts');
  }
  tracks:Minecart[]=[];
  riding?:Minecart;
  onCollapse?:(x:number,y:number,width:number,cart:boolean)=>void;
  private readonly parked:Map<string,number>;
  private readonly flights:Map<string,number>;
  private readonly works:Map<string,Railway>;
  private resume?:string;

  constructor(saved?:CartSave){
    this.railStock=saved?.rails ?? 0;
    this.cartStock=saved?.carts ?? 0;
    this.parked=new Map(saved?.positions);
    this.flights=new Map(saved?.flights);
    this.works=new Map(saved?.works);
    this.resume=saved?.riding;
    // Older miners may already have bought supplies, built lines or moved a cart.
    this.discovered=!!(saved?.discovered || this.railStock || this.cartStock || this.works.size || this.parked.size || this.resume);
  }
  save():CartSave{
    return {positions:[...this.parked],riding:this.riding?.id,flights:[...this.flights],works:[...this.works],
      rails:this.railStock,carts:this.cartStock,discovered:this.discovered};
  }
  load(surface:number,height:number,random:(depth:number,stream:number)=>number,
    build:(track:AddTrack)=>void,mined:(x:number,y:number)=>boolean){
    const active=this.riding;
    this.riding=undefined;
    this.tracks=[];
    build((floor,from,to,{footing,height:terrain,gaps=[]}={})=>{
      if(floor<1 || floor>=height-2 || Math.abs(to-from)<4)return;
      const depth=surface-floor,id=depth+'/'+from;
      const roll=(stream:number)=>random(depth,stream);
      const trim=terrain ? 0 : Math.floor(roll(0)*Math.abs(to-from)*.26);
      const trimLeft=roll(1)<.5;
      let left=Math.min(from,to)+.5+(trimLeft ? trim : 0);
      let right=Math.max(from,to)+.5-(trimLeft ? 0 : trim);
      if(footing){
        while(left<right && (!footing(left-1.5) || !footing(left-.5)))left++;
        while(right>left && (!footing(right+.5) || !footing(right-.5)))right--;
        if(right-left<4)return;
      }
      const rise=(roll(2)<.5 ? -1 : 1)*(.08+.14*roll(3));
      const profile=[],ground=[];
      for(let x=left-1;x<=right+1;x++)
        ground.push(terrain ? Math.floor(terrain(x)) : footing && !footing(Math.floor(x)) ? -1 : 0);
      for(let x=left;x<=right;x+=.25){
        const t=(x-left)/(right-left);
        if(terrain){
          const d=Math.min(...gaps.map(g=>Math.abs(x-g)));
          // A shallow upturned lip meets the arc with the same tangent.
          const ramp=d<lip ? .52+.85*(1-(d/lip)**2) : .13*Math.max(0,lip+2-d)**2;
          profile.push(.39+terrain(x)+ramp);
        }else{
          const hill=Math.min(.57,(right-left)*.026)*Math.sin(t*Math.PI)**2;
          let dip=0;
          if(footing)for(let k=-4;k<=4;k++)if(!footing(Math.floor(x+k*.25)))dip+=.09;
          profile.push(.18+Math.abs(rise)*(rise>0?t:1-t)+hill-dip);
        }
      }
      const x=roll(4)<.5 ? left : right;
      this.tracks.push({id,floor,left,right,rise,x,previous:x,speed:0,profile,ground,gaps,
        unsupported:new Set(),broken:new Set(),bridges:new Set()});
    });
    for(const [id,work] of this.works){
      const floor=surface-work.depth;
      if(work.built && floor>=1 && floor<height-2)this.tracks.push(newLine(id,floor,...work.built));
    }
    for(const c of this.tracks){
      const work=this.works.get(c.id);
      if(work){
        extend(c,-1,work.west);
        extend(c,1,work.east);
        c.bridges=new Set(work.bridges);
      }
      c.previous=c.x=Math.max(c.left,Math.min(c.right,this.parked.get(c.id) ?? c.x));
      c.speed=active?.id===c.id ? active.speed : this.flights.get(c.id) ?? 0;
      // Reconstruct from the saved terrain edits, including unloaded bands.
      for(let col=c.left-1.5;col<=c.right+.5;col++){
        const row=support(c,col);
        if(row!==undefined && mined(col,row))undermine(c,col);
      }
      if(!wrecked(c) && (active?.id===c.id || this.resume===c.id))this.riding=c;
    }
    this.resume=undefined;
  }
  private plans(game:Game){
    const mine=game.goldshaft!,cave=game.cave;
    const p=game.player.translation(),foot=p.y-game.footOffset;
    const floor=Math.round(foot),column=Math.floor(p.x),depth=mine.surface-floor;
    const options:RailPlan[]=[];
    if(game.dead || game.stunned || game.activeBoss || depth<3 || game.inWater || game.inLava ||
      this.riding && (airborne(this.riding) || Math.abs(this.riding.speed)>.5))return options;
    // Replace saved records on change so a previous save stays a snapshot.
    const workFor=(c:Minecart):Railway=>({depth:mine.surface-c.floor,west:0,east:0,bridges:[],...this.works.get(c.id)});
    // Work from either lip or from below, even when the cart itself fell.
    for(const c of this.tracks){
      if(Math.abs(foot-railY(c,p.x))>3)continue;
      const gap=[...c.broken].find(x=>Math.abs(p.x-x-.5)<3);
      if(gap===undefined)continue;
      let a=gap,b=gap;
      while(c.broken.has(a-1))a--;
      while(c.broken.has(b+1))b++;
      const length=b-a+1;
      const lost=wrecked(c) && c.x>=a && c.x<b+1;
      options.push({id:c.id+'/repair/'+a,label:'Repair '+length+' m'+(lost?' + cart':''),length,apply:()=>{
        const work=workFor(c);
        for(let x=a;x<=b;x++){
          c.unsupported.delete(x);
          c.broken.delete(x);
          c.bridges.add(x);
        }
        work.bridges=[...c.bridges];
        this.works.set(c.id,work);
      }});
    }
    if(options.length)return options;
    if(!this.riding && (!game.grounded || Math.abs(foot-floor)>.15))return options;
    // Keep an extra tile at each end for the stops and the rider's head
    // clear. Never lay a line over a lift, through a battle or across a void.
    const clear=(x:number,y:number)=>{
      if(!cave.inside(x,y+2) || y<1 || mine.arenaTint(x+.5,y) || mine.stationAtRail(x,y))return false;
      const i=x+y*cave.width;
      if(!cave.solid[i-cave.width])return false;
      for(let j=i;j<=i+2*cave.width;j+=cave.width){
        if(cave.solid[j] || cave.water[j]>.1 || cave.lava[j]>.1)return false;
      }
      return !this.tracks.some(c=>x+.5>=c.left-1 && x+.5<=c.right+1 && Math.abs(railY(c,x+.5)-y)<2.5);
    };
    for(const dir of [-1,1]){
      const side=dir<0?'left':'right';
      const line=this.tracks.find(c=>{
        const end=dir<0?c.left:c.right;
        return Math.abs(end-p.x)<2 && Math.abs(foot-railY(c,end))<1 && (!this.riding || this.riding===c);
      });
      if(line){
        const end=dir<0?line.left:line.right;
        if(line.broken.has(Math.floor(end)) || Math.abs(railY(line,end)-line.floor)>.5)continue;
        let length=0;
        while(length<20 && clear(Math.floor(end)+dir*(length+2),line.floor))length++;
        if(length)options.push({id:line.id+'/'+side+'/'+end,label:'Extend '+side+' · '+length+' m',length,apply:()=>{
          const work=workFor(line);
          if(dir<0)work.west+=length;
          else work.east+=length;
          extend(line,dir,length);
          this.works.set(line.id,work);
        }});
      }else if(!this.riding){
        let length=0;
        while(length<20 && clear(column+dir*length,floor))length++;
        if(length<7)continue;
        const from=column+dir,to=column+dir*(length-2),id='built/'+depth+'/'+from;
        options.push({id,label:'Build '+side+' · '+length+' m + cart',length,newCart:true,apply:()=>{
          this.works.set(id,{depth,built:[from,to],west:0,east:0,bridges:[]});
          this.tracks.push(newLine(id,floor,from,to));
        }});
      }
    }
    return options;
  }
  private quote({id,label,length,newCart}:RailPlan):RailQuote{
    const rails=Math.min(length,this.railStock);
    const carts=newCart && this.cartStock>0 ? 1 : 0;
    return {id,label,rails,carts,price:length-rails+(newCart && !carts ? 6 : 0)};
  }
  quotes(game:Game){
    return this.plans(game).map(plan=>this.quote(plan));
  }
  construct(game:Game,quote:RailQuote){
    const mine=game.goldshaft!;
    const plan=this.plans(game).find(o=>o.id===quote.id);
    if(!plan)return false;
    const {rails,carts,price}=this.quote(plan);
    if(price!==quote.price || rails!==quote.rails || carts!==quote.carts || mine.gold<price)return false;
    plan.apply();
    this.railStock-=rails;
    this.cartStock-=carts;
    mine.gold-=price;
    mine.notice='Rails ready'+(price?' · −'+price+' G':'')+(rails || carts?' · Packed · '+this.supplies:'');
    return true;
  }
  supportsRail(x:number,y:number){
    return this.tracks.some(c=>support(c,x)===y);
  }
  excavate(x:number,y:number){
    for(const c of this.tracks){
      if(support(c,x)!==y)continue;
      const lost=wrecked(c),span=undermine(c,x);
      if(!span)continue;
      const fell=!lost && wrecked(c);
      if(fell){
        if(this.riding===c)this.release();
        c.speed=0;
        this.flights.delete(c.id);
      }
      const middle=(span.start+span.end+1)/2;
      this.onCollapse?.(middle,railY(c,middle),span.end-span.start+1,fell);
    }
  }
  nearby(game:Game){
    if(game.dead || game.stunned)return;
    if(this.riding)return this.riding;
    if(game.climbing || game.rolling || game.crouching || game.grapple.deployed || game.jetting || game.inWater)return;
    const p=game.player.translation();
    return this.tracks.find(c=>!wrecked(c) && !airborne(c) && Math.abs(p.x-c.x)<1.2 && Math.abs(p.y-game.footOffset-railY(c,c.x))<1.6);
  }
  use(game:Game){
    const cart=this.nearby(game);
    if(!cart)return false;
    this.discovered=true;
    if(this.riding)this.release();
    else this.riding=cart;
    return true;
  }
  release(){
    if(this.riding && !airborne(this.riding))this.riding.speed=0;
    this.riding=undefined;
  }
  step(game:Game,p:{x:number;y:number},axis:number,dt:number){
    if(game.stunned || game.jetting || game.drilling || game.grapple.deployed ||
      game.inWater || game.inLava || game.rolling)this.release();
    let velocity;
    for(const c of this.tracks){
      if(wrecked(c))continue;
      c.previous=c.x;
      const riding=c===this.riding;
      const dx=c.x-p.x;
      const rail=railY(c,c.x);
      if(riding && (Math.abs(dx)>1.5 || Math.abs(p.y-rail)>3)){
        this.release();
        continue;
      }
      const push=!this.riding && game.grounded && !game.stunned && Math.abs(p.y-game.footOffset-rail)<1.6 &&
        Math.abs(dx)<1.15 && axis*dx>0 && game.player.linvel().x*axis>0;
      if(!riding && !push && !c.speed)continue;
      const flying=airborne(c);
      if(!flying){
        // Drive up to cruising speed. Gravity can carry the cart faster,
        // and reversing brakes harder than letting it coast.
        const target=riding ? axis*10.5 : push ? game.player.linvel().x : 0;
        const excess=target*c.speed>0 && Math.abs(c.speed)>Math.abs(target);
        const force=!riding ? 38 : !axis ? 6 : excess ? 1.8 : 38;
        c.speed+=Math.max(-force*dt,Math.min(force*dt,target-c.speed));
        if(riding)c.speed-=30*grade(c,c.x)*dt;
        c.speed=Math.max(-16,Math.min(16,c.speed));
      }
      let x=Math.max(c.left,Math.min(c.right,c.x+c.speed*dt));
      // Brake before the leading wheel leaves damaged track. A player
      // can reverse or jump out here. Never launch onto a missing ramp.
      const dir=Math.sign(c.speed);
      if(!flying && c.broken.has(Math.floor(x+dir*.55))){
        x=c.x;
        c.speed=0;
      }
      for(const gap of c.gaps){
        const edge=gap-dir*lip;
        if(!flying && Math.abs(x-gap)<lip){
          if(Math.abs(c.speed)<8 || c.broken.has(Math.floor(gap+dir*lip))){
            x=edge;
            c.speed=0;
          }else this.flights.set(c.id,c.speed);
        }else if(flying && Math.abs(c.x-gap)<lip && Math.abs(x-gap)>=lip){
          this.flights.delete(c.id);
        }
      }
      if(x===c.left || x===c.right)c.speed=0;
      if(x!==c.x)this.parked.set(c.id,x);
      c.x=x;
      // The landing itself can be blown away after takeoff.
      if(flying && wrecked(c)){
        c.speed=0;
        if(riding)this.release();
        this.onCollapse?.(x,railY(c,x),1,true);
        continue;
      }
      if(riding){
        // Feed the normal physics controller so boarding never warps
        // through rock. Ease into the tub over a handful of frames.
        const y=railY(c,x)+game.footOffset+.23;
        velocity={x:Math.max(-17,Math.min(17,(x-p.x)/dt)),y:Math.max(-14,Math.min(14,(y-p.y)/dt))};
      }
    }
    return velocity;
  }
}
