import RAPIER from '@dimforge/rapier2d-compat';
import { WIDTH, HEIGHT, type Cave } from './cave.ts';
import type { PatrolMonster } from './patrol-monster.ts';

export type Roost={kind:'bat'|'spider';x:number;roof:number;infernal?:boolean};
const fixed=RAPIER.QueryFilterFlags.ONLY_FIXED;
const ease=(t:number)=>t*t*(3-2*t);

// Find flat, dry overhangs in generated caves without disturbing the spawn
// chamber or the reservoir. Each region gets at most one encounter.
export function sandboxRoosts(cave:Cave) {
  const roosts:Roost[]=[];
  function place(kind:Roost['kind'],from:number,to:number) {
    for(let x=from;x<to;x++) for(let y=HEIGHT-2;y>=5;y--) {
      const top=x+y*WIDTH;
      if(!cave.solid[top] || !cave.solid[top-1] || !cave.solid[top+1]) continue;
      let floor=top-WIDTH;
      while(floor>0 && !cave.solid[floor] && !cave.water[floor] && !cave.lava[floor]) floor-=WIDTH;
      const gap=(top-floor)/WIDTH-1;
      if(gap<5 || gap>12 || !cave.solid[floor]) continue;
      if(cave.solid[top-WIDTH-1] || cave.solid[top-WIDTH+1]) continue;
      roosts.push({kind,x:x+.5,roof:y});
      return;
    }
  }
  place('bat',40,49);
  place('spider',60,74);
  place('bat',78,94);
  return roosts;
}

export class CeilingAmbush {
  home:Roost;
  phase:'rest'|'wake'|'dive'|'return'|'lower'|'fall'='rest';
  private clock=0;
  private travel=0;
  private target={x:0,y:0};
  private duration=1;
  private spent=false;
  private anchored=true;
  launched=false;

  private readonly patrol?:{left:number;right:number};
  constructor(home:Roost,patrol?:{left:number;right:number}) {
    this.home=home;
    this.patrol=patrol;
    this.anchored=!patrol;
  }

  get folded() {
    if(!this.anchored) return 0;
    if(this.phase==='wake') return 1-ease(Math.min(1,this.clock/.32));
    if(this.phase==='return') return 1-ease(Math.min(1,this.travel*4));
    return this.phase==='rest' ? 1 : 0;
  }

  retreat(){
    if(this.phase==='dive')this.phase='return';
    if(this.phase==='wake' || this.phase==='rest'){
      this.phase='rest';
      this.clock=-1.65;
    }
  }

  bite() {
    if(this.phase!=='dive' || this.spent) return false;
    this.spent=true;
    return true;
  }

  // Return control to the normal ground patrol when the spider touches down.
  // Bats retrace their dive between attacks.
  step(enemy:PatrolMonster,world:RAPIER.World,cave:Cave,dt:number,player?:RAPIER.Vector) {
    this.launched=false;
    // Hover during the warning, then give the falling shard a head start.
    if(enemy.icicle?.state==='warning') {
      this.clock=-1.15;
      return true;
    }
    // Open-air bats cruise between dives. Keep the takeoff point fixed
    // during the attack so a dodged bat returns to its own flight lane.
    if(this.patrol && this.phase==='rest'){
      const {left,right}=this.patrol;
      if(enemy.x<=left)enemy.facing=1;
      if(enemy.x>=right)enemy.facing=-1;
      this.home.x=enemy.x=Math.max(left,Math.min(right,enemy.x+enemy.facing*2.7*dt));
      if(enemy.icicle?.state==='hanging') return true;
    }
    const {x,roof,kind}=this.home;
    const bat=kind==='bat';
    if(this.anchored && !cave.solid[Math.floor(x)+roof*cave.width]) this.anchored=false;
    if(!bat && !this.anchored && this.phase!=='fall') {
      this.phase='fall';
      this.clock=0;
    }
    this.clock+=dt;
    if(this.phase==='rest') {
      if(!player || this.clock<0 || Math.abs(player.x-x)>(bat ? enemy.rules.trigger : 5) ||
        (this.patrol ? player.y<enemy.y-3.5 || player.y>enemy.y+9 : player.y>=roof || roof-player.y>16) ||
        cave.isWaterAt(player.x,player.y)) return true;
      const origin=enemy.center;
      const ray=new RAPIER.Ray(origin,{x:player.x-x,y:player.y-origin.y});
      if(world.castRay(ray,1,true,fixed)) return true;
      enemy.facing=Math.sign(player.x-x) || enemy.facing;
      this.phase='wake';
      this.clock=0;
      this.launched=true;
      return true;
    }
    if(this.phase==='wake') {
      if(this.clock<.34) return true;
      this.phase=bat ? 'dive' : 'lower';
      this.spent=false;
      if(bat) {
        // Commit once. Running past the bat or ducking out of its path works.
        const aim=player ?? enemy.center;
        this.target={x:aim.x,y:this.patrol ? aim.y-.22 : Math.min(roof-1,aim.y-.22)};
        this.duration=Math.max(.48,Math.hypot(aim.x-x,roof-aim.y)/11);
        enemy.facing=Math.sign(aim.x-x) || enemy.facing;
      }
    }
    if(!bat) {
      const drop=dt*(this.phase==='fall' ? 2+22*this.clock : Math.min(9,2+(this.clock-.34)*18));
      const floor=world.castRay(new RAPIER.Ray({x,y:enemy.y+.35},{x:0,y:-1}),drop+.35,true,fixed);
      enemy.y-=floor ? floor.timeOfImpact-.35 : drop;
      enemy.stride+=drop*5;
      return !floor;
    }
    const returning=this.phase==='return';
    const t=Math.max(0,Math.min(1,this.travel+(returning ? -dt*.82 : dt)/this.duration));
    const nextX=x+(this.target.x-x)*ease(t);
    const nextY=roof-1+(this.target.y-roof+1)*Math.sin(t*Math.PI/2);
    const path=new RAPIER.Ray(enemy.center,{x:nextX-enemy.x,y:nextY-enemy.y});
    if(world.castRay(path,1,true,fixed) || cave.isWaterAt(nextX,nextY+.2)) {
      // A new obstruction (sand or cooled lava) can cut off the return.
      if(returning || !this.travel) {
        if(returning) {
          this.home={kind,x:enemy.x,roof:enemy.y+1};
          this.anchored=false;
        }
        this.travel=0;
        this.phase='rest';
        this.clock=-1.65;
      } else this.phase='return';
      return true;
    }
    if(returning && Math.abs(nextX-enemy.x)>.001) enemy.facing=Math.sign(nextX-enemy.x);
    enemy.x=nextX;
    enemy.y=nextY;
    this.travel=t;
    if(t===1) this.phase='return';
    if(returning && t===0) {
      this.phase='rest';
      this.clock=-1.65;
    }
    return true;
  }
}
