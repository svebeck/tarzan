import type {Game} from './game.ts';
import type {Goldshaft} from './goldshaft.ts';
import type {Ruin} from './mine-ruins.ts';
import type {Cave} from './cave.ts';
import {safeFooting} from './mine-bags.ts';

type Kind=Ruin['kind'];
type Job={id:string;kind:Kind;depth:number;x:number;progress:number;track?:string};
export type TradeSave={active?:Job;paid:string[]};

const goods={
  rails:{name:'10 m of rails',price:9},
  cart:{name:'Minecart',price:5},
  kit:{name:'Repair kit',price:14},
  lights:{name:'4 torches',price:6},
  soup:{name:'Soup · heal 1 heart',price:6},
  fuel:{name:'Refill fuel reserve',price:9}
};
export const traders={
  mine:{name:'Pip',title:'Haul foreman',stock:['rails','cart'],
    job:'The last ore run',pay:24,goal:2,
    greeting:'The hoist’s empty. I need one last load from the far end of the lower track.'},
  forge:{name:'Bruna',title:'Dwarven smith',stock:['kit','lights'],
    job:'Assay samples',pay:18,goal:3,
    greeting:'The last batch cracked in the mould. Bring me three fresh ore samples to test.'},
  temple:{name:'Mora',title:'Wandering witch',stock:['soup','fuel'],
    job:'The lost flask',pay:30,goal:1,
    greeting:'My green flask sank under the second arch. Mind the cork. It bites.'}
} as const;

export function traderX(r:Ruin,cave:Cave){
  // If the player digs out a stall, move onto nearby footing on the same bank.
  for(const u of [0,-1,1,-2,-3,2,-4]){
    const x=r.x(u)+.5;
    if(safeFooting(cave,x,r.landing))return x;
  }
}
export function flaskAt(r:Ruin){
  return {x:r.x(r.mid+6)+.5,y:r.landing-r.drop+2};
}
function lowerTrack(r:Ruin){return (r.d+r.step+r.drop)+'/'+r.x(3);}

export class MineTrade{
  active?:Job;
  readonly paid:Set<string>;
  constructor(saved?:TradeSave){
    this.active=saved?.active && {...saved.active};
    this.paid=new Set(saved?.paid);
  }
  save():TradeSave{return {active:this.active && {...this.active},paid:[...this.paid]};}
  get ready(){return !!this.active && this.active.progress>=traders[this.active.kind].goal;}
  get objective(){
    const job=this.active;
    if(!job)return '';
    const who=traders[job.kind].name+' · '+job.depth+' m';
    if(this.ready)return 'Return to '+who;
    if(job.kind==='mine')return job.progress ? 'Ride back toward the stairs on the lower track.' :
      'Ride the lower cart to the far end to load ore.';
    if(job.kind==='forge')return 'Collect freshly mined minerals · '+job.progress+'/3';
    return 'Dive under the second temple arch for the green flask.';
  }
  nearby(game:Game){
    if(game.dead || game.stunned || !game.grounded || game.goldshaft!.carts.riding)return;
    const p=game.player.translation();
    for(const r of game.goldshaft!.ruins){
      if(Math.abs(p.y-game.footOffset-r.landing)>.35 || Math.abs(p.x-r.x(0))>6)continue;
      const x=traderX(r,game.cave);
      if(x!==undefined && Math.abs(p.x-x)<1.65)return r;
    }
  }
  sign(game:Game,r:Ruin){
    if(this.active || this.paid.has(r.id) || this.nearby(game)!==r)return false;
    const depth=r.d+r.step;
    this.active={id:r.id,kind:r.kind,depth,x:traderX(r,game.cave)!,progress:0,
      track:r.kind==='mine'?lowerTrack(r):undefined};
    game.goldshaft!.notice=this.objective;
    return true;
  }
  cancel(game:Game){
    if(!this.active || this.ready || !this.nearby(game))return false;
    this.active=undefined;
    game.goldshaft!.notice='Contract cancelled';
    return true;
  }
  payout(r:Ruin){
    if(!this.active || !this.ready)return 0;
    return traders[this.active.kind].pay-(this.active.id===r.id ? 0 : 3);
  }
  claim(game:Game,r:Ruin){
    const job=this.active,pay=this.payout(r);
    if(!job || !pay || this.paid.has(job.id) || this.nearby(game)!==r)return false;
    const mine=game.goldshaft!;
    this.paid.add(job.id);
    this.active=undefined;
    mine.gold+=pay;
    mine.lodge.credit('contract',job.depth);
    mine.notice=traders[job.kind].job+' · +'+pay+' gold';
    mine.onTreasure?.({x:traderX(r,game.cave)!,y:r.landing+1},0);
    return true;
  }
  offers(game:Game,r:Ruin){
    const mine=game.goldshaft!;
    if(r.kind==='mine' && !mine.carts.discovered)return [];
    return traders[r.kind].stock.map(id=>{
      const blocked=id==='kit' && mine.repairKit ? 'Packed' :
        id==='soup' && game.hearts>=game.maxHearts ? 'Full health' :
        id==='fuel' && mine.reserve>=mine.reserveLimit ? 'Full tank' : '';
      return {id,...goods[id],blocked};
    });
  }
  buy(game:Game,r:Ruin,id:keyof typeof goods){
    const offer=this.offers(game,r).find(o=>o.id===id),mine=game.goldshaft!;
    if(!offer || offer.blocked || mine.gold<offer.price || this.nearby(game)!==r)return false;
    switch(id){
      case 'rails':mine.carts.railStock+=10;break;
      case 'cart':mine.carts.cartStock++;break;
      case 'kit':mine.repairKit=true;break;
      case 'lights':mine.torchStock+=4;break;
      case 'fuel':mine.reserve=mine.reserveLimit;break;
      case 'soup':game.hearts=Math.min(game.maxHearts,game.hearts+1);break;
    }
    mine.gold-=offer.price;
    mine.notice=offer.name+' · −'+offer.price+' G';
    return true;
  }
  private advance(mine:Goldshaft){
    this.active!.progress++;
    mine.notice=this.active!.kind==='forge' ? mine.notice+' · '+this.objective : this.objective;
    mine.deposited=true;
  }
  sample(mine:Goldshaft){
    if(this.active?.kind==='forge' && !this.ready)this.advance(mine);
  }
  step(mine:Goldshaft,p:{x:number;y:number}){
    const job=this.active;
    if(!job || this.ready || job.kind==='forge')return;
    const room=mine.ruins.find(r=>r.id===job.id);
    if(!room)return;
    if(job.kind==='temple'){
      const flask=flaskAt(room);
      if(Math.hypot(p.x-flask.x,p.y-flask.y)<1.2){
        this.advance(mine);
        mine.notice='Flask recovered · '+this.objective;
      }
    }else{
      const cart=mine.carts.riding;
      if(!cart || cart.id!==job.track)return;
      const direction=job.progress ? -room.side : room.side;
      const stop=direction>0 ? cart.right : cart.left;
      if(Math.abs(cart.x-stop)<.7 && Math.abs(p.x-stop)<1.2)this.advance(mine);
    }
  }
}
