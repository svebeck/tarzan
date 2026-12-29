import type {Goldshaft} from './goldshaft.ts';
import {packPixels} from './game-hud.ts';
import {equipment,artifacts,type MineItem} from './mine-loadout.ts';
import {pixels} from './pixel-sheet.ts';
import {abilityPixels,pickupPixels} from './pickup-pixels.ts';
import {safetyPixels,mapPixels,heartPixels} from './exploration-art.ts';
import {radSuit,sporeMask,coreArmour} from './goldshaft-art.ts';
import {mineEquipment,type EquipmentEntry} from './mine-equipment.ts';
import type {Game} from './game.ts';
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

export function findPixels(item:MineItem){return icons[item.id];}
export function findIcon(item:MineItem){return pixels(findPixels(item));}

export function loadoutButton(){
  const button=document.createElement('button');
  button.id='mine-loadout';
  button.type='button';
  button.setAttribute('aria-keyshortcuts','L');
  button.append(pixels(packPixels));
  let previous='';
  function update(mine:Goldshaft|undefined,pad:boolean,touch:boolean){
    const text=pad?'Equipment · Hold Y':touch?'Equipment':'Equipment · L';
    const gear=mine?.loadout.equipment,artifact=mine?.loadout.artifact;
    const key=text+'/'+gear+'/'+artifact;
    if(previous===key)return;
    previous=key;
    const items=[equipment.find(g=>g.id===gear),artifacts.find(g=>g.id===artifact)];
    button.title=[text,...items.flatMap(item=>item?[item.name]:[])].join(' · ');
    button.setAttribute('aria-label',button.title);
  }
  return {button,update};
}

const sprites={...pickupPixels,...icons,map:mapPixels,tank:safetyPixels[0],thermo:safetyPixels[1],
  filter:sporeMask,armour:coreArmour,radSuit};
const plinth=[
  '.....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.....',
  '...kkhhhhhMMMMMMhhhhhhhhhhhhhhhMMMMMMhhhhhkk...',
  '..kMMmmmmMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMk..',
  '.kmmmmmkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkmmmmmkk.',
  'kMMmmmmmmMMMMmmmmmMMMMMMMMMMMmmmmmmMMMMmmmmmmMk',
  'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  '..kgcBBbkkmmmmmmmmmmmkLllLkmmmmmmmmmmkkbBBcgk..',
  '...kkkkkkkkkkkkkkkkkkkkLLkkkkkkkkkkkkkkkkkkk...',
  '.......................kk......................'
];

export function showLoadout(panel:HTMLElement,game:Game,hero:HTMLCanvasElement,save:()=>void){
  const mine=game.goldshaft!;
  panel.innerHTML=`
    <div class="equipment-sheet">
      <div class="kit-board">
        <div class="miner-display"><div class="miner-portrait"></div><div class="miner-life"></div></div>
      </div>
      <div class="equipment-info">
        <div class="equipment-detail" aria-live="polite">
          <div class="item-title"><b></b><small></small></div>
          <div class="item-stats"></div>
          <p></p><button type="button" class="equip-toggle" hidden></button>
        </div>
      </div>
    </div>`;
  const board=panel.querySelector<HTMLElement>('.kit-board')!;
  const info=panel.querySelector<HTMLElement>('.equipment-info')!;
  const detail=panel.querySelector<HTMLElement>('.equipment-detail')!;
  const action=detail.querySelector('button')!;
  const stats=detail.querySelector<HTMLElement>('.item-stats')!;
  const stand=pixels(plinth);
  stand.className='miner-plinth';
  panel.querySelector('.miner-portrait')!.append(hero,stand);
  const life=panel.querySelector('.miner-life')!;
  life.append(pixels(heartPixels),game.hearts+' / '+game.maxHearts);
  const entries=mineEquipment(game);
  const slots=new Map<EquipmentEntry,HTMLButtonElement>();
  const equipped=(entry:EquipmentEntry)=>entry.find && mine.loadout['kind' in entry.find?'artifact':'equipment']===entry.icon;
  let current:EquipmentEntry;
  function select(entry:EquipmentEntry){
    current=entry;
    for(const [item,button] of slots){
      button.toggleAttribute('data-selected',item===entry);
      if(item.find)button.setAttribute('aria-pressed',String(equipped(item)));
    }
    const active=equipped(entry);
    detail.querySelector('b')!.textContent=entry.name;
    const status=entry.condition===0 ? (entry.icon==='drill'?'Broken':'Dull') : 'Active';
    detail.querySelector('small')!.textContent=entry.find ? active?'Equipped':'Owned' : status;
    detail.querySelector('p')!.textContent=entry.text;
    stats.replaceChildren();
    for(const [label,value] of entry.stats ?? []){
      const stat=document.createElement('span'),number=document.createElement('b');
      number.textContent=value;
      stat.append(number,label);
      stats.append(stat);
    }
    if(entry.condition!==undefined){
      const bar=document.createElement('div'),fill=document.createElement('i');
      bar.className='item-wear';
      bar.textContent='Durability '+entry.condition+'%';
      fill.style.setProperty('--wear',entry.condition+'%');
      if(entry.condition<25)fill.style.setProperty('--bar','#ff826e');
      bar.prepend(fill);
      stats.append(bar);
    }
    action.hidden=!entry.find;
    action.textContent=active?'Remove':entry.find && ('kind' in entry.find?mine.loadout.artifact:mine.loadout.equipment)?'Swap':'Equip';
  }
  action.onclick=()=>{
    if(!current.find || !mine.equip(current.find.id))return;
    mineEquipment(game).forEach((item,i)=>Object.assign(entries[i],item));
    select(current);
    save();
  };
  for(const group of ['Tools','Mobility','Kit','Rare gear','Artifacts'] as const){
    const choices=entries.filter(item=>item.group===group);
    if(!choices.length)continue;
    const row=document.createElement('div'),label=document.createElement('span');
    row.className='kit-row';
    row.dataset.group=group;
    label.textContent=group;
    row.append(label);
    if(choices[0].find)info.insertBefore(row,detail);
    else board.append(row);
    for(const item of choices){
      const button=document.createElement('button');
      button.type='button';
      button.className='kit-slot';
      button.title=item.name;
      button.setAttribute('aria-label',item.name);
      button.append(pixels(sprites[item.icon]));
      button.onfocus=button.onclick=()=>select(item);
      slots.set(item,button);
      row.append(button);
    }
  }
  select(entries[0]);
  if(mine.trade.active){
    const task=document.createElement('output');
    task.textContent='Contract · '+mine.trade.objective;
    panel.append(task);
  }
}

// Navigate by the rendered positions so the same controls work in both layouts.
export function moveEquipment(panel:HTMLElement,close:HTMLButtonElement,dx:number,dy:number){
  const buttons=[close,...panel.querySelectorAll<HTMLButtonElement>('button:not([hidden])')];
  const center=(el:HTMLElement)=>{
    const r=el.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  };
  const origin=center(buttons.find(b=>b===document.activeElement) ?? close);
  let nearest:HTMLButtonElement|undefined,best=Infinity;
  for(const button of buttons){
    const point=center(button),x=point.x-origin.x,y=point.y-origin.y;
    const along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);
    if(along<2)continue;
    const score=along+across*2;
    if(score<best){nearest=button;best=score;}
  }
  nearest?.focus();
}
