import type { Scene, Texture } from 'three';
import {glow} from './art.ts';
import {alignActorSprites} from './pixel-sheet.ts';
import type { PatrolMonster } from './patrol-monster.ts';
import type { EnemyProjectiles } from './enemy-projectiles.ts';
import type { EnemyKind, WorldBoss } from './enemy-catalog.ts';
import { pixelRig, forestEnemy, forestJay } from './forest-enemies.ts';
import { patrolSpiderModel } from './spider-art.ts';
import { leaperModel } from './leaper-art.ts';
import { gargoyleModel } from './gargoyle-art.ts';
import { impModel } from './imp-art.ts';
import { batModel } from './bat-art.ts';
import { maggotModel } from './maggot-art.ts';
import {ironCentipedeModel} from './iron-centipede-art.ts';
import {sentryModel} from './vault-sentries-art.ts';
import {locksmithModel} from './locksmith-art.ts';
import {bellwingModel} from './bellwing-art.ts';
import {sealGuardianModel} from './seal-guardian-art.ts';
import {helmsmanModel} from './helmsman-art.ts';
import { lavaFlyModel } from './lava-fly-art.ts';
import {sunfinModel} from './sunfin-art.ts';
import { eelModel } from './eel-art.ts';
import {spinyWildlife} from './spiny-wildlife.ts';
import {mineWildlife} from './mine-wildlife.ts';
import {ecosystemModel} from './ecosystem-art.ts';
import {cinderMaw,hoppingWildlife} from './cinder-wildlife.ts';
import { iceGnome, snowRam } from './mountain-enemies.ts';
import {spellArt} from './guardian-spell-art.ts';
import {deepGuardian} from './deep-guardian-art.ts';
import { mineSpirit } from './mine-spirits.ts';
import {bristleback} from './bristleback-art.ts';
import { desertEnemy } from './desert-enemies.ts';
import { castleEnemy, arrowPixels } from './castle-enemies.ts';
import { trollModel } from './troll-art.ts';
import { jungleEnemy, nut } from './jungle-art.ts';
import { worldBossArt } from './world-boss-art.ts';
import { islandEnemy } from './island-enemies.ts';

type MonsterView=ReturnType<typeof patrolSpiderModel>;
type Skin=NonNullable<PatrolMonster['spawnPoint']['warden']>|Exclude<EnemyKind,'wizard'|'yeti'>|WorldBoss|'burrower'|'wildBear'|'iceBat'|'iceSpider'|'iceWebSpider'|'caveTroll'|'demonBat'|'demonWolf'|'lavaMaggot'|'helmsman'|'scarab'|'orchid'|'bellwing'|'locksmith'|'lance'|'bellHammer';

// The demon, king, wizard and Story yeti have their own scene controllers.
function skinFor(m:PatrolMonster):Skin|undefined{
  if(m.spawnPoint.sentry)return m.spawnPoint.sentry;
  if(m.guardian)return m.guardian.kind;
  if(m.ghost)return 'helmsman';
  if(m.demon || m.king || m.kind==='wizard' || m.kind==='yeti')return;
  if(m.spawnPoint.warden)return m.spawnPoint.warden;
  if(m.spawnPoint.burrows)return 'burrower';
  if(m.boss)return m.boss;
  if(m.kind==='bear')return 'wildBear';
  if(m.caveTroll)return 'caveTroll';
  if(m.infernal){
    if(m.kind==='bat')return 'demonBat';
    if(m.kind==='wolf')return 'demonWolf';
    if(m.kind==='maggot')return 'lavaMaggot';
  }
  if(m.icy){
    if(m.kind==='bat')return 'iceBat';
    if(m.kind==='spider')return 'iceSpider';
    if(m.kind==='webSpider')return 'iceWebSpider';
  }
  return m.kind;
}

export function enemyModel(skin:Skin):MonsterView{
  switch(skin){
    case 'centipede':return ironCentipedeModel();
    case 'lance':case 'bellHammer':return sentryModel(skin);
    case 'locksmith':return locksmithModel();
    case 'bellwing':return bellwingModel();
    case 'orchid':case 'scarab':return sealGuardianModel(skin);
    case 'helmsman':return helmsmanModel();
    case 'beetle':case 'toad':case 'moth':case 'elder':return deepGuardian(skin);
    case 'knocker':case 'bell':case 'spore':return mineSpirit(skin);
    case 'hart':return bristleback(true);
    case 'wyrm':case 'burrower':return worldBossArt('serpent',true);
    case 'wildBear':case 'bear':case 'serpent':case 'captain':case 'pharaoh':return worldBossArt(skin);
    case 'bat':case 'iceBat':return batModel(skin==='iceBat');
    case 'caveHopper':case 'vaultFiend':return leaperModel(skin);
    case 'imp':return impModel();
    case 'gargoyle':return gargoyleModel();
    case 'demonBat':return batModel(false,true);
    case 'demonWolf':return forestEnemy('wolf',true);
    case 'maggot':case 'lavaMaggot':return maggotModel(skin==='lavaMaggot');
    case 'lavaFly':return lavaFlyModel();
    case 'eel':return eelModel();
    case 'sunfin':return sunfinModel();
    case 'thornBeetle':case 'puffer':return spinyWildlife(skin);
    case 'eyeSpawn':case 'graveSnail':case 'wispToad':return mineWildlife(skin);
    case 'rimebell':case 'capling':case 'cinderRay':return ecosystemModel(skin);
    case 'crystalSlime':case 'dartFrog':return hoppingWildlife(skin);
    case 'cinderMaw':return cinderMaw();
    case 'gnome':return iceGnome();
    case 'ram':return snowRam();
    case 'jay':return forestJay();
    case 'bandit':case 'wolf':return forestEnemy(skin);
    case 'knight':case 'swordsman':case 'axeman':case 'archer':case 'vampire':return castleEnemy(skin);
    case 'cactus':case 'mummy':case 'scorpion':return desertEnemy(skin);
    case 'crab':case 'pirate':case 'gunner':return islandEnemy(skin);
    case 'snake':case 'monkey':case 'piranha':case 'shark':case 'crocodile':return jungleEnemy(skin);
    case 'troll':case 'caveTroll':return trollModel(skin==='caveTroll');
    case 'spider':case 'iceSpider':case 'webSpider':case 'iceWebSpider':
      return patrolSpiderModel(skin==='webSpider' || skin==='iceWebSpider',skin==='iceSpider' || skin==='iceWebSpider');
  }
}

export function enemyViews(scene:Scene){
  const pools=new Map<Skin,MonsterView[]>();
  const active:{monster:PatrolMonster;view:MonsterView}[]=[];
  let roster:readonly PatrolMonster[]|undefined;
  return {active,get roster(){return roster;},bind(monsters:readonly PatrolMonster[]){
    roster=monsters;
    for(const {view} of active)view.group.visible=false;
    active.length=0;
    const used=new Map<Skin,number>();
    for(const monster of monsters){
      const skin=skinFor(monster);
      if(!skin)continue;
      let pool=pools.get(skin);
      if(!pool)pools.set(skin,pool=[]);
      const index=used.get(skin) ?? 0;
      used.set(skin,index+1);
      if(!pool[index]){
        const actor=enemyModel(skin),style=monster.spawnPoint.warden;
        const view=style && style!=='spore' ? spellArt(style,actor) : actor;
        alignActorSprites(view.group);
        pool.push(view);
        scene.add(view.group);
      }
      active.push({monster,view:pool[index]});
    }
  }};
}

export function projectileArt(texture:Texture){
  const {group,piece}=pixelRig();
  const arrows:ReturnType<typeof piece>[]=[];
  const nuts:ReturnType<typeof piece>[]=[];
  const fire:ReturnType<typeof piece>[]=[];
  return {group,update(state:EnemyProjectiles){
    while(arrows.length<state.arrows.length) arrows.push(piece(arrowPixels,0,0,1.38,17,2));
    arrows.forEach((mesh,i)=>{
      const shot=state.arrows[i];
      mesh.visible=!!shot;
      if(!shot) return;
      mesh.scale.x=Math.sign(shot.vx);
      mesh.position.set(shot.x,shot.y,1.38);
    });
    while(nuts.length<state.coconuts.length) nuts.push(piece(nut,0,0,1.31,4,4));
    nuts.forEach((mesh,i)=>{
      const shot=state.coconuts[i];
      mesh.visible=!!shot;
      if(!shot) return;
      mesh.position.set(shot.x,shot.y,1.31);
      mesh.rotation.z=shot.age*10;
    });
    while(fire.length<state.flames.length){
      const ball=piece(['...rrr...','..rooor..','.royyyor.','royhwhyor','roywwwyor',
        'royhwhyor','.royyyor.','..rooor..','...rrr...'],0,0,1.34,4.5,4.5);
      // Keep the fire visible beyond the player's lamp, even in the deep caves.
      ball.material.transparent=true;
      ball.renderOrder=9;
      const halo=glow(texture,0xff550a,1.25,1.25,0,0,.01,.58);
      halo.renderOrder=10;
      ball.add(halo);
      fire.push(ball);
    }
    fire.forEach((mesh,i)=>{
      const shot=state.flames[i];
      mesh.visible=!!shot;
      if(!shot)return;
      mesh.position.set(shot.x,shot.y,1.34);
      mesh.material.color.setScalar(1.3+.32*Math.sin(shot.age*22));
    });
  }};
}

export function slamArt(){
  const {group}=pixelRig();
  const shock=[-1,1].map(side=>{
    const rig=pixelRig();
    rig.piece([
      '....................y.......',
      '.............o..............',
      '..................o..o......',
      '.................oy....r....',
      '...........y.....oyr........',
      '......o........royyr........',
      '..........rr..royhyo........',
      '...........oryoywhyo...o....',
      '....y....r..oyywwhyo..o.....',
      '........ro.roywwwwyo.oo.....',
      '....r....oryyhwwwwhoyr......',
      '.......rooyhwwwwwhyyyro.....',
      '...rroooyyhhwwwyyyyyorr.....',
      'ooyyyyyhywwwhhyyooorr.......',
      '....rrrrrooorr..............'
    ],0,0,0,18,14);
    rig.group.position.z=1.28;
    group.add(rig.group);
    return {side,mesh:rig.group};
  });
  return {group,update(king?:PatrolMonster){
    const slam=king?.slam;
    group.visible=!!king?.hearts && !!slam && slam.radius>=0;
    if(!group.visible || !slam)return;
    for(const {side,mesh} of shock){
      const {origin,radius}=slam,front=origin+side*radius;
      mesh.visible=radius>=0 && front>=slam.left && front<slam.right;
      if(mesh.visible){
        mesh.position.set(front,slam.floor+.04,1.28);
        mesh.scale.set(side*1.35,(slam.heavy?1.75:1.2)+.22*Math.sin(13*radius),1);
      }
    }
  }};
}
