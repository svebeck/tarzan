import type {AuthoredLevel} from './game.ts';
import {terrainBox} from './deep-transit.ts';
import {Material as M} from './generator.ts';
import {reinforceFloor} from './cave.ts';

export function carveCaches(level:AuthoredLevel,heartRooms:boolean){
  const box=terrainBox(level);
  // The armoury is visible on the way up. Its lever is on the far
  // side of the trunk on Crown Walk, before the zipline.
  reinforceFloor(level.layout,156,157,221,222);
  box(173,206,5,1,M.Wood);
  // In the stacked design the roof must stay solid when the locker opens.
  const shutter=heartRooms ? 2 : 3;
  box(173,207,1,shutter,M.Bedrock);
  box(174,209,4,1,M.Wood);
  box(177,207,1,2,M.Wood);
  reinforceFloor(level.layout,173,178,206,210);
  // An undercut in the beach, reached from the shovel seam by the arch.
  box(64,183,5,5,M.Bedrock);
  box(65,184,3,3);
  level.machines!.push(
    {id:'bowRack',control:'lever',stations:[{x:156.5,y:222}],target:{x:173,y:207},width:1,travel:shutter},
    {id:'powderStore',control:'lever',stations:[{x:74,y:184}],target:{x:68,y:184},width:1,travel:3}
  );
  // The canopy cable delivers the miner to a low hollow in the trunk.
  box(182,215,2,2,M.Wood);
  box(184,216,1,1,M.Wood);
  box(182,213,5,1,M.Wood);
  reinforceFloor(level.layout,182,187,213,217);
  level.rollPassages!.push({x:182,y:214,width:2});
  for(const p of level.pickups){
    if(p.kind==='spin')p.x=185;
    if(p.kind==='bow')p.x=175.5;
    if(p.kind==='bombs')Object.assign(p,{x:66.5,y:184.82});
  }
  if(!heartRooms)return;
  // A second compartment above the bow. Fire west along the bridge,
  // then step off the ladder one storey down. Keep the deck clear.
  box(173,213,1,2);
  box(172,209,2,1,M.Wood);
  box(173,210,1,2,M.Bedrock);
  box(177,210,1,2,M.Wood);
  reinforceFloor(level.layout,172,178,209,213);
  level.machines!.push({id:'archery',control:'bullseye',stations:[{x:166.5,y:213}],
    target:{x:173,y:210},width:1,travel:2});

  // The powder store faces a fault across the shaft. A bomb hits the
  // exposed seam and the second blast clears the remaining rock.
  // Miners out of ammunition can strike it themselves and retreat.
  box(82,183,11,7,M.Bedrock);
  box(82,184,3,5);
  box(85,184,3,3,M.Stone);
  box(85,185,2,1,M.Blaststone);
  box(88,184,2,4);
  box(89,184,1,1,M.Foundation);
  box(90,186,2,3);
  box(90,185,2,1,M.Foundation);
  box(91,188,1,1,M.Bedrock);

  // The ore lift used to drop the miner directly onto a heart. Leave
  // both ladder columns clear and tunnel east under a low stone shelf.
  box(464,134,10,5,M.Bedrock);
  box(464,135,2,2);
  box(466,135,3,1);
  box(469,135,4,2);
  box(470,137,2,1);
  box(469,134,4,1,M.Crystal);
  level.rollPassages!.push({x:466,y:135,width:3});
}
