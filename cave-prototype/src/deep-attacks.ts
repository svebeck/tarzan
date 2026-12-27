import {arenaFloor,localColumn,arenas} from './mine-arenas.ts';
import type { PatrolMonster } from './patrol-monster.ts';

export type DeepCaster='toad'|'moth'|'elder';

// The poses, damaging shapes and warning buds share one clock. Everything is
// relative to the caster's feet, so a streamed mine shift moves them together.
export function castDuration(style:DeepCaster,late:boolean){
  return style==='elder' ? late ? 1.8 : 1.4 : style==='toad' ? late ? 2.25 : 1.75 : 1.45;
}

export function hazardCount(style:DeepCaster,late:boolean){
  return style==='elder' ? late ? 7 : 5 : style==='moth' ? late ? 5 : 3 : late ? 2 : 1;
}

export function deepHazard(m:PatrolMonster,style:DeepCaster,i:number){
  const late=m.attackPhase===2,count=hazardCount(style,late);
  if(m.spell || !m.hearts || m.attackTime===null || i>=count)return;
  const t=m.attackTime-m.rules.windup;
  const {left,right,arenaSide,warden}=m.spawnPoint;
  const beyond=(x:number)=>arenaSide && warden ?
    localColumn(m.spawnPoint,x)<4 || localColumn(m.spawnPoint,x)>=arenas[warden].wall :
    x<left-1 || x>right+1;
  const distance=m.castX-m.x;
  if(style==='elder'){
    // The first buds surface before the fists hit. Roots then fan out on both sides.
    const n=Math.ceil(i/2);
    const age=t-n*.39;
    const x=m.castX+(i%2 ? -1 : 1)*n*1.72;
    if(beyond(x) || age<-.6 || age>.55)return;
    const rise=Math.min(1,Math.max(0,age*9),(.55-age)*5);
    return {x,y:arenaFloor(m.spawnPoint,x),rise,active:rise>.15};
  }
  const age=t-i*(style==='toad' ? .5 : 0);
  if(age<0)return;
  if(style==='toad'){
    // The first bounce lands where the miner stood when the throat inflated.
    if(age>=1.75)return;
    const vx=(Math.max(3,Math.abs(distance))-1.4)/.84;
    const x=m.x+m.facing*(1.4+age*vx);
    if(beyond(x))return;
    const arc=age<.84 ? age/.84 : (age-.84)/.91;
    const height=age<.84 ? 1.64*(1-arc)+6*arc*(1-arc) : 10*arc*(1-arc);
    return {x,y:m.y+.33+height,rise:1,active:true};
  }
  // Fire a fan from both wings. Commit to the miner's position before release.
  const rank=i-(count-1)/2;
  const from=Math.sign(rank)*2;
  const duration=Math.min(1.34,Math.max(.65,Math.abs(distance)/11));
  const fraction=age/duration;
  const x=m.x+from+(distance+rank*2.35-from)*fraction;
  const y=m.y+4.4+(m.castY-4.4)*fraction;
  if(y<m.spawnPoint.y || beyond(x) || age>=1.45)return;
  // A crystal pillar intercepts the dart permanently, even beyond its far edge.
  if(m.spawnPoint.arenaSide){
    const steps=Math.ceil(Math.abs(x-m.x-from)*3);
    for(let n=0;n<=steps;n++){
      const u=steps ? n/steps : 1;
      const along=m.x+from+(x-m.x-from)*u;
      if(m.y+4.4+(y-m.y-4.4)*u<arenaFloor(m.spawnPoint,along))return;
    }
  }
  return {x,y,rise:1,active:true};
}

export function deepContact(m:PatrolMonster,p:{x:number;y:number},halfHeight:number){
  const style=m.caster!;
  if(m.canAttack){
    m.beginAttack(Math.sign(p.x-m.x)||m.facing);
    m.castX=p.x;
    m.castY=Math.min(5.5,p.y-m.y);
  }
  for(let i=0;i<hazardCount(style,m.attackPhase===2);i++){
    const a=deepHazard(m,style,i);
    if(!a?.active || Math.abs(a.x-p.x)>(style==='moth' ? .5 : .64))continue;
    if(style==='elder' ? p.y-halfHeight<a.y+1.85*a.rise : Math.abs(a.y-p.y)<halfHeight+.22)
      return Math.sign(p.x-m.x)||m.facing;
  }
  return 0;
}
