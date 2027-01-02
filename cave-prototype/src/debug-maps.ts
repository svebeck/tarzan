import {bonusLevels} from './bonus-levels.ts';
import { AMBUSH_CHAPTER, FIRST_MOUNTAIN_CHAPTER, LAST_CHAPTER, STORY_ORDER, emberSceneFor,
  hasStoryIntro, newStorySave, storyChapter, storyLevelNumber, type StorySave } from './story.ts';
import type { Upgrade } from './upgrades.ts';
import {entryGear} from './expedition.ts';
import { ENTRY } from './upper-castle.ts';

const worlds={
  start:'Cottage',cave:'Caves',snow:'Mountains',swamp:'Jungle',forest:'Forest',
  desert:'Desert',island:'Island',castle:'Castle'
};

// Simulate collecting each earlier map's rewards, including enemy drops.
// Keep only the entry inventory, never the generated terrain or a live save.
export function debugMaps() {
  const gear=new Set<Upgrade>();
  const maps=STORY_ORDER.map(id=>{
    if(id===ENTRY.id) gear.clear();
    const map=storyChapter(id,entryGear(id,[...gear]),hasStoryIntro(id));
    const entry=[...map.level.startingGear];
    gear.clear();
    if(id!==AMBUSH_CHAPTER && id!==FIRST_MOUNTAIN_CHAPTER)
      for(const item of entry) gear.add(item);
    for(const pickup of map.level.pickups) gear.add(pickup.kind);
    for(const enemy of map.level.patrols ?? []) {
      if(enemy.carriedPickup) gear.add(enemy.carriedPickup.kind);
    }
    return {id,name:map.name,world:worlds[emberSceneFor(map)],number:id===LAST_CHAPTER ? 'End' :
      String(storyLevelNumber(id)).padStart(2,'0'),gear:entry};
  });
  return maps;
}

type DebugMap=ReturnType<typeof debugMaps>[number];

export function debugStart(map:DebugMap):StorySave {
  return {...newStorySave(),chapter:map.id,gear:[...map.gear],introSeen:!hasStoryIntro(map.id),equippedTool:null};
}

export function mapPicker(root:HTMLElement,launch:(save:StorySave)=>void) {
  const search=root.querySelector<HTMLInputElement>('input')!;
  const world=root.querySelector<HTMLSelectElement>('select')!;
  const list=root.querySelector<HTMLElement>('#map-list')!;
  const maps=debugMaps();
  for(const bonus of bonusLevels){
    const source=maps.find(m=>m.id===bonus.source)!;
    maps.push({...source,id:bonus.id,name:bonus.name,number:'★'});
  }
  for(const name of new Set(maps.map(m=>m.world))) world.add(new Option(name,name));
  const rows=maps.map(map=>{
    const button=document.createElement('button');
    button.type='button';
    const badge=document.createElement('b');
    badge.textContent=map.number;
    const label=document.createElement('span');
    label.textContent=map.name;
    const region=document.createElement('small');
    region.textContent=map.world;
    button.append(badge,label,region);
    button.onclick=()=>launch(debugStart(map));
    list.append(button);
    return {map,button};
  });
  const empty=document.createElement('p');
  empty.textContent='No maps found. Try another name, number or world.';
  list.append(empty);
  function filter() {
    const query=search.value.toLowerCase().trim();
    for(const {map,button} of rows) {
      const match=/^\d+$/.test(query) ? Number(map.number)===Number(query) :
        (map.name+' '+map.world).toLowerCase().replaceAll('’',"'").includes(query.replaceAll('’',"'"));
      button.hidden=!match || !!world.value && map.world!==world.value;
    }
    empty.hidden=rows.some(row=>!row.button.hidden);
    list.scrollTop=0;
  }
  search.oninput=world.onchange=filter;
  const first=()=>rows.find(row=>!row.button.hidden)?.button;
  search.onkeydown=e=>{
    if(e.isComposing || e.repeat) return;
    if(e.key==='Enter') {e.preventDefault();first()?.click();}
    if(e.key==='ArrowDown') {e.preventDefault();first()?.focus();}
  };
  root.hidden=false;
  return {
    search,
    startFirst:()=>first()?.click(),
    restart(id:number) { launch(debugStart(maps.find(m=>m.id===id)!)); },
    show(id:number|null|undefined) {
      search.value=world.value='';
      filter();
      for(const {button,map} of rows) {
        if(id===map.id) {
          button.setAttribute('aria-current','true');
          list.scrollTop=button.offsetTop-list.clientHeight/2+button.offsetHeight/2;
        } else button.removeAttribute('aria-current');
      }
    }
  };
}
