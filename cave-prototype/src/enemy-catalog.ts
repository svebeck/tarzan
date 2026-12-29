import type { Pickup } from './upgrades.ts';

export type WorldBoss=keyof typeof bosses;
export type PatrolArea={
  x:number;y:number;left:number;right:number;
  eliteId?:string;
  haunted?:boolean;
  guardian?:import('./seal-guardian.ts').Guardian|'bellwing'|'locksmith';
  wanderer?:boolean;
  arenaSide?:number;
  warden?:'knocker'|'hart'|'wyrm'|'spore'|'bell'|'beetle'|'toad'|'moth'|'elder';
  icy?:boolean;caveTroll?:boolean;icicle?:boolean;infernal?:boolean;burrows?:boolean;
  carriedPickup?:Pickup;
  bowGun?:boolean;mortar?:boolean;
  boss?:WorldBoss;king?:boolean;echoKing?:boolean;blackKnight?:boolean;sentry?:'lance'|'bellHammer';demon?:boolean;summon?:boolean;
  shockBounds?:{left:number;right:number};
  // Optional encounter boundaries, in world coordinates.
  attackFromX?:number;vulnerableFromX?:number;
};

export const PATROL_SPIDER_SCALE=.50;
export const SPIDER_BITE_WINDUP=.24;
export const SPIDER_BITE_DURATION=.57;
export const TROLL_BASH_WINDUP=.50;
export const TROLL_BASH_DURATION=1.22;
export const CAVE_TROLL_SCALE=.73;
export const SPIDER_BOSS_SCALE=1.40;
export const SPIDER_PIVOT=.87;
export const BOSS_WEB_WINDUP=.48;
export const BOSS_WEB_DURATION=1.65;
export const overhead={
  move:'overhead',hearts:3,speed:1.72,height:1.46,contact:.68,trigger:2.35,reach:1.94,attackHeight:1.46,
  windup:.66,duration:1.68,halfWidth:.48,halfHeight:.8,strikeY:.82,centerY:.81,travel:.78,drive:.22
} as const;
export const stab={
  ...overhead,move:'stab',reach:2.24,attackHeight:1.22,windup:.42,duration:1.23,travel:1.03,drive:.16
} as const;
const monsters={
  bear:{hearts:3,speed:1.15,height:1.05,contact:.84,trigger:4.7,reach:1.45,attackHeight:1.05,
    windup:.72,duration:2.1,halfWidth:1,halfHeight:.77,strikeY:.8,centerY:.8},
  ram:{hearts:2,speed:1.45,height:1.04,contact:.76,trigger:7.8,reach:1.18,attackHeight:1.04,
    windup:.86,duration:2.55,halfWidth:.89,halfHeight:.68,strikeY:.72,centerY:.68},
  gnome:{hearts:1,speed:0,height:1.55,contact:0,trigger:7,reach:0,attackHeight:0,
    windup:1.5,duration:3.3,halfWidth:.42,halfHeight:.63,strikeY:.87,centerY:.87},
  yeti:{hearts:6,speed:0,height:4,contact:0,trigger:13,reach:3.25,attackHeight:5.25,
    windup:.85,duration:2.5,halfWidth:1.55,halfHeight:2.15,strikeY:2.18,centerY:2.2},
  swordsman:{hearts:2,speed:1.55,height:1.53,contact:.66,trigger:2.1,reach:1.75,attackHeight:1.29,
    windup:.41,duration:1.25,halfWidth:.47,halfHeight:.81,strikeY:.82,centerY:.82},
  knight:{hearts:4,speed:1.28,height:1.92,contact:.78,trigger:2.68,reach:2.32,attackHeight:1.72,
    windup:.66,duration:1.74,halfWidth:.58,halfHeight:.98,strikeY:1,centerY:1},
  axeman:{hearts:3,speed:1.05,height:1.58,contact:.7,trigger:2.32,reach:1.98,attackHeight:1.58,
    windup:.74,duration:1.86,halfWidth:.51,halfHeight:.83,strikeY:.83,centerY:.83},
  archer:{hearts:2,speed:0,height:1.5,contact:.64,trigger:7.6,reach:0,attackHeight:0,
    windup:.81,duration:2.28,halfWidth:.46,halfHeight:.81,strikeY:.82,centerY:.82},
  vampire:{hearts:2,speed:1.65,height:1.55,contact:.67,trigger:2.58,reach:1.36,attackHeight:1.39,
    windup:.56,duration:1.74,halfWidth:.5,halfHeight:.83,strikeY:.83,centerY:.83},
  scorpion:{hearts:2,speed:2.08,height:.95,contact:.78,trigger:2.38,reach:1.88,attackHeight:1.12,
    windup:.51,duration:1.62,halfWidth:.88,halfHeight:.53,strikeY:.51,centerY:.45},
  cactus:{hearts:2,speed:0,height:1.39,contact:.7,trigger:1.8,reach:1.68,attackHeight:1.14,
    windup:.46,duration:1.45,halfWidth:.52,halfHeight:.72,strikeY:.72,centerY:.72},
  mummy:{hearts:2,speed:1.15,height:1.56,contact:.65,trigger:2.18,reach:1.4,attackHeight:1.28,
    windup:.64,duration:1.65,halfWidth:.46,halfHeight:.84,strikeY:.85,centerY:.85},
  maggot:{hearts:1,speed:1.55,height:.56,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.52,halfHeight:.28,strikeY:.28,centerY:.28},
  lavaFly:{hearts:1,speed:0,height:.58,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.4,halfHeight:.27,strikeY:.29,centerY:.29},
  rimebell:{hearts:1,speed:1.15,height:.92,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.42,halfHeight:.4,strikeY:.5,centerY:.5},
  capling:{hearts:1,speed:3.6,height:.86,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.41,halfHeight:.38,strikeY:.43,centerY:.43},
  jay:{hearts:1,speed:0,height:.76,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.49,halfHeight:.32,strikeY:.38,centerY:.38},
  cinderRay:{hearts:2,speed:0,height:.76,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.51,halfHeight:.27,strikeY:.35,centerY:.35},
  eel:{hearts:2,speed:1.75,height:.5,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.76,halfHeight:.21,strikeY:.25,centerY:.25},
  thornBeetle:{hearts:1,speed:1.32,height:.82,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.48,halfHeight:.36,strikeY:.4,centerY:.4},
  eyeSpawn:{hearts:1,speed:1.68,height:.86,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.45,halfHeight:.39,strikeY:.44,centerY:.44},
  graveSnail:{hearts:2,speed:.66,height:.94,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.56,halfHeight:.41,strikeY:.46,centerY:.46},
  wispToad:{hearts:1,speed:2.75,height:.82,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.45,halfHeight:.36,strikeY:.4,centerY:.4},
  puffer:{hearts:1,speed:1.12,height:.91,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.44,halfHeight:.42,strikeY:.46,centerY:.46},
  sunfin:{hearts:1,speed:1.4,height:.78,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.41,halfHeight:.35,strikeY:.39,centerY:.39},
  crystalSlime:{hearts:1,speed:3.1,height:.82,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.42,halfHeight:.36,strikeY:.4,centerY:.4},
  dartFrog:{hearts:1,speed:3.55,height:.68,contact:0,trigger:0,reach:0,attackHeight:0,
    windup:0,duration:0,halfWidth:.45,halfHeight:.29,strikeY:.34,centerY:.34},
  cinderMaw:{hearts:2,speed:0,height:1.27,contact:0,trigger:13,reach:0,attackHeight:0,
    windup:.8,duration:3.35,halfWidth:.64,halfHeight:.59,strikeY:.6,centerY:.62},
  bat:{hearts:1,speed:0,height:.64,contact:0,trigger:6,reach:.64,attackHeight:.62,
    windup:.34,duration:1,halfWidth:.52,halfHeight:.36,strikeY:.33,centerY:.33},
  crab:{hearts:2,speed:1.04,height:1,contact:.94,trigger:2.08,reach:1.86,attackHeight:1.02,
    windup:.5,duration:1.57,halfWidth:.89,halfHeight:.53,strikeY:.55,centerY:.55},
  pirate:overhead,
  gunner:{hearts:2,speed:0,height:1.45,contact:.84,trigger:10,reach:0,attackHeight:0,
    windup:.88,duration:2.94,halfWidth:.72,halfHeight:.8,strikeY:.8,centerY:.81},
  monkey:{hearts:2,speed:1.12,height:1.08,contact:.58,trigger:10,reach:0,attackHeight:0,
    windup:.85,duration:2.55,halfWidth:.51,halfHeight:.58,strikeY:.57,centerY:.57},
  snake:{hearts:2,speed:1.24,height:.76,contact:.57,trigger:1.72,reach:1.45,attackHeight:.85,
    windup:.38,duration:1.36,halfWidth:.58,halfHeight:.42,strikeY:.43,centerY:.43},
  shark:{hearts:2,speed:1.8,height:.88,contact:0,trigger:2.85,reach:1.51,attackHeight:.85,
    windup:.54,duration:1.72,halfWidth:1.04,halfHeight:.45,strikeY:.45,centerY:.45},
  piranha:{hearts:1,speed:2.18,height:.54,contact:0,trigger:1.35,reach:.87,attackHeight:.54,
    windup:.23,duration:1.03,halfWidth:.45,halfHeight:.28,strikeY:.27,centerY:.27},
  crocodile:{hearts:3,speed:1.24,height:1.18,contact:0,trigger:2.44,reach:2.03,attackHeight:1.08,
    windup:.44,duration:1.68,halfWidth:1.44,halfHeight:.39,strikeY:.42,centerY:.42},
  caveHopper:{hearts:1,speed:1.05,height:.72,contact:0,trigger:3.5,reach:.68,attackHeight:.72,
    windup:.42,duration:1.56,halfWidth:.42,halfHeight:.34,strikeY:.38,centerY:.38},
  vaultFiend:{hearts:3,speed:1.24,height:1.34,contact:0,trigger:3.6,reach:1.48,attackHeight:.55,
    windup:.78,duration:2.55,halfWidth:.56,halfHeight:.63,strikeY:.67,centerY:.67},
  gargoyle:{hearts:3,speed:9,height:1.55,contact:0,trigger:6.5,reach:0,attackHeight:0,
    windup:.6,duration:2.4,halfWidth:.52,halfHeight:.62,strikeY:.72,centerY:.72},
  imp:{hearts:2,speed:2.15,height:1.04,contact:.54,trigger:2.1,reach:1.29,attackHeight:.99,
    windup:.51,duration:1.47,halfWidth:.42,halfHeight:.52,strikeY:.53,centerY:.53},
  wolf:{hearts:2,speed:2.55,height:.82,contact:.83,trigger:2.45,reach:1.04,attackHeight:.78,
    windup:.33,duration:1.14,halfWidth:.82,halfHeight:.47,strikeY:.52,centerY:.49},
  bandit:{hearts:3,speed:1.55,height:1.34,contact:.68,trigger:2.20,reach:1.92,attackHeight:1.22,
    windup:.56,duration:1.52,halfWidth:.44,halfHeight:.76,strikeY:.82,centerY:.81},
  wizard:{hearts:6,speed:0,height:2.18,contact:.8,trigger:10,reach:0,attackHeight:0,
    windup:.72,duration:1.88,halfWidth:.64,halfHeight:1.18,strikeY:1.18,centerY:1.18},
  spider:{hearts:2,speed:1.6,height:.61,contact:.70,trigger:.70,reach:.77,attackHeight:.61,
    windup:SPIDER_BITE_WINDUP,duration:SPIDER_BITE_DURATION,halfWidth:.70,halfHeight:.35,strikeY:.43,centerY:.32},
  troll:{hearts:3,speed:1.15,height:1.22,contact:.79,trigger:2.05,reach:1.85,attackHeight:1.13,
    windup:TROLL_BASH_WINDUP,duration:TROLL_BASH_DURATION,halfWidth:.55,halfHeight:.78,strikeY:.83,centerY:.83},
  // The hook can hit the near edge of her body from 15 tiles away.
  centipede:{hearts:36,speed:7,height:1.48,contact:1,trigger:22,reach:0,attackHeight:0,
    windup:1.15,duration:2.45,halfWidth:.54,halfHeight:.51,strikeY:.74,centerY:.74},
  webSpider:{hearts:6,speed:1.4,height:1.16,contact:1.02,trigger:17,reach:0,attackHeight:0,
    windup:BOSS_WEB_WINDUP,duration:BOSS_WEB_DURATION,halfWidth:1.28,halfHeight:1.03,strikeY:1.17,centerY:1.15},
};
const caveTrollRules={...monsters.troll,hearts:2,speed:1.28,height:.89,contact:.58,trigger:1.50,reach:1.35,
  attackHeight:.83,halfWidth:.40,halfHeight:.57,strikeY:.61,centerY:.61};

const bosses={
  bear:{...monsters.wolf,hearts:10,speed:2.1,height:1.75,contact:1.12,trigger:12,reach:1.72,attackHeight:1.42,
    windup:1.15,duration:3.95,halfWidth:1.25,halfHeight:.88,strikeY:.93,centerY:.95},
  serpent:{...monsters.snake,hearts:9,speed:3.3,height:1.75,contact:.84,trigger:7,reach:1.54,attackHeight:1.38,
    windup:.53,duration:2.85,halfWidth:.85,halfHeight:.9,strikeY:.92,centerY:.95},
  pharaoh:{...monsters.mummy,hearts:10,speed:1.45,height:2.6,contact:.85,trigger:2.6,reach:2.1,attackHeight:2,
    halfWidth:.72,halfHeight:1.34,strikeY:1.32,centerY:1.34},
  captain:{...overhead,hearts:11,speed:2.3,height:3.35,contact:1.05,trigger:3.2,reach:3.15,attackHeight:2.45,
    halfWidth:.88,halfHeight:1.64,strikeY:1.42,centerY:1.66}
};
const kingRules={...monsters.knight,hearts:14,speed:1.55,height:2.55,halfWidth:1,halfHeight:1.18,
  centerY:1.26,strikeY:1.24,trigger:3.3,reach:2.95,attackHeight:2.25,windup:.64};
const captainStab={...bosses.captain,windup:stab.windup,duration:stab.duration,reach:3.85,attackHeight:1.85};

export type MonsterRules=(typeof monsters)[keyof typeof monsters];

export type EnemyKind=keyof typeof monsters;
export type ArenaBoss='webSpider'|'wizard'|'yeti'|'centipede';
export type BossId=WorldBoss|ArenaBoss|'king'|'demon';
export type PatrolKind=Exclude<EnemyKind,ArenaBoss>;
export type Patrol=PatrolArea & {kind:PatrolKind};

// Level authors specify coordinates in world units. A radius of zero
// keeps the enemy on its mark. Use patrolBetween for ledge endpoints.
export function patrol(kind:PatrolKind,x:number,y:number,radius=0):Patrol{
  return {kind,x,y,left:x-radius,right:x+radius};
}

export function patrolBetween(kind:PatrolKind,left:number,right:number,y:number):Patrol{
  return {kind,x:(left+right)/2,left,right,y};
}

const bossKinds={bear:'wolf',serpent:'snake',captain:'pirate',pharaoh:'mummy'} as const satisfies Record<WorldBoss,PatrolKind>;
export function bossPatrol(boss:WorldBoss,area:Omit<PatrolArea,'boss'|'king'>):Patrol{
  return {...area,kind:bossKinds[boss],boss};
}

export function enemyRules(kind:EnemyKind,area:PatrolArea){
  const standard=area.warden==='beetle' ? {...bosses.bear,halfWidth:1.75,halfHeight:1.32,centerY:1.35,height:2.7,trigger:20,reach:2.25,windup:1.32} :
    area.warden==='elder' ? {...bosses.pharaoh,halfWidth:1.12,halfHeight:2.22,centerY:2.24,height:4.5,windup:1.24} :
    area.warden==='toad' ? {...bosses.pharaoh,halfWidth:1.65,halfHeight:1.36,centerY:1.4,height:2.8,windup:1.05} :
    area.warden==='moth' ? {...bosses.pharaoh,halfWidth:.96,halfHeight:1.95,centerY:2,height:4,windup:1.3} :
    area.demon ? {...kingRules,halfWidth:1.65,halfHeight:2.36,strikeY:2.42,centerY:2.42,height:4.85} :
    area.blackKnight ? {...monsters.knight,speed:2.65,windup:area.sentry==='bellHammer'?1.18:area.sentry?.94:.64,duration:1.92} :
    area.echoKing ? {...kingRules,height:3.85,halfHeight:1.88,centerY:1.92,strikeY:1.92} :
    area.king ? kingRules : area.boss ? bosses[area.boss] :
    // The bats guard the air over lava. Let the player fight on the banks.
    area.infernal && kind==='bat' ? {...monsters.bat,trigger:3.25} :
    kind==='troll' && area.caveTroll ? caveTrollRules : monsters[kind];
  const thrust=kind==='pirate' ? area.boss==='captain' ? captainStab : stab : undefined;
  return {standard,thrust};
}

export function bossId(kind:EnemyKind,area:PatrolArea):BossId|undefined{
  if(area.demon)return 'demon';
  if(area.king)return 'king';
  if(area.boss)return area.boss;
  if(kind==='webSpider' || kind==='wizard' || kind==='yeti' || kind==='centipede')return kind;
}

export const bossNames:Record<BossId,string>={
  centipede:'Iron Centipede',
  bear:'Old Bristleback',serpent:'The River Coil',captain:'Captain Black Gale',pharaoh:'The Sun King',
  webSpider:'Giant Spider',yeti:'Yeti',wizard:'Wizard',king:'The Usurper King',demon:'Vharos, the Hollow Hunger'
};

// Fixed by the encounter and spawn, never by what the player has found.
// The deeper galleries share enemies with the surface and get hardier variants.
const guardianHealth:Record<BossId,number>={
  centipede:36,
  webSpider:42,bear:44,captain:48,pharaoh:54,serpent:64,yeti:80,wizard:96,king:120,demon:174
};
export function expeditionHealth(m:{kind:EnemyKind;bossId?:BossId;infernal?:boolean;icy:boolean;caveTroll:boolean;summoned:boolean},heightAboveDeepCaves:number):number{
  if(m.bossId)return guardianHealth[m.bossId];
  const deep=heightAboveDeepCaves<0;
  switch(m.kind){
    case 'spider':
      if(deep)return 5;
      if(m.icy)return 6;
      return heightAboveDeepCaves<30 ? 3 : 2;
    case 'caveHopper':return deep ? 4 : 2;
    case 'vaultFiend':return 9;
    case 'imp':return 6;
    case 'gargoyle':return deep ? 8 : 5;
    case 'bat':return m.infernal ? 5 : m.icy || deep ? 3 : 2;
    case 'maggot':return m.infernal ? 4 : deep ? 2 : 1;
    case 'jay':case 'capling':case 'rimebell':case 'lavaFly':return deep ? 2 : 1;
    case 'cinderRay':return deep ? 4 : 2;
    case 'eyeSpawn':case 'graveSnail':case 'wispToad':
    case 'thornBeetle':case 'sunfin':case 'puffer':case 'crystalSlime':case 'dartFrog':return deep ? 3 : 2;
    case 'cinderMaw':return deep ? 6 : 4;
    case 'piranha':return deep ? 2 : 1;
    case 'eel':return deep ? 4 : 2;
    case 'bear':return 8;
    case 'shark':return 5;
    case 'archer':return deep ? 7 : 5;
    case 'monkey':return 5;
    case 'gunner':return 4;
    case 'wolf':return m.infernal ? 9 : 3;
    case 'crab':return 3;
    case 'pirate':case 'scorpion':case 'cactus':return 4;
    case 'gnome':return 6;
    case 'bandit':case 'snake':return deep ? 8 : 4;
    case 'mummy':return m.summoned ? 2 : 6;
    case 'troll':return deep ? 9 : m.caveTroll ? 4 : 6;
    case 'ram':case 'crocodile':return 8;
    case 'swordsman':return deep ? 9 : 6;
    case 'axeman':return deep ? 12 : 9;
    case 'vampire':return 10;
    case 'knight':return deep ? 16 : 12;
    case 'webSpider':case 'wizard':case 'yeti':case 'centipede':return guardianHealth[m.kind];
  }
}
