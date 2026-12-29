import type {Game} from './game.ts';
import {WIDTH} from './generator.ts';

type Kind='bloom'|'rib'|'lily'|'flower'|'raft'|'log'|'slab'|'orchid'|'spring'|'pan';
type Pad={kind:Kind;x:number;y:number;base:number;width:number;hearts:number;timer:number};
export const gardenBeds=[{left:38,right:42,top:38},{left:47,right:50,top:40}];
export const gardenBloomTicks=48;
export const jaws=[22,38,53,68];
export const briars=[37,52,59];
export const ferryStart=23,ferryDock=70;
export const ferryWidth=7;
export const riverRoot={x:46,halfWidth:.52,tip:26.8};
const sailingTicks=660,dockTicks=150;
export const briarTip=27.4;
export function jawPhase(t:number,i:number){return (t+i*.86+1.4)%3.5;}
export function jawGap(t:number,i:number) {
  const phase=jawPhase(t,i);
  return Math.min(5,Math.max(0,phase<2.1 ? (2.1-phase)*11 : (phase-2.7)*7));
}
export function rootTop(x:number) {return 26+Math.floor((x-24)/2);}
const approach=(a:number,b:number,s:number)=>a+Math.max(-s,Math.min(s,b-a));

export class RiverTrial {
  readonly id:number;
  readonly pads:Pad[]=[];
  open=false;
  stage=0;
  clock=0;
  constructor(id:number) {this.id=id;}
  pad(kind:Kind,x:number,y:number,width:number) {
    this.pads.push({kind,x,y,base:y,width,hearts:1,timer:0});
  }
  private ferryStep=0;
  private launchSpeed=0;
  // A neutral jump keeps the speed of the deck at takeoff, even if it docks.
  ferryMomentum(g:Game,ride:{x:number;y:number}|undefined,jumping:boolean,step:number){
    if(jumping)this.launchSpeed=ride===this.pads[0] ? this.ferryStep/step : 0;
    else if(g.grounded || g.inWater || g.climbing || g.jetting || g.grapple.attached || g.combatGrace)this.launchSpeed=0;
    return this.launchSpeed;
  }
  get escapeRaft(){return this.id===142 ? this.pads[1] : undefined;}
  // The crocodile lowers the log, but its exposed key is always within reach on deck.
  get keySuspended() {return (this.id===147 || this.id===155) && !this.open;}
  hint(hasKey:boolean) {
    if(this.open) {
      if(this.id===147) return 'The key landed beneath the cage. Climb the east wall to leave.';
      if(this.id===154) return 'Board the empty pan. It returns if you miss it.';
      if(this.id===155 && !hasKey) return 'The serpent dropped the brass key.';
      return '';
    }
    switch(this.id) {
      case 146:return this.stage && !hasKey ? 'Ride the white flower. Jump left onto the cistern for the key.' : '';
      case 149:return this.clock ? 'Run under the arch before the root curls back.' : '';
      default:return '';
    }
  }

  update(g:Game,ride:{x:number;y:number}|undefined) {
    const {x,y}=g.player.translation(),foot=y-g.footOffset;
    const t=g.simulationTime,{cave}=g;
    const cut=(u:number,v:number)=>!cave.solid[u+v*WIDTH] || !cave.solid[u+(v+1)*WIDTH];
    const [pad]=this.pads;
    switch(this.id) {
      case 141:
        for(let i=0;i<this.pads.length;i+=2) {
          const a=this.pads[i],b=this.pads[i+1];
          if(ride===a) a.timer=115;
          const load=a.timer>0;
          if(load) a.timer--;
          a.y=approach(a.y,a.base-(load?.42:0),.035);
          b.y=approach(b.y,b.base+(load?3:0),.075);
        }
        break;
      case 142:
        if(!this.stage && cut(19,26) && ride===pad) this.stage=1;
        if(this.stage) {
          const cycle=this.clock++%(2*(sailingTicks+dockTicks));
          const progress=Math.max(0,Math.min(1,cycle/sailingTicks,(2*sailingTicks+dockTicks-cycle)/sailingTicks));
          const next=ferryStart+(ferryDock-ferryStart)*progress;
          this.ferryStep=next-pad.x;
          pad.x=next;
        }
        if(Math.abs(x-riverRoot.x)<riverRoot.halfWidth+.15 && foot<riverRoot.tip && y+g.footOffset>25.1)return 'thorns';
        if(briars.some(u=>x>u-.15 && x<u+3.15) && foot<28 && y+g.footOffset>briarTip) return 'thorns';
        break;
      case 143: {
        const croc=g.monsters[0];
        if(!croc.hearts || croc.attackTime!==null && croc.attackTime>=croc.rules.windup) this.open=true;
        if(this.open) {
          pad.y=approach(pad.y,26.6,.12);
          g.key!.y=pad.y+.85;
        }
        break;
      }
      case 144:
        if(jaws.some((u,i)=>Math.abs(x-u)<1.9 && y+g.footOffset>26+jawGap(t,i))) return 'bite';
        break;
      case 146:
        // Wait for runoff to reach the roots, then keep the flower alive for retries.
        if(!this.open && !cave.solid[21+28*WIDTH])this.open=true;
        if(this.open && !this.stage && cave.water[22+26*WIDTH]>.01)this.stage=1;
        if(this.stage){
          this.clock=Math.min(gardenBloomTicks,this.clock+1);
          if(this.clock===gardenBloomTicks){
            pad.y=ride===pad ? approach(pad.y,36,.072) : approach(pad.y,pad.base,.18);
            if(pad.y===36)this.stage=2;
          }
        }
        break;
      case 147:
        if(!this.open) {
          const nuts=g.projectiles.coconuts;
          const hit=nuts.findIndex(n=>Math.abs(n.x-40)<1.35 && Math.abs(n.y-29.85)<1.2);
          if(hit!==-1)nuts.splice(hit,1);
          this.open=hit!==-1 || !g.monsters[0].hearts;
        }
        if(this.open) g.key!.y=Math.max(26.85,g.key!.y-.12);
        break;
      case 148:
      case 152:
        for(const s of this.pads) {
          if(s.kind==='spring') {
            if(ride===s) g.player.setLinvel({x:6.2,y:26},true);
            continue;
          }
          if(ride===s && !s.timer) s.timer=245;
          if(s.timer>0)s.timer--;
          const fall=210-s.timer;
          s.hearts=s.timer && fall>0 && s.timer>24 ? 0 : 1;
          s.y=s.base-(s.hearts?0:Math.min(2,fall*.12));
        }
        break;
      case 149:
        if(!this.open && !this.clock && cut(22,26) && x<24 && foot>=25.8)this.clock=1;
        if(foot>=36.5 && x>47.5)this.open=true;
        if(this.clock && !this.open) {
          this.clock++;
          if(this.clock===440)this.clock=0;
          const end=this.clock ? Math.min(24,Math.floor(this.clock/3)) : 0;
          for(let k=this.stage;k<end;k++) {
            const u=24+k,top=rootTop(u);
            cave.closeGate(u,top-1,1);
            if(Math.abs(x-u-.5)<.8 && foot<top && y>top-1)g.player.setTranslation({x,y:top+g.footOffset},true);
          }
          for(let k=end;k<this.stage;k++)cave.openGate(24+k,rootTop(24+k)-1,1);
          this.stage=end;
        }
        break;
      case 154:
        for(const box of g.crates.active.values())if(box.body.translation().y<24)g.crates.smash(box);
        if(!g.crates.active.size && Math.abs(x-16)>1.5)g.crates.spawn({x:16,y:26.45});
        this.open=false;
        for(const box of g.crates.active.values()) {
          const p=box.body.translation();
          if(box!==g.crates.carried && Math.abs(p.x-32)<1.9 && Math.abs(p.y-25.4)<.22 && Math.abs(box.body.linvel().x)<.35)this.open=true;
        }
        if(!this.open){this.clock=0;pad.y=approach(pad.y,26,.1);}
        if(this.open && (ride===pad||this.clock)) {
          this.clock=(this.clock+1)%640;
          pad.y=26+17*Math.min(1,this.clock/235,(640-this.clock)/235);
        }
        break;
      case 155:
        if(!this.open && !g.worldBoss!.hearts) {
          this.open=true;
          g.key!.x=Math.max(41,Math.min(86,g.worldBoss!.x));
          g.key!.y=28;
        }
        if(this.open) g.key!.y=Math.max(26.85,g.key!.y-.12);
        break;
    }
  }
}
