import type {Branch} from './mine-depths.ts';

// Guardian order is shuffled. Reward the number of opened chests so a
// skipped guardian cannot lock the miner out of the first equipment tier.
export const equipment=[
  {id:'gloves',name:'Rivet Gloves',effect:'Swing the pickaxe and shovel 25% faster.'},
  {id:'turbine',name:'Kestrel Jets',effect:'Use 25% less fuel in flight.'},
  {id:'chuck',name:'Frost Chuck',effect:'Build up 35% less drill heat.'},
  {id:'plate',name:'Warden Plate',effect:'Halve enemy knockback.'}
] as const;
export const artifacts=[
  {id:'pearl',name:'Tide Pearl',effect:'Use half as much air underwater.',kind:'lake',source:'Sunken Reservoir'},
  {id:'magnet',name:'Lodestone',effect:'Collect loose ore within 3 m.',kind:'grove',source:'Glowcap Forest'},
  {id:'coin',name:'King’s Penny',effect:'Earn 1 extra gold per mineral pickup.',kind:'keep',source:'Buried Keep'},
  {id:'prism',name:'Echo Prism',effect:'Light the rock around you with a cool glow.',kind:'vault',source:'Echo Cathedral'}
] as const;
export type MineItem=typeof equipment[number] | typeof artifacts[number];
export type MineLoadout={equipment?:typeof equipment[number]['id'];artifact?:typeof artifacts[number]['id']};
export function cavernArtifact(kind:Branch['kind']){
  return artifacts.find(item=>item.kind===kind);
}
