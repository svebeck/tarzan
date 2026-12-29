import type {EnemyKind} from './enemy-catalog.ts';
import type {PatrolMonster} from './patrol-monster.ts';
import type {Cave} from './cave.ts';

// First sound can play at rest. The second is reserved for movement.
const calls={
  centipede:['steel','mail'],
  spider:['hiss','scuttle'],webSpider:['hiss','scuttle'],scorpion:['rattle','scuttle'],
  troll:['grunt'],yeti:['grunt'],bear:['growl'],wolf:['growl'],ram:['snort'],
  mummy:['moan','drag'],vampire:['breath','flutter'],wizard:['chime'],gnome:['chatter'],
  knight:['steel','mail'],swordsman:['bones','steel'],archer:['bones'],axeman:['bones','mail'],
  pirate:['steel','boots'],gunner:['steel'],bandit:['steel','boots'],
  caveHopper:['rattle','scuttle'],vaultFiend:['growl','claws'],
  gargoyle:['growl','flutter'],
  imp:['chatter','claws'],monkey:['chatter'],bat:['squeak','flutter'],snake:['hiss','rustle'],cactus:['rustle'],
  crab:['claws','scuttle'],maggot:['squelch'],lavaFly:['buzz'],eel:['current'],
  jay:['flutter','swish'],thornBeetle:['rustle','scuttle'],puffer:['bubbles'],sunfin:['bubbles'],
  rimebell:['chime','bubbles'],capling:['rustle','scuttle'],cinderRay:['swish','flutter'],
  eyeSpawn:['breath','squelch'],graveSnail:['rattle','drag'],wispToad:['chime','rustle'],
  crystalSlime:['squelch'],dartFrog:['chatter','rustle'],cinderMaw:['rumble'],
  piranha:['bubbles'],shark:['swish'],crocodile:['rumble','swish'],
} as const satisfies Record<EnemyKind,readonly [string,string?]>;
export type EnemySound=typeof calls[EnemyKind][number];
type Pool=Pick<Cave,'width'|'solid'|'isWaterAt'>;
type Point={x:number;y:number};
export type EnemyCue={sound:EnemySound;strength:number;pan:number;rate:number;submerged:boolean};

// One tile muffles a call. Don't play the room on the other side of a wall.
function transmission(cave:Pool,p:Point,dx:number,dy:number){
  const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*2);
  let last=-1;
  for(let i=1;i<steps;i++){
    const tile=Math.floor(p.x+dx*i/steps)+Math.floor(p.y+dy*i/steps)*cave.width;
    if(cave.solid[tile] && tile!==last){
      if(last!==-1)return 0;
      last=tile;
    }
  }
  return last===-1 ? 1 : .32;
}

export class EnemyAmbience {
  private nextScan=0;
  private quietUntil=0;
  private nearby=new WeakMap<PatrolMonster,{stride:number;x:number;next:number}>();
  private lastSound?:EnemySound;
  private random:()=>number;
  constructor(random=Math.random){this.random=random;}

  // Use simulation time so menus, hit stops and cutscenes never queue up calls.
  update(time:number,player:Point,enemies:readonly PatrolMonster[],cave:Pool,activeBoss:PatrolMonster|null=null):EnemyCue|undefined{
    if(time<this.nextScan)return;
    this.nextScan=time+.16;
    let best=0,chosen:PatrolMonster|undefined,cue:EnemyCue|undefined;
    for(const enemy of enemies){
      const dx=enemy.x-player.x;
      if(Math.abs(dx)>=11 || !enemy.hearts || enemy.concealed || enemy.gargoyle?.phase==='stone')continue;
      const dy=enemy.y+enemy.rules.centerY-player.y;
      const distance=Math.hypot(dx,dy);
      if(distance>=11 || (enemy.bossId && enemy!==activeBoss))continue;
      let state=this.nearby.get(enemy);
      if(!state){
        state={stride:enemy.stride,x:enemy.x,next:time+.25+this.random()*.65};
        this.nearby.set(enemy,state);
      }
      const moving=enemy.stride!==state.stride ||
        (enemy.kind==='bat' && enemy.x!==state.x);
      state.stride=enemy.stride;
      state.x=enemy.x;
      if(!enemy.ready || enemy.attackTime!==null || enemy.guarding || enemy.arsenal?.action ||
        enemy.cannon?.fired || enemy.ceiling?.phase==='dive' || enemy.ceiling?.phase==='wake'){
        state.next=time+1.25;
        continue;
      }
      if(time<this.quietUntil || time<state.next)continue;
      const strength=Math.min(1,(11-distance)/8)*transmission(cave,player,dx,dy);
      if(strength<.08)continue;
      const submerged=cave.isWaterAt(enemy.x,player.y+dy);
      if(enemy.fish && !submerged)continue;
      const [rest,step]=enemy.guardian?.kind==='bellwing' ? ['chime'] as const :
        enemy.guardian?.kind==='scarab' || enemy.guardian?.kind==='locksmith' ? ['steel','mail'] as const :
        enemy.ghost ? ['moan'] as const : calls[enemy.kind];
      const stepChance=enemy.kind==='mummy' ? .28 : .7;
      const sound=moving && step && this.random()<stepChance ? step : rest;
      const weight=strength*(.7+this.random()*.3)*(sound===this.lastSound ? .66 : 1);
      if(weight<=best)continue;
      best=weight;
      chosen=enemy;
      const pitch=enemy.bossId ? .82 : enemy.icy || enemy.caveTroll ? 1.12 : 1;
      const level=sound==='steel' || sound==='squeak' || sound==='hiss' ? .68 : 1;
      cue={sound,strength:strength*level,pan:Math.max(-.8,Math.min(.8,dx/8)),rate:pitch*(.92+this.random()*.16),submerged};
    }
    if(chosen && cue){
      this.nearby.get(chosen)!.next=time+3.6+this.random()*3.8;
      this.quietUntil=time+1.65+this.random()*1.25;
      this.lastSound=cue.sound;
    }
    return cue;
  }
}
