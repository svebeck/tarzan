import type {Game} from './game.ts';
import {WIDTH} from './generator.ts';

type Craft='net'|'raft'|'skiff'|'rib'|'lift'|'ferry'|'sloop'|'mast'|'sail'|'dinghy'|'plank'|'spar'|'switch';
type Platform={kind:Craft;x:number;y:number;base:number;width:number;hearts:number;timer:number};
// Only required mechanisms gate the exit. A ride, lure or shield can help
// with a crossing without being the only way to complete it.
const requiredMechanisms=new Set([203,204,216]);
export const powderDock={left:35,right:64};
export const falls={dock:16.5,top:39,lip:63,pool:25};
const escapeMooring=73.45;
const glide=(x:number,to:number,step:number)=>x+Math.max(-step,Math.min(step,to-x));
export const ports=[24,32,40,47,55,63];
export const winches=[17,37];
const raiseSeconds=.32;
export const volley=(t:number,i:number)=>(t+4.8-i*.66)%4.8;
export function barrelHeight(x:number) {return 33.6-Math.max(0,x-42)*.34;}
export function raceHeight(x:number) {return 43.6-Math.max(0,Math.min(4,(x-25)*4/19))-Math.max(0,Math.min(5,(x-60)*5/21));}

export class IslandTrial {
  readonly id:number;
  readonly pads:Platform[]=[];
  // The dry dock sits in front of the ocean, even after the sluice opens.
  get dryDock() {return this.id===203 ? powderDock : undefined;}
  open=false;
  stage=0;
  time=0;
  timer=0;
  bootsOff=false;
  barrel=0;
  shieldBroken=false;
  diverted=false;
  get wharfFuse(){return this.id===212 && this.stage===2 ? Math.min(1,this.timer/.85) : 0;}
  get gateRows(){return Math.floor(this.gateLift*8);}
  get gateLift(){return this.id===211 && this.open ? Math.min(1,this.timer/.68) : 0;}
  get discarded(){return this.id===212 && !this.diverted && this.barrel>42;}
  get kegY(){return this.discarded ? 33.6-Math.max(0,this.barrel-48)**2 : barrelHeight(this.barrel);}
  volleyX?:number;
  private readonly raisedAt:(number|undefined)[]=[];
  readonly broadsideBalls:(number|undefined)[]=[];
  barricadeImpactX?:number;
  barricadeLatchedX?:number;
  barricadeAngle(i:number) {
    const start=this.raisedAt[i];
    if(start===undefined)return 0;
    const t=Math.min(1,(this.time-start)/raiseSeconds);
    return Math.PI/2*t*(2-t);
  }
  // Sample cover at the instant the ball reaches it. Raising a barricade
  // after a shot has passed cannot erase that shot behind the player.
  private broadsideBall(i:number,age:number,dt:number) {
    if(age<0 || age>.92)return;
    const x=ports[i]-14*age;
    for(let j=0;j<winches.length;j++){
      const start=this.raisedAt[j],face=winches[j]+2.75;
      if(start===undefined || ports[i]<=face || x>face)continue;
      const sinceContact=(face-x)/14;
      if(this.time-sinceContact<start)continue;
      if(sinceContact<dt)this.barricadeImpactX=face;
      return;
    }
    return x;
  }
  readonly ridden=new Set<Platform>();
  private boarded=false;
  // Steering ends at the rapids. The boat then moves independently, so
  // jumping clear never reverses it back up the falls.
  plunge:'channel'|'rapids'|'fall'|'landing'|'beached'='channel';
  private fallSpeed=0;
  escapeSailing=false;
  escapeMoored=false;
  escapeSplash=false;
  private escapeFallSpeed=0;
  get escapeRaft() {return this.id===202 ? this.pads[1] : undefined;}
  get escapeTilt() {return -.22*Math.min(1,this.escapeFallSpeed/10);}
  moorEscapeRaft() {
    const raft=this.escapeRaft;
    if(!raft)return;
    raft.x=escapeMooring;
    raft.y=falls.pool+.55;
    this.escapeMoored=true;
    this.escapeFallSpeed=0;
  }
  private sailEscape(dt:number) {
    this.escapeSplash=false;
    const raft=this.escapeRaft;
    if(!raft || !this.escapeSailing || this.escapeMoored)return;
    if(raft.x<falls.lip+raft.width/2) {
      raft.x+=dt*6.4;
      return;
    }
    if(raft.y>falls.pool+.55) {
      raft.x+=dt*7;
      this.escapeFallSpeed+=25*dt;
      raft.y=Math.max(falls.pool+.55,raft.y-this.escapeFallSpeed*dt);
      this.escapeSplash=raft.y===falls.pool+.55;
      return;
    }
    raft.x=glide(raft.x,escapeMooring,dt*4);
    this.escapeFallSpeed*=Math.exp(-5*dt);
    if(raft.x===escapeMooring)this.moorEscapeRaft();
  }
  get raftTilt() {
    if(this.plunge==='fall')return -.22*Math.min(1,this.fallSpeed/10);
    if(this.plunge==='landing')return .17*Math.sin(this.timer*10)*Math.exp(-3*this.timer);
    return 0;
  }
  resetRaft() {
    if(this.id!==202)return;
    const boat=this.pads[0];
    boat.x=falls.dock;boat.y=boat.base;
    this.plunge='channel';
    this.timer=this.stage=this.fallSpeed=0;
  }
  private sail(ride:unknown,x:number,dt:number) {
    const boat=this.pads[0],aboard=ride===boat,bow=x-boat.x;
    switch(this.plunge) {
      case 'channel': {
        if(aboard && boat.x>39 && boat.x<43 && bow>.6)this.stage=1;
        if(boat.x<38)this.stage=0;
        const high=this.stage && boat.x>39 && boat.x<58;
        boat.y=glide(boat.y,boat.base+(high?4.85:0),dt*3.6);
        const speed=aboard ? (bow>.06 ? Math.min(6,3+bow*3) : Math.max(-3,bow*5)) : -4;
        boat.x=Math.max(falls.dock,boat.x+speed*dt);
        if(boat.x>=58 && aboard)this.plunge='rapids';
        break;
      }
      case 'rapids':
        boat.x+=dt*(5+.42*(boat.x-58));
        boat.y=glide(boat.y,boat.base,dt*5);
        if(boat.x>=falls.lip+boat.width/2)this.plunge='fall';
        break;
      case 'fall':
        boat.x+=dt*7;
        this.fallSpeed+=25*dt;
        boat.y-=this.fallSpeed*dt;
        if(boat.y<=falls.pool+.55) {
          this.plunge='landing';this.open=true;
          boat.y=falls.pool+.55;
        }
        break;
      case 'landing':
        this.timer+=dt;
        boat.x=glide(boat.x,79,dt*Math.max(2,6-this.timer*3));
        boat.y=falls.pool+.55-.72*Math.sin(this.timer*8)*Math.exp(-2.2*this.timer);
        if(boat.x===79)this.plunge='beached';
        break;
      case 'beached':boat.y=falls.pool+.55;break;
    }
  }
  get onDock() {return this.id===208 || this.id===212;}
  constructor(id:number) {this.id=id;}
  pad(kind:Craft,x:number,y:number,width:number) {
    this.pads.push({kind,x,y,base:y,width,hearts:1,timer:0});
  }
  get locked() {return !this.open && requiredMechanisms.has(this.id);}
  get hint() {
    if(this.id===202) {
      if(this.plunge==='rapids' || this.plunge==='fall')return 'Waterfall ahead! Stay aboard for the plunge.';
      if(this.plunge==='landing' || this.plunge==='beached')return 'Jump to the pier or swim to its ladder.';
      if(this.pads[0].x>34)return 'Stay aboard. Take the high or low fork into the rapids.';
    }
    if(this.open) {
      switch(this.id) {
        case 203:return 'The dock is draining! Go through the low passage under the sluice.';
        case 204:return 'Swim up through the broken plug. The blowhole will lift you over the lip.';
        case 207:return 'Ballast released! Climb the wooden ribs as the wreck rises.';
        case 211:return 'Follow the current under the grate and climb out on the right.';
        case 213:return 'Ride the bubbles. Steer right at the top or grab the ladder.';
        case 215:return 'The key below deck unlocks the cabin above the skylight.';
        case 218:return 'Take the jet pack on the right. Fly around the stern to the upper portal.';
        default:return requiredMechanisms.has(this.id) ? 'The portal is open!' : 'Head for the portal.';
      }
    }
    if(this.id===217 && this.ridden.size)return 'Climb the ropes if you fall. Hook the gold stern lantern and reel up.';
    if(this.id===208 && this.stage)return 'Jump from the lifts to the ladders and climb to the top deck.';
    if(this.id===201 && this.stage)return 'Jump from the pier onto the cargo net.';
    if(this.id===205 && this.stage)return 'Swim under the reef. Hold Down to dive and Up to surface.';
    if(this.id===209 && this.stage)return 'Board the ferry to the right of the bell. Wait for it to return if you miss.';
    if(this.id===210 && this.stage)return 'Hold Up at the mast, then jump onto the red sail as it passes.';
    if(this.id===212 && this.stage)return 'The next barrel will roll down the ramp. Wait for the blast.';
    if(this.id===212 && this.discarded)return 'Spin jump onto the switch. Another keg is on its way.';
    if(this.id===214 && this.stage)return 'Stay left of the barricade. Cross after the bright gunports fire.';
    return '';
  }
  // Returning to the runway rearms just this stretch of fuse.
  resetRace(landings:number) {
    if(this.id===216 && !this.open)this.barrel=landings ? 39 : 0;
  }
  current({x,y}:{x:number;y:number},inWater:boolean,vertical:number,dt:number,vx:number,vy:number) {
    // Surface gusts, periodic undertow and the pressure jet use the same
    // collision controller as swimming. Never teleport across a reef.
    if(this.id===211){
      if(x>17 && x<51 && y>24.9)vx=this.open?Math.min(7,vx+44*dt):Math.max(-7,vx-44*dt);
      if(inWater && x>51 && x<63 && y<26){
        if(!this.open)vx-=dt*12;
        else if(this.gateLift>.55)vx=Math.min(8,vx+dt*34);
      }
    }
    if(this.id===213 && this.open && x>=57 && x<61.99 && y<37.8)vy=Math.max(vy,11);
    if(this.id===213 && !this.open && inWater && Math.sin(this.time*1.35)>.66)vx-=dt*46;
    if(this.id===204 && this.open && x>39 && x<43 && y>24 && y<41)vy=Math.max(vy,10);
    if((this.id===204 || this.id===205) && inWater && vertical<0)vy=-4;
    return {vx,vy};
  }
  get blast() {
    switch(this.id) {
      case 203:return {x:36,y:30};
      case 212:return {x:72.5,y:29};
      case 216:return {x:90,y:35};
    }
  }
  get missedSwitch() {return this.id===216 && !this.open && this.barrel>=(this.stage ? 90 : 51) && this.stage<2;}

  advanceFuse(g:Game,dt:number){
    if(this.id!==212 || this.stage!==2 || this.open)return;
    this.timer+=dt;
    if(this.wharfFuse===1){
      this.open=true;
      g.cave.openGate(72,27,8);
      return true;
    }
  }

  // Advance only the visible hardware while a reveal holds the player still.
  moveRigging(dt:number){
    if(this.id===201 && this.stage)this.pads[0].y=glide(this.pads[0].y,27,dt*4);
    if(this.id===207 && this.open)for(const [i,rib] of this.pads.entries())
      rib.y=glide(rib.y,27+i*1.95,dt*(1+i*.58));
  }

  update(g:Game,ride:unknown,vertical:number,dt:number):'cannon'|undefined {
    const {x,y}=g.player.translation();
    const c=g.cave,p=this.pads,first=p[0],near=(u:number,v:number,r=1.6)=>Math.hypot(x-u,y-v)<r;
    const previous=this.time;
    this.time+=dt;
    switch(this.id) {
      case 201: {
        const crab=g.monsters[0];
        if(!crab.hearts || (crab.attackTime ?? 0)>=crab.rules.windup && Math.abs(crab.x-24)<2.1)this.stage=1;
        this.moveRigging(dt);
        if(ride===first && this.stage)this.open=true;
        break;
      }
      case 202:
        this.sail(ride,x,dt);
        this.sailEscape(dt);
        break;
      case 203: {
        const impact=g.monsters[0].cannon?.impact;
        if(!this.shieldBroken && (!c.solid[27+30*WIDTH] || !c.solid[27+31*WIDTH] ||
            impact && Math.abs(impact.x-28)<.4 && impact.y>30)){
          this.shieldBroken=true;
          c.openGate(27,30,2);
        }
        if(!this.open && (!c.solid[23+30*WIDTH] || impact && Math.abs(impact.x-23.5)<1.2 && impact.y>29)) {
          this.open=true;
          c.openGate(23,30,1);
          for(let u=powderDock.left;u<39;u++)c.openGate(u,25,14);
          for(let u=59;u<powderDock.right;u++)c.openGate(u,25,4);
        }
        // Drain through the grating into the sea. The two open ends alone
        // would equalise with the neighbouring pools above the dock floor.
        if(this.open && this.timer<8) {
          this.timer+=dt;
          const surface=Math.max(25,33-2*this.timer);
          for(let u=powderDock.left;u<powderDock.right;u++)for(let v=Math.floor(surface);v<(surface===25?26:33);v++) {
            const tile=u+v*WIDTH;
            c.water[tile]=Math.min(c.water[tile],Math.max(0,surface-v));
          }
          c.waterRevision++;
        }
        break;
      }
      case 204:
        if(!this.open)for(let u=39;u<43;u++)if(!c.solid[u+26*WIDTH])this.open=true;
        break;
      case 205:
        if(!c.solid[21+26*WIDTH]) {
          this.stage=1;
          this.timer=(this.timer+dt)%17;
          if(x>50)this.open=true;
          for(const [i,s] of g.monsters.entries()) {
            if(!s.hearts)continue;
            const feeding=this.timer<12 && !this.open;
            const to=feeding ? 20+i*2 : 33+i*7;
            s.lureX=to;
          }
        }
        break;
      case 207:
        if(!c.solid[28+26*WIDTH] || !c.solid[29+26*WIDTH])this.open=true;
        this.moveRigging(dt);
        break;
      case 208:
        for(const [i,lift] of p.entries()) {
          const gun=g.monsters[i];
          // Hydraulic pressure builds as the gun primes, clearing the shot.
          const priming=gun.attackTime!==null && gun.attackTime>.42 && gun.attackTime<gun.rules.windup;
          if(ride===lift && (priming || gun.cannon?.fired || !gun.hearts))lift.timer=2.3;
          lift.timer-=dt;
          lift.y=glide(lift.y,lift.base+(lift.timer>0 ? 3.5 : 0),dt*4.2);
          if(ride===lift && lift.y>lift.base+2)this.stage|=1<<i;
        }
        this.open=this.stage===7;
        break;
      case 209: {
        const tide=25+3*Math.max(0,Math.sin(this.time*.66-1));
        if(this.time>=this.timer) {
          this.timer=this.time+.08;
          for(let u=15;u<47;u++)for(let v=25;v<28;v++) {
            const i=u+v*WIDTH;
            if(!c.solid[i])c.water[i]=Math.max(0,Math.min(1,tide-v));
          }
          c.waterRevision++;
        }
        if(vertical>0 && near(49,30,2.4))this.stage=1;
        if(this.stage) {
          if(ride===first)this.boarded=true;
          first.x=glide(first.x,this.boarded ? 73 : 55,dt*5);
          if(this.boarded && first.x>=72 && ride===first)this.open=true;
          if(ride!==first && !this.open)this.boarded=false;
        }
        break;
      }
      case 210: {
        const [,mast,sail,dinghy]=p;
        if(ride===first || ride===mast)this.stage=1;
        if(this.stage)this.timer+=dt;
        const f=.5-.5*Math.cos(this.timer*.29);
        first.x=mast.x=g.ladders[0].x=18+33*f;
        sail.x=69-33*f;
        dinghy.x=41+23*Math.sin(this.time*.48);
        if(this.stage && ride===sail)this.open=true;
        break;
      }
      case 211:
        if(!this.open && g.owned.has('gravityBoots') && vertical>0 && near(59,19,2.2))
          this.bootsOff=this.open=true;
        if(this.open && this.gateLift<1){
          const before=this.gateRows;
          this.timer+=dt;
          const rows=this.gateRows-before;
          if(rows)c.openGate(62,18+before,rows);
        }
        break;
      case 212:
        for(const plank of p) {
          if(plank.kind!=='plank')continue;
          if(ride===plank || plank.timer)plank.timer+=dt;
          if(plank.timer>.71)plank.y=glide(plank.y,24,dt*4.4);
          if(plank.timer>4){plank.timer=0;plank.y=plank.base;}
        }
        if(this.open)break;
        if(this.stage===2){
          this.advanceFuse(g,dt);
          break;
        }
        // A missed keg rolls off the end of the upper track. The switch
        // stays latched for the next one, even if pressed after the fork.
        if(p.some(pad=>pad.kind==='switch' && ride===pad))this.stage=1;
        if(x>17 && !this.barrel)this.barrel=14;
        if(!this.barrel)break;
        if(this.barrel<=42)this.diverted=!!this.stage;
        this.barrel+=dt*4.8;
        if(!this.diverted && this.barrel>51){this.barrel=0;break;}
        if(this.barrel>=61) {
          this.stage=2;
          for(let u=59;u<65;u++)c.openGate(u,24,9);
          // The mounted gun goes down with its platform before the camera follows the fuse.
          for(const gun of g.monsters)if(gun.kind==='gunner' && gun.x>=59 && gun.x<65){
            gun.cannon?.clear();
            gun.setSummoned(false);
          }
        } else if(near(this.barrel,this.kegY,.92))return 'cannon';
        break;
      case 213:
        if(x>=57.6 && x<61 && y<21)this.bootsOff=this.open=true;
        break;
      case 214: {
        let struck=false;
        this.volleyX=undefined;
        this.barricadeLatchedX=this.barricadeImpactX=undefined;
        for(const [i,control] of winches.entries()){
          const start=this.raisedAt[i];
          if(start===undefined){
            if(vertical>0 && near(control,28,2)){
              this.raisedAt[i]=this.time;
              this.stage++;
            }
          } else if(previous<start+raiseSeconds && this.time>=start+raiseSeconds){
            this.barricadeLatchedX=control+2;
          }
        }
        this.open=this.stage===winches.length;
        for(const [i,u] of ports.entries()) {
          const phase=volley(this.time,i);
          if(phase>=1 && phase<1+dt)this.volleyX=u;
          const hit=this.broadsideBall(i,phase-1,dt);
          this.broadsideBalls[i]=hit;
          if(hit!==undefined && near(hit,27.85,.88))struck=true;
        }
        if(struck)return 'cannon';
        break;
      }
      case 215:
        if(!g.monsters[0].hearts)this.open=true;
        break;
      case 216: {
        this.stage=g.landings;
        const second=this.stage>0,start=second ? 46 : 13;
        if(this.missedSwitch) {
          if(x<=start && Math.abs(y-g.footOffset-(second ? 39 : 43))<.8 && g.grounded)
            this.resetRace(this.stage);
          break;
        }
        if(x>start || this.barrel>(second ? 39 : 0))
          this.barrel=Math.min(second ? 90 : 51,this.barrel+dt*13);
        if(!this.open && this.barrel>=90 && this.stage===2) {
          this.open=true;c.openGate(90,34,6);c.openGate(91,34,6);
        }
        break;
      }
      case 217: {
        for(const [i,spar] of p.entries()) {
          if(spar.kind==='dinghy')spar.x=40+22*Math.sin(this.time*.32);
          else {
            spar.y=spar.base+1.6*Math.sin(this.time*2.15-i*.92);
            if(ride===spar)this.ridden.add(spar);
          }
        }
        const hook=g.grapple.points[0];
        if(g.grapple.attached && hook && hook.x>=64.8 && hook.x<68.1 && hook.y>38.8)this.open=true;
        break;
      }
      case 218:this.open=!g.worldBoss?.hearts;break;
    }
  }
}
