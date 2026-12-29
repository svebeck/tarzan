import type {Game} from './game.ts';
import {scales} from './temple-scales.ts';
import {WIDTH} from './generator.ts';

type Kind='rune'|'bloom'|'rib'|'lily'|'flower'|'raft'|'log'|'slab'|'orchid'|'spring'|'pan';
type Pad={kind:Kind;x:number;y:number;base:number;width:number;hearts:number;timer:number};
export const coilGate={x:38,floor:26,height:5,entry:40};
export const gardenBeds=[{left:38,right:42,top:38},{left:47,right:50,top:40}];
export const gardenBloomTicks=48;
export const goldenBloom={x:45,top:25,bed:19,width:10};
// Pixel offsets of the landing surface as the petals load and recoil.
export const bloomDip=[0,1,3,5,7,8,8,7,4,0];
export const mangroveCell={left:40,door:45,floor:29,roof:33,lightTicks:40};
const vaultVent={x:58.5,y:16,width:3,height:3};
// Keep the falling sheets over open water. Art and helmet spray share these bounds.
export const jungleFalls:Partial<Record<number,{x:number;width:number;pool:number;top:number}[]>>={
  150:[{x:23.5,width:4,pool:25,top:40},{x:70,width:3,pool:25,top:49}],
  152:[{x:38,width:13,pool:23,top:62}]
};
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
export const runeCycle={form:24,warn:222,fade:276,end:300,period:366,stagger:54};
const approach=(a:number,b:number,s:number)=>a+Math.max(-s,Math.min(s,b-a));

export class RiverTrial {
  readonly id:number;
  readonly pads:Pad[]=[];
  open=false;
  stage=0;
  clock=0;
  constructor(id:number) {this.id=id;}
  pad(kind:Kind,x:number,y:number,width:number) {
    this.pads.push({kind,x,y,base:y,width,hearts:kind==='rune'?0:1,timer:0});
  }
  coilSealed=false;
  coilLift=1;
  get waitingForCoil(){return this.id===155 && !this.coilSealed && !this.open;}
  lowerCoilGate(){
    if(this.coilSealed)this.coilLift=Math.max(0,this.coilLift-.08);
  }
  resetCoil(g:Game){
    if(this.coilSealed)g.cave.openGate(coilGate.x,coilGate.floor,coilGate.height);
    this.coilSealed=false;
    this.coilLift=1;
  }
  private ferryStep=0;
  private launchSpeed=0;
  // A neutral jump keeps the speed of the deck at takeoff, even if it docks.
  ferryMomentum(g:Game,ride:{x:number;y:number}|undefined,jumping:boolean,step:number){
    if(jumping)this.launchSpeed=ride===this.pads[0] ? this.ferryStep/step : 0;
    else if(g.grounded || g.inWater || g.climbing || g.jetting || g.grapple.attached || g.combatGrace)this.launchSpeed=0;
    return this.launchSpeed;
  }
  get airVent(){return this.id===150 ? vaultVent : undefined;}
  breathes(p:{x:number;y:number}){
    const vent=this.airVent;
    return vent && p.y>=vent.y && p.y<vent.y+vent.height && Math.abs(p.x-vent.x)<vent.width/2;
  }
  get escapeRaft(){return this.id===142 ? this.pads[1] : undefined;}
  // The crocodile lowers the log, but its exposed key is always within reach on deck.
  get keySuspended() {return (this.id===147 || this.id===155) && !this.open;}
  hint(hasKey:boolean) {
    if(this.open) {
      if(this.id===147) return 'The key landed beneath the cage. Climb the east wall to leave.';
      if(this.id===154) return 'Ride the rising lift, or climb the ladder hanging beneath it.';
      if(this.id===155 && !hasKey) return 'The serpent dropped the brass key.';
      return '';
    }
    switch(this.id) {
      case 146:return this.stage && !hasKey ? 'Ride the white flower. Jump left onto the cistern for the key.' : '';
      case 150:
        if(hasKey)return '';
        if(this.stage===1)return 'Climb out and jump to the high idol, or grapple its button.';
        if(this.stage===2)return 'Dive under the far waterfall. Follow the chain on the left.';
        if(this.stage===3)return 'Go left for the key. Catch your breath in the bubbles.';
        return '';
      case 149:return this.stage ? 'Jump across the glowing platforms. Gold sparks mean they’re about to vanish.' : '';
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
            if(ride!==s && !s.timer)continue;
            s.timer=(s.timer+1)%30;
            s.y=s.base-(bloomDip[s.timer] ?? 0)/22;
            if(ride===s && s.timer===bloomDip.length){
              this.stage++;
              g.player.setLinvel({x:6.2,y:26},true);
            }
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
        if(!this.stage && cut(22,26)){
          cave.openGate(22,26,3);
          this.stage=1;
        }
        if(this.stage) {
          this.clock++;
          for(const [i,p] of this.pads.entries()){
            p.timer=Math.max(0,this.clock-i*runeCycle.stagger)%runeCycle.period;
            p.hearts=p.timer>=runeCycle.form && p.timer<runeCycle.fade ? 1:0;
          }
        }
        if(foot>=36.5 && x>47.5)this.open=true;
        break;
      case 150:
        this.stage=g.machinery.devices.reduce((n,m)=>n+Number(m.latched),0);
        break;
      case 151:{
        const {door,floor,roof,lightTicks}=mangroveCell;
        if(!this.open)for(let y=floor;y<roof;y++){
          if(!cave.solid[door+y*WIDTH]){
            this.open=true;
            this.stage=y;
            break;
          }
        }
        if(this.open)this.clock=Math.min(lightTicks,this.clock+1);
        break;
      }
      case 154:
        this.open=g.scales!.update(g,pad);
        this.stage=!this.open ? 0 : pad.y>=pad.base+scales.travel-.001 ? 2 : 1;
        break;
      case 155:
        if(!this.coilSealed && x>=coilGate.entry && g.worldBoss!.hearts && !g.dead){
          this.coilSealed=true;
          cave.closeGate(coilGate.x,coilGate.floor,coilGate.height);
          g.grapple.release();
        }
        this.lowerCoilGate();
        if(!this.open && !g.worldBoss!.hearts && !g.bossEnding) {
          this.open=true;
          if(this.coilSealed)cave.openGate(coilGate.x,coilGate.floor,coilGate.height);
          this.coilSealed=false;
          g.key!.x=Math.max(41,Math.min(86,g.worldBoss!.x));
          g.key!.y=28;
        }
        if(this.open){
          this.coilLift=Math.min(1,this.coilLift+1/24);
          g.key!.y=Math.max(26.85,g.key!.y-.12);
        }
        break;
    }
  }
}
