import type {Goldshaft} from './goldshaft.ts';
import {equipment,artifacts,type MineItem} from './mine-loadout.ts';
import {pixels} from './pixel-sheet.ts';
import {abilityPixels} from './pickup-pixels.ts';
import './mine-loadout.css';

const icons:Record<MineItem['id'],readonly string[]>={
  turbine:abilityPixels.jet,
  gloves:[
    '....kk.kk.....','..kkhhkhMkk...','.khMhMkhMkhk..','.khMhMkmMkhk..',
    '.kMMmmkmmkMk..','.kmmhhMMMmmkkk','.khMWyygMhkkhk','.kMmyggcmmkhMk',
    '.kmMMccmmMhMk.','..kmmMMMmmmk..','..kkdddddkk...','..kgyggggck...',
    '..kccbybcck...','..kkkkkkkkk...'
  ],
  chuck:[
    '..........kkk.','........kkhlk.','.......kWhlak.','......khkTlk..',
    '.....khlakhk..','....kWhkTlkk..','...khkTlak....','..kkhlakhk....',
    '.kMgkkTlk.....','.khmygkk......','..kMMmgk......','..kmhMmk......',
    '...kkmmk......','.....kk.......'
  ],
  plate:[
    '..kkkk..kkkk..','.kWhMMkkMMhWk.','khWMkgccgkMWhk','kMMhkyggykhMMk',
    'kmmhMkyykMhmmk','.kkhMMkkMMhkk.','..khMmhhmMhk..','..kMMmggmMMk..',
    '..kmMMccMMmk..','..kdmmMMmmdk..','..kgggkkgggk..','..kBBgyygBBk..',
    '...kkkcckkk...','......kk......'
  ],
  pearl:[
    '......kk......','.....khlk.....','....khWlak....','....kWllak....',
    '...kWllaaTk...','..kWlllhaaTk..','.khllhWWhlaTk.','.kllhWwwWhlTk.',
    '.klahWwhhlaTk.','.kaThhhMhlaTk.','..kaTlhhlTTk..','...kTaaaaTk...',
    '....kkkkkk....'
  ],
  magnet:[
    '...kkkkkkk....','..khWWWhMmk...','.khMMmmMmmmk..','kWMmkkkkkmMmk.',
    'khMk.....kMMk.','kMMk.....kMmk.','kMMk.....kMmk.','kmmk.....kmmk.',
    'krrk.....kXXk.','ksrk.....kZXk.','kRRk.....kZZk.','kkkk.....kkkk.'
  ],
  coin:[
    '.....kkkk.....','...kkywwwkk...','..kywyyggggk..','.kywygcccggck.',
    '.kygckygkygck.','kyggcyyygyggck','kygBcgYYYgcgck','kgcBccggcccgck',
    'kggBcyyyyycgck','.kgcBBBBBBcck.','.kcgccccccgBk.','..kBgggggcBk..',
    '...kkBBBBkk...','.....kkkk.....'
  ],
  prism:[
    '......kk......','.....kWhk.....','....kWQhnk....','...kWQQhnUk...',
    '..kWQQQhnUuk..','.kWQhWWWhnUuk.','kWhhWWWWWhhhUk','kQQnhWWWWhUUuk',
    '.kUnnhWhUuuk..','..kUunhQUuk...','...kuUhUuk....','....kUQuk.....',
    '.....kUk......','......k.......'
  ]
};

export function findIcon(item:MineItem){
  return pixels(icons[item.id]);
}

export function loadoutButton(){
  const button=document.createElement('button');
  button.id='mine-loadout';
  button.type='button';
  button.setAttribute('aria-keyshortcuts','L');
  const label=document.createElement('span');
  const slots=[pixels(icons.gloves),pixels(icons.pearl)];
  const holders=slots.map(icon=>{
    const holder=document.createElement('span');
    holder.className='gear-slot';
    holder.append(icon);
    return holder;
  });
  button.append(holders[0],label,holders[1]);
  let previous='';
  function update(mine:Goldshaft,pad:boolean,touch:boolean){
    const text=pad?'Gear · Hold Y':touch?'Gear':'Gear · L';
    if(label.textContent!==text)label.textContent=text;
    const {equipment:gear,artifact}=mine.loadout;
    const key=gear+'/'+artifact;
    if(previous===key)return;
    previous=key;
    const items=[equipment.find(g=>g.id===gear),artifacts.find(g=>g.id===artifact)];
    button.title='Loadout · '+items.map(item=>item?.name ?? 'Empty').join(' · ');
    button.setAttribute('aria-label',button.title);
    items.forEach((item,i)=>{
      slots[i].classList.toggle('empty',!item);
      if(!item)return;
      const icon=findIcon(item),slot=slots[i];
      slot.width=icon.width;slot.height=icon.height;
      slot.getContext('2d')!.drawImage(icon,0,0);
    });
  }
  return {button,update};
}

export function showLoadout(panel:HTMLElement,mine:Goldshaft,save:()=>void){
  const grid=document.createElement('div');
  grid.className='mine-slots';
  const refresh:(()=>void)[]=[];
  for(const [slot,items] of [['equipment',equipment],['artifact',artifacts]] as const){
    const column=document.createElement('div');
    const heading=document.createElement('h3');
    heading.textContent=slot==='equipment'?'Rare equipment':'Artifacts';
    column.append(heading);
    items.forEach((item,i)=>{
      const row=document.createElement('button');
      const name=document.createElement('b'),detail=document.createElement('span');
      name.textContent=item.name;
      row.disabled=!mine.owns(item);
      detail.textContent=!row.disabled ? item.effect : 'kind' in item ? item.source+' cache' :
        'Guardian chests · '+mine.chestsOpened+'/'+(i+1);
      row.append(findIcon(item),name,detail);
      refresh.push(()=>row.setAttribute('aria-pressed',String(mine.loadout[slot]===item.id)));
      row.onclick=()=>{
        if(!mine.equip(item.id))return;
        refresh.forEach(fn=>fn());
        save();
      };
      column.append(row);
    });
    grid.append(column);
  }
  refresh.forEach(fn=>fn());
  const guide=document.createElement('output');
  guide.textContent='Choose one per column. Select it again to remove it.';
  panel.replaceChildren(grid,guide);
  const job=mine.trade.active;
  if(job){
    const task=document.createElement('output');
    task.textContent='Contract · '+mine.trade.objective;
    panel.append(task);
  }
}
