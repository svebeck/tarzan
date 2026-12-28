import type {Cave} from './cave.ts';
import {Material} from './generator.ts';
import type {AuthoredLevel} from './game.ts';

type Motion='windup'|'rush'|'jam'|'turn'|'climb'|'ceiling'|'brace'|'drop'|'recover';
type Point={x:number;y:number};
type Link=Point & {quarter:number};
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(x,max));

// Distances measured from the engine's pedestal. Solid backing under
// every seam keeps both combatants inside the gallery after excavation.
export const gallery={left:-11,right:11,height:7,seams:[-7,5],seamWidth:2};
export const foundry={x:231,y:154};

// A branch off the east side of the Timberworks ladder. The floor above
// remains a through route, and the low drain works in both directions.
export function carveBorerGallery(level:AuthoredLevel){
  const {x,y}=foundry,left=x+gallery.left,right=x+gallery.right;
  const {solid,width,water,lava,swamp}=level.layout;
  level.centipede={x,y,left,right};
  function tile(col:number,row:number,m:number){
    const i=col+row*width!;
    solid[i]=m;
    water[i]=lava[i]=0;
    if(swamp)swamp[i]=0;
  }
  for(let col=210;col<left;col++){
    tile(col,y-1,Material.Bedrock);
    tile(col,y,Material.Air);
    tile(col,y+1,col<left-3 ? Material.Air : Material.Bedrock);
    tile(col,y+2,Material.Bedrock);
  }
  level.rollPassages!.push({x:left-3,y,width:3});
  for(let col=left-1;col<=right;col++){
    for(let row=-2;row<=gallery.height;row++){
      const wall=col===right || col===left-1 && row>0;
      tile(col,y+row,wall || row<0 || row===gallery.height ? Material.Bedrock : Material.Air);
    }
  }
  for(const start of gallery.seams){
    for(let i=0;i<gallery.seamWidth;i++)tile(x+start+i,y-1,Material.Clay);
  }
  for(const col of [x-3,x+4])tile(col,y,Material.Clay);
}
export class IronCentipede {
  readonly links:Link[]=[];
  readonly left:number;
  readonly right:number;
  readonly floor:number;
  readonly roof:number;
  readonly home:number;
  phase:Motion='windup';
  age=0;
  stride=0;
  direction=-1;
  cue?:'plateClick'|'gateCreak'|'landHard'|'shovelDirt'|'hookPlink';
  private target=0;
  private trapped=false;
  spent=false;
  private previous:Link[]=[];
  constructor(origin:Point){
    this.home=origin.x;
    this.left=origin.x+gallery.left+.8;
    this.right=origin.x+gallery.right-.8;
    this.floor=origin.y;
    this.roof=origin.y+gallery.height;
    this.reset();
  }
  reset(){
    this.links.length=0;
    this.previous=[];
    for(let i=0;i<9;i++){
      const link={x:this.home+i*.86,y:this.floor+.74,quarter:0};
      this.links.push(link);
      this.previous.push({...link});
    }
    this.age=this.stride=0;
    this.phase='windup';
    this.direction=-1;
    this.trapped=false;
    this.spent=false;
    this.cue=undefined;
  }
  get open(){return this.phase==='turn' || this.phase==='recover' || this.phase==='jam';}
  get attacking(){return !this.spent && (this.phase==='rush' || this.phase==='drop');}
  get warning(){return this.phase==='brace' || this.phase==='windup';}
  get head(){return this.links[0];}
  exposed(i:number){
    return this.open && i>0 && i<6 && i%2===1;
  }
  private enter(phase:Motion,cue?:IronCentipede['cue']){
    if(phase==='rush' || phase==='drop')this.spent=false;
    this.age=0;
    this.phase=phase;
    this.cue=cue;
  }
  // Sample the trail by distance so a pause never collapses the tail and
  // a ceiling turn never swings the rear plates through the room.
  private follow(){
    const a=this.head,b=this.previous[0];
    const distance=Math.hypot(a.x-b.x,a.y-b.y);
    if(distance<.045)return;
    this.stride+=distance;
    this.previous.unshift({...a});
    let arc=0,index=1;
    for(let i=1;i<this.previous.length;i++){
      const p=this.previous[i-1],q=this.previous[i],d=Math.hypot(q.x-p.x,q.y-p.y);
      if(arc+d>=index*.86){
        const t=(index*.86-arc)/d;
        const link=this.links[index++];
        link.x=p.x+(q.x-p.x)*t;
        link.y=p.y+(q.y-p.y)*t;
        link.quarter=q.quarter;
        if(index===this.links.length){this.previous.length=i+1;break;}
      }
      arc+=d;
    }
  }
  step(dt:number,cave:Cave,playerX:number,fast:boolean){
    this.age+=dt;
    this.cue=undefined;
    const h=this.head,base=this.floor+.74;
    const speed=fast ? 9 : 7;
    const wall=this.direction<0 ? this.left : this.right;
    const horizontal=()=>{h.quarter=this.direction<0 ? 0 : 2;};
    switch(this.phase){
      case 'windup':
        horizontal();
        if(this.age>(fast ? .85 : 1.15))this.enter('rush','gateCreak');
        break;
      case 'rush': {
        horizontal();
        h.x=clamp(h.x+dt*speed*this.direction,this.left,this.right);
        const x=Math.floor(h.x),row=this.floor*cave.width;
        // Chew through the clay ridges, never the supporting masonry.
        const tooth=Math.floor(h.x+.9*this.direction);
        if(cave.solid[row+tooth]===Material.Clay){
          cave.openGate(tooth,this.floor,1);
          this.cue='shovelDirt';
        }
        if(!this.trapped && !cave.solid[row-cave.width+x]){
          this.trapped=true;
          this.enter('jam','landHard');
        }else if(h.x===wall)this.enter('turn','hookPlink');
        break;
      }
      case 'jam':
        h.y=base-.72*clamp(Math.min(this.age*6,(3.4-this.age)*5),0,1);
        if(this.age>=3.4){h.y=base;this.enter('windup','plateClick');}
        break;
      case 'turn':
        if(this.age>(fast ? 1.95 : 2.45))this.enter('climb','gateCreak');
        break;
      case 'climb':
        h.quarter=-1;
        h.y=Math.min(this.roof-.74,h.y+dt*6);
        if(h.y>=this.roof-.74){
          this.direction*=-1;
          this.target=clamp(playerX,this.left+3,this.right-3);
          this.enter('ceiling');
        }
        break;
      case 'ceiling':
        horizontal();
        h.x+=this.direction*Math.min(Math.abs(this.target-h.x),speed*dt);
        if(Math.abs(h.x-this.target)<.001)this.enter('brace','plateClick');
        break;
      case 'brace':
        h.quarter=1;
        if(this.age>(fast ? .82 : 1.05))this.enter('drop','gateCreak');
        break;
      case 'drop': {
        const col=Math.floor(h.x);
        h.y=Math.max(base,h.y-dt*(7+24*this.age));
        if(h.y<=base+1 && cave.solid[col+this.floor*cave.width]===Material.Clay)
          cave.openGate(col,this.floor,1);
        if(h.y<=base){
          this.trapped=false;
          this.enter('recover','landHard');
        }
        break;
      }
      case 'recover':
        if(this.age>(fast ? 2.2 : 2.7))this.enter('windup','plateClick');
        break;
    }
    this.follow();
  }
}
