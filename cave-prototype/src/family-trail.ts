import type {Game} from './game.ts';
import {ferryDock,ferryWidth,ferryStart} from './river-trial.ts';
import type {ActiveEffect,EffectSound} from './effect-sounds.ts';
import type {StorySave} from './story.ts';
import {boatPosition,bridgePosition,escapeInView,escapeKinds,sphinxScene,terrainEscape,type EscapeActor,type EscapeKind,type EscapeView} from './family-escape.ts';
import {sledLaunch,type StorySled} from './story-sled.ts';

// Stable save IDs. Each scene is incidental to the route and never holds the portal.
const scenes={
  0:'morning',21:'sled',142:'briars',151:'jar',40:'bridge',167:'puppet',
  185:'sneeze',244:'pool',202:'boat',215:'chart',231:'pipes',4:'home'
} as const;
export type Moment=typeof scenes[keyof typeof scenes];
export function isEscapeKind(kind:Moment):kind is EscapeKind {
  return (escapeKinds as readonly Moment[]).includes(kind);
}
export type Reaction='jar'|'chart'|'pipes';
type Sound=Exclude<EffectSound,ActiveEffect>|'childCry';
type Point={x:number;y:number};

export const taps=[.55,.91,1.66] as const;
export const ferryScene={call:.55,laugh:1.55,back:2.48,end:3.1};
const sounds:Partial<Record<Moment,[number,Sound][]>>={
  sled:[[sledLaunch,'shovelSwing'],[sledLaunch+.46,'trollGrunt']],
  briars:[[ferryScene.call,'childCry'],[ferryScene.laugh,'wizardLaugh']],
  sneeze:[[.15,'trollGrunt'],[.32,'steamHiss'],[.74,'portalWarp']],
  jar:[[.34,'hookPlink']],chart:[[.16,'handsLift']]
};

function ready(kind:Exclude<Moment,EscapeKind>,game:Game){
  switch(kind){
    case 'morning':case 'home':return true;
    case 'jar':return game.hasKey;
    case 'chart':return !!game.island?.open;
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
  escapeActors:EscapeActor[]=[];
  sled?:StorySled;
  private escapeDone=false;
  private ashore=0;
  private readonly dropped=new Map<number,{x:number;y:number;vy:number;end:number}>();
  private readonly save:StorySave;
  constructor(save:StorySave){
    this.save=save;
    this.kind=scenes[save.chapter as keyof typeof scenes];
  }
  get watchingRaft(){
    return this.kind==='briars' && this.elapsed>=0 && this.elapsed<ferryScene.end && !this.escapeDone;
  }
  get watchingSphinx(){
    return this.kind==='sneeze' && this.elapsed>=0 && !this.escapeDone;
  }
  get raftLine(){
    if(!this.watchingRaft)return;
    const t=this.elapsed;
    if(t>=ferryScene.call && t<ferryScene.laugh)return {actor:this.escapeActors[2],text:'Dad! Help!'};
    if(t>=ferryScene.laugh && t<ferryScene.back)return {actor:this.escapeActors[0],text:'Ha ha ha!'};
  }
  get answering(){
    return this.kind==='home'||this.kind==='pipes' ? reply(this.elapsed) : 0;
  }
  tick(game:Game,p:Point,dt:number,intro:number|null,play:(sound:Sound,strength:number)=>void,say:(cue:Reaction)=>void,
    view?:EscapeView){
    const kind=this.kind;
    if(kind && isEscapeKind(kind)){
      if(dt && view && !game.dead)this.escape(game,kind,p,dt,intro,view,play,say);
      return;
    }
    if(!kind || kind==='puppet' || !dt || this.elapsed>=4 || game.dead)return;
    const morning=kind==='morning';
    if(morning && intro===null){this.elapsed=4;return;}
    if(this.elapsed<0){
      if(!ready(kind,game))return;
      // Continue reloads the level layout. Restore persistent clues only once
      // their key or chart has been recovered again.
      if(this.save.familySeen){this.elapsed=4;return;}
      this.elapsed=0;
      if(!morning)this.save.familySeen=true;
    }
    const before=this.elapsed;
    const t=this.elapsed=morning ? intro! : Math.min(4,before+dt);
    this.effects(kind,before,t,play,say);
  }

  private effects(kind:Moment,before:number,t:number,play:(sound:Sound,strength:number)=>void,say:(cue:Reaction)=>void) {
    const crossed=(time:number)=>before<time && t>=time;
    if(kind==='morning' || kind==='home' || kind==='pipes'){
      for(const tap of taps)if(crossed(tap))play('familyKnock',tap===taps[2] ? .95 : .75);
    }
    for(const [at,sound] of sounds[kind]??[])if(crossed(at))play(sound,.53);
    if(kind==='jar' && crossed(1.2))say(kind);
    if(kind==='chart' && crossed(.75))say(kind);
    if(kind==='pipes' && crossed(1.95))say(kind);
  }

  private escape(game:Game,kind:EscapeKind,p:Point,dt:number,intro:number|null,view:EscapeView,play:(sound:Sound,strength:number)=>void,say:(cue:Reaction)=>void) {
    this.sled=game.storySled;
    if(this.escapeDone)return;
    if(this.save.familySeen || kind==='sled' && intro===null && this.elapsed<0) {
      if(kind==='boat')game.island?.moorEscapeRaft();
      if(kind==='sled') {
        if(!this.sled?.parked)this.sled?.park();
        this.escapeActors=[];
      }
      this.escapeDone=true;
      this.elapsed=4;
      return;
    }
    if(kind==='sled' && intro!==null && this.elapsed<0)this.elapsed=0;
    if(kind==='sneeze'){
      // Cue on the first glimpse from the exit tunnel. On narrow screens
      // start the cutaway at the lip even if the camera trails a fast flyer.
      if(this.elapsed<0){
        const rear=terrainEscape(kind,game,0,0,5);
        const atLip=p.x>=78 && Math.abs(view.x-p.x)<=view.halfWidth+2;
        if(p.x<74 || p.y<29 || (!escapeInView(rear,view) && !atLip))return;
        this.elapsed=0;
      }
      const before=this.elapsed;
      this.elapsed+=dt;
      this.effects(kind,before,this.elapsed,play,say);
      if(this.elapsed>=sphinxScene.end){
        this.save.familySeen=this.escapeDone=true;
        this.escapeActors=[];
      }else if(this.elapsed>=sphinxScene.back)this.escapeActors=[];
      else this.escapeActors=Array.from({length:6},(_,i)=>terrainEscape(kind,game,this.elapsed,0,i));
      return;
    }
    if(kind==='briars'){
      const raft=game.river!.escapeRaft!;
      // Push off slowly during the exchange, then take full strokes downriver.
      const t=Math.max(0,this.elapsed),run=Math.max(0,t-ferryScene.back);
      const start=ferryStart+ferryWidth+.5;
      const push=run<.8 ? run*run/1.6 : run-.4;
      raft.x=Math.min(ferryDock,start+.92*t+8.8*push);
      // Wait for the camera to return and the stern to clear the right edge.
      if(t>=ferryScene.end && raft.x-raft.width/2>view.x+view.halfWidth+1){
        raft.hearts=0;
        this.escapeActors=[];
        this.save.familySeen=this.escapeDone=true;
        return;
      }
      raft.hearts=1;
    }
    if(this.elapsed>=0 && (kind==='boat' && game.island?.escapeMoored ||
      kind==='sled' && this.sled?.parked ||
      kind==='briars' && game.river!.escapeRaft!.x===ferryDock))this.ashore+=dt;
    const t=this.elapsed;
    this.escapeActors=Array.from({length:6},(_,i)=>{
      if(kind==='boat')return boatPosition(game,this.ashore,i);
      const actor=kind==='bridge' ? bridgePosition(game,Math.max(0,t),i) : terrainEscape(kind,game,t,this.ashore,i);
      if(t<0)return actor;
      let fall=this.dropped.get(i);
      if(!fall && actor.scale!==undefined && actor.scale<1)return actor;
      const onFoot=actor.motion==='walk'||actor.motion==='idle';
      const drySwim=actor.motion==='swim' && !game.cave.isWaterAt(actor.x,actor.y-.45);
      if(!fall && (onFoot||drySwim) && !game.footGround(actor.x,actor.y)) {
        fall={x:actor.x,y:actor.y,vy:0,end:Math.min(96,actor.x+16)};
        this.dropped.set(i,fall);
      }
      if(!fall)return actor;
      if(fall.y< -4) return {x:fall.x,y:fall.y,motion:'jump',finished:true};
      const floor=game.footGround(fall.x,fall.y);
      if(floor && fall.vy<=0 && fall.y<=floor.y+.1) {
        fall.y=floor.y;fall.vy=0;
      } else {
        fall.vy-=24*dt;
        fall.y+=fall.vy*dt;
      }
      fall.x=Math.min(fall.end,fall.x+dt*4.6);
      return {x:fall.x,y:fall.y,motion:fall.vy<0?'jump':'walk',finished:fall.x>=fall.end && fall.vy===0};
    });
    const triggerView=kind==='pool' ? {...view,halfWidth:view.halfWidth-1.6} :
      kind==='briars' ? {...view,halfWidth:Math.max(4,view.halfWidth-1.3)} : view;
    const visible=this.escapeActors.some(actor=>escapeInView(actor,triggerView));
    const ready=kind==='briars' ? p.x>=16 : kind==='pipes' ? !!game.castle?.doors[0].taken :
      kind==='pool' ? p.x>=48 && p.y>19 : true;
    if(this.elapsed<0 && ready && (visible || kind==='briars' && game.river!.stage>0)) {
      this.elapsed=0;
      if(kind==='boat' && game.island)game.island.escapeSailing=true;
      if(kind==='bridge'||kind==='boat')play('trollGrunt',.53);
    }
    if(this.elapsed>=0) {
      this.elapsed=kind==='sled' && intro!==null ? intro : this.elapsed+dt;
      this.effects(kind,t,this.elapsed,play,say);
    }
    if(this.escapeActors.every(actor=>actor.finished && (!escapeInView(actor,view)||actor.scale===0))) {
      if(kind==='briars')game.river!.escapeRaft!.hearts=0;
      this.save.familySeen=true;
      this.escapeDone=true;
      this.escapeActors=[];
    }
  }
}
