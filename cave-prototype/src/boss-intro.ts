import {echoName,choirName} from './abyss.ts';
import {bossNames,type BossId} from './enemy-catalog.ts';
import type {Game} from './game.ts';
import type {PatrolMonster} from './patrol-monster.ts';

type Act=BossId|'guards';

const titles:Record<Act,string>={
  centipede:'Borer of the Forgotten Kingdom',
  bear:'Lord of the High Boughs',serpent:'Terror of the Mangroves',captain:'Scourge of the Shallows',
  pharaoh:'Keeper of the Sun Tomb',webSpider:'Mistress of Silk',yeti:'Guardian of the Summit',
  wizard:'The Crown’s Conjurer',guards:'The King’s Last Defence',king:'Lord of the Stolen Throne',
  demon:'Beneath the Crown'
};

export function encounter(game:Game){
  if(game.dead || game.expedition?.abyss.busy)return;
  if(!game.expedition && game.duel?.throne==='guards')return 'guards';
  const boss=game.activeBoss;
  if(!boss?.hearts)return;
  return boss.king && game.expedition?.abyss.seated ? 'guards' : boss.bossId;
}

export function blackKnights(game:Game){
  return game.expedition?.abyss.guards ?? game.monsters.filter(m=>m.kind==='knight' && !m.king);
}

function ease(t:number,from:number,to:number){
  const u=Math.min(1,Math.max(0,(t-from)/(to-from)));
  return u*u*(3-2*u);
}

// A presentation clock. The actor poses never advance strike timers or move
// hitboxes, and returning through the same room doesn't replay the reveal.
export class BossIntro {
  readonly act:Act;
  readonly name:string;
  readonly title:string;
  readonly actors:PatrolMonster[];
  readonly focus:{x:number;y:number};
  readonly roof:number;
  age=0;
  constructor(game:Game,act:Act){
    this.act=act;
    this.actors=act==='guards' ? blackKnights(game) : [game.activeBoss!];
    const mine=game.goldshaft?.guardian(this.actors[0]);
    const guardian=this.actors[0].guardian ?? this.actors[0].ghost;
    const royal=game.expedition && (act==='king' || act==='demon');
    this.name=royal ? act==='king'?echoName:choirName : guardian?.name ?? mine?.name ?? (act==='guards' ? game.expedition?'The Vault Sentries':'Black Knights' : act==='webSpider' && game.expedition ? 'Spider Queen' : bossNames[act]);
    this.title=royal ? act==='king'?'The Last Oath':'The Stolen Voices' : guardian?.title ?? mine?.title ?? (act==='guards' && game.expedition ? 'The Lance and the Bell' : titles[act]);
    const {x,y}=this.actors[0];
    const lift=royal ? act==='king'?2.15:2.9 : act==='bear' || act==='yeti' || act==='demon' ? 2.2 : act==='webSpider' ? 1.8 : 1.55;
    this.focus={x:this.actors.reduce((sum,m)=>sum+m.x,0)/this.actors.length,y:y+lift};
    const {solid,width,height}=game.cave;
    let roof=Math.ceil(y+2);
    while(roof<Math.min(height,y+9) && !solid[Math.floor(x)+roof*width])roof++;
    this.roof=roof;
  }
  cameraX(halfWidth:number){
    // On portrait screens the space between the guards can fill the whole
    // shot. Cut from one knight to the other on the sword salute.
    if(this.actors[0].centipede)return this.focus.x+Math.min(3,halfWidth*.42);
    if(this.act!=='guards' || halfWidth>=6.5)return this.focus.x;
    return this.actors[this.progress<.56 ? 0 : 1].x;
  }
  get duration(){return this.act==='king' ? 2.8 : 3.6;}
  get progress(){return Math.min(1,this.age/this.duration);}
  get framing(){return ease(this.progress,0,.24)*(1-ease(this.progress,.79,1));}
  get caption(){return ease(this.progress,.37,.45)*(1-ease(this.progress,.74,.82));}
  get pose(){return ease(this.progress,.26,.45)*(1-ease(this.progress,.61,.8));}
  get landing(){return ease(this.progress,.2,.45);}
  get impact(){return Math.max(0,1-Math.abs(this.progress-.46)*16);}
}

export class BossIntroductions {
  private seen=new WeakMap<Game,Set<Act>>();
  private mineVisits=new WeakSet<PatrolMonster>();
  current?:BossIntro;
  begin(game:Game){
    if(game.dead){this.seen.delete(game);return;}
    if(this.current || game.bossEnding || game.rewardReveal)return;
    const act=encounter(game);
    if(!act)return;
    if(game.goldshaft){
      const boss=game.activeBoss!;
      if(this.mineVisits.has(boss))return;
      this.mineVisits.add(boss);
      return this.current=new BossIntro(game,act);
    }
    const acts=this.seen.get(game) ?? new Set<Act>();
    if(acts.has(act))return;
    acts.add(act);
    this.seen.set(game,acts);
    return this.current=new BossIntro(game,act);
  }
  advance(dt:number){
    const scene=this.current;
    if(!scene)return;
    const before=scene.progress;
    scene.age+=dt;
    if(scene.progress>=1)this.current=undefined;
    return before<.45 && scene.progress>=.45 ? scene.act : undefined;
  }
}
