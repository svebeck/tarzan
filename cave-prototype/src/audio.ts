import {vaultBeats} from './heartbeat.ts';
import { effectSounds, type ActiveEffect, type EffectSound } from './effect-sounds.ts';
import {Soundtrack} from './music.ts';
import {EnemyAmbience,type EnemyCue} from './enemy-ambience.ts';
import {enemySample,enemySampleRate,type EnemySample} from './enemy-sounds.ts';
import type {Game} from './game.ts';
import {battleMusic,type Theme} from './score.ts';
import {caveAccent} from './foley.ts';
import {BackgroundMix,DemolitionMix,peakCurve} from './audio-mix.ts';

const sounds={
  ...effectSounds,
  sandstorm:{url:new URL('./assets/audio/sandstorm.wav',import.meta.url),gain:.24},
  rain:{url:new URL('./assets/audio/rain.wav',import.meta.url),gain:.20},
  woodland:{url:new URL('./assets/audio/woodland.mp3',import.meta.url),gain:2.6},
  woodlandBirds:{url:new URL('./assets/audio/woodland-birds.mp3',import.meta.url),gain:.15},
  cave:{url:new URL('./assets/audio/cave.mp3',import.meta.url),gain:.22},
  raid:{url:new URL('./assets/audio/raid.mp3',import.meta.url),gain:.24},
  help:{url:new URL('./assets/audio/help.mp3',import.meta.url),gain:.46},
  dad:{url:new URL('./assets/audio/dad.mp3',import.meta.url),gain:.42},
  mum:{url:new URL('./assets/audio/mum.mp3',import.meta.url),gain:.81},
};
type SceneSound='rain'|'woodland'|'cave'|'raid';
type RaidVoice='trolls'|'help'|'dad'|'mum'|'wizard';
type Sound=keyof typeof sounds;
type PlayingSound={source:AudioScheduledSourceNode;gain:GainNode};
type Loop=ActiveEffect|'woodlandBirds';
type ActiveSound={strength:number;submerged:boolean;rate:number;playing?:PlayingSound};
type Playback={rate?:number;delay?:number;pan?:number;ambient?:boolean;fadeAfter?:number};
const varied=new Set<Sound>([
  'shovelDirt','shovelHard','pickaxeDirt','pickaxeHard','shovelSwing','pickaxeSwing','landSoft','landHard',
  'woodThud','rockKnock','oreHit','gemTap','hammer','iceSplit','snowStep','grit','wetStep','scuff','lockSnap','chain'
]);
type EffectsBus={filter:BiquadFilterNode;level:GainNode};
const UNDERWATER_CUTOFF=1100;
const UNDERWATER_GAIN=.72;
const CAVE_ECHO_GAIN=.10;
const CAVE_ECHO_EFFECTS=new Set<Sound>([
  'pickaxeHard','shovelHard','rockKnock','gemTap','oreHit','hammer','iceSplit','chain','lockSnap','woodThud',
  'hookFire','hookHit','hookPlink','familyKnock','plateClick','drillOverheat','spinJump','landHard','idleWhistle',
  'steamHiss','spiderHiss','portalWarp','portalBlink','wizardTap','wizardLaugh','caveDripPool','caveDripStone',
]);

export class GameAudio {
  private context?:AudioContext;
  private master?:GainNode;
  private background?:BackgroundMix;
  private musicBus?:GainNode;
  private music?:Soundtrack;
  private musicEnabled=true;
  private theme?:Theme;
  private candidate?:Theme;
  private changedAt=0;
  private caveMusic?:PlayingSound;
  private effectsBus?:EffectsBus;
  private submergedBus?:EffectsBus;
  private caveEcho?:{input:BiquadFilterNode;level:GainNode};
  private nextDrip=0;
  private nextAccent=0;
  private nextMineral=0;
  private underwater=false;
  private buffers=new Map<Sound,Promise<AudioBuffer|undefined>>();
  private scene?:SceneSound;
  private sceneVersion=0;
  private playing=new Set<PlayingSound>();
  private effectsVersion=0;
  private effects=new Set<PlayingSound>();
  private ambience=new EnemyAmbience();
  private enemySounds=new Map<EnemySample,AudioBuffer>();
  private activeEffects=new Map<Loop,ActiveSound>();
  // Menu controls stay audible while the gameplay audio context is suspended.
  private readonly menuSounds={
    select:new Audio(new URL('./assets/audio/effects/menu-select.mp3',import.meta.url).href),
    confirm:new Audio(new URL('./assets/audio/effects/menu-confirm.mp3',import.meta.url).href),
  };
  private lastMenuSound?:HTMLAudioElement;
  private paused?:boolean;
  private muted=false;

  unlock() {
    if(this.context || typeof AudioContext==='undefined') return;
    try {
      this.context=new AudioContext();
      this.master=this.context.createGain();
      this.master.gain.value=this.muted ? 0 : .8;
      const peaks=this.context.createWaveShaper();
      peaks.curve=peakCurve();
      this.master.connect(peaks).connect(this.context.destination);
      this.effectsBus=this.createEffectsBus(this.underwater);
      this.submergedBus=this.createEffectsBus(true);
      this.background=new BackgroundMix(this.context,this.master,this.effectsBus.filter,this.submergedBus.filter);
      this.musicBus=this.context.createGain();
      this.musicBus.gain.value=this.musicEnabled ? 1 : 0;
      this.musicBus.connect(this.background.music);
      this.music=new Soundtrack(this.context,this.musicBus);
      this.caveEcho=this.createCaveEcho();
    } catch { /* Audio availability should never block starting the game. */ }
  }

  private createEffectsBus(underwater:boolean) {
    const context=this.context!;
    const filter=context.createBiquadFilter(),level=context.createGain();
    filter.type='lowpass';
    filter.Q.value=0;
    filter.frequency.value=underwater ? UNDERWATER_CUTOFF : context.sampleRate*.46;
    level.gain.value=underwater ? UNDERWATER_GAIN : 1;
    filter.connect(level).connect(this.master!);
    return {filter,level};
  }

  private createCaveEcho() {
    const context=this.context!;
    const input=context.createBiquadFilter(),damping=context.createBiquadFilter();
    input.type='highpass';
    input.frequency.value=680;
    damping.type='lowpass';
    damping.frequency.value=3400;
    const delay=context.createDelay(.18),level=context.createGain();
    delay.delayTime.value=.105;
    level.gain.value=0;
    input.connect(damping).connect(delay).connect(level).connect(this.effectsBus!.filter);
    return {input,level};
  }

  setUnderwater(underwater:boolean) {
    if(this.underwater===underwater) return;
    this.underwater=underwater;
    const context=this.context,bus=this.effectsBus;
    if(!context || !bus) return;
    const now=context.currentTime;
    bus.filter.frequency.setTargetAtTime(underwater ? UNDERWATER_CUTOFF : context.sampleRate*.46,now,.055);
    bus.level.gain.setTargetAtTime(underwater ? UNDERWATER_GAIN : 1,now,.055);
  }

  private effectDestination(submerged:boolean,background=false) {
    if(background && this.background)return submerged ? this.background.submerged : this.background.ambient;
    return (submerged ? this.submergedBus : this.effectsBus)?.filter ?? this.master!;
  }

  setPaused(paused:boolean) {
    if(document.hidden) this.lastMenuSound?.pause();
    if(!this.context || paused===this.paused) return;
    this.paused=paused;
    const state=paused ? this.context.suspend() : this.context.resume();
    void state.catch(()=>{ /* The browser may require another player gesture. */ });
  }

  setMuted(muted:boolean) {
    this.muted=muted;
    if(muted) this.lastMenuSound?.pause();
    if(this.context && this.master) {
      const now=this.context.currentTime;
      this.master.gain.setTargetAtTime(muted ? 0 : .8,now,.025);
    }
  }

  setMusicEnabled(enabled:boolean){
    this.musicEnabled=enabled;
    if(this.musicBus)this.musicBus.gain.setTargetAtTime(enabled ? 1 : 0,this.musicBus.context.currentTime,.05);
  }

  updateMusic(environment:Theme){
    const ctx=this.context;
    if(!ctx || this.paused)return;
    // Let cinematic music take over. Require a short stay across a boundary
    // so jumps at a cave mouth don't keep restarting both arrangements.
    const next=this.scene==='raid' ? undefined : environment;
    if(next!==this.candidate){
      this.candidate=next;
      this.changedAt=ctx.currentTime;
    }
    if(next!==this.theme && (!next || !this.theme || battleMusic(next) || battleMusic(this.theme) || ctx.currentTime-this.changedAt>=.85)){
      this.theme=next;
      if(this.caveMusic)this.fadeOut(this.caveMusic,.32);
      this.caveMusic=undefined;
      if(next==='cave')void this.load('cave',ctx).then(buffer=>{
        if(buffer && this.theme==='cave' && !this.caveMusic)
          this.caveMusic=this.startSound('cave',buffer,0,true,.55,undefined,1,this.musicBus);
      });
    }
    this.music?.play(this.theme==='cave' ? undefined : this.theme);
  }

  playMenu(cue:'select'|'confirm') {
    if(this.muted || document.hidden) return;
    this.lastMenuSound?.pause();
    const sound=this.menuSounds[cue];
    this.lastMenuSound=sound;
    sound.currentTime=0;
    sound.volume=.34;
    void sound.play().catch(()=>{ /* The browser may block playback before a gesture. */ });
  }

  setScene(scene:SceneSound) {
    if(!this.context || scene===this.scene) return;
    this.scene=scene;
    this.nextDrip=1.8+Math.random()*1.3;
    this.nextAccent=4+Math.random()*5;
    this.caveEcho?.level.gain.setTargetAtTime(scene==='cave' ? CAVE_ECHO_GAIN : 0,this.context.currentTime,.025);
    this.sceneVersion++;
    for(const playing of this.playing) this.fadeOut(playing,.06);
    this.playing.clear();
    if(scene==='woodland') {
      this.play('woodlandBirds',true);
      this.play('woodland',true);
    } else if(scene!=='cave')this.play(scene,scene==='rain');
  }

  updateCaveAmbience(dt:number,game:Game) {
    if(dt<=0 || this.scene!=='cave' || this.paused) return;
    const mine=game.goldshaft;
    if(mine){
      const depth=mine.surface+.8-game.player.translation().y;
      const birds=Math.min(1,Math.max(0,1-depth/12));
      this.setEffectActive('woodlandBirds',birds>0,birds*.85);
      if(depth<6 || mine.tremors.rift)return;
    }
    if(this.muted || game.dead || game.bossEnding || battleMusic(this.theme) || game.activeBoss)return;
    this.nextAccent-=dt;
    if(this.nextAccent<=0){
      this.nextAccent=10+Math.random()*12;
      const sound=caveAccent(game,Math.random());
      if(sound){
        const gain=sound==='gateCreak' || sound==='steamHiss' || sound==='hammer' ? .16 :
          sound==='chain' ? .34 : .78;
        this.playEffect(sound,gain,false,{ambient:true,rate:.63+Math.random()*.24,pan:Math.random()*1.3-.65});
        this.nextDrip=Math.max(3,this.nextDrip);
      }
    }
    this.nextDrip-=dt;
    if(this.nextDrip>0) return;
    this.nextDrip=4+Math.random()*4.5;
    this.playEffect(Math.random()<.55 ? 'caveDripPool' : 'caveDripStone',.70+Math.random()*.30,false,{ambient:true});
  }

  preloadMorning(){
    if(!this.context)return;
    for(const cue of ['dad','fallingRocks'] as const)void this.load(cue,this.context);
  }

  childCry(age:number){
    if(this.paused || this.muted)return;
    this.play('dad',false,age);
  }

  preloadRaid() {
    if(!this.context) return;
    for(const cue of ['raid','trollGrunt','help','dad','mum','wizardLaugh'] as const) void this.load(cue,this.context);
  }

  preloadEffects() {
    if(!this.context) return;
    for(const effect of Object.keys(effectSounds) as EffectSound[]){
      // Long, rare background accents can load on demand.
      if(effect==='deepBreath' || effect==='poolBubbles' || effect==='sporePops' || effect==='fallingRocks')continue;
      void this.load(effect,this.context);
    }
  }

  playVoice(voice:RaidVoice,age:number) {
    if(this.scene==='raid') this.play(voice==='wizard' ? 'wizardLaugh' : voice==='trolls' ? 'trollGrunt' : voice,false,age);
  }

  // The player swings on every stroke. Keep the same samples at full level
  // when an enemy uses one to signal an incoming attack.
  swing(sound:'pickaxeSwing'|'shovelSwing',submerged:boolean){
    this.playEffect(sound,sound==='pickaxeSwing' ? .38 : .55,submerged);
  }

  playEffect(sound:Exclude<EffectSound,ActiveEffect>,strength=1,submerged=false,options:Playback={}) {
    const context=this.context;
    if(!context || this.paused || this.muted) return;
    const version=this.effectsVersion,requested=context.currentTime+(options.delay ?? 0);
    void this.load(sound,context).then(buffer=>{
      if(!buffer || this.paused || this.muted || version!==this.effectsVersion) return;
      if(options.ambient && (this.scene!=='cave' || battleMusic(this.theme)))return;
      const age=context.currentTime-requested;
      const vary=varied.has(sound);
      const rate=(options.rate ?? 1)*(vary ? .94+Math.random()*.12 : 1);
      if(age>.17 || age*rate>=buffer.duration) return;
      if(sound==='drillOverheat' || sound==='hurt' || sound==='drown' || sound==='eelShock')
        this.background?.duck(.36);
      const playing=this.startSound(sound,buffer,Math.max(0,age*rate),false,.004,this.effects,
        strength*(vary ? .92+Math.random()*.16 : 1),this.effectDestination(submerged,options.ambient),rate,Math.max(0,-age),options.pan);
      if(options.fadeAfter!==undefined){
        const fadeAt=requested+options.fadeAfter;
        playing.gain.gain.setTargetAtTime(0,fadeAt,.06);
        playing.source.stop(fadeAt+.32);
      }
    });
  }

  heal(submerged:boolean){
    this.chime([[0,660],[.072,990]],submerged);
  }

  private nextClick=0;
  geiger(signal:number){
    const ctx=this.context;
    if(!ctx || !signal || this.paused || this.muted || ctx.currentTime<this.nextClick)return;
    const now=ctx.currentTime;
    this.nextClick=now+(.72+Math.random()*.56)/(1+11*signal*signal);
    // A very short damped electrical tick on the effects bus.
    const pulse=ctx.createOscillator(),gain=ctx.createGain();
    pulse.type='triangle';
    pulse.frequency.setValueAtTime(3400+Math.random()*800,now);
    pulse.frequency.exponentialRampToValueAtTime(520,now+.009);
    gain.gain.setValueAtTime(.055+.055*signal,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.016);
    pulse.connect(gain).connect(this.effectDestination(false));
    pulse.onended=()=>{pulse.disconnect();gain.disconnect();};
    pulse.start(now);pulse.stop(now+.018);
  }

  mineCue(cue:'heart'|'critical'|'fuel'|'empty'|'air'|'armour'|'wear'|'break'|'record'|'milestone'){
    if(cue==='air' || cue==='empty' || cue==='break')this.background?.duck(.44);
    // Short, non-looping effects follow the same pause, volume and mute rules
    // as the pickup chimes. Layer an audible overtone for small phone speakers.
    switch(cue){
      case 'heart':
      case 'critical':{
        const second=cue==='critical' ? .14 : .21;
        return this.chime([[0,86,.19,.15],[0,172,.09,.052],[second,70,.23,.13],[second,140,.13,.045]],false);
      }
      case 'fuel':return this.chime([[0,132,.09,.07],[.1,103,.13,.08]],false);
      case 'empty':return this.chime([[0,320,.1,.07],[.1,166,.18,.065],[.2,88,.25,.07]],false);
      case 'air':return this.chime([[0,460,.19,.11],[.21,370,.26,.12]],true);
      case 'wear':return this.chime([[0,1330,.18,.05],[0,2090,.09,.035]],false);
      case 'break':
      case 'armour':
        if(cue==='break')this.playEffect('lockSnap',.9);
        return this.chime([[0,854,.22,.07],[.04,1227,.13,.055],[.09,512,.26,.07],[.15,311,.22,.045]],false);
      case 'record':return this.pickup(false);
      case 'milestone':return this.pickup(true);
    }
  }

  mineral(crystal:boolean,submerged:boolean){
    const ctx=this.context;
    if(!ctx || this.paused || this.muted || ctx.currentTime<this.nextMineral)return;
    // A drill can release several drops together. Give the cluster one clear clink.
    this.nextMineral=ctx.currentTime+.135;
    this.playEffect(crystal ? 'crystalPickup' : 'goldPickup',1,submerged);
  }

  // A soft glass tap for an intermediate step, a brighter resolving pair
  // when the mechanism seats. Leave the leading transient to the foley.
  private lastPuzzle=-Infinity;
  private lastSolve=-Infinity;
  puzzle(cue:'progress'|'solved',submerged=false){
    const ctx=this.context;
    if(!ctx || this.paused || this.muted)return;
    const now=ctx.currentTime;
    if(now-this.lastSolve<.48 || (cue==='progress' && now-this.lastPuzzle<.22))return;
    this.lastPuzzle=now;
    if(cue==='progress'){
      this.chime([[.045,622,.24,.065],[.05,1868,.12,.021]],submerged);
      return;
    }
    this.lastSolve=now;
    this.background?.duck(.32);
    this.chime([[.08,622,.24,.077],[.085,1868,.13,.024],
      [.205,932,.5,.082],[.21,466,.53,.053],[.22,2332,.2,.018]],submerged);
  }

  pickup(major:boolean){
    if(major)this.background?.duck(.56);
    // Use the audio clock while the world is frozen. The high note lands
    // as the wrist straightens, then a soft fifth rings out under the sparkle.
    this.chime(major ? [
      [0,392,.23,.13],[.066,494,.26,.12],[.137,659,.28,.12],
      [.216,988,.57,.14],[.216,494,.46,.065],[.35,1480,.46,.045]
    ] : [[0,880,.16,.09],[.064,1319,.24,.085]],false);
  }

  stomp(index:number){
    // Use the quake's first impact, fading out before the loose rocks
    // clatter. Leave a gap for the next footfall and the child's cry.
    this.background?.duck(.48);
    this.rumble(.76+.08*index,.89+.18*index);
    this.playEffect('fallingRocks',.63+.14*index,false,{rate:.92-.06*index,fadeAfter:.32});
  }

  tremor(index:number,home=false){
    this.rumble(home ? .58 : 1.24+.38*index,(home ? .42 : .85)*(1+.4*index));
    if(!home){
      this.background?.duck(.65);
      this.playEffect('fallingRocks',.55+.33*index,false,{rate:.76+.08*index,delay:.1});
    }
  }

  demolition=new DemolitionMix();
  flushDemolition(){
    const cue=this.demolition.flush(this.context?.currentTime ?? 0);
    if(!cue || !this.context || this.paused || this.muted)return;
    if(cue.kind==='fuse')return this.playEffect('steamHiss',cue.gain,cue.submerged);
    const {radius,gain,secondary}=cue;
    const force=Math.min(1,radius/5);
    // Let the first rumble carry the chain. Later bursts add a short crack.
    this.playEffect('grenade',gain,false,secondary ? {rate:1.12,fadeAfter:.12} : {rate:1.16-.37*force});
    if(!secondary && radius>=3 && gain>.1){
      this.rumble(.45+.45*force,gain*.78*force);
      this.playEffect('landHard',gain*.56,false,{delay:.16,rate:.76});
    }
  }

  private rumble(duration:number,volume:number){
    const ctx=this.context;
    if(!ctx || this.paused || this.muted)return;
    const buffer=ctx.createBuffer(1,Math.ceil(duration*ctx.sampleRate),ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    const filter=(hz:number)=>1-Math.exp(-2*Math.PI*hz/ctx.sampleRate);
    const bass=filter(85),body=filter(230),sub=filter(29);
    let low=0,roll=0,mid=0,grit=0,dc=0;
    for(let i=0;i<samples.length;i++){
      const t=i/ctx.sampleRate,n=Math.random()*2-1;
      low+=bass*(n-low);
      roll+=bass*(low-roll);
      dc+=sub*(roll-dc);
      mid+=body*(n-mid);
      grit+=body*(mid-grit);
      const envelope=Math.min(1,t/.038)*(1-t/duration)**1.35;
      const surge=1+.22*Math.sin(16*t)+.18*Math.sin(29*t+duration);
      samples[i]=envelope*surge*(3.7*(roll-dc)+1.2*(grit-roll));
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;
    gain.gain.value=volume;
    source.connect(gain).connect(this.effectDestination(false));
    const playing={source,gain};
    this.effects.add(playing);
    source.onended=()=>{this.effects.delete(playing);source.disconnect();gain.disconnect();};
    source.start();
  }

  shellKnock(pan=0){
    if(this.paused || this.muted)return;
    this.background?.duck(.36);
    this.playEffect('familyKnock',.85,false,{rate:.76,pan});
    this.vaultKnock();
  }

  vaultKnock(delay=0){
    this.chime([[delay,96,.24,.14],[delay,191,.15,.066],[delay,648,.05,.034]],false);
  }
  vaultKnocks(){
    for(const delay of vaultBeats)this.vaultKnock(delay);
  }
  choirPipe(distance:number){
    // A short, hollow breath on the downbeat of each passing blade.
    const gain=.046*Math.max(0,1-distance/6);
    if(gain>.004)this.chime([[0,117,.29,gain],[0,235,.16,gain*.54],[.008,467,.09,gain*.23]],false);
  }
  shipBell(){
    this.chime([[0,316,.95,.12],[0,637,.63,.064],[0,851,.43,.042],[.012,1570,.21,.023]],false);
  }
  private chime(notes:[number,number,number?,number?][],submerged:boolean){
    const ctx=this.context;
    if(!ctx || this.paused || this.muted)return;
    const now=ctx.currentTime;
    for(const [delay,hz,duration=.24,volume=.085] of notes){
      const note=ctx.createOscillator(),gain=ctx.createGain(),start=now+delay;
      note.frequency.value=hz;
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(volume,start+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
      note.connect(gain).connect(this.effectDestination(submerged));
      const playing={source:note,gain};
      this.effects.add(playing);
      note.onended=()=>{this.effects.delete(playing);note.disconnect();gain.disconnect();};
      note.start(start);
      note.stop(start+duration+.01);
    }
  }

  updateEnemies(game:Game,player:{x:number;y:number}){
    const ctx=this.context;
    if(!ctx || this.paused || this.muted || game.dead || this.scene==='raid')return;
    const cue=this.ambience.update(game.simulationTime,player,game.monsters,game.cave,game.activeBoss);
    if(cue)this.playEnemy(cue);
  }

  // Attack warnings bypass the quiet interval between ambient calls.
  playEnemy(cue:Omit<EnemyCue,'sound'> & {sound:EnemySample}){
    const ctx=this.context;
    if(!ctx || this.paused || this.muted)return;
    if(cue.strength>=1.7)this.background?.duck(.48);
    let buffer=this.enemySounds.get(cue.sound);
    if(!buffer){
      const sample=enemySample(cue.sound);
      buffer=ctx.createBuffer(1,sample.length,enemySampleRate);
      buffer.getChannelData(0).set(sample);
      this.enemySounds.set(cue.sound,buffer);
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    source.buffer=buffer;
    source.playbackRate.value=cue.rate;
    pan.pan.value=cue.pan;
    gain.gain.value=.16*cue.strength;
    source.connect(gain).connect(pan).connect(this.effectDestination(cue.submerged));
    const playing={source,gain};
    this.effects.add(playing);
    source.onended=()=>{
      this.effects.delete(playing);
      source.disconnect();gain.disconnect();pan.disconnect();
    };
    source.start();
  }

  setEffectActive(sound:Loop,active:boolean,strength=1,submerged=false,rate=1) {
    const context=this.context;
    if(!context) return;
    const current=this.activeEffects.get(sound);
    if(!active) {
      if(current?.playing) this.fadeOut(current.playing,sound==='woodlandBirds' ? .28 : .025);
      this.activeEffects.delete(sound);
      return;
    }
    if(current) {
      if(Math.abs(rate-current.rate)>.02){
        current.rate=rate;
        const source=current.playing?.source;
        if(source && 'playbackRate' in source)
          (source as AudioBufferSourceNode).playbackRate.setTargetAtTime(rate,context.currentTime,.065);
      }
      if(submerged!==current.submerged) {
        current.submerged=submerged;
        if(current.playing) {
          current.playing.gain.disconnect();
          current.playing.gain.connect(this.effectDestination(submerged,true));
        }
      }
      if(Math.abs(strength-current.strength)>=.025) {
        current.strength=strength;
        const gain=current.playing?.gain.gain;
        if(gain) {
          const now=context.currentTime;
          gain.cancelScheduledValues(now);
          gain.setTargetAtTime(sounds[sound].gain*strength,now,.08);
        }
      }
      return;
    }
    if(this.paused) return;
    const pending:ActiveSound={strength,submerged,rate};
    this.activeEffects.set(sound,pending);
    void this.load(sound,context).then(buffer=>{
      if(this.activeEffects.get(sound)!==pending)return;
      if(!buffer || this.paused){this.activeEffects.delete(sound);return;}
      const loop=sound!=='idleWhistle';
      pending.playing=this.startSound(sound,buffer,0,loop,sound==='woodlandBirds' ? .85 : loop ? .08 : .015,
        undefined,pending.strength,this.effectDestination(pending.submerged,true),pending.rate);
      pending.playing.source.addEventListener('ended',()=>{ pending.playing=undefined; },{once:true});
    });
  }

  clearEffects() {
    this.lastPuzzle=this.lastSolve=-Infinity;
    this.demolition=new DemolitionMix();
    this.nextMineral=0;
    this.background?.reset();
    this.nextAccent=4+Math.random()*5;
    this.ambience=new EnemyAmbience();
    this.effectsVersion++;
    for(const playing of this.effects) this.fadeOut(playing,.018);
    this.effects.clear();
    for(const sound of this.activeEffects.keys()) this.setEffectActive(sound,false);
  }

  private fadeOut({source,gain}:PlayingSound,seconds:number) {
    const now=source.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,seconds);
    source.stop(now+seconds*4);
  }

  private load(sound:Sound,context:AudioContext) {
    let pending=this.buffers.get(sound);
    if(!pending) {
      pending=fetch(sounds[sound].url)
        .then(response=>{
          if(!response.ok) throw new Error('Audio unavailable');
          return response.arrayBuffer();
        })
        .then(bytes=>context.decodeAudioData(bytes))
        .catch(()=>{
          this.buffers.delete(sound);
          return undefined;
        });
      this.buffers.set(sound,pending);
    }
    return pending;
  }

  private play(sound:Sound,loop:boolean,age=0) {
    const context=this.context;
    if(!context) return;
    const version=this.sceneVersion;
    const requested=context.currentTime-age;
    void this.load(sound,context).then(buffer=>{
      if(!buffer || this.sceneVersion!==version) return;
      const now=context.currentTime;
      const offset=loop ? 0 : now-requested;
      if(offset>=buffer.duration) return;
      const fade=sound==='woodland' || sound==='woodlandBirds' ? .14 : loop ? .42 : .025;
      const voice=sound==='dad' || (this.scene==='raid' && sound!=='raid');
      if(voice)this.background?.duck(buffer.duration-offset);
      this.startSound(sound,buffer,offset,loop,fade,this.playing,1,
        sound==='raid' ? this.musicBus : voice ? this.master : this.background?.ambient);
    });
  }

  private startSound(sound:Sound,buffer:AudioBuffer,offset:number,loop:boolean,fade:number,group?:Set<PlayingSound>,
    strength=1,destination:AudioNode=this.master!,rate=1,delay=0,pan?:number) {
    const context=this.context!;
    const now=context.currentTime+delay;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;
    source.loop=loop;
    source.playbackRate.value=rate;
    if(sound==='thunder') source.playbackRate.value=.91+.18*Math.random();
    if(sound==='goldPickup' || sound==='crystalPickup') source.playbackRate.value=.95+.10*Math.random();
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(sounds[sound].gain*strength,now+fade);
    const panner=pan===undefined ? undefined : context.createStereoPanner();
    if(panner){panner.pan.value=pan ?? 0;panner.connect(destination);}
    source.connect(gain).connect(panner ?? destination);
    const dry=destination===this.effectsBus?.filter || destination===this.background?.ambient;
    if(this.scene==='cave' && this.caveEcho && dry && CAVE_ECHO_EFFECTS.has(sound))
      gain.connect(this.caveEcho.input);
    const playing={source,gain};
    group?.add(playing);
    source.onended=()=>{
      panner?.disconnect();
      source.disconnect();
      gain.disconnect();
      group?.delete(playing);
    };
    source.start(now,offset);
    return playing;
  }
}
