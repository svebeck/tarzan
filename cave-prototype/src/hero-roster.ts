import type { Character } from './emberdeep.ts';

type Reward = Exclude<Character,'hearthkeeper'>;
export const requirements = {wayfarer:'Beat Story',tinkerer:'Beat Expedition'} as const;

// Keep rewards separate from the current run so replaying or replacing a world
// never erases a character. Each reward can be earned in either order.
export function heroRoster(storage:Pick<Storage,'getItem'|'setItem'>|undefined) {
  const earned=new Set<Character>(['hearthkeeper']);
  const key=(id:Reward)=>'basalt-hollow-unlocked-'+id;
  for(const id of Object.keys(requirements) as Reward[]) {
    try { if(storage?.getItem(key(id))==='1')earned.add(id); } catch { /* Session only. */ }
  }
  function unlock(id:Reward) {
    if(earned.has(id))return false;
    earned.add(id);
    try { storage?.setItem(key(id),'1'); } catch { /* Session only. */ }
    return true;
  }
  return {
    has:(id:Character)=>earned.has(id),
    unlock,
    selected(saved:string|null):Character {
      return saved && earned.has(saved as Character) ? saved as Character : 'hearthkeeper';
    }
  };
}
