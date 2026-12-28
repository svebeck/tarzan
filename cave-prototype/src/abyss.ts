import type {AuthoredLevel,Game} from './game.ts';
import {Material as M} from './generator.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import {smooth} from './tomb.ts';

export const echoName='The Echo King',choirName='The Choir Below';
export const lastFire={x:288,y:4};
export const pit={left:253,right:283,floor:3};
// The windups and impact frames drive both the poses and damage.
export const demonTiming={
  leap:.65,land:1.53,aim:.32,volley:[.86,1.65],fury:[.8,1.35,1.9],
  erupt:1.18,extinguish:1.78,voices:[.95,1.8,2.65]
} as const;
export const breach={left:331,right:337};
export const throneX=343;

// Bedrock follows the outside of each chamber. Keep the seams between
// destinations mineable, but enter the relic rooms through their mouths.
export function carveAbyss(level:AuthoredLevel){
  const {width,solid,water,lava,swamp}=level.layout;
  function box(x:number,y:number,w:number,h:number,m:number=M.Bedrock){
    for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
      const n=i+j*width!;
      solid[n]=m;
      water[n]=lava[n]=swamp![n]=0;
    }
  }
  // Seal the apse to the furnace floor. Enter from the Drowned City.
  box(85,17,36,1);box(120,18,1,7);box(108,24,12,1);
  box(107,24,1,11);box(85,34,22,1);box(85,18,1,12);
  box(99,28,8,1);box(98,24,1,4);
  // A low entrance below the observatory shelves, with an ice lip.
  box(611,69,1,24);box(611,93,26,1);box(636,61,1,32);
  box(611,60,25,1);box(611,61,1,3);
  // The chimneys end underwater. Leave enough clearance to swim
  // under the keels even after the hot and cold fluids have settled.
  box(200,16,2,21);box(219,15,2,22);box(202,36,17,1);
  box(200,10,21,1);box(207,11,7,9);
  // Keep the Locksmith’s gallery floor intact.
  box(284,134,26,1);

  // The old bedrock plinth has space for a second, sealed floor below it.
  box(251,2,101,9);
  box(253,3,95,7,M.Air);
  for(const [x,w,h] of [[283,10,1],[293,2,2],[302,4,3],[313,5,1],[322,3,2],[328,11,4],[339,6,2]])
    box(x,3,w,h);
  for(const [x,w] of [[295,7],[306,7],[318,4],[325,3]])
    for(let i=x;i<x+w;i++)lava[i+3*width!]=.8;
  box(291,8,6,2);box(309,8,5,2);box(321,9,4,1);
  // Leave the breach and the last fire clear. Each enemy has a
  // separate perch so the player can pick a landing before committing.
  level.patrols=[...level.patrols!,
    {kind:'knight',demon:true,x:265,y:3,left:255,right:281},
    {kind:'vaultFiend',eliteId:'ashen-crossing',x:329,y:7,left:328.65,right:330.25},
    {kind:'wolf',infernal:true,x:342,y:5,left:340,right:344},
    {kind:'imp',x:323.5,y:5,left:322.5,right:324.5},
    {kind:'wolf',infernal:true,x:315.5,y:4,left:313.6,right:317.4},
    {kind:'imp',x:304,y:6,left:302.5,right:305.5}
  ];
  level.roosts=[{kind:'bat',infernal:true,x:319.5,roof:10},{kind:'bat',infernal:true,x:298.5,roof:10}];
}

export function crackFloor(game:Game){
  for(let x=breach.left;x<breach.right;x++)game.cave.openGate(x,10,3);
}

export type Cinder={x:number;y:number;vx:number;vy:number};
export class Abyss {
  readonly guards:PatrolMonster[];
  readonly demon?:PatrolMonster;
  readonly bolts:Cinder[]=[];
  readonly marks:number[]=[];
  age=0;
  origin=0;
  busy=false;
  clock=0;
  round=0;
  enraged=false;
  get movement(){return this.round%4;}
  get resting(){
    switch(this.movement){
      case 3:return this.clock>demonTiming.voices[2]+.35;
      case 0:return this.clock>demonTiming.land+.68;
      case 1:return this.clock>this.volleyTimes[this.volleyTimes.length-1]+.65;
      default:return this.clock>demonTiming.extinguish;
    }
  }
  get volleyTimes(){return this.enraged ? demonTiming.fury : demonTiming.volley;}
  launch=0;
  target=0;
  wave=-1;
  blast=0;
  volley=0;
  // The fireballs form on the side the demon has committed to attacking.
  // All shots in that burst follow this aim, even if the hero runs past.
  aim?:{x:number;y:number};
  private turn=0;
  private breathingRoom=0;
  private approachTime=0;
  get bell(){return this.guards.find(g=>g.spawnPoint.sentry==='bellHammer' && g.hearts);}
  get seated(){return this.guards.some(m=>m.hearts>0);}
  constructor(game:Game){
    this.guards=game.monsters.filter(m=>m.blackKnight);
    this.demon=game.monsters.find(m=>m.demon);
  }
  clear(){
    this.turn=this.breathingRoom=this.approachTime=0;
    for(const g of this.guards)g.approaching=false;
    this.bell?.slam?.clear();
    this.enraged=false;
    this.clock=this.round=this.blast=this.volley=0;
    this.wave=-1;
    this.aim=undefined;
    this.bolts.length=this.marks.length=0;
  }
  transform(king:PatrolMonster){
    this.clear();
    this.origin=king.x;
    this.busy=true;
    this.age=0;
    king.slam?.clear();
  }
  get apparition(){
    const t=this.age,leap=smooth((t-4.9)/1.07);
    const fall=smooth((t-5.96)/.36);
    const x=this.origin+(334-this.origin)*leap-69*smooth((t-6.55)/2.15);
    // Fold into a streak of embers to slip through the low passage.
    const fold=smooth((t-6.24)/.42);
    return {x,y:13+1.65*Math.sin(Math.PI*leap)-6*fall+fold*.68,
      scale:smooth((t-1.67)/.94)*(1-fold),jump:leap,fall,fold};
  }
  // The same instant drives both the debris and the actual collision change.
  reveal(game:Game,dt:number){
    if(!this.busy)return;
    const was=this.age;
    this.age+=dt;
    if(was<5.96 && this.age>=5.96)crackFloor(game);
    if(this.age>=8.7){
      this.busy=false;
      game.expedition!.revision++;
    }
  }
  private volleyAt(m:PatrolMonster,p:{x:number;y:number},spread:number,speed:number){
    const y=m.y+2.45;
    const aim=Math.atan2(p.y-y,p.x-m.x);
    for(const a of spread ? [-spread,0,spread] : [0]){
      this.bolts.push({x:m.x,y,vx:speed*Math.cos(aim+a),vy:speed*Math.sin(aim+a)});
    }
  }
  private pulse(m:PatrolMonster,height:number,speed:number){
    for(const dir of [-1,1])this.bolts.push({x:m.x,y:m.y+height,vx:dir*speed,vy:0});
  }
  // A full recovery separates the two weapons. If either falls, its
  // partner takes the next turn. Never interrupt a committed attack.
  private defend(x:number,foot:number,dt:number){
    const bell=this.bell;
    const wave=bell?.slam;
    const hit=bell && wave ? wave.step(bell,x,foot,dt) : 0;
    const current=this.guards.find(g=>g.hearts && g.attackTime!==null);
    if(current && !current.opening)return hit;
    const g=this.guards[this.turn]?.hearts ? this.guards[this.turn] : this.guards.find(g=>g.hearts);
    if(!g || g===current)return hit;
    const dx=x-g.x;
    // Bring the windup into the portrait view. A player running away
    // can still bait the attack instead of being chased indefinitely.
    this.approachTime+=dt;
    g.approaching=Math.abs(dx)>5.15 && this.approachTime<3.8;
    if(current || (wave && wave.radius>=0))return hit;
    this.breathingRoom=Math.max(0,this.breathingRoom-dt);
    if(this.breathingRoom || g.approaching || !g.canAttack)return hit;
    this.approachTime=0;
    g.beginAttack(Math.sign(dx)||g.facing,false,Math.abs(dx));
    this.turn=1-this.guards.indexOf(g);
    this.breathingRoom=this.guards.every(m=>m.hearts) ? .55 : .18;
    return hit;
  }
  // Return the direction of knockback. The game owns player damage,
  // invulnerability frames and the consequences of death.
  fight(m:PatrolMonster,p:{x:number;y:number},foot:number,dt:number){
    if(!m.hearts)return 0;
    if(m.king && this.seated)return this.defend(p.x,foot,dt);
    let hit=0;
    if(m.demon && !this.clock)this.enraged=m.bossPhase===2;
    this.clock+=dt;
    this.blast=Math.max(0,this.blast-dt);
    if(m.king){
      // The sapphire echoes the sentries' high thrust, on both sides.
      // Its second pulse is committed at windup, even across half health.
      const t=m.echoCast ? m.attackTime : null;
      this.volley=t!==null && t<m.rules.windup ? t+dt : 0;
      if(t!==null){
        for(const delay of m.attackPhase===2 ? [0,.62] : [0]){
          const cue=m.rules.windup+delay;
          if(t>=cue && t-dt<cue)this.pulse(m,1.63,9);
        }
      }
    }else{
      const t=this.clock;
      if(t<demonTiming.leap && !this.aim){
        m.facing=Math.sign(p.x-m.x)||m.facing;
        this.launch=m.x;
        this.target=Math.max(256.8,Math.min(279.2,p.x));
      }
      switch(this.movement){
        case 0:{
          const f=smooth((t-demonTiming.leap)/(demonTiming.land-demonTiming.leap));
          m.y=pit.floor+1.22*Math.sin(f*Math.PI);
          m.x=this.launch+(this.target-this.launch)*f;
          if(t>=demonTiming.land && t-dt<demonTiming.land){this.wave=0;this.blast=.24;}
          if(this.wave>=0){
            this.wave+=dt*10;
            const distance=Math.abs(p.x-m.x);
            if((distance<1.6 && this.blast>0 && foot<5.1) ||
              (Math.abs(distance-this.wave)<.55 && foot<3.86))hit=Math.sign(p.x-m.x)||1;
          }
          break;
        }
        case 1:
          if(!this.aim && t>=demonTiming.aim)this.aim={x:p.x,y:p.y};
          for(const cue of this.volleyTimes){
            if(this.aim && t>=cue && t-dt<cue)this.volleyAt(m,this.aim,.28,7.4);
          }
          break;
        case 3:
          for(const [i,cue] of demonTiming.voices.entries()){
            if(t>=cue && t-dt<cue)this.pulse(m,i===2 && this.enraged ? .42 : 1.65,8.5);
          }
          break;
        case 2:
          if(!this.marks.length){
            for(const dx of this.enraged?[-8,-4,0,4,8]:[-5,0,5]){
              const x=p.x+dx;
              if(x>253 && x<283)this.marks.push(x);
            }
          }
          if(t>demonTiming.erupt && t<demonTiming.extinguish){
            for(const x of this.marks)if(Math.abs(p.x-x)<.86)hit=Math.sign(p.x-x)||1;
          }
          break;
      }
      if(t>(this.enraged?4.15:4.65)+(this.movement===0 || this.movement===3?1:0)){
        this.clock=0;this.round++;this.wave=-1;this.marks.length=0;this.aim=undefined;
      }
    }
    for(let i=this.bolts.length-1;i>=0;i--){
      const b=this.bolts[i];
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      const floor=m.king?13:3;
      if(b.x<(m.king?320:253)||b.x>(m.king?349:283)||b.y<floor||b.y>floor+7){
        this.bolts.splice(i,1);
      }else if(Math.abs(b.x-p.x)<.54 && b.y>=foot-.15 && b.y<=p.y+(p.y-foot)+.14){
        this.bolts.splice(i,1);hit=Math.sign(b.vx);
      }
    }
    return hit;
  }
}
