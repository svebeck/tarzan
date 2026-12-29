import type {Goldshaft} from './goldshaft.ts';
import {pixels} from './pixel-sheet.ts';
import {abilityPixels,handPixels,toolPixels} from './pickup-pixels.ts';
import {upgrades,type Tool,type adjacentTools} from './upgrades.ts';
import {railSection} from './goldshaft-art.ts';

const shield=[
  '.....kk.....','..kkkWWkkk..','kkWhhllhhWkk','kWllXXXXllMk','khlXLlXXZlMk',
  'khXLlXXZZXMk','khXlXXZZZXMk','.khlXZZZXMk.','.khXXZZZXMk.','..khlZZXMk..',
  '...khXXMk...','....khMk....','.....kk.....'
];
export const packPixels=[
  '.....kkkkkk.....','....kgBBBBgk....','...kkgkkkkgkk...','..kgpggggggcck..',
  '.kypgggggggccBk.','.kgccyyyyyyccBk.','.kBbbBkkkkBbbbk.','kkccckwyggkccBkk',
  'kgBBBkygkgkBBbgk','kcBkckggggkcBkck','kcBkgckkkkccBkck','kcBkkbbbbbbkkkBk',
  'kBBkcggggggcBkBk','.kkkcgccccccBkk.','...kBBBBBBBBbk..','....kkkkkkkk....'
];
export const corePixels=[
  '....kkk....','...kQWQk...','..kQWWQQk..','.kQWQQUQQk.','kQWQQUUUUuk',
  'kWQQUUUUuuk','.kQUUUUuuk.','..kQUUuuk..','...kQUuk...','....kuk....','.....k.....'
];
export const coinPixels=[
  '...kkkkk...','..kgwwwyk..','.kywygggyk.','kgwyBccygyk','kgyccyggygk',
  'kgycyygyygk','kggcyygycgk','kcgygggccck','.kcgyggcck.','..kccccck..','...kkkkk...'
];
export const homePixels=[
  '.....kk......','....kwgk.kk..','...kwggckBk..','..kwgggccBk..',
  '.kwgggccccck.','kggccccccccck','.kBBBBBBBBBk.','.kypyyyyyyBk.',
  '.kpcBbkwwkBk.','.kpcBbkppkBk.','.kpcBbyyygBk.','.kkkkkkkkkkk.'
];
export const depthArrow=[
  '...kkkkk...','...kwwyk...','...kwwyk...','...kwwyk...','kkkkwwykkkk','kwwwwyyyyyk',
  '.kwwyyyygk.','..kwyyygk..','...kyygk...','....kgk....','.....k.....'
];
const jumpPixels=[
  '.....kkkk....kkk','....kyyygk..kwwk','...kygggyWkkkypk','...kgggggWkkcckk',
  '...kBBBBgggkpk..','...kbppppkpkk...','.kkkbspwpkpkkk..','kppkbBssspkkgk..',
  'ksskttBBBBktBk..','.kkkallltttkBk..','...ktTaTTkkkk...','..kkttkkk.......',
  '.kggkk....y.....','.kBBk..w..g.....','..kk...y........','....y...........'
];
const pause=['kkkkk..kkkkk',...Array(8).fill('kwwwk..kwwwk'),'kgggk..kgggk','kkkkk..kkkkk'];
export const kit=[
  '....kkkkkk....','...khkkkkMk...','.kkkMkkkkMkkk.','kggggggggggggk','kccckkkkkkccck',
  'kBBkWMMMMWkBBk','kkkkhkkkkhkkkk','khhkhkhhkhkhhk','kMMkhkkkkhkMMk','kBBkWhhhhWkBBk',
  'kccckkkkkkccck','kBBBBBBBBBBBBk','.kkkkkkkkkkkk.'
];

// Preserve the original buttons and input handlers. Contextual interactions
// such as Buy, Ride or Open replace the tool icon for as long as they apply.
export function gameHud(stage:HTMLElement){
  const button=(selector:string)=>stage.querySelector<HTMLButtonElement>(selector)!;
  const armour=document.createElement('span');
  armour.id='mine-armour';
  armour.setAttribute('role','img');
  stage.querySelector('#health')!.after(armour);
  const reserve=document.createElement('meter');
  reserve.id='mine-reserve';
  reserve.setAttribute('aria-label','Reserve fuel in seconds');
  const fuel=stage.querySelector<HTMLElement>('#fuel')!;
  fuel.append(reserve);
  for(const [selector,rows] of [
    ['#game-menu-button',pause],['#mine-rails',railSection],['#repair-kit',kit],
    ['.touch-actions [data-gear=jet]',abilityPixels.jet],
    ['.touch-actions [data-gear=roll]',abilityPixels.roll]
  ] as const){
    const target=button(selector),icon=pixels(rows);
    icon.className='hud-icon';
    icon.setAttribute('aria-hidden','true');
    target.prepend(icon);
  }
  const jump=button('#touch-jump'),use=button('#touch-tool');
  const jumpIcon=pixels(jumpPixels);
  const actions={hands:handPixels,...toolPixels};
  const icons=new Map(Object.entries(actions).map(([name,rows])=>[name,pixels(rows)]));
  const previous=button('[data-key=BracketLeft]'),next=button('[data-key=BracketRight]');
  function preview(target:HTMLButtonElement,direction:string,tool?:Tool){
    target.hidden=!tool;
    if(!tool || target.dataset.preview===tool)return;
    target.dataset.preview=tool;
    const name=tool==='hands' ? 'Hands' : upgrades[tool].name;
    action(target,direction+' tool · '+name,pixels(actions[tool]));
  }
  function action(target:HTMLButtonElement,label:string,icon?:HTMLCanvasElement){
    if(target.getAttribute('aria-label')===label && target.firstElementChild===(icon ?? null))return;
    target.setAttribute('aria-label',label);
    target.replaceChildren(icon ?? label);
  }
  let shields='';
  return {
    previewTools(pair:ReturnType<typeof adjacentTools>){
      preview(previous,'Previous',pair?.previous);
      preview(next,'Next',pair?.next);
    },
    tool(tool:Tool,label:string){
      const useIcon=label==='Dig' || label==='Hook' || label==='Drill' || label==='Shoot' ||
        label==='Throw' && tool==='bombs' || label==='Use' && tool==='hands';
      action(use,label,useIcon ? icons.get(tool) : undefined);
    },
    jump(label:string){action(jump,label,label==='Jump' ? jumpIcon : undefined);},
    updateMine(mine:Goldshaft){
      const state=mine.shield+'/'+mine.shieldLimit;
      if(state!==shields){
        shields=state;
        armour.replaceChildren();
        armour.hidden=!mine.shieldLimit;
        armour.title='Armour '+state;
        armour.setAttribute('aria-label',armour.title);
        for(let i=0;i<mine.shieldLimit;i++){
          const slot=document.createElement('span');
          const fill=pixels(shield);
          fill.style.clipPath='inset(0 '+Math.min(100,Math.max(0,100*(i+1-mine.shield)))+'% 0 0)';
          slot.append(pixels(shield),fill);
          armour.append(slot);
        }
      }
      const seconds=Math.ceil(mine.reserve*10)/10;
      const title=(mine.reserve ? 'Reserve '+seconds+' / '+mine.reserveLimit+' s' : 'Slow refill')+
        (mine.emergencyLimit?' · SOS ×'+mine.emergency:'');
      if(fuel.title!==title){
        reserve.max=mine.reserveLimit;
        reserve.value=seconds;
        fuel.title=title;
        reserve.setAttribute('aria-valuetext',title);
      }
    }
  };
}
