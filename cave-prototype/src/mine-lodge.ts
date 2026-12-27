import type {Goldshaft} from './goldshaft.ts';
import type {Game} from './game.ts';

export const projects=[
  {id:'bits',name:'Drill tips',effect:'+12 blocks of drill life'},
  {id:'tank',name:'Fuel cells',effect:'+9 s of reserve fuel'},
  {id:'coil',name:'Magnetic coil',effect:'+0.2 m of mineral reach'}
] as const;
export type Project=typeof projects[number]['id'];
export type Records={depth:number;orders:number;chests:number};
export type LodgeSave={
  records:Records;
  ranks:Record<Project,number>;
  sold:number;
  orders:number;
  active?:boolean;
  tracked?:boolean;
  progress:number;
  deepOre:number;
};

const tasks=['cache','guardian','contract'] as const;
const goals={cache:'Find a hidden cache',guardian:'Open a guardian chest',contract:'Finish a trader contract'};
const rankPrices=[100,175,275,400,550];
export const coreValue=100;

// Each order accepts one specialist route or a shipment of ordinary ore.
// Credit only new finds after acceptance. Collect pay at the board to see the next offer.
export class MineLodge {
  readonly ranks={bits:0,tank:0,coil:0};
  private sold=0;
  orders=0;
  active=false;
  tracked=true;
  progress=0;
  deepOre=0;
  previous:Records={depth:0,orders:0,chests:0};
  private readonly roll:(n:number,group:number)=>number;
  constructor(roll:(n:number,group:number)=>number,saved?:LodgeSave){
    this.roll=roll;
    if(saved){
      this.previous={...saved.records};
      Object.assign(this.ranks,saved.ranks);
      this.orders=saved.orders;
      this.sold=saved.sold;
      this.progress=saved.progress;
      this.active=saved.active ?? saved.progress>0;
      this.tracked=saved.tracked ?? true;
      this.deepOre=saved.deepOre;
    }
  }
  records(mine:Goldshaft):Records{
    return {depth:Math.max(this.previous.depth,mine.best),orders:Math.max(this.previous.orders,this.orders),
      chests:Math.max(this.previous.chests,mine.chestsOpened)};
  }
  save(mine:Goldshaft,dead:boolean):LodgeSave{
    return {ranks:{...this.ranks},sold:this.sold,orders:this.orders,progress:this.progress,
      active:this.active,tracked:this.tracked,records:this.records(mine),deepOre:dead?0:this.deepOre};
  }
  get spent(){return this.sold+this.ranks.bits+this.ranks.tank+this.ranks.coil;}
  get target(){return 50+84*this.orders;}
  get route(){
    // The first trader is below the first two guardian rooms.
    if(this.orders<2)return tasks[(Math.floor(this.roll(0,0)*2)+this.orders)%2];
    const group=Math.floor((this.orders-2)/3)+1;
    const start=Math.floor(this.roll(0,group)*3);
    return tasks[(start+(this.orders-2)*(this.roll(1,group)<.5 ? 1 : 2))%3];
  }
  get objective(){return goals[this.route];}
  get tracker(){
    if(this.ready)return '✓ Board · +'+this.pay+' G';
    const task=this.route==='guardian'?'Chest':this.route==='cache'?'Cache':'Job';
    return this.target+' m+ · '+task+' or '+this.progress+'/'+this.quota+' ore';
  }
  get quota(){return 5+Math.min(5,Math.floor(this.orders/3));}
  get pay(){return 12+Math.min(88,4*this.orders);}
  get ready(){return this.active && this.progress>=this.quota;}
  private atBoard(game:Game){
    const mine=game.goldshaft;
    return mine?.lodge===this && mine.surfaceSite(game)==='board';
  }
  accept(game:Game){
    if(this.active || !this.atBoard(game))return false;
    this.active=true;
    return true;
  }
  credit(kind:typeof tasks[number] | 'ore',depth:number){
    if(kind==='ore' && depth>=650)this.deepOre=Math.min(9,this.deepOre+1);
    if(!this.active || depth<this.target || this.ready)return;
    if(kind==='ore')this.progress++;
    else if(kind===this.route)this.progress=this.quota;
  }
  claim(game:Game){
    if(!this.ready || !this.atBoard(game))return false;
    game.goldshaft!.gold+=this.pay;
    this.orders++;
    this.progress=0;
    this.active=false;
    return true;
  }
  next(id:Project){
    const rank=this.ranks[id];
    if(rank>=rankPrices.length)return;
    return {price:rankPrices[rank],depth:650+200*rank,rank:rank+1};
  }
  buy(id:Project|'sell',game:Game){
    const mine=game.goldshaft;
    if(!mine || mine.lodge!==this || !mine.spareCores || mine.surfaceSite(game)!=='smith')return false;
    if(id==='sell'){
      this.sold++;
      mine.gold+=coreValue;
    }else{
      const offer=this.next(id);
      if(!offer || mine.gold<offer.price || mine.best<offer.depth)return false;
      mine.gold-=offer.price;
      this.ranks[id]++;
      if(id==='tank')mine.reserve=mine.reserveLimit;
    }
    return true;
  }
}
