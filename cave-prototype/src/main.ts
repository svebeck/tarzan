/// <reference types="vite/client" />
import {bonusById} from './bonus-levels.ts';
import {awards,levelBest,rateLevel,recordClear,type LevelRecord} from './story-rating.ts';
import {starStrip} from './star-art.ts';
import {cottageArt} from './cottage-art.ts';
import {collapseAt,titleAt,ease,floorY,shaftX,homeReply,homeBeats,mineReveal,morningCamera,morningEnd,morningShake,morningWalk,stomps,helpAt,tremors,shudder,walkAt} from './cottage.ts';
import {BossIntroductions,blackKnights,encounter} from './boss-intro.ts';
import { bossNames } from './enemy-catalog.ts';
import {moraUI} from './mora-ui.ts';
import {explorerMap} from './explorer-map.ts';
import {echoKing} from './echo-king-art.ts';
import {choirName,echoName} from './abyss.ts';
import {crownBeats,crownSeconds,knockBeats} from './heartbeat.ts';
import {abyssArt} from './abyss-art.ts';
import {deployedGlider,explorationArt,mapPixels,treasurePixels,usurper} from './exploration-art.ts';
import {gameHud,homePixels} from './game-hud.ts';
import {hudFeedbackUI} from './hud-feedback-ui.ts';
import {arenas} from './mine-arenas.ts';
import {Goldshaft,firstStop,type MiningTool} from './goldshaft.ts';
import {airborne as cartFlying,lip as railLip,railY,stoppedAtBreak} from './mine-carts.ts';
import {strikeSound,stepSound,wheelMix} from './foley.ts';
import {combatGain} from './audio-mix.ts';
import {mineLift} from './goldshaft-lift.ts';
import {traders} from './mine-trade.ts';
import {findIcon,findPixels,loadoutButton} from './mine-loadout-ui.ts';
import {GuardianReveal} from './guardian-reveal.ts';
import {mineStorage} from './goldshaft-save.ts';
import {goldshaftArt,marketSigns} from './goldshaft-art.ts';
import {mineBackdrop} from './emberdeep.ts';
import {resumeWorld,worldStorage,snapshot} from './open-world-save.ts';
import type {Passage} from './relic-portals.ts';
import {treasures,camps} from './exploration.ts';
import {drainArt} from './great-drain-art.ts';
import {atTomb} from './tomb.ts';
import {tombArt,plinth} from './tomb-art.ts';
import {openWorld,locationAt,alpineAt,keep} from './open-world.ts';
import {grips} from './high-pass.ts';
import {depth as worldDepth} from './world-depth.ts';
import * as T from 'three';
import { bindControlTips, pickupHint, renderHint, type HintInput } from './control-hints.ts';
import {scales} from './temple-scales.ts';
import {stoneEgg} from './river-art.ts';
import { debugMaps, debugStart, mapPicker } from './debug-maps.ts';
import { hangingDrift, meltBasin, meltGate } from './alpine-pass.ts';
import { GateFeedback,PuzzleReveal,type RevealKind } from './puzzle-reveal.ts';
import { chapterAction, hasZoneMap, worldTransition } from './atlas.ts';
import { worldMap } from './world-map.ts';
import RAPIER from '@dimforge/rapier2d-compat';
import { Game, DRILL_COOLDOWN_SECONDS, DEATH_TICKS, DEATH_FADE_TICKS, HURT_TICKS, MAX_HEARTS, MAX_SNOWBALLS, SNOWBALL_RADIUS, STEP } from './game.ts';
import { MAX_ROPE_BENDS } from './grapple.ts';
import { basinRig, lanternRig } from './cave-trials.ts';
import { Material, WIDTH, HEIGHT, SHELF, MATERIAL_HARDNESS, type DigTool } from './cave.ts';
import { CRATE_HALF, CRATE_LAVA_BURN_SECONDS, type Crate } from './crates.ts';
import { crateGeometry, facetMaterial, geology, glow, glowTexture, lavaAnimation, lavaGlow, LIQUID_FRONT, liquidGeometry, miner, noise, strata } from './art.ts';
import { fluidPatches, sluicePatches, waterCrossing, type FluidSurface, type FluidPatch, type Drop } from './fluid-surface.ts';
import { mangroveCell } from './river-trial.ts';
import { activeFalls, fallingStreams, landingLevel, rushLevel, streamContact } from './water-spray.ts';
import { WaterRipples } from './water-ripples.ts';
import { WaterBubbles } from './water-bubbles.ts';
import { Decorations } from './decorations.ts';
import {torchArt,torchIcon} from './torch-art.ts';
import {inTorchRange} from './wall-torches.ts';
import { caveLight } from './cave-light.ts';
import { ART_PIXELS, CAMERA_DISTANCE, CAMERA_LIFT, CameraPeek, resizePixelCamera, positionPixelCamera, poseCarry, snapActor, snapPixel } from './render-scale.ts';
import {watercourseHint} from './watercourses.ts';
import { Weather } from './weather.ts';
import { mountainWeather } from './mountain-weather.ts';
import { yetiArt } from './yeti-art.ts';
import { MOUNTAIN_GEAR_LOSS, MOUNTAIN_INTRO_SECONDS, MOUNTAIN_SLIP_START, mountainInteriorCeiling, mountainInteriorShade } from './mountain-levels.ts';
import {frostfangIntroSeconds,sledArrival,sledLaunch} from './story-sled.ts';
import { grappleModels, heatedDrillModel, pickupMarker, positionPickup, rollingMinerModel, shovelModel } from './gear-art.ts';
import { lifeDropArt } from './life-drop-art.ts';
import { PickupEffects } from './pickup-effects.ts';
import { bossEndingArt } from './boss-ending-art.ts';
import { burstAt,revealSeconds } from './boss-ending.ts';
import { pickupPose } from './pickup-pose.ts';
import { armourFor,baseArmour } from './hero-armour.ts';
import { lavaBurnEffect } from './lava-burn.ts';
import {powderView} from './powder-art.ts';
import {oilFireView,sarcophagusViews} from './desert-art.ts';
import { activeAim, aimPreference, pickaxeAim, toolAim, type AimMode, type AimPreference, type ToolAim } from './tool-aim.ts';
import {rangedArt} from './ranged-art.ts';
import {pickupPixels} from './pickup-pixels.ts';
import { adjacentTools, usesAmmo,isEquipment,isUpgrade, upgrades, type Equipment, type Tool, type Upgrade } from './upgrades.ts';
import { WalkCycle } from './walk-cycle.ts';
import { actionPose, airAction, pointingArm, tiltedAim, type Action } from './action-poses.ts';
import { STRIKE_TICK, SWING_TICKS, toolSwing } from './tool-swing.ts';
import { IdleAnimation } from './idle-animation.ts';
import {sphinxScene} from './family-escape.ts';
import {FamilyTrail,ferryScene} from './family-trail.ts';
import { HeroDialogue } from './hero-dialogue.ts';
import { DigHints, thoughts } from './dig-hints.ts';
import {RollHint} from './roll-hint.ts';
import { heroRoster } from './hero-roster.ts';
import {
  AMBUSH_CHAPTER, AMBUSH_LAUGH_SECONDS, AMBUSH_SECONDS, AMBUSH_SPELL_SECONDS, AMBUSH_WARP_START, COTTAGE_WARP_START, COTTAGE_X, FIRST_MOUNTAIN_CHAPTER, FROSTFANG_CHAPTER,
  INTRO_QUIET_SECONDS, INTRO_SECONDS, JUNGLE_CHAPTER, LAST_CHAPTER, MODE_STORAGE, PORTAL_GLIMPSE_SECONDS, PORTAL_GLIMPSE_WARP_FRACTION,
  PORTAL_PACK_SECONDS, PORTAL_PACK_WARP, portalPackInView, familyEscapeTime, TWIN_SLUICES_CHAPTER,
  STORY_ORDER, STORY_STORAGE, SURFACE_Y, storyIndex as chapterIndex, atSecretPortal, completeStoryMap, emberSceneFor, formatMapTime, hasStoryIntro, introLineAt, newStorySave, readStorySave,
  atStoryPortal, emberdeepLevel, emberdeepSave, storyChapter, storyChapterName, storyLevelNumber, storyPortalReady, storyResults, readGameMode, type GameMode, type IntroLine, type StoryChapter, type StorySave,
} from './story.ts';
import { storyArt } from './story-art.ts';
import { enemyViews, projectileArt, slamArt } from './enemy-art.ts';
import {shockArcs} from './eel-art.ts';
import { spiderWebArt } from './spider-art.ts';
import { brassKeyPixels, castleArt, keyDoorArt } from './castle-art.ts';
import { pixels } from './pixel-sheet.ts';
import { BEAR_ROAR_AT, TROLL_BASH_WINDUP, type PatrolMonster } from './patrol-monster.ts';
import { icicleArt } from './icicle-art.ts';
import { portalBlink, portalWarp } from './portal-effect.ts';
import { thunderDue, watchAxes, watchAngle } from './canopy.ts';
import { GameAudio } from './audio.ts';
import { gameplayTheme } from './score.ts';
import { loadEmberArt, emberdeepScenery, emberdeepRock, emberdeepMiner, characterPicker, mapHero, journalHero, pixelJetpack, type Character } from './emberdeep.ts';
import type { ActiveEffect, EffectSound } from './effect-sounds.ts';
import { environments } from './environments.ts';
import { cableY, woods, ziplineHang } from './woodlands.ts';
import { zipPulley } from './woodland-art.ts';
import { jungleArt } from './jungle-art.ts';
import { theft, theftScene } from './jungle-theft.ts';
import {setbacks} from './expedition.ts';
import {driftwoodArt} from './world-boss-art.ts';
import { falls } from './island-trial.ts';
import { deathFinish, fallPose, recoveryOpacity } from './death-art.ts';
import { MUZZLE_X, MUZZLE_Y } from './cannon.ts';
import { jungleLevels } from './jungle-levels.ts';
import {mechanismArt} from './mechanism-art.ts';
import { KEEP } from './wizard-duel.ts';
import { COURT_SECONDS, ENTRY, THRONE, castleLook, gateSeal, upperMaps } from './upper-castle.ts';
import { Controller, Pad, readControllers } from './controller.ts';
import { controllerMenu } from './controller-menu.ts';
import { graphicsSettings } from './graphics-settings.ts';
import { bindTouchControls } from './touch-controls.ts';
import {CottageChase,gustX,spellHit,wizardHover,wizardX} from './cottage-chase.ts';

const stage=document.querySelector<HTMLElement>('#stage')!;
const previewParams=new URLSearchParams(location.search);
const demo=previewParams.get('emberdeep');
// The original sample URLs are isolated puzzles. The normal game uses campaign saves.
const standalone=demo!==null;
const debug=import.meta.env.DEV && !standalone && previewParams.has('debug');
const tombPreview=import.meta.env.DEV && !debug && !standalone && previewParams.has('tomb-gate');
const ironPreview=import.meta.env.DEV && !debug && !standalone && !tombPreview && previewParams.has('centipede');
const shipPreview=import.meta.env.DEV && !debug && !standalone && !tombPreview && !ironPreview && previewParams.has('ghost-ship');
const guardianPreview=import.meta.env.DEV && !debug && !standalone && !tombPreview && !shipPreview && !ironPreview ?
  (previewParams.has('echo-king') ? 'echo-king' : previewParams.has('choir') ? 'choir' : previewParams.has('sentries') ? 'sentries' : previewParams.has('locksmith') ? 'locksmith' : previewParams.has('bellwing') ? 'bellwing' : previewParams.has('scarab') ? 'scarab' : previewParams.has('orchid') ? 'orchid' : null) : null;
const rehearsal=tombPreview || ironPreview || shipPreview || !!guardianPreview;
stage.toggleAttribute('data-debug',debug);
const debugLink=document.querySelector<HTMLAnchorElement>('#debug-link')!;
debugLink.hidden=!import.meta.env.DEV;
if(debug) {
  debugLink.href=location.pathname;
  debugLink.textContent='Back to main menu';
  document.querySelector('#menu-title')!.textContent='Debug maps';
}
const environment=environments.find(name=>name===demo);
const previewMaps=environment==='forest' ? [...woods,{id:160,slug:'birch'},{id:163,slug:'watch'},{id:164,slug:'lift'},{id:166,slug:'logs'},{id:167,slug:'night'},{id:169,slug:'rope'},{id:170,slug:'sentry'},{id:171,slug:'clearing'},{id:172,slug:'millrace'}] : environment==='swamp' ? jungleLevels : [];
const trailPreview=previewMaps.find(map=>previewParams.get('map')===map.slug);
const castlePreview=environment==='castle' && location.hash!=='#duel' && previewParams.get('map')!=='keep' ?
  upperMaps.find(map=>map.slug===previewParams.get('map')) ?? ENTRY : undefined;
const sceneName=environment ?? (demo==='start' || demo==='snow' ? demo : 'cave');
stage.toggleAttribute('data-demo',standalone);
if(standalone) {
  document.title='Emberdeep · Basalt Hollow';
  document.querySelector<HTMLElement>('#emberdeep-scenes')!.hidden=false;
  document.querySelector(`#emberdeep-scenes [data-scene="${sceneName}"]`)!.setAttribute('aria-current','page');
}
const loading=document.querySelector<HTMLElement>('#loading')!;
const canvas=document.querySelector<HTMLCanvasElement>('#cave')!;
const status=document.querySelector<HTMLElement>('#status')!;
const label=document.querySelector<HTMLElement>('#objective-label')!;
const objective=document.querySelector<HTMLElement>('#objective')!;
const bossCard=document.querySelector<HTMLElement>('#boss-intro')!;
const bossHealth=document.querySelector<HTMLLabelElement>('#boss-health')!;
const bossName=bossHealth.querySelector('.boss-name')!;
const bossMeter=bossHealth.querySelector('progress')!;
const bossCount=bossHealth.querySelector('.boss-count')!;
const armour=document.querySelector<HTMLElement>('#bearskin-hud')!;
const health=document.querySelector<HTMLElement>('#health')!;
const heartLimit=10;
for(let i=health.children.length;i<heartLimit;i++) {
  const extra=health.firstElementChild!.cloneNode(true) as HTMLElement;
  extra.style.display='none';health.append(extra);
}
const heartIcons=health.querySelectorAll('span');

function heartSlot(slot:number,max:number){return heartIcons[max>heartLimit ? 0 : slot];}
function showHearts(hearts:number,previous=hearts,max=MAX_HEARTS) {
  health.setAttribute('aria-label',`${hearts} of ${max} hearts`);
  if(max>heartLimit){
    health.dataset.count=hearts+' / '+max;
    max=1;
  }else delete health.dataset.count;
  heartIcons.forEach((heart,i)=>{
    heart.style.display=i<max ? '' : 'none';
    heart.querySelectorAll('canvas.filled').forEach((piece,side)=>{
      const threshold=i+side*.5;
      piece.classList.toggle('lost',hearts<=threshold);
      if(hearts>threshold) {
        for(const animation of piece.getAnimations()) animation.cancel();
      } else if(previous>threshold) {
        const sign=side ? 1 : -1;
        piece.animate([
          {opacity:1,transform:'none',filter:'brightness(3)'},
          {opacity:1,transform:`translate(${sign*12}%,-23%) rotate(${sign*12}deg)`,filter:'none',offset:.32},
          {opacity:0,transform:`translate(${sign*34}%,65%) rotate(${sign*42}deg)`,filter:'none'}
        ],{duration:420,easing:'ease-in'});
      }
    });
  });
}
const progressTrack=document.querySelector<HTMLElement>('.progress')!;
for(let i=progressTrack.childElementCount;i<STORY_ORDER.length-1;i++) {
  const bar=document.createElement('b');
  bar.className='story-progress';
  progressTrack.append(bar);
}
const progressBars=progressTrack.querySelectorAll('b');
const mapTimer=document.querySelector<HTMLTimeElement>('#map-timer')!;
const mapResult=document.querySelector<HTMLElement>('#map-result')!;
const resultsPanel=document.querySelector<HTMLElement>('#story-results')!;
const resultsLabel=document.querySelector<HTMLElement>('#story-total-label')!;
const resultsTotal=document.querySelector<HTMLElement>('#story-total')!;
const resultsSplits=document.querySelector<HTMLDListElement>('#story-splits')!;
const resultsScroll=document.querySelector<HTMLElement>('#story-splits-scroll')!;
const HANDS_STRIKE_TICK=5;

const WALK_ARM_RATE:Record<Tool,number>={hands:1,bow:1,bombs:.93,pickaxe:.90,shovel:.93,grapple:1,drill:.86};
const WHEEL_STEP=36;
const DOWN_DOUBLE_TAP_MS=300;
const AIM_MODE_STORAGE='basalt-hollow-aim-mode';
const SNOW_BUILDUP_SECONDS=4;
const WATER_TINT_OFFSET=1.12;
const PORTAL_DEPARTURE_SECONDS=.38;
const PORTAL_ARRIVAL_SECONDS=.34;
const COTTAGE_WARP_TIMES=[COTTAGE_WARP_START.spider,...COTTAGE_WARP_START.trolls,COTTAGE_WARP_START.wizard];
const AMBUSH_WARP_TIMES=[...AMBUSH_WARP_START.trolls,AMBUSH_WARP_START.wizard];
const GLIMPSE_WARP_TIMES=[PORTAL_GLIMPSE_SECONDS*PORTAL_GLIMPSE_WARP_FRACTION];
const PACK_WARP_TIMES=[...PORTAL_PACK_WARP.trolls,PORTAL_PACK_WARP.wizard];
const FLOW_VOLUME_BLEND=1-Math.exp(-STEP*7);
type ToolTarget = {x:number;y:number;barrel?:boolean;dynamite?:boolean;crate?:Crate;monster?:PatrolMonster;thorn?:{x:number;y:number}};
type CrateVisual = {mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;fire?:ReturnType<typeof lavaBurnEffect>};
type Aim = ToolAim;

function sameDirection(a:Aim['direction'], b:Aim['direction']) {
  return Math.abs(a.x-b.x)<.001 && Math.abs(a.y-b.y)<.001;
}

function finishLoading() {
  loading.hidden=true;
  stage.removeAttribute('data-loading');
}

async function start() {
  await Promise.all([RAPIER.init(),loadEmberArt(environment)]);
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-16,16,10,-10,.1,110);
  const headlamp=caveLight();
  const texture=glowTexture();
  const wallLights=torchArt(texture);
  let shadowMix:number|undefined;
  scene.add(headlamp.mesh,wallLights.root);
  scene.add(new T.HemisphereLight(0xffeed4,0x6d8486,2.1));
  const keyLight=new T.DirectionalLight(0xffdfa9,2.2);
  keyLight.position.set(-5,12,8);scene.add(keyLight);
  const seed=1479;
  const connected:{game?:Game;level?:ReturnType<typeof openWorld>['level'];started:boolean;elapsed:number;seed:number}={started:false,elapsed:0,seed};
  const store=debug || standalone || rehearsal ? undefined : await worldStorage().catch(()=>undefined);
  if(store?.save){connected.started=true;connected.seed=store.save.seed;}
  const mineStore=debug || standalone || rehearsal ? undefined : await mineStorage().catch(()=>undefined);
  let mineGame:Game|undefined,mineStarted=!!mineStore?.save,mineSaveAt=0,mineError=!mineStore;
  function saveMine(replace=false){
    if(!mineStarted || !mineGame || !mineStore || mineError)return;
    mineSaveAt=performance.now()+4000;
    mineStore.write(mineGame,replace).catch(()=>{mineError=true;});
  }
  let cottageTime:number|null=null,skipMorning=false;
  const opening=()=>game===connected.game && cottageTime!==null;
  let saveAt=0,savedRevision=-1,storageFailed=false;
  function saveWorld() {
    if(game.goldshaft){saveMine();return;}
    if(rehearsal || !game.expedition || !connected.started || game!==connected.game)return;
    if(game.expedition.won.has('demon') && roster.unlock('tinkerer'))refreshCharacters();
    if(!store || storageFailed)return;
    const data=snapshot(game,connected.seed,connected.elapsed,tool);
    if(opening() && !game.owned.has('shovel'))data.cottageIntro=true;
    savedRevision=game.expedition.revision;
    saveAt=performance.now()+12000;
    store.write(data).catch(()=>{storageFailed=true;});
  }
  let demoCleared=false;
  let game=new Game(seed);
  let storyGame:Game|undefined,storyMap:StoryChapter|undefined;
  let cottagePreview:{game:Game;chapter:StoryChapter}|undefined;
  let chase=new CottageChase();
  let chapter:StoryChapter|null=null;
  let storySave:StorySave|null=null;
  let introTime:number|null=null,portalGlimpseTime:number|null=null,currentIntroLine:IntroLine|undefined;
  let portalTravel:{phase:'depart'|'arrive';elapsed:number;link?:Passage;keepDirection?:boolean;secret?:boolean}|null=null;
  let selectedMode:GameMode='story';
  let hasStarted=false;
  let lastSavedElapsedMs=0,splitUntil=0;
  let confirmingStoryRestart=false;
  let confirmWorld:'new'|'restart'|undefined;
  function replaceWorld(which:'new'|'restart') {
    if(confirmWorld!==which){
      selectedMode='expedition';
      if(!menu.open)openMenu();
      confirmWorld=which;updateMenu();playButton.focus();
      return;
    }
    confirmWorld=undefined;
    if(which==='new')connected.seed=crypto.getRandomValues(new Uint32Array(1))[0];
    hasStarted=connected.started=true;
    playExpedition(true);
    closeMenu();
  }
  if(!debug && !rehearsal) try {
    storySave=readStorySave(localStorage.getItem(STORY_STORAGE));
    selectedMode=readGameMode(localStorage.getItem(MODE_STORAGE));
  } catch { /* The game can run without browser storage. */ }
  const menu=document.querySelector<HTMLDialogElement>('#game-menu')!;
  const firstPlay=document.querySelector<HTMLElement>('#first-play')!;
  const graphics=graphicsSettings(menu);
  // Compare the old bezel in debug sessions without changing the saved art style.
  let previewPickupFrames=false;
  const playButton=document.querySelector<HTMLButtonElement>('#play-game')!;
  const restartGameButton=document.querySelector<HTMLButtonElement>('#restart-game')!;
  const pad=new Controller(),padMenu=controllerMenu(menu);
  const padRestart=menu.querySelector<HTMLButtonElement>('#pad-restart')!;
  const padNew=menu.querySelector<HTMLButtonElement>('#pad-new')!;
  let usingPad=false;
  const picker=debug ? mapPicker(menu.querySelector<HTMLElement>('#map-picker')!,save=>{
    hasStarted=true;
    enterStory(save);
    if(menu.open) closeMenu();
  }) : null;
  const soundChoice=document.querySelector<HTMLInputElement>('#game-sound')!;
  const audio=new GameAudio();
  const musicChoice=document.querySelector<HTMLInputElement>('#game-music')!;
  const musicKey='basalt-hollow-music';
  try { musicChoice.checked=localStorage.getItem(musicKey)!=='off'; } catch { /* Storage is optional. */ }
  audio.setMusicEnabled(musicChoice.checked);
  musicChoice.onchange=()=>{
    audio.setMusicEnabled(musicChoice.checked);
    audio.playMenu('select');
    try { localStorage.setItem(musicKey,musicChoice.checked ? 'on' : 'off'); } catch { /* Storage is optional. */ }
  };
  const hintsKey='basalt-hollow-level-hints';
  const hintsChoice=document.querySelector<HTMLInputElement>('#game-hints')!;
  const objectiveHints=document.querySelector<HTMLInputElement>('#objective-hints')!;
  const heartbeat=document.querySelector<HTMLInputElement>('#mine-heartbeat')!;
  const beatKey='basalt-hollow-heartbeat';
  try {heartbeat.checked=localStorage.getItem(beatKey)!=='off';} catch { /* Optional. */ }
  heartbeat.onchange=()=>{
    try {localStorage.setItem(beatKey,heartbeat.checked?'on':'off');} catch { /* Optional. */ }
  };
  const mineAim=document.querySelector<HTMLSelectElement>('#mine-aim')!;
  const objectiveKeys={story:'basalt-hollow-story-hints',expedition:'basalt-hollow-expedition-hints',goldshaft:'basalt-hollow-mine-hints'};
  const objectives={story:false,expedition:false,goldshaft:false};
  for(const mode of Object.keys(objectives) as GameMode[]){
    try {objectives[mode]=localStorage.getItem(objectiveKeys[mode])==='on';}catch{ /* Optional. */ }
  }
  const hudMode=():GameMode=>game.goldshaft?'goldshaft':game.expedition?'expedition':'story';
  objectiveHints.onchange=()=>{
    const mode=standalone?'story':selectedMode;
    objectives[mode]=objectiveHints.checked;
    try {localStorage.setItem(objectiveKeys[mode],objectiveHints.checked?'on':'off');}catch{ /* Optional. */ }
    updateHints();
  };
  try { hintsChoice.checked=localStorage.getItem(hintsKey)!=='off'; } catch { /* Storage is optional. */ }
  // Opening the current objective never changes the saved contextual clues preference.
  const storyEnding=()=>game===storyGame && storySave?.chapter===LAST_CHAPTER;
  const compactHud=matchMedia('(max-width: 600px), (max-height: 500px), (pointer: coarse)');
  const updateHudSize=()=>stage.toggleAttribute('data-compact',compactHud.matches);
  compactHud.addEventListener('change',updateHudSize);
  updateHudSize();
  function updateHints() {
    objective.hidden=!storyEnding() && !objectives[hudMode()];
  }
  hintsChoice.onchange=()=>{
    audio.playMenu('select');
    try { localStorage.setItem(hintsKey,hintsChoice.checked ? 'on' : 'off'); } catch { /* Storage is optional. */ }
  };
  function toggleHints() {
    const mode=hudMode();
    objectives[mode]=!objectives[mode];
    updateHints();
    audio.playMenu('select');
  }
  function playWorldEffect(sound:Exclude<EffectSound,ActiveEffect>,source=game.player.translation(),strength=1) {
    audio.playEffect(sound,strength,game.cave.isWaterAt(source.x,source.y));
  }
  function playCombatEffect(monster:PatrolMonster,sound:Exclude<EffectSound,ActiveEffect>,source:{x:number;y:number},strength=1) {
    const p=game.player.translation();
    const gain=combatGain(Math.hypot(source.x-p.x,source.y-p.y),monster===game.activeBoss);
    if(gain>0) playWorldEffect(sound,source,strength*gain);
  }
  soundChoice.onchange=()=>{
    audio.setMuted(!soundChoice.checked);
    if(soundChoice.checked) audio.playMenu('select');
  };
  const modeSummary=document.querySelector<HTMLElement>('#mode-summary')!;
  const modeButtons=document.querySelectorAll<HTMLButtonElement>('[data-mode]:enabled');
  const storySpeech=document.querySelector<HTMLElement>('#story-speech')!;
  const heroSpeech=document.querySelector<HTMLElement>('#hero-speech')!;
  const speechBubble=document.querySelector<HTMLElement>('#speech-bubble')!;
  let dialogue=new HeroDialogue();
  let expeditionVoice=new HeroDialogue();
  let trail:FamilyTrail|undefined;
  const atlasButton=menu.querySelector<HTMLButtonElement>('#open-atlas')!;
  const atlas=worldMap(debug,visitChapter,()=>atlasButton.focus(),()=>audio.playMenu('select'));
  let replayReturn:(()=>void)|undefined;
  let replayMaps:ReturnType<typeof debugMaps>|undefined;
  const crownTitle=document.querySelector<HTMLElement>('#crown-title')!;
  const expeditionTitle=document.querySelector<HTMLElement>('#expedition-title')!;
  const homecoming=()=>storyEnding() && trail?.kind==='home' && trail.elapsed<4;
  const skipIntroButton=document.querySelector<HTMLButtonElement>('#skip-intro')!;
  const shop=moraUI(stage,()=>game,()=>mapHero(dialogue.character,armourFor(game)),()=>{clearInput();swing=undefined;audio.setPaused(true);},
    ()=>{clearInput();updateAudioPause();canvas.focus({preventScroll:true});saveWorld();});
  const shaft=mineLift(stage,(gear=false)=>journalHero(dialogue.character,armourFor(game),gear && game.owned.has('jet') && !game.swimming),()=>{
    audio.playEffect('lockSnap',.7);
    audio.playEffect('liftDing',.85,false,{delay:.11});
    const point=game.player.translation();
    peek.reset();
    focus=point.x+1;focusY=point.y+1.5;
    bursts.length=puffs.length=0;
    digHints.clear();pickupEffects.clear();
    saveMine();
  });
  shaft.dialog.onclose=()=>{
    // Let the repair strikes and arrival bell finish after the dialog closes.
    audio.setEffectActive('wheels',false);
    releaseControls();
    canvas.focus({preventScroll:true});
  };
  const chart=explorerMap(stage,()=>{
    clearInput();updateAudioPause();canvas.focus({preventScroll:true});saveWorld();
  });
  const tomb=tombArt(texture,tombPreview);
  const drain=drainArt(texture);
  scene.add(tomb.root,drain.root);
  if(ironPreview || shipPreview || guardianPreview){
    selectedMode='expedition';
    const {centipedeTrial,shipTrial,guardianTrial}=await import('./centipede-trial.ts');
    Object.assign(connected,guardianPreview ? guardianTrial(seed,guardianPreview) : shipPreview ? shipTrial(seed) : centipedeTrial(seed));
  }
  if(tombPreview){
    selectedMode='expedition';
    const {level}=openWorld(seed);
    level.spawn={x:plinth+2.5,y:109.81};
    connected.level=level;
    connected.game=new Game(seed,level);
    connected.game.facing=-1;
    connected.game.expedition!.relics.add('tideRune').add('emberRune');
  }
  const extras=explorationArt(texture),king=usurper(),echo=echoKing(),abyss=abyssArt(texture);
  const shock=slamArt();
  const discharge=shockArcs();
  scene.add(abyss.root,extras.group,king.group,echo.group,shock.group,discharge.group);
  const hasMap=()=>game.goldshaft?.hasMap || game.expedition?.relics.has('map');
  function openChart(){
    if(hasStarted && !controlsLocked() && hasMap() && !game.dead){
      clearInput();chart.show(game,usingPad,journalHero(dialogue.character,armourFor(game)));updateAudioPause();
    }
  }
  chart.button.onclick=()=>openChart();
  const loadout=loadoutButton();
  const hudActions=stage.querySelector<HTMLElement>('header .tools')!;
  chart.button.replaceChildren(pixels(mapPixels));
  hudActions.prepend(chart.button);
  const hasEquipment=()=>game.goldshaft?.hasEquipment(game) || !!game.expedition && hasMap();
  loadout.button.onclick=()=>{
    if(!hasStarted || controlsLocked() || !hasEquipment() || game.dead)return;
    swing=queuedAim=undefined;
    clearInput();
    if(game.expedition){
      chart.backpack(game);
      updateAudioPause();
      return;
    }
    shaft.gear(game,()=>{audio.playEffect('hookPlink');saveMine();});
  };
  const equippedTools=new WeakMap<Game,Tool>();
  let priorPosition=game.player.translation(),priorFoot=game.footOffset;
  const terrain=new T.Group(), rockSurface=emberdeepRock(standalone && sceneName==='cave',graphics.detail);
  const decorations=new Decorations(1.75);
  scene.add(decorations.root);
  const sections=new Map<number,T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>>();
  const ripples=new WaterRipples();
  const water=new T.Mesh(new T.BufferGeometry(),ripples.material);
  const waterTint=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.34,depthWrite:false
  }));
  ripples.bindTint(waterTint.material);
  // Move the water's front face toward the camera along its sightline.
  // It can tint the miner in front of it while keeping the same waterline.
  waterTint.position.set(0,WATER_TINT_OFFSET*CAMERA_LIFT/CAMERA_DISTANCE,WATER_TINT_OFFSET);
  waterTint.renderOrder=4;
  const bubbles=new WaterBubbles(),mouth=new T.Vector3();
  bubbles.mesh.position.copy(waterTint.position);
  const moltenSurface=lavaAnimation(true,graphics.detail);
  const lava=new T.Mesh(new T.BufferGeometry(),moltenSurface.material);
  const lavaTint=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.76,depthWrite:false
  }));
  lavaTint.position.copy(waterTint.position);
  lavaTint.renderOrder=waterTint.renderOrder;
  lavaTint.visible=false;
  let waterSurfaces:FluidSurface[]=[];
  let waterStreams:FluidPatch[]=[],lavaStreams:FluidPatch[]=[];
  let waterDrops:Drop[]=[],lavaDrops:Drop[]=[];
  let nextSpray=0,nextRing=0,waterRush=0,lavaRush=0,nextPourSound=0;
  let pouring=false;
  let nextSplash=0,nextBubble=0,nextSteamHiss=0,nextDrownCue=0;
  let lavaInView=false;
  lava.onAfterRender=()=>{lavaInView=true;};
  let waterRevision=-1,lavaRevision=-1;
  const avatar=miner(true);
  const glider=deployedGlider();
  avatar.group.add(glider.wing);
  const updatePulley=zipPulley(scene);
  const pixelHero=emberdeepMiner(avatar);
  let worn=baseArmour;
  const playerDeath=deathFinish(avatar.group);
  const stridePreview=import.meta.env.DEV && debug && previewParams.has('stride')
    ? new (await import('./stride-preview.ts')).StridePreview() : undefined;
  const walkCycle=stridePreview ?? new WalkCycle();
  const idleAnimation=new IdleAnimation();
  let looking=false;
  let landedAt=-Infinity;
  const shoulder=new T.Vector3();
  const snowOrigin=new T.Vector3();
  let playerSnow=0;
  const crateMeshes=new Map<Crate,CrateVisual>();
  const egg=stoneEgg();
  const woodenCrate=crateGeometry(CRATE_HALF);
  const unburnedWood=new T.Color(0xffffff),charredWood=new T.Color(0x302a31);
  function removeCrateVisual({mesh,fire}:CrateVisual) {
    scene.remove(mesh);
    if(fire) {
      fire.dispose();
      mesh.material.dispose();
    }
  }
  const carryGrips=new T.InstancedMesh(new T.BoxGeometry(.15,.125,.11),
    new T.MeshStandardMaterial({color:0xd8ad86,roughness:.88}),2);
  // Both hands stay in the load's local frame, including during a spin jump.
  carryGrips.setMatrixAt(0,new T.Matrix4().makeTranslation(-.245,-.26,0));
  carryGrips.setMatrixAt(1,new T.Matrix4().makeTranslation(.245,-.26,0));
  carryGrips.frustumCulled=false;
  scene.add(carryGrips);
  const weather=mountainWeather(rockSurface.material.map!);
  scene.add(weather.root);
  const markers=new Map((Object.keys(upgrades) as Upgrade[]).map(kind=>[kind,pickupMarker(kind,texture)]));
  const storyVisuals=storyArt(texture);
  const scenery=emberdeepScenery(texture,standalone && sceneName==='cave',ripples.lagoon,rockSurface.material);
  scene.add(scenery.root);
  const backdrop=mineBackdrop();
  const cottage=cottageArt(backdrop.cottage,backdrop.earth);
  cottage.root.add(storyVisuals.garden);
  scene.add(cottage.root);
  const mineArt=goldshaftArt(backdrop,texture);
  const drawMarket=marketSigns(stage);
  const worldAction=document.createElement('button');
  worldAction.id='guardian-open';
  worldAction.hidden=true;
  const nearbyIdol=()=>game.river?.id===150 ? game.machinery.nearby(game)?.s : undefined;
  worldAction.onclick=()=>{
    if(!controlsLocked() && (nearbyIdol() || game.guardianChest()))useTool();
  };
  stage.append(worldAction);
  const actionPoint=new T.Vector3();
  function drawWorldAction(){
    const idol=nearbyIdol(),target=idol ?? game.guardianChest();
    worldAction.hidden=!target || !hasStarted || game.dead || game.stunned || controlsLocked();
    if(!target || worldAction.hidden)return;
    const input=hintInput(),verb=idol?'Press':'Open';
    if(worldAction.dataset.input!==input || worldAction.dataset.verb!==verb){
      worldAction.dataset.input=input;
      worldAction.dataset.verb=verb;
      const use=input==='pad'?'RT ':input==='mouse'?'Left-click ':input==='touch'?'':'E ';
      renderHint(worldAction,use+verb,input);
    }
    actionPoint.set(target.x,target.y+(idol?3.7:2.18),-.16).project(camera);
    worldAction.style.left=Math.round((1+actionPoint.x)*screenWidth/2)+'px';
    worldAction.style.top=Math.round((1-actionPoint.y)*screenHeight/2)+'px';
  }
  scene.add(mineArt.root);
  const views=enemyViews(scene);
  const tombLids=sarcophagusViews(scenery.root);
  const activeMonsterViews=views.active;
  const rafts=driftwoodArt(scene);
  let jungleView:ReturnType<typeof jungleArt>|undefined;
  let hallView:ReturnType<typeof castleArt>|undefined;
  let machines:ReturnType<typeof mechanismArt>|undefined;
  let keyDoorView:ReturnType<typeof keyDoorArt>|undefined;
  const halls=new Map<number,ReturnType<typeof castleArt>>();
  const jungleViews=new Map<number,ReturnType<typeof jungleArt>>();
  const shots=projectileArt(texture);
  scene.add(shots.group);
  const fallingIce=icicleArt();
  const spiderWebs=spiderWebArt(texture);
  const yeti=yetiArt();
  scene.add(yeti.group);
  const starShape=new T.Shape(Array.from({length:10},(_,i)=>{
    const angle=Math.PI/2+i*Math.PI/5,radius=i%2 ? .044 : .10;
    return new T.Vector2(radius*Math.cos(angle),radius*Math.sin(angle));
  }));
  const starGeometry=new T.ShapeGeometry(starShape),starMaterial=new T.MeshBasicMaterial({color:0xffe18c});
  const stunStars=new T.Group();
  for(let i=0;i<3;i++) stunStars.add(new T.Mesh(starGeometry,starMaterial));
  stunStars.visible=false;
  const portalScreen=new T.Vector3();
  const pickupEffects=new PickupEffects();
  const life=lifeDropArt(texture);
  const ranged=rangedArt(texture);
  scene.add(life.group,ranged.group);
  const introductions=new BossIntroductions();
  const endingArt=bossEndingArt(texture);
  scene.add(endingArt.group);
  const showcase=pickupPose(texture);
  scene.add(showcase.group);
  const liftSeconds=.94;
  let chestScene:GuardianReveal|undefined;
  let lift:{age:number;crown:boolean;pose:(t:number)=>void;finish:()=>void}|undefined;
  function endLift(){
    if(lift?.crown){
      crownTitle.hidden=true;
      storySpeech.textContent='';
      stage.removeAttribute('data-intro');
    }
    lift=undefined;
    showcase.group.visible=false;
    status.style.visibility=speechBubble.style.visibility='';
  }
  const lavaBurn=lavaBurnEffect(texture);
  const oilView=oilFireView(texture);
  const powderArt=powderView(texture);
  scene.add(oilView.root,powderArt.root);
  let oilAudible=false;
  const rollingMiner=rollingMinerModel(texture),rollBall=rollingMiner.group;
  const ballFade=deathFinish(rollBall);
  const rollSpark=new T.Color(0x5bffea);
  let trailDistance=0;
  const jetpack=pixelJetpack(texture),jetOrigin=new T.Vector3();
  let jetSparks=0;
  avatar.torso.add(jetpack.pack);
  const packTheft=theftScene(texture);
  scene.add(packTheft.root);
  const shovel=shovelModel();
  const snowballGeometry=new T.IcosahedronGeometry(SNOWBALL_RADIUS,1);
  const snowballMaterial=new T.MeshStandardMaterial({color:0xe9f7ff,roughness:.96});
  const heldSnowball=new T.Mesh(snowballGeometry,snowballMaterial);
  const flyingSnowballs=new T.InstancedMesh(snowballGeometry,snowballMaterial,MAX_SNOWBALLS);
  heldSnowball.position.set(.13,.06,.09);
  heldSnowball.visible=false;
  flyingSnowballs.frustumCulled=false;
  flyingSnowballs.count=0;
  flyingSnowballs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(flyingSnowballs);
  const heatedDrill=heatedDrillModel(texture),bit=heatedDrill.group;
  const {launcher,hook}=grappleModels();
  const playerWarp=portalWarp(avatar.group,rollBall,carryGrips), arrivalBlink=portalBlink();
  const rope=new T.InstancedMesh(new T.CylinderGeometry(.026,.026,1,6),
    new T.MeshBasicMaterial({color:0xe1b77c}),MAX_ROPE_BENDS+1);
  rope.frustumCulled=false;
  rope.instanceMatrix.setUsage(T.DynamicDrawUsage);
  rope.count=0;
  const ropeGrip=new T.Vector3(),ropeScale=new T.Vector3();
  const hookFlash=glow(texture,0xffd393,1,1,0,0,1.43,0);
  hookFlash.visible=hook.visible=launcher.visible=false;
  let hookImpactTime=-Infinity;
  scene.add(...markers.values(),storyVisuals.root,spiderWebs.root,fallingIce.root,
    stunStars,rollBall,pickupEffects.group,lavaBurn.group,rope,hook,hookFlash,arrivalBlink.mesh);
  avatar.grip.add(bit,launcher,shovel,heldSnowball,ranged.bow,ranged.bomb);
  bit.position.x=.25;
  const torchButton=document.querySelector<HTMLButtonElement>('#wall-torch')!;
  const kitButton=document.querySelector<HTMLButtonElement>('#repair-kit')!;
  const railButton=document.querySelector<HTMLButtonElement>('#mine-rails')!;
  const railKey=railButton.querySelector('kbd')!;
  railButton.onclick=()=>openRepairs('rails');
  const kitKey=kitButton.querySelector('kbd')!;
  kitButton.onclick=()=>openRepairs('kit');
  const torchKey=torchButton.querySelector('kbd')!;
  const torchCount=document.createElement('span');
  torchKey.before(torchCount);
  torchButton.prepend(pixels(torchIcon));
  torchButton.onclick=()=>{toggleTorch();canvas.focus({preventScroll:true});};
  const gearPanel=document.querySelector<HTMLElement>('#gear')!;
  const fuel=document.querySelector<HTMLElement>('#fuel')!;
  const tank=document.querySelector<HTMLMeterElement>('#tank')!;
  const supplies=document.getElementById('mine-supplies')!;
  const playerHud=gameHud(stage);
  const feedback=hudFeedbackUI(stage,audio);
  const bonus=document.getElementById('mine-bonus')!;
  const bonusValue=document.createElement('span');
  bonus.append(pixels(homePixels),bonusValue);
  const oxygen=document.querySelector<HTMLElement>('#oxygen')!;
  const suitHeat=document.getElementById('suit-heat')!;
  const thermal=document.querySelector<HTMLMeterElement>('#thermal')!;
  const air=document.querySelector<HTMLMeterElement>('#air')!;
  const keyHud=document.querySelector<HTMLElement>('#key-hud')!;
  const keyCount=keyHud.querySelector('span')!;
  const keyIcon=pixels(brassKeyPixels);
  keyIcon.setAttribute('aria-hidden','true');
  keyHud.prepend(keyIcon);
  const toolButtons=document.querySelectorAll<HTMLButtonElement>('[data-tool]');
  const toolKeys:Record<string,Tool>={};
  for(const button of toolButtons) toolKeys['Digit'+button.getAttribute('aria-keyshortcuts')]=button.dataset.tool as Tool;
  const pickaxeButton=document.querySelector<HTMLButtonElement>('[data-tool="pickaxe"]')!;
  const shovelButton=document.querySelector<HTMLButtonElement>('[data-tool="shovel"]')!;
  const drillButton=document.querySelector<HTMLButtonElement>('[data-tool="drill"]')!;
  function thoughtIcon(button:HTMLButtonElement){
    const icon=button.querySelector('canvas')!;
    const copy=icon.cloneNode() as HTMLCanvasElement;
    copy.getContext('2d')!.drawImage(icon,0,0);
    return copy;
  }
  const ballThought=document.createElement('span');
  ballThought.append(pixels(pickupPixels.roll));
  ballThought.setAttribute('aria-label',upgrades.roll.name);
  const bootsThought=document.createElement('span');
  bootsThought.append(pixels(pickupPixels.gravityBoots));
  bootsThought.setAttribute('aria-label',upgrades.gravityBoots.name);
  const hookThought=document.createElement('span');
  hookThought.append(pixels(pickupPixels.grapple));
  hookThought.setAttribute('aria-label',upgrades.grapple.name);
  const thoughtButtons={shovel:shovelButton,pickaxe:pickaxeButton,drill:drillButton};
  const toolThoughts=Object.fromEntries(Object.entries(thoughts).map(([id,{icon,label}])=>{
    const row=document.createElement('span');
    if(icon)row.append(thoughtIcon(thoughtButtons[icon]));
    if(id!==icon)row.append(label);
    row.setAttribute('aria-label',label);
    return [id,row];
  }));
  const grappleButton=document.querySelector<HTMLButtonElement>('[data-tool="grapple"]')!;
  const abilities=['spin','roll','ballBoost','gravityBoots'] as const;
  const pickupSlots:Record<Upgrade|'key',HTMLElement>={
    bow:document.querySelector('[data-tool="bow"]')!,bombs:document.querySelector('[data-tool="bombs"]')!,
    shovel:shovelButton,pickaxe:pickaxeButton,grapple:grappleButton,drill:drillButton,jet:fuel,
    spin:document.getElementById('spin-hud')!,roll:document.getElementById('roll-hud')!,
    ballBoost:document.getElementById('boost-hud')!,gravityBoots:document.getElementById('boots-hud')!,key:keyHud
  };
  const drillHeatMeter=document.querySelector<HTMLElement>('#drill-heat')!;
  const nearest=document.querySelector<HTMLElement>('#nearest')!;
  const boots=pickupSlots.gravityBoots;
  boots.addEventListener('click',()=>{if(!controlsLocked())game.toggleBoots();});
  const touchGear=document.querySelectorAll<HTMLButtonElement>('[data-gear]');
  const touch=window.matchMedia('(pointer:coarse)').matches;
  const rollLessonKey='basalt-hollow-roll-lesson';
  const rollNotice=document.createElement('span');
  let rollLesson:'new'|'learning'|'learned'='new';
  if(!debug && !standalone) try {
    const saved=localStorage.getItem(rollLessonKey);
    if(saved==='learning' || saved==='learned') rollLesson=saved;
  } catch { /* Storage is optional. */ }
  function setRollLesson(state:'learning'|'learned') {
    if(rollLesson===state || rollLesson==='learned') return;
    rollLesson=state;
    if(!debug && !standalone) try { localStorage.setItem(rollLessonKey,state); } catch { /* Session only. */ }
  }
  const hintInput=():HintInput=>usingPad?'pad':touch?'touch':aimMode;
  const hideControlTip=bindControlTips(stage,hintInput);
  const statusNotice=document.createElement('span');
  let currentNotice:string|(()=>string)='';
  const demolitionHints=new Set<string>();
  function refreshNotice() {
    if(statusNotice.parentNode)
      renderHint(statusNotice,typeof currentNotice==='string'?currentNotice:currentNotice(),hintInput());
  }
  function showStatus(text:string|(()=>string)) {
    currentNotice=text;
    status.replaceChildren(statusNotice);
    refreshNotice();
  }
  const hookPickup=()=>upgrades.grapple.name+' · '+pickupHint('grapple',hintInput());
  function showEquipped(kind:Equipment) {
    if(kind==='grapple') showStatus(hookPickup);
    else showStatus(()=>upgrades[kind].name+' · '+pickupHint(kind,hintInput()));
  }
  let lastObjective='';
  function showRollNotice(full:boolean) {
    renderHint(rollNotice,full ? upgrades.roll.name+' acquired. '+pickupHint('roll',hintInput()) :
      usingPad ? 'Press X to roll' : 'Double-tap Down to roll',hintInput());
    status.replaceChildren(rollNotice);
  }
  const moltenGlow=lavaGlow(texture,WIDTH,HEIGHT);
  moltenGlow.mesh.material.opacity=standalone ? .085 : .14;
  const lamp=glow(texture,0xffdb91,1.3,1.3,0,0,0,.68);
  avatar.head.add(lamp);
  lamp.scale.setScalar(.65);
  let profile:Storage|undefined;
  try { profile=localStorage; } catch { /* Storage is optional. */ }
  const roster=heroRoster(profile);
  if(storySave?.chapter===LAST_CHAPTER)roster.unlock('wayfarer');
  if(store?.save && (store.save.won.includes('demon') || store.save.version<23 && store.save.won.includes('king')))roster.unlock('tinkerer');
  function equipHero(character:Character) {
    dialogue.character=character;
    playerWarp.reset();
    playerDeath.reset();
    pixelHero.equip(character);
    lamp.position.set(character==='tinkerer' ? .28 : .435,character==='tinkerer' ? .23 : .395,.42);
    lamp.material.color.setHex(character==='tinkerer' ? 0x7affff : 0xffdb91);
  }
  const refreshCharacters=characterPicker(menu.querySelector<HTMLElement>('#character-picker')!,playButton,roster,equipHero,()=>audio.playMenu('select'));
  const dungeonLights=new T.Group();
  dungeonLights.add(
    glow(texture,0x90d5bb,17,14,9,SHELF+6,-9,.22),
    glow(texture,0xffbb69,2.0,2.5,26,SHELF+1.3,-2,.2));
  scene.add(terrain,water,waterTint,bubbles.mesh,lava,lavaTint,moltenGlow.mesh,avatar.group,dungeonLights);
  const bracketPoints:number[]=[];
  for(const [x,y] of [[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]]) {
    bracketPoints.push(x*.94,y*.94,0,x*.58,y*.94,0,x*.94,y*.94,0,x*.94,y*.58,0);
  }
  const bracketGeom=new T.BufferGeometry();
  bracketGeom.setAttribute('position',new T.Float32BufferAttribute(bracketPoints,3));
  const reticle=new T.LineSegments(bracketGeom,new T.LineBasicMaterial({color:0xffe2a8}));scene.add(reticle);
  // A drill sweep fits inside a four-by-four box of tile centers.
  const tileGizmos=new T.InstancedMesh(new T.RingGeometry(.62,.68,4,1,Math.PI/4),
    new T.MeshBasicMaterial({depthTest:false,depthWrite:false}),16);
  tileGizmos.frustumCulled=false;
  tileGizmos.renderOrder=10;
  tileGizmos.visible=false;
  const targetColor=new T.Color(0xffdf8f),extraColor=new T.Color(0x74edff);
  const cornerGuideColor=new T.Color(0xa78852);
  for(let i=0;i<tileGizmos.count;i++) tileGizmos.setColorAt(i,i===0 ? targetColor : extraColor);
  scene.add(tileGizmos);
  const bevelGeometry=new T.BufferGeometry().setFromPoints([
    new T.Vector3(.5,0,0),new T.Vector3(.5,.5,0),new T.Vector3(0,.5,0)
  ]);
  const bevelMaterial=new T.LineBasicMaterial({color:extraColor,depthTest:false,depthWrite:false});
  const bevelGizmos=Array.from({length:2},()=>{
    const outline=new T.LineLoop(bevelGeometry,bevelMaterial);
    outline.visible=false;
    outline.renderOrder=10;
    scene.add(outline);
    return outline;
  });
  const fragments=new T.InstancedMesh(new T.BoxGeometry(.09,.08,.08),new T.MeshBasicMaterial(),256);
  fragments.frustumCulled=false;
  const sparkHalos=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending
  }),fragments.instanceMatrix.count);
  sparkHalos.frustumCulled=false;
  sparkHalos.count=0;
  sparkHalos.instanceMatrix.setUsage(T.DynamicDrawUsage);
  sparkHalos.setColorAt(0,new T.Color(0xffffff));
  sparkHalos.instanceColor!.setUsage(T.DynamicDrawUsage);
  const smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide
  }),96);
  const normalSmokeColor=new T.Color(0xd5dbd2),overheatedSmokeColor=new T.Color(0x121216);
  const skidDustColor=new T.Color(0xd7beb0);
  const collapseDustColor=new T.Color(0x887586);
  const snowPowderColor=new T.Color(0xecf7ff),snowGrainColor=new T.Color(0xdcecf2);
  smoke.frustumCulled=false;
  smoke.count=0;
  smoke.instanceMatrix.setUsage(T.DynamicDrawUsage);
  smoke.setColorAt(0,normalSmokeColor);
  smoke.instanceColor!.setUsage(T.DynamicDrawUsage);
  scene.add(fragments,sparkHalos,smoke);
  const transform=new T.Matrix4(),scale=new T.Vector3();
  const smokeOrigin=new T.Vector3();
  const puffs:{x:number;y:number;z:number;vx:number;vy:number;age:number;life:number;size:number;color:T.Color}[]=[];
  const debrisColor=new T.Color(0xdfa877),steamColor=new T.Color(0xabcbc8),splashColor=new T.Color(0xa6eff1);
  const acidSpray=new T.Color(0xc3ff5e);
  const swampSplashColor=new T.Color(0xb69769);
  const caveMudColor=new T.Color(0xb69769);
  const coldDripColor=new T.Color(0xbbe6ff);
  const woodColor=new T.Color(0xbf8048);
  const thornColors=[0xf5352b,0xffd683,0x569236,0x82223e].map(c=>new T.Color(c));
  const sparkColors=[new T.Color(0xfff1b3),new T.Color(0xffa343)];
  const warmSparks=[0xfffcf2,0xffdc83,0xff9a3e],sparkWhite=new T.Color(0xfff5dc);
  const sparksByMaterial=Object.fromEntries(Object.entries(MATERIAL_HARDNESS).map(([material,hardness])=>{
    const strength=hardness/MATERIAL_HARDNESS[Material.Bedrock];
    const colors=warmSparks.map(color=>new T.Color(color).lerp(sparkWhite,strength*.58).multiplyScalar(.50+1.22*strength));
    return [material,{strength,colors}];
  }));
  const impactFlash=glow(texture,0xffc777,.95,.95,0,0,1.46,0);
  impactFlash.visible=false;
  scene.add(impactFlash);
  let flashLife=0,flashDuration=.12,flashStrength=0;
  const drillDust=new T.Color(0xb9b1a1);
  const rockColors=Object.fromEntries(Object.entries(strata).map(([material,color])=>
    [material,[.8,1.3,1.75].map(light=>new T.Color(color).multiplyScalar(light))]));
  const bursts:{x:number;y:number;z:number;vx:number;vy:number;life:number;angle:number;
    color:T.Color;gravity:number;stretch:number;size?:number;spin?:number;glow?:number}[]=[];
  function burst(x:number,y:number,kind:'earth'|'steam'|'wood'|'thorn') {
    const splinters=kind==='wood' || kind==='thorn';
    const color=kind==='steam' ? steamColor : kind==='wood' ? woodColor : debrisColor;
    for(let i=0;i<graphics.count(splinters ? 16 : 8) && bursts.length<fragments.instanceMatrix.count;i++) {
      bursts.push({x,y,z:splinters ? 1.2 : 1,color:kind==='thorn' ? thornColors[i%thornColors.length] : color,
        gravity:kind==='steam' ? 1.3 : 9,stretch:splinters ? 2 : 1,
        angle:Math.random()*Math.PI,vx:(Math.random()-.5)*(splinters ? 6 : 3),
        vy:1.6+Math.random()*2.5,life:.45+Math.random()*.2});
    }
  }

  function glints(x:number,y:number,count=8,cool=false){
    for(let i=0;i<graphics.count(count) && bursts.length<fragments.instanceMatrix.count;i++){
      const vx=(Math.random()-.5)*5;
      bursts.push({x,y,z:1.55,vx,vy:1.8+Math.random()*3,gravity:10,
        color:cool ? i%2?splashColor:sparkWhite : sparkColors[i%2],
        angle:-vx*.23,spin:1,life:.21+Math.random()*.25,size:1.1,stretch:2.4,glow:1.45});
    }
  }

  function shatterTile(x:number,y:number,material:number) {
    x+=.5;
    y+=.5;
    const colors=rockColors[material];
    const source=game.powder && game.blasts.at(-1);
    const blast=source?.age===0 && Math.hypot(source.x-x,source.y-y)<=source.radius ? source : undefined;
    const count=blast ? graphics.count(2) : 6;
    for(let i=0;i<count && bursts.length<fragments.instanceMatrix.count;i++) {
      const ox=(i%3-1)*.25+(Math.random()-.5)*.11;
      const oy=(Math.floor(i/3)-.5)*.39+(Math.random()-.5)*.11;
      bursts.push({x:x+ox,y:y+oy,z:.95+Math.random()*.22,color:colors[i%colors.length],
        vx:ox*9+(Math.random()-.5)*1.2+(blast ? (x-blast.x)*1.85 : 0),
        vy:1.75+oy*4+Math.random()*1.7+(blast ? 3+Math.random()*3 : 0),gravity:blast?21:10,
        angle:(Math.random()-.5)*1.3,spin:(Math.random()-.5)*11,life:.46+Math.random()*.26,
        size:(blast ? 3 : 1.8)+Math.random()*1.25,stretch:.80+Math.random()*.5});
    }
  }
  const cooledTiles:number[]=[];
  game.cave.onCooled=i=>cooledTiles.push(i);
  game.onShatter=shatterTile;

  function scatterIce(x:number,y:number,shattered:boolean) {
    const colors=rockColors[Material.Ice],count=graphics.count(shattered ? 15 : 4);
    for(let i=0;i<count && bursts.length<fragments.instanceMatrix.count;i++) {
      const spread=(Math.random()-.5)*2;
      bursts.push({x:x+spread*.12,y:y+.025,z:1.04,color:colors[i%colors.length],gravity:10,
        vx:spread*(shattered ? 3.8 : .9),vy:shattered ? .85+Math.random()*2.9 : -.55-Math.random()*.4,
        angle:Math.random()*Math.PI,spin:spread*9,life:.27+Math.random()*.23,
        size:shattered ? .82+Math.random()*.93 : .53+Math.random()*.28,stretch:1.55});
    }
  }

  const sporeColors=[new T.Color(0xeaff58),new T.Color(0x54f99e)];
  function blastGain(source:{x:number;y:number}){
    const p=game.player.translation();
    return combatGain(Math.hypot(source.x-p.x,source.y-p.y),false);
  }
  function explosionEffect(explosion:{x:number;y:number;radius?:number},spore=false){
    const {x,y}=explosion;
    const gain=game.powder && !spore ? blastGain(explosion) : 1;
    if(!gain)return;
    if(explosion.radius && game.powder && !spore){
      const r=explosion.radius;
      audio.demolition.blast(r,gain);
      const count=graphics.count(8+r*3);
      for(let i=0;i<count && puffs.length<smoke.instanceMatrix.count;i++){
        const a=i*2.4,s=r*(.45+Math.random());
        puffs.push({x,y,z:1.1,vx:Math.cos(a)*s,vy:Math.sin(a)*s*.65+1.6,
          age:0,life:.65+Math.random()*.54,size:1.4+r*.62,color:i%3 ? collapseDustColor : overheatedSmokeColor});
      }
    }else playWorldEffect(spore ? 'portalWarp' : 'grenade',explosion,gain);
    flashImpact(x,y,1.8);
    if(spore)impactFlash.material.color.copy(sporeColors[0]);
    for(let i=0;i<graphics.count(32) && bursts.length<fragments.instanceMatrix.count;i++) {
      const a=Math.random()*Math.PI,s=3+Math.random()*7;
      bursts.push({x,y,z:1.4,vx:Math.cos(a)*s,vy:Math.sin(a)*s,gravity:14,angle:a-Math.PI/2,
        life:.24+Math.random()*.22,size:2,stretch:2.4,spin:0,glow:1.4,color:(spore ? sporeColors : sparkColors)[i%2]});
    }
  }
  function flashImpact(x:number,y:number,strength:number) {
    impactFlash.position.set(x,y,1.46);
    impactFlash.material.color.setHex(0xffc777).lerp(sparkWhite,strength*.60);
    flashLife=flashDuration=.065+.075*strength;
    flashStrength=strength;
  }

  function swingSparks(x:number,y:number,dx:number,dy:number,material:number) {
    const {strength,colors}=sparksByMaterial[material];
    flashImpact(x,y,strength);
    const back=Math.atan2(-dy,-dx);
    const count=graphics.count(4+Math.round(strength*12));
    for(let i=0;i<count && bursts.length<fragments.instanceMatrix.count;i++) {
      const angle=back+(i/(count-1)-.5)*3.2+(Math.random()-.5)*.24;
      const speed=2.7+Math.random()*4.6;
      const vx=Math.cos(angle)*speed,vy=Math.sin(angle)*speed;
      bursts.push({x,y,z:1.43,vx,vy,color:colors[i%colors.length],
        angle:Math.atan2(-vx,vy),spin:0,gravity:8,life:.12+.09*strength+Math.random()*.15,
        size:.65+.50*strength+Math.random()*.36,stretch:2.4+1.8*strength+Math.random()*1.8,glow:strength});
    }
  }

  function drillSparks(x:number,y:number,dx:number,dy:number,material?:number) {
    const profile=material===undefined ? undefined : sparksByMaterial[material];
    const strength=profile?.strength ?? .5, colors=profile?.colors ?? sparkColors;
    const sparkCount=graphics.count(profile ? 3+Math.round(strength*6) : 5);
    if(profile) flashImpact(x,y,strength);
    for(let i=0;i<sparkCount+2 && bursts.length<fragments.instanceMatrix.count;i++) {
      const dust=i>=sparkCount;
      const speed=1.25+Math.random()*1.8;
      const spread=(1.8+Math.random()*3.8)*(i%2===0 ? -1 : 1);
      const vx=-dx*speed-dy*spread,vy=-dy*speed+dx*spread+.65;
      bursts.push({x,y,z:1.42,vx,vy,color:dust ? drillDust : colors[i%colors.length],
        angle:Math.atan2(-vx,vy),spin:0,gravity:dust ? 3 : 11,
        life:dust ? .31+Math.random()*.15 : .22+Math.random()*.10,
        size:dust ? 1.1 : .72+.60*strength,stretch:dust ? 1 : 2.4+1.8*strength,
        glow:!dust && profile ? strength : 0});
    }
  }

  function skidDust(x:number,y:number,angle:number,speed:number) {
    const strength=Math.abs(speed),direction=Math.sign(speed),slope=Math.tan(angle);
    for(let i=0;i<graphics.count(strength*.9) && puffs.length<smoke.instanceMatrix.count;i++) {
      const offset=(Math.random()-.5)*.12;
      const vx=-direction*(.7+Math.random()*1.5+strength*.26);
      puffs.push({x:x+offset,y:y+.11+offset*slope,z:1.28,vx,vy:vx*slope+.35+Math.random()*.95,
        age:0,life:.27+Math.random()*.21,size:.52+strength*.045+Math.random()*.4,color:skidDustColor});
    }
  }

  // Low puffs travel out from the foundations. No terrain fragments
  // or holes until the later shocks uncover the gallery.
  function stompDust(index:number){
    const count=graphics.count(8+index*4);
    for(const side of [-1,1]){
      for(let i=0;i<count && puffs.length<smoke.instanceMatrix.count;i++){
        const spread=(i+Math.random())/count;
        const x=142.25+side*(.45+spread*(2.15+.72*index));
        puffs.push({x,y:floorY+.04,z:1.28,vx:side*(.55+Math.random()*1.35),
          vy:.32+Math.random()*(.56+.12*index),age:0,life:.36+.07*index+Math.random()*.2,
          size:1.1+.2*index+Math.random()*.7,color:skidDustColor});
      }
    }
  }

  function snowPowder(x:number,y:number,speed:number) {
    const strength=Math.min(1,Math.abs(speed)/5),direction=Math.sign(speed),wind=game.wind*.07;
    for(let i=0;i<graphics.count(2+Math.floor(strength*3)) && puffs.length<smoke.instanceMatrix.count;i++) {
      puffs.push({x:x+(Math.random()-.5)*.24,y:y+.27+Math.random()*.11,z:1.55,
        vx:wind-direction*(.45+Math.random()*(.65+strength)),vy:.55+Math.random()*.85,
        age:0,life:.27+Math.random()*.24,size:.38+strength*.38+Math.random()*.22,color:snowPowderColor});
    }
    for(let i=0;i<graphics.count(3+Math.floor(strength*4)) && bursts.length<fragments.instanceMatrix.count;i++) {
      bursts.push({x:x+(Math.random()-.5)*.21,y:y+.31,z:1.57,
        vx:wind-direction*(.25+Math.random()*(1.55+strength)),vy:.85+Math.random()*(1.1+strength),
        color:snowGrainColor,gravity:8,stretch:.72,angle:Math.random()*Math.PI,size:.68+Math.random()*.46,
        life:.27+Math.random()*.16});
    }
    nextSnowPowder=time+.08;
  }

  function shakeOffSnow() {
    const wind=game.wind*.09,vx=game.player.linvel().x*.24;
    for(const patch of avatar.snowPatches) {
      if(!patch.visible) continue;
      patch.getWorldPosition(snowOrigin);
      const {x,y,z}=snowOrigin;
      for(let i=0;i<graphics.count(playerSnow*4) && bursts.length<fragments.instanceMatrix.count;i++) {
        const spread=(Math.random()-.5)*2;
        bursts.push({x:x+spread*.12,y:y+.025,z:z+.12,vx:vx+wind+spread*1.65,vy:.8+Math.random()*1.25,
          color:snowGrainColor,gravity:8,stretch:.72,angle:Math.random()*Math.PI,size:.45+Math.random()*.42,
          life:.28+Math.random()*.19});
      }
      if(playerSnow>.35 && puffs.length<smoke.instanceMatrix.count) {
        puffs.push({x,y:y+.05,z:z+.12,vx:vx+wind,vy:.50,age:0,life:.27,size:.37+playerSnow*.16,color:snowPowderColor});
      }
    }
    playerSnow=0;
  }

  function updatePuffs(dt:number) {
    smoke.count=0;
    for(let i=puffs.length-1;i>=0;i--) {
      const puff=puffs[i];
      puff.age+=dt;
      if(puff.age>=puff.life) {puffs.splice(i,1);continue;}
      puff.x+=puff.vx*dt;
      puff.y+=puff.vy*dt;
      const t=puff.age/puff.life;
      const size=puff.size*(.26+.54*t)*Math.min(1,(1-t)*4);
      transform.makeScale(size,size,1).setPosition(puff.x,puff.y,puff.z);
      smoke.setColorAt(smoke.count,puff.color);
      smoke.setMatrixAt(smoke.count++,transform);
    }
    smoke.visible=smoke.count>0;
    if(smoke.visible) {
      smoke.instanceMatrix.needsUpdate=true;
      smoke.instanceColor!.needsUpdate=true;
    }
  }

  function splash(x:number,y:number,cap:number,entering:boolean,vx:number,vy:number) {
    ripples.add(x,y,cap,time);
    const speed=Math.min(1,Math.hypot(vx,vy)/12);
    audio.playEffect(entering ? 'waterEnter' : 'waterExit',.35+.65*speed);
    sprayDrops(x,y,speed,vx,entering?9:6);
  }
  function sprayDrops(x:number,y:number,speed:number,vx:number,drops:number,tint?:T.Color){
    const count=graphics.count(drops);
    const mud=game.cave.swampAt(x,y-.12);
    const color=tint ?? (game.goldshaft && mud>.3 ? acidSpray : mud>0 ? splashColor.clone().lerp(game.surface && y<worldDepth ? caveMudColor : swampSplashColor,mud) : splashColor);
    for(let i=0;i<count && bursts.length<fragments.instanceMatrix.count;i++) {
      const spread=count===1 ? 0 : 2*i/(count-1)-1;
      bursts.push({x:x+spread*.15,y:y+.025,z:.64,color,gravity:10,stretch:1.55,
        angle:-spread*.7,vx:vx*.18+spread*(1.45+1.45*speed),
        vy:1.7+Math.random()*(1.15+1.6*speed),life:.34+Math.random()*.16});
    }
  }

  let focus=game.spawn.x+1, focusY=game.spawn.y+1.5, halfWidth=18, halfHeight=10;
  const peek=new CameraPeek();
  const reveal=new PuzzleReveal();
  const cooledBasins=new Set<number>();
  const gateFeedback=new GateFeedback();
  function checkFloatGate(){
    // Both reservoirs must have actually lifted the shutter above standing height.
    const clearance=meltBasin.floor-meltGate.bottom+1.75;
    if(gateFeedback.update(game.alpine!.gateRise,true,clearance)==='solved')audio.puzzle('solved',game.inWater);
  }
  function showResult(id:string,target:{x:number;y:number},kind:RevealKind='result'){
    if(game.dead || game.activeBoss || game.bossEnding || game.rewardReveal || introductions.current ||
      portalTravel || game.machinery.busy || game.zipline || game.goldshaft?.carts.riding)return false;
    if(kind==='result' && (!game.grounded || game.rolling || game.jetting || game.grapple.attached))return false;
    const center={x:camera.position.x,y:camera.position.y-CAMERA_LIFT};
    if(!reveal.start(id,target,kind,center,halfWidth,halfHeight))return false;
    clearToolInput();
    swing=queuedAim=undefined;
    return true;
  }
  function confirmResult(id:string,target:{x:number;y:number}){
    if(!showResult(id,target))audio.puzzle('solved',game.inWater);
  }
  function placeCamera(look=0) {
    let center=focus;
    if(opening()){
      const t=cottageTime!;
      const dive=mineReveal(t,graphics.settings.pans,true);
      const shake=graphics.settings.shake ? morningShake(t) : 0;
      const x=morningCamera(t,game.player.translation().x,halfWidth,graphics.settings.pans);
      const y=T.MathUtils.lerp(floorY+1.85-3.36*dive,focusY,ease(t,walkAt+.62,morningEnd));
      positionPixelCamera(camera,x+.08*shake*Math.cos(t*28),y+.155*shake);
      return;
    }
    if(homecoming() && graphics.settings.shake)look+=.09*shudder(trail!.elapsed-homeReply);
    if(game===cottagePreview?.game) center=cottageFocus();
    const terrainInset=Math.min(halfWidth+.5,game.cave.width/2);
    const left=chapter?.level.leftBoundary ?? .5;
    center=T.MathUtils.clamp(center,Math.min(halfWidth+left,game.cave.width/2),game.cave.width-terrainInset);
    if(!chapter?.outdoors) focusY=T.MathUtils.clamp(focusY,halfHeight+.75,game.cave.height-halfHeight-.75);
    const finale=game.expedition?.abyss;
    const foe=game.expedition?.active;
    const narrowFight=foe && (foe.demon || foe.king && !finale?.seated) && !finale?.busy;
    if(narrowFight){
      // Preserve room behind the hero while keeping the weapon in view.
      const hero=game.player.translation().x;
      const lead=T.MathUtils.clamp((foe.x-hero)*(foe.demon?.62:.54),-halfWidth*.62,halfWidth*.62);
      center=T.MathUtils.lerp(hero+lead,center,T.MathUtils.smoothstep(halfWidth,7,14));
    }
    const inDepths=finale && center>247 && center<354 && game.player.translation().y<12;
    const viewY=narrowFight && halfWidth<10 ? T.MathUtils.clamp(focusY+look,foe.demon?5:14.25,foe.demon?6.6:15.4) : focusY+look;
    const pitView=narrowFight ? T.MathUtils.lerp(5.1,6.6,T.MathUtils.smoothstep(halfWidth,7,14)) : 6.6;
    const floorView=inDepths ? T.MathUtils.lerp(pitView,viewY,T.MathUtils.smoothstep(game.player.translation().y,8,12)) : viewY;
    // Keep the demon's feet and the erupting floor clear of the mission HUD.
    const view=game.expedition?.city.frame(center,floorView,graphics.settings.pans) ?? tomb.frame(game,center,floorView,halfWidth);
    const entrance=introductions.current;
    if(entrance){
      const {focus,framing,progress,impact}=entrance;
      // Without decorative pans, cut to the same reveal and back.
      const weight=graphics.settings.pans ? framing : Number(progress>.15 && progress<.86);
      const shake=graphics.settings.shake ? .09*impact*Math.sin(entrance.age*76) : 0;
      const x=T.MathUtils.clamp(entrance.cameraX(halfWidth),halfWidth+left,game.cave.width-terrainInset);
      positionPixelCamera(camera,T.MathUtils.lerp(center,x,weight),T.MathUtils.lerp(floorView,focus.y,weight)+shake);
    }else if(chestScene){
      const {age,duration,claim}=chestScene;
      const pan=graphics.settings.pans ? T.MathUtils.smoothstep(age,0,.33)*(1-T.MathUtils.smoothstep(age,duration-.35,duration)) : 0;
      const x=(claim.x+game.player.translation().x)/2;
      positionPixelCamera(camera,T.MathUtils.lerp(center,x,pan),T.MathUtils.lerp(floorView,claim.y+.8,pan));
    }else if(game.rewardReveal){
      const {age,x,y,duration}=game.rewardReveal;
      const back=graphics.settings.pans ? T.MathUtils.smoothstep(age,duration-revealSeconds+.08,duration) : Number(age>duration-.1);
      positionPixelCamera(camera,T.MathUtils.lerp(x,center,back),T.MathUtils.lerp(y+.8,floorView,back));
    }else if(game.bossEnding){
      const {age,duration,point}=game.bossEnding;
      const back=game.bossEnding.hasDrop ? 0 : T.MathUtils.smoothstep(age,duration-.42,duration);
      const weight=graphics.settings.pans ? T.MathUtils.smoothstep(age,0,.42)*(1-back) : 0;
      const shake=graphics.settings.shake ? Math.max(0,1-Math.abs(age-burstAt)*4)*.13*Math.sin(age*81) : 0;
      positionPixelCamera(camera,T.MathUtils.lerp(center,point.x,weight),T.MathUtils.lerp(floorView,point.y+.8,weight)+shake);
    }else if(finale?.busy){
      const t=finale.age,pose=finale.apparition;
      const weight=T.MathUtils.smoothstep(t,0,.42)*(1-T.MathUtils.smoothstep(t,7.2,8.7));
      const shake=graphics.settings.shake ? Math.max(0,1-Math.abs(t-5.97)*2)*.24*Math.sin(t*74) : 0;
      const x=T.MathUtils.lerp(finale.origin,334,pose.jump)-T.MathUtils.smoothstep(t,6.45,7.4)*6;
      positionPixelCamera(camera,T.MathUtils.lerp(center,x,weight),T.MathUtils.lerp(floorView,15.6-8*pose.fall,weight)+shake);
    }else positionPixelCamera(camera,view?.x ?? center,view?.y ?? floorView);
  }
  const speaker=new T.Vector3();
  let screenWidth=0,screenHeight=0,bubbleWidth=0,bubbleHeight=0;
  let speechTop=Infinity;
  let keyNoticeDoor:Game['keyRequiredAt'];
  let keyNoticeUntil=0;
  function updateDialogue(dt:number,player:{x:number;y:number}) {
    if(game.expedition) {
      if(!hasStarted || opening() || menu.open || document.hidden || shop.dialog.open || chart.open)return '';
      expeditionVoice.character=dialogue.character;
      expeditionVoice.tick(dt);
      expeditionVoice.observeExpedition(game,player);
      return expeditionVoice.text;
    }
    if(game.dead || portalTravel?.phase==='depart') dialogue.dismiss();
    const playing=hasStarted && game===storyGame && !menu.open && !document.hidden && !portalTravel;
    let text='';
    if(playing && introTime===null) {
      dialogue.tick(dt);
      if(!game.dead && game.trial?.kind==='quarry' && game.key && game.ladders[1]) {
        const keyInView=Math.abs(game.key.x-camera.position.x)<halfWidth-1 &&
          Math.abs(game.key.y-(camera.position.y-CAMERA_LIFT))<halfHeight-1;
        dialogue.observeQuarry(player,game.ladders[1],keyInView,
          hintsChoice.checked && game.needsKey && !game.trial.lights.every(Boolean));
      }
      text=dialogue.text;
    }
    return text;
  }
  // Only the speaker's anchor is in world space. Text stays at the HUD's resolution.
  function drawSpeech(content:string|HTMLElement,x:number,y:number) {
    speechTop=Infinity;
    if(menu.open || !hasStarted || document.hidden || portalTravel) content='';
    if(content) {
      speaker.set(x,y,1).project(camera);
      if(Math.abs(speaker.x)>1 || Math.abs(speaker.y)>1) content='';
    }
    const thought=typeof content!=='string';
    const changed=thought ? speechBubble.firstChild!==content :
      speechBubble.firstElementChild!==null || speechBubble.textContent!==content;
    if(changed) {
      speechBubble.replaceChildren(...(content ? [content] : []));
      speechBubble.toggleAttribute('data-thought',thought);
      bubbleWidth=0;
    }
    if(!content) return;
    if(!bubbleWidth) {
      bubbleWidth=speechBubble.offsetWidth;
      bubbleHeight=speechBubble.offsetHeight;
    }
    const headX=Math.round((speaker.x+1)*screenWidth/2);
    const headY=Math.round((1-speaker.y)*screenHeight/2);
    const left=T.MathUtils.clamp(headX-Math.round(bubbleWidth/2),10,screenWidth-bubbleWidth-10);
    const top=Math.max(8,headY-bubbleHeight-17);
    speechTop=top;
    speechBubble.style.transform=`translate(${left}px,${top}px)`;
    speechBubble.style.setProperty('--tail',T.MathUtils.clamp(headX-left,12,bubbleWidth-12)+'px');
  }
  function cottageFocus(){return Math.min(COTTAGE_X+.8,game.spawn.x+halfWidth*.62);}
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    screenWidth=w;screenHeight=h;bubbleWidth=0;
    // Frame the whole family on narrow screens, then restore the normal scale in the cave.
    const view=resizePixelCamera(camera,w/h,game===cottagePreview?.game || game===storyGame && storySave?.chapter===0 ? 5.8 : 0);
    halfWidth=view.halfWidth;
    halfHeight=view.halfHeight;
    placeCamera();
    if(canvas.width!==view.width || canvas.height!==view.height)
      renderer.setDrawingBufferSize(view.width,view.height,1);
  }
  new ResizeObserver(resize).observe(canvas);resize();

  // Measure only when the HUD changes. Keep the notice in a stable slot while
  // the camera moves, switching sides only if the player needs the space.
  const mission=stage.querySelector<HTMLElement>('.mission')!;
  const hud=[stage.querySelector('header')!,stage.querySelector('.vitals')!,gearPanel,shop.hud,mission,stage.querySelector('.touch')!];
  let noticeHeight=0,upperSlot=0,lowerSlot=0,playerY=0,belowPlayer=false;
  function placeNotice() {
    if(!noticeHeight) return;
    const clearance=1.2*screenHeight/(2*halfHeight)+8;
    const above=Math.min(playerY-clearance,speechTop-8);
    const below=playerY+clearance;
    if(lowerSlot<below) belowPlayer=false;
    else if(upperSlot+noticeHeight>above) belowPlayer=true;
    let top=belowPlayer ? lowerSlot : upperSlot;
    // On short screens, prioritize keeping the hero visible over HUD spacing.
    if(upperSlot+noticeHeight>playerY-clearance && lowerSlot<below) {
      top=playerY>screenHeight/2 ? 4 : screenHeight-noticeHeight-4;
    }
    const position=Math.round(top)+'px';
    if(status.style.top!==position) status.style.top=position;
  }
  const noticeLayout=new ResizeObserver(()=>{
    // Reserve only the height required for the current hint, split or boss bar.
    const height=mission.offsetHeight;
    const inset=height ? height+7+'px' : '0px';
    if(stage.style.getPropertyValue('--panel-space')!==inset)stage.style.setProperty('--panel-space',inset);
    noticeHeight=status.offsetHeight;
    if(!noticeHeight) { belowPlayer=false;return; }
    const margin=(screenWidth-status.offsetWidth)/2;
    upperSlot=8;
    lowerSlot=screenHeight-noticeHeight-8;
    for(const element of hud) {
      const rect=element.getBoundingClientRect();
      if(!rect.height || rect.right<margin-8 || rect.left>screenWidth-margin+8) continue;
      if(rect.top+rect.bottom<screenHeight) upperSlot=Math.max(upperSlot,rect.bottom+8);
      else lowerSlot=Math.min(lowerSlot,rect.top-noticeHeight-8);
    }
    placeNotice();
  });
  for(const element of [stage,status,...hud]) noticeLayout.observe(element);

  const held=new Set<string>(),raycaster=new T.Raycaster();
  const clearTouch=bindTouchControls(stage,controlsLocked,keyDown,code=>held.delete(code));
  const useKeys=['KeyE','ControlLeft','ControlRight'];
  const pointer=new T.Vector2(),hit=new T.Vector3(),facePlane=new T.Plane(new T.Vector3(0,0,1),-.66);
  let showAimTiles=false;
  let aimSetting:AimPreference='auto';
  try { aimSetting=aimPreference(localStorage.getItem(AIM_MODE_STORAGE)); } catch { /* Storage is optional. */ }
  let aimMode=activeAim(aimSetting,'keyboard');
  let pointerKnown=false,pressed=false,seenRevision=-1,flowFrame=0,time=0,last=0,acc=0,lastPhase=-1,messageUntil=0;
  let mouseJetHeld=false;
  let drillMouseMoved=false;
  let nextDrillSparks=0,nextDrillSmoke=0,nextBitClang=0,drillSpinUntil=0;
  let waterFlowVolume=0,lavaFlowVolume=0,sandVolume=0;
  let nextSkidDust=0,nextSnowPowder=0,nextWetDrip=0;
  const footPlanted=[false,false];
  let nextFootstep=0,nextBrake=0,nextWeakHit=0,nextSputter=0;
  let lastDownTap=-Infinity,crouchBlend=0,hipAdjustment=0,spinTuck=0;
  let tool:Tool='hands', drillTap=false,handPressHandled=false,keyPressHandled=false;
  let pendingEquip:Equipment|null=null;
  const digHints=new DigHints();
  const rollHint=new RollHint();
  let swing:{target:ToolTarget|null;aim:Aim;facing:number;angle:number;tick:number;strikeTick:number;throwing:boolean;blocked:boolean;rebound?:boolean} | undefined;
  let hitStop=0;
  let playingEnding:Game['bossEnding'];
  let queuedAim:Aim|undefined;
  function padHeld(mask:number) { return usingPad && !controlsLocked() && !!(pad.held&mask); }
  function itemUseHeld() { return !game.zipline && (padHeld(Pad.use) || pressed || useKeys.some(code=>held.has(code))); }
  function jetHeld() { return padHeld(Pad.jet) || held.has('KeyF') || mouseJetHeld; }
  function jumping() { return padHeld(Pad.jump) || held.has('Space'); }
  const watchingEscape=()=>game===storyGame && (trail?.watchingRaft || trail?.watchingSphinx);
  const chasing=()=>game===storyGame && storySave?.chapter===0 && introTime!==null;
  function controlsLocked() { return !hasStarted || !!chestScene || watchingEscape() || opening() || homecoming() || !!introductions.current || !!game.bossEnding || !!game.rewardReveal || !!game.expedition?.abyss.busy || !!game.expedition?.city.busy || !!game.expedition?.tomb.busy || game.machinery.busy || !!game.trial?.hoistPreview || !!lift || shaft.dialog.open || shop.dialog.open || chart.open || menu.open || !!reveal.current || portalTravel!==null || (chapter!==null && introTime!==null && !chasing()); }
  function clearToolInput() {
    pad.consume(Pad.use);
    pressed=drillTap=keyPressHandled=false;
    for(const code of useKeys) held.delete(code);
  }
  function downHeld() {
    return held.has('KeyS')||held.has('ArrowDown');
  }
  function verticalMovement() {
    if(usingPad) return controlsLocked() ? 0 : pad.y;
    return Number(held.has('KeyW')||held.has('ArrowUp'))-Number(downHeld());
  }
  function horizontalMovement() {
    if(opening())return morningWalk(cottageTime!,game.player.translation().x,game.owned.has('shovel'));
    if(usingPad) return controlsLocked() ? 0 : pad.x;
    const axis=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
    return stridePreview?.walk ? axis*.4 : axis;
  }
  function mouseDirection(p:{x:number;y:number}) {
    if(!pointerKnown) return undefined;
    raycaster.setFromCamera(pointer,camera);
    if(!raycaster.ray.intersectPlane(facePlane,hit)) return undefined;
    const x=hit.x-p.x,y=hit.y-p.y,length=Math.hypot(x,y);
    return length>.001 ? {x:x/length,y:y/length} : undefined;
  }
  function readToolAim(p=game.player.translation(),axis=horizontalMovement(),vertical=verticalMovement()):Aim {
    if(usingPad) return pad.aim && !controlsLocked() && resultsPanel.hidden ?
      {direction:pad.aim,keyboard:false} : toolAim('keyboard',axis,vertical && pad.vertical,game.facing,false);
    const pointerAim=aimMode==='mouse' ? mouseDirection(p) : undefined;
    return toolAim(aimMode,axis,vertical,game.facing,held.has('AltLeft') || held.has('AltRight'),pointerAim);
  }
  function updateAimHints() {
    const mouse=aimMode==='mouse';
    mineAim.value=aimSetting;
    refreshNotice();
    updateHookTip();
    for(const row of menu.querySelectorAll<HTMLElement>('[data-control-hint]')) {
      const {autoHint,mouseHint,controlHint}=row.dataset;
      renderHint(row,aimSetting==='auto' && autoHint ? autoHint : mouse && mouseHint ? mouseHint : controlHint!,aimMode);
    }
    renderHint(fuel.querySelector('label')!,'Jet Pack (F or Fly)',hintInput());
  }
  mineAim.onchange=()=>{
    lastPhase=-1;
    aimSetting=aimPreference(mineAim.value);
    aimMode=activeAim(aimSetting,aimMode);
    try { localStorage.setItem(AIM_MODE_STORAGE,aimSetting); } catch { /* Storage is optional. */ }
    swing=queuedAim=undefined;
    idleAnimation.cancel();
    mouseJetHeld=false;
    clearToolInput();
    updateAimHints();
  };
  updateAimHints();
  function updateCondition(button:HTMLButtonElement,kind:MiningTool){
    const value=game.goldshaft && !button.disabled ? game.goldshaft.condition(kind) : undefined;
    if(value===undefined){
      if(button.hasAttribute('data-condition')){
        delete button.dataset.condition;
        button.style.removeProperty('--condition');
        button.setAttribute('aria-label',upgrades[kind].name);
      }
      return '';
    }
    const text=value ? value+'% durability' : kind==='drill' ? 'Broken' : 'Dull · Half speed';
    if(button.style.getPropertyValue('--condition')!==value+'%'){
      button.dataset.condition=!value ? 'empty' : value<=20 ? 'low' : value<=50 ? 'used' : 'good';
      button.style.setProperty('--condition',value+'%');
      button.setAttribute('aria-label',upgrades[kind].name+' · '+text);
    }
    return ' · '+text;
  }
  function updateMiningHud() {
    const pickTip=(pickaxeButton.disabled ? 'Find the pickaxe pickup to unlock' : 'Pickaxe (3) · Best on rock and hard materials')+updateCondition(pickaxeButton,'pickaxe');
    const shovelTip=(shovelButton.disabled ? 'Find the shovel pickup to unlock' : 'Shovel (2) · Digs grass, dirt, sand, clay, snow, and gravel')+updateCondition(shovelButton,'shovel');
    if(pickaxeButton.dataset.tip!==pickTip)pickaxeButton.dataset.tip=pickTip;
    if(shovelButton.dataset.tip!==shovelTip)shovelButton.dataset.tip=shovelTip;
    const condition=updateCondition(drillButton,'drill');
    if(drillButton.disabled) return;
    const percent=game.drillHeatFraction*100;
    const heat=String(game.drillCoolingDown ? Math.ceil(percent) : Math.floor(percent));
    if(drillHeatMeter.getAttribute('aria-valuenow')!==heat) {
      drillHeatMeter.setAttribute('aria-valuenow',heat);
      drillHeatMeter.style.setProperty('--heat-fill',`${heat}%`);
    }
    const title=(game.drillCoolingDown ? `Drill cooling down · ${heat}% heat remaining` : `Drill (5) · Heat ${heat}%`)+condition;
    if(drillButton.dataset.tip!==title) drillButton.dataset.tip=title;
  }
  let neighbours:ReturnType<typeof adjacentTools>;
  function updateToolHud() {
    const belt:Tool[]=[];
    for(const button of toolButtons) {
      const kind=button.dataset.tool as Tool;
      button.disabled=kind!=='hands' && !game.owned.has(kind);
      if(!button.disabled)belt.push(kind);
      if(usesAmmo(kind)){
        button.hidden=button.disabled;
        button.dataset.ammo=String(game.ammo[kind]);
        button.setAttribute('aria-label',upgrades[kind].name+' · '+game.ammo[kind]+' of '+game.maxAmmo[kind]+' remaining');
      }
      button.setAttribute('aria-pressed',String(kind===tool));
    }
    neighbours=adjacentTools(belt,tool);
    if(touch)playerHud.previewTools(neighbours);
    for(const button of touchGear) button.hidden=!game.owned.has(button.dataset.gear as Upgrade);
    fuel.hidden=!game.owned.has('jet');
    for(const kind of abilities)pickupSlots[kind].hidden=!game.owned.has(kind);
    drillButton.toggleAttribute('data-cooling',game.drillCoolingDown);
    drillHeatMeter.hidden=drillButton.disabled;
    if(drillButton.disabled) drillButton.dataset.tip='Find the Drill pickup to unlock';
    updateHookTip();
    updateMiningHud();
    updateToolAction();
  }
  function updateHookTip() {
    const limits=game.maxAmmo;
    for(const kind of ['bow','bombs'] as const)pickupSlots[kind].dataset.tip=upgrades[kind].name+' · '+game.ammo[kind]+'/'+limits[kind]+' · '+pickupHint(kind,hintInput());
    grappleButton.dataset.tip=grappleButton.disabled ? 'Find the grappling hook pickup to unlock' :
      'Grappling hook (4) · '+pickupHint('grapple',hintInput())+' · Up Down Reel';
  }
  function castleResultHint(){
    if(game.crateOnPlate)return 'The grille is up. Head right to the portal.';
    const device=game.machinery.devices[0];
    if(!device?.latched)return;
    switch(device.id){
      case 'bell':if(!game.castle?.doors[0]?.taken)return 'Cross the bridge to the guarded key.';break;
      case 'gallery':return 'Cross the raised deck. Jump the last break beyond the chains.';
      case 'bars':return 'Go through the grille and climb the eastern ladder.';
      case 'chapel':return 'Drop through the broken floor. Take the far ladder out of the crypt.';
      case 'bookcase':return 'Go through the passage behind the bookshelf.';
      case 'chute':return 'Cross the cooled stone and clear the foundry guard.';
    }
  }
  function machineHint(){
    const hit=game.machinery.nearby(game);
    const use=usingPad?'RT':touch?'Tap Use':aimMode==='mouse'?'Left-click':'E';
    if(game.expedition?.city.nearby(game))return use+' · Open the drain';
    if(!hit)return;
    if(hit.m.id==='bowRack')return use+' · Unlock bow rack';
    if(hit.m.id==='sarcophagus')return use+' · Open the sarcophagus';
    if(hit.m.id==='coal')return use+(hit.s===hit.m.deck?' · Pull chain':' · Call lift');
    if(hit.m.id==='toolGate')return hit.m.latched ? 'Door open · '+use+' to push back in' : use+' · Pull lever out';
    return use+' · '+(hit.m.control==='lever'?'Throw lever':hit.m.control==='button'?'Push button':'Pull piston');
  }
  function updateToolAction() {
    const station=game.goldshaft?.station(game);
    const site=game.goldshaft?.surfaceSite(game);
    const action=game.powder?.carried ? game.powder.carried.dynamite ? 'Plant' : 'Drop' :
      game.expedition?.purse.near(game) ? 'Trade' :
      station!==undefined ? 'Lift' :
      game.goldshaft?.trade.nearby(game) ? 'Talk' :
      game.goldshaft?.carts.nearby(game) ? (game.goldshaft.carts.riding ? 'Exit' : 'Ride') :
      game.guardianChest() ? 'Open' :
      site==='board' ? 'Read' : site==='cottage' ? 'Enter' : site==='smith' ? 'Smith' :
      game.goldshaft?.atAnvil(game) ? 'Repair' :
      game.goldshaft?.stall(game) && game.grounded ? 'Buy' :
      game.expedition?.city.nearby(game) || game.machinery.nearby(game) ? 'Use' : game.keyTarget() ? 'Unlock' :
      tool==='hands' ? game.crates.carried ? 'Drop' : game.holdingSnowball ? 'Throw' : 'Use' :
      tool==='drill' ? game.goldshaft?.drillBroken ? 'Broken' : game.drillCoolingDown ? 'Cooling…' : 'Drill' :
      tool==='bow' ? 'Shoot' : tool==='bombs' ? 'Throw' :
      tool==='grapple' ? game.grapple.deployed ? 'Release' : 'Hook' : 'Dig';
    playerHud.tool(tool,action);
  }
  function dropCrate() {
    const dropped=game.crates.drop(game.player,game.facing);
    if(dropped) {
      updateToolHud();
      status.textContent='';
      messageUntil=0;
    }
    else {
      status.textContent='There’s no room to put the crate down.';
      messageUntil=time+1.6;
    }
    return dropped;
  }
  function selectTool(next:Tool) {
    if(next===tool) return true;
    if(next!=='hands' && !game.owned.has(next)) return false;
    if(game.crates.carried && !dropCrate()) return false;
    game.powder?.release(game.player.translation(),{x:game.facing,y:0},false);
    game.grapple.release();
    idleAnimation.cancel();
    pendingEquip=null;
    tool=next;swing=queuedAim=undefined;
    digHints.clear();
    drillSpinUntil=nextDrillSmoke=0;
    clearToolInput();
    updateToolHud();
    if(game===storyGame) saveStory();
    return true;
  }
  for(const button of toolButtons) button.onclick=()=>{
    if(!controlsLocked()) selectTool(button.dataset.tool as Tool);
  };
  let wheelDistance=0,lastWheel=-Infinity;
  function cycleTool(direction:number) {
    if(neighbours)selectTool(direction<0 ? neighbours.previous : neighbours.next);
  }
  stage.addEventListener('wheel',e=>{
    if(controlsLocked() || e.composedPath().includes(resultsScroll) ||
      e.ctrlKey || e.metaKey || !e.deltaY || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
    e.preventDefault();
    const direction=Math.sign(e.deltaY);
    if(e.timeStamp-lastWheel>160 || wheelDistance*direction<0) wheelDistance=0;
    lastWheel=e.timeStamp;
    wheelDistance+=e.deltaMode===WheelEvent.DOM_DELTA_PIXEL ? e.deltaY : direction*WHEEL_STEP;
    if(Math.abs(wheelDistance)<WHEEL_STEP) return;
    wheelDistance=0;
    cycleTool(direction);
  },{passive:false});
  function activateGame(next:Game,nextChapter:StoryChapter|null,keepDirection=false) {
    feedback.reset(next.goldshaft);
    rollHint.reset();
    stage.toggleAttribute('data-goldshaft',!!next.goldshaft);
    if(game.goldshaft && !next.goldshaft)fuel.removeAttribute('title');
    clearMovement(keepDirection);
    digHints.clear();
    playingEnding=undefined;portalTravel=null;playerWarp.reset();arrivalBlink.mesh.visible=false;hitStop=0;
    scenery.reset(nextChapter,storyVisuals.portal,next===connected.game ? connected.level : undefined);
    rockSurface.setChapter(nextChapter,!!next.surface);
    const marsh=nextChapter?.environment==='swamp';
    ripples.projected.value=nextChapter?.environment==='island' || marsh;
    swampSplashColor.setHex(marsh || next.surface ? 0x92e587 : 0xb69769);
    audio.clearEffects();
    equippedTools.set(game,tool);
    if(game!==next && (game===connected.game || game===mineGame))saveWorld();
    if(next.expedition)next.expedition.tomb.play=audio.playEffect.bind(audio);
    if(next.expedition)next.expedition.onPortalPower=linked=>{
      audio.playEffect('latch',.72);
      audio.puzzle(linked?'solved':'progress');
    };
    if(game!==next){
      introductions.current=undefined;
      bossCard.hidden=true;
    }
    game=next;chapter=nextChapter;cooledTiles.length=0;oilAudible=false;
    const doorCleared=()=>audio.puzzle('solved',game.inWater);
    if(game.keyDoor)game.keyDoor.onClear=doorCleared;
    if(game.expedition)game.expedition.shrineDoor.onClear=doorCleared;
    for(const door of game.castle?.doors ?? [])door.onClear=doorCleared;
    for(const {door} of game.expedition?.shortcuts ?? [])door.onClear=doorCleared;
    game.cave.onCooled=i=>cooledTiles.push(i);
    progressTrack.style.display=game.surface || game.goldshaft ? 'none' : '';
    if(jungleView) jungleView.group.visible=false;
    if(hallView) hallView.group.visible=false;
    machines?.dispose();
    machines=mechanismArt(scene,game,texture);
    if(game.keyDoor && !keyDoorView) {
      keyDoorView=keyDoorArt();
      scene.add(keyDoorView.group);
    }
    if(keyDoorView) keyDoorView.group.visible=!!game.keyDoor;
    if(game.castle) {
      const id=game.castle.upper?.map.id ?? 0;
      hallView=halls.get(id);
      if(!hallView) {
        hallView=castleArt(game.castle.upper);
        halls.set(id,hallView);
        scene.add(hallView.group);
      }
      hallView.group.visible=true;
    }
    if(game.jungle) {
      const {plan}=game.jungle;
      jungleView=jungleViews.get(plan.id);
      if(!jungleView) {
        jungleView=jungleArt(plan);
        jungleViews.set(plan.id,jungleView);
        scene.add(jungleView.group);
      }
      jungleView.group.visible=true;
    }
    views.bind(game.monsters);
    spiderWebs.bind(activeMonsterViews.find(({monster})=>monster===game.webSpider)?.view.group);
    rafts.set(game.driftwood);
    playerSnow=0;
    storyVisuals.lostGear.clear();
    packTheft.root.visible=false;
    // Use the authored rock for the rear wall, since mining changes only the foreground.
    weather.activate(chapter?.level.mountain,chapter?.level.layout.solid);
    stage.toggleAttribute('data-mountain',chapter?.mountain!==undefined);
    audio.setUnderwater(game.isHeadUnderwater());
    stage.toggleAttribute('data-menu-preview',game===cottagePreview?.game);
    stage.toggleAttribute('data-story',!!chapter);
    priorPosition=game.player.translation();priorFoot=game.footOffset;
    game.onShatter=shatterTile;
    if(game.powder)game.powder.onIgnite=p=>{
      const gain=blastGain(p);
      if(gain)audio.demolition.ignite(gain,game.cave.isWaterAt(p.x,p.y));
    };
    if(game.sarcophagi)game.sarcophagi.onSound=({x},sound)=>{
      const pan=T.MathUtils.clamp((x-game.player.translation().x)/7,-.7,.7);
      audio.playEnemy({sound,pan,rate:sound==='rattle'?.68:.88,strength:1.55,submerged:game.inWater});
    };
    game.onCarBell=car=>playWorldEffect('hookHit',car,.55);
    if(game.goldshaft)game.goldshaft.corruption.onWake=({x})=>{
      const pan=T.MathUtils.clamp((x-game.player.translation().x)/7,-.7,.7);
      audio.playEnemy({sound:'breath',strength:1.9,rate:.65,pan,submerged:false});
    };
    if(game.goldshaft)game.goldshaft.echoes.onSound=({x},cue)=>{
      const pan=T.MathUtils.clamp((x-game.player.translation().x)/7,-.7,.7);
      if(cue==='knock'){audio.shellKnock(pan);return;}
      const sound=cue==='answer'?'rumble':cue==='song'?'chime':cue==='snap'?'squelch':'rattle';
      audio.playEnemy({sound,pan,rate:cue==='answer' ? .52 : cue==='snap'?1.1:.76,strength:1.9,submerged:false});
    };
    if(game.goldshaft)game.goldshaft.tremors.onCue=({x,y},kind,cue)=>{
      if(cue==='warning' || cue==='break'){
        const pan=T.MathUtils.clamp((x-game.player.translation().x)/6,-.7,.7);
        audio.playEnemy({sound:'rumble',strength:cue==='warning'?1.7:2.5,rate:.64,pan,submerged:game.inWater});
        if(cue==='break'){
          playWorldEffect('landHard',{x,y},.85);
          if(kind!=='ore')playWorldEffect(kind==='water'?'waterEnter':'steamHiss',{x,y},.85);
        }
      }else if(bursts.length<fragments.instanceMatrix.count){
        const color=kind==='water'?coldDripColor:kind==='lava'?sparkColors[1]:debrisColor;
        bursts.push({x,y,z:1.05,color,gravity:14,vx:Math.random()-.5,vy:.6,
          life:.55,angle:0,stretch:kind==='water'?2:1,glow:kind==='lava'?1:0});
      }
    };
    if(game.goldshaft)game.goldshaft.carts.onCollapse=(x,y,width,cart)=>{
      playWorldEffect('landHard',{x,y},cart?1:.7);
      burst(x,y,'wood');
      for(let i=0;i<width && bursts.length<fragments.instanceMatrix.count;i++){
        bursts.push({x:x-width/2+i+.5,y,z:1.15,color:sparkWhite,gravity:20,
          vx:Math.random()-.5,vy:Math.random(),angle:Math.PI/2,spin:(Math.random()-.5)*8,
          stretch:7,size:1.25,life:.55});
      }
    };
    game.rewards.inView=p=>Math.abs(p.x-camera.position.x)<halfWidth+2 &&
      Math.abs(p.y-camera.position.y+CAMERA_LIFT)<halfHeight+2;
    game.rewards.onAmmo=(p,kind)=>{
      const origin=new T.Vector3(p.x,p.y,1.42).project(camera);
      updateToolHud();
      pickupEffects.flyToSlot(kind,pickupSlots[kind],(origin.x+1)*screenWidth/2,(1-origin.y)*screenHeight/2);
      playWorldEffect('plateClick',p,.8);
    };
    game.rewards.onTorch=p=>{
      const origin=new T.Vector3(p.x,p.y,1.42).project(camera);
      if(!torchButton.hidden){
        pickupEffects.flyToSlot('relic',torchButton,(origin.x+1)*screenWidth/2,(1-origin.y)*screenHeight/2,{flightMs:500});
      }else if(game.expedition){
        showStatus('Torches · '+game.expedition.torchStock+'/'+game.expedition.torchCapacity);
        messageUntil=time+1.15;
      }
      playWorldEffect('plateClick',p,.65);
    };
    game.rewards.onBossCoins=p=>{
      pickupEffects.queueGold({x:p.x,y:p.y-(game.goldshaft?.offset ?? 0)},'boss');
      audio.playEffect('coinSpill',.7,game.inWater,{rate:1.13});
    };
    game.rewards.onChestGold=(p,source)=>{
      if(source==='chest')return chestOpening(p);
      pickupEffects.queueGold(p,source);
    };
    function chestOpening(p:{x:number;y:number}){
      audio.playEffect('latch',1,game.inWater);
      audio.playEffect('gateCreak',.43,game.inWater,{rate:1.35,delay:.13});
      glints(p.x,p.y,24);
      flashImpact(p.x,p.y,.9);
    }
    if(game.goldshaft)game.goldshaft.onTreasure=(p,gem,source,site)=>{
      if(source){
        if(source==='chest')return chestOpening(p);
        audio.playEffect('coinSpill',.76,game.inWater,{rate:1.2});
        glints(p.x,p.y,10);
        if(site){
          if(site.kind==='mine'){
            audio.playEffect('chain',.72,game.inWater);
            confirmResult(site.id,{x:site.hoist.x,y:(site.hoist.bottom+site.hoist.top)/2});
          }else{
            audio.playEffect(site.kind==='forge'?'hammer':'waterEnter',.68,game.inWater);
            audio.puzzle('solved',game.inWater);
          }
        }
        if(source!=='bag'){
          // Goldshaft can shift its terrain window again before rendering.
          pickupEffects.queueGold({x:p.x,y:p.y-game.goldshaft!.offset},source);
          return;
        }
      }else audio.mineral(gem!==0,game.inWater);
      const origin=new T.Vector3(p.x,p.y,1.42).project(camera);
      const {sprite,glow}=mineArt.treasureIcon(gem);
      pickupEffects.flyToSlot('ore',shop.goldBalance,(origin.x+1)*screenWidth/2,(1-origin.y)*screenHeight/2,{sprite,glow});
    };
    let nextHealSound=0;
    game.rewards.onHeal=(p,slot,permanent)=>{
      if(permanent){
        showHearts(game.hearts,game.hearts,game.maxHearts);
        if(game===storyGame)saveStory();
      }
      const origin=new T.Vector3(p.x,p.y,1.42).project(camera);
      pickupEffects.flyToSlot(permanent ? 'container' : 'life',heartSlot(slot,game.maxHearts),(origin.x+1)*screenWidth/2,(1-origin.y)*screenHeight/2,
        {sprite:life.icon,flightMs:chestScene?.heartFlightMs});
      // Several half-hearts can arrive on the same frame.
      if(permanent || time>=nextHealSound){
        audio.heal(game.inWater);
        nextHealSound=time+.13;
      }
    };
    game.onMonsterHit=(monster,weapon)=>{
      const strength=weapon==='snowball' || weapon==='grapple' ? .64 : weapon==='drill' ? .82 : 1;
      const point=monster.damageCentersFrom(game.player.translation().x)[0];
      playCombatEffect(monster,weapon==='pickaxe' ? 'enemyThump' : 'enemySlap',point,strength);
      if(monster.hasWeakSpot && time>=nextWeakHit){
        nextWeakHit=time+.16;
        audio.playEffect('gemTap',1,game.inWater,{rate:.82});
        glints(point.x,point.y,10,true);
        flashImpact(point.x,point.y,.9);
        hitStop=Math.max(hitStop,2);
      }
    };
    for(const mesh of sections.values()){terrain.remove(mesh);mesh.geometry.dispose();}
    peek.reset();shadowMix=undefined;
    sections.clear();focusY=game.player.translation().y+1.5;
    reveal.reset();
    gateFeedback.update(0,false);
    cooledBasins.clear();
    seenRevision=-1;lastPhase=-1;focus=game.player.translation().x+1;pressed=mouseJetHeld=drillMouseMoved=pointerKnown=false;
    for(const visual of crateMeshes.values()) removeCrateVisual(visual);
    crateMeshes.clear();
    for(const marker of markers.values()) marker.visible=false;
    lavaTint.visible=false;
    bursts.length=0;waterSurfaces=[];waterStreams=[];lavaStreams=[];waterDrops=[];lavaDrops=[];
    pouring=false;
    nextPourSound=waterRush=lavaRush=nextRing=nextSpray=nextSplash=nextBubble=nextSteamHiss=nextDrownCue=nextDrillSparks=flashLife=0;
    waterFlowVolume=lavaFlowVolume=sandVolume=0;
    ripples.clear();bubbles.clear();pickupEffects.clear();endLift();chestScene=undefined;
    jetpack.nozzle.visible=false;
    jetSparks=0;
    trailDistance=0;
    hookImpactTime=-Infinity;
    puffs.length=0;drillSpinUntil=nextDrillSmoke=nextSkidDust=nextSnowPowder=nextWetDrip=0;
    footPlanted.fill(false);
    nextFootstep=nextBrake=nextWeakHit=nextSputter=nextBitClang=0;
    lastDownTap=-Infinity;crouchBlend=hipAdjustment=spinTuck=0;
    landedAt=-Infinity;
    looking=false;
    walkCycle.reset();
    idleAnimation.cancel();
    if(chapter) {
      stage.toggleAttribute('data-outdoors',!!chapter.outdoors);
      storyVisuals.root.visible=true;
    } else {
      stage.removeAttribute('data-outdoors');
      storyVisuals.root.visible=false;
    }
    dungeonLights.visible=!chapter && !game.surface && !game.goldshaft;
    const remembered=equippedTools.get(game);
    const startingTools=[chapter?.preferredTool,'pickaxe','shovel','grapple','drill'] as const;
    tool=remembered==='hands' || remembered && game.owned.has(remembered) ? remembered :
      startingTools.find(kind=>kind!==undefined && game.owned.has(kind)) ?? 'hands';
    swing=queuedAim=undefined;drillTap=handPressHandled=false;pendingEquip=null;wheelDistance=0;updateToolHud();
    splitUntil=0;mapResult.hidden=true;
    updateIntroUi();updateHud();updateResults();updateHints();
    messageUntil=0;status.textContent='';resize();
    if(chasing())focus=cottageFocus();
    updateSceneAudio();
    if(!menu.open) canvas.focus({preventScroll:true});
  }
  function updateSceneAudio() {
    if(!hasStarted) return;
    if(game.duel && !game.surface) audio.setScene(game.duel.throne!=='won' ? 'cave' : 'woodland');
    else if(game.weather.kind==='thunderstorm') audio.setScene('rain');
    else if(game.castle) audio.setScene(introTime!==null ? 'raid' : 'cave');
    else if(game.surface) audio.setScene(game.player.translation().y>82+worldDepth ? 'woodland' : 'cave');
    else if(!chapter?.outdoors || chapter.mountain!==undefined) audio.setScene('cave');
    else if(introTime!==null && introTime>=INTRO_QUIET_SECONDS) {
      audio.setScene('raid');
      audio.preloadRaid();
    }
    else {
      audio.setScene('woodland');
      if(introTime!==null || game.river?.escapeRaft) audio.preloadRaid();
    }
  }
  function updateAudioPause() { audio.setPaused(menu.open || shop.dialog.open || chart.open || document.hidden); }
  function captureStoryGear(continuingMap=true) {
    if(!storySave || game!==storyGame) return;
    storySave.camp=game.campSave;
    if(game.storyBossHearts.size)storySave.bossHearts=[...game.storyBossHearts];
    if(game.hasSeamHeart)storySave.seamHeart=true;
    storySave.gear=game.dead || continuingMap && !!game.camp ? [...game.checkpointProgress.gear] : [...game.owned];
    if(continuingMap && !game.camp && !game.dead && game.stolenPickup) storySave.gear.push(game.stolenPickup.kind);
    storySave.equippedTool=tool==='hands' || storySave.gear.includes(tool) ? tool : 'hands';
  }
  function saveStory() {
    if(!storySave || standalone || debug || replayReturn) return;
    if(storySave.chapter===LAST_CHAPTER && roster.unlock('wayfarer'))refreshCharacters();
    captureStoryGear();
    lastSavedElapsedMs=storySave.elapsedMs;
    try { localStorage.setItem(STORY_STORAGE,JSON.stringify(storySave)); } catch { /* Storage is optional. */ }
  }
  function showAtlas(id=storySave?.chapter ?? 0,detail=false,result?:LevelRecord,fromRegion?:number) {
    confirmingStoryRestart=false;
    updateMenu();
    atlas.show(storySave,mapHero(dialogue.character),id,detail,result,fromRegion);
  }
  const inStoryZone=()=>hasStarted && game===storyGame && !!storySave && hasZoneMap(storySave.chapter);
  atlasButton.onclick=()=>{audio.playMenu('select');showAtlas(storySave?.chapter,inStoryZone());};

  function visitChapter(id:number) {
    const action=chapterAction(storySave,id,debug);
    if(action==='Unreached') return;
    if(action==='Start' || action==='Continue') {playButton.click();return;}
    // Reconstruct gear from the campaign up to this point, never from a later save.
    replayMaps??=debugMaps();
    const fresh=debugStart(replayMaps.find(map=>map.id===(bonusById(id)?.source ?? id))!);
    fresh.chapter=id;
    if(!debug) {
      // Park the live simulation, including dug terrain, cutscenes and the split timer.
      const parked={game,chapter,storyGame,storyMap,storySave,trail,dialogue,hasStarted,
        introTime,portalGlimpseTime,portalTravel,lastSavedElapsedMs};
      replayReturn=()=>{
        const replay=storyGame!;
        parked.dialogue.character=dialogue.character;
        ({storyGame,storyMap,storySave,trail,dialogue,hasStarted,introTime,portalGlimpseTime,lastSavedElapsedMs}=parked);
        if(hasStarted) activateGame(parked.game,parked.chapter);
        else showStartScene();
        portalTravel=parked.portalTravel;
        replay.dispose();
      };
      storyGame=undefined;
      dialogue=new HeroDialogue();
      dialogue.character=parked.dialogue.character;
    }
    hasStarted=true;
    enterStory(fresh);
    closeMenu();
  }
  function leaveReplay(finished=false) {
    const {chapter:id,elapsedMs,bonusPoints,records}=storySave!;
    const result=finished ? rateLevel(id,elapsedMs,bonusPoints) : undefined;
    const restore=replayReturn!;
    replayReturn=undefined;
    restore();
    // A replay can clear a source stage and then enter its hidden room.
    // Transfer just the records, keeping the parked campaign and its gear.
    if(storySave){
      if(bonusById(id) && chapterAction(storySave,id)==='Unreached')
        (storySave.discovered??=[]).push(id);
      for(const [key,clear] of Object.entries({...records,[id]:result})){
        const level=Number(key);
        if(!clear)continue;
        storySave.records=recordClear(storySave,level,clear);
        if(chapterAction(storySave,level)==='Play') (storySave.sideTimes??={})[level]=clear.ms;
      }
      saveStory();
    }
    openMenu();
    showAtlas(id,true,result);
  }
  function enterStory(save:StorySave,arriving=false) {
    clearIntroCaption();
    if(trailPreview) save={...newStorySave(),chapter:trailPreview.id,introSeen:true};
    storySave=save;
    trail=new FamilyTrail(save);
    if(save.chapter===0)chase=new CottageChase();
    introTime=hasStoryIntro(save.chapter) && !save.introSeen ? (save.chapter===0 ? INTRO_QUIET_SECONDS : 0) : null;
    portalGlimpseTime=null;
    const previous=storyGame;
    storyMap=standalone && !trailPreview && !castlePreview ? emberdeepLevel(sceneName) : storyChapter(save.chapter,save.gear,introTime!==null);
    if(standalone && storyMap.level.wizard && location.hash==='#duel') {
      storyMap.level.spawn={x:KEEP.west-2,y:KEEP.floor+.81};
      storyMap.level.patrols=[];
    }
    storyGame=new Game(undefined,storyMap.level);
    storyGame.rewards.onScore=(kind,p)=>{
      const points=awards[kind];
      save.bonusPoints=(save.bonusPoints ?? 0)+points;
      const origin=new T.Vector3(p.x,p.y+.85,1).project(camera);
      if(Math.abs(origin.x)>1 || Math.abs(origin.y)>1)return;
      const tag=document.createElement('span');
      tag.className='score-pop';
      tag.textContent='+'+points;
      tag.style.left=(origin.x+1)*50+'%';
      tag.style.top=(1-origin.y)*50+'%';
      stage.append(tag);
      tag.animate([{transform:'translate(-50%,-50%)'},{opacity:1,offset:.55},
        {transform:'translate(-50%,-180%)',opacity:0}],750).onfinish=()=>tag.remove();
    };
    if(save.camp)storyGame.resumeCamp(save.camp);
    storyGame.restoreStoryHearts(save.bossHearts,save.seamHeart);
    storyGame.weather=new Weather(storyMap,save);
    const sealGear=arriving && save.chapter===ENTRY.id && previous?.owned.size;
    dialogue.enter(save.chapter,!sealGear && save.elapsedMs===0 && (introTime!==null || !hasStoryIntro(save.chapter)));
    demoCleared=false;
    if(standalone || save.chapter===0) storyGame.facing=1;
    if(save.equippedTool) equippedTools.set(storyGame,save.equippedTool);
    activateGame(storyGame,storyMap,arriving && !!portalTravel?.keepDirection);
    if(sealGear)storyVisuals.lostGear.start(storyGame.player.translation(),previous.owned);
    const loss=setbacks.get(save.chapter);
    if(loss?.message && !save.elapsedMs && previous && loss.items.some(item=>previous.owned.has(item))) {
      status.textContent=loss.message;messageUntil=time+3.8;
      if(save.chapter===27 || save.chapter===28){
        const p=storyGame.player.translation();
        storyVisuals.lostGear.start(p,loss.items.filter(item=>previous.owned.has(item)));
        if(save.chapter===28){
          splash(p.x-1,p.y-.5,1,true,12,-9);
          burst(p.x+.5,p.y,'steam');
        }else{
          burst(p.x,p.y,'steam');glints(p.x,p.y);
          playWorldEffect('drillOverheat',p,.62);
        }
      }
    }
    saveStory();
    previous?.dispose();
  }
  function playMine(replace=false){
    const previous=mineGame;
    if(!mineGame || replace){
      const save=replace ? undefined : mineStore?.save;
      let seed=save?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
      if(replace && seed===(previous?.goldshaft?.seed ?? mineStore?.save?.seed))seed=(seed+1)>>>0;
      const mine=new Goldshaft(seed,save,save ? mineStore?.cuts : undefined,save ? mineStore?.chart : undefined);
      if(replace){
        const old=previous?.goldshaft ?? (mineStore?.save && new Goldshaft(mineStore.save.seed,mineStore.save));
        if(old)mine.lodge.previous=old.lodge.records(old);
      }
      mineGame=new Game(mine.seed,mine.level(save));
      if(save){
        mineGame.hearts=save.hearts;mineGame.fuel=save.fuel;
        mineGame.oxygen=save.oxygen ?? mineGame.maxOxygen;
        mineGame.suitHeat=save.suitHeat ?? 0;
      }
    }
    if(game!==mineGame || !hasStarted)activateGame(mineGame,null);
    if(replace)previous?.dispose();
  }
  function playExpedition(restart=false) {
    const previous=connected.game;
    if(restart || !previous) {
      expeditionVoice=new HeroDialogue();
      connected.elapsed=0;
      skipMorning=false;
      const saved=restart ? undefined : store?.save;
      try {
        Object.assign(connected,resumeWorld(connected.seed,saved));
        cottageTime=!saved || saved.cottageIntro ? 0 : null;
        if(saved) {
          connected.elapsed=saved.elapsed;
          equippedTools.set(connected.game!,saved.tool);
        }
      } catch(error) {
        if(!saved)throw error;
        storageFailed=true;
        Object.assign(connected,resumeWorld(connected.seed));
        cottageTime=0;
      }
      if(store)store.save=undefined;
      savedRevision=-1;
    }
    if(game!==connected.game || !hasStarted) activateGame(connected.game!,null);
    if(restart){previous?.dispose();saveWorld();}
  }
  function reset() {
    if(rehearsal){location.reload();return;}
    if(game.goldshaft){openMenu();return;}
    if(picker && storySave) {picker.restart(storySave.chapter);return;}
    if(standalone) {
      const wing=castlePreview && ((!demoCleared && chapter?.level.upper?.map) || castlePreview);
      enterStory(wing ? {...newStorySave(),chapter:wing.id,introSeen:wing!==THRONE,equippedTool:null} : emberdeepSave(sceneName));
      return;
    }
    if(game===storyGame && storySave) {
      captureStoryGear();
      enterStory({...storySave,camp:undefined,elapsedMs:0,bonusPoints:0,familySeen:undefined});
    }
    else if(game.expedition && !debug)replaceWorld('restart');
  }
  function showStartScene() {
    if(hasStarted) return;
    if(selectedMode==='goldshaft'){playMine();return;}
    if(selectedMode!=='story') {
      playExpedition();
      return;
    }
    if(!cottagePreview) {
      const map={...storyChapter(0),portal:null};
      cottagePreview={game:new Game(undefined,map.level),chapter:map};
      cottagePreview.game.facing=1;
    }
    if(game!==cottagePreview.game) activateGame(cottagePreview.game,cottagePreview.chapter);
  }
  function updateMenu() {
    objectiveHints.checked=objectives[standalone?'story':selectedMode];
    for(const row of menu.querySelectorAll<HTMLElement>('[data-field-controls]'))
      row.hidden=selectedMode==='story' || standalone;
    mineAim.parentElement!.hidden=touch || usingPad;
    atlasButton.hidden=standalone || selectedMode!=='story' || !!replayReturn;
    atlasButton.textContent=inStoryZone() ? 'Zone map' : 'World map';
    document.querySelector<HTMLElement>('#game-mode')!.hidden=!!replayReturn;
    padRestart.hidden=!hasStarted || standalone || !!picker || !chapter || selectedMode!=='story' || storySave?.chapter===LAST_CHAPTER;
    padNew.textContent=confirmWorld==='new' ? 'Replace world' : 'New world';
    padNew.hidden=rehearsal || !hasStarted || !game.expedition || selectedMode!=='expedition';
    if(rehearsal){
      document.querySelector<HTMLElement>('#game-mode')!.hidden=true;
      modeSummary.textContent=guardianPreview==='echo-king' ? 'The Echo King · Jump the slam and duck the sapphire bolts. Temporary preview.' :
        guardianPreview==='choir' ? 'The Choir Below · Watch the masks and the furnace. Temporary preview.' :
        guardianPreview==='sentries' ? 'Vault Sentries · Jump the charge and the bell wave. Duck a high thrust. Temporary preview.' :
        guardianPreview==='locksmith' ? 'Royal Locksmith · Dodge the keys and strike the glowing keyhole. Preview with all three runes.' :
        guardianPreview==='bellwing' ? 'The Bellwing · Jump the ice, duck the talons and strike the glowing bell. Temporary preview.' :
        guardianPreview==='scarab' ? 'Sun Scarab · Strike the furnace when the shell opens. Temporary preview.' :
        guardianPreview==='orchid' ? 'Orchid Viper · Strike the venom gland when it glows. Temporary preview.' : shipPreview ?
        'The Silent Bell · The crew vanished years ago. Someone still rings the bell. Preview progress is temporary.' : ironPreview ?
        'Iron Centipede · The old boring engine still patrols the mine. Strike its glowing joints. Preview progress is temporary.' :
        'The Old King’s Tomb · Walk left to try the floor vault. Preview progress is temporary.';
      playButton.textContent=hasStarted?'Continue':guardianPreview==='echo-king'?'Face the King':guardianPreview==='choir'?'Enter the abyss':guardianPreview==='sentries'?'Enter the vault':guardianPreview==='locksmith'?'Enter the gallery':guardianPreview==='bellwing'?'Climb the summit':guardianPreview==='orchid'?'Enter the shrine':shipPreview?'Board the ship':ironPreview?'Enter the mine':'Enter the tomb';
      restartGameButton.hidden=true;
      return;
    }
    if(replayReturn) {
      modeSummary.textContent='Replaying '+chapter!.name+'. Your story is paused.';
      playButton.textContent='Continue';
      restartGameButton.hidden=false;
      restartGameButton.textContent=restartGameButton.title='Leave replay';
      return;
    }
    if(picker) {
      playButton.hidden=restartGameButton.hidden=!hasStarted;
      playButton.textContent='Continue';
      restartGameButton.title='Restart the current map';
      modeSummary.textContent=hasStarted ? 'Playing '+chapter!.name+' · Select a map to start fresh.' :
        'Select a map to play. Your story save stays untouched.';
      return;
    }
    if(standalone) {
      document.querySelector('#menu-title')!.textContent=environment ? chapter!.name : 'Emberdeep';
      modeSummary.textContent=demoCleared && castlePreview ? 'The dungeon stair is open. The king escaped below.' :
        demoCleared ? chapter!.name+' cleared in '+formatMapTime(storySave!.elapsedMs) :
        'Choose your character';
      playButton.textContent=demoCleared ? 'Play Again' : hasStarted ? 'Continue' :
        sceneName==='start' ? 'Begin story' : 'Start';
      restartGameButton.hidden=!hasStarted || demoCleared;
      restartGameButton.title='Restart Emberdeep';
      const link=document.querySelector<HTMLAnchorElement>('#emberdeep-link')!;
      link.hidden=false;
      link.href=location.pathname;
      link.textContent='Back to Basalt Hollow';
      return;
    }
    for(const button of modeButtons) button.setAttribute('aria-pressed',String(button.dataset.mode===selectedMode));
    restartGameButton.textContent=confirmingStoryRestart ? 'Restart Story' : 'Restart';
    if(selectedMode==='story' && !confirmingStoryRestart) restartGameButton.textContent='Restart story';
    if(selectedMode==='goldshaft'){
      playButton.textContent=mineStarted ? 'Continue' : 'Start';
      restartGameButton.hidden=!mineStarted;
      restartGameButton.title='Generate a fresh Goldshaft mine';
      restartGameButton.textContent=confirmWorld ? 'Replace mine' : 'New mine';
      modeSummary.textContent=confirmWorld ? 'Erase the mine, gold and gear? Personal records stay. Continue cancels.' :
         (mineStarted ? 'Continue your mine or choose New mine to generate another.' : 'The Endless Deep · Mine gold, upgrade your gear and follow the knocking far below the kingdom.')+(mineError?' Session only.':'');
    }else if(selectedMode!=='story') {
      playButton.textContent=connected.started ? 'Continue' : 'Start';
      restartGameButton.hidden=!connected.started;
      restartGameButton.title='Restart Expedition in the same world';
      if(confirmWorld) {
        modeSummary.textContent='Replace your saved world and lose your gear, map and excavations? Continue cancels.';
        restartGameButton.textContent=confirmWorld==='restart' ? 'Erase and restart' : 'Replace world';
        padNew.hidden=true;
        return;
      }
      modeSummary.textContent='The Forgotten Kingdom · A tremor opened the old mine. Find the six seals and uncover what lies beneath the castle.';
    } else {
      const rescued=storySave?.chapter===LAST_CHAPTER;
      playButton.textContent=rescued ? 'Play Again' : storySave ? 'Continue' : 'Start';
      restartGameButton.hidden=!storySave || rescued;
      restartGameButton.title='Restart Story from the cottage';
      if(rescued && storySave) {
        const result=storyResults(storySave);
        const timeLabel=result.complete ? 'Final time' : 'Recorded time';
        modeSummary.textContent='Your family is safe at the cottage.'+
          (result.splits.length ? ` ${timeLabel} ${formatMapTime(result.total)}.` : '');
      } else {
        modeSummary.textContent=storySave?.chapter ? `Continue from ${storyChapterName(storySave.chapter)}.` :
          'The Hollow Crown · The king’s wizard took your family. Follow the portals and bring them home.';
      }
      if(confirmingStoryRestart) modeSummary.textContent='Restart Story from the cottage and replace your saved chapter?';
    }
  }
  function dismissTitle(){
    firstPlay.hidden=true;
    stage.removeAttribute('data-first-play');
  }
  function beginChase(){
    if(firstPlay.hidden || firstPlay.inert)return;
    firstPlay.inert=true;
    stage.removeAttribute('data-first-play');
    firstPlay.animate([{opacity:1},{opacity:0}],240).onfinish=dismissTitle;
    playButton.click();
  }
  document.querySelector<HTMLButtonElement>('#play-story')!.onclick=beginChase;
  document.querySelector<HTMLButtonElement>('#more-modes')!.onclick=openMenu;
  // Start before the touch handler captures the first held direction or jump.
  stage.addEventListener('pointerdown',e=>{
    if(firstPlay.inert || firstPlay.hidden || !(e.target instanceof Element))return;
    if(e.target.closest('.touch'))beginChase();
    else if(e.target===canvas && e.button===0){
      e.stopPropagation();
      beginChase();
    }
  },true);
  function openMenu() {
    dismissTitle();
    if(shaft.dialog.open || shop.dialog.open || chart.open)return;
    saveWorld();
    if(menu.open) return;
    if(hasStarted) audio.playMenu('select');
    if(game===storyGame) saveStory();
    // Closing a preview with Escape resumes the active game.
    if(hasStarted && !picker && !standalone){
      selectedMode=game.goldshaft ? 'goldshaft' : game===connected.game ? 'expedition' : 'story';
    }
    clearInput();clearIntroCaption();updateMenu();menu.showModal();
    picker?.show(hasStarted ? storySave?.chapter ?? null : undefined);
    if(usingPad) padMenu.initial();
    else if(picker && !hasStarted) {
      if(!matchMedia('(pointer: coarse)').matches) picker.search.focus();
    } else playButton.focus();
    updateAudioPause();
  }
  function closeMenu(cue:'confirm'|'select'='confirm') {
    if(demoCleared) return;
    audio.playMenu(cue);
    confirmingStoryRestart=false;
    cottagePreview?.game.dispose();cottagePreview=undefined;
    confirmWorld=undefined;menu.close();clearInput();canvas.focus({preventScroll:true});
    audio.unlock();
    updateSceneAudio();
    audio.preloadEffects();
    if(opening())audio.preloadMorning();
    updateAudioPause();
  }
  for(const button of modeButtons) button.onclick=()=>{
    audio.playMenu('select');
    confirmWorld=undefined;
    selectedMode=readGameMode(button.dataset.mode!);
    confirmingStoryRestart=false;
    try { if(!rehearsal)localStorage.setItem(MODE_STORAGE,selectedMode); } catch { /* Storage is optional. */ }
    showStartScene();
    updateMenu();
  };
  playButton.onclick=()=>{
    if(picker) {
      if(hasStarted) closeMenu();
      else picker.startFirst();
      return;
    }
    if(standalone) {
      hasStarted=true;
      if(demoCleared) reset();
      closeMenu();
      return;
    }
    hasStarted=true;
    if(selectedMode==='goldshaft'){
      playMine();
      if(!mineStarted){mineStarted=true;saveMine(true);}
    }else if(selectedMode!=='story') {
      connected.started=true;
      playExpedition();
    } else if(!storySave || storySave.chapter===LAST_CHAPTER) enterStory(newStorySave());
    else if(!storyGame) enterStory(storySave);
    else if(game!==storyGame) activateGame(storyGame,storyMap!);
    closeMenu();
  };
  restartGameButton.onclick=()=>{
    if(replayReturn) {leaveReplay();return;}
    if(picker) {reset();return;}
    if(standalone) {reset();closeMenu();return;}
    if(selectedMode==='goldshaft'){
      if(!confirmWorld){confirmWorld='new';updateMenu();playButton.focus();return;}
      hasStarted=true;playMine(true);saveMine(true);closeMenu();return;
    }
    if(selectedMode==='expedition'){replaceWorld(confirmWorld ?? 'restart');return;}
    if(storySave && (usingPad || storySave.chapter>0) && !confirmingStoryRestart) {
      audio.playMenu('select');
      confirmingStoryRestart=true;updateMenu();playButton.focus();
      return;
    }
    hasStarted=true;
    enterStory(newStorySave());
  };
  padRestart.onclick=()=>{reset();closeMenu();};
  padNew.onclick=()=>{if(game.expedition && !debug)replaceWorld('new');};
  document.querySelector<HTMLButtonElement>('#game-menu-button')!.onclick=openMenu;
  menu.addEventListener('cancel',e=>{e.preventDefault();if(hasStarted) closeMenu('select');});
  function updateIntroUi() {
    const playing=opening() || !!chapter && introTime!==null;
    stage.toggleAttribute('data-chase',chasing());
    stage.toggleAttribute('data-intro',playing && !chasing() || !!homecoming());
    skipIntroButton.hidden=!playing || opening() && skipMorning;
    expeditionTitle.hidden=true;
  }
  function clearIntroCaption() {
    currentIntroLine=undefined;storySpeech.textContent='';
  }
  function takeStoryGear() {
    if(!storySave || storySave.introSeen) return;
    game.owned.clear();
    game.rememberCheckpoint();
    tool='hands';pendingEquip=null;updateToolHud();
    storySave.introSeen=true;saveStory();
  }
  function finishIntro() {
    if(game.expedition?.city.busy){
      game.expedition.city.finish(game);
      skipIntroButton.hidden=true;
      skipIntroButton.lastChild!.textContent=' Skip intro';
      audio.puzzle('solved');
      clearInput();
      return;
    }
    if(opening()){
      // Skip the establishing shots. Walk the last few steps so the
      // shovel, HUD and checkpoint still use the ordinary pickup path.
      skipMorning=true;
      cottageTime=Math.max(walkAt,cottageTime!);
      expeditionTitle.hidden=true;
      skipIntroButton.hidden=true;
      clearInput();
      return;
    }
    if(introTime===null || game!==storyGame || !storySave) return;
    if(storySave.chapter===JUNGLE_CHAPTER) {
      // The pack was set aside at the world transition. Never clear the other tools.
      storySave.introSeen=true;
      dialogue.say('monkeyTheft');
      saveStory();
    } else if(storySave.chapter===THRONE.id || storySave.chapter===FROSTFANG_CHAPTER) {
      if(storySave.chapter===FROSTFANG_CHAPTER) {
        storySave.frostfangIntroSeen=true;
        if(introTime<frostfangIntroSeconds) {
          game.storySled?.park();
          storySave.familySeen=true;
        }
        focusY=game.player.translation().y+1.5;
      }
      storySave.introSeen=true;
      focus=game.player.translation().x+1;
      saveStory();
    } else takeStoryGear();
    const wasChasing=chasing();
    introTime=null;clearIntroCaption();updateIntroUi();
    if(!wasChasing)clearInput();
    updateSceneAudio();
  }
  skipIntroButton.onclick=finishIntro;
  function playCutsceneWarps(previous:number,current:number,starts:readonly number[],strength:number) {
    for(const start of starts) if(previous<start && current>=start) audio.playEffect('portalWarp',strength);
  }
  const spellColors=[0x963eff,0xdf79ff,0xffddff].map(c=>new T.Color(c));
  function spellDust(x:number,y:number,vx:number,count:number,spread:number){
    for(let i=0;i<graphics.count(count) && bursts.length<fragments.instanceMatrix.count;i++){
      bursts.push({x,y,z:1.55,color:spellColors[i%3],glow:.85,
        vx:vx*(.55+Math.random()),vy:(Math.random()-.45)*spread,gravity:.8,
        life:.25+Math.random()*.25,size:1+Math.random()*.65,stretch:1.4,angle:Math.PI/4});
    }
  }
  function cottageSpell(){
    const {x,y}=game.player.translation();
    if(introTime===null){
      // Short-lived sparks travel ahead of the miner even when the portal is off screen.
      if(x<30 && time>=nextSpark){
        nextSpark=time+.095;
        spellDust(x+1.3,SURFACE_Y+.95+.35*Math.sin(time*5),5,5,1.8);
      }
      return;
    }
    const t=introTime-INTRO_QUIET_SECONDS;
    if(chase.step(game,t)){
      spellDust(x+.42,y,-4,36,9);
      playWorldEffect('portalBlink',{x,y},.85);
    }
    if(t<7.25 && time>=nextSpark){
      nextSpark=time+.045;
      if(t<spellHit){
        const cast=T.MathUtils.smoothstep(t,.31,spellHit);
        spellDust(T.MathUtils.lerp(wizardX(t)-1.4,x+.3,cast),
          T.MathUtils.lerp(SURFACE_Y+2.35+wizardHover(t),y,cast),-1.4,6,2);
        return;
      }
      const front=gustX(t);
      spellDust(front+1.25,SURFACE_Y+1+.64*Math.sin(t*13),-1.4,4,2.6);
      if(x>front-1)spellDust(front+1.3,y,-1.7,3,3);
    }
  }
  let nextSpark=0;
  function updateIntro(dt:number) {
    if(opening()){
      if(!hasStarted || menu.open || document.hidden || !dt)return;
      const before=cottageTime!,t=cottageTime=before+dt;
      knockBeats(before,t,stomps,index=>{
        audio.stomp(index);
        stompDust(index);
        if(index===0)storySpeech.textContent='Heavy footsteps shake the cottage. Birds scatter and dust rises from the ground.';
      });
      if(before<helpAt && t>=helpAt){
        audio.childCry(t-helpAt);
        storySpeech.textContent='The child cries “Help!”';
      }
      knockBeats(before,t,tremors,index=>{
        audio.tremor(index);
        storySpeech.textContent=['The ground trembles under the cottage.','Dirt breaks away, exposing a tunnel.','The mine collapses into dust. A ladder leads down.'][index];
        for(const side of [-1,1])skidDust([142.6,145,shaftX][index]+side,floorY,0,side*(index+2));
      });
      if(before<collapseAt-.6 && t>=collapseAt-.6)audio.playEffect('gateCreak',.68);
      if(before<collapseAt && t>=collapseAt)audio.playEffect('woodThud');
      const show=!skipMorning && t>titleAt && t<walkAt+.43;
      expeditionTitle.hidden=!show;
      if(show)expeditionTitle.style.opacity=String(ease(t,titleAt,titleAt+.32)*(1-ease(t,walkAt-.05,walkAt+.43)));
      if(t>=morningEnd || skipMorning && game.owned.has('shovel')){
        cottageTime=null;
        clearIntroCaption();updateIntroUi();clearInput();saveWorld();
      }
      return;
    }
    if(!chapter || introTime===null || !hasStarted || menu.open || document.hidden || portalTravel) return;
    const previous=introTime;
    introTime+=dt;
    if(storySave?.chapter===JUNGLE_CHAPTER) {
      if(previous<theft.land && introTime>=theft.land)audio.playEffect('landSoft',.65);
      if(previous<theft.grab && introTime>=theft.grab)audio.playEffect('hookHit',.55);
      if(previous<theft.ignite && introTime>=theft.ignite){
        audio.playEnemy({sound:'chatter',strength:2,rate:1.04,pan:-.1,submerged:false});
        storySpeech.textContent='A monkey steals your jet pack and flies into the canopy.';
      }
      if(introTime>=theft.end)finishIntro();
      return;
    }
    if(storySave?.chapter===FROSTFANG_CHAPTER) {
      game.storySled?.playIntro(game.physics,introTime);
      if(previous<sledArrival && introTime>=sledArrival)audio.playEffect('landSoft',.65);
      if(introTime>=frostfangIntroSeconds) {finishIntro();return;}
      if(introTime>=sledLaunch-.25)storySpeech.textContent='The trolls take your family down the slope.';
      return;
    }
    if(storySave?.chapter===THRONE.id) {
      if(previous<3.6 && introTime>=3.6) audio.playEffect('hookHit');
      if(previous<5.4 && introTime>=5.4) audio.playEffect('landHard');
      if(introTime>=COURT_SECONDS) { finishIntro();return; }
      const line=introTime<1.8 ? 'The wizard presents your family to the usurper king.' :
        introTime<3.6 ? 'The king orders his two black knights to take them to the dungeon.' :
        introTime<5.4 ? 'The lift descends into a bottomless shaft.' : 'The only stairway down is locked. Find the key above.';
      if(storySpeech.textContent!==line) storySpeech.textContent=line;
      return;
    }
    if(storySave?.chapter===FIRST_MOUNTAIN_CHAPTER) {
      if(previous<MOUNTAIN_SLIP_START && introTime>=MOUNTAIN_SLIP_START) {
        game.player.setLinvel({x:7,y:0},true);
      }
      if(previous<MOUNTAIN_GEAR_LOSS && introTime>=MOUNTAIN_GEAR_LOSS) {
        storyVisuals.lostGear.start(game.player.translation(),game.owned);
        takeStoryGear();
        audio.playEffect('landSoft',.75);
        storySpeech.textContent='You slip on the ice and lose your gear down the mountainside.';
      }
      if(introTime>=MOUNTAIN_INTRO_SECONDS) finishIntro();
      return;
    }
    if(storySave?.chapter===AMBUSH_CHAPTER) {
      if(previous<AMBUSH_SPELL_SECONDS && introTime>=AMBUSH_SPELL_SECONDS) {
        audio.playEffect('wizardTap');
        takeStoryGear();
      }
      if(previous<AMBUSH_LAUGH_SECONDS && introTime>=AMBUSH_LAUGH_SECONDS) audio.playEffect('wizardLaugh');
      if(introTime>=AMBUSH_SECONDS) { finishIntro();return; }
      playCutsceneWarps(previous,introTime,AMBUSH_WARP_TIMES,.40);
      const caption=introTime>=AMBUSH_LAUGH_SECONDS ? 'The wizard laughs “Mohahahaha!”' :
        introTime>=AMBUSH_SPELL_SECONDS ? 'The wizard’s spell takes all your gear.' : 'The wizard raises his staff. The trolls block the passage.';
      if(storySpeech.textContent!==caption) storySpeech.textContent=caption;
      return;
    }
    if(introTime>=INTRO_SECONDS) { finishIntro();return; }
    playCutsceneWarps(previous-INTRO_QUIET_SECONDS,introTime-INTRO_QUIET_SECONDS,COTTAGE_WARP_TIMES,.36);
    if(previous<INTRO_QUIET_SECONDS && introTime>=INTRO_QUIET_SECONDS) updateSceneAudio();
    const trollCue=INTRO_QUIET_SECONDS+.68;
    if(previous<trollCue && introTime>=trollCue) audio.playVoice('trolls',introTime-trollCue);
    const line=introLineAt(introTime);
    if(line && previous<INTRO_QUIET_SECONDS+line.start) {
      const voice=line.speaker==='wizard' ? 'wizard' : line.speaker==='wife' ? 'help' : line.text==='Dad!' ? 'dad' : 'mum';
      audio.playVoice(voice,introTime-INTRO_QUIET_SECONDS-line.start);
    }
    if(line===currentIntroLine) return;
    currentIntroLine=line;
    storySpeech.textContent=line ? line.speaker==='wizard' ? `The wizard laughs “${line.text}”` :
      line.speaker==='wife' ? `A troll grabs your tool bag. Your wife cries “${line.text}”` : `Your child cries “${line.text}”` : '';
  }
  function hookAscent(y:number) {
    const lesson=chapter?.movementLesson;
    return lesson?.ability==='grapple' && (game.grapple.attached || y>=lesson.cue.y);
  }
  function portalReady() {
    return !!chapter && !!storySave && !game.trailLocked && (!game.castle?.upper || game.castle.doors.every(d=>d.lift===1)) &&
      storyPortalReady(storySave.chapter,storySave.introSeen,game.cave.cooled,game.duel?.familySafe,game.yeti?.boss.hearts===0);
  }
  function useRelicPortal(){
    const link=game.expedition?.usePortal(game);
    if(!link)return false;
    portalTravel={phase:'depart',elapsed:0,link};
    clearInput();swing=undefined;pointerKnown=false;
    playWorldEffect('portalWarp',game.player.translation());
    return true;
  }
  function followPortal(dt:number) {
    if(menu.open || document.hidden)return;
    if(portalTravel?.link){
      portalTravel.elapsed+=dt;
      if(portalTravel.phase==='depart' && portalTravel.elapsed>=PORTAL_DEPARTURE_SECONDS){
        if(!game.crossPortal(portalTravel.link)){portalTravel=null;return;}
        priorPosition=game.player.translation();priorFoot=game.footOffset;
        walkCycle.reset();crouchBlend=hipAdjustment=spinTuck=0;
        portalTravel.phase='arrive';portalTravel.elapsed=0;
        playWorldEffect('portalBlink',priorPosition);
      }else if(portalTravel.phase==='arrive' && portalTravel.elapsed>=PORTAL_ARRIVAL_SECONDS)portalTravel=null;
      return;
    }
    if(!chapter || !storySave)return;
    if(portalTravel) {
      portalTravel.elapsed+=dt;
      if(portalTravel.phase==='depart' && portalTravel.elapsed>=PORTAL_DEPARTURE_SECONDS) {
        if(standalone && (!castlePreview || storySave.chapter===THRONE.id)) {
          portalTravel=null;
          demoCleared=true;
          openMenu();
          return;
        }
        const secret=portalTravel.secret;
        if(replayReturn && !secret) {leaveReplay(true);return;}
        captureStoryGear(false);
        const next=completeStoryMap(storySave,secret);
        if(!next) {portalTravel=null;return;}
        const fromRegion=worldTransition(storySave.chapter,next.chapter);
        const clear=rateLevel(storySave.chapter,storySave.elapsedMs,storySave.bonusPoints);
        const split=secret ? 'Bonus · '+storyChapterName(next.chapter) : chapter.name;
        const keepDirection=portalTravel.keepDirection;
        enterStory(next,true);
        portalTravel={phase:'arrive',elapsed:0,keepDirection};
        playWorldEffect('portalBlink');
        if(next.chapter!==LAST_CHAPTER) {
          mapResult.replaceChildren(starStrip(clear.stars),split+' · '+formatMapTime(clear.ms)+' · '+clear.score+' pts');
          mapResult.hidden=false;splitUntil=time+3.6;
        }
        if(!debug && !standalone && fromRegion!==undefined) {
          openMenu();showAtlas(next.chapter,false,undefined,fromRegion);
        }
      } else if(portalTravel.phase==='arrive' && portalTravel.elapsed>=PORTAL_ARRIVAL_SECONDS) {
        portalTravel=null;
      }
      return;
    }
    if(!chapter.portal || game.dead) return;
    const p=game.player.translation();
    const secret=atSecretPortal(chapter,p);
    if(!secret && (!portalReady() || !atStoryPortal(chapter,p))) return;
    if(chapter.portalEscape?.kind==='pack' && !chapter.portalEscape.family && (portalGlimpseTime ?? 0)<PORTAL_PACK_SECONDS) return;
    // The Burrow opens onto a flat runway to the pickaxe. The Sluice
    // starts near a drop, so resume normal input resets after this portal.
    portalTravel={phase:'depart',elapsed:0,secret,keepDirection:storySave.chapter===0};
    game.cleanseStatusEffects();
    clearInput(portalTravel.keepDirection);swing=undefined;pointerKnown=false;
    game.grapple.release();
    playWorldEffect('portalWarp',p);
  }
  function updatePortalGlimpse(dt:number,player:{x:number;y:number}) {
    if(menu.open || document.hidden || game.dead || !chapter?.portalEscape || !chapter.portal) return;
    const pack=chapter.portalEscape.kind==='pack';
    const captives=chapter.portalEscape.kind==='pack' && chapter.portalEscape.family;
    const duration=pack ? PORTAL_PACK_SECONDS : PORTAL_GLIMPSE_SECONDS;
    if(portalGlimpseTime!==null) {
      if(portalGlimpseTime<duration) {
        const previous=portalGlimpseTime;
        portalGlimpseTime=captives ? familyEscapeTime(previous,dt,chapter.portal.x-player.x) :
          Math.min(duration,portalGlimpseTime+dt);
        for(const start of pack ? PACK_WARP_TIMES : GLIMPSE_WARP_TIMES) {
          if(previous<start && portalGlimpseTime>=start) playWorldEffect('portalWarp',chapter.portal,.55);
        }
        if(portalGlimpseTime===duration) {
          storySpeech.textContent='';
          dialogue.say(pack && !captives ? 'pursuit' : 'glimpse');
        }
      }
      return;
    }
    if(chapter.portalEscape.kind==='pack') {
      if(!portalPackInView(chapter.portal,camera.position.x,camera.position.y-CAMERA_LIFT,halfWidth,halfHeight)) return;
      if(chapter.portalEscape.family) {
        storySpeech.textContent='The trolls carry your family through the portal.';
      } else {
        playWorldEffect('wizardLaugh',chapter.portal);
        playWorldEffect('trollGrunt',chapter.portal,.4);
        storySpeech.textContent='The wizard laughs and follows the trolls through the portal.';
      }
    } else {
      if(player.x<chapter.portalEscape.afterX) return;
      portalScreen.set(chapter.portal.x,chapter.portal.y,.86).project(camera);
      if(Math.abs(portalScreen.x)>=.94 || Math.abs(portalScreen.y)>=.95) return;
      storySpeech.textContent='A troll carrying your child slips through the portal.';
    }
    portalGlimpseTime=0;
  }
  const keys=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyG',...useKeys,
    'ShiftLeft','ShiftRight','AltLeft','AltRight','KeyF',...Object.keys(toolKeys)];
  function terrainTool():DigTool {
    return tool==='hands' || tool==='shovel' ? tool : 'pickaxe';
  }
  function toolTarget({direction,keyboard}:Aim):ToolTarget|null {
    if(game.dead || game.stunned || game.carrying || usesAmmo(tool) || tool==='grapple' || tool==='hands' && game.holdingSnowball) return null;
    if(tool==='hands' || tool==='pickaxe' || tool==='shovel'){
      const keg=game.powder?.target(game.player.translation(),direction,tool==='hands'?1.75:1.5);
      if(keg)return keg;
    }
    if(tool==='pickaxe' || tool==='shovel') {
      const target=game.monsterTarget(direction,tool,keyboard);
      if(target) return target;
    }
    if(tool==='hands' || tool==='pickaxe') {
      const crate=game.crates.target(game.player,direction,tool);
      if(crate) return {...crate.body.translation(),crate};
    }
    const bush=tool==='pickaxe' && game.thornTarget(direction,keyboard);
    return bush || game.digTarget(direction.x,direction.y,terrainTool(),keyboard);
  }
  function retargetSwing(aim:Aim) {
    if(usingPad && swing && !swing.aim.keyboard) return;
    if(swing && aim.keyboard && (!swing.aim.keyboard || !sameDirection(swing.aim.direction,aim.direction)))
      swing=undefined;
  }
  function aimsAtPickaxeCorner({direction,keyboard}:Aim) {
    if(tool!=='pickaxe') return false;
    const {x,y}=pickaxeAim(direction,keyboard);
    return x!==0 && y!==0;
  }
  function startSwing(aim:Aim) {
    if(game.stunned || usesAmmo(tool) || tool==='drill' || tool==='grapple' || swing || game.rolling || game.carrying || game.digCooldown>0) return false;
    const t=toolTarget(aim);
    const objectTarget=t?.dynamite || t?.barrel || t?.crate || t?.monster || t?.thorn;
    const corner=aimsAtPickaxeCorner(aim) && !objectTarget;
    let strike=aim.direction;
    let facing=Math.abs(strike.x)>.12 ? Math.sign(strike.x) : game.facing;
    if(t) {
      const p=game.player.translation();
      const headroom=aim.keyboard && !aim.direction.y && tool==='pickaxe' && !objectTarget && t.y>Math.floor(p.y);
      if(headroom || tool==='shovel' || (!aim.keyboard && !corner) || objectTarget) {
        const offset=objectTarget ? 0 : .5;
        strike={x:t.x+offset-p.x,y:t.y+offset-p.y-.035};
        if(!headroom) facing=Math.abs(strike.x)>.12 ? Math.sign(strike.x) : game.facing;
      }
    }
    // Keep the diagonal direction through windup, and find its corner from
    // the miner's current tile so a step uphill can't leave the swing level.
    const target=corner ? null : t;
    swing={target,aim,facing,blocked:false,
      angle:Math.atan2(strike.y,Math.abs(strike.x)),tick:0,
      strikeTick:tool==='hands' ? HANDS_STRIKE_TICK : STRIKE_TICK,
      throwing:tool==='hands' && game.holdingSnowball};
    if(!swing.throwing) {
      if(tool==='hands') playWorldEffect('handsGrab');
      else audio.swing(tool==='shovel'?'shovelSwing':'pickaxeSwing',game.inWater);
    }
    return true;
  }
  function playTerrainHit(tool:'pickaxe'|'shovel',material:number,contact?:{x:number;y:number},ore=false) {
    const player=game.player.translation();
    let source=player;
    if(contact) {
      // Sample just outside the rock face, where the head of the tool strikes.
      const dx=player.x-contact.x,dy=player.y-contact.y;
      const offset=.08/Math.max(.08,Math.hypot(dx,dy));
      source={x:contact.x+dx*offset,y:contact.y+dy*offset};
    }
    playWorldEffect(strikeSound(tool,material,ore),source);
  }
  function digSwing(aim:Aim,target:ToolTarget|null) {
    const p=game.player.translation(), tool=terrainTool();
    const {direction,keyboard}=aim;
    const tile=target ? game.digTiles(target.x,target.y,tool,direction,keyboard,p)[0] : undefined;
    if(tile===undefined || !target) {
      const strike=tool==='pickaxe' ? pickaxeAim(direction,keyboard) : direction;
      const hit=tool==='shovel' ? game.shovelImpact(direction) : game.terrainImpact(strike,1.55,true);
      if(hintsChoice.checked)digHints.blocked(game,tool,aim,hit,time);
      if(hit && tool!=='hands') {
        swingSparks(hit.x,hit.y,strike.x,strike.y,hit.material);
        // Bounce the tool visually without the movement impulse of an enemy parry.
        if(swing)swing.rebound=true;
        audio.playEffect('hammer',.8,game.inWater,{rate:1.55});
      }
      return;
    }
    const x=tile%game.cave.width+.5,y=Math.floor(tile/game.cave.width)+.5;
    const dx=x-p.x,dy=y-p.y,distance=Math.hypot(dx,dy);
    const material=game.cave.solid[tile];
    const ore=!!game.goldshaft?.ore[tile];
    const hit=tool==='hands' ? null : tool==='shovel' ? game.shovelImpact(direction) : game.terrainImpact({x:dx,y:dy},distance);
    if(!game.dig(target.x,target.y,tool,direction,keyboard)) return;
    if(hintsChoice.checked)digHints.dug(tool,material,x,y,time);
    if(game.goldshaft && hintsChoice.checked && (tool==='shovel' || tool==='pickaxe') &&
        !game.goldshaft.condition(tool))feedback.repair(game.goldshaft,time);
    if(tool!=='hands') {
      playTerrainHit(tool,material,hit ?? undefined,ore);
      if(distance>.001) {
        const offset=Math.min(.32,distance)/distance;
        swingSparks(hit?.x ?? x-dx*offset,hit?.y ?? y-dy*offset,dx,dy,material);
      }
    }
    burst(x,y,'earth');
  }
  function updateSwing() {
    if(game.dead || game.stunned || game.rolling) swing=queuedAim=undefined;
    if(!swing) return;
    const previous=swing.tick;
    swing.tick+=game.swingRate(tool);
    if(previous<swing.strikeTick && swing.tick>=swing.strikeTick) {
      if(swing.throwing) {
        if(game.throwSnowball(swing.aim.direction)) playWorldEffect('spinJump',undefined,.45);
        queuedAim=undefined;
        handPressHandled=true;
        updateToolAction();
        return;
      }
      if(tool==='pickaxe' || tool==='shovel') {
        const keg=game.powder?.strike(game.player.translation(),swing.aim.direction);
        if(keg){
          flashImpact(keg.x,keg.y,.7);
          return;
        }
        const hit=game.strikeMonster(swing.aim.direction,tool,swing.aim.keyboard);
        if(hit) {
          swing.blocked=hit.monster.blockFlash>0;
          if(swing.blocked) {
            playWorldEffect('hookPlink',hit);
            flashImpact(hit.x,hit.y,.62);
            swingSparks(hit.x,hit.y,swing.facing,0,Material.Bedrock);
            impactFlash.material.color.setHex(0x86eaff);
          } else {
            flashImpact(hit.x,hit.y,tool==='pickaxe' ? .98 : .78);
            impactFlash.material.color.setHex(hit.monster.kind==='troll' ? 0xd9efff : 0xc0ed68);
          }
          hitStop=swing.blocked ? 3 : tool==='pickaxe' ? 4 : 2;
          return;
        }
      }
      const t=tool==='hands' || tool==='shovel' || swing.target?.monster || swing.target?.barrel ? toolTarget(swing.aim) : swing.target ?? toolTarget(swing.aim);
      if(tool==='hands' && (t?.barrel || t?.dynamite)){
        const lifted=game.powder?.grab(game.player.translation(),swing.aim.direction);
        if(lifted)playWorldEffect('handsLift',t);
        swing=queuedAim=undefined;
        handPressHandled=true;
        updateToolHud();
        if(!lifted || hintsChoice.checked){
          showStatus(!lifted ? 'Fuse lit · Move away!' : t.dynamite ?
            'Aim at rock and use Hands to plant dynamite.' : 'Use Hands to drop · Strike to light');
          messageUntil=time+2.2;
        }
        return;
      }
      if(t?.crate && tool==='hands' && game.crates.grab(t.crate)) {
        playWorldEffect('handsLift',t);
        swing=queuedAim=undefined;
        handPressHandled=true;
        updateToolHud();
        showStatus(()=>usingPad ? 'Press RT again to drop the crate.' : touch ? 'Tap Drop to put the crate down.' : 'Use Hands again to drop the crate.');
        messageUntil=time+2.3;
        return;
      }
      if(tool==='hands' && (!t || !t.crate && game.cave.solid[t.x+t.y*game.cave.width]===Material.Snow) && game.scoopSnowball()) {
        const {x,y}=game.player.translation();
        snowPowder(x,y-game.footOffset,1.8);
        playWorldEffect('handsLift');
        swing=queuedAim=undefined;
        handPressHandled=true;
        updateToolAction();
        showStatus(()=>usingPad ? 'Aim with the right stick and press RT to throw.' : 'Aim and use Hands again to throw.');
        messageUntil=time+2.3;
        return;
      }
      if(t?.crate && tool==='pickaxe') {
        if(game.crates.strike(t.crate,game.player)) playWorldEffect('pickaxeHard',t);
      }
      else if(t?.thorn && tool==='pickaxe') {
        const cut=game.strikeThorn(swing.aim.direction,swing.aim.keyboard);
        if(cut) {
          burst(cut.x,cut.y,'thorn');
          flashImpact(cut.x,cut.y,.63);
          playTerrainHit('pickaxe',Material.Grass,cut);
          hitStop=2;
        }
      }
      else if(!t?.crate && !t?.monster && !t?.barrel && !t?.dynamite) digSwing(swing.aim,t);
    }
    if(swing.tick>=SWING_TICKS) swing=undefined;
  }
  function useTool(source?:AimMode) {
    if(chasing() || game.dead || game.stunned || game.zipline) return;
    // Resolve the press before the first strike, without resetting a held or queued action.
    const nextAim=activeAim(aimSetting,source ?? aimMode);
    if(nextAim!==aimMode) {
      aimMode=nextAim;
      lastPhase=-1;
      updateAimHints();
    }
    idleAnimation.cancel();
    handPressHandled=keyPressHandled=false;
    if(game.powder?.carried){
      const stick=game.powder.carried.dynamite;
      const placed=game.powder.release(game.player.translation(),readToolAim().direction);
      handPressHandled=true;
      swing=queuedAim=undefined;
      if(placed)playWorldEffect(stick?'plateClick':'woodThud');
      if(!placed || stick){
        showStatus(placed?'Fuse lit · Move away!':'Aim at a nearby wall, floor or ceiling.');
        messageUntil=time+1.35;
      }
      updateToolHud();
      return;
    }
    if(game.expedition && shop.open()){
      keyPressHandled=true;
      return;
    }
    const mine=game.goldshaft,stall=mine?.stall(game);
    const stop=mine?.station(game);
    const claim=game.openGuardianChest();
    if(claim){
      chestScene=new GuardianReveal(claim);
      releaseControls();
      keyPressHandled=true;
      swing=queuedAim=undefined;drillTap=false;
      saveWorld();
      return;
    }
    if(mine && stop!==undefined){
      keyPressHandled=true;
      swing=queuedAim=undefined;drillTap=false;
      clearInput();
      shaft.show(game,stop,()=>{
        audio.playEffect('chain',.9,false,{rate:1.4});
        audio.setEffectActive('wheels',true,.73,false,.74);
      },()=>{
        audio.playEffect('hammer',.8);
        audio.playEffect('chain',.8,false,{delay:.09});
        audio.puzzle('solved');
        saveMine();
      });
      return;
    }
    if(mine?.trade.nearby(game)){
      keyPressHandled=true;
      swing=queuedAim=undefined;drillTap=false;
      clearInput();
      shaft.trade(game,()=>{audio.playEffect('coinSpill',.66);saveMine();});
      return;
    }
    if(mine?.carts.use(game)){
      keyPressHandled=true;
      swing=queuedAim=undefined;drillTap=false;
      audio.playEffect('woodThud',.85);
      updateToolAction();
      return;
    }
    const site=mine?.surfaceSite(game);
    if(site==='board' || site==='cottage'){
      keyPressHandled=true;
      swing=queuedAim=undefined;drillTap=false;
      clearInput();
      shaft.visit(game,()=>{audio.playEffect('plateClick');saveMine();});
      return;
    }
    if(mine?.atAnvil(game)){
      keyPressHandled=true;
      openRepairs('anvil');
      return;
    }
    if(mine && stall && game.grounded){
      keyPressHandled=true;
      swing=queuedAim=undefined;drillTap=false;
      const item=mine.next(game,stall);
      if(mine.buy(game)){
        if(stall.kind==='pickaxe' || stall.kind==='drill' || stall.kind==='shovel' || stall.kind==='grapple')selectTool(stall.kind);
        updateToolHud();
        audio.playEffect('coinSpill',.74,false,{rate:1.13});
        if(item && item.price>=18){
          audio.pickup(true);
          glints(stall.x,mine.surface+1,14);
        }
        if(stall.kind==='map')mine.notice=usingPad?'Map ready · Press View':touch?'Map ready · Tap Map':'Map ready · Press M';
        else if(stall.kind==='spin' || stall.kind==='jet' || stall.kind==='pickaxe' || stall.kind==='drill' ||
          stall.kind==='shovel' || stall.kind==='grapple')pickupEffects.play(stall.kind,time,game.facing);
        saveMine();
      }else{
        if(hintsChoice.checked && item && mine.best>=item.depth && 'cores' in item && item.cores>mine.cores)
          feedback.think('cores',time,item.cores-mine.cores);
        else if(hintsChoice.checked && item && mine.best>=item.depth && item.price>mine.gold)
          feedback.think('gold',time,item.price-mine.gold);
        else mine.notice=mine.restriction(game,stall);
      }
      return;
    }
    if(game.expedition?.city.use(game) || game.machinery.use(game)){
      keyPressHandled=true;
      swing=queuedAim=undefined;
      drillTap=false;
      return;
    }
    const unlocked=game.useKey();
    if(unlocked) {
      keyPressHandled=true;
      swing=queuedAim=undefined;
      drillTap=false;
      if(unlocked!=='cistern') {
        playWorldEffect('hookHit',undefined,.75);
        showStatus('Valve unlocked.');
        messageUntil=time+1.5;
      }
      updateToolAction();
      return;
    }
    if(usesAmmo(tool)){
      if(game.fireWeapon(tool,readToolAim().direction)){
        playWorldEffect(tool==='bow' ? 'hookFire' : 'shovelSwing');
        updateToolHud();
      }else if(!game.ammo[tool]){
        showStatus(tool==='bow' ? 'Out of arrows' : 'Out of bombs');
        messageUntil=time+1.25;
      }
      return;
    }
    if(tool==='drill'){
      if(mine?.drillBroken){
        if(hintsChoice.checked)feedback.repair(mine,time);
        else mine.notice='Drill broken · '+mine.repairTip;
      }
      else drillTap=true;
      return;
    }
    if(tool==='grapple') {
      const deployed=game.grapple.deployed;
      game.useGrapple(readToolAim().direction);
      if(!deployed && game.grapple.deployed) playWorldEffect('hookFire');
      lastDownTap=-Infinity;
      updateToolAction();
      return;
    }
    if(game.rolling) return;
    if(tool==='hands' && game.crates.carried) {
      dropCrate();
      handPressHandled=true;
      return;
    }
    const aim=readToolAim();
    retargetSwing(aim);
    queuedAim=startSwing(aim) ? undefined : aim;
  }
  function downTap(at:number) {
    const doubleTap=at-lastDownTap<=DOWN_DOUBLE_TAP_MS;
    if(doubleTap) game.requestStance('roll');
    lastDownTap=doubleTap ? -Infinity : at;
  }
  function keyDown(code:string,at:number) {
    if(code==='BracketLeft' || code==='BracketRight'){
      cycleTool(code==='BracketLeft' ? -1 : 1);
      return;
    }
    const usesTool=useKeys.includes(code);
    if(game.dead && usesTool) return;
    idleAnimation.cancel();
    if(!game.dead && !held.has(code) && !game.grapple.deployed) {
      if((code==='ArrowDown' || code==='KeyS') && !downHeld()) {
        downTap(at);
      } else if(code==='ArrowUp' || code==='KeyW') {
        if(useRelicPortal())return;
        game.requestStance('stand');
        lastDownTap=-Infinity;
      }
    }
    if(code==='Space' && !held.has(code)) game.jump();
    if(usesTool && !held.has(code)) useTool('keyboard');
    held.add(code);
  }
  const keyboardLabel=canvas.getAttribute('aria-label')!;
  function controllerMode(enabled:boolean) {
    if(enabled===usingPad) return;
    usingPad=enabled;
    clearTouch();
    held.clear();
    pressed=pointerKnown=mouseJetHeld=drillMouseMoved=drillTap=false;
    queuedAim=undefined;
    lastDownTap=-Infinity;
    lastPhase=-1;
    stage.toggleAttribute('data-controller',enabled);
    hideControlTip();
    if(rollNotice.parentNode) showRollNotice(messageUntil>0);
    canvas.setAttribute('aria-label',enabled ?
      'Side-view cave. Move with the left stick, aim with the right stick, jump with A, use RT for tools and LB or RB to cycle.' : keyboardLabel);
    updateAimHints();
    updateHints();
    if(menu.open && !atlas.open) {
      updateMenu();
      if(enabled) {
        if(picker?.search.value) {
          picker.search.value='';
          picker.search.dispatchEvent(new Event('input'));
        }
        padMenu.initial();
      }
    }
  }
  function openRepairs(mode:'kit'|'anvil'|'rails'){
    if(!hasStarted || controlsLocked() || !game.goldshaft || game.dead || game.stunned)return;
    if(mode==='rails' && !game.goldshaft.carts.discovered)return;
    swing=undefined;
    clearInput();
    const mine=game.goldshaft;
    const hadKit=mine.repairKit;
    shaft.showRepairs(game,()=>{
      updateToolHud();
      if(mode==='rails')audio.playEffect('chain',.75);
      else if(!hadKit && mine.repairKit)audio.playEffect('coinSpill',.7);
      else {
        const p=game.player.translation();
        audio.playEffect('hammer',.86,game.inWater,{rate:.83});
        audio.playEffect('hammer',.65,game.inWater,{rate:1.15,delay:.16});
        glints(p.x+game.facing*.35,p.y,12);
      }
      saveMine();
    },mode);
  }
  function toggleTorch(){
    if(!hasStarted || controlsLocked())return;
    const message=game.torches.toggle(game);
    if(!message)return;
    if(message==='Torch placed' || message==='Torch removed'){
      if(message==='Torch placed'){
        const torch=game.torches.placed.at(-1)!;
        const y=torch.y+(game.goldshaft?.offset ?? 0);
        audio.playEffect('scuff',.72,false,{rate:1.6});
        audio.playEffect('burnIgnite',.54,false,{delay:.07,rate:1.4});
        flashImpact(torch.x,y,.78);
        glints(torch.x,y,6);
      }else audio.playEffect('scuff',.58,false,{rate:.9});
      saveWorld();
      if(game.goldshaft)return;
    }else if(game.goldshaft && hintsChoice.checked && message.startsWith('Out of torches')){
      feedback.think('torch',time);
      return;
    }
    showStatus(message);
    messageUntil=time+1.15;
  }
  let torchHold:number|undefined;
  let railHold:number|undefined;
  let gearHold:number|undefined;
  function pollController(now:number) {
    if(document.hidden || !document.hasFocus()) return;
    const active=pad.sample(readControllers(),now);
    if(pad.disconnected && usingPad) {
      controllerMode(false);
      openMenu();
      return;
    }
    if(active) controllerMode(true);
    if(!usingPad || controlsLocked())torchHold=railHold=gearHold=undefined;
    if(shaft.dialog.open){shaft.pad(pad.pressed|pad.nav);return;}
    if(shop.dialog.open){shop.pad(pad.pressed|pad.nav);return;}
    if(chart.open){chart.pad(pad.pressed,pad.x,pad.vertical);return;}
    if(pad.pressed&Pad.map && !menu.open && !atlas.open){chart.button.click();return;}
    if(!usingPad) return;
    const press=pad.pressed;
    if(atlas.open) {atlas.pad(press,pad.nav);return;}
    if(press&Pad.menu) {
      if(!menu.open) openMenu();
      else if(hasStarted) closeMenu('select');
      return;
    }
    if(!firstPlay.inert && !firstPlay.hidden && (pad.x || pad.vertical || press&Pad.jump))beginChase();
    if(menu.open) {
      if(press&Pad.crouch) {
        if(confirmingStoryRestart) {
          confirmingStoryRestart=false;updateMenu();padMenu.initial();
        } else if(!padMenu.closeHelp() && hasStarted) closeMenu('select');
      } else if(press&Pad.jump) padMenu.confirm();
      else if(pad.nav) padMenu.navigate(pad.nav);
      return;
    }
    if(controlsLocked()) {
      if(!skipIntroButton.hidden && press&Pad.jump) finishIntro();
      pad.clearForTransition(portalTravel?.keepDirection);
      return;
    }
    if(!resultsPanel.hidden && pad.aim) resultsScroll.scrollTop-=pad.aim.y*Math.min(40,now-last)*.42;
    if(press&Pad.hints && !storyEnding()){
      if(hasEquipment())gearHold=now;
      else toggleHints();
    }
    if(gearHold!==undefined){
      if(!(pad.held&Pad.hints)){gearHold=undefined;toggleHints();}
      else if(now-gearHold>=430){gearHold=undefined;loadout.button.click();return;}
    }
    if(press&Pad.targets){
      if(inTorchRange(game))torchHold=now;
      else showAimTiles=!showAimTiles;
    }
    if(torchHold!==undefined){
      if(!(pad.held&Pad.targets)){showAimTiles=!showAimTiles;torchHold=undefined;}
      else if(now-torchHold>=430){toggleTorch();torchHold=undefined;}
    }
    if(press&Pad.boots && !railButton.hidden)railHold=now;
    else if(press&Pad.boots){
      if(game.goldshaft?.repairKit){openRepairs('kit');return;}
      game.toggleBoots();
    }
    if(railHold!==undefined){
      if(!(pad.held&Pad.boots)){
        railHold=undefined;
        if(game.goldshaft?.repairKit){openRepairs('kit');return;}
      }else if(now-railHold>=430){railHold=undefined;openRepairs('rails');return;}
    }
    if(active) idleAnimation.cancel();
    if(press&Pad.previous) cycleTool(-1);
    else if(press&Pad.next) cycleTool(1);
    if(game.dead) return;
    if(!game.grapple.deployed) {
      if(press&Pad.up && useRelicPortal())return;
      if(press&(Pad.up|Pad.roll)) {
        game.requestStance(press&Pad.roll && !game.rolling ? 'roll' : 'stand');
        lastDownTap=-Infinity;
      } else if(press&Pad.down) downTap(now);
    }
    if(press&Pad.jump) game.jump();
    if(pad.pressed&Pad.use) useTool();
  }
  window.addEventListener('pointerdown',e=>{
    if(!(e.target instanceof Element && e.target.closest('.pad-only'))) controllerMode(false);
  },true);
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse' && (e.movementX || e.movementY)) controllerMode(false);
  });
  window.addEventListener('wheel',()=>controllerMode(false),{capture:true,passive:true});
  window.addEventListener('keydown',e=>{
    controllerMode(false);
    if(shaft.dialog.open){shaft.key(e);return;}
    if(shop.dialog.open){shop.key(e);return;}
    if(chart.open){chart.key(e);return;}
    if(!menu.open && !atlas.open && e.code==='KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey){
      chart.button.click();return;
    }
    if(atlas.open) {atlas.key(e);return;}
    if(e.code==='Escape') {
      e.preventDefault();
      if(!e.repeat) { if(menu.open && hasStarted) closeMenu('select'); else if(!menu.open) openMenu(); }
      return;
    }
    if(!firstPlay.inert && !firstPlay.hidden){
      if(e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLButtonElement)return;
      if(!['KeyD','KeyA','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Space'].includes(e.code))return;
      beginChase();
      if(e.code==='Enter'){e.preventDefault();return;}
    }
    if(!menu.open && e.code==='KeyR' && e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if(!e.repeat) reset();
      return;
    }
    if(!menu.open && !skipIntroButton.hidden && (e.code==='Space' && !chasing() || e.code==='Enter')){
      e.preventDefault();
      if(!e.repeat)finishIntro();
      return;
    }
    if(controlsLocked() || e.target===resultsScroll) return;
    if((e.code==='BracketLeft' || e.code==='BracketRight') && !e.ctrlKey && !e.metaKey && !e.altKey){
      e.preventDefault();
      if(!e.repeat)keyDown(e.code,e.timeStamp);
      return;
    }
    if(e.code==='KeyL' && hasEquipment() && !e.ctrlKey && !e.altKey && !e.metaKey){
      if(!e.repeat)loadout.button.click();
      return;
    }
    if(e.code==='KeyR' && !e.ctrlKey && !e.altKey && !e.metaKey && !railButton.hidden){
      if(!e.repeat)openRepairs('rails');
      return;
    }
    if(e.code==='KeyK' && !e.ctrlKey && !e.altKey && !e.metaKey && game.goldshaft?.repairKit){
      if(!e.repeat)openRepairs('kit');
      return;
    }
    if(e.code==='KeyT' && !e.ctrlKey && !e.altKey && !e.metaKey && inTorchRange(game)){
      if(!e.repeat)toggleTorch();
      return;
    }
    if(debug && e.code==='KeyI' && !e.ctrlKey && !e.altKey && !e.metaKey){
      if(!e.repeat)previewPickupFrames=!previewPickupFrames;
      return;
    }
    if(e.code==='KeyB' && !e.ctrlKey && !e.altKey && !e.metaKey && game.expedition){
      if(!e.repeat)game.toggleBoots();
      return;
    }
    if(e.code==='KeyH' && !e.ctrlKey && !e.altKey && !e.metaKey && !storyEnding()) {
      if(!e.repeat) toggleHints();
      return;
    }
    if(!keys.includes(e.code) || (e.target instanceof HTMLButtonElement && e.code==='Space')) return;
    if(aimMode==='mouse' && (e.code==='AltLeft' || e.code==='AltRight')) return;
    e.preventDefault();
    if(e.code==='KeyG'){if(!e.repeat) showAimTiles=!showAimTiles;return;}
    if(toolKeys[e.code]){if(!e.repeat) selectTool(toolKeys[e.code]);return;}
    if(e.repeat) return;
    keyDown(e.code,e.timeStamp);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  function clearMovement(keepDirection:boolean){
    pad.clearForTransition(keepDirection || !firstPlay.hidden);
    clearTouch(keepDirection);
    for(const key of held)
      if(!keepDirection || !['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(key))held.delete(key);
  }
  function clearInput(keepDirection=false) {
    releaseControls(keepDirection);
    audio.clearEffects();
  }
  function releaseControls(keepDirection=false) {
    clearMovement(keepDirection);
    torchHold=railHold=gearHold=undefined;
    pressed=mouseJetHeld=drillTap=drillMouseMoved=false;queuedAim=undefined;
    drillSpinUntil=0;
    lastDownTap=-Infinity;last=0;acc=0;idleAnimation.cancel();
    priorPosition=game.player.translation();priorFoot=game.footOffset;
  }
  function loseFocus() {
    if(usingPad && hasStarted && !menu.open) openMenu();
    else clearInput();
  }
  window.addEventListener('blur',loseFocus);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) loseFocus();
    else clearInput();
    updateAudioPause();
    if(document.hidden && game===storyGame) saveStory();
  });
  window.addEventListener('pagehide',saveStory);
  window.addEventListener('pagehide',saveWorld);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveWorld();});
  function point(e:PointerEvent) {
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;
    const moved=!pointerKnown || x!==pointer.x || y!==pointer.y;
    drillMouseMoved ||= moved;
    if(moved && aimMode==='mouse') idleAnimation.cancel();
    pointer.set(x,y);
    pointerKnown=true;
  }
  function pressCanvas(e:PointerEvent) {
    if(game.dead || controlsLocked()) return false;
    if(e.button===0) {
      point(e);pressed=true;useTool(e.pointerType==='mouse' ? 'mouse' : 'keyboard');
    } else if(e.button===2 && e.pointerType==='mouse' && aimMode==='mouse') {
      mouseJetHeld=true;idleAnimation.cancel();
    } else return false;
    canvas.focus({preventScroll:true});
    return true;
  }
  canvas.addEventListener('pointermove',e=>{
    if(controlsLocked()) return;
    point(e);
    if(e.pointerType!=='mouse' || !canvas.hasPointerCapture(e.pointerId)) return;
    if(!(e.buttons&1)) pressed=false;
    if(!(e.buttons&2)) mouseJetHeld=false;
    // Chording a second mouse button reports the change as a pointer move.
    const toolPressed=e.button===0 && (e.buttons&1)!==0 && !pressed;
    const jetPressed=e.button===2 && (e.buttons&2)!==0 && !mouseJetHeld;
    if(toolPressed || jetPressed) pressCanvas(e);
  });
  canvas.addEventListener('pointerleave',()=>{pointerKnown=false;});
  canvas.addEventListener('pointerdown',e=>{
    if(pressCanvas(e)) canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture',()=>{pressed=mouseJetHeld=false;});
  canvas.addEventListener('contextmenu',e=>{
    if(aimMode==='mouse' && !controlsLocked()) e.preventDefault();
  });
  status.textContent='';

  function updateBossHealth() {
    const showingGuards=encounter(game)==='guards';
    const boss=showingGuards ? game.king : game.activeBoss;
    if(introductions.current || !boss?.bossId || !boss.hearts && !showingGuards) {
      if(!bossHealth.hidden) bossHealth.hidden=true;
      return;
    }
    const guards=showingGuards ? blackKnights(game) : undefined;
    const max=guards?guards.reduce((n,m)=>n+m.rules.hearts,0):boss.rules.hearts;
    const hp=guards?guards.reduce((n,m)=>n+m.hearts,0):boss.hearts;
    const label=boss.guardian?.name ?? boss.ghost?.name ?? game.goldshaft?.guardian(boss).name ??
      (game.expedition && boss.demon ? choirName : game.expedition && boss.king && !guards ? echoName : guards?game.expedition?'The Vault Sentries':'Black Knights':game.surface && boss.bossId==='webSpider' ? 'Spider Queen' : bossNames[boss.bossId]);
    if(bossHealth.hidden || bossHealth.dataset.boss!==boss.bossId || bossName.textContent!==label || bossMeter.max!==max) {
      bossHealth.hidden=false;
      bossHealth.dataset.boss=boss.bossId;
      bossName.textContent=label;
      bossMeter.max=max;
      // Large Expedition pools use ten readable divisions, with exact HP alongside.
      bossHealth.style.setProperty('--segments',String(game.expedition || game.goldshaft ? 10 : max));
    }
    if(bossMeter.value!==hp || bossCount.textContent!==`${hp}/${bossMeter.max}`) {
      bossMeter.value=hp;
      bossCount.textContent=`${hp}/${bossMeter.max}`;
    }
  }
  function updateHud() {
    const duel=game.duel;
    hud[3].classList.toggle('transforming',!!game.expedition?.abyss.busy);
    updateBossHealth();
    const mine=game.goldshaft;
    if(mine){
      const p=game.player.translation(),depth=mine.depth(p.y);
      const lair=mine.landmark(p),boss=game.activeBoss,prospect=mine.prospect(p);
      const stall=mine.stall(game,p),item=stall && mine.next(game,stall);
      const blocked=stall && mine.restriction(game,stall);
      const repair=mine.atAnvil(game) ? mine.repairQuote('all') : undefined;
      const stop=mine.station(game);
      const chest=mine.chestAt(p,true);
      const cart=mine.carts.nearby(game);
      const merchant=mine.trade.nearby(game);
      const site=mine.surfaceSite(game,p);
      const connected=stop!==undefined && mine.stations.has(stop);
      const use=usingPad?'RT':touch?(site==='board'?'Tap Read':site==='cottage'?'Tap Enter':site==='smith'?'Tap Smith':
        chest?'Tap Open':repair?'Tap Repair':cart?'Tap Ride':'Tap Lift'):aimMode==='mouse'?'Left-click':'E';
      const title=merchant ? traders[merchant.kind].name+' · '+traders[merchant.kind].title :
        site==='board' ? 'Notice board' : site==='cottage' ? 'Cottage' :
        chest ? 'Guardian chest · '+(chest.gold ? chest.gold+' G' : 'Opened') :
        repair ? mine.anvilName(game)+(repair.price ? ' · Repair All · '+repair.price+' G' : '') :
        stop!==undefined ? (stop ? 'Mine lift' : 'Lodge lift')+(connected?'':' · '+mine.stopPrice(stop)+' G') :
        stall ? (item ? item.name+' · '+item.price+' G'+('cores' in item?' + '+item.cores+' core'+(item.cores>1?'s':''):'') : stall.kind==='map' ? 'Ore scanner · Owned' : stall.stock[stall.stock.length-1].name+' · Max') :
        boss?.spawnPoint.arenaSide ? arenas[boss.spawnPoint.warden!].name : depth<2?'Goldshaft':mine.branchAt(p)?.name ?? mine.ecosystemAt(p)?.name ?? mine.ruinAt(p)?.name ?? mine.chimneyAt(p)?.name ?? mine.faultAt(p)?.name ?? mine.title(depth);
      const clue=mineError?'Local save unavailable · This session only':
        site==='board' ? use+(mine.lodge.ready?' to collect '+mine.lodge.pay+' G.':' to view the contract.') :
        site==='cottage' ? use+' to view your records.' :
        site==='smith' ? use+' for repairs and core upgrades.' :
        merchant ? (touch && !usingPad?'Tap Talk':use)+' to trade'+(mine.trade.ready?' · Collect pay':'') :
        chest ? (chest.gold ? use+' to open the chest.' : 'Treasure collected.') :
        repair ? use+(mine.repairKit ? ' for repairs · Kit packed' : ' for repairs or a portable kit.') :
        boss ? mine.guardian(boss).hint :
        lair ? lair.guardian.name+' · '+lair.d+' m '+(lair.side>0?'east':'west')+' gallery' :
        stop!==undefined ? (connected ? use+' to choose a destination.' :
          mine.gold<mine.stopPrice(stop) ? 'Need '+(mine.stopPrice(stop)-mine.gold)+' more gold to install this lift.' : use+' to view installation. Rides are free.') :
        cart ? (!mine.carts.riding ? use+' to ride the cart.' :
          stoppedAtBreak(cart) ? 'Broken track. Open Rails to repair it or reverse.' :
          mine.trade.active?.track===cart.id ? mine.trade.objective :
          !cart.speed && cart.gaps.some(g=>Math.abs(g-cart.x)===railLip) ? 'Back up and build speed to jump the gap.' :
          cart.gaps.some(g=>Math.abs(g-cart.x)<11) ? 'Keep your speed up. The cart jumps the gap.' :
          'Steer Left or Right. Press Jump to hop out.') :
        stall ?
        (item ? (blocked || (usingPad?'RT to buy':touch?'Tap Buy':aimMode==='mouse'?'Left-click to buy':'E to buy'))+' · '+item.benefit+
          (stall.kind==='rails' || stall.kind==='cart' ? ' Packed · '+mine.carts.supplies : '') :
          stall.kind==='map' ? 'Gold sparks mark nearby ore on the map.' : 'All upgrades installed.') :
        depth<2 && mine.bonus ? 'Land by the stalls to collect your bonus.' :
        depth<2 ? (mine.stations.size>1 ? 'Ride the lift or trade at the stalls.' :
          game.owned.has('pickaxe')?'Bring '+mine.stopPrice(firstStop)+' G to install the first lift at '+firstStop+' m.' : 'Dig into the bare earth on the right.') :
        prospect ? prospect :
        mine.gold>=6 && !game.owned.has('pickaxe') ? 'Fly up to buy the pickaxe at the surface.' :
        mine.stations.size===1 && depth>=firstStop-5 && depth<=firstStop+2 && Math.abs(p.x-120)<3 ?
          'Lift landing just west at '+firstStop+' m.' :
        mine.nearRib(game.cave,p) ? 'Drill through tungsten or dig around its edge.' :
        !mine.reserve ? 'Land for a slow refill. Restock at the lodge.' :
        mine.lodge.ready ? 'Collect '+mine.lodge.pay+' G at the notice board by the cottage.' :
        mine.bonus ? 'Bring your sample home. Death costs the bonus.' :
        depth<15 ? 'Land and release Fly to refill from the reserve.' :
        'Mine a side seam for a return bonus.';
      if(label.textContent!==title || objective.dataset.clue!==clue || objective.dataset.controls!==hintInput()){
        label.textContent=title;
        objective.dataset.clue=clue;
        objective.dataset.controls=hintInput();
        renderHint(objective,clue,hintInput());
      }
      return;
    }
    if(chapter && storySave) {
      const playing=introTime!==null;
      const ready=portalReady();
      const finale=duel && (duel.familySafe ? 'Follow your family through the portal.' :
        duel.rescue ? 'Your family is escaping!' :
        duel.throne==='key' ? (game.keyDoor?.unlocked?'Pass the fire. The king’s guards wait to the left.':game.hasKey?'Climb the east ladder. Enter the throne room.':'Take the wizard’s key.') :
        duel.throne==='guards' ? 'Defeat both black knights.' :
        duel.throne==='king' ? 'Jump over the king’s shockwave.' : !duel.boss.hearts ? 'Go to your family to lead them home.' :
        duel.engaged ? 'Dodge the spells. Strike as he lowers his staff.' : null);
      const lesson=chapter.movementLesson;
      const p=game.player.translation(),x=p.x;
      const ascent=game.yeti && (ready ? 'The summit is clear. Enter the portal.' :
        game.activeBoss ? 'Dodge the throws! Use Hands on snow or fire the hook. Stay out of reach.' :
        x>=60 ? 'Climb the pillars. The yeti guards the summit.' :
        x>=46 ? 'Fly up the ice face and drill through the dark rock.' :
        x>=25 ? 'Spin jump to the ice. Hook the overhang and reel up.' : null);
      const hallHint=!finale && game.castle && (castleResultHint() || game.castle.hint(x,p.y,game.owned.has('spin')));
      const jungle=game.jungle?.plan;
      const hintIndex=jungle?.hints.reduce((last,[from],i)=>x>=from ? i : last,-1) ?? -1;
      const jungleHint=game.hasKey ? jungle?.slug==='temple' && x<24 && p.y>42 ?
        ready ? 'Continue through the door to the portal.' : 'Climb down the ladder to the locked door.' :
        jungle?.afterKey : jungle?.hints[hintIndex]?.[1];
      const cable=game.zipline ?? game.ziplines.find(line=>p.x>line.left-6 && p.x<line.right &&
        Math.abs(p.y-cableY(line,p.x)+(p.x<line.left ? 2.6 : ziplineHang))<2);
      const race=game.course;
      const vault=game.trial?.kind==='vault';
      const vaultIntro=vault && x<22 && !game.rolling && p.y>31;
      const raceHint=game.island?.missedSwitch ? 'The keg stopped. Return to the start of this stretch to try again.' :
        jungle ? (jungle.slug==='temple' && game.hasKey && p.y>48 && x>=24 ? 'Roll left. Jump at the gold arrows to cross the broken aqueduct.' : '') :
        race && !ready ? `${game.landings}/${race.length} · ${chapter.objective}` : '';
      const nearForestExit=chapter.forest && chapter.portal && Math.abs(x-chapter.portal.x)<6 && Math.abs(p.y-chapter.portal.y)<2;
      const quarryHint=game.alpine?.id===123 ? game.alpine.quarryHint(p,game.hasKey,game.onQuarryLift) : undefined;
      const keyHint=game.keyTarget() && (usingPad ? 'RT Use key' : touch ? 'Tap Unlock' :
        aimMode==='mouse' ? 'Left-click Use key' : 'E Use key');
      const cableHint=machineHint() || keyHint || quarryHint || game.alpine?.hint || game.trial?.hint(game.hasKey,p.y) || (game.webs && (game.stolenPickup ? 'Recover the webbed tool from the floor, or dodge past the spider.' :
        x>=(chapter.level.webSpider?.arenaLeft ?? Infinity) ? (game.webSpider?.hearts ? 'Fight or dodge the giant spider.' : 'The portal is ahead.') :
        game.owned.has('drill') ? 'Climb to the last seal and drill through.' :
        game.owned.has('pickaxe') ? 'Hook across. Defeat the carrier for a fast breach, or pick through the seals slowly.' : '')) || game.flood?.hint(game.hasKey,p.y) || game.island?.hint || game.river?.hint(game.hasKey) || watercourseHint(game,x,p.y) || (nearForestExit && ready ? 'Cross to the open portal.' :
        chapter.forest?.slug==='vault' && game.grove?.progress===2 && p.y<49 ?
          (game.grove.open ? 'Climb the ladder and take the cable to the right.' : 'Stand on the log as it rises to the ladder.') :
        chapter.forest?.slug==='camp' && game.machinery.devices[0].latched ? chapter.forest.afterKey :
        chapter.forest?.slug==='skyhook' ? chapter.objective :
        game.zipline?.jumpOff ? 'Jump right at the glowing lantern to reach the next platform.' :
        cable ? 'Hold Up to grab the cable. Jump to leap off or press Down to drop.' :
        '');
      const practicing=lesson && game.owned.has(lesson.ability) && x>=lesson.startX;
      const crossed=practicing && (x>=lesson.endX || hookAscent(p.y));
      const phase=vault ? (vaultIntro ? 1 : 2) : raceHint ? (game.island?.missedSwitch ? 60 : 50+game.landings) : cableHint ? 20 : jungleHint ? (game.hasKey ? 10 : 11+hintIndex) : duel && finale ? (ready ? 9 : duel.rescue ? 8 : !duel.boss.hearts ? 7 : 6) :
        playing ? 0 : crossed ? 5 : practicing ? 4 : game.crateOnPlate ? 3 : ready ? 2 : 1;
      if(phase===lastPhase && (!cableHint || lastObjective===cableHint) && (!hallHint || lastObjective===hallHint) &&
          (!finale || lastObjective===finale) && (!game.yeti || lastObjective===(ascent || chapter.objective))) return;
      lastPhase=phase;
      const level=storyLevelNumber(storySave.chapter);
      label.textContent=(bonusById(storySave.chapter) ? `Bonus · ${chapter.name}` :
        level && !standalone ? `Level ${level} · ${chapter.name}` : chapter.name).toUpperCase();
      const goal=vault ? (vaultIntro ? chapter.objective : '') :
        raceHint || (game.desert && ready && (race || game.sealOpen) ? 'The portal is open!' : '') || (chapter.forest && game.hasKey ? chapter.forest.afterKey : practicing ? (crossed ? lesson.after : lesson.instruction) :
        game.crateOnPlate ? chapter.objectiveAfterGate ?? chapter.objective : chapter.objective);
      lastObjective=cableHint || ascent || jungleHint || finale || hallHint || (playing ? '' : storySave.chapter===2 && ready ? 'Cross the cooled basin to the portal' :
        standalone && sceneName==='cave' && usingPad ? 'Aim down and hold RT to break the clay dam' :
        standalone && sceneName==='cave' && aimMode==='keyboard' ? 'Hold ↓ + E to break the clay dam' :
        goal);
      renderHint(objective,lastObjective,hintInput());
      const progress=chapterIndex(storySave.chapter);
      progressBars.forEach((el,i)=>el.classList.toggle('on',i<progress));
      return;
    }
    if(game.surface) {
      const {x,y}=game.player.translation();
      const place=atTomb(x,y)?'Old King’s Tomb':locationAt(game.surface,x,y);
      const depth=Math.floor(game.surface[Math.floor(x)]-y);
      const title=place.toUpperCase()+' · '+Math.floor(x)+' m'+(depth>3 ? ' · '+depth+' m deep' : '');
      const clue=machineHint() || game.expedition?.hint(game,{x,y});
      if(label.textContent!==title || objective.dataset.clue!==clue || objective.dataset.controls!==hintInput()) {
        objective.dataset.controls=hintInput();
        objective.dataset.clue=clue;
        label.textContent=title;
        renderHint(objective,clue || (place==='Castle gate' ? 'Throne room above · Dungeon stairs to the east' :
          place==='Throne room' || place==='Royal chambers' || place==='Battlements' ? 'Upper castle · Desert' :
          place==='Castle stairs' ? 'Upper castle above · Gatehouse below' :
          place==='Castle dungeons' ? 'Castle above · Crypt below' :
          depth>3 ? 'The dungeons lie beneath the desert.' : 'Beach to the west · Mountains to the east'),hintInput());
      }
      return;
    }
    const phase=game.completed ? 3 : game.cave.cooled ? 2 : game.cave.mined ? 1 : 0;
    if(phase===lastPhase) return;
    lastPhase=phase;
    label.textContent=phase===3?'OBJECTIVE COMPLETE':'OBJECTIVE';
    objective.textContent=['Explore the cave and cut a tunnel','Keep digging or release the reservoir','Jump onto the new obsidian','Explore beyond the obsidian'][phase];
    progressBars.forEach((el,i)=>el.classList.toggle('on',i<=phase));
  }
  function updateMapClock(elapsed:number) {
    if(!hasStarted || document.hidden || controlsLocked()) return;
    if(game===storyGame && storySave && storySave.chapter!==LAST_CHAPTER) {
      storySave.elapsedMs+=elapsed;
      if(!standalone && !debug && storySave.elapsedMs-lastSavedElapsedMs>=1000) saveStory();
    } else if(game===connected.game && !game.completed) {
      connected.elapsed+=elapsed;
    }
  }

  function updateMapTimer() {
    const elapsed=game===storyGame && storySave ? storySave.elapsedMs : connected.elapsed;
    const display=formatMapTime(elapsed);
    if(mapTimer.textContent!==display) mapTimer.textContent=display;
    const finished=game===connected.game && game.completed;
    if(mapTimer.hasAttribute('data-finished')!==finished) {
      mapTimer.toggleAttribute('data-finished',finished);
    }
    const timerName=finished ? 'Final map time' : 'Map time';
    if(mapTimer.getAttribute('aria-label')!==timerName)mapTimer.setAttribute('aria-label',timerName);
    if(splitUntil && time>=splitUntil) {mapResult.hidden=true;splitUntil=0;}
  }

  function updateResults() {
    const finished=game===storyGame && storySave?.chapter===LAST_CHAPTER;
    mapTimer.hidden=finished || !!game.goldshaft;
    updateMapTimer();
    const result=finished && storySave ? storyResults(storySave) : null;
    resultsPanel.hidden=!result?.splits.length;
    stage.toggleAttribute('data-story-results',!resultsPanel.hidden);
    resultsSplits.replaceChildren();
    if(!result?.splits.length) return;
    resultsLabel.textContent=result.complete ? 'Final time' : 'Recorded time';
    resultsTotal.textContent=formatMapTime(result.total);
    let points=0,stars=0;
    for(const split of result.splits) {
      const best=levelBest(storySave,split.id)!;
      points+=best.score;stars+=best.stars;
      const row=document.createElement('div'),level=document.createElement('span');
      const name=document.createElement('dt'), duration=document.createElement('dd');
      level.className='split-number';
      level.textContent=split.level ? `${split.level}.` : "★";
      name.append(level,` ${split.name}`);
      duration.append(formatMapTime(split.duration),document.createElement('br'),starStrip(best.stars),String(best.score));
      row.append(name,duration);
      resultsSplits.append(row);
    }
    document.getElementById('story-bests')!.textContent='Level bests · '+stars+' ★ · '+points+' pts';
    resultsScroll.scrollTop=0;
  }

  function advanceBossIntro(){
    if(!introductions.current){
      if(!hasStarted || introTime!==null || portalTravel)return false;
      const scene=introductions.begin(game);
      if(!scene)return false;
      const remaining=acc;
      clearInput();
      acc=remaining;
      swing=undefined;
      hitStop=0;
      dialogue.dismiss();
      bossCard.querySelector('strong')!.textContent=scene.name;
      bossCard.querySelector('span')!.textContent=scene.title;
      const arrival={
        webSpider:'hookFire',bear:'landSoft',serpent:game.goldshaft?'landHard':'waterExit',pharaoh:'steamHiss',yeti:'thunder',
        centipede:'gateCreak',captain:'gateCreak',guards:'hookPlink',king:'gateCreak',wizard:'portalWarp',demon:'burnIgnite'
      } as const;
      const spirit=scene.actors[0].spawnPoint.warden;
      audio.playEffect(scene.actors[0].guardian?.kind==='locksmith' ? 'gateCreak' : spirit==='spore' ? 'portalWarp' : spirit==='bell' ? 'gateCreak' : arrival[scene.act],.46);
    }
    const intro=introductions.current;
    if(intro?.actors[0].centipede || intro?.actors[0].guardian?.kind==='locksmith'){
      // The three knocks from the old workings, synchronized to the plates rising.
      for(const beat of [.94,1.22,1.50]){
        if(intro.age<beat && intro.age+STEP>=beat)audio.playEffect('landHard',.56);
      }
    }
    // Close behind the miner as the camera reveals the serpent. Gameplay is paused here.
    game.river?.lowerCoilGate();
    const cue=introductions.advance(STEP);
    if(cue){
      const sound={
        bear:'bearRoar',webSpider:'hiss',serpent:'rumble',yeti:'grunt',pharaoh:'moan',
        centipede:'steel',captain:'steel',guards:'mail',king:'steel',wizard:'chime',demon:'growl'
      } as const;
      const spirit=introductions.current?.actors[0].spawnPoint.warden;
      const cry=intro?.actors[0].guardian?.kind==='locksmith' ? 'steel' : intro?.actors[0].guardian?.kind==='bellwing' ? 'chime' : intro?.actors[0].guardian?.kind==='scarab' ? 'steel' : intro?.actors[0].ghost ? 'moan' : spirit==='beetle' ? 'growl' : spirit==='moth' ? 'chime' : spirit==='elder' ? 'rumble' : spirit==='toad' ? 'grunt' :
        spirit==='spore' ? 'hiss' : spirit==='bell' ? 'steel' : spirit==='knocker' ? 'grunt' : sound[cue];
      audio.playEnemy({sound:cry,strength:3,rate:spirit || cue==='demon' || cue==='yeti' ? .68 : 1,pan:0,submerged:false});
      if(cue==='wizard')audio.playEffect('wizardLaugh',.8);
      if(cue==='demon' || cue==='king')audio.playEffect('thunder',.62);
      if(intro?.actors[0].ghost)audio.shipBell();
      else if(cue==='bear' || cue==='yeti' || cue==='captain')audio.playEffect('landHard',.85);
    }
    return true;
  }

  function frame(now:number) {
    if(loading.hidden) pollController(now);
    if(shaft.dialog.open || shop.dialog.open || chart.open){last=now;requestAnimationFrame(frame);return;}
    if(atlas.open) {
      last=now;atlas.animate(now,graphics.density);requestAnimationFrame(frame);return;
    }
    const elapsed=last ? now-last : 0;
    const dt=menu.open ? 0 : Math.min(elapsed/1000,.1)*(stridePreview?.slow ? .25 : 1);last=now;
    if(hasStarted && !menu.open){
      const {x,y}=game.player.translation();
      audio.updateMusic(gameplayTheme(game,chapter,x,y));
    }
    // The pose and particles get their own clock. No missed physics ticks,
    // oxygen drain, map time or controller actions accumulate during the lift.
    if(lift){
      const before=lift.age;
      if(!document.hidden)lift.age+=dt;
      if(lift.crown){
        const age=lift.age;
        knockBeats(before,age,crownBeats,index=>{
          audio.shellKnock();
          if(index===0)storySpeech.textContent='Three knocks from a spiral shell beneath your feet.';
        });
        extras.shell(age-crownBeats[0]);
        crownTitle.style.opacity=String(T.MathUtils.smoothstep(age,.42,.94)*(1-T.MathUtils.smoothstep(age,crownSeconds-.55,crownSeconds)));
      }
      if(lift.age<(lift.crown ? crownSeconds : liftSeconds)){
        lift.pose(lift.age/liftSeconds);
        const {x,y}=showcase.group.position;
        pickupEffects.update(time+lift.age,x,y+.55);
        renderer.render(scene,camera);
        requestAnimationFrame(frame);
        return;
      }
      lift.finish();
      endLift();
    }
    time+=dt;
    if(!chestScene)updateMapClock(elapsed);
    followPortal(dt);
    if(atlas.open) {requestAnimationFrame(frame);return;}
    updateIntro(dt);acc=portalTravel ? 0 : acc+dt;
    game.weather.sync(storySave?.elapsedMs ?? 0);
    const respawns=game.respawns,drillWasCooling=game.drillCoolingDown;
    let pickupsThisFrame:Upgrade[]|undefined;
    const beat=chestScene?.advance(document.hidden ? 0 : dt);
    const item=beat?.item;
    const gearFind=typeof item==='object' ? item : undefined;
    if(chestScene){
      acc=0;
      if(typeof item==='string'){
        if(isUpgrade(item))pickupsThisFrame=[item];
        else{
          const relic=treasures.find(t=>t.id===item)!;
          game.expedition!.newReward=relic;
          showStatus(relic.label);
          messageUntil=time+3;
        }
      }
      if(gearFind){
        showStatus(()=>gearFind.name+' · '+(usingPad?'Hold Y':touch?'Tap the backpack':'Press L')+' to equip');
        messageUntil=time+3.5;
      }
      if(beat?.done)chestScene=undefined;
    }
    let keyPickup:{x:number;y:number}|undefined;
    const coinsBefore=game.expedition?.purse.coins ?? 0;
    const findsBefore=game.expedition?.relics.size ?? 0;
    while(acc>=STEP) {
      if(watchingEscape()){priorPosition=game.player.translation();acc-=STEP;continue;}
      if(advanceBossIntro()){
        acc-=STEP;
        continue;
      }
      if(tombPreview && game.expedition && !game.expedition.relics.has('frostRune')){
        const p=game.player.translation();
        if(Math.abs(p.x-plinth)<.74 && p.y>=109 && p.y<110.85){
          game.expedition.relics.add('frostRune');
          audio.playEffect('portalBlink',.57);
        }
      }
      if(game.rewardReveal){
        if(!game.rewardReveal.age)audio.puzzle('solved');
        game.step(0);
        acc-=STEP;
        continue;
      }
      if(game.bossEnding){
        const ending=game.bossEnding,age=ending.age;
        if(playingEnding!==ending){
          playingEnding=ending;
          const remaining=acc;
          clearInput();
          acc=remaining;
          swing=undefined;
          hitStop=0;
          audio.playEffect('landHard',.85);
        }
        game.step(0);
        if(!game.bossEnding){
          playingEnding=undefined;
          if(game.castle && ending.id==='king' && game.duel?.throne==='won'){
            audio.playEffect('portalWarp',.8);
            flashImpact(KEEP.cage,KEEP.throne+1,2.4);
            updateSceneAudio();
          }
          if(game===storyGame)saveStory();
        }
        if(age<.35 && ending.age>=.35)audio.playEffect('portalWarp',.68);
        if(age<burstAt && ending.age>=burstAt){
          audio.playEffect('thunder',ending.id==='demon' ? .92 : .55);
          audio.playEffect('portalBlink',.84);
        }
        priorPosition=game.player.translation();
        acc-=STEP;
        continue;
      }
      if(game.expedition?.city.busy){
        const {city}=game.expedition,t=city.age;
        if(!t){
          clearInput();
          skipIntroButton.lastChild!.textContent=' Skip';
          skipIntroButton.hidden=false;
          audio.playEffect('plateClick');
        }
        game.step(0);
        flowFrame++;
        const crossed=(s:number)=>t<s && city.age>=s;
        if(crossed(.35))audio.playEffect('gateCreak');
        if(crossed(1.7)||crossed(3.6)||crossed(5.5)||crossed(7.2))audio.playEffect('waterEnter',.95,false,{rate:.63});
        if(crossed(7.6)||crossed(8.9)||crossed(10.3))audio.playEffect('chain',.84);
        if(crossed(8.5))audio.playEffect('gateCreak');
        if(crossed(11.5)){audio.playEffect('latch');audio.puzzle('solved');}
        if(city.opened){skipIntroButton.hidden=true;skipIntroButton.lastChild!.textContent=' Skip intro';}
        priorPosition=game.player.translation();
        acc-=STEP;
        continue;
      }
      if(game.expedition?.tomb.busy || game.expedition?.abyss.busy){
        const scene=game.expedition.abyss;
        const vault=game.expedition.tomb,slots=vault.fitted.size,opened=vault.opened;
        const age=scene.age;
        if(scene.busy && !age)clearInput();
        game.step(0);
        if(vault.fitted.size>slots)audio.puzzle('progress');
        if(!opened && vault.opened)audio.puzzle('solved');
        if(age<1.7 && scene.age>=1.7)audio.playEffect('gateCreak');
        if(age<2.7 && scene.age>=2.7)audio.playEffect('wizardLaugh');
        if(age<5.96 && scene.age>=5.96){audio.playEffect('thunder');audio.playEffect('landHard');}
        priorPosition=game.player.translation();
        acc-=STEP;
        continue;
      }
      // Only the mechanism moves while the player is off camera.
      if(game.trial?.hoistPreview){
        const {motion,hoistTime}=game.trial;
        game.step(0);
        flowFrame++;
        const now=game.trial.hoistTime;
        const crossed=(t:number)=>hoistTime<t && now>=t;
        if(game.trial.kind==='lantern'){
          if(crossed(lanternRig.warmStart))audio.playEffect('hookPlink',.65);
          if(crossed(lanternRig.chainStart))audio.playEffect('plateClick');
          if(crossed(lanternRig.liftStart))audio.playEffect('gateCreak');
        }else if(crossed(1.6))audio.playEffect('gateCreak');
        if(motion<1 && game.trial.open){
          audio.playEffect('landHard',.75);
          audio.puzzle('solved',game.inWater);
        }
        priorPosition=game.player.translation();
        acc-=STEP;
        continue;
      }
      if(game.machinery.busy){
        const view=game.machinery.preview!;
        if(!view.tick){clearInput();audio.playEffect('plateClick');}
        if(view.tick===view.start)audio.playEffect('gateCreak');
        game.machinery.tick(game);
        // The sluice simulates flow even while normal gameplay is paused.
        if(waterRevision!==game.cave.waterRevision)flowFrame++;
        if(game.machinery.chapelImpact){
          const {x,y}=game.machinery.chapelImpact;
          audio.playEffect('landHard');
          flashImpact(x,y,1.3);
          for(let dx=-2;dx<=2;dx++)burst(x+dx,y,'earth');
        }
        if(view.tick===view.stop){
          audio.playEffect('latch',.68);
          if(!view.closing)audio.puzzle('solved',game.inWater);
        }
        priorPosition=game.player.translation();
        acc-=STEP;
        continue;
      }
      if(reveal.current){
        const shot=reveal.step();
        if(shot.kind==='result')game.island?.moveRigging(STEP);
        if(shot.kind==='wharf'){
          if(game.island?.advanceFuse(game,STEP)){
            audio.playEffect('grenade',.8);
            flashImpact(shot.x,shot.y,2);
            for(let i=0;i<5;i++)burst(shot.x,shot.y+i-2,'wood');
            audio.puzzle('solved');
          }
        }else if(shot.kind==='crate'){
          const before=game.crateGateLift;
          if(shot.tick===shot.travel && before<1)audio.playEffect('gateCreak');
          if(shot.tick>=shot.travel)game.raiseCrateGate();
          if(gateFeedback.update(game.crateGateLift,true)==='solved')audio.puzzle('solved');
          if(!reveal.current)dialogue.say('plate');
        }else if(shot.kind==='drain' && game.alpine){
          if(shot.tick%2===0)game.cave.flow();
          flowFrame++;
          game.alpine.floatGate(game,STEP);
          if(shot.tick===shot.travel)audio.playEffect('gateCreak');
          checkFloatGate();
        }else if(shot.tick===shot.travel)audio.puzzle('solved',game.inWater);
        acc-=STEP;
        continue;
      }
      // Hold the contact pose for a few fixed ticks, without banking the
      // skipped time as a burst of movement or pausing the map clock.
      if(hitStop>0) {
        hitStop--;
        acc-=STEP;
        continue;
      }
      const alive=!game.dead;
      if(game===storyGame && storySave?.chapter===0)cottageSpell();
      const axis=alive ? horizontalMovement() : 0,vertical=alive ? verticalMovement() : 0;
      const aim=readToolAim(game.player.translation(),axis,vertical);
      const facing=opening() ? 1 : chapter && introTime!==null && !chasing() ? (storySave?.chapter===THRONE.id ? -1 : 1) : Math.abs(aim.direction.x)>.06 ? Math.sign(aim.direction.x) : game.facing;
      const usingTool=alive && !chasing() && !game.stunned && !keyPressHandled && itemUseHeld();
      if(alive && !handPressHandled && !usesAmmo(tool) && tool!=='drill' && tool!=='grapple' && !game.carrying) {
        const swingAim=usingTool ? aim : queuedAim;
        if(swingAim) {
          if(usingTool) retargetSwing(swingAim);
          if(startSwing(swingAim)) queuedAim=undefined;
        }
      }
      updateSwing();
      const drill=alive && tool==='drill' && (usingTool || drillTap);
      const newDrillPress=drillTap;
      drillTap=false;
      priorPosition=game.player.translation();priorFoot=game.footOffset;
      const before=alive && waterSurfaces.length && time>=nextSplash ? priorPosition : undefined;
      const beforeFoot=priorFoot;
      const drillRetarget=drill && !!game.drillDirection && (newDrillPress ||
        aim.keyboard && !!(axis || vertical) && !sameDirection(game.drillDirection,aim.direction));
      // Re-aim on pointer movement, then keep the line when the cursor stops.
      const drillDirection=(drill && (!game.drillDirection || drillRetarget || !aim.keyboard && (usingPad || drillMouseMoved)) ||
        tool==='drill' && !drill && game.drillHeat>0) ? aim.direction : undefined;
      drillMouseMoved=false;
      const respawnCount=game.respawns;
      const heartsBefore=game.hearts,oxygenBefore=game.oxygen;
      const armourBefore=game.expedition?.bearskin ?? game.goldshaft?.shield ?? 0;
      const fuelBefore=game.fuel;
      const onRope=game.grapple.deployed;
      const wasRolling=game.rolling, wasCooling=game.drillCoolingDown, wasOnFire=game.onFire;
      const wasStunned=game.stunned;
      const heard=game.expedition?.heardLocksmith;
      const answered=game.expedition?.answered.size;
      const underworld=game.expedition?.abyss;
      const waveBefore=underworld?.wave,shotsBefore=underworld?.bolts.length,fireBefore=underworld?.clock;
      const wasThrown=game.yeti?.thrown;
      const wasStolen=game.stolenPickup;
      const releasing=game.flood?.released,quenched=game.flood?.stopped;
      const cooled=game.cave.cooled;
      const islandOpen=game.island?.open,islandStage=game.island?.stage,plunge=game.island?.plunge;
      const shieldBefore=game.island?.shieldBroken,kegBefore=game.island?.barrel;
      const plateWasPressed=game.cratePlatePressed;
      const ridingCable=game.zipline;
      const cart=game.goldshaft?.carts.riding;
      const cartSpeed=cart?.speed ?? 0;
      const jumpingCart=cart && cartFlying(cart);
      const litBefore=game.litCables,wheelsBefore=game.wheelsLit;
      const pass=game.alpine,lit=pass?.lit.size,passOpen=pass?.open,passReleased=pass?.released;
      const trial=game.trial,wasOpen=trial?.open,wasReleased=trial?.released;
      const shutterLit=trial?.kind==='lantern' && trial.lights.some(Boolean);
      const grove=game.grove,groveOpen=grove?.open,progress=grove?.progress;
      const river=game.river,riverOpen=river?.open,riverStage=river?.stage,coilSealed=river?.coilSealed;
      const keyY=game.key?.y;
      const cooledStart=cooledTiles.length;
      const bridgeCaught=trial?.bridgeCaught;
      const braceAge=trial?.quarryAge ?? 0;
      const lastFire=game.camp,previousThrone=game.duel?.throne;
      const hadKey=game.hasKey,sealOpen=game.sealOpen,landings=game.landings;
      const rescue=game.duel?.rescue ?? 0;
      const jumpHeld=jumping();
      const previousTime=game.simulationTime;
      const mineOffset=game.goldshaft?.offset ?? 0;
      game.step(axis,{
        facing,
        swing:swing && (tool==='pickaxe' || tool==='shovel') ? {
          tool,x:swing.aim.direction.x,contactTick:swing.tick-swing.strikeTick,blocked:swing.blocked
        } : undefined,
        roll:vertical<=0 && (held.has('ShiftLeft')||held.has('ShiftRight')),
        jet:jetHeld(),drill,drillAim:drillDirection,drillRetarget,
        swim:jumpHeld || !onRope && vertical>0,stroke:jumpHeld,
        vertical:onRope ? 0 : vertical,grappleReel:onRope ? vertical : 0
      });
      if(game.goldshaft && game.goldshaft.offset!==mineOffset){
        const dy=game.goldshaft.offset-mineOffset;
        focusY+=dy;priorPosition.y+=dy;
        bursts.length=puffs.length=0;
        digHints.clear();
      }
      if(game.castle && game.duel && (previousThrone!==game.duel.throne || game.keyDoorOpened || hadKey!==game.hasKey))saveStory();
      if(game.camp!==lastFire){
        if(game.camp)glints(game.camp.x,game.camp.y+.45,7);
        saveStory();
        playWorldEffect('hookHit',undefined,.6);
        showStatus(standalone || replayReturn || debug ? 'Campfire · Rested' : 'Campfire · Progress saved');
        messageUntil=time+1.5;
      }
      if(game.expedition && wasStolen && !game.stolenPickup)updateToolHud();
      if(game.grove?.kind==='watch')for(const axe of watchAxes){
        if(Math.abs(priorPosition.x-axe.x)<9 && watchAngle(axe,previousTime)*watchAngle(axe,game.simulationTime)<0)
          playWorldEffect('pickaxeSwing',{x:axe.x,y:27},.86);
      }
      if(game.weather.kind==='thunderstorm' && thunderDue(previousTime,game.simulationTime)) {
        const strength=game.jungle ? .44 : Math.max(.45,1-Math.abs(priorPosition.x-54.5)/70);
        audio.playEffect('thunder',strength);
      }
      if(game.island) {
        const {id,stage,open,blast,volleyX}=game.island;
        if(id===200)for(const log of game.driftwood){
          if(log.load>.18 && log.load<=.18+STEP){
            playWorldEffect('gateCreak',log,.37);
            ripples.add(log.x-1,25,1,time);ripples.add(log.x+1,25,1,time);
          }
        }
        if(id===203 && !shieldBefore && game.island.shieldBroken){
          burst(27.5,31,'wood');playWorldEffect('woodThud',{x:27.5,y:31},.9);
        }
        if(id===212 && kegBefore && !game.island.barrel)splash(51,25,1,true,4,-13);
        if(volleyX && Math.abs(priorPosition.x-volleyX)<14) {
          playWorldEffect('landHard',{x:volleyX,y:28},.75);
          flashImpact(volleyX,28,.8);
        }
        if(id===214) {
          if(stage!==islandStage)playWorldEffect('chain',priorPosition,.52);
          const impact=game.island.barricadeImpactX;
          if(impact!==undefined && Math.abs(impact-priorPosition.x)<14){
            flashImpact(impact,27.85,.58);
            playWorldEffect('woodThud',{x:impact,y:27.85},.66);
          }
          const x=game.island.barricadeLatchedX;
          if(x!==undefined){
            playWorldEffect('woodThud',{x,y:27.5},.85);
            playWorldEffect('lockSnap',{x,y:27.5},.8);
          }
        } else if(id===202) {
          const skiff=game.island.escapeRaft;
          if(game.island.escapeSplash && skiff && Math.abs(skiff.x-camera.position.x)<halfWidth+3)
            splash(skiff.x,falls.pool,1,true,7,-24);
          if(plunge==='fall' && game.island.plunge==='landing') {
            const raft=game.island.pads[0];
            splash(raft.x-2,falls.pool,1,true,-9,-22);
            splash(raft.x+2,falls.pool,1,true,13,-22);
            audio.puzzle('solved');
          }
        } else if(!islandOpen && open && blast) {
          playWorldEffect('grenade',blast);
          if(id===212)audio.puzzle('solved');
          else confirmResult('blast',blast);
          flashImpact(blast.x,blast.y,2);
          for(let i=0;i<5;i++)burst(blast.x,blast.y+i-2,id===212?'wood':'earth');
        } else if(id===212 && stage===2 && islandStage===1){
          flashImpact(61,28,2);
          playWorldEffect('grenade',{x:61,y:28});
          for(let i=0;i<5;i++)burst(61,27+i,'wood');
          if(blast)showResult('wharf',blast,'wharf');
        } else if(stage!==islandStage || (!islandOpen && open)){
          if(id===209 && stage!==islandStage)playWorldEffect('hookPlink');
          else if(id===211 || id===207 || id===201 && !open)playWorldEffect('chain',priorPosition,.8);
          else if(id===213 || id===204)playWorldEffect('waterExit',priorPosition,.7);
          else playWorldEffect('plateClick');
          if(id===207)confirmResult('wreck',{x:40,y:25});
          else if(id===201 && !open)confirmResult('net',{x:36,y:32});
          else if(id!==218)audio.puzzle(open?'solved':'progress',game.inWater);
        }
      }
      if(river && !game.dead){
        if(!riverStage && river.stage && river.id===146){
          splash(22.5,25,1,true,3,-8);
          confirmResult('bloom',river.pads[0]);
        }
        if(river.id===146 && riverStage===1 && river.stage===2 && !game.hasKey && game.key)
          showResult('garden-key',game.key);
        if(river.coilSealed && !coilSealed)playWorldEffect('gateCreak');
        if(coilSealed && river.open && !river.coilSealed)playWorldEffect('chain');
        if(river.id===152 && river.stage!==riverStage)playWorldEffect('spinJump',undefined,.75);
        if(!riverStage && river.stage && river.id===149)audio.puzzle('progress',game.inWater);
        if(!riverStage && river.stage && river.id===142){
          playWorldEffect('woodThud');
          audio.puzzle('progress',game.inWater);
        }
        if(river.id===154 && river.stage===2 && riverStage===1)playWorldEffect('liftDing',river.pads[0]);
        if(!riverOpen && river.open){
          if(river.id===154){
            playWorldEffect('plateClick');
            audio.playEffect('chain',.72,game.inWater,{delay:.1});
            confirmResult('scales',{x:(scales.x+scales.liftX)/2,y:scales.axle});
          }else if(river.id===147 || river.id===143){
            audio.playEffect(river.id===147?'lockSnap':'woodThud',.75);
            audio.puzzle('progress');
          }
        }
        if(river.id===147 && game.key && keyY && keyY>26.85 && game.key.y===26.85 && !game.hasKey)
          confirmResult('cage',game.key);
      }
      if(grove && !game.dead){
        if(!groveOpen && grove.open){
          switch(grove.kind){
            case 'lift':
              playWorldEffect('plateClick');
              confirmResult('basket',grove.supports[0]);
              break;
            case 'cage':case 'branch':
              playWorldEffect(grove.kind==='cage'?'chain':'woodThud');
              audio.puzzle('progress');
              break;
            case 'sluice':confirmResult('sluice',grove.supports[0]);break;
            case 'bridge':
              audio.playEffect('landHard',.78);
              confirmResult('bridge',{x:49,y:28});
              break;
            case 'oak':confirmResult('oak',{x:73,y:36});break;
          }
        }
        if(grove.kind==='branch' && progress!==1 && grove.progress===1){
          playWorldEffect('landHard');
          confirmResult('ramp',{x:62,y:47});
        }
        if(grove.kind==='cage' && game.key && keyY && keyY>44.9 && game.key.y===44.9 && !game.hasKey)
          confirmResult('pulley',game.key);
      }
      if(game.flood?.released && !releasing){
        playWorldEffect('plateClick');
        audio.puzzle('progress');
      }
      if(game.flood?.stopped && !quenched) {
        playWorldEffect('steamHiss');
        playWorldEffect('hookHit',undefined,.65);
        for(let x=43.5;x<48;x++)burst(x,49,'steam');
        status.textContent='Lava stopped · The grille is rising';
        messageUntil=time+2;
      }
      if(trial){
        if(trial.kind==='lantern' && !shutterLit && trial.lights.some(Boolean) && !trial.released){
          audio.playEffect('hookPlink',.48);
          audio.puzzle('progress');
        }
        if(trial.kind==='quarry' && trial.braceCutAt.includes(braceAge))audio.playEffect('gateCreak',.65);
        if(trial.kind==='quarry' && !bridgeCaught && trial.bridgeCaught){
          audio.puzzle('progress');
          playWorldEffect('landHard',{x:22,y:36},.75);
          for(const x of [21.3,31.7])burst(x,36,'earth');
        }
        if(trial.hoistPreview && !wasReleased){
          clearToolInput();
          swing=queuedAim=undefined;
          audio.playEffect(trial.kind==='lantern'?'hookHit':'waterEnter',.75);
        } else if(trial.open && !wasOpen && (trial.kind==='quarry' || trial.kind==='fault')){
          audio.puzzle('solved');
          const x=trial.kind==='quarry'?26:23,y=trial.kind==='quarry'?32:46;
          playWorldEffect('landHard',{x,y});
          if(trial.kind==='fault')audio.playEffect('thunder',.55);
          for(let offset=-4;offset<=4;offset+=2) {
            if(trial.kind==='quarry') burst(x+offset,y,'earth');
            else if(puffs.length<smoke.instanceMatrix.count) {
              puffs.push({x:x+offset,y,z:1.04,vx:offset*.5,vy:1.2,age:0,
                life:.38,size:.52,color:collapseDustColor});
            }
          }
        } else if(trial.kind==='bell' && !wasOpen && trial.open){
          audio.playEffect('hookPlink',.85,true,{rate:.64});
          audio.puzzle('solved',true);
        } else if(trial.kind!=='basin' && ((trial.open && !wasOpen) || (trial.released && !wasReleased)))playWorldEffect('plateClick');
      }
      if(pass){
        if(!passReleased && pass.released){
          if(pass.id===125){
            const {left,right,bottom,bank}=hangingDrift;
            playWorldEffect('woodThud');
            burst(left-.5,bank+1,'wood');
            for(let x=left;x<right;x+=4)burst(x,bottom-.5,'wood');
          }else playWorldEffect('plateClick');
        }
        if(pass.fallingSnow && time>=nextSnowPowder){
          const {left,right,bottom}=hangingDrift;
          const y=bottom-pass.driftDistance;
          snowPowder(left,y,4);
          snowPowder(right,y,-4);
        }
        if(pass.id===125 && !passOpen && pass.open){
          const {left,right,bank}=hangingDrift;
          playWorldEffect('landHard');
          for(let x=left;x<right;x+=2)snowPowder(x,bank,x<(left+right)/2 ? 6 : -6);
        }
        if(pass.id===121 && lit!==pass.lit.size){
          playWorldEffect('waterEnter');
          audio.puzzle('progress',game.inWater);
          if(!showResult('drain'+pass.lit.size,{x:meltGate.x,y:meltBasin.floor+3},'drain'))
            audio.playEffect('gateCreak',.75);
        }else if(!passOpen && pass.open || lit!==pass.lit.size)
          audio.puzzle(pass.open?'solved':'progress',game.inWater);
        if(pass.id===121)checkFloatGate();
      }
      if(!sealOpen && game.sealOpen) playWorldEffect('plateClick');
      if(landings!==game.landings && game.island?.id!==216) playWorldEffect('portalBlink',undefined,.5);
      if(!plateWasPressed && game.cratePlatePressed) playWorldEffect('plateClick',game.crateGate?.plate);
      if(!ridingCable && game.zipline) playWorldEffect('hookHit',game.player.translation(),.45);
      if(cart && !cartFlying(cart)){
        const rail=railY(cart,cart.x);
        if(jumpingCart){
          playWorldEffect('woodThud',{x:cart.x,y:rail},.95);
          glints(cart.x,rail,6);
        }else if(Math.abs(cartSpeed)>4 && (!cart.speed || axis*cartSpeed<0) && time>=nextBrake){
          nextBrake=time+.5;
          audio.playEffect('gateCreak',.28,false,{rate:2.35});
          glints(cart.x-Math.sign(cartSpeed)*.38,rail+.08,6);
        }
      }
      if(game.litCables>litBefore)playWorldEffect('plateClick',game.player.translation(),.55);
      if(game.wheelsLit>wheelsBefore)playWorldEffect('portalBlink',game.player.translation(),.7);
      if(game===storyGame) {
        if(storySave?.chapter===2 && !cooled && game.cave.cooled){
          dialogue.say('bridge');
          audio.puzzle('solved');
        }
        // Twin Sluices can cool dozens of tiles in either order. Signal each pool once.
        if(storySave?.chapter===TWIN_SLUICES_CHAPTER && cooledBasins.size<2){
          for(let j=cooledStart;j<cooledTiles.length;j++){
            const x=cooledTiles[j]%game.cave.width,basin=x<43?0:1;
            if(cooledBasins.has(basin))continue;
            cooledBasins.add(basin);
            const cue=cooledBasins.size===2?'solved':'progress';
            const target={x:x+.5,y:Math.floor(cooledTiles[j]/game.cave.width)+1};
            if(cue==='solved')confirmResult('cooled',target);
            else audio.puzzle(cue);
          }
        }
        if(game.crateGate && !game.dead){
          const cue=gateFeedback.update(game.crateGateLift,game.crateOnPlate);
          const {x,y,height}=game.crateGate.tiles;
          if(cue==='preview' && !showResult('crate',{x:x+.5,y:y+height/2},'crate'))dialogue.say('plate');
          if(cue==='solved')audio.puzzle('solved');
        }
      }
      for(const blast of game.blasts)if(blast.age===0)explosionEffect(blast);
      for(const {x,y} of game.projectiles.impacts) {
        burst(x,y,'wood');
        playWorldEffect('landSoft',{x,y},.68);
      }
      if(alive)for(const shot of game.projectiles.shots)playWorldEffect(shot.fire ? 'burnIgnite' : 'hookFire',shot,.86);
      if(game.castle?.upper?.map.id===ENTRY.id && storyVisuals.lostGear.active){
        if(previousTime<1.46 && game.simulationTime>=1.46)dialogue.say('castle');
        if(previousTime<.18 && game.simulationTime>=.18) audio.playEffect('wizardTap',.66);
        if(previousTime<1.1 && game.simulationTime>=1.1){
          glints(gateSeal.x,gateSeal.y);
          audio.playEffect('portalBlink',.48);
        }
      }
      if(game.castle && alive) for(const cue of game.castle.events) {
        if(cue.type==='key') keyPickup=cue;
        else if(cue.type==='shatter'){
          playWorldEffect('landHard',cue);
          flashImpact(cue.x,cue.y,1);
          for(let dy=-1;dy<=1;dy++)burst(cue.x,cue.y+dy,'earth');
        }
        else if(cue.type==='apparition')playWorldEffect('wizardLaugh',cue,.54);
        else if(cue.type==='release')playWorldEffect('plateClick',cue,.76);
        else if(cue.type==='swing' && game.castle.upper?.map.id===231){
          audio.choirPipe(Math.abs(cue.x-game.player.translation().x));
          playWorldEffect('pickaxeSwing',cue,.52);
        }
        else playWorldEffect(({open:'hookHit',drop:'landHard',snap:'hookHit',
          swing:'pickaxeSwing'} as const)[cue.type],cue,.86);
        if(cue.type==='key' || cue.type==='open') {
          status.textContent=cue.type==='key' ? 'Castle key found!' : 'Door unlocked · Checkpoint';
          messageUntil=time+1.4;
        }
      }
      if(game.expedition?.openedShortcut){
        const door=game.expedition.openedShortcut;
        playWorldEffect('gateCreak',door);
        if(door===game.expedition.cove.grate){
          playWorldEffect('plateClick',game.player.translation());
          confirmResult('boot-vault',{x:door.x,y:door.y+1.5});
        }
      }
      if(game.expedition?.boltClick && game.keyDoor){
        playWorldEffect('hookHit',game.keyDoor,.75);
        audio.puzzle('progress');
      }
      if(game.keyDoorOpened && game.keyDoor) playWorldEffect('hookHit',game.keyDoor,.86);
      if(!hadKey && game.hasKey) {
        keyPickup=game.key ?? treasures.find(t=>t.id==='key');
        if(game.castle && game.duel && game.keyDoor)
          showResult('throne-door',{x:game.keyDoor.x+2.7,y:game.keyDoor.y+1.6});
        if(game.island?.id===215 && game.keyDoor)
          showResult('brig-door',{x:game.keyDoor.x,y:game.keyDoor.y+2});
        showStatus(game.flood?.locked ? 'Cistern key found. Use it at the brass wheel.' :
          pass?.id===127 ? 'Brass key found. Use it at the valve.' : 'Brass key found.');
        messageUntil=time+2;
      }
      if(game.pickedUp.length) (pickupsThisFrame ??= []).push(...game.pickedUp);
      const lostHeart=game.hearts<heartsBefore;
      if(armourBefore>(game.expedition?.bearskin ?? game.goldshaft?.shield ?? 0) && !game.dead){
        const pos=game.player.translation();
        glints(pos.x,pos.y,9,true);
        audio.playEffect('hammer',.8,game.inWater,{rate:1.28});
      }
      if(fuelBefore>0 && !game.fuel && game.jetting && time>=nextSputter){
        nextSputter=time+1;
        const pos=game.player.translation();
        burst(pos.x-game.facing*.35,pos.y-.24,'steam');
        audio.playEffect('scuff',.8,game.inWater,{rate:1.58});
        audio.playEffect('lockSnap',.52,game.inWater,{delay:.09,rate:.76});
      }
      if(lostHeart) showHearts(game.hearts,heartsBefore,game.maxHearts);
      const drowning=lostHeart && game.lastDamage==='oxygen';
      if(lostHeart && !drowning) playWorldEffect(game.lastDamage==='shock' ? 'eelShock' : 'hurt');
      if(lostHeart && (game.knockdown || game.lastDamage==='sabre' || game.lastDamage==='stab')) {
        const heavy=game.lastDamage!=='stab';
        hitStop=heavy ? 4 : 2;
        flashImpact(priorPosition.x,priorPosition.y,heavy ? .95 : .65);
        playWorldEffect(heavy ? 'enemyThump' : 'enemySlap');
      }
      if(lostHeart && (game.lastDamage==='club' || game.lastDamage==='poison' || game.lastDamage==='magic')) {
        hitStop=game.lastDamage==='club' ? 4 : 2;
        flashImpact(priorPosition.x,priorPosition.y,.85);
      }
      for(const {x,y,vx,monster} of game.snowballImpacts) {
        snowPowder(x,y-.29,-vx*.36);
        if(!monster) playWorldEffect('shovelDirt',{x,y},.40);
      }
      for(const icicle of game.icicles) if(icicle.event) {
        const shattered=icicle.event==='shatter';
        const point={x:icicle.x,y:shattered ? icicle.tipY : icicle.anchorY-.18};
        playWorldEffect(shattered ? 'landHard' : 'hookPlink',point,shattered ? .61 : .46);
        scatterIce(point.x,point.y,shattered);
      }
      const engine=game.activeBoss?.centipede;
      const guardian=game.activeBoss?.guardian;
      if(alive && guardian?.cue){
        if(guardian.cue==='toll'){
          audio.shipBell();
          scatterIce(game.activeBoss!.x,game.activeBoss!.y+.15,true);
        }else if(guardian.kind==='locksmith' && guardian.shots.length){
          const key=guardian.shots[0],y=game.activeBoss!.y+key.y;
          playWorldEffect(guardian.cue,{x:key.x,y},.74);
          if(guardian.phase==='strike')flashImpact(key.x,y-.65,.7);
        }else playWorldEffect(guardian.cue,game.activeBoss!.center,.74);
      }
      const spectre=game.activeBoss?.ghost;
      if(alive && spectre?.cue){
        if(spectre.cue==='toll')audio.shipBell();
        else playWorldEffect(({draw:'hookPlink',cut:'pickaxeSwing',rest:'waterExit',drift:'portalWarp'} as const)[spectre.cue],game.activeBoss!.center,.64);
      }
      if(alive && engine?.cue){
        playWorldEffect(engine.cue,engine.head,.73);
        if(engine.cue==='landHard' || engine.cue==='shovelDirt')
          flashImpact(engine.head.x,engine.head.y-.38,.6);
      }
      if(alive && game.webs && (!game.surface || game.activeBoss===game.webSpider)) {
        if(game.webs.fired && game.webSpider) playWorldEffect('hookFire',game.webSpider.center,.68);
        const impact=game.webs.impact;
        if(impact) {
          playWorldEffect('hookHit',impact.position,.65);
          spiderWebs.burst(impact,time);
        }
        const stolen=game.stolenPickup;
        if(stolen && stolen!==wasStolen) {
          if(impact) spiderWebs.steal(impact.position,stolen,time);
          if(pendingEquip===stolen.kind) pendingEquip=null;
          if(tool===stolen.kind) selectTool('hands');
          updateToolHud();
          const item=upgrades[stolen.kind].name;
          if(!dialogue.say('stolen',item)) {
            status.textContent=`The spider stole your ${item}. Pick it up from the web!`;
            messageUntil=time+3.4;
          }
        }
      }
      if(alive && underworld && game.activeBoss){
        const boss=game.activeBoss;
        if(waveBefore===-1 && underworld.wave>=0){
          playWorldEffect('landHard',boss);
          flashImpact(boss.x,boss.y+.2,1.8);
        }
        if(underworld.bolts.length>(shotsBefore ?? 0)){
          if(boss.demon && underworld.movement===3)audio.playEnemy({sound:'moan',strength:3,rate:1.15-underworld.clock*.2,pan:0,submerged:false});
          else playWorldEffect(boss.king?'hookPlink':'wizardTap',boss.center);
        }
        if(underworld.marks.length && fireBefore!==undefined && fireBefore<1.18 && underworld.clock>=1.18)
          playWorldEffect('thunder',boss.center,.65);
      }
      const bell=game.expedition?.abyss.bell;
      if(alive && bell?.attackTime===0)audio.shipBell();
      const slam=bell?.slam ?? game.king?.slam ?? (game.goldshaft ? game.activeBoss?.slam : undefined);
      if(alive && slam?.impact){
        const {origin:x,floor:y}=slam;
        playWorldEffect('landHard',{x,y});
        flashImpact(x,y+.2,1.4);
      }
      if(game.expedition && alive){
        if(!heard && game.expedition.heardLocksmith)audio.vaultKnocks();
        if(answered!==game.expedition.answered.size){
          if(game.expedition.descentComplete)audio.vaultKnocks();
          else audio.playEffect('plateClick',.6);
        }
      }
      if(game.duel && alive && (!game.surface || game.activeBoss===game.duel.boss)) {
        const {boss,fired,blink}=game.duel;
        if(fired) playWorldEffect('wizardTap',boss.center);
        if(blink===1) playWorldEffect('portalBlink',boss.center);
        if(!rescue && game.duel.rescue>0)dialogue.say('rescue');
        if(rescue<.63 && game.duel.rescue>=.63) playWorldEffect('portalWarp',chapter!.portal!);
      }
      if(alive && game.yeti && (!game.surface || game.activeBoss===game.yeti.boss)) {
        const {event,impact,boss}=game.yeti;
        if(wasThrown && !game.yeti.thrown && game.grounded) {
          dialogue.say('tossed');
          const {x,y}=game.player.translation();
          snowPowder(x,y-game.footOffset,-7);
          snowPowder(x,y-game.footOffset,7);
        }
        if(event==='windup' || event==='grab') playWorldEffect('trollGrunt',boss.center);
        if(event==='fire' || event==='toss') playWorldEffect('spinJump',boss.center);
        if(impact) {
          playWorldEffect('landHard',impact);
          snowPowder(impact.x,impact.y,-7);
          snowPowder(impact.x,impact.y,7);
        }
        if(boss.justFading) playWorldEffect('portalBlink',boss.center);
      }
      for(const monster of game.monsters) {
        if(monster.king || monster.kind==='wizard' || monster.kind==='yeti') continue;
        const breach=monster.breach;
        if(breach?.splash){
          if(Math.abs(monster.x-camera.position.x)<halfWidth && Math.abs(breach.surface-focusY)<halfHeight)
            splash(monster.x,breach.surface,1,breach.splash==='in',monster.facing*2.7,breach.splash==='in'?-6:5);
          breach.splash=null;
        }
        const attack=monster.attackTime;
        if(monster.travel?.departing && monster===game.activeBoss){
          const style=monster.spawnPoint.warden;
          playCombatEffect(monster,style==='bell' || style==='spore' ? 'portalWarp' : style==='toad' ? 'waterExit' :
            style==='elder' ? 'gateCreak' : style==='moth' ? 'hookFire' : 'enemyThump',monster.center,.55);
        }
        if(monster.spawnPoint.warden==='wyrm' && monster.dive){
          if(monster.dive===1.36)playCombatEffect(monster,'waterExit',monster.center,.7);
          if(monster.dive<.38 && monster.dive+STEP>=.38){
            splash(monster.diveTo,monster.spawnPoint.y,1,false,0,6);
            playCombatEffect(monster,'waterExit',monster.center,1);
          }
        }
        if(monster.spell && attack!==null){
          const style=monster.spell,release=monster.rules.windup;
          if(attack===0)playCombatEffect(monster,style==='elder' || style==='knocker' ? 'gateCreak' :
            style==='beetle' || style==='hart' ? 'enemyThump' : 'portalWarp',monster.center,.65);
          if(attack>=release && attack-STEP<release)playCombatEffect(monster,style==='hart' || style==='beetle' ||
            style==='knocker' ? 'landHard' : 'hookFire',monster.center,.96);
          continue;
        }
        if(monster.caster && attack!==null){
          const release=monster.rules.windup;
          if(attack===0)playCombatEffect(monster,monster.caster==='elder' ? 'gateCreak' : monster.caster==='moth' ? 'portalWarp' : 'waterExit',monster.center,.64);
          if(attack>=release && attack-STEP<release)playCombatEffect(monster,monster.caster==='elder' ? 'landHard' :
            monster.caster==='moth' ? 'hookFire' : 'enemyThump',monster.center,.9);
          continue;
        }
        if(monster.boss==='bear' && attack!==null){
          const launch=monster.rules.windup;
          if(attack>=BEAR_ROAR_AT && attack-STEP<BEAR_ROAR_AT){
            const dx=monster.x-game.player.translation().x;
            audio.playEnemy({sound:monster.spawnPoint.warden==='beetle' ? 'growl' : 'bearRoar',strength:3.3,rate:1,pan:Math.max(-.65,Math.min(.65,dx/15)),submerged:false});
          }
          if(attack>=launch && attack-STEP<launch){
            playCombatEffect(monster,'landHard',monster.center,1);
            if(monster.pawSlam){
              for(const side of [-1,1])skidDust(monster.x,monster.y,0,side*7);
            }
          }
          if(attack>=launch+monster.rush && attack-STEP<launch+monster.rush)
            playCombatEffect(monster,'shovelDirt',monster.center,.9);
          continue;
        }
        if(monster.gargoyle){
          if(monster.gargoyle.phase==='wake' && !monster.gargoyle.unfold)
            playCombatEffect(monster,'landHard',monster.center,.68);
          continue;
        }
        if(monster.kind==='ram' || monster.kind==='bear') {
          if(attack===0) playCombatEffect(monster,'trollGrunt',monster.center,.68);
          if(attack!==null && attack>=monster.rules.windup && attack-STEP*monster.attackRate<monster.rules.windup) {
            snowPowder(monster.x,monster.y,-monster.facing*6);
            playCombatEffect(monster,'landHard',monster.center,.85);
          }
          continue;
        }
        if(monster.kind==='gnome') {
          if(attack===0 && monster.inSnow) {
            snowPowder(monster.x,monster.y,-3);
            snowPowder(monster.x,monster.y,3);
            playCombatEffect(monster,'shovelDirt',monster.center,.5);
          }
          if(attack!==null && attack>=monster.rules.windup && attack<monster.rules.windup+STEP)
            playCombatEffect(monster,'spinJump',monster.center,.55);
          continue;
        }
        if(monster.ceiling) {
          if(monster.ceiling.launched) playCombatEffect(monster,monster.kind==='bat' ? 'spinJump' : 'spiderHiss',monster.center,.68);
          continue;
        }
        if(monster.cannon) {
          if(monster.cannon.fired) {
            const x=monster.x+monster.facing*MUZZLE_X,y=monster.y+MUZZLE_Y;
            playCombatEffect(monster,'landHard',{x,y});
            playCombatEffect(monster,'hookFire',{x,y});
            for(let i=0;i<graphics.count(8) && puffs.length<smoke.instanceMatrix.count;i++) {
              puffs.push({x,y,z:1.26,vx:monster.facing*(.6+Math.random()*2.2),vy:Math.random()*2,
                age:0,life:.32+Math.random()*.32,size:.6+Math.random()*.85,color:normalSmokeColor});
            }
          }
          const impact=monster.cannon.impact;
          if(impact) {
            const wet=game.cave.isWaterAt(impact.x,impact.y);
            burst(impact.x,impact.y,wet ? 'steam' : 'earth');
            playCombatEffect(monster,wet ? 'waterEnter' : 'enemyThump',impact);
          }
          continue;
        }
        if(monster.arsenal) {
          const {fired,shot,explosion,impact,action,elapsed}=monster.arsenal;
          if(monster.arsenal.diving)playCombatEffect(monster,'spinJump',monster.arsenal.flight!.position,.75);
          if(action && elapsed===0)playCombatEffect(monster,action==='pistol'?'plateClick':'steamHiss',monster.center,.55);
          if(fired)playCombatEffect(monster,shot?.kind==='pistol'?'pistol':'shovelSwing',fired);
          if(impact)burst(impact.x,impact.y,'earth');
          const smokeAt=explosion ?? (shot?.kind==='pistol' ? fired : null);
          if(smokeAt) {
            const {x,y}=smokeAt;
            for(let i=0;i<graphics.count(explosion?14:4) && puffs.length<smoke.instanceMatrix.count;i++) {
              puffs.push({x,y,z:1.26,vx:explosion?(Math.random()-.5)*6:monster.facing*(.4+Math.random()*1.7),
                vy:Math.random()*2+1,age:0,life:explosion ? .68 : .34,size:explosion ? 1.4 : .6,
                color:monster.spawnPoint.warden==='spore' ? sporeColors[1] : explosion ? overheatedSmokeColor : normalSmokeColor});
            }
          }
          if(explosion)explosionEffect(explosion,monster.spawnPoint.warden==='spore');
        }
        if(monster.sabre) {
          const cue=monster.sabre.windup-monster.sabre.drive+.035;
          if(attack!==null && attack>=cue && attack-STEP*monster.attackRate<cue) {
            if(monster.sabre.move==='overhead') playCombatEffect(monster,'pickaxeSwing',monster.center,1.55);
            else playCombatEffect(monster,'shovelSwing',monster.center,1.25);
          }
          continue;
        }
        if(monster.kind==='shark') {
          if(attack===0) playCombatEffect(monster,'waterExit',monster.center,.7);
          if(attack!==null && attack>=monster.rules.windup && attack-STEP*monster.attackRate<monster.rules.windup)
            playCombatEffect(monster,'enemyThump',monster.center,1.15);
          continue;
        }
        if(monster.kind==='archer' || monster.kind==='cinderMaw') continue;
        if(monster.kind==='cactus' || monster.kind==='mummy' || monster.kind==='scorpion' || monster.kind==='vampire' ||
          monster.kind==='knight' || monster.kind==='swordsman' || monster.kind==='axeman') {
          const cue=monster.rules.windup-.13;
          if(attack!==null && attack>=cue && attack-STEP*monster.attackRate<cue)
            playCombatEffect(monster,monster.kind==='cactus' || monster.kind==='swordsman' ? 'shovelSwing' :
              monster.kind==='axeman' || monster.kind==='knight' ? 'pickaxeSwing' : 'enemySlap',monster.center,.85);
          continue;
        }
        if(monster.kind==='bandit') {
          const cue=monster.rules.windup-.145;
          if(attack!==null && attack>=cue && attack-STEP*monster.attackRate<cue)
            playCombatEffect(monster,'pickaxeSwing',monster.center,1.15);
          continue;
        }
        if(monster.kind==='monkey' && attack===0){
          const p=game.player.translation(),dx=monster.x-p.x;
          audio.playEnemy({sound:'chatter',strength:1.55*combatGain(Math.hypot(dx,monster.y-p.y),false),
            rate:1.12,pan:Math.max(-.65,Math.min(.65,dx/15)),submerged:game.inWater});
        }
        if(monster.kind==='monkey' || monster.kind==='crab') {
          if(attack!==null && attack>=monster.rules.windup && attack-STEP*monster.attackRate<monster.rules.windup)
            playCombatEffect(monster,monster.kind==='crab' ? 'hookHit' : 'pickaxeSwing',monster.center,.7);
          continue;
        }
        if(attack===0 || monster.countering && attack!==null && attack<=STEP*monster.attackRate)
          playCombatEffect(monster,monster.kind==='wolf' || monster.kind==='crocodile' || monster.kind==='piranha' ? 'enemySlap' :
            monster.kind==='troll' ? 'trollGrunt' : 'spiderHiss',monster.center);
        if(monster.kind!=='troll') continue;
        if(attack!==null && attack>=TROLL_BASH_WINDUP && attack-STEP*monster.attackRate<TROLL_BASH_WINDUP) {
          const x=monster.x+monster.facing*monster.rules.reach*.73;
          playCombatEffect(monster,'landHard',{x,y:monster.y+.12},.72);
          if(monster.caveTroll) burst(x,monster.y+.05,'earth');
          else snowPowder(x,monster.y,monster.facing*5);
        }
      }
      if(!wasStunned && game.stunned) {
        if(game.knockdown) {
          const {x,y}=game.player.translation();
          burst(x,y-.55,'earth');
        }
        swing=queuedAim=undefined;
        drillSpinUntil=0;
        lastDownTap=-Infinity;
        clearToolInput();
        status.textContent=game.knockdown ? 'Bowled over! Jump the charge and hit his back.' : game.yeti?.grabbing ? 'Caught!' : 'Stunned!';
        messageUntil=time+.7;
      }
      const ranOutOfAir=oxygenBefore>0 && game.oxygen===0;
      if((ranOutOfAir || drowning) && time>=nextDrownCue) {
        audio.playEffect('drown',1,true);
        nextDrownCue=time+.5;
      }
      const flow={...game.cave.nearbyFlow};
      if(game.flood && !game.flood.stopped && game.flood.surface<game.flood.high) {
        const distance=Math.abs(game.flood.surface-game.player.translation().y);
        flow[game.flood.kind]+=.25*Math.max(0,1-distance/12);
      }
      const waterVolume=Math.sqrt(T.MathUtils.clamp((flow.water-.012)/1.1,0,1));
      const lavaVolume=Math.sqrt(T.MathUtils.clamp((flow.lava-.008)/.38,0,1));
      waterFlowVolume+=(waterVolume-waterFlowVolume)*FLOW_VOLUME_BLEND;
      lavaFlowVolume+=(lavaVolume-lavaFlowVolume)*FLOW_VOLUME_BLEND;
      // Start even for a one-row drop, then let the grains settle softly.
      const sand=Math.min(1,Math.sqrt(game.cave.nearbySand)*.52);
      sandVolume=Math.max(sand,sandVolume*(1-FLOW_VOLUME_BLEND));
      if(game.jumped) {
        if(playerSnow>0) shakeOffSnow();
        playWorldEffect('jump',game.player.translation(),game.spinning ? .35 : 1);
        if(game.spinning) playWorldEffect('spinJump');
      } else if(game.rolling || game.inWater || game.onFire || respawnCount!==game.respawns) {
        playerSnow=0;
      } else if(chapter?.mountain!==undefined && game.grounded && !game.dead && !game.jetting &&
          !game.drilling && game.isSkyExposed()) {
        playerSnow=Math.min(1,playerSnow+STEP/SNOW_BUILDUP_SECONDS);
      }
      if(game.landingSpeed>=3) {
        landedAt=time;
        nextFootstep=time+.14;
        const landed=game.player.translation();
        const feet={x:landed.x,y:landed.y-game.footOffset+.06};
        const sound=stepSound(game.groundMaterial,game.cave.isWaterAt(feet.x,feet.y));
        if(chasing() && game.knockdown){
          playWorldEffect('landHard',feet,.72);
          for(const side of [-1,1])skidDust(feet.x,feet.y,0,side*5);
        }else{
          if(game.landingSpeed>=17)playWorldEffect('landHard',feet);
          if(game.landingSpeed<17 || sound!=='landSoft')playWorldEffect(sound,feet,sound==='landSoft'?1:.74);
        }
      }
      if(!wasRolling && game.rolling) {
        playWorldEffect('ballTransform');
        setRollLesson('learned');
        if(rollNotice.parentNode) { rollNotice.remove();messageUntil=0; }
      }
      if(!wasCooling && game.drillCoolingDown) playWorldEffect('drillOverheat');
      if(!wasOnFire && game.onFire) audio.playEffect('burnIgnite');
      if(game.grappleImpact) {
        const {point,direction,kind,material}=game.grappleImpact;
        const bounced=kind==='bounce';
        if(kind==='enemy' && game.worldBoss?.arsenal && game.worldBoss.blockFlash)playWorldEffect('hookPlink',point);
        if(kind!=='enemy') playWorldEffect(bounced ? 'hookPlink' : 'hookHit',{x:point.x-direction.x*.08,y:point.y-direction.y*.08});
        hookImpactTime=time;
        hookFlash.position.set(point.x,point.y,1.43);
        hookFlash.material.color.setHex(bounced ? 0xfff1cc : 0xffd393);
        if(kind!=='enemy') drillSparks(point.x,point.y,direction.x,direction.y,bounced ? material : undefined);
      }
      if(game.drillCoolingDown) drillSpinUntil=0;
      else if(game.drillDirection) drillSpinUntil=time+.17;
      if(game.drillImpact && game.drillDirection && time>=nextDrillSparks) {
        const {x,y,material,tile}=game.drillImpact;
        if(tile){
          if(hintsChoice.checked)digHints.blocked(game,'drill',aim,{x,y,material,tile},time);
          // The contact is sampled before drilling. Only ring against a face that resisted the bit.
          const i=tile.x+tile.y*game.cave.width;
          if(time>=nextBitClang && game.cave.solid[i] && !game.cave.mineable(i,'drill')){
            audio.playEffect('hammer',.58,game.inWater,{rate:1.55});
            nextBitClang=time+.75;
          }
        }
        drillSparks(x,y,game.drillDirection.x,game.drillDirection.y,material);
        nextDrillSparks=time+.035;
      }
      if(alive && game.dead) {
        if(game===storyGame)saveStory();
        swing=queuedAim=undefined;
        drillSpinUntil=0;
        lastDownTap=-Infinity;
        mouseJetHeld=false;
        clearToolInput();
        pickupEffects.clear();
      }
      if(respawnCount!==game.respawns) {
        priorPosition=game.player.translation();priorFoot=game.footOffset;
        swing=queuedAim=undefined;drillSpinUntil=0;lastDownTap=-Infinity;crouchBlend=hipAdjustment=spinTuck=0;
        walkCycle.reset();
      }
      if(before && !game.dead && respawnCount===game.respawns) {
        const after=game.player.translation();
        const vx=(after.x-before.x)/STEP,vy=(after.y-before.y)/STEP;
        if(Math.hypot(vx,vy)>.35) {
          // Sample the base of the current form at both ends of the step.
          const crossing=waterCrossing(waterSurfaces,{x:before.x,y:before.y-beforeFoot},
            {x:after.x,y:after.y-game.footOffset});
          if(crossing) {
            splash(crossing.x,crossing.y,crossing.cap,crossing.entering,vx,vy);
            nextSplash=time+.075;
          }
        }
      }
      acc-=STEP;flowFrame++;
      if(pickupsThisFrame || game.expedition?.newReward){acc=0;break;}
    }
    audio.flushDemolition();
    const findReward=game.goldshaft?.newFind ? game.goldshaft.notice : '';
    if(game.goldshaft && hasStarted && !menu.open){
      const mine=game.goldshaft;
      if(mine.notice && !findReward){
        const text=mine.notice;
        const repair=text.endsWith(' · '+mine.repairTip);
        const warning=text.startsWith('Tremor') || text==='Emergency tank engaged' || repair;
        const brief=repair && hintsChoice.checked;
        if(!brief || !text.includes('%')){
          mine.feedback.post(warning?'warning':text.includes('+')?'reward':'notice',
            brief ? text.slice(0,-mine.repairTip.length-3) : text);
        }
      }
      mine.notice='';
      if(mine.deposited || now>mineSaveAt){mine.deposited=false;saveMine();}
    }
    drain.update(game);
    tomb.update(game,time,graphics.settings.shake);
    const pendingGold=chestScene && chestScene.age<chestScene.goldAt ? chestScene.claim.gold : 0;
    shop.update(usingPad,(controlsLocked() && !chestScene) || !hasStarted || game.dead,pendingGold);
    chart.button.hidden=menu.open || !hasMap();
    const mapLabel=usingPad ? 'Map · View' : touch ? 'Map' : 'Map · M';
    if(chart.button.title!==mapLabel){
      chart.button.title=mapLabel;
      chart.button.setAttribute('aria-label',mapLabel);
    }
    if(hasEquipment()){
      const mine=game.goldshaft;
      if(loadout.button.parentNode!==hudActions)hudActions.prepend(loadout.button);
      loadout.update(mine,usingPad,touch);
      if(mine?.newFind && !shop.hud.hidden){
        const item=mine.newFind;
        mine.newFind=undefined;
        const p=game.player.translation();
        const origin=new T.Vector3(p.x,p.y+1,1.42).project(camera);
        pickupEffects.flyToSlot('relic',loadout.button,(origin.x+1)*screenWidth/2,(1-origin.y)*screenHeight/2,{sprite:findIcon(item)});
        showStatus(()=>item.name+' · '+(usingPad?'Hold Y':touch?'Tap the backpack':'Press L')+' to equip'+
          (findReward?'\n'+findReward:''));
        messageUntil=time+3.5;
      }
    }else if(loadout.button.parentNode)loadout.button.remove();
    const goldCollected=game.expedition && game.expedition.purse.coins>coinsBefore;
    const smallFind=keyPickup || (game.expedition && game.expedition.relics.size>findsBefore);
    if(game.expedition && hasStarted && !menu.open){
      const e=game.expedition;
      if(e.newReward?.id==='crown')e.notice='';
      if(e.notice) {
        status.textContent=e.notice;
        e.notice='';messageUntil=time+2.4;
        if(!goldCollected && !smallFind && !game.expedition.newReward)playWorldEffect('portalBlink',game.player.translation());
      }
      if(now>saveAt || savedRevision!==e.revision || pickupsThisFrame || game.keyDoorOpened)saveWorld();
      if((!store && !debug && !standalone && !rehearsal || storageFailed) && !chart.button.dataset.warned){
        chart.button.dataset.warned='1';
        status.textContent='Local save unavailable · This session only';messageUntil=time+4;
      }
    }
    const acquired=pickupsThisFrame?.filter(kind=>game.owned.has(kind));
    if(acquired?.length) {
      const kind=acquired[acquired.length-1];
      if(acquired.includes('roll')) setRollLesson('learning');
      for(const upgrade of acquired) pickupEffects.play(upgrade,time,game.facing);
      const equipment=acquired.filter(isEquipment).at(-1);
      if(equipment) pendingEquip=game.dead || !selectTool(equipment) ? equipment : null;
      if(game===storyGame && (!equipment || pendingEquip)) saveStory();
      updateToolHud();
      if(!equipment && kind==='roll') {
        if(game.trial?.kind!=='vault') showRollNotice(true);
      }
      else if(kind==='gravityBoots' && game.expedition){
        playWorldEffect('gateCreak',game.expedition.cove.grate);
        showStatus(()=>'Stand on the submerged plate. '+(usingPad?'L3':'B or tap the boots')+' to switch between walking and swimming.');
      }
      else if(kind==='jet' && chapter?.forest) showStatus('Jet pack acquired. Hold F or Fly to climb. Land and release Fly to refuel.');
      else if(kind==='ballBoost' && !game.owned.has('roll')) showStatus('Ball boost acquired. Find the spider queen for Ball Roll.');
      else if(!equipment) showStatus(()=>upgrades[kind].name+' acquired. '+pickupHint(kind,hintInput()));
      else if(!pendingEquip) showEquipped(equipment);
      else status.textContent=upgrades[equipment].name+' acquired.'+(game.carrying ? ' Put down your load to equip it.' : '');
      messageUntil=time+4;
    }
    if(pendingEquip && !game.carrying && !game.dead) {
      const equipment=pendingEquip;
      if(selectTool(equipment)) {
        pendingEquip=null;
        showEquipped(equipment);
        messageUntil=time+4;
      }
    }
    if(drillWasCooling!==game.drillCoolingDown) {
      updateToolHud();
      if(!game.dead && respawns===game.respawns && !game.goldshaft?.drillBroken) {
        status.textContent=game.drillCoolingDown ? 'Drill overheated. Cooling down…' : 'Drill ready.';
        messageUntil=time+(game.drillCoolingDown ? DRILL_COOLDOWN_SECONDS : 1.4);
      }
    }
    if(respawns!==game.respawns){
      pickupEffects.clear();
      for(const marker of markers.values())marker.visible=false;
      pendingEquip=null;
      if(tool!=='hands' && !game.owned.has(tool))tool='hands';
      if(game===storyGame)saveStory();
      updateToolHud();
      if(game.goldshaft || game.surface || chapter?.mountain!==undefined || game.castle || game.course || game.flood ||
        game.trial?.kind==='fault' || game.trial?.kind==='vault') {
        const point=game.player.translation();
        focus=point.x+1;focusY=point.y+1.5;
      }
      const cause={
        vaultKey:'The Locksmith caught you with the vault key.',
        spark:'Jump the sparks as the scarab lands.',horn:'The Sun Scarab crushed you.',seed:'Dodge the falling venom.',
        radiation:'Radiation overwhelmed you. Try the Rad Suit at the lodge.',sickness:'Cave sickness. Avoid violet spores or buy a Spore mask.',
        sand:'You sank into quicksand. Hold Up to climb out.',oxygen:'You ran out of oxygen.',lava:'You burned up.',poison:'You succumbed to the poison.',
        fall:'The fall was fatal.',avalanche:'The snow drift buried you.',club:'The troll knocked you out.',web:'You were caught in the spider’s web.',
        icicle:game.activeBoss?.guardian?.kind==='bellwing'?'The Bellwing swept the summit.':'The falling ice knocked you out.',magic:game.grove?.kind==='storm'?'Struck by lightning. Take cover on a branch.':'The wizard’s spell struck you down.',
        ram:'A snow ram knocked you down. Jump over its charge!',
        snowball:game.yeti ? 'The yeti buried you in snow.' : 'An ice gnome caught you with a snowball.',
        bite:game.surface ? 'You were bitten.' : game.defeatedByBoss && game.worldBoss?.boss==='bear' ? 'The bear caught you. Jump over its charge!' : game.jungle ? 'You were bitten in the swamp.' : chapter?.environment==='island' ? 'A shark caught you.' :
          chapter?.environment==='forest' ? 'A wolf caught you.' : chapter?.mountain!==undefined ?
            (game.monsters.some(m=>m.kind==='bear') ? 'The bear caught you on the summit.' :
              game.monsters.some(m=>m.kind==='bat') ? 'An ice bat caught you.' : 'A wolf caught you.') : 'A cave bat caught you.',
        blade:'The bandit struck you down.',
        cactus:'A cactus got you with its spines.',mummy:game.worldBoss ? 'The pharaoh’s army caught you.' : 'A mummy caught you in the dunes.',
        spikes:'You landed on the spikes.',maiden:'The iron maiden snapped shut.',
        lavaFly:'A lava fly scorched you.',
        rimebell:'A Rimebell stung you. Swim past as it rises.',
        capling:'A startled Capling caught you in its path.',
        cinderRay:'A Cinder Ray scorched you. Wait for it to climb.',
        sunfin:'A Sunfin caught you. Watch for bubbles before it leaps.',
        fireball:'A Cinder Maw caught you in its flames.',
        shock:'An electric eel shocked you.',
        pendulum:game.grove?.kind==='watch'?'Run through as the blade swings up.':'Hold Down to duck under the axes.',arrow:'An arrow caught you.',
        knight:game.expedition?.active?.king ? game.expedition.abyss.seated ? 'A vault sentry struck you down.' : 'The Echo King struck you down.' : 'A black knight struck you down.',skeleton:'A skeleton struck you down.',vampire:'A vampire drained your last heart.',
        thorns:'You fell into the thorns.',coconut:'A coconut knocked you out.',
        tide:'The tide swept you away. Jump the wave when the bell rings.',
        pinch:'A giant crab caught you.',sabre:game.expedition && game.defeatedByBoss?'Duck under the Helmsman’s blade.':'A pirate cut you down.',cannon:'A cannonball knocked you out.',
        stab:'A pirate ran you through.',pistol:'Duck under the captain’s pistol shot.',
        blast:'Back away when the fuse starts to hiss.',
        grenade:'Move clear of the captain’s grenade.',parrot:'Duck when the parrot swoops down.',
        hazard:'You fell into the abyss.'
      }[game.respawnReason];
      const lost=game.expedition?.purse.lost;
      if(game.goldshaft)saveMine();
      const bag=game.goldshaft?.dropped;
      showStatus(bag ? 'Dropped '+bag.gold+' G at '+bag.depth+' m'+(game.goldshaft?.lostBonus?' · Sample bonus lost':'') :
        game.goldshaft ? (game.goldshaft.lostBonus ?
        'Lost the '+game.goldshaft.lostBonus+' G bonus. Gold and gear kept.' : 'Back at the lodge. Gold and gear kept.') :
        lost ? cause+' Backpack dropped · '+lost.coins+' gold' : cause);
      messageUntil=time+(lost || bag ? 3 : 1.4);
    }
    updateMiningHud();
    const hideArmour=!game.expedition?.relics.has('bearskin');
    if(armour.hidden!==hideArmour)armour.hidden=hideArmour;
    if(!hideArmour){
      const charge=game.expedition!.bearskin;
      const label=charge ? 'Bearskin Armour · '+charge+' heart' : 'Bearskin Armour · Recharge at a campfire';
      if(armour.title!==label){
        armour.title=label;
        armour.setAttribute('aria-label',label);
        armour.toggleAttribute('data-off',!charge);
      }
    }
    const heartLabel=`${game.hearts} of ${game.maxHearts} hearts`;
    const pendingHeart=chestScene?.claim.heart && chestScene.age<chestScene.heartAt;
    if(!pendingHeart && health.getAttribute('aria-label')!==heartLabel) showHearts(game.hearts,game.hearts,game.maxHearts);
    health.dataset.hazard=game.onFire ? 'lava' : game.goldshaft?.exposure.sick || game.hurtTicks && (game.lastDamage==='poison' || game.lastDamage==='radiation') ? 'poison' : '';
    if(touch || tool==='grapple') updateToolAction();
    const keysCarried=game.keysCarried;
    keyHud.hidden=!keysCarried;
    if(!keyHud.hidden) {
      const label=keysCarried===1 ? 'One key carried' : `${keysCarried} keys carried`;
      if(keyHud.getAttribute('aria-label')!==label)keyHud.setAttribute('aria-label',label);
      const count=keysCarried>1 ? String(keysCarried) : '';
      if(keyCount.textContent!==count)keyCount.textContent=count;
    }
    const hooked=game.grapple.attached && currentNotice===hookPickup && statusNotice.parentNode;
    if(hooked || (messageUntil && time>messageUntil)){status.textContent='';messageUntil=0;}
    // Let other notices take priority, then resume coaching until a roll succeeds.
    if(rollLesson==='learning' && game.trial?.kind!=='vault' && game.owned.has('roll') && !game.dead && !portalTravel && introTime===null) {
      if(!status.hasChildNodes()) showRollNotice(false);
    } else if(rollNotice.parentNode && !messageUntil) rollNotice.remove();
    const p=game.player.translation(),v=game.player.linvel();
    if(game.powder && hintsChoice.checked && !game.dead && !game.carrying && !status.hasChildNodes() &&
       !controlsLocked() && demolitionHints.size<3){
      const tip=game.powder.hint(p,demolitionHints);
      if(tip){
        demolitionHints.add(tip);
        showStatus(tip);
        messageUntil=time+2.35;
      }
    }
    audio.setUnderwater(game.isHeadUnderwater(p));
    if(game.goldshaft && !game.dead && !menu.open)audio.geiger(game.goldshaft.exposure.signal);
    const {intensity,kind}=game.weather;
    const snowfallChange=game.alpine?.whiteout || (kind==='snow' ? intensity : 0);
    // Map switches clear active effects. Permanent storms have their own scene audio.
    if(kind==='rain' || kind==='sandstorm') audio.setEffectActive(kind,intensity>.01,intensity);
    const underground=game.surface && p.y<game.surface[Math.floor(p.x)]-3;
    if(game.surface && hasStarted && !menu.open) audio.setScene(underground ? 'cave' : 'woodland');
    if(hasStarted && !controlsLocked()){
      if(game.surface ? underground : emberSceneFor(chapter)==='cave')audio.updateCaveAmbience(dt,game);
      audio.updateEnemies(game,p);
    }
    // Interpolate the visible avatar between fixed physics ticks. Foot and
    // body height are sampled separately because changing stance moves the capsule center.
    const alpha=hitStop ? 0 : T.MathUtils.clamp(acc/STEP,0,1);
    const renderX=T.MathUtils.lerp(priorPosition.x,p.x,alpha);
    const renderY=T.MathUtils.lerp(priorPosition.y,p.y,alpha);
    const baseY=T.MathUtils.lerp(priorPosition.y-priorFoot,p.y-game.footOffset,alpha);
    flyingSnowballs.count=game.snowballs.length;
    game.snowballs.forEach(({previous,position},i)=>{
      const x=T.MathUtils.lerp(previous.x,position.x,alpha),y=T.MathUtils.lerp(previous.y,position.y,alpha);
      flyingSnowballs.setMatrixAt(i,transform.makeTranslation(x,y,1.24));
    });
    if(flyingSnowballs.count) flyingSnowballs.instanceMatrix.needsUpdate=true;
    pickupEffects.update(time,p.x,p.y+(game.rolling ? .30 : 0));
    let closestDistance=Infinity, next='';
    for(let i=0;i<game.pickups.length;i++) {
      const pickup=game.pickups[i], owned=game.owned.has(pickup.kind), marker=markers.get(pickup.kind)!;
      marker.visible=!owned;
      if(marker.visible) {
        const x=pickup.x;
        // Clear the raised snow lip at the bottom of the bob without moving the trigger.
        const tile=Math.floor(x)+Math.floor(pickup.y)*game.cave.width;
        const onSnow=game.cave.solid[tile-game.cave.width]===Material.Snow && !game.cave.solid[tile+game.cave.width];
        const pedestal=game.expedition && pickup.kind!=='shovel' && !game.cave.solid[tile+game.cave.width];
        positionPickup(marker,x,pickup.y+(pedestal ? .32 : onSnow ? .34 : 0),time,i,previewPickupFrames);
      }
      const dx=pickup.x-p.x, dy=pickup.y-p.y, distance=Math.hypot(dx,dy);
      if(!game.surface && !game.trial?.hoistPreview && !owned && distance<closestDistance) {
        closestDistance=distance;
        const arrows=['→','↗','↑','↖','←','↙','↓','↘'];
        const arrow=arrows[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
        next=arrow+' '+upgrades[pickup.kind].name+' · '+Math.ceil(distance)+' m';
      }
    }
    if(nearest.textContent!==next) {nearest.textContent=next;nearest.hidden=!next;}
    fuel.toggleAttribute('data-frozen',!!game.alpine?.frozen);
    if(tank.max!==game.maxFuel)tank.max=game.maxFuel;
    if(!fuel.hidden && tank.value!==game.fuel) tank.value=game.fuel;
    supplies.hidden=!game.goldshaft;
    const showFeedback=!game.dead && hasStarted && !controlsLocked() && !document.hidden;
    if(showFeedback)feedback.updateVitals(game,time,heartbeat.checked,hintsChoice.checked);
    if(game.goldshaft){
      const mine=game.goldshaft;
      playerHud.updateMine(mine);
      const board=mine.lodge;
      if(showFeedback){
        feedback.update(mine,game,time,hintsChoice.checked);
        mine.feedback.contract(board.active && board.tracked ? board.tracker : '',board.ready);
        const toast=mine.feedback.next(status.hasChildNodes());
        if(toast){
          feedback.show(status,toast);
          messageUntil=time+(toast.kind==='warning' || toast.text.length>34 ? 2.8 : 1.65);
        }
      }
      const payout=mine.bonus;
      const extra='+'+payout;
      bonus.hidden=!payout;
      if(bonusValue.textContent!==extra){
        bonusValue.textContent=extra;
        bonus.title='Return to the lodge for '+payout+' gold';
        bonus.setAttribute('aria-label',bonus.title);
      }
    }
    const showOxygen=game.inWater || game.oxygen<game.maxOxygen;
    if(oxygen.hidden===showOxygen) oxygen.hidden=!showOxygen;
    suitHeat.hidden=!game.heatProtected || !(game.inLava || game.suitHeat>0);
    if(!suitHeat.hidden){
      thermal.value=game.suitHeat;
      suitHeat.toggleAttribute('data-hot',game.suitHeat>.75);
    }
    boots.toggleAttribute('data-toggle',!!game.expedition);
    boots.toggleAttribute('data-off',game.bootsOff);
    if(!boots.hidden)boots.title=game.expedition ? 'Gravity boots · '+(usingPad?'L3':'B')+' to toggle' : 'Gravity boots';
    torchButton.hidden=!inTorchRange(game) || game.dead;
    const stock=game.expedition ? game.expedition.torchStock+'/'+game.expedition.torchCapacity : String(game.goldshaft?.torchStock ?? '');
    if(torchCount.textContent!==stock)torchCount.textContent=stock;
    const torchLabel=usingPad?'Hold R3':touch?'':'T';
    if(torchKey.textContent!==torchLabel)torchKey.textContent=torchLabel;
    kitButton.hidden=!game.goldshaft?.repairKit || game.dead;
    const kitLabel=usingPad?'L3':touch?'':'K';
    if(kitKey.textContent!==kitLabel)kitKey.textContent=kitLabel;
    railButton.hidden=!game.goldshaft?.carts.discovered || game.goldshaft.depth(game.player.translation().y)<3 || game.dead;
    const railLabel=usingPad?'Hold L3':touch?'':'R';
    if(railKey.textContent!==railLabel)railKey.textContent=railLabel;
    gearPanel.hidden=fuel.hidden && oxygen.hidden && nearest.hidden && suitHeat.hidden && torchButton.hidden && kitButton.hidden && railButton.hidden;
    const airLevel=game.oxygen/game.maxOxygen;
    if(showOxygen && air.value!==airLevel) {
      air.value=airLevel;
      oxygen.toggleAttribute('data-low',airLevel<=.25);
    }
    const jumpLabel=game.swimming && !game.rolling && !game.grapple.attached ? 'Stroke' : 'Jump';
    playerHud.jump(jumpLabel);
    const changed=seenRevision!==game.cave.revision;
    if(changed){
      decorations.rebuildTerrain(game.cave,game.surface ? 87+worldDepth : chapter?.outdoors && chapter.mountain===undefined && !chapter.environment ? SURFACE_Y : undefined,chapter?.level.mountain,!!chapter?.environment);
      weather.terrainChanged(game.cave);
      scenery.terrainChanged(game.cave.solid);
      const chunks=game.cave.chunks;
      if(game.cave.streamed) for(const [id,mesh] of sections) {
        if(chunks.has(id)) continue;
        mesh.geometry.dispose();terrain.remove(mesh);sections.delete(id);
      }
      for(const [id,chunk] of chunks) {
        let mesh=sections.get(id);
        if(mesh && mesh.userData.version===chunk.version) continue;
        const geometry=geology(chunk,game.island?.id===218);
        if(mesh){mesh.geometry.dispose();mesh.geometry=geometry;}
        else {mesh=new T.Mesh(geometry,rockSurface.material);sections.set(id,mesh);terrain.add(mesh);}
        mesh.userData.version=chunk.version;
      }
      seenRevision=game.cave.revision;
    }
    if(cooledTiles.length){
      let hissStrength=0,hissPosition:{x:number;y:number}|undefined;
      for(const i of cooledTiles) {
        const x=i%game.cave.width+.5,y=Math.floor(i/game.cave.width)+1;
        burst(x,y,'steam');
        scenery.steam(x,y,time);
        if(time>=nextSteamHiss) {
          const strength=1-Math.hypot(x-p.x,y-p.y)/12;
          if(strength>hissStrength) {
            hissStrength=strength;
            hissPosition={x,y};
          }
        }
      }
      if(hissStrength>.05) {
        playWorldEffect('steamHiss',hissPosition,hissStrength);
        nextSteamHiss=time+.4;
      }
      cooledTiles.length=0;
    }
    const showLavaTint=game.inLava || game.crates.hasBurningCrate;
    const newLavaTint=showLavaTint && !lavaTint.visible;
    lavaTint.visible=showLavaTint;
    // Keep the swimmer readable inside the siphons, then deepen the
    // orange wash as the suit approaches its heat limit.
    if(showLavaTint)lavaTint.material.opacity=game.heatProtected
      ? .32+.44*T.MathUtils.smoothstep(game.suitHeat,.75,1) : .76;
    if(flowFrame>=3||changed||newLavaTint){
      if(changed || waterRevision!==game.cave.waterRevision) {
        const sluice=game.machinery.sluice;
        const patches=sluice?.used ? sluicePatches(game.cave,sluice) :
          fluidPatches(game.cave.water,game.cave.solid,game.cave.width,game.cave.height,0,false,undefined,game.cave.swamp,game.cave);
        waterStreams=patches.filter(patch=>patch.drop);
        waterDrops=fallingStreams(waterStreams);
        waterSurfaces=patches.flatMap(patch=>patch.surface ? [patch.surface] : []);
        decorations.rebuildWater(game.cave,waterSurfaces,!game.flood && !sluice);
        const icy=game.surface ? ({face}:typeof patches[number])=>alpineAt(face[0].x,face[0].y) : chapter?.mountain!==undefined;
        const marsh=game.surface ? (patch:typeof patches[number])=>!!patch.mud && patch.face[0].y>=worldDepth : chapter?.environment==='swamp';
        water.geometry.dispose();water.geometry=liquidGeometry(patches,false,false,icy,game.surface ? marsh : false,!!game.goldshaft);
        waterTint.geometry.dispose();waterTint.geometry=liquidGeometry(patches,false,true,icy,marsh,!!game.goldshaft);
        waterRevision=game.cave.waterRevision;
      }
      if(changed || lavaInView || lavaRevision!==game.cave.lavaRevision || newLavaTint) {
        if(changed || lavaRevision!==game.cave.lavaRevision) moltenGlow.rebuild(game.cave.lava,game.cave);
        const patches=fluidPatches(game.cave.lava,game.cave.solid,game.cave.width,game.cave.height,time,true,undefined,undefined,game.cave);
        lavaStreams=patches.filter(patch=>patch.drop);
        lavaDrops=fallingStreams(lavaStreams);
        scenery.lavaChanged(patches);
        lava.geometry.dispose();
        lava.geometry=liquidGeometry(patches,true);
        if(showLavaTint) {
          lavaTint.geometry.dispose();
          lavaTint.geometry=liquidGeometry(patches,true,true);
        }
        lavaRevision=game.cave.lavaRevision;
      }
      flowFrame=0;
    }
    for(const p of game.crates.broken) burst(p.x,p.y,'wood');
    game.crates.broken.length=0;
    for(const [crate,visual] of crateMeshes){
      if(game.crates.active.has(crate.collider.handle)) continue;
      removeCrateVisual(visual);crateMeshes.delete(crate);
    }
    let nearbyCrateBurning=false;
    for(const crate of game.crates.active.values()){
      let visual=crateMeshes.get(crate);
      if(!visual) {
        visual={mesh:game.river?.id===154 ? egg.clone() : new T.Mesh(woodenCrate,facetMaterial)};
        scene.add(visual.mesh);crateMeshes.set(crate,visual);
      }
      const {mesh}=visual;
      if(game.crates.carried===crate)continue; // Posed with the avatar below.
      const position=crate.body.translation();
      mesh.position.set(position.x,position.y+(game.river?.id===154 ? .15 : 0),.99);
      mesh.rotation.z=crate.body.rotation();
      if(crate.burnRemaining>0) {
        const nearby=Math.hypot(position.x-p.x,position.y-p.y)<8;
        nearbyCrateBurning ||= nearby;
        if(!visual.fire) {
          if(nearby) playWorldEffect('burnIgnite',position,.6);
          visual.fire=lavaBurnEffect(texture,true);
          scene.add(visual.fire.group);
          mesh.material=facetMaterial.clone();
        }
        const progress=T.MathUtils.clamp(1-(crate.burnRemaining-acc)/CRATE_LAVA_BURN_SECONDS,0,1);
        mesh.material.color.lerpColors(unburnedWood,charredWood,T.MathUtils.smoothstep(progress,.12,.65));
        mesh.scale.setScalar(1-.90*T.MathUtils.smoothstep(progress,.55,1));
        visual.fire.update(progress,position.x,position.y+.09);
      }
    }
    const nearOil=oilView.update(game.oil,p.x,p.y,game.simulationTime);
    if(nearOil && !oilAudible && !game.onFire && !portalTravel)playWorldEffect('burnIgnite',p,.65);
    oilAudible=nearOil;
    audio.setEffectActive('burnCrackle',!portalTravel && (game.onFire || nearbyCrateBurning || nearOil));
    const outlets=activeFalls(game);
    // Keep sound moving during a puzzle pan even while player physics is paused.
    const blend=1-Math.exp(-dt*7);
    const listener=game.machinery.busy || game.trial?.hoistPreview ? {x:focus,y:focusY} : p;
    const audible=(drops:readonly Drop[])=>rushLevel(drops,listener.x,listener.y);
    waterRush+=(Math.max(audible(outlets),audible(waterDrops))-waterRush)*blend;
    lavaRush+=(audible(lavaDrops)-lavaRush)*blend;
    // One splash at first impact. Group adjacent streams and suppress
    // repeated starts as the front flickers at the end of a pour.
    let pourGain=0;
    for(const f of waterDrops)pourGain=Math.max(pourGain,f.power*landingLevel(f,listener.x,listener.y));
    if(!pouring && pourGain>.16 && time>=nextPourSound && !portalTravel && dt>0){
      audio.playEffect('waterEnter',.45*pourGain);
      nextPourSound=time+1.25;
    }
    pouring=pourGain>(pouring ? .05 : .16);
    const flowVolume=Math.max(waterFlowVolume,waterRush);
    const moltenVolume=Math.max(lavaFlowVolume,lavaRush);
    audio.setEffectActive('waterFlow',!portalTravel && flowVolume>.02,flowVolume);
    audio.setEffectActive('lavaFlow',!portalTravel && moltenVolume>.02,moltenVolume);
    audio.setEffectActive('sandFall',!portalTravel && sandVolume>.02,sandVolume);
    flashLife=Math.max(0,flashLife-dt);
    impactFlash.visible=flashLife>0;
    if(impactFlash.visible) {
      const fade=flashLife/flashDuration;
      impactFlash.material.opacity=Math.min(1,.17+1.02*flashStrength**.7)*fade;
      const spread=(.52+1.34*flashStrength)*(1.14-.23*fade);
      impactFlash.scale.set(spread,spread,1);
    }
    fragments.count=0;
    sparkHalos.count=0;
    for(let i=bursts.length-1;i>=0;i--){
      const b=bursts[i];b.life-=dt;
      if(b.life<=0){bursts.splice(i,1);continue;}
      b.vy-=dt*b.gravity;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=dt*(b.spin ?? 3);
      const size=(b.size ?? 1)*Math.min(1,b.life*5);
      transform.makeRotationZ(b.angle).scale(scale.set(size,size*b.stretch,size)).setPosition(b.x,b.y,b.z);
      fragments.setColorAt(fragments.count,b.color);
      fragments.setMatrixAt(fragments.count++,transform);
      if(b.glow && b.glow>=.3 && graphics.settings.quality!=='Low') {
        const haloSize=size*(.10+.21*b.glow);
        transform.makeRotationZ(b.angle).scale(scale.set(haloSize,haloSize*(1+b.stretch*.28),1)).setPosition(b.x,b.y,b.z+.01);
        sparkHalos.setColorAt(sparkHalos.count,b.color);
        sparkHalos.setMatrixAt(sparkHalos.count++,transform);
      }
    }
    if(sparkHalos.count) {
      sparkHalos.instanceMatrix.needsUpdate=true;
      sparkHalos.instanceColor!.needsUpdate=true;
    }
    fragments.visible=fragments.count>0;
    if(fragments.visible) {
      fragments.instanceMatrix.needsUpdate=true;
      fragments.instanceColor!.needsUpdate=true;
    }
    rafts.update();
    const court=chapter?.level.upper?.map.id===THRONE.id ? introTime : null;
    const sledChase=storySave?.chapter===FROSTFANG_CHAPTER ? introTime : null;
    game.positionCourtLift(court);
    const theftTime=chapter && storySave?.chapter===JUNGLE_CHAPTER ? introTime : null;
    const attackTime=chapter?.outdoors && chapter.mountain===undefined && introTime!==null && court===null && theftTime===null ? introTime-INTRO_QUIET_SECONDS : null;
    const spellTime=chapter && storySave?.chapter===AMBUSH_CHAPTER && introTime!==null ? introTime-AMBUSH_SPELL_SECONDS : null;
    const packExit=chapter?.portalEscape?.kind==='pack' && portalGlimpseTime!==null && portalGlimpseTime<PORTAL_PACK_SECONDS ? chapter.portal : null;
    // The escape can begin mid-flight. Keep the miner in shot while framing the portal.
    const cameraTarget=attackTime!==null ? Math.min(renderX+halfWidth*.68,
      19.8+1.5*T.MathUtils.smoothstep(attackTime,.12,2.25)+9.4*T.MathUtils.smoothstep(attackTime,2.52,6.65)) : packExit ?
        Math.min(packExit.x-3,renderX+Math.max(0,halfWidth-2)) : renderX+(spellTime===null ? 1 : 3.8);
    const summitLook=!game.surface && game.yeti?.boss.hearts && !game.yeti.thrown ?
      T.MathUtils.smoothstep(renderX,71,79)*Math.min(4,Math.max(0,halfWidth-3)) : 0;
    const cableLook=game.zipline ? Math.min(halfWidth*.28,2.8) : 0;
    const ridingSlide=game.wetSlide>0 && game.cave.chutes.length>0;
    const hall=game.castle?.upper;
    const catchPlate=hall && game.machinery.devices.find(d=>!d.latched && (d.id==='bell' || d.id==='bookcase'));
    const look=hall && introTime===null && graphics.settings.pans ?
      castleLook(hall.map.id,renderX,renderY,halfWidth,halfHeight,game.owned.has('spin'),catchPlate?.stations[0]) : undefined;
    const follow=Math.max(Math.min(halfWidth-1,game.cave.width/2),Math.min(Math.max(game.cave.width-halfWidth+1,game.cave.width/2),cameraTarget+(look?.dx ?? 1)-1+summitLook+cableLook+(game.course || ridingSlide ? Math.max(-1,Math.min(1,v.x/13))*Math.min(halfWidth*.42,6)-1 : 0)));
    const ease=1-Math.exp(-dt*5);
    const drop=game.mountainDropAt(renderX);
    const cameraFloor=Math.max(halfHeight+.75,drop ? drop.bottom+(drop.kind==='cloud' ? 6.4 : 4.5) : -Infinity);
    // Look over the lip before the bow tips, then lead the accelerating
    // boat so both the rider and the splash stay in frame on short screens.
    const raft=game.island?.id===202 ? game.island.pads[0] : undefined;
    const dropping=raft && Math.abs(raft.x-renderX)<3 && Math.abs(raft.y-renderY)<2 &&
      (game.island?.plunge==='rapids' || game.island?.plunge==='fall');
    // Leave room under the miner to see the landing between the thumb controls.
    const borer=game.activeBoss?.centipede;
    let threat=borer?.head ?? (game.activeBoss?.ghost || game.activeBoss?.guardian ? game.activeBoss : undefined);
    if(game.castle && game.duel){
      if(game.duel.throne==='guards'){
        for(const m of game.monsters)if(m.blackKnight && m.hearts &&
          (!threat || Math.abs(m.x-renderX)<Math.abs(threat.x-renderX)))threat=m;
      }else threat=game.activeBoss ?? undefined;
    }
    const beam=game.castle?.upper?.beams?.find(b=>b.y>renderY && Math.abs(b.x-renderX)<5);
    const cameraLeadY=beam ? T.MathUtils.clamp(beam.y-renderY-halfHeight+2.4,1.5,halfHeight*.54) :
      borer ? 1.5 : touch && !usingPad && screenHeight<520 ? .8 : 1.5;
    const followY=dropping ? renderY+1.5-4.9*T.MathUtils.smoothstep(raft.x,58,68) :
      packExit ? Math.min(packExit.y+1.5,renderY+halfHeight-2) :
      game.zipline || ridingSlide ? renderY+Math.min(0,v.y)*.21 : renderY+(look?.dy ?? cameraLeadY);
    // On a phone the attacker can start a rush outside the frame.
    // Follow the midpoint until it would crowd the miner against an edge.
    const lead=threat ? T.MathUtils.clamp((threat.x-renderX)*.5,-halfWidth*.68,halfWidth*.68) : 0;
    if(!drop || followY>=cameraFloor) focus+=((threat ? renderX+lead : follow)-focus)*ease;
    if(attackTime!==null)focus=Math.min(focus,renderX+Math.max(0,halfWidth-1.6));
    focusY+=(Math.max(followY,cameraFloor)-focusY)*ease;
    // Keep the hero in view while revealing the near end of the settling bridge.
    const bridge=game.trial;
    if(graphics.settings.pans && bridge?.quarryAge && (bridge.quarryAge<1.35 || bridge.bridgeFalling)){
      const pan=bridge.bridgeFalling ? T.MathUtils.smoothstep(bridge.motion,0,.4) :
        T.MathUtils.smoothstep(bridge.quarryAge,0,.32)*(1-T.MathUtils.smoothstep(bridge.quarryAge,.78,1.35));
      focus=T.MathUtils.lerp(follow,follow+T.MathUtils.clamp(23-follow,0,Math.min(3,halfWidth*.4)),pan);
      const targetY=bridge.bridgeFalling ? bridge.bridgeY+2 : 38;
      focusY=T.MathUtils.lerp(followY,followY+T.MathUtils.clamp(targetY-followY,-3,2),pan);
    }
    let lanternPan=0;
    if(game.trial?.hoistPreview && game.trial.kind==='lantern'){
      const {door,prismX,receiverY,mirrorY,warmStart,chainStart,liftStart,returnStart,previewSeconds}=lanternRig;
      const t=game.trial.hoistTime;
      // Follow the horizontal run before looking down the gate rails.
      const move=(start:number,end:number)=>graphics.settings.pans ?
        T.MathUtils.smoothstep(t,start,end) : Number(t>=(start+end)/2);
      const pan=move(0,warmStart)*(1-move(returnStart,previewSeconds));
      lanternPan=pan;
      const along=move(chainStart+.28,liftStart+.15);
      const down=move(liftStart-.42,liftStart+.35);
      focus=T.MathUtils.lerp(follow,T.MathUtils.lerp(prismX,door.x,along),pan);
      focusY=T.MathUtils.lerp(followY,T.MathUtils.lerp((receiverY+mirrorY)/2,(receiverY+door.bottom)/2,down),pan);
    }else if(game.trial?.hoistPreview){
      const {door,wheel,previewSeconds}=basinRig;
      const t=game.trial.hoistTime;
      const lift=graphics.settings.pans ? T.MathUtils.smoothstep(t,1.04,2.38) : Number(t>=1.71);
      const pan=graphics.settings.pans ? T.MathUtils.smoothstep(t,0,.53)*(1-T.MathUtils.smoothstep(t,3.28,previewSeconds)) :
        Number(t>=.26 && t<(3.28+previewSeconds)/2);
      focus=T.MathUtils.lerp(follow,T.MathUtils.lerp(wheel.x,door.x,lift),pan);
      focusY=T.MathUtils.lerp(followY,T.MathUtils.lerp(wheel.y+1.6,(door.top+door.bottom)/2,lift),pan);
    }
    const machineView=game.machinery.preview;
    if(machineView){
      const {x,y,pan}=machineView;
      const weight=graphics.settings.pans || machineView.rider ? pan : Number(pan>=.5);
      focus=T.MathUtils.lerp(follow,x,weight);
      focusY=T.MathUtils.lerp(Math.max(followY,cameraFloor),y,weight);
    }
    if(reveal.current){
      const pan=reveal.weight(graphics.settings.pans);
      focus=T.MathUtils.lerp(follow,reveal.current.x,pan);
      focusY=T.MathUtils.lerp(Math.max(followY,cameraFloor),reveal.current.y,pan);
    }
    // Keep the landing in view even as the player outruns the camera on a long fall.
    if(game.trial?.kind==='fault'){
      const {released,open,motion,faultImpact,faultAge}=game.trial;
      if(released && (!open || faultImpact && faultAge<1)){
        if(graphics.settings.pans){
          const pan=T.MathUtils.smoothstep(motion,0,.93)*(1-T.MathUtils.smoothstep(faultAge,.32,1));
          focus=follow+Math.min(Math.max(0,23-follow),halfWidth*.48)*pan;
        }
        if(graphics.settings.shake)focusY=followY+Math.max(0,1-faultAge/.32)*Math.sin(faultAge*74)*.21;
      }
      focusY=Math.min(focusY,renderY+halfHeight*.32);
    }
    if(court!==null) {
      const pan=T.MathUtils.smoothstep(court,5.25,8.15);
      const back=T.MathUtils.smoothstep(court,9.12,COURT_SECONDS);
      // On portrait screens follow the speaker so the captives and both guards get a close-up.
      const speaker=12.4+4.75*T.MathUtils.smoothstep(court,1.42,2.1);
      const framing=T.MathUtils.lerp(speaker,15,T.MathUtils.smoothstep(halfWidth,3.8,5.6));
      focus=T.MathUtils.lerp(T.MathUtils.lerp(framing,THRONE.gate,pan),renderX+1,back);
      focusY=29.25-2.65*T.MathUtils.smoothstep(court,3.8,5.1)*(1-T.MathUtils.smoothstep(court,5.1,6.1));
    }
    if(game===storyGame && trail?.watchingSphinx){
      const t=trail.elapsed,{pan,portal,floor,back,end}=sphinxScene;
      const weight=graphics.settings.pans ? T.MathUtils.smoothstep(t,0,pan)*
        (1-T.MathUtils.smoothstep(t,back,end)) : Number(t<back);
      const lead=graphics.settings.pans ? 4.8-3.2*T.MathUtils.smoothstep(t,pan,1.26) : 3.5;
      focus=T.MathUtils.lerp(follow,portal-lead,weight);
      focusY=T.MathUtils.lerp(followY,floor+1.5,weight);
    }
    if(game===storyGame && trail?.watchingRaft && game.river?.escapeRaft){
      const t=trail!.elapsed;
      const weight=graphics.settings.pans ? T.MathUtils.smoothstep(t,0,ferryScene.call)*
        (1-T.MathUtils.smoothstep(t,ferryScene.back,ferryScene.end)) : Number(t<ferryScene.back);
      focus=T.MathUtils.lerp(follow,game.river.escapeRaft.x,weight);
      focusY=T.MathUtils.lerp(followY,game.river.escapeRaft.y+1,weight);
    }
    if(sledChase!==null && game.storySled) {
      const {x,y}=game.storySled;
      const returnStart=sledArrival+.88;
      const pan=T.MathUtils.smoothstep(sledChase,.32,sledLaunch-.1);
      const lead=T.MathUtils.smoothstep(sledChase,sledArrival,returnStart);
      const back=T.MathUtils.smoothstep(sledChase,returnStart,frostfangIntroSeconds);
      const framing=pan*(1-back);
      focus=T.MathUtils.lerp(renderX+1,x+4*lead,framing);
      focusY=T.MathUtils.lerp(renderY+1.5,y+1.35-.8*lead,framing);
    }
    if(standalone && sceneName==='cave') {
      // Keep the dam and portal in the opening shot, but track some of the
      // miner's travel even when the whole puzzle fits on screen.
      const wideFocus=21+(renderX-game.spawn.x)*.32;
      const framed=T.MathUtils.lerp(renderX+1,wideFocus,T.MathUtils.smoothstep(halfWidth,7,12.1));
      const margin=Math.max(0,halfWidth-1.6);
      focus=T.MathUtils.clamp(framed,renderX-margin,renderX+margin);
      const verticalMargin=halfHeight-2.4;
      focusY=T.MathUtils.clamp(29.35+(renderY-28.8)*.26,renderY-verticalMargin,renderY+verticalMargin);
    }
    const axis=horizontalMovement(),vertical=verticalMovement();
    if(!hasStarted || game.dead || respawns!==game.respawns || controlsLocked() || packExit || dropping || !resultsPanel.hidden){
      peek.reset();
    }else peek.update(vertical,dt);
    const ceiling=chapter?.outdoors ? Infinity : game.cave.height-halfHeight-.75;
    const tremor=graphics.settings.shake && !game.dead ? game.goldshaft?.tremors.shake ?? 0 : 0;
    let blastShake=0;
    if(game.powder && graphics.settings.shake)for(const b of game.blasts){
      blastShake=Math.max(blastShake,.055*b.radius*blastGain(b)*(1-b.age/.35)**2);
    }
    placeCamera(peek.offset(halfHeight,renderY,focusY,cameraFloor,ceiling)+tremor*Math.sin(time*58)+blastShake*Math.sin(time*85));

    if(chestScene && beat){
      const {claim}=chestScene;
      if(beat.heart)game.rewards.onHeal?.({x:claim.x,y:claim.y+.25},game.maxHearts-1,true);
      if(beat.gold){
        audio.playEffect('coinSpill',1,game.inWater,{rate:.95});
        pickupEffects.queueGold({x:claim.x,y:claim.y-(game.goldshaft?.offset ?? 0)},'chest');
        if(!claim.item){
          showStatus((claim.heart ? '+1 max heart' : 'Guardian chest')+' · +'+claim.gold+' gold');
          messageUntil=time+2;
        }
      }
    }
    if(!shop.hud.hidden)pickupEffects.launchGold(camera,canvas,shop.goldBalance,game.goldshaft?.offset ?? 0);
    if(keyPickup && keysCarried && !game.dead && respawns===game.respawns){
      const origin=new T.Vector3(keyPickup.x,keyPickup.y,1).project(camera);
      pickupEffects.flyToSlot('key',keyHud,(origin.x+1)*screenWidth/2,(1-origin.y)*screenHeight/2);
    }

    const lockedDrill=tool==='drill' ? game.drillDirection : null;
    const inputAim=readToolAim(p,axis,vertical);
    const ropePoints=game.grapple.points,ropeEnd=ropePoints.at(-1);
    const direction=lockedDrill ?? (ropeEnd ? {x:ropeEnd.x-p.x,y:ropeEnd.y-p.y} : inputAim.direction);
    const isAiming=!opening() && !homecoming() &&
      ((inputAim.keyboard ? vertical!==0 : usingPad || pointerKnown) || usesAmmo(tool) || tool==='drill' || tool==='grapple');
    const carrying=game.carrying;
    const dead=game.dead;
    const holdingSnowball=tool==='hands' && game.holdingSnowball && !dead && !game.rolling;
    heldSnowball.visible=holdingSnowball;
    const entrance=introductions.current;
    bossCard.hidden=!entrance || menu.open;
    if(entrance)bossCard.style.opacity=String(entrance.caption);
    if(views.roster!==game.monsters)views.bind(game.monsters);
    tombLids(game.sarcophagi?.opened);
    activeMonsterViews.forEach(({monster,view})=>{
      if((game.surface || game.goldshaft) && !monster.ghost?.waves.length && !monster.guardian?.shots.length && (Math.abs(monster.x-camera.position.x)>halfWidth+6 || Math.abs(monster.y-camera.position.y+CAMERA_LIFT)>halfHeight+6)) {
        view.group.visible=false;
        return;
      }
      if(game.surface || game.goldshaft) view.group.visible=true;
      view.update(monster,time,alpha*STEP,entrance?.actors.includes(monster) ? entrance : undefined);
      if(view.group.visible)snapActor(view.group);
    });
    endingArt.update(game.bossEnding,game.rewardReveal,entrance);
    life.update(game.rewards.drops,game.seamHeart,game.simulationTime);
    ranged.update(game);
    extras.update(game,renderX,renderY,time,previewPickupFrames);
    const ruler=game.king;
    shock.update(game.dead ? undefined : game.expedition?.abyss.bell ?? ruler ?? (game.goldshaft ? game.activeBoss ?? undefined : undefined));
    discharge.update(renderX,renderY,game.lastDamage==='shock' ? game.hurtTicks : 0);
    const finale=game.expedition?.abyss;
    abyss.update(finale,game.expedition?.active,time,renderX,renderY,entrance?.act==='demon' ? entrance.pose : 0);
    echo.group.visible=king.group.visible=false;
    if(ruler && finale && (!game.expedition?.won.has('king') || finale.busy)){
      echo.update(ruler,time,finale.seated,finale.busy?finale.age:-1,entrance?.act==='king' ? entrance.pose : 0);
      snapActor(echo.group);
    }else if(ruler && !finale){
      const seated=game.duel?.throne==='guards' || entrance?.act==='king' && entrance.progress<.35;
      king.update(ruler,time,seated,-1,0,entrance?.act==='king' ? entrance.pose : 0);
      snapActor(king.group);
    }else king.group.visible=false;
    if(game.castle) hallView?.update(game.castle,time);
    shots.update(game.projectiles);
    machines?.update(time);
    if(game.keyDoor) keyDoorView?.update(game.keyDoor);
    if(game.jungle) jungleView?.update(game.jungle,game.cave.solid,renderX,renderY,time);
    fallingIce.update(game.icicles,time,alpha);
    yeti.update(game.yeti,time,alpha*STEP,entrance?.act==='yeti' ? entrance : undefined);
    spiderWebs.update(game.webs,{x:renderX,y:renderY},game.webbed && !dead,game.stolenPickup,time);
    const drillRunning=tool==='drill' && time<drillSpinUntil;
    const drillCutting=drillRunning && (game.drilling || !!game.drillImpact);
    const drillAim=game.drillDirection ?? direction;
    const drillSubmerged=drillRunning && game.cave.isWaterAt(p.x+drillAim.x*.66,p.y+drillAim.y*.66);
    const jetting=jetHeld() && game.jetting;
    audio.setEffectActive('drillMotor',drillRunning && !drillCutting,1,drillSubmerged);
    audio.setEffectActive('drillCut',drillCutting,1,drillSubmerged);
    audio.setEffectActive('jetThrust',jetting || theftTime!==null && theftTime>=theft.ignite && theftTime<theft.ignite+1.05);
    if(game.goldshaft){
      const rider=game.goldshaft.carts.riding;
      if(rider && Math.abs(rider.speed)>.35 && !cartFlying(rider) && !game.dead){
        const mix=wheelMix(rider.speed);
        audio.setEffectActive('wheels',true,mix.volume,game.inWater,mix.rate);
      }else audio.setEffectActive('wheels',false);
    }
    const overheat=game.drillCoolingDown ? game.drillHeat : 0;
    const toolHeld=itemUseHeld();
    const watchingIntro=theftTime!==null || spellTime!==null || court!==null || sledChase!==null;
    const stroke=portalTravel || dead || watchingIntro ? null : game.swimStrokeProgress;
    const strokeWeight=stroke===null ? 0 : T.MathUtils.smoothstep(stroke,0,.13)*(1-T.MathUtils.smoothstep(stroke,.76,1));
    const reaction=spellTime!==null ? T.MathUtils.smoothstep(spellTime,-.08,.16)*(1-T.MathUtils.smoothstep(spellTime,.24,.92)) :
      attackTime===null ? 0 : T.MathUtils.smoothstep(attackTime,1.85,2.45)*(1-T.MathUtils.smoothstep(attackTime,5.6,7.4));
    const family=game===storyGame && hasStarted ? trail : undefined;
    if(family?.kind && !portalTravel && !document.hidden){
      const before=family.elapsed;
      // The quiet morning now plays under the title. Keep the three taps
      // spaced out when controls and audio start together.
      family.tick(game,p,dt,family.kind==='morning' ? attackTime : introTime,(sound,strength)=>{
        if(sound==='childCry')audio.childCry(0);
        else if(sound==='wizardLaugh')audio.playEffect(sound);
        else playWorldEffect(sound,p,strength);
      },cue=>dialogue.say(cue),
        {x:camera.position.x,y:camera.position.y-CAMERA_LIFT,halfWidth,halfHeight});
      if(family.kind==='home' && before<4){
        if(before>=0){
          if(family.elapsed>=homeReply-.26)dialogue.dismiss();
          knockBeats(before,family.elapsed,homeBeats,index=>{
            audio.tremor(index,true);
            for(const side of [-1,1])skidDust(COTTAGE_X-1,SURFACE_Y,0,side*2);
          });
          if(before<homeReply && family.elapsed>=homeReply)storySpeech.textContent='Three tremors shake the hearth.';
        }
        if(family.elapsed>=4)updateIntroUi();
      }
    }
    const heroLine=updateDialogue(dt,p);
    const pulling=game.machinery.pulling;
    const pitch=carrying || dead || pulling ? 0 : swing?.angle ?? (isAiming ? Math.atan2(direction.y,Math.abs(direction.x)) : 0);
    looking=!game.spinning && !game.rolling && !game.zipline && !game.jungle?.held && !game.climbing &&
      !game.stunned && !game.knockdown && !portalTravel && !watchingIntro && tiltedAim(pitch,looking);
    const landing=time-landedAt;
    const standing=landing>.12 && !game.expedition?.tomb.busy && !portalTravel && !watchingIntro && !holdingSnowball && game.grounded && !axis && !vertical && Math.abs(v.x)<.15 && Math.abs(v.y)<.8 &&
      !game.crouching && !game.rolling && !game.slideSpeed && !game.spinning && !game.inWater && !game.jetting &&
      !game.climbing && !game.zipline && !game.jungle?.held && !family?.answering &&
      stroke===null && !carrying && !dead && !game.stunned && !game.grapple.deployed && !drillRunning && !(tool==='drill' && overheat>0) &&
      !swing && !queuedAim && !toolHeld && !jumping() && !(usingPad && pad.aim);
    const demoSpeed=stridePreview?.demoSpeed(standing,game.facing,dt) ?? 0;
    // Animate steps relative to the moving bark, even when it carries idle feet backward.
    const strideSpeed=demoSpeed || v.x-game.logSurfaceSpeed;
    const exposure=game.goldshaft?.exposure;
    const shell=game.goldshaft?.echoes;
    const hearingShell=shell?.lit && shell.song<(shell.sleeper?6:1.6);
    const relaxed=standing && !hearingShell && !opening() && !homecoming() && !game.activeBoss && !heroLine && !exposure?.signal && !exposure?.cloud && !exposure?.sick;
    const idle=stridePreview ? stridePreview.idle(dt,relaxed && !demoSpeed && !looking) :
      idleAnimation.update(dt,relaxed);
    const originalIdle=idle && stridePreview?.original ? stridePreview.originalIdle(idle) : undefined;
    const pixelIdle=originalIdle ? undefined : idle;
    audio.setEffectActive('idleWhistle',idle?.move==='whistle' && idle.time>=.18);
    if(idle && idle.time>=.18 && idle.time-dt<.18) {
      if(idle.move==='scratch' || idle.move==='bored') audio.playEffect('idleHmm');
      if(idle.move==='sleep') audio.playEffect('idleSleep');
    }
    const idleWeight=idle?.weight ?? 0;
    const death=dead ? T.MathUtils.clamp(1-(game.deathTicks-alpha)/DEATH_TICKS,0,1) : 0;
    const burn=game.deathCause==='lava' ? death : null;
    const soot=burn===null ? 0 : T.MathUtils.smoothstep(burn,.15,.65);
    const collapse=fallPose(T.MathUtils.clamp((death-(burn===null ? 0 : .15))/.58,0,1));
    const poison=game.deathCause==='poison' ? T.MathUtils.smoothstep(death,0,.25) :
      game.lastDamage==='poison' ? game.hurtTicks/HURT_TICKS*.69 : 0;
    const hurtFlash=portalTravel ? 0 : T.MathUtils.smoothstep(game.hurtTicks-acc/STEP,HURT_TICKS-10,HURT_TICKS-2);
    const riding=dead ? undefined : game.zipline;
    updatePulley(riding,renderX);
    const facing=theftTime!==null ? (theftTime<theft.ignite+.52 ? -1 : 1) : opening() || riding || pulling ? 1 : carrying || dead || game.knockdown ? game.facing : swing?.facing ??
      (stroke!==null && axis && !toolHeld ? Math.sign(axis) : isAiming && Math.abs(direction.x)>.06 ? Math.sign(direction.x) : game.facing);
    const poseEase=1-Math.exp(-dt*19);
    // Keep feet and collision fixed. Local X mirrors when the miner turns.
    const hurtAge=HURT_TICKS-game.hurtTicks+acc/STEP;
    const flinch=dead || portalTravel || game.knockdown ? 0 :
      T.MathUtils.smoothstep(hurtAge,0,3)*(1-T.MathUtils.smoothstep(hurtAge,3,16));
    const recoil=flinch*game.hurtDirection*facing;
    // Fold around the center of the airborne body. Release the feet immediately
    // on contact so the planted pose and grapple can take over on the same tick.
    // Keep spin-jump physics but let the open wing take the miner's weight.
    const gliding=game.expedition?.gliding && !dead;
    glider.update(!!gliding,game.simulationTime);
    const curling=game.spinning && !gliding && !game.rolling && !dead;
    spinTuck=curling ? T.MathUtils.lerp(spinTuck,1,poseEase) : 0;
    const swinging=game.jungle?.held && !swing && !toolHeld && !dead ? game.jungle.held : undefined;
    const vineAngle=swinging ? Math.atan2(renderX-swinging.x,swinging.y-renderY) : 0;
    const dozing=theftTime!==null && theftTime<theft.ignite;
    const posePitch=theftTime!==null ? (dozing ? -.95 : 1.34) : game.spinning || swinging || riding || pixelIdle ? 0 : pitch*(1-idleWeight);
    crouchBlend=dozing ? 1 : T.MathUtils.lerp(crouchBlend,game.crouching ? 1 : 0,poseEase);
    const aimDip=Math.max(0,-posePitch)/(Math.PI/2);
    const stretch=Math.max(0,posePitch)/(Math.PI/2);
    const slideDirection=Math.sign(game.slideSpeed);
    const slideBlend=T.MathUtils.smoothstep(Math.abs(game.slideSpeed),0,3.8);
    if(!slideDirection) nextSkidDust=0;
    const restingArm=watchingIntro ? -1.32+.91*reaction :
      isAiming ? Math.atan2(direction.y,Math.abs(direction.x)) : tool==='hands' ? -1.32 : -.64;
    const melee=swing && (tool==='pickaxe' || tool==='shovel') ?
      toolSwing(swing.tick+alpha,swing.angle,restingArm,swing.blocked || !!swing.rebound) : undefined;
    const windup=melee?.windup ?? 0,drive=melee?.drive ?? 0;
    const overhead=drive*(melee?.up ?? 0);
    const weightShift=(drive*(swing?.blocked ? -.75 : 1)-.55*windup)*(tool==='pickaxe' ? 1 : .77);
    const hipX=T.MathUtils.lerp(-.19*crouchBlend-.07*slideDirection*facing*slideBlend+.085*weightShift,-.26,spinTuck);
    const idleDip=originalIdle ? originalIdle.dip*idleWeight : (pixelIdle?.dip ?? 0)/ART_PIXELS;
    let hipY=-.31-.355*crouchBlend-.05*aimDip*(1-crouchBlend)-idleDip;
    const climbing=game.climbing && !dead;
    const inCart=!!game.goldshaft?.carts.riding;
    const walking=!inCart && !climbing && game.grounded && stroke===null && !game.rolling && !dead && !game.drilling && !game.jetting && !game.spinning;
    const moving=dt>0 && !portalTravel && Math.abs(v.x)>.6;
    let targetHipAdjustment=0;
    let feet:{x:number;y:number;angle:number;hip:number}[]|undefined;
    if(walking) {
      walkCycle.update(renderX-game.simulationTime*game.logSurfaceSpeed,pulling ? 2 : slideDirection ? 0 : strideSpeed,dt,crouchBlend,game.groundSlope,WALK_ARM_RATE[tool]);
      feet=[0,1].map(i=>{
        const index=facing>0 ? i : 1-i;
        const step=walkCycle.foot(index);
        const leading=index===(slideDirection>0 ? 1 : 0);
        const braced=(index ? .14 : -.14)+slideDirection*(leading ? .17 : -.06);
        const offset=T.MathUtils.lerp(step.x,braced,slideBlend),x=renderX+offset;
        const floor=game.footGround(x,baseY);
        const onSnow=floor?.material===Material.Snow && !game.cave.isWaterAt(x,floor.y+.17);
        const justPlanted=step.planted && !footPlanted[index];
        footPlanted[index]=step.planted;
        if(floor && justPlanted && moving && Math.abs(strideSpeed)>.6 && !slideDirection && time>=nextFootstep && !game.stunned){
          const wet=game.cave.isWaterAt(x,floor.y+.09);
          const volume=game.crouching ? .12 : .21+.09*Math.min(1,Math.abs(strideSpeed)/6);
          audio.playEffect(stepSound(floor.material,wet),volume,wet && game.inWater,{rate:index ? 1.06 : .96});
          nextFootstep=time+.125;
        }
        if(floor && onSnow && moving && time>=nextSnowPowder && (slideDirection ? leading : justPlanted)) {
          snowPowder(x,floor.y,v.x);
        } else if(floor && slideDirection && leading && game.wetSlide && moving && time>=nextSkidDust) {
          const speed=Math.abs(v.x);
          for(let j=0;j<graphics.count(speed*.45) && bursts.length<fragments.instanceMatrix.count;j++) {
            const vx=-slideDirection*(.3+Math.random()*1.8);
            bursts.push({x,y:floor.y+.27,z:1.35,vx,vy:vx*Math.tan(floor.angle)+1.4+Math.random()*2.6,
              color:j%2 ? splashColor : steamColor,angle:slideDirection*.6,gravity:14,
              size:.72+Math.random()*.65,stretch:1.5,life:.18+Math.random()*.20});
          }
          nextSkidDust=time+.045;
        } else if(floor && !onSnow && leading && Math.abs(game.slideSpeed)>.85 && time>=nextSkidDust && !game.cave.isWaterAt(x,floor.y+.09)) {
          skidDust(x,floor.y,floor.angle,game.slideSpeed);
          nextSkidDust=time+.045;
        }
        // The boots are in front of the cave face and project slightly lower.
        const sole=floor ? floor.y-baseY+.06 : .05;
        const toeLift=i===0 ? 0 : originalIdle ? originalIdle.toeLift*idleWeight : (pixelIdle?.toeLift ?? 0)/ART_PIXELS;
        // Bring the hips in with the stride so the rear ankle stays in reach.
        const hip=hipX+(i ? -1 : 1)*walkCycle.hipInset*(1-slideBlend);
        return {hip,x:offset*facing,y:-.80+sole+step.lift*(1-slideBlend)+toeLift,
          angle:((floor?.angle ?? 0)+step.pitch*(1-slideBlend))*facing};
      });
      const [left,right]=feet;
      const reach=Math.min(avatar.legHipLimit(0,left.hip,left.x,left.y,left.angle),
        avatar.legHipLimit(1,right.hip,right.x,right.y,right.angle));
      const strideDip=.065*T.MathUtils.smoothstep(Math.abs(strideSpeed),0,4)*(1-crouchBlend);
      targetHipAdjustment=Math.max(left.y+.13,right.y+.13,hipY-.25,Math.min(hipY-strideDip,reach))-hipY;
    } else {
      walkCycle.reset();
      footPlanted.fill(false);
      if(moving && time>=nextSnowPowder && game.rolling && game.grounded && game.groundMaterial===Material.Snow && !game.inWater) {
        snowPowder(renderX-Math.sign(v.x)*.18,baseY,v.x);
      }
    }
    hipAdjustment=T.MathUtils.lerp(hipAdjustment,targetHipAdjustment,1-Math.exp(-dt*11));
    hipY=T.MathUtils.lerp(hipY+hipAdjustment+walkCycle.torsoBob*(1-slideBlend),-.13,spinTuck);
    const ropeLean=game.grove?.kind==='rope' ? -.46*game.grove.balance : 0;
    const armsFree=!carrying && !holdingSnowball && !toolHeld && !swing && !queuedAim && !drillRunning && !game.grapple.deployed;
    const freeStride=walking && landing>=.08 && Math.abs(strideSpeed)>.2 && !slideDirection && !idle && armsFree &&
      !(tool==='drill' && overheat>0) &&
      !family?.answering && !riding && !swinging && !game.stunned && !game.knockdown && !flinch && !reaction &&
      !portalTravel && !ropeLean;
    const travel=freeStride && !stridePreview?.original ? walkCycle.travelPose(facing,tool!=='hands',crouchBlend) : undefined;
    function currentAction():Action|undefined {
      if(inCart)return 'brace';
      if(pulling)return 'lift';
      if(idle || freeStride || climbing || game.rolling || portalTravel || watchingIntro) return;
      if(dead || game.knockdown) return 'down';
      if(riding) return 'hang';
      if(gliding && armsFree) return 'glide';
      if(swinging) return 'vine';
      if(curling && armsFree) return 'spin';
      if(carrying) return 'lift';
      if(swing?.throwing || holdingSnowball) return 'throw';
      if(swing) return windup>drive ? 'windup' : swing.tick<=swing.strikeTick+1 ? 'strike' : 'follow';
      if(game.grapple.deployed) return 'reel';
      if(toolHeld || queuedAim || drillRunning || game.drilling) return 'brace';
      if(flinch) return 'hurt';
      if(game.stunned) return 'stun';
      if(family?.answering) return 'wave';
      if(stroke!==null || game.swimming && !game.grounded) return 'swim';
      if(game.jetting) return 'jet';
      if(!game.grounded) return airAction(v.y);
      if(slideDirection) return 'slide';
      if(crouchBlend>.35) return 'crouch';
      if(landing<.12) return landing<.06 ? 'land' : 'recover';
      return 'stand';
    }
    const action=currentAction();
    const posed=action && !stridePreview?.original ? actionPose(action,tool!=='hands',stroke) : undefined;
    const stowed=inCart || action==='spin' || action==='hang' || action==='glide' || action==='vine' || action==='swim' || action==='down' || action==='lift' || action==='wave';
    // Let the original shoulder, grip and helmet turn together when aiming.
    // Keep the new leg cycle, but don't rock a held aim with every step.
    const legPose=travel ?? posed;
    const body=looking && !stowed ? undefined : legPose;
    const strideRock=legPose && !body ? 0 : .075*walkCycle.strideSwing*(1-slideBlend)*(1-.5*crouchBlend);
    avatar.group.position.set(renderX-facing*(swinging ? .29 : riding ? .06 : 0),baseY+.80-.41*game.knockdown-(burn!==null && game.inLava ? .38*collapse : 0),1);
    avatar.group.visible=!game.rolling;
    snapActor(avatar.group);
    avatar.group.scale.set(facing,1,1);
    avatar.group.rotation.z=dead ? facing*(collapse*1.54+(burn===null ? 0 : Math.sin(burn*29)*.16*(1-soot))) :
      curling ? avatar.group.rotation.z-game.facing*dt*14 :
      game.knockdown ? facing*1.56*game.knockdown : posed ? 0 :
      game.stunned ? facing*(.17+.12*Math.sin(time*28)) : riding ? .16 : vineAngle*.72+ropeLean;
    // Resolve clearance in the upright physics pose before posing the load.
    const carryPosition=carrying ? game.crates.carryPosition(game.player,game.facing) : null;
    carryGrips.visible=!!carryPosition;
    if(carryPosition){
      const crate=game.crates.carried ? crateMeshes.get(game.crates.carried)?.mesh : undefined;
      poseCarry(avatar.group,carryGrips,carryPosition.x-p.x,carryPosition.y-p.y,curling,crate,game.river?.id===154 ? .15 : 0);
    }
    powderArt.update(game.powder,p.x,p.y,game.simulationTime,carryPosition ? carryGrips : null,game.blasts);
    stunStars.visible=game.stunned && !dead && !portalTravel;
    if(stunStars.visible) {
      stunStars.position.set(renderX-facing*.56*game.knockdown,baseY+1.79-.78*game.knockdown,1.34);
      stunStars.children.forEach((star,i)=>{
        const angle=time*8+i*2*Math.PI/3;
        star.position.set(Math.cos(angle)*.40,Math.sin(angle)*.115,Math.sin(angle)*.08);
        star.rotation.z=angle*.5;
      });
    }
    const heat=burn===null ? (game.onFire ? .53 : 0) : 1-T.MathUtils.smoothstep(burn,.15,.70);
    const chill=game.chillTint,mud=game.mudStain,damp=game.dampness;
    avatar.setInjury(soot,heat,poison,hurtFlash,chill,mud,damp);
    avatar.setSnowCover(playerSnow);
    if(dt>0 && !game.inWater && !game.rolling && !dead && !portalTravel && damp>.22 &&
        time>=nextWetDrip && bursts.length<fragments.instanceMatrix.count) {
      const offset=(Math.random()-.5)*.49;
      bursts.push({x:renderX+offset,y:baseY+.40,z:1.28,vx:v.x*.22+offset,vy:-.3,gravity:10,
        color:mud>.2 ? game.surface && renderY<worldDepth ? caveMudColor : swampSplashColor : chill>.2 ? coldDripColor : splashColor,
        angle:0,spin:0,life:.27,size:.37,stretch:1.65});
      nextWetDrip=time+.13+.22*(1-damp);
    }
    lavaBurn.update(burn,renderX,renderY,!dead && game.onFire ? time : undefined);
    const flightLean=game.jetting ? .14*facing*T.MathUtils.clamp(v.x/5,-1,1) : 0;
    const lean=pixelIdle || body ? 0 : T.MathUtils.lerp(avatar.torso.rotation.z,curling ? -.73 :
      posePitch*.21*(1-.5*crouchBlend)-.54*crouchBlend+.23*slideDirection*facing*slideBlend+
      strideRock+(originalIdle?.lean ?? 0)*idleWeight-.14*reaction-(axis ? .42 : .22)*strokeWeight-.31*weightShift+.25*overhead-flightLean-.35*recoil,poseEase);
    avatar.torso.rotation.z=lean;
    avatar.torso.position.set(hipX-Math.sin(lean)*.08+.09*recoil,hipY+Math.cos(lean)*.08+.025*stretch-.06*drive+.12*overhead-.10*flinch,0);
    if(body) {
      const torso=avatar.torso.position;
      torso.x=(Math.round(torso.x*ART_PIXELS+4*crouchBlend-5*ropeLean*facing)+body.torsoX)/ART_PIXELS;
      torso.y=(Math.round(torso.y*ART_PIXELS)-(posed?.dip ?? 0))/ART_PIXELS;
    }
    const offsets=pixelIdle ?? body;
    avatar.head.position.x=offsets ? offsets.headX/ART_PIXELS : -.10*spinTuck;
    avatar.head.position.y=.43+(offsets?.headY ?? 0)/ART_PIXELS;
    // Let the shoulders rock on each step without rolling the face and lamp.
    avatar.head.rotation.z=pixelIdle || body ? 0 : T.MathUtils.lerp(avatar.head.rotation.z,curling ? -.56 :
      posePitch*.28+.18*crouchBlend+(originalIdle?.head ?? 0)*idleWeight+.22*reaction-.14*recoil-strideRock,poseEase);
    rollBall.visible=game.rolling;
    rollBall.position.set(renderX+.08*flinch*game.hurtDirection,renderY-.04*flinch,1);
    if(rollBall.visible)snapActor(rollBall);
    rollBall.scale.set(1+.10*flinch,1-.10*flinch,1);
    const rollSpeed=game.rolling ? v.x*(game.grounded ? Math.hypot(1,game.groundSlope) : 1) : 0;
    if(game.rolling) rollingMiner.update(rollSpeed*dt/game.footOffset,game.ballBoost ? rollSpeed : 0,hurtFlash,chill,mud);
    // Sample by distance so the trail stays continuous through a fast launch.
    if(game.ballBoost && Math.abs(rollSpeed)>9 && !game.inWater && !portalTravel) {
      const speed=Math.hypot(v.x,v.y);
      trailDistance+=dt*speed;
      const spacing=.28/graphics.density;
      while(trailDistance>=spacing) {
        trailDistance-=spacing;
        if(bursts.length>=fragments.instanceMatrix.count) continue;
        const back=(trailDistance+.21)/speed,across=(Math.random()-.5)*.49/speed;
        bursts.push({x:renderX-v.x*back-v.y*across,y:renderY-v.y*back+v.x*across,z:.91,
          vx:0,vy:0,gravity:0,spin:0,angle:Math.atan2(-v.x,v.y),color:rollSpark,
          size:1.55,stretch:2.7+Math.random()*1.7,glow:1.9,life:.13});
      }
    } else trailDistance=0;
    jetpack.pack.visible=!dead && game.owned.has('jet') && !game.swimming && !game.rolling && !game.spinning;
    packTheft.update(theftTime,renderX,baseY);
    const thrust=jetpack.pack.visible && game.jetting && !portalTravel;
    let clearance=2;
    if(thrust) {
      jetpack.pack.getWorldPosition(jetOrigin);
      // Reuse the boot probe, lowered to cover the full length of the flame.
      const floor=game.footGround(jetOrigin.x,baseY-.36);
      if(floor) clearance=Math.max(.08,jetOrigin.y-floor.y);
    }
    jetpack.update(time,thrust,v.x*facing,Math.max(0,v.y),clearance);
    // Shed hot pixels in world space so they linger as the miner turns or lets go.
    jetSparks=thrust && clearance>1 ? jetSparks+dt*54*graphics.density : 0;
    if(jetSparks>=1) jetpack.nozzle.updateWorldMatrix(false,false);
    while(jetSparks>=1) {
      jetSparks--;
      if(bursts.length>=fragments.instanceMatrix.count) continue;
      const spread=Math.random()-.5,offset=.48+Math.random()*.34;
      jetOrigin.set(spread*.42,-offset,-.09).applyMatrix4(jetpack.nozzle.matrixWorld);
      const vx=spread*3*facing-v.x*.16,vy=-1.6-Math.random()*2;
      bursts.push({x:jetOrigin.x,y:jetOrigin.y,z:jetOrigin.z,vx,vy,
        color:sparkColors[Math.random()<.3 ? 0 : 1],angle:Math.atan2(vx-v.x,v.y-vy),spin:0,gravity:1,
        life:Math.min(.18+Math.random()*.15,(clearance-offset)/-vy),
        size:.65+Math.random()*.5,stretch:1+Math.random()*1.35,glow:1.6});
    }
    bit.visible=!idle && !dead && tool==='drill' && !game.rolling && (!game.spinning || drillRunning || overheat>0);
    if(bit.visible) {
      if(drillRunning) bit.rotation.x+=dt*28;
      bit.position.set(.25+Math.sin(time*93)*.07*overheat,Math.sin(time*71)*.12*overheat,0);
      bit.rotation.y=Math.sin(time*99)*.20*overheat;
      bit.rotation.z=Math.sin(time*77)*.28*overheat;
      bit.scale.setScalar(drillRunning ? .9 : .70);
      heatedDrill.setHeat(game.drillHeat,overheat);
    }
    for(let i=0;i<2;i++) {
      const side=i ? 1 : -1;
      if(feet) {
        const {x,y,angle,hip}=feet[i];
        // Snap the contact in world space so the rounded root can't drag a planted boot.
        const footX=legPose ? (snapPixel(renderX+x*facing)-avatar.group.position.x)*facing : x;
        avatar.poseLeg(i,hip,hipY,footX,y,angle,true);
      } else if(posed?.feet) {
        const [x,y,angle]=posed.feet[i];
        avatar.poseLeg(i,hipX,hipY,x/ART_PIXELS,y/ART_PIXELS,angle);
      } else if(dead) {
        avatar.poseLeg(i,hipX,hipY,side*(.18-.08*collapse)+.04,-.74+(side>0 ? .14 : .02)*collapse,side*.26);
      } else if(riding) {
        avatar.poseLeg(i,hipX,hipY,.28+side*.17,-.55+side*.09,.24+side*.1);
      } else if(curling) {
        const x=T.MathUtils.lerp(side*.195+.048,.07+side*.12,spinTuck);
        const y=T.MathUtils.lerp(-.745,-.43+side*.04,spinTuck);
        avatar.poseLeg(i,hipX,hipY,x,y,T.MathUtils.lerp(side*.16,-.71+side*.16,spinTuck));
      } else if(stroke!==null) {
        const push=T.MathUtils.smoothstep(stroke,.21,.64);
        const tuck=(1-push)*strokeWeight;
        const kick=Math.sin((stroke+i*.13)*2*Math.PI);
        avatar.poseLeg(i,hipX,hipY,side*.14+.048-(.14+.12*push)*strokeWeight+kick*.09,
          -.79+.13*tuck+.08*Math.max(0,kick),.26*kick-.18*push*strokeWeight);
      } else if(game.swimming && !game.grounded) {
        const kick=Math.sin(time*19+i*Math.PI);
        avatar.poseLeg(i,hipX,hipY,side*.14+.048+kick*.15,-.79+Math.max(0,kick)*.10,kick*.46);
      } else {
        avatar.poseLeg(i,hipX,hipY,side*.195+.048,-.745,side*.16);
      }
    }
    avatar.legs.instanceMatrix.needsUpdate=true;
    avatar.pickaxe.visible=!idle && !dead && tool==='pickaxe';
    shovel.visible=!idle && !dead && tool==='shovel' && !game.rolling;
    const original=freeStride && stridePreview?.original
      ? stridePreview.arms(tool,strideSpeed,crouchBlend,slideBlend,restingArm,avatar.freeArmRest,lean,isAiming) : undefined;
    const backSwing=travel ? (body ? 0 : avatar.freeArmRest+.35*walkCycle.armSwing-lean) :
      melee ? avatar.freeArmRest+.85*windup-.53*drive : original?.back;
    let armAngle=travel && !isAiming ? 0 : original?.arm ?? restingArm;
    let reach=0,closed=0;
    if(holdingSnowball) {armAngle=-.20;reach=.65;closed=1;}
    if(carryPosition) {
      avatar.arm.getWorldPosition(shoulder);
      avatar.group.worldToLocal(shoulder);
      const dx=(carryPosition.x-p.x)*facing-shoulder.x;
      armAngle=Math.atan2(carryPosition.y-p.y-shoulder.y,Math.max(.18,Math.abs(dx)));
    }
    if(burn!==null) {
      armAngle=.62+Math.sin(burn*28)*.88*(1-soot)-soot*1.6;
    } else if(dead) {
      armAngle=-1.38+collapse*.60;
    } else if(swing) {
      const tick=swing.tick+alpha;
      const {angle:strike,strikeTick}=swing;
      if(swing.throwing) {
        const windup=T.MathUtils.smoothstep(tick,0,3);
        const release=T.MathUtils.smoothstep(tick,3,strikeTick);
        const follow=T.MathUtils.smoothstep(tick,strikeTick,SWING_TICKS);
        const raisedArm=T.MathUtils.lerp(-.20,2.1,windup);
        const throwingArm=T.MathUtils.lerp(raisedArm,strike,release);
        armAngle=T.MathUtils.lerp(throwingArm,restingArm,follow);
        reach=release*(1-follow);
        closed=Number(holdingSnowball);
      } else if(tool==='hands') {
        reach=T.MathUtils.smoothstep(tick,0,strikeTick)*(1-T.MathUtils.smoothstep(tick,strikeTick+2,SWING_TICKS));
        closed=T.MathUtils.smoothstep(tick,strikeTick-2,strikeTick+1);
        armAngle=T.MathUtils.lerp(restingArm,strike,reach);
      } else if(melee) armAngle=melee.angle;
    }
    // Cancel the torso's lean at the arm so the tool stays on its aim line.
    avatar.arm.rotation.z=armAngle-avatar.torso.rotation.z;
    avatar.grip.rotation.z=original?.grip ?? (tool==='pickaxe' && !isAiming && !body ? 1.17*(1-(melee?.active ?? 0)) : 0);
    avatar.poseHands(!body && tool==='hands' && (!!swing || holdingSnowball),reach,closed,avatar.arm.rotation.z,backSwing);
    avatar.poseToolSwing(melee);
    const aimed=!!swing || holdingSnowball || action==='brace' || action==='reel' || isAiming && tool!=='hands';
    // Keep the stride and free arm moving while the tool follows the aim.
    const limbs=body && aimed && !stowed ? {...body,far:pointingArm(armAngle,reach>.55)} : body;
    if(theftTime!==null) {
      avatar.pickaxe.visible=shovel.visible=bit.visible=false;
      avatar.poseArms(undefined,dozing ? {weight:1,frontArm:.14,frontElbow:1.16,backArm:.2,backElbow:.88} :
        {weight:1,frontArm:2.17,frontElbow:.36,backArm:1.12,backElbow:.42});
    } else if(limbs) {
      if(stowed) avatar.pickaxe.visible=shovel.visible=bit.visible=false;
      if(!aimed) avatar.grip.rotation.z=-avatar.arm.rotation.z;
      avatar.poseArms(undefined);
      pixelHero.alignGrip(limbs);
    } else if(dead) {
      avatar.poseArms(undefined,{weight:1,frontArm:armAngle,frontElbow:.58*collapse,
        backArm:-1.38-.36*collapse,backElbow:.26*collapse});
    } else if(riding) {
      avatar.pickaxe.visible=shovel.visible=bit.visible=false;
      avatar.poseArms(undefined,{weight:1,frontArm:.47,frontElbow:.54,backArm:1.94,backElbow:-.63});
    } else if(swinging) {
      avatar.pickaxe.visible=shovel.visible=bit.visible=false;
      const tilt=facing*vineAngle*.28;
      avatar.poseArms(undefined,{weight:1,frontArm:1.04+tilt,frontElbow:.52,backArm:.22+tilt,backElbow:.87});
    } else if(curling && armsFree) {
      avatar.poseArms(undefined,{weight:spinTuck,frontArm:-.76,frontElbow:-1.35,backArm:-.72,backElbow:1.04});
    } else if(stroke!==null && strokeWeight>.01 && armsFree) {
      const pull=T.MathUtils.smoothstep(stroke,.22,.59),backPull=T.MathUtils.smoothstep(stroke,.28,.66);
      const recover=T.MathUtils.smoothstep(stroke,.60,.96);
      avatar.poseArms(idle,{
        weight:strokeWeight,
        frontArm:T.MathUtils.lerp(T.MathUtils.lerp(.94,-2.30,pull),-1.10,recover),
        backArm:T.MathUtils.lerp(T.MathUtils.lerp(.77,-2.12,backPull),-1.40,recover),
        frontElbow:.18+.76*Math.sin(Math.PI*pull)+.55*recover,
        backElbow:.22+.69*Math.sin(Math.PI*backPull)+.40*recover,
      });
    } else if(family?.answering && armsFree && !game.rolling){
      avatar.poseArms(undefined,{weight:family.answering,frontArm:1.32,frontElbow:.28,backArm:.35,backElbow:.22});
    } else avatar.poseArms(pixelIdle,originalIdle);
    const showWeapon=!idle && !dead && !game.rolling && !swinging && !riding && !(posed && stowed);
    ranged.bow.visible=showWeapon && tool==='bow';
    ranged.bomb.visible=showWeapon && tool==='bombs' && game.ammo.bombs>0 && !game.reloading;
    launcher.visible=showWeapon && tool==='grapple';
    rope.visible=hook.visible=launcher.visible && ropePoints.length>0;
    if(rope.visible) {
      launcher.localToWorld(ropeGrip.set(.4,0,0));
      rope.count=ropePoints.length;
      ropePoints.forEach((start,i)=>{
        const end=ropePoints[i+1] ?? ropeGrip;
        const dx=end.x-start.x,dy=end.y-start.y;
        transform.makeRotationZ(Math.atan2(dy,dx)-Math.PI/2).scale(ropeScale.set(1,Math.hypot(dx,dy),1));
        transform.setPosition((start.x+end.x)/2,(start.y+end.y)/2,1.30);
        rope.setMatrixAt(i,transform);
      });
      rope.instanceMatrix.needsUpdate=true;
      const tip=ropePoints[0],hookAim=game.grapple.direction!;
      hook.position.set(tip.x,tip.y,1.30);
      hook.rotation.z=Math.atan2(hookAim.y,hookAim.x)+(game.grapple.attached ? Math.PI : 0);
    }
    const flashAge=(time-hookImpactTime)/.23;
    hookFlash.visible=flashAge<1;
    if(hookFlash.visible) {
      const spread=.48+.85*flashAge;
      hookFlash.scale.set(spread,spread,1);
      hookFlash.material.opacity=(1-flashAge)*.84;
    }
    const overheated=overheat>0, justOverheated=overheated && !drillWasCooling;
    if(bit.visible && (drillRunning || overheated) && (time>=nextDrillSmoke || justOverheated)) {
      bit.localToWorld(overheated ? smokeOrigin.set(-.14,0,0) : smokeOrigin.set(.02,.22,.21));
      if(overheated) smokeOrigin.y+=.32;
      const count=graphics.count(justOverheated ? 14 : overheated ? overheat*6 : 1);
      const spread=overheated ? .42 : 0;
      for(let i=0;i<count && puffs.length<smoke.instanceMatrix.count;i++) {
        puffs.push({x:smokeOrigin.x+(Math.random()-.5)*spread,y:smokeOrigin.y+(Math.random()-.5)*spread,
          z:smokeOrigin.z+.16,vx:-direction.x*.65+(Math.random()-.5)*(overheated ? 2 : .4),
          vy:1.35+Math.random()*(overheated ? 1.9 : .55),age:0,
          life:overheated ? .95+Math.random()*.45 : .46+Math.random()*.15,
          size:overheated ? 1.65+overheat*.75+Math.random()*.5 : 1,color:overheated ? overheatedSmokeColor : normalSmokeColor});
      }
      nextDrillSmoke=time+(overheated ? .13-overheat*.07 : .06);
    }
    updatePuffs(dt);
    if(dt>0 && !dead && !portalTravel && time>=nextSpray){
      nextSpray=time+.065;
      // Bound the spray budget independently of the size of the simulated mine.
      let impacts=0;
      for(const group of [outlets,waterDrops,lavaDrops])for(const f of group){
        if(impacts>=6)break;
        if(!f.landed || Math.abs(f.x-focus)>halfWidth+f.half+1 || Math.abs(f.bottom-focusY)>halfHeight+1)continue;
        if(f.power<.55 && Math.random()>f.power*1.8)continue;
        impacts++;
        const x=f.x+(Math.random()-.5)*1.6*f.half;
        const hit=!f.hot && waterCrossing(waterSurfaces,{x,y:f.bottom+.45},{x,y:f.bottom-.45});
        const y=hit ? hit.y : f.bottom;
        if(hit && time>=nextRing){
          ripples.add(x,y,hit.cap,time);
          nextRing=time+.24;
        }
        const acid=game.goldshaft && (f.mud ?? 0)>.3;
        const tint=f.hot?sparkColors[1]:acid?acidSpray:undefined;
        sprayDrops(x,y,f.power*.6,0,Math.ceil(f.power*(f.hot?2:4)),tint);
        if(f.power>.3 && puffs.length<smoke.instanceMatrix.count && Math.random()<f.power*.55)
          puffs.push({x,y:y+.08,z:.83,vx:(Math.random()-.5)*1.7,vy:.6+Math.random(),
            age:0,life:.42,size:.65+f.power*.6,color:tint ?? coldDripColor});
      }
      const y=renderY+game.footOffset;
      const contact=streamContact(game,waterStreams,renderX,y) ??
        (lavaStreams.length ? streamContact(game,lavaStreams,renderX,y) : undefined);
      if(contact && !game.cave.isWaterAt(contact.x,y)){
        const {x:impact,drop}=contact;
        const color=drop.hot?sparkColors[1]:game.goldshaft && (drop.mud ?? 0)>.3?acidSpray:splashColor;
        const count=graphics.count(Math.ceil(1+drop.power*3));
        for(let i=0;i<count && bursts.length<fragments.instanceMatrix.count;i++){
          const side=i%2?1:-1;
          const vx=side*(1.15+Math.random()*1.85)+v.x*.23;
          bursts.push({x:impact+side*Math.random()*.12,y:y+.04,z:1.42,
            vx,vy:.7+Math.random()*2.9+Math.min(0,v.y*.24),gravity:21,
            color:i===0?sparkWhite:color,angle:-side*.8,spin:-side*5,
            size:.44+Math.random()*.42,stretch:1.4,life:.23+Math.random()*.16});
        }
      }
    }
    if(!dead && time>=nextBubble) {
      if(game.rolling) mouth.set(p.x,p.y+.14,1.10);
      else avatar.head.localToWorld(mouth.set(.19,.035,.16));
      const y=mouth.y-(mouth.z-LIQUID_FRONT)*CAMERA_LIFT/CAMERA_DISTANCE;
      if(game.cave.isWaterAt(mouth.x,y+.07)) {
        bubbles.emit(mouth.x,y);
        nextBubble=time+.58+Math.random()*.61;
      }
    }
    if(Math.floor(time*3)!==Math.floor((time-dt)*3)) {
      for(const {vent} of game.fires)if(vent && Math.abs(camera.position.x-vent.x)<halfWidth+1)
        bubbles.emit(vent.x,vent.y+.18,true);
    }
    bubbles.update(dt,game.cave,waterSurfaces);
    lamp.visible=!portalTravel && !dead && !game.rolling && !game.spinning;
    const liveAim={direction,keyboard:inputAim.keyboard};
    const pending=swing && (!showAimTiles || swing.tick<swing.strikeTick) &&
      !(liveAim.keyboard && aimsAtPickaxeCorner(liveAim) &&
        (!swing.aim.keyboard || !sameDirection(liveAim.direction,swing.aim.direction))) ? swing : undefined;
    const previewAim=pending?.aim ?? liveAim;
    const aimHidden=!!riding || !!portalTravel || tool==='drill' && (game.drillCoolingDown || game.goldshaft?.drillBroken);
    const t=aimHidden || (showAimTiles && tool==='drill') ? null :
      (tool==='hands' || tool==='shovel' ? null : pending?.target) ?? toolTarget(previewAim);
    const objectTarget=t?.dynamite || t?.barrel || t?.crate || t?.monster || t?.thorn;
    const activeCrate=t?.crate && game.crates.active.has(t.crate.collider.handle) ? t.crate : null;
    const activeMonster=t?.monster?.hearts ? t.monster : null;
    const activeKeg=t?.barrel || t?.dynamite ? t : null;
    const activeThorn=t?.thorn && game.jungle?.hasThorn(t.thorn,game.cave.solid) ? t : null;
    const diagonalHits=t && !objectTarget && aimsAtPickaxeCorner(previewAim)
      ? game.diagonalDigHits(t.x,t.y,previewAim.direction,p) : undefined;
    const targetTiles=diagonalHits?.map(hit=>hit.tile) ?? (t && !objectTarget
      ? game.digTiles(t.x,t.y,terrainTool(),previewAim.direction,previewAim.keyboard,p) : []);
    const primaryTile=targetTiles[0];
    reticle.visible=t!==null && (objectTarget ? !!(activeCrate || activeMonster || activeThorn || activeKeg) :
      !showAimTiles && primaryTile!==undefined);
    reticle.scale.set(activeThorn ? 1.12 : objectTarget ? .86 : 1,objectTarget ? .86 : 1,1);
    if(activeCrate || activeMonster || activeThorn || activeKeg) {
      const point=activeKeg ?? activeThorn ?? (activeCrate ? activeCrate.body.translation() : activeMonster!.center);
      reticle.position.set(point.x,point.y,1.30);
    } else if(primaryTile!==undefined) reticle.position.set(primaryTile%game.cave.width+.5,Math.floor(primaryTile/game.cave.width)+.5,.71);
    tileGizmos.visible=false;
    for(const outline of bevelGizmos) outline.visible=false;
    if(showAimTiles && !carrying && !dead && !aimHidden) {
      let tiles=tool==='drill' ? game.cave.drillTiles(p.x,p.y,direction.x,direction.y) :
        game.rolling ? [] : targetTiles;
      if(diagonalHits && !game.rolling) {
        tiles=[];
        let bevelCount=0;
        for(const {tile,bevel} of diagonalHits) {
          if(!bevel) {
            tiles.push(tile);
            continue;
          }
          const outline=bevelGizmos[bevelCount++];
          outline.position.set(bevel.x+.5,bevel.y+.5,.71);
          outline.scale.set(bevel.side,bevel.vertical,1);
          outline.visible=true;
        }
      }
      const corner=t && !objectTarget && aimsAtPickaxeCorner(previewAim) ? t.x+t.y*game.cave.width : undefined;
      const showCornerGuide=corner!==undefined && tiles.length>0 && !tiles.includes(corner);
      if(showCornerGuide) tiles=[corner,...tiles];
      tileGizmos.count=tiles.length;
      tileGizmos.visible=tiles.length>0;
      if(tileGizmos.visible) {
        tileGizmos.setColorAt(0,showCornerGuide ? cornerGuideColor : targetColor);
        tileGizmos.instanceColor!.needsUpdate=true;
        tiles.forEach((i,slot)=>{
          const scale=showCornerGuide && slot===0 ? .72 : 1;
          transform.makeScale(scale,scale,1).setPosition(i%game.cave.width+.5,Math.floor(i/game.cave.width)+.5,.71);
          tileGizmos.setMatrixAt(slot,transform);
        });
        tileGizmos.instanceMatrix.needsUpdate=true;
      }
    }
    canvas.style.cursor=usingPad ? 'none' : aimMode==='mouse'&&(reticle.visible||tileGizmos.visible)?'crosshair':'default';
    updateHud();
    updateMapTimer();
    updatePortalGlimpse(dt,p);
    const departure=portalTravel?.phase==='depart' ? portalTravel.elapsed/PORTAL_DEPARTURE_SECONDS : 0;
    const arrival=portalTravel?.phase==='arrive' ? portalTravel.elapsed/PORTAL_ARRIVAL_SECONDS : 1;
    const secretGate=portalTravel?.secret ? chapter?.secretPortal : undefined;
    const destination=portalTravel?.phase==='depart' ? portalTravel.link?.from ?? secretGate ?? chapter?.portal : null;
    const warp=destination ? departure : Math.min(.999,1-T.MathUtils.smoothstep(arrival,.01,.64));
    const carriedCrate=destination && game.crates.carried ? crateMeshes.get(game.crates.carried)?.mesh : undefined;
    if(!dead) playerDeath.reset();
    playerWarp.update(warp,destination?.x ?? renderX,destination ? (portalTravel?.link ? destination.y+1 :
      secretGate ? secretGate.y+.72 : storyVisuals.portal.position.y) : renderY+.06,destination ? .82 : 1,carriedCrate);
    arrivalBlink.update(arrival,renderX,renderY+.06);
    const storyIndex=game===cottagePreview?.game ? 0 : storySave?.chapter ?? 0;
    const sceneTime=game===cottagePreview?.game ? Math.min(time,INTRO_QUIET_SECONDS-.01) : chapter ? introTime : null;
    storyVisuals.update(chapter,storyIndex,sceneTime,portalGlimpseTime,
      portalReady(),time,secretGate ? 0 : Math.sin(departure*Math.PI),game.crateGateLift,game.duel,family?.elapsed,hookAscent(p.y),entrance?.act==='wizard' ? entrance.pose : 0,game.simulationTime,game.crateOnPlate,game.castle?.apparition);
    storyVisuals.family(family,p);
    cottage.root.visible=!!game.expedition && Math.abs(camera.position.x-145)<halfWidth+11 && Math.abs(camera.position.y-CAMERA_LIFT-floorY)<halfHeight+8;
    if(cottage.root.visible){
      const t=opening()?cottageTime:null;
      cottage.update(t);
      storyVisuals.morning(t,time);
    }
    const speech=storyVisuals.speech,raftLine=family?.raftLine;
    if(dead || !hintsChoice.checked)digHints.clear();
    const canThink=!speech.text && !heroLine && !controlsLocked() && !game.rolling && !game.spinning &&
      !document.hidden && !dead && hintsChoice.checked;
    const suggestedTool=canThink && digHints.current(p,time);
    const mineThought=canThink && game.goldshaft && feedback.current(time);
    const approachingLockedDoor=controlsLocked() || dead || document.hidden ? undefined : game.keyRequiredAt;
    if(approachingLockedDoor!==keyNoticeDoor) {
      keyNoticeDoor=approachingLockedDoor;
      keyNoticeUntil=time+2.25;
    }
    const keyNotice=time<keyNoticeUntil ? keyNoticeDoor : undefined;
    const passage=game.expedition && game.owned.has('roll') && !game.rolling && canThink && !suggestedTool && !keyNotice &&
      connected.level?.rollPassages?.some(r=>Math.abs(p.y-r.y-.8)<.7 && p.x>=r.x-1.6 && p.x<=r.x+r.width+1.6);
    const suggestHook=canThink && game.expedition && game.grounded && p.y>=worldDepth+136 && !game.grapple.deployed &&
      tool!=='grapple' && !game.owned.has('jet') && grips.some(([x,y])=>Math.abs(p.x-x-.5)<2 && Math.abs(p.y-y-worldDepth-.8)<.7);
    const suggestRoll=passage || game===storyGame && rollHint.update(game,p,time,canThink && !suggestedTool && !keyNotice);
    const suggestBoots=canThink && game.expedition && !game.weighted && game.inWater &&
      ((p.x>=13 && p.x<33 && Math.abs(p.y-worldDepth-86)<1.6) || game.expedition.cove.trapped);
    const thoughtBubble=suggestedTool ? toolThoughts[suggestedTool] : suggestRoll ? ballThought : suggestBoots ? bootsThought : suggestHook ? hookThought : mineThought;
    const spokenHint=keyNotice ? (game.expedition && !game.expedition.vaultReady ?
      (game.hasKey ? 'Six seals for six bolts…' : 'Six seals and a key…') :
      game.island?.id===215 ? (game.keyHidden ? 'The pirate below has the key!' : 'The key is below deck!') : 'You need a key') :
      thoughtBubble ? thoughtBubble.getAttribute('aria-label')! : heroLine;
    const caption=raftLine?.text ?? spokenHint;
    if(heroSpeech.textContent!==caption) heroSpeech.textContent=caption;
    if(finale?.busy){
      const t=finale.age;
      if(t<1.7)drawSpeech("I'm sorry...",finale.origin,17.35);
      else if(t>2.65 && t<4.9)drawSpeech("Fool. He kept us silent.",finale.origin,18.9);
      else drawSpeech('',0,0);
    }else if(raftLine) drawSpeech(raftLine.text,raftLine.actor.x,raftLine.actor.y+2);
    else if(keyNotice) drawSpeech(spokenHint,keyNotice.x,keyNotice.y+(game.expedition ? 4.18 : 1.65));
    else if(speech.text) drawSpeech(speech.text,speech.x,speech.y);
    else if(heroLine && !game.rolling && !game.spinning) {
      avatar.head.getWorldPosition(speaker);
      const inCell=family?.kind==='jar' && renderX>=mangroveCell.left && renderX<mangroveCell.door+1 &&
        baseY>=mangroveCell.floor-.25 && baseY<mangroveCell.roof;
      drawSpeech(heroLine,speaker.x,Math.max(inCell?mangroveCell.roof:renderY+1,speaker.y+.58));
    } else if(thoughtBubble) {
      avatar.head.getWorldPosition(speaker);
      drawSpeech(thoughtBubble,speaker.x,speaker.y+.58);
    } else if(idle?.speech && idleWeight>.05 && !game.goldshaft?.stall(game)) {
      avatar.head.getWorldPosition(speaker);
      drawSpeech(idle.speech,speaker.x,speaker.y+.58+Math.sin(idle.time*4)*.045);
    } else drawSpeech(heroLine,renderX,renderY+1);
    if(status.hasChildNodes()) {
      speaker.set(renderX,renderY,1).project(camera);
      playerY=(1-speaker.y)*screenHeight/2;
      placeNotice();
    }
    const interior=chapter?.level.mountain?.interior;
    const tunnelSurface=interior && renderX>=interior.left && renderX<=interior.right ? mountainInteriorCeiling(interior,renderX) : 0;
    const outdoorSurface=game.surface?.[Math.floor(renderX)] ?? (chapter?.outdoors ? chapter.mountain===undefined ? SURFACE_Y : tunnelSurface : undefined);
    // Portals restart local map coordinates, so offset the entry depth by story progress.
    const surface=game.goldshaft?.surface ?? outdoorSurface ?? (chapter ? game.spawn.y+11+chapterIndex(storyIndex)*1.65 : game.cave.height-2);
    const depth=(surface-renderY)*(interior ? mountainInteriorShade(interior,renderX) : 1);
    // Ease into torchlight in the keep. A deep-cave beam hides the windup
    // of the King's mace and the wizard's next casting position.
    const torchlight=game.surface ? T.MathUtils.smoothstep(
      Math.min(renderX-keep.left,keep.right-renderX,keep.top+worldDepth-renderY),0,7) : 0;
    const mineFight=game.goldshaft && (entrance || game.activeBoss || game.bossEnding);
    const lampDepth=mineFight || game.activeBoss?.centipede || game.bossEnding?.boss.centipede ?
      6 : T.MathUtils.lerp(depth,Math.min(depth,12),torchlight);
    const viewY=camera.position.y-CAMERA_LIFT;
    mineArt.update(game,camera.position.x,viewY,halfWidth,halfHeight,time,alpha);
    drawMarket(game,camera,screenWidth,screenHeight);
    drawWorldAction();
    const exploring=!!(game.expedition || game.goldshaft);
    if(exploring){
      // Keep attack tells and remote mechanism reveals readable.
      const revealing=reveal.current || entrance || game.activeBoss || game.bossEnding || game.rewardReveal ||
        game.machinery.busy || game.expedition?.city.busy || game.expedition?.abyss.busy || game.expedition?.tomb.busy;
      const target=revealing ? 0 : T.MathUtils.smoothstep(depth,5,70)*(1-torchlight);
      shadowMix ??= target;
      shadowMix+=(target-shadowMix)*(1-Math.exp(-dt*7));
      if(Math.abs(target-shadowMix)<.001)shadowMix=target;
      headlamp.field.begin(game.cave,camera.position.x,viewY,halfWidth,halfHeight);
      if(shadowMix>0){
        headlamp.field.molten(game.cave);
        for(const group of [game.oil.tiles,game.oil.slicks])for(const oil of group.values()){
          if(oil.age && Math.abs(oil.x-camera.position.x)<halfWidth+4 && Math.abs(oil.y-viewY)<halfHeight+4)
            headlamp.field.fire(oil.x,oil.y+.4,oil.age>0 ? 3.4 : 1.4);
        }
        if(game.expedition){
          headlamp.field.cool(60,40,6);
          headlamp.field.fire(79.5,game.expedition.city.float.y,6);
          headlamp.field.cool(86,33,5);
        }
        if(game.goldshaft){
          if(game.goldshaft.loadout.artifact==='prism')headlamp.field.cool(renderX,renderY+.5,8);
          const eye=game.goldshaft.corruption.awake;
          const echoes=game.goldshaft.echoes;
          if(echoes.shell)headlamp.field.cool(echoes.shell.x,echoes.shell.y,echoes.lit?4:1.6);
          if(echoes.strike && echoes.gape)headlamp.field.fire(echoes.strike.root.x,echoes.strike.root.y-.6,3.8);
          if(echoes.sleeper && echoes.gaze)headlamp.field.cool(echoes.sleeper.x,echoes.sleeper.y,4.4);
          for(const note of echoes.notes){
            if(echoes.song>=note.delay && game.goldshaft.ore[Math.floor(note.x)+Math.floor(note.y)*game.cave.width])
              headlamp.field.cool(note.x,note.y,1.8);
          }
          if(eye)headlamp.field.cool(eye.x,eye.y,2+eye.tier*.6);
          for(const m of game.monsters){
            if(!m.hearts || Math.abs(m.x-camera.position.x)>halfWidth+3 || Math.abs(m.y-viewY)>halfHeight+3)continue;
            if(m.kind==='rimebell')headlamp.field.cool(m.x,m.y+.56,1.9+.7*m.bellPulse);
            if(m.kind==='cinderRay')headlamp.field.fire(m.x,m.y+.35,2.4);
          }
          for(const g of game.goldshaft.growths){
            const i=Math.floor(g.x)+g.y*game.cave.width;
            if(game.cave.solid[i-game.cave.width] && !game.cave.solid[i])
              headlamp.field.cool(g.x,g.y+g.size*.65,2.1+g.size);
          }
          for(const b of game.goldshaft.branches)if(b.kind==='acid'){
            for(let u=7;u<b.width-6;u+=4){
              const x=b.x(u);
              if(game.cave.swamp[x+b.floor*game.cave.width]>.2)headlamp.field.cool(x+.5,b.floor+.5,4);
            }
          }
        }
        if(game.goldshaft)for(const b of game.goldshaft.bags){
          const y=game.goldshaft.surface-b.depth;
          if(Math.abs(b.x-camera.position.x)<halfWidth+3 && Math.abs(y-viewY)<halfHeight+3)
            headlamp.field.fire(b.x,y+.45,2.4);
        }
        if(game.goldshaft)for(const t of game.goldshaft.trophies){
          headlamp.field.fire(t.x,t.y+1,t.gold?5:3);
          headlamp.field.fire(t.flagX,t.y+1.6,3);
        }
        if(game.expedition)scenery.lights(headlamp.field);
      }
      if(game.expedition)for(const fire of camps){
        if(Math.abs(fire.x-camera.position.x)<halfWidth+7 && Math.abs(fire.y-viewY)<halfHeight+7)
          headlamp.field.fire(fire.x,fire.y+.6);
      }
    }
    if(game.powder){
      for(const b of game.blasts)headlamp.field.fire(b.x,b.y,1+3*b.radius*(1-b.age/.35));
      for(const c of game.powder.charges.values())if(c.fuse)headlamp.field.fire(c.x,c.y,3);
      for(const cloud of game.powder.gas.pockets){
        if(!cloud.cells.size || Math.abs(cloud.x-p.x)>28 || Math.abs(cloud.y-p.y)>18)continue;
        if(cloud.fuse)headlamp.field.fire(cloud.x,cloud.y,6);
        else headlamp.field.cool(cloud.x,cloud.y,4);
      }
    }
    wallLights.update(game,headlamp.field,camera.position.x,viewY,halfWidth,halfHeight,time);
    scenery.update(time,camera.position.x,viewY,halfWidth,halfHeight,game.cave.cooled>0,storyVisuals.portal.visible,
      game.hasKey || game.keyHidden,game.litSignals,game.simulationTime,game.weather,game.wheelsLit,game.bridgeAngle,graphics.density,game.expedition?.city.drop,
      secretGate ? Math.sin(departure*Math.PI) : 0);
    worn=armourFor(game,worn);
    pixelHero.wear(worn);
    pixelHero.update(time,dt,strideSpeed,game.grounded ? 0 : v.y,game.inWater,
      lamp.visible && (!chapter?.outdoors || chapter.mountain!==undefined ||
        !!chapter.forest && renderY<chapter.forest.surface[Math.floor(renderX)]),spinTuck,
      climbing && armsFree,jetpack.pack.visible,pixelIdle,limbs,posePitch,!!originalIdle,!!legPose);
    if(dead) playerDeath.update(T.MathUtils.smoothstep(death,.09,.43),
      T.MathUtils.smoothstep(death,1-DEATH_FADE_TICKS/DEATH_TICKS,1));
    if(standalone || chapter?.environment) headlamp.mesh.visible=false;
    else {
      // Illuminate the mechanism in frame while the miner is off screen.
      const lightX=T.MathUtils.lerp(renderX,focus,lanternPan);
      const lightY=T.MathUtils.lerp(renderY+(game.rolling ? .2 : .58),focusY,lanternPan);
      // Follow the reveal with the light, including the cut on reduced motion.
      const lightWeight=game.expedition?.city.busy ? 1 : entrance ? graphics.settings.pans ? entrance.framing : 1 : 0;
      headlamp.update(camera,T.MathUtils.lerp(lightX,camera.position.x,lightWeight),
        T.MathUtils.lerp(lightY,camera.position.y-CAMERA_LIFT,lightWeight),1,game.expedition?.city.busy ? 6 : lampDepth,game.goldshaft?.surface ?? outdoorSurface,exploring ? shadowMix : 0);
    }
    if(dt || changed) decorations.animate(time,camera.position.x,halfWidth,viewY,halfHeight,game.cave,graphics.density);
    weather.update(time,dt,game.wind,camera,viewY,snowfallChange,graphics.density);
    ripples.update(time);
    moltenSurface.update(time);
    lavaInView=false;
    const reward=game.expedition?.newReward;
    if(game.expedition)game.expedition.newReward=undefined;
    const prize=acquired?.at(-1);
    const showPickup=!dead && respawns===game.respawns && !portalTravel;
    if(showPickup && (prize || reward || gearFind || smallFind))audio.pickup(!!(prize || reward || gearFind));
    else if(showPickup && goldCollected)audio.mineral(false,game.inWater);
    if((prize || reward || gearFind) && showPickup){
      const art=gearFind ? findPixels(gearFind) : prize ? (isEquipment(prize) && !usesAmmo(prize) ? prize : pickupPixels[prize]) : treasurePixels(reward!);
      const heart=reward?.id.startsWith('heart');
      const color=prize ? upgrades[prize].color : reward && 'rows' in reward ? reward.color : heart ? '#ff4954' : '#ffd85a';
      const pose=showcase.show(dialogue.character,art,color,renderX,baseY,worn,chestScene?.claim);
      pose(0);
      avatar.group.visible=rollBall.visible=reticle.visible=tileGizmos.visible=false;
      status.style.visibility=speechBubble.style.visibility='hidden';
      const crown=reward?.id==='crown';
      if(crown){
        stage.setAttribute('data-intro','');
        crownTitle.hidden=false;
        crownTitle.style.opacity='0';
        storySpeech.textContent='Expedition complete. The Forgotten Kingdom.';
      }
      lift={age:0,crown,pose,finish(){
        if(crown)expeditionVoice.say('crown');
        const origin=showcase.light.getWorldPosition(new T.Vector3()).project(camera);
        const x=(origin.x+1)*screenWidth/2,y=(1-origin.y)*screenHeight/2;
        const flightMs=chestScene?.itemFlightMs;
        if(gearFind)pickupEffects.flyToSlot('relic',loadout.button,x,y,{sprite:findIcon(gearFind),flightMs});
        if(acquired)for(const kind of acquired){
          if(game.goldshaft && kind==='spin')pickupEffects.flyToSlot(kind,loadout.button,x,y,{sprite:pixels(pickupPixels.spin)});
          else pickupEffects.flyToSlot(kind,pickupSlots[kind],x,y,{flightMs});
        }
        if(reward){
          const slot=heart ? heartSlot(game.maxHearts-1,game.maxHearts) : reward.id==='bearskin' ? armour : shop.rewardSlot(reward.id);
          if(slot)pickupEffects.flyToSlot('relic',slot,x,y,{flightMs});
        }
      }};
    }
    // Temporarily fade only this pose, after the sprite and equipment
    // have been selected. Restore materials before the next pose or warp.
    const blink=game.combatGrace && !portalTravel && !lift ? (game.rolling ? ballFade : playerDeath) : null;
    blink?.update(0,1-recoveryOpacity(game.combatGrace));
    renderer.render(scene,camera);
    stridePreview?.showFrame(canvas,camera,avatar.group.position,freeStride,idle,action,posePitch);
    blink?.reset();
    if(!loading.hidden) {
      finishLoading();
      if(!debug && !standalone && !rehearsal && !storySave && !connected.started && !mineStarted && selectedMode==='story'){
        firstPlay.hidden=false;
        stage.toggleAttribute('data-first-play',true);
      }else openMenu();
      if(stridePreview && picker) {
        stridePreview.mount(stage,dialogue.character,equipHero,()=>controlsLocked() || atlas.open);
        picker.restart(6); // The Long Seam starts on a flat ledge with both digging tools.
      } else if(debug && previewParams.has('atlas')) showAtlas(FROSTFANG_CHAPTER);
    }
    requestAnimationFrame(frame);
  }
  if(standalone) reset();
  else showStartScene();
  requestAnimationFrame(frame);
}
start().catch(err=>{
  console.error(err);
  finishLoading();
  status.textContent='The cave could not start. Enable WebGL 2 or hardware acceleration, then reload.';
});
