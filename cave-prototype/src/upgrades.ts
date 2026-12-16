import { SHELF, WIDTH, HEIGHT, type Cave } from './cave.ts';

export const upgrades = {
  roll: { name: 'Ball roll', key: 'Down ×2', color: '#f5bc63', hint: 'Double-tap Down to roll. Press Up to stand. Carry speed over a crest to launch.' },
  spin: { name: 'Spin jump', key: 'Move + Space', color: '#a8df89', hint: 'Move as you jump to spin and stay airborne longer.' },
  jet: { name: 'Jet pack', key: 'F', color: '#68dbef', hint: 'Hold F to fly. Land and release F to refuel.' },
  drill: { name: 'Drill', key: '3 / X', color: '#d8a1f2', hint: 'Hold left click and move the mouse to steer. Hold E or X to bore with the keys or mouse.' },
} as const;

export type Upgrade = keyof typeof upgrades;
export type Tool = 'hands' | 'pickaxe' | 'drill';
export type Pickup = { kind: Upgrade; x: number; y: number };
export type AbilityInput = { roll?: boolean; jet?: boolean; drill?: boolean; swim?: boolean; vertical?: number; drillAim?: {x:number;y:number}; drillRetarget?:boolean };
export const FUEL_SECONDS = 3;

export function placePickups(cave: Cave): Pickup[] {
  const pickups: Pickup[] = [
    { kind: 'roll', x: 34.5, y: SHELF+3.85 },
    { kind: 'spin', x: 30.5, y: SHELF+.95 },
  ];
  // The starting ledge is authored. Farther east, find standing room in each
  // generated layout. A dry ledge in the starting chamber is always available.
  for (const [kind, targetX] of [['jet', 42], ['drill', 53]] as const) {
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
