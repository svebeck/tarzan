import { SHELF, WIDTH, HEIGHT, type Cave } from './cave.ts';

export const upgrades = {
  bow: { name:'Bow', color:'#ffce71', hint:'E Shoot an arrow' },
  bombs: { name:'Bomb bag', color:'#ff8956', hint:'E Throw · Blasts rock' },
  roll: { name: 'Ball roll', color: '#f5bc63', hint: 'Double-tap Down to roll, even in the air. Press Up to stand.' },
  ballBoost: { name: 'Ball boost', color: '#67faff', hint: 'Roll fast and press Jump.' },
  spin: { name: 'Spin jump', color: '#a8df89', hint: 'Move as you jump to spin and stay airborne longer.' },
  jet: { name: 'Jet pack', color: '#68dbef', hint: 'Hold F or Fly to fly above water. Land and release to refuel.' },
  pickaxe: { name: 'Pickaxe', color: '#ccd7d2', hint: 'E Dig' },
  shovel: { name: 'Shovel', color: '#f0d19d', hint: 'E Dig soft ground' },
  drill: { name: 'Drill', color: '#d8a1f2', hint: 'Hold E to bore' },
  grapple: { name: 'Grappling hook', color: '#ffe2a8', hint: 'E Fire / release' },
  gravityBoots: { name: 'Gravity Boots', color: '#90b4ff', hint: 'Run and jump underwater with your normal controls.' },
} as const;

export type Upgrade = keyof typeof upgrades;
export const isUpgrade=(id:string):id is Upgrade=>Object.hasOwn(upgrades,id);
export const ammoTypes=['bow','bombs'] as const;
export type AmmoType=typeof ammoTypes[number];
export type Ammo=Record<AmmoType,number>;
export const capacity:Ammo={bow:30,bombs:10};
export const starterAmmo:Ammo={bow:10,bombs:3};
export const ammoBundle:Ammo={bow:4,bombs:2};
export function usesAmmo(kind:unknown):kind is AmmoType {return kind==='bow' || kind==='bombs';}
export function readAmmo(gear:readonly Upgrade[],saved?:Partial<Ammo>,limits=capacity):Ammo{
  const result={bow:0,bombs:0};
  for(const kind of ammoTypes)if(gear.includes(kind)){
    const count=saved?.[kind];
    result[kind]=typeof count==='number' && Number.isInteger(count) ? Math.min(limits[kind],Math.max(0,count)) : starterAmmo[kind];
  }
  return result;
}
export type Equipment = AmmoType | 'pickaxe' | 'shovel' | 'drill' | 'grapple';
export type Tool = 'hands' | Equipment;
export function adjacentTools(belt:readonly Tool[],current:Tool){
  if(belt.length<2)return;
  const i=Math.max(0,belt.indexOf(current));
  return {previous:belt[(i+belt.length-1)%belt.length],next:belt[(i+1)%belt.length]};
}
export function isEquipment(kind:unknown):kind is Equipment {
  return usesAmmo(kind) || kind==='pickaxe' || kind==='shovel' || kind==='drill' || kind==='grapple';
}
export type Pickup = { kind: Upgrade; x: number; y: number };
export type AbilityInput = {
  facing?:number; roll?:boolean; jet?:boolean; drill?:boolean; swim?:boolean; stroke?:boolean; vertical?:number;
  drillAim?:{x:number;y:number}; drillRetarget?:boolean; grappleReel?:number;
  swing?:{tool:'shovel'|'pickaxe';x:number;contactTick:number;blocked:boolean};
};
export const FUEL_SECONDS = 3;

export function placePickups(cave: Cave): Pickup[] {
  const pickups: Pickup[] = [
    { kind: 'roll', x: 34.5, y: SHELF+3.85 },
    { kind: 'spin', x: 30.5, y: SHELF+.95 },
    { kind: 'pickaxe', x: 33.5, y: SHELF+2.85 },
  ];
  // The starting ledge is authored. Farther east, find standing room in each
  // generated layout. A dry ledge in the starting chamber is always available.
  for (const [kind, targetX] of [['jet', 42], ['drill', 53], ['grapple', 47], ['gravityBoots', 21], ['shovel', 37]] as const) {
    let best: Pickup | undefined;
    let bestDistance = Infinity;
    for (let y=2; y<HEIGHT-2; y++) for (let x=2; x<WIDTH-2; x++) {
      const i=x+y*WIDTH;
      if (!cave.solid[i-WIDTH] || cave.solid[i] || cave.solid[i+WIDTH] ||
          cave.water[i] || cave.lava[i] || cave.lava[i-WIDTH]) continue;
      const px=x+.5, py=y+.85;
      const distance=(px-targetX)**2 + (py-SHELF-3)**2;
      if (distance>=bestDistance || pickups.some(p=>Math.hypot(p.x-px,p.y-py)<4)) continue;
      best={kind,x:px,y:py};
      bestDistance=distance;
    }
    if (!best) throw new Error('Missing dry pickup ledge');
    pickups.push(best);
  }
  return pickups;
}
