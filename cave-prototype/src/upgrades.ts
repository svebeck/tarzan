import { SHELF, WIDTH, HEIGHT, type Cave } from './cave.ts';

export const upgrades = {
  roll: { name: 'Ball roll', color: '#f5bc63', hint: 'Double-tap Down to roll, even in the air. Press Up to stand. Carry speed over a crest to launch.' },
  spin: { name: 'Spin jump', color: '#a8df89', hint: 'Move as you jump to spin and stay airborne longer.' },
  jet: { name: 'Jet pack', color: '#68dbef', hint: 'Hold F to fly above water. Land and release F to refuel.' },
  pickaxe: { name: 'Pickaxe', color: '#ccd7d2', hint: 'Press Ctrl or E, or left-click to dig.' },
  shovel: { name: 'Shovel', color: '#f0d19d', hint: 'Dig soft ground with Ctrl, E, or left-click.' },
  drill: { name: 'Drill', color: '#d8a1f2', hint: 'Hold Ctrl, E, or the left mouse button to bore.' },
  grapple: { name: 'Grappling hook', color: '#ffe2a8', hint: 'Press Ctrl or E, or left-click to fire. Use Up and Down to adjust the rope, or press Space to jump off.' },
  gravityBoots: { name: 'Gravity Boots', color: '#90b4ff', hint: 'Run and jump underwater with your normal controls.' },
} as const;

export type Upgrade = keyof typeof upgrades;
export type Equipment = 'pickaxe' | 'shovel' | 'drill' | 'grapple';
export type Tool = 'hands' | Equipment;
export function isEquipment(kind:unknown):kind is Equipment {
  return kind==='pickaxe' || kind==='shovel' || kind==='drill' || kind==='grapple';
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
