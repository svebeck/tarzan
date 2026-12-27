import type {Game} from './game.ts';
import {counter,type MiningTool} from './goldshaft.ts';
import {artifacts,equipment,type MineItem} from './mine-loadout.ts';
import {toolDamage} from './patrol-monster.ts';

type Icon=MiningTool|'jet'|'spin'|'grapple'|'map'|'tank'|'thermo'|'filter'|'radSuit'|'armour';
type Stat=[string,string];
export type EquipmentEntry={
  group:'Tools'|'Mobility'|'Kit'|'Rare gear'|'Artifacts';
  name:string;
  icon:Icon|MineItem['id'];
  text:string;
  stats?:Stat[];
  condition?:number;
  find?:MineItem;
};

const percent=(value:number)=>Math.round(value*100)+'%';
const seconds=(value:number)=>Number(value.toFixed(1))+' s';
function tier(kind:typeof counter[number]['kind'],level:number){
  return counter.find(s=>s.kind===kind)!.stock[level-1].name;
}

// Read current bonuses when inspecting an item, including changes made while paused.
export function mineEquipment(game:Game){
  const mine=game.goldshaft!,items:EquipmentEntry[]=[];
  for(const tool of ['pickaxe','shovel','drill'] as const){
    if(!game.owned.has(tool))continue;
    const drill=tool==='drill',pick=tool==='pickaxe';
    const name=drill ? mine.drillName : pick ? mine.pickName : mine.shovelLevel ? tier(tool,mine.shovelLevel) : 'Shovel';
    const condition=mine.condition(tool);
    const base=toolDamage(tool,mine.enhanced(tool),false),deep=toolDamage(tool,mine.enhanced(tool),true);
    const stats:Stat[]=[
      ['Damage',base===deep ? String(base) : base+'–'+deep],
      drill ? ['Drill speed',mine.drillSpeed+' m/s'] : ['Swing speed',percent(game.swingRate(tool))],
      drill ? ['Heat gain',percent(mine.drillHeatFactor)] : ['Tier',String(1+(pick?mine.pickLevel:mine.shovelLevel))]
    ];
    const text=drill ? ['Bores through tungsten.','Runs cooler in hard rock.','Cuts dense obsidian.','Cuts starstone.'][mine.drillLevel] :
      pick ? (mine.pickLevel>=2 ? 'Breaks ordinary stone in one hit.' : mine.pickLevel ? 'Breaks granite.' : 'Breaks stone and exposed ore.') :
      mine.shovelLevel>=2 ? 'Stuns ordinary foes for longer.' : 'Digs dirt, clay, sand and snow.';
    items.push({group:'Tools',icon:tool,name,condition,stats,text:condition ? text : mine.repairTip+'.'});
  }
  if(game.owned.has('jet')){
    const stats:Stat[]=[['Flight',seconds(mine.fuelLimit/(mine.loadout.equipment==='turbine' ? .75 : 1))],
      ['Reserve',seconds(mine.reserveLimit)]];
    if(mine.emergencyLimit)stats.push(['Refills',mine.emergency+' / '+mine.emergencyLimit]);
    items.push({group:'Mobility',icon:'jet',name:'Jetpack',stats,
      text:(mine.tanks?tier('jet',mine.tanks):'Standard tank')+(mine.tanks>=4?' · 50% faster refuelling.':' · Land to refuel.')});
  }
  if(game.owned.has('grapple'))items.push({group:'Mobility',icon:'grapple',name:'Grappling hook',
    stats:[['Range',game.grapple.range+' m']],text:'Hook stone or timber to swing or stop a fall.'});
  if(mine.spinLevel)items.push({group:'Mobility',icon:'spin',name:tier('spin',mine.spinLevel),
    stats:[['Launch speed',percent(1+.12*(mine.spinLevel-1))]],text:'Jump while moving to spin and stay airborne longer.'});
  const kit=(icon:Icon,name:string,text:string,stats?:Stat[])=>items.push({group:'Kit',icon,name,text,stats});
  if(mine.hasMap)kit('map',mine.hasScanner?'Ore scanner':'Mine map','Charts explored tunnels, lifts and pins.',
    mine.hasScanner ? [['Scan range',mine.scannerRange+' m']] : undefined);
  if(mine.scuba)kit('tank','Scuba tank','Supplies air while swimming.',
    [['Air',seconds(game.maxOxygen*(mine.loadout.artifact==='pearl'?2:1))]]);
  if(mine.thermo)kit('thermo','Thermo Suit','Protects against lava. Cool down on land.',
    [['Heat limit',seconds(mine.discoveries.has('caldera')?12:9)]]);
  if(mine.shieldLimit)kit('armour',tier('protection',mine.protection),'Absorbs damage from enemies until depleted.',
    [['Armour',mine.shield+' / '+mine.shieldLimit]]);
  if(mine.exposure.filter)kit('filter','Spore mask','Filters toxic spores and prevents cave sickness.');
  if(mine.exposure.suit)kit('radSuit','Rad Suit','Blocks radiation from uraninite. Your Geiger counter still works.');
  for(const find of [...equipment,...artifacts]){
    if(mine.owns(find))items.push({group:'kind' in find?'Artifacts':'Rare gear',icon:find.id,name:find.name,text:find.effect,find});
  }
  return items;
}
