import {terrainBox} from './deep-transit.ts';
import type {AuthoredLevel} from './game.ts';
import {Material as M} from './generator.ts';

// Each bundle has its own persistent ID. Opening the neighbouring gold
// chest before finding the weapon doesn't spend the ammunition.
export const supplies=[
  {id:'seam-arrows',kind:'bow',x:194,y:40},
  {id:'hoist-bombs',kind:'bombs',x:246.5,y:123},
  {id:'vein-arrows',kind:'bow',x:402,y:86},
  {id:'vein-bombs',kind:'bombs',x:404,y:86},
  {id:'crypt-bombs',kind:'bombs',x:291,y:83},
  {id:'spire-arrows',kind:'bow',x:497,y:89},
] as const;
export const secretGold=[
  ['silver-seam',196,40,4],['hoist-store',249,123,5],
  ['deep-vein',406,86,6],['crystal-spire',494,89,9]
] as const;

export function carveSecrets(level:AuthoredLevel){
  const box=terrainBox(level);
  // A thin vein in the wall above the old ore road. Follow the gravel
  // through three tiles of stone, with enough headroom to retrace the cut.
  box(186,39,2,1,M.Stone);
  box(188,39,11,5,M.Stone);
  box(188,41,2,1,M.Gravel);
  box(192,40,6,2);box(193,42,4,1);box(194,43,2,1);
  box(192,39,6,1,M.Crystal);

  // A shutter beside the mine ladder. Leave the haulway below intact.
  box(238,122,14,6,M.Bedrock);
  box(238,123,5,3);box(244,123,7,3);box(246,126,3,1);
  // Step down alongside the existing tungsten plug without cutting it.
  box(236,125,2,3);box(238,126,2,1);
  box(236,123,1,2,M.Stone);
  box(237,122,1,2,M.Wood);box(238,122,5,1,M.Wood);

  // A drill bore reached from the timber landing. A solid lip
  // allows cooling the drill and jumping back to the ladder.
  box(395,85,3,1,M.Bedrock);
  box(398,84,11,7,M.Bedrock);
  box(398,86,3,3,M.Tungsten);
  box(401,86,7,2);box(402,88,6,1);box(404,89,3,1);
  box(401,85,7,1,M.Crystal);

  // The first wall kick opens a loft over the east passage. There is
  // always a walkable passage beneath the vault, even with its bars down.
  box(284,82,11,6,M.Bedrock);
  box(285,82,4,6);
  box(290,83,4,3);
  box(291,86,2,1);
  box(285,78,4,1,M.Foundation);

  // A hollow tooth of the ice cavern. Enter from the east and kick off
  // the low right plate, then alternate walls to reach the west gallery.
  box(491,80,15,14,M.Bedrock);
  box(500,81,4,12);box(504,81,2,3);
  box(492,89,7,3);box(494,92,3,1);
  box(492,88,7,1,M.Crystal);
  // Snow cushions the return drop. Keep the entrance icy.
  box(500,80,4,1,M.Snow);box(504,80,2,1,M.Ice);
  box(506,81,2,3);
  level.machines!.push(
    {id:'hoistStore',control:'lever',stations:[{x:240,y:123}],target:{x:243,y:123},width:1,travel:3},
    {id:'cryptLoft',control:'kick',stations:[{x:285,y:82.25}],target:{x:289,y:83},width:1,travel:3},
    {id:'iceSpire',control:'kick',stations:[{x:504,y:84}],target:{x:499,y:89},width:1,travel:3}
  );
}
