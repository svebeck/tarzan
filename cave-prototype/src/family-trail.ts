import type {Game} from './game.ts';
import type {ActiveEffect,EffectSound} from './effect-sounds.ts';
import type {StorySave} from './story.ts';

// Stable save IDs. Each scene is incidental to the route and never holds the portal.
const scenes={
  0:'morning',21:'sled',126:'beacon',142:'briars',151:'jar',40:'bridge',167:'puppet',
  185:'sneeze',244:'pool',202:'boat',215:'chart',231:'pipes',4:'home'
} as const;
export type Moment=typeof scenes[keyof typeof scenes];
export type Reaction='beacon'|'jar'|'chart'|'pipes';
type Sound=Exclude<EffectSound,ActiveEffect>;
type Point={x:number;y:number};

export const taps=[.55,.91,1.66] as const;
const sounds:Partial<Record<Moment,[number,Sound][]>>={
  sled:[[.7,'shovelSwing'],[1.16,'trollGrunt']],
  briars:[[1.25,'enemyThump'],[1.37,'trollGrunt']],
  bridge:[[1.12,'spinJump'],[1.45,'trollGrunt']],
  puppet:[[2.24,'plateClick']],
  sneeze:[[.28,'trollGrunt'],[.56,'steamHiss'],[1.32,'landSoft']],
  pool:[[1.6,'wizardTap']],boat:[[.64,'waterExit'],[1.4,'trollGrunt']],
  jar:[[.34,'hookPlink']],chart:[[.16,'handsLift']]
};

function ready(kind:Moment,game:Game,p:Point){
  switch(kind){
    case 'morning':case 'home':case 'boat':case 'bridge':case 'sled':return true;
    case 'beacon':return !!game.alpine?.open;
    case 'briars':return p.x>=11;
    case 'jar':return game.hasKey;
    case 'puppet':return p.x>=49 && p.y>33;
    case 'sneeze':return p.x>=76 && p.y>29;
    case 'pool':return game.inWater && p.x>=35 && p.x<62;
    case 'chart':return !!game.island?.open;
    case 'pipes':return !!game.castle?.doors[0].taken;
  }
}

// The same two short calls and slower answer are used for cart, light and pipes.
export function beat(t:number,at:number){
  return Math.max(0,1-Math.abs(t-at-.06)/.14);
}
export function call(t:number){return beat(t,taps[0])+beat(t,taps[1]);}
export function reply(t:number){return beat(t,taps[2]);}

export class FamilyTrail {
  readonly kind?:Moment;
  elapsed=-1;
  origin=0;
  private readonly save:StorySave;
  constructor(save:StorySave){
    this.save=save;
    this.kind=scenes[save.chapter as keyof typeof scenes];
  }
  get answering(){
    return this.kind==='home'||this.kind==='pipes' ? reply(this.elapsed) : 0;
  }
  tick(game:Game,p:Point,dt:number,intro:number|null,play:(sound:Sound,strength:number)=>void,say:(cue:Reaction)=>void){
    const kind=this.kind;
    if(!kind || !dt || this.elapsed>=4 || game.dead)return;
    const morning=kind==='morning';
    if(morning && intro===null){this.elapsed=4;return;}
    if(this.elapsed<0){
      if(!ready(kind,game,p))return;
      // Continue reloads the level layout. Restore persistent clues only once
      // their key or chart has been recovered again.
      if(this.save.familySeen){this.elapsed=4;return;}
      this.origin=p.x;
      this.elapsed=0;
      if(!morning)this.save.familySeen=true;
    }
    const before=this.elapsed;
    const t=this.elapsed=morning ? intro! : Math.min(4,before+dt);
    const crossed=(time:number)=>before<time && t>=time;
    if(morning || kind==='home' || kind==='pipes' || kind==='beacon'){
      for(const tap of taps)if(crossed(tap))play(kind==='beacon'?'hookPlink':'familyKnock',tap===taps[2] ? .95 : .75);
    }
    for(const [at,sound] of sounds[kind]??[])if(crossed(at))play(sound,.53);
    if((kind==='jar'||kind==='chart') && crossed(.75))say(kind);
    if((kind==='pipes'||kind==='beacon') && crossed(1.95))say(kind);
  }
}
